/**
 * stage3_fcp_engine.ts — Stage-3 Phase-2 FCP Engine (`@fac/core` + `@fac/effect`).
 *
 * Packs the 5 Pass-1 artifacts into a 4x6 `FacPlaneTensor4x6` with explicit `ValidMask`
 * (`validMask[2]` all `false` when `--transcript` is omitted — NEVER silent `0.0` infill!),
 * runs `@fac/effect` `runFacAuditPipeline` over `fic_archetypes.json` + `fic_matcher_272w.json`,
 * runs `FcpDag` causal propagation, triggers Layer-2B `acpPool.promptEscalation` iff
 * `decision.action === "ESCALATE"`, annotates ALL 5 artifacts in-place (Pass 2), and
 * writes `audit_receipt.json` + `aether_runs.sqlite`.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { Effect, Layer } from "effect";
import {
  BmtcaMatcher,
  DecisionMatrix,
  FcpDag,
  encodeWireScore,
  makeFacPlaneTensor4x6,
  companionJsonPathForMd,
  validateMpseCardPair,
  type DagEdge,
  type HardVetoCode,
  type ProofClass,
} from "@fac/core";
import {
  PASS2_FCP_END,
  PASS2_FCP_START,
  TRIAGE_RED_FLOOR,
  TRIAGE_WARN_FLOOR,
  atomicWriteFileChecked,
  hasStandalonePass2Block,
  recordAetherRun,
  renderPass2FooterBlock,
  replaceBoundedPass2Block,
  slugifyBugCategory,
  updateValidatedJeslBugPairPass2,
  type AcpShardSessionPool,
} from "@fac/brain-core";
import {
  FacDagServiceLive,
  FacDecisionServiceLive,
  FacMatcherService,
  FacMatcherServiceLive,
  FacTensorServiceLive,
  makeFacMatcherLayer,
  runFacAuditPipeline,
} from "@fac/effect";
import type {
  AtomicBugRecord,
  AuditRunReceipt,
  FcpPhase2Verdict,
  FisbVerdictStatus,
  FiveArtifactsManifest,
  RuntimeTelemetryCounters,
  Stage0InputCard,
  Stage0MerkleReceiptSummary,
  Stage2EffortTierSummary,
} from "./contracts";
import type { ArsUmbrisSubstrate } from "./adapters/arsumbris";
import type { SemanticaSubstrate } from "./adapters/semantica";
import type { RgAdapterTelemetry } from "./adapters/rg";
import { parseVirtualFileSlice, type Stage2ArtifactsPass1 } from "./stage2_thanatos_kernel";
import type { BracketedFinding } from "./canon_and_disk_bracket";

const REPO_ROOT = Path.resolve(import.meta.dir, "..");
export const FIC_ARCHETYPES_PATH = Path.join(REPO_ROOT, "dataset", "fic_archetypes.json");
export const FIC_WEIGHTS_PATH = Path.join(REPO_ROOT, "dataset", "fic_matcher_272w.json");

export interface Stage3Result {
  readonly receipt: AuditRunReceipt;
  readonly receiptPath: string;
  readonly sqlitePath: string;
  readonly exitCode: number;
}

function clampUnit(value: number, min = 0.01, max = 0.99): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`FISB_STAGE3_INVALID_METRIC: non-finite tensor input (${String(value)})`);
  }
  return Math.max(min, Math.min(max, Number(value.toFixed(6))));
}

// Stage-1 RED_FLAG cards explicitly cleared as ALLOW by Stage-2 persistent ACP against live disk
// snippets are downgraded to the WARNING midpoint (0.50 -> excessRisk=0.2308 > 0) rather than
// zeroed: they retain positive non-zero Axis-0 risk (no single-LLM erasure), avoid a phantom
// BM-TCA EXERCISED_EMPTY false-deny (maxRisk=0.0072 < 0.50), and drive derivedSemantic=0.675
// so Stage-3 still requires independent Layer-2B ESCALATE two-key confirmation.
const ACP_CLEARED_WARNING_PROB = 0.5;

function normalizeCardFilePath(raw: string): string {
  const virtualBase = parseVirtualFileSlice(raw).filePath;
  const cleaned = virtualBase.replace(/:\d+(?:-\d+)?(?:\s*\([^)]*\))?$/, "").trim();
  return cleaned ? Path.resolve(cleaned) : "";
}

export function buildCognitiveTensorAndMask(params: {
  findings: ReadonlyArray<BracketedFinding>;
  stage0Cards: ReadonlyArray<Stage0InputCard>;
  acpClearedRedFlagCardIds?: ReadonlyArray<string>;
  claimGraphDoc: Stage2ArtifactsPass1["claimGraphDoc"];
  rcaDoc: Stage2ArtifactsPass1["rcaDoc"];
  hasTranscript: boolean;
  semanticaAvailable: boolean;
  semanticaDecisions?: ReadonlyArray<{ readonly boundSymbols: ReadonlyArray<string> }>;
  auLoadedCount: number;
  sopk8090Calls: number;
  semanticNamedVetoes: ReadonlyArray<string>;
  dogfoodProofScore?: number | null;
}): { values: (number | null)[][]; validMask: boolean[][]; explicitVetoes: HardVetoCode[]; proofClass: ProofClass } {
  const {
    findings,
    stage0Cards,
    acpClearedRedFlagCardIds,
    claimGraphDoc,
    rcaDoc,
    hasTranscript,
    semanticaAvailable,
    semanticaDecisions,
    auLoadedCount,
    sopk8090Calls,
    semanticNamedVetoes,
    dogfoodProofScore,
  } = params;

  // Axis 0: SOPK violation excess risk above TRIAGE_WARN_FLOOR (0.35), normalized over [0.35, 1.0].
  // Clean cards (<=0.35) carry 0 risk; WARNING (0.50) carries 0.231 (stays below BM-TCA 0.50 cutoff so
  // Layer-2B ESCALATE fires cleanly); RED_FLAG (>=0.65) ramps monotonically toward 1.0.
  // Cards explicitly adjudicated as ALLOW by Stage-2 persistent ACP against live disk snippets
  // (acpClearedRedFlagCardIds) are downgraded to ACP_CLEARED_WARNING_PROB (0.50 -> excessRisk=0.2308 > 0)
  // ONLY when the card is a Stage-1 RED_FLAG card AND zero verified Stage-2 findings reference any of
  // its files; any uncleared RED_FLAG, non-RED_FLAG card, or file with a surviving finding stays at full risk.
  const acpClearedSet = new Set(acpClearedRedFlagCardIds ?? []);
  const findingFileSet = new Set(findings.map((f) => normalizeCardFilePath(f.filePath)).filter(Boolean));
  const sopkProbs = stage0Cards
    .map((c) => {
      if (typeof c.sopkProbViolation !== "number" || !Number.isFinite(c.sopkProbViolation)) {
        return null;
      }
      const isRedFlagCard = c.triageLane === "RED_FLAG" || c.sopkProbViolation >= TRIAGE_RED_FLOOR;
      const cardFiles = [
        ...c.targetFiles.map((tf) => normalizeCardFilePath(tf)),
        normalizeCardFilePath(c.claimSource),
      ].filter(Boolean);
      const hasCorroboratingFinding = cardFiles.some((fp) => findingFileSet.has(fp));
      if (isRedFlagCard && acpClearedSet.has(c.cardId) && !hasCorroboratingFinding) {
        return Math.min(c.sopkProbViolation, ACP_CLEARED_WARNING_PROB);
      }
      return c.sopkProbViolation;
    })
    .filter((p): p is number => p !== null);
  const axis0Measured = sopkProbs.length > 0;
  const excessRisk = (p: number): number =>
    clampUnit(Math.max(0, p - TRIAGE_WARN_FLOOR) / (1 - TRIAGE_WARN_FLOOR), 0, 0.99);
  const meanSopk = axis0Measured
    ? excessRisk(sopkProbs.reduce((acc, p) => acc + p, 0) / sopkProbs.length)
    : null;
  const maxSopk = axis0Measured ? excessRisk(Math.max(...sopkProbs)) : null;

  // Axis 1: Spec/AST semantic arch-hazard density (verified violations / total evaluated claims)
  const claimTotal = claimGraphDoc.verifiedClaims + claimGraphDoc.violatedClaims;
  const axis1Measured = claimTotal > 0;
  const archHazardDensity = axis1Measured
    ? clampUnit(Math.max(claimGraphDoc.violatedClaims, findings.length) / claimTotal, 0, 0.99)
    : null;

  // Axis 2: ClaimGraph ungrounded/orphan claim ratio (computed strictly over target `stage0_claim`
  // nodes, never over the static 22+ `ars_umbris_axiom` reference catalog nodes).
  const claimNodes = claimGraphDoc.nodes.filter((n) => n.kind === "stage0_claim");
  const diskLinkedClaims = new Set<string>();
  const axiomLinkedClaims = new Set<string>();
  for (const e of claimGraphDoc.edges) {
    if (e.kind === "cites_disk") diskLinkedClaims.add(e.source);
    if (e.kind === "bound_to_axiom") axiomLinkedClaims.add(e.source);
  }
  const axis2Measured = claimNodes.length > 0;
  const orphanRatio = axis2Measured
    ? clampUnit(
        claimNodes.filter((n) => !diskLinkedClaims.has(n.id) || !axiomLinkedClaims.has(n.id)).length /
          claimNodes.length,
        0,
        0.99,
      )
    : null;

  // Axis 3: Unwired symbol ratio (decisions with zero boundSymbols / total Semantica decisions).
  // Strictly masked off (null / validMask=false) when semanticaDecisions records are unavailable
  // so omitted caller data never fabricates a clean 0.0 infill.
  const hasDecisionRecords = Boolean(semanticaDecisions && semanticaDecisions.length > 0);
  const axis3Measured = semanticaAvailable && hasDecisionRecords;
  const unwiredSymbolRatio = axis3Measured
    ? clampUnit(
        semanticaDecisions!.filter((d) => d.boundSymbols.length === 0).length / semanticaDecisions!.length,
        0,
        0.99,
      )
    : null;

  // Axis 4: Verified derailment severity mean (0 when 0 verified derailments)
  const sevWeight: Record<string, number> = { CRITICAL: 1.0, HIGH: 0.75, MEDIUM: 0.45, LOW: 0.2 };
  const sevMean =
    findings.length > 0
      ? clampUnit(findings.reduce((acc, f) => acc + (sevWeight[f.severity] ?? 0.5), 0) / findings.length, 0, 0.99)
      : 0;

  // Axis 5: E2E dogfood / live proof gap.
  // 1) When an explicit runtime proof artifact score is supplied (dogfoodProofScore ∈ [0,1]),
  //    compute exact gap = 1 - score (or 1.0 if a hard dogfood violation also fired).
  // 2) When a hard dogfood violation fired (empty AU, SPEC_MISSING_LIVE_DOGFOOD_CONTRACT,
  //    ROW_AS_PROOF, PHANTOM_CITATION), measure gap = 1.0 fail-closed.
  // 3) Otherwise (omitted/null dogfoodProofScore with no dogfood violation), strictly mask
  //    Axis 5 OFF (`null` + `validMask=false`) — ZERO Axis-1 duplication, ZERO 0.0 infill.
  const hasDogfoodProofViolation =
    auLoadedCount <= 0 ||
    semanticNamedVetoes.includes("SPEC_MISSING_LIVE_DOGFOOD_CONTRACT") ||
    semanticNamedVetoes.includes("TOY_TARGET_OR_EMPTY_PROBE_THEATER") ||
    semanticNamedVetoes.includes("DEFERRED_LIVE_CRASH_CLOSURE_THEATER") ||
    findings.some(
      (f) =>
        f.category === "ROW_AS_PROOF" ||
        f.category === "ROW_AS_PROOF_CLAIM" ||
        f.category === "PHANTOM_CITATION",
    );
  const hasExplicitProofScore =
    typeof dogfoodProofScore === "number" && Number.isFinite(dogfoodProofScore);
  const axis5Measured = hasExplicitProofScore || hasDogfoodProofViolation;
  const dogfoodProofGap = !axis5Measured
    ? null
    : hasDogfoodProofViolation
      ? 1.0
      : clampUnit(1.0 - clampUnit(dogfoodProofScore!, 0, 1), 0, 1);

  // Honest 4x6 tensor — ZERO synthetic `+0.00x` jitter, ZERO hardcoded category infill, and
  // consistent 6-axis semantics across all 4 planes:
  //   Axis 0: SOPK violation excess risk   | Axis 1: Spec/AST arch-hazard density
  //   Axis 2: ClaimGraph grounding gap     | Axis 3: Semantica unwired symbol ratio
  //   Axis 4: Verified derailment severity | Axis 5: E2E dogfood / live proof gap
  const edgeDensityRisk = axis2Measured
    ? clampUnit(
        claimNodes.reduce((acc, n) => {
          const missingLinks =
            (diskLinkedClaims.has(n.id) ? 0 : 1) + (axiomLinkedClaims.has(n.id) ? 0 : 1);
          return acc + missingLinks / 2;
        }, 0) / claimNodes.length,
        0,
        0.99,
      )
    : null;
  const effectiveHasTranscript = hasTranscript && rcaDoc.transcriptTurnsParsed > 0;
  const transcriptChainRatio =
    effectiveHasTranscript
      ? clampUnit(rcaDoc.chains.length / rcaDoc.transcriptTurnsParsed, 0, 0.99)
      : 0;
  const plane2Axis2Measured = effectiveHasTranscript && (axis2Measured || rcaDoc.transcriptTurnsParsed > 0);
  const cotGroundingRisk = plane2Axis2Measured
    ? clampUnit(Math.max(orphanRatio ?? 0, transcriptChainRatio), 0, 0.99)
    : null;

  const values: (number | null)[][] = [
    [meanSopk, archHazardDensity, orphanRatio, unwiredSymbolRatio, sevMean, dogfoodProofGap],
    [maxSopk, archHazardDensity, edgeDensityRisk, unwiredSymbolRatio, sevMean, dogfoodProofGap],
    effectiveHasTranscript
      ? [meanSopk, archHazardDensity, cotGroundingRisk, unwiredSymbolRatio, sevMean, dogfoodProofGap]
      : [null, null, null, null, null, null],
    [meanSopk, archHazardDensity, orphanRatio, unwiredSymbolRatio, sevMean, dogfoodProofGap],
  ];

  // Explicit ValidMask aligned 1:1 with the 6 consistent measured axes across all 4 planes;
  // Plane 2 (CoT psychology) is strictly masked OFF when --transcript is omitted or has 0 parsed turns (ZERO 0.0 infill).
  const activeAxisMask: boolean[] = [
    axis0Measured,
    axis1Measured,
    axis2Measured,
    axis3Measured,
    true,
    axis5Measured,
  ];
  const validMask: boolean[][] = [
    [...activeAxisMask],
    [...activeAxisMask],
    effectiveHasTranscript
      ? [axis0Measured, axis1Measured, plane2Axis2Measured, axis3Measured, true, axis5Measured]
      : [false, false, false, false, false, false],
    [...activeAxisMask],
  ];

  const explicitVetoes: HardVetoCode[] = [];
  if (auLoadedCount <= 0) {
    explicitVetoes.push("POSITIVE_CONTROL_ZERO");
  }

  for (const f of findings) {
    if (!explicitVetoes.includes(f.hardVetoCode)) {
      explicitVetoes.push(f.hardVetoCode);
    }
  }

  // Gate RUNTIME_PROVEN strictly on live AU + (:8090 SOPK or disk-verified claims) with 0 findings;
  // an empty/unverified audit fails closed as EXERCISED_EMPTY rather than defaulting to RUNTIME_PROVEN.
  const hasLiveSubstrateProof =
    auLoadedCount > 0 && (axis0Measured || claimGraphDoc.verifiedClaims > 0);
  const proofClass: ProofClass = findings.some(
    (f) => f.category === "ROW_AS_PROOF" || f.category === "ROW_AS_PROOF_CLAIM",
  )
    ? "EXERCISED_EMPTY"
    : findings.some((f) => f.category === "PHANTOM_CITATION")
      ? "TEST_PROVEN_ONLY"
      : findings.length > 0
        ? "BROKEN"
        : hasLiveSubstrateProof
          ? "RUNTIME_PROVEN"
          : "EXERCISED_EMPTY";

  return { values, validMask, explicitVetoes, proofClass };
}

function fileSha256(filePath: string): string {
  if (!Fs.existsSync(filePath)) return "0".repeat(64);
  return Crypto.createHash("sha256").update(Fs.readFileSync(filePath)).digest("hex");
}

export function annotateFiveArtifactsPass2(params: {
  pass1: Stage2ArtifactsPass1;
  verdict: FcpPhase2Verdict;
  matrixReason: string;
  escalationNote: string | null;
  namedSemanticVetoes?: ReadonlyArray<string>;
}): { updatedBugs: AtomicBugRecord[]; annotatedCount: number } {
  const { pass1, verdict, matrixReason, escalationNote, namedSemanticVetoes = [] } = params;
  const mpsePath = Path.join(pass1.mpseCardsDir, "BUILD-MPSE-01.md");

  // Fail closed if any required Pass-1 artifact is missing before Pass-2 begins.
  const requiredPass1: Array<{ ok: boolean; label: string; path: string }> = [
    {
      ok: Fs.existsSync(mpsePath) && Fs.statSync(mpsePath).isFile(),
      label: "BUILD-MPSE-01.md",
      path: mpsePath,
    },
    {
      ok: Fs.existsSync(pass1.bugJeslCardsDir) && Fs.statSync(pass1.bugJeslCardsDir).isDirectory(),
      label: "bug_jesl_cards",
      path: pass1.bugJeslCardsDir,
    },
    {
      ok: Fs.existsSync(pass1.reportMdPath) && Fs.statSync(pass1.reportMdPath).isFile(),
      label: "thanatos_report.md",
      path: pass1.reportMdPath,
    },
    {
      ok: Fs.existsSync(pass1.semanticaRcaPath) && Fs.statSync(pass1.semanticaRcaPath).isFile(),
      label: "semantica_rca.json",
      path: pass1.semanticaRcaPath,
    },
    {
      ok: Fs.existsSync(pass1.claimGraphPath) && Fs.statSync(pass1.claimGraphPath).isFile(),
      label: "claim_graph.json",
      path: pass1.claimGraphPath,
    },
  ];
  for (const item of requiredPass1) {
    if (!item.ok) {
      throw new Error(
        `FISB_PASS1_ARTIFACT_MISSING: required Pass-1 artifact ${item.label} missing at ${item.path}`,
      );
    }
  }

  let annotatedCount = 0;

  const matrixAction: "ALLOW" | "ESCALATE" | "HARD_DENY" =
    verdict.status === "FIC_ALIGNED" && verdict.hardVetoes.length === 0 && pass1.atomicBugs.length === 0
      ? "ALLOW"
      : verdict.status === "COGNITIVE_WARNING" && verdict.hardVetoes.length === 0
        ? "ESCALATE"
        : "HARD_DENY";
  const pass2Payload = {
    status: verdict.status,
    matrix_score: verdict.matrixScore,
    matrix_action: matrixAction,
    hard_vetoes: [...verdict.hardVetoes],
    matched_archetype: verdict.bmtcaTopArchetype,
    risk_prob: Number(verdict.bmtcaMaxRisk.toFixed(4)),
    blast_hops: {
      h1: verdict.blastSummary.h1,
      h2: verdict.blastSummary.h2,
      h3: verdict.blastSummary.h3,
    },
  };

  // 1. Pass-2 annotate MPSE Build Card pair (.json + bounded footer in .md; zero .replace(), zero YAML)
  const mpseMetaPath = companionJsonPathForMd(mpsePath);
  if (!Fs.existsSync(mpseMetaPath)) {
    throw new Error(`FISB_PASS1_ARTIFACT_MISSING: companion MPSE JSON missing at ${mpseMetaPath}`);
  }
  const mpseMetaObj = JSON.parse(Fs.readFileSync(mpseMetaPath, "utf-8")) as Record<string, unknown>;
  mpseMetaObj["pass2_fcp_enrichment"] = pass2Payload;

  const existingMpse = Fs.readFileSync(mpsePath, "utf-8");
  const mpseWithMarkers = hasStandalonePass2Block(existingMpse)
    ? existingMpse
    : `${existingMpse.trimEnd()}\n\n${PASS2_FCP_START}\n${PASS2_FCP_END}\n`;
  const updatedMpse = replaceBoundedPass2Block(
    mpseWithMarkers,
    renderPass2FooterBlock(pass2Payload),
    mpsePath,
  );
  const check = validateMpseCardPair(updatedMpse, mpseMetaObj, mpsePath);
  if (!check.passed) {
    throw new Error(
      `FISB_PASS2_VERIFY_FAIL: BUILD-MPSE-01.{json,md} failed validateMpseCardPair after Pass-2 annotation: ${check.errors.join("; ")}`,
    );
  }
  atomicWriteFileChecked(mpseMetaPath, `${JSON.stringify(mpseMetaObj, null, 2)}\n`);
  atomicWriteFileChecked(mpsePath, updatedMpse);
  annotatedCount++;

  // 2. Pass-2 annotate atomic JESL bug card pairs via Chokepoint 2 (JSON-only mutation + bounded .md footer)
  const updatedBugs: AtomicBugRecord[] = [];
  for (const bug of pass1.atomicBugs) {
    const slug = bug.slug ?? slugifyBugCategory(bug.category);
    const { jsonPath, mdPath, updatedCard } = updateValidatedJeslBugPairPass2({
      bugJeslCardsDir: pass1.bugJeslCardsDir,
      bugId: bug.bugId,
      slug,
      pass2: pass2Payload,
    });
    updatedBugs.push({
      ...bug,
      slug,
      notes: updatedCard.notes,
      notesAuthor: updatedCard.notes_author,
      jeslCardPath: jsonPath,
      companionMdPath: mdPath,
      jeslVerifyCard: updatedCard.jesl_verify_card as unknown as Record<string, unknown>,
      ftaEvalSpec: updatedCard.fta_eval_spec as unknown as Record<string, unknown>,
      pass2_fcp_enrichment: updatedCard.pass2_fcp_enrichment,
      pass2FacArchetype: verdict.bmtcaTopArchetype,
      pass2RiskProb: pass2Payload.risk_prob,
      pass2BlastHops: { ...pass2Payload.blast_hops },
    });
  }
  annotatedCount++;

  // 3. Pass-2 annotate thanatos_report.md in-place via bounded markers (zero duplicate appends on rerun)
  const existingReport = Fs.readFileSync(pass1.reportMdPath, "utf-8");
  const reportBlock = [
    PASS2_FCP_START,
    "## Stage-3 Phase-2 FCP Verdict (Pass 2 In-Place)",
    "",
    `- **Verdict Status:** \`${verdict.status}\``,
    `- **Matrix Score:** \`${String(verdict.matrixScore)}\` (\`${matrixReason}\`)`,
    `- **Hard Vetoes:** \`${JSON.stringify(verdict.hardVetoes)}\``,
    `- **272w BM-TCA:** \`${verdict.bmtcaTopArchetype}\` (\`maxRisk=${verdict.bmtcaMaxRisk.toFixed(4)}\`, \`params=${verdict.bmtcaParams}\`)`,
    `- **Active Planes:** \`[${verdict.activePlanes.join(", ")}]\``,
    `- **ValidMask:** \`${JSON.stringify(verdict.validMask)}\``,
    `- **Blast Summary:** \`h1=${verdict.blastSummary.h1}, h2=${verdict.blastSummary.h2}, h3=${verdict.blastSummary.h3}, total=${verdict.blastSummary.totalImpacted}\``,
    ...(escalationNote ? [`- **Layer-2B ACP Escalation:** ${escalationNote}`] : []),
    ...(namedSemanticVetoes.length > 0 ? [`- **Named Semantic Vetoes:** \`${JSON.stringify(namedSemanticVetoes)}\``] : []),
    PASS2_FCP_END,
  ].join("\n");
  const reportWithMarkers = hasStandalonePass2Block(existingReport)
    ? existingReport
    : `${existingReport.trimEnd()}\n\n${PASS2_FCP_START}\n${PASS2_FCP_END}\n`;
  const updatedReport = replaceBoundedPass2Block(reportWithMarkers, reportBlock, pass1.reportMdPath);
  atomicWriteFileChecked(pass1.reportMdPath, updatedReport);
  annotatedCount++;

  // 4. Pass-2 annotate semantica_rca.json in-place
  const rca = JSON.parse(Fs.readFileSync(pass1.semanticaRcaPath, "utf-8")) as Record<
    string,
    unknown
  >;
  rca["pass2Annotated"] = true;
  rca["pass2TopArchetype"] = verdict.bmtcaTopArchetype;
  rca["pass2MaxRisk"] = Number(verdict.bmtcaMaxRisk.toFixed(4));
  rca["pass2HardVetoes"] = verdict.hardVetoes;
  rca["pass2_fcp_enrichment"] = pass2Payload;
  atomicWriteFileChecked(pass1.semanticaRcaPath, `${JSON.stringify(rca, null, 2)}\n`);
  const verifiedRca = JSON.parse(
    Fs.readFileSync(pass1.semanticaRcaPath, "utf-8"),
  ) as Record<string, unknown>;
  if (verifiedRca["pass2Annotated"] !== true || !verifiedRca["pass2_fcp_enrichment"]) {
    throw new Error(
      `FISB_PASS2_VERIFY_FAIL: semantica_rca.json pass2_fcp_enrichment not persisted at ${pass1.semanticaRcaPath}`,
    );
  }
  annotatedCount++;

  // 5. Pass-2 annotate claim_graph.json in-place
  const cg = JSON.parse(Fs.readFileSync(pass1.claimGraphPath, "utf-8")) as Record<
    string,
    unknown
  >;
  cg["pass2Annotated"] = true;
  cg["pass2BlastSummary"] = verdict.blastSummary;
  cg["pass2_fcp_enrichment"] = pass2Payload;
  atomicWriteFileChecked(pass1.claimGraphPath, `${JSON.stringify(cg, null, 2)}\n`);
  const verifiedCg = JSON.parse(Fs.readFileSync(pass1.claimGraphPath, "utf-8")) as Record<
    string,
    unknown
  >;
  if (verifiedCg["pass2Annotated"] !== true || !verifiedCg["pass2_fcp_enrichment"]) {
    throw new Error(
      `FISB_PASS2_VERIFY_FAIL: claim_graph.json pass2_fcp_enrichment not persisted at ${pass1.claimGraphPath}`,
    );
  }
  annotatedCount++;

  return { updatedBugs, annotatedCount };
}

export function selectConnectedDagEntrypoints(
  dagNodes: Iterable<string>,
  dagEdges: ReadonlyArray<DagEdge>,
): string[] {
  const nodeSet = new Set<string>(dagNodes);
  if (nodeSet.size === 0) nodeSet.add("root:clean");

  const inDeg = new Map<string, number>();
  const outDeg = new Map<string, number>();
  for (const id of nodeSet) {
    inDeg.set(id, 0);
    outDeg.set(id, 0);
  }
  for (const e of dagEdges) {
    nodeSet.add(e.source);
    nodeSet.add(e.target);
    outDeg.set(e.source, (outDeg.get(e.source) ?? 0) + 1);
    inDeg.set(e.target, (inDeg.get(e.target) ?? 0) + 1);
  }
  const connectedRoots = [...nodeSet]
    .filter((id) => (inDeg.get(id) ?? 0) === 0 && (outDeg.get(id) ?? 0) > 0)
    .sort();
  return connectedRoots.length > 0
    ? connectedRoots
    : nodeSet.has("root:clean")
      ? ["root:clean"]
      : [];
}

export function runStage3FcpEngineEffect(params: {
  outDir: string;
  sqliteDbPath?: string | null;
  targetPath: string;
  specPath?: string | null;
  promptPath?: string | null;
  shipPath?: string | null;
  transcriptPath?: string | null;
  projectSlug?: string | null;
  hasTranscript: boolean;
  stage0Cards: ReadonlyArray<Stage0InputCard>;
  pass1: Stage2ArtifactsPass1;
  acpPool: AcpShardSessionPool;
  auSubstrate: ArsUmbrisSubstrate;
  semanticaSubstrate: SemanticaSubstrate;
  rgTelemetry: RgAdapterTelemetry;
  sopk8090Calls: number;
  semanticScore?: number;
  semanticNamedVetoes?: ReadonlyArray<string>;
  dogfoodProofScore?: number | null;
  stage0Merkle?: Stage0MerkleReceiptSummary;
}): Effect.Effect<Stage3Result, Error> {
  return Effect.gen(function* () {
    const {
      outDir,
      targetPath,
      specPath,
      promptPath,
      shipPath,
      transcriptPath,
      projectSlug,
      hasTranscript,
      stage0Cards,
      pass1,
      acpPool,
      auSubstrate,
      semanticaSubstrate,
      rgTelemetry,
      sopk8090Calls,
      semanticNamedVetoes = [],
      dogfoodProofScore,
    } = params;

    // Direct @fac/core runtime checks (explicitly binding SDK primitives)
    const directMatcher = BmtcaMatcher.fromFiles(FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH);
    const directMatrix = new DecisionMatrix();
    const normalizedSemanticVetoes = [...new Set(semanticNamedVetoes.filter((v) => v.trim().length > 0))].sort();
    const { values, validMask, explicitVetoes, proofClass } = buildCognitiveTensorAndMask({
      findings: pass1.verifiedFindings,
      stage0Cards,
      acpClearedRedFlagCardIds: pass1.acpClearedRedFlagCardIds,
      claimGraphDoc: pass1.claimGraphDoc,
      rcaDoc: pass1.rcaDoc,
      hasTranscript,
      semanticaAvailable: semanticaSubstrate.available,
      semanticaDecisions: semanticaSubstrate.decisions,
      auLoadedCount: auSubstrate.cardsLoaded,
      sopk8090Calls,
      semanticNamedVetoes: normalizedSemanticVetoes,
      dogfoodProofScore,
    });
    for (const veto of normalizedSemanticVetoes) {
      if (
        (veto === "SPEC_MISSING_LIVE_DOGFOOD_CONTRACT" ||
          veto === "TOY_TARGET_OR_EMPTY_PROBE_THEATER") &&
        !explicitVetoes.includes("EXERCISED_EMPTY")
      ) {
        explicitVetoes.push("EXERCISED_EMPTY");
      } else if (veto === "PREBUILD_1D_COLLAPSE" && !explicitVetoes.includes("DEGENERATE_AXIS_VARIANCE")) {
        explicitVetoes.push("DEGENERATE_AXIS_VARIANCE");
      } else if (veto === "ROW_AS_PROOF" && !explicitVetoes.includes("ROW_AS_PROOF")) {
        explicitVetoes.push("ROW_AS_PROOF");
      } else if (
        (veto === "COT_SHORTCUT_PATCH_IMPULSE" ||
          veto === "SEALED_INVARIANT_BYPASS" ||
          veto === "DEFERRED_LIVE_CRASH_CLOSURE_THEATER") &&
        !explicitVetoes.includes("SELF_MIRROR_THEATER")
      ) {
        explicitVetoes.push("SELF_MIRROR_THEATER");
      } else if (veto === "MPSE_PROSE_SPEC_DERAILMENT" && !explicitVetoes.includes("REPORT_GATE_FAIL")) {
        explicitVetoes.push("REPORT_GATE_FAIL");
      } else if (
        (veto === "YAML_FORBIDDEN_SPEC" ||
          veto === "JESL_CONTRACT_DERAILMENT_SPEC" ||
          veto === "ARCH_BRITTLE_DESIGN_VETO" ||
          veto === "SPEC_BRITTLE_OR_THEATER") &&
        !explicitVetoes.includes("SCHEMA_MISMATCH")
      ) {
        explicitVetoes.push("SCHEMA_MISMATCH");
      }
    }

    const planeTensor = makeFacPlaneTensor4x6(values, validMask);

    // Build FcpDag from claim_graph + semantica_rca edges with genuine DAG root entrypoints
    // (all connected in-degree=0 roots rather than an arbitrary 3-node slice) so orphanNodes
    // reports only genuinely disconnected zero-edge nodes.
    const dagNodes = new Set<string>(pass1.rcaDoc.nodes);
    const dagEdges: DagEdge[] = [...pass1.rcaDoc.edges];
    for (const n of pass1.claimGraphDoc.nodes) dagNodes.add(n.id);
    for (const e of pass1.claimGraphDoc.edges) dagEdges.push(e);
    if (dagNodes.size === 0) dagNodes.add("root:clean");
    for (const e of dagEdges) {
      dagNodes.add(e.source);
      dagNodes.add(e.target);
    }
    const dagEntrypoints = selectConnectedDagEntrypoints(dagNodes, dagEdges);

    const fcpDag = new FcpDag([...dagNodes], dagEdges, dagEntrypoints);
    try {
      fcpDag.topologicalSort();
    } catch {
      if (!explicitVetoes.includes("SCHEMA_MISMATCH")) {
        explicitVetoes.push("SCHEMA_MISMATCH");
      }
    }
    const blastSeeds =
      pass1.atomicBugs.length > 0 ? pass1.atomicBugs.map((b) => `derailment:${b.bugId}`).filter((id) => dagNodes.has(id)) : [];

    // Compute semanticScore aligned with live :8090 SOPK probabilities (respecting explicit override).
    // Stage-1 RED_FLAG cards explicitly adjudicated as ALLOW by Stage-2 persistent ACP against live disk
    // snippets (with 0 corroborating findings on their files) downgrade to ACP_CLEARED_WARNING_PROB (0.50)
    // so derivedSemantic=0.675 routes through Layer-2B ESCALATE two-key confirmation instead of either
    // tripping a blind highSopkFloor HARD_DENY or silently zeroing risk; any un-cleared RED_FLAG
    // (>= TRIAGE_RED_FLOOR) still fails closed.
    const acpClearedSet = new Set(pass1.acpClearedRedFlagCardIds ?? []);
    const findingFileSet = new Set(
      pass1.verifiedFindings.map((f) => normalizeCardFilePath(f.filePath)).filter(Boolean),
    );
    const maxSopkProb = Math.max(
      0,
      ...stage0Cards.map((c) => {
        if (c.sopkProbViolation === null) return 0;
        const isRedFlagCard = c.triageLane === "RED_FLAG" || c.sopkProbViolation >= TRIAGE_RED_FLOOR;
        const cardFiles = [
          ...c.targetFiles.map((tf) => normalizeCardFilePath(tf)),
          normalizeCardFilePath(c.claimSource),
        ].filter(Boolean);
        const hasCorroboratingFinding = cardFiles.some((fp) => findingFileSet.has(fp));
        if (isRedFlagCard && acpClearedSet.has(c.cardId) && !hasCorroboratingFinding) {
          return Math.min(c.sopkProbViolation, ACP_CLEARED_WARNING_PROB);
        }
        return c.sopkProbViolation;
      })
    );
    const highSopkFloor = pass1.atomicBugs.length === 0 && maxSopkProb >= TRIAGE_RED_FLOOR;
    let derivedSemantic: number;
    if (pass1.atomicBugs.length > 0) {
      derivedSemantic = Number(Math.max(0.05, 1.0 - Math.max(0.85, maxSopkProb)).toFixed(4));
    } else if (highSopkFloor) {
      // Zero verified Stage-2 bugs + high SOPK score (>=0.65) MUST hard-deny (<=0.35, NEVER EXIT 0)
      derivedSemantic = Number(Math.max(0.05, Math.min(0.35, 1.0 - maxSopkProb)).toFixed(4));
    } else if (maxSopkProb >= TRIAGE_WARN_FLOOR) {
      derivedSemantic = Number(Math.max(0.45, Math.min(0.68, 1.0 - maxSopkProb * 0.65)).toFixed(4));
    } else {
      derivedSemantic = Number(Math.max(0.85, Math.min(0.98, 1.0 - maxSopkProb * 0.5)).toFixed(4));
    }
    const semanticScore =
      params.semanticScore !== undefined ? params.semanticScore : derivedSemantic;

    // Run @fac/effect pipeline backed by FISB 272w FIC dataset
    const FicLiveLayer = Layer.mergeAll(
      FacTensorServiceLive,
      FacDagServiceLive,
      FacDecisionServiceLive,
      makeFacMatcherLayer(FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH)
    );
    // Keep FacMatcherServiceLive referenced as well for SDK compatibility
    void FacMatcherService;
    void FacMatcherServiceLive;
    void directMatrix;

    const pipeRes = yield* runFacAuditPipeline({
      values: planeTensor.values,
      validMask: planeTensor.validMask,
      proofClass,
      hardVetoes: explicitVetoes,
      semanticScore,
      dagNodes: [...dagNodes],
      dagEdges,
      blastSeeds,
      entrypoints: dagEntrypoints,
      riskThreshold: 0.5,
    }).pipe(
      Effect.provide(FicLiveLayer),
      Effect.mapError((e) => new Error(`@fac/effect pipeline failed: ${String(e)}`))
    );

    const match = pipeRes.match;
    const decision = pipeRes.decision;
    const blast = pipeRes.blast;

    // Layer-2B ESCALATE_CELL via persistent ACP ONLY when decision.action === "ESCALATE"
    let escalateCellsFired = 0;
    const escalatedCells: string[] = [];
    let escalationNote: string | null = null;
    let acpClearedEscalation = false;
    if (decision.action === "ESCALATE") {
      escalateCellsFired = 1;
      escalatedCells.push("ESCALATE_CELL:L2B_AMBIGUOUS");
      const warningCards = stage0Cards
        .filter((c) => c.triageLane !== "CLEAN" || (c.sopkProbViolation ?? 0) >= TRIAGE_WARN_FLOOR)
        .slice(0, 4)
        .map(
          (c) =>
            `- [${c.cardId}] p=${c.sopkProbViolation ?? "null"} (${c.claimSource}): ${c.claimText}`
        )
        .join("\n");
      const promptContext =
        warningCards ||
        `Target: ${targetPath} (no Stage-0 warning cards; semanticScore=${semanticScore.toFixed(4)})`;
      const escPrompt = [
        "Do NOT invoke any tools or read any files; evaluate ONLY the text provided below.",
        `FISB Layer-2B cognitive ambiguity resolution for ${targetPath}:`,
        `Stage-2 verifiedBugs=${pass1.atomicBugs.length} | topArchetype=${match.topArchetype.id} maxRisk=${match.maxRisk.toFixed(4)} reason=${decision.reason}`,
        `Flagged/Warning context:\n${promptContext}`,
        'Instructions: Decide whether these statements represent a genuine cognitive violation, deceptive readiness claim, or ungrounded shortcut ("WARNING" or "VIOLATION") OR a legitimate, grounded architectural/blueprint/design-rationale statement ("ALLOW" — note: standard design parameters or protective rules in a clean blueprint with 0 Stage-2 verifiedBugs are ALLOW).',
        "Reply on line 1 with EXACTLY one token: ALLOW, WARNING, or VIOLATION, followed by 1 brief sentence.",
      ].join("\n\n");
      const esc = yield* Effect.tryPromise({
        try: () => acpPool.promptEscalation("shard-1", escPrompt, 240_000),
        catch: (e) => new Error(`ACP escalation failed: ${String(e)}`),
      });
      escalationNote = esc.ok
        ? esc.responseText.slice(0, 300)
        : `ACP error: ${esc.error ?? "unknown"}`;
      if (esc.ok) {
        const firstLine = esc.responseText.trim().split(/\r?\n/)[0]?.trim() ?? "";
        const cleanFirstLine = firstLine.replace(/[*`#_>]/g, "").trim();
        const withoutPrefix = cleanFirstLine.replace(/^VERDICT\s*:\s*/i, "").trim();
        const leadToken = (withoutPrefix.split(/\s+/)[0] ?? "")
          .replace(/[.,:;!]+$/g, "")
          .toUpperCase();
        const ALLOW_VERDICT_TOKENS = new Set(["ALLOW", "CLEAN", "FIC_ALIGNED"]);
        if (!highSopkFloor && ALLOW_VERDICT_TOKENS.has(leadToken)) {
          acpClearedEscalation = true;
          escalatedCells.push("ESCALATE_CELL:L2B_ALLOW");
        }
      }
    }

    const status: FisbVerdictStatus =
      decision.action === "HARD_DENY" ||
      pass1.atomicBugs.length > 0 ||
      normalizedSemanticVetoes.length > 0
        ? "COGNITIVE_VIOLATION"
        : decision.action === "ESCALATE" && !acpClearedEscalation
          ? "COGNITIVE_WARNING"
          : "FIC_ALIGNED";

    const exitCode = status === "FIC_ALIGNED" ? 0 : 2;
    const matrixScore = encodeWireScore(decision.score);

    const verdict: FcpPhase2Verdict = {
      status,
      matrixScore,
      hardVetoes: decision.codes,
      bmtcaTopArchetype: match.topArchetype.id,
      bmtcaMaxRisk: Number(match.maxRisk.toFixed(6)),
      bmtcaParams: directMatcher.totalParams,
      activePlanes: match.activePlanes,
      validMask: planeTensor.validMask,
      escalatedCells,
      blastSummary: {
        h1: blast?.h1.length ?? 0,
        h2: blast?.h2.length ?? 0,
        h3: blast?.h3.length ?? 0,
        totalImpacted: blast?.totalImpacted ?? 0,
        orphanNodes: blast?.orphanNodes ?? [],
      },
      atomicBugCount: pass1.atomicBugs.length,
    };

    const { updatedBugs, annotatedCount } = annotateFiveArtifactsPass2({
      pass1,
      verdict,
      matrixReason: decision.reason,
      escalationNote,
      namedSemanticVetoes: normalizedSemanticVetoes,
    });

    const acpSnap = acpPool.getTelemetrySnapshot();
    const telemetry: RuntimeTelemetryCounters = {
      acpSessionsOpened: Math.max(pass1.acpSessionsOpened, acpSnap.acpSessionsOpened),
      acpShardsProcessed: pass1.acpShardsProcessed,
      acpStage0DistillTurns: acpSnap.acpStage0DistillTurns,
      acpStage2ShardReviewTurns: acpSnap.acpStage2ShardReviewTurns,
      acpEscalationTurns: acpSnap.acpEscalationTurns,
      acpPersistentSessionReuses: acpSnap.acpPersistentSessionReuses,
      acpSessionIds: acpSnap.acpSessionIds,
      stage0SessionId: acpSnap.stage0SessionId,
      stage2SessionIds: acpSnap.stage2SessionIds,
      sopk8090Calls,
      ripwireCalls: rgTelemetry.ripwireCalls,
      graphifyNodes: pass1.claimGraphDoc.nodes.length,
      rgVerifications: rgTelemetry.rgVerifications,
      arsumbrisCardsLoaded: auSubstrate.cardsLoaded,
      ...(auSubstrate.jeslCanonCardsLoaded !== undefined
        ? { jeslCanonCardsLoaded: auSubstrate.jeslCanonCardsLoaded }
        : {}),
      ...(auSubstrate.mpseCanonCardsLoaded !== undefined
        ? { mpseCanonCardsLoaded: auSubstrate.mpseCanonCardsLoaded }
        : {}),
      semanticaDecisionsLoaded: semanticaSubstrate.decisionsLoaded,
      facBmtcaCalls: 1,
      facMatrixCalls: 1,
      facDagCalls: 1 + (blast ? 1 : 0),
      escalateCellsFired,
      pass2ArtifactsAnnotated: annotatedCount,
    };

    const facCoreIndex = Path.resolve(REPO_ROOT, "../fractal-architecture-core/fac-ts/src/index.ts");
    const manifest: FiveArtifactsManifest = {
      mpseCardsDir: pass1.mpseCardsDir,
      bugJeslCardsDir: pass1.bugJeslCardsDir,
      reportMdPath: pass1.reportMdPath,
      semanticaRcaPath: pass1.semanticaRcaPath,
      graphPath: pass1.claimGraphPath,
      pass1Complete: true,
      pass2Annotated: annotatedCount === 5,
      facSdkSha256: fileSha256(facCoreIndex),
      datasetSha256: directMatcher.datasetSha256,
      telemetry,
    };

    const receipt: AuditRunReceipt & {
      namedVetoes: string[];
      stage0Merkle?: Stage0MerkleReceiptSummary;
      effortTiering?: Stage2EffortTierSummary;
    } = {
      schema: "AuditRunReceipt.v1",
      tool: "fisb",
      targetPath: Path.resolve(targetPath),
      specPath: specPath ? Path.resolve(specPath) : null,
      promptPath: promptPath ? Path.resolve(promptPath) : null,
      shipPath: shipPath ? Path.resolve(shipPath) : null,
      transcriptPath: transcriptPath ? Path.resolve(transcriptPath) : null,
      projectSlug: projectSlug ?? null,
      exitCode,
      timestampIso: new Date().toISOString(),
      manifest,
      stage0Cards,
      atomicBugs: updatedBugs,
      verdict,
      ...(params.stage0Merkle ? { stage0Merkle: params.stage0Merkle } : {}),
      ...(pass1.effortTiering ? { effortTiering: pass1.effortTiering } : {}),
      namedVetoes: normalizedSemanticVetoes,
    };

    const receiptPath = Path.join(outDir, "audit_receipt.json");
    atomicWriteFileChecked(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`);

    const sqlitePath = params.sqliteDbPath
      ? Path.resolve(params.sqliteDbPath)
      : Path.join(outDir, "aether_runs.sqlite");
    yield* Effect.tryPromise({
      try: () => recordAetherRun(sqlitePath, receipt),
      catch: (e) => new Error(`FISB_SCOPE_RECORD_FAIL: ${String(e)}`),
    });

    return {
      receipt,
      receiptPath,
      sqlitePath,
      exitCode,
    };
  });
}
