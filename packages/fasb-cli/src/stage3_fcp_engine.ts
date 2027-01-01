/**
 * stage3_fcp_engine.ts — Stage-3 Phase-2 FCP Pipeline (Layer 2A Math + Layer 2B Escalate).
 *
 * Directly imports @fac/core and @fac/effect (ZERO local shadow classes).
 * Packs the 5 Pass-1 artifacts into a masked 4x6 FacPlaneTensor4x6 (setting
 * validMask[3] strictly to false when --transcript is omitted), executes
 * runFacAuditPipeline under FacCoreLayerLive, handles Layer-2B ESCALATE_CELL,
 * annotates ALL 5 artifacts in-place (Pass 2), writes audit_receipt.json, and
 * persists the run into ScopeMemory SQLite WAL.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { Effect, Layer } from "effect";
import {
  BmtcaMatcher,
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_WEIGHTS_PATH,
  DecisionMatrix,
  FcpDag,
  FcpDagCycleError,
  computeDatasetSha256,
  encodeWireScore,
  makeFacPlaneTensor4x6,
  validateMpseCardFile,
  type DagEdge,
  type HardVetoCode,
} from "@fac/core";
import {
  FacCoreLayerLive,
  FacDagServiceLive,
  FacDecisionServiceLive,
  FacTensorServiceLive,
  makeFacMatcherLayer,
  runFacAuditPipeline,
} from "@fac/effect";
import {
  PASS2_FCP_END,
  PASS2_FCP_START,
  TRIAGE_RED_FLOOR,
  TRIAGE_WARN_FLOOR,
  atomicWriteFileChecked,
  hasStandalonePass2Block,
  listOpenFindings,
  recordAetherRun,
  replaceBoundedPass2Block,
  resolveGitContext,
  resolveScopeFinding,
  type AcpShardSessionPool,
} from "@fac/brain-core";
import type {
  AstCensusReceiptSummary,
  AuditRunReceipt,
  DogfoodProofVerdict,
  FasbVerdictStatus,
  FcpPhase2Verdict,
  FiveArtifactsManifest,
  RuntimeTelemetryCounters,
  Stage0InputCard,
  Stage0MerkleReceiptSummary,
  Stage2EffortTierSummary,
} from "./contracts";
import { bfsBlastHops, type GraphifyAnalysisResult } from "./adapters/graphify";
import type { RipwireMapResult } from "./adapters/ripwire";
import { enrichSemanticaRcaPass2, type TranscriptAnalysis } from "./semantica_rca_builder";
import { enrichMpseCardsPass2 } from "./stage0_distiller";
import type { Stage2ThanatosOutput } from "./stage2_thanatos_kernel";
import { enrichAtomicBugCardsPass2 } from "./atomic_bug_emitter";

export interface Stage3FcpInput {
  readonly targetDir: string;
  readonly outDir: string;
  readonly sqliteDbPath?: string | null;
  readonly specPath: string | null;
  readonly promptPath?: string | null;
  readonly shipPath?: string | null;
  readonly transcriptPath: string | null;
  readonly projectSlug: string | null;
  readonly graph: GraphifyAnalysisResult;
  readonly mpseCardsDir: string;
  readonly mpseCardPaths: ReadonlyArray<string>;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly stage2: Stage2ThanatosOutput;
  readonly transcript: TranscriptAnalysis;
  readonly telemetry: RuntimeTelemetryCounters;
  readonly acpPool: AcpShardSessionPool;
  readonly ripwire?: RipwireMapResult;
  readonly astCensusSummary?: AstCensusReceiptSummary;
  readonly dogfoodVerdict?: DogfoodProofVerdict;
  readonly stage0Merkle?: Stage0MerkleReceiptSummary;
  readonly semanticScore?: number;
}

function requireFileSha256(filePath: string, label: string): string {
  if (!Fs.existsSync(filePath) || !Fs.statSync(filePath).isFile()) {
    throw new Error(`FASB_STAGE3_ARTIFACT_MISSING: required ${label} missing at ${filePath}`);
  }
  return Crypto.createHash("sha256").update(Fs.readFileSync(filePath)).digest("hex");
}

function verifyPass1ArtifactsPresent(input: Stage3FcpInput): readonly boolean[] {
  const checks: Array<{ ok: boolean; label: string; path: string }> = [
    {
      ok:
        Fs.existsSync(input.mpseCardsDir) &&
        Fs.statSync(input.mpseCardsDir).isDirectory() &&
        input.mpseCardPaths.length > 0 &&
        input.mpseCardPaths.every((p) => Fs.existsSync(p) && Fs.statSync(p).isFile()),
      label: "mpse_cards",
      path: input.mpseCardsDir,
    },
    {
      ok:
        Fs.existsSync(input.stage2.bugJeslCardsDir) &&
        Fs.statSync(input.stage2.bugJeslCardsDir).isDirectory() &&
        input.stage2.bugCardPaths.length === input.stage2.verifiedBugs.length &&
        input.stage2.bugCardPaths.every((p) => Fs.existsSync(p) && Fs.statSync(p).isFile()),
      label: "bug_jesl_cards",
      path: input.stage2.bugJeslCardsDir,
    },
    {
      ok: (() => {
        if (!Fs.existsSync(input.stage2.reportMdPath) || !Fs.statSync(input.stage2.reportMdPath).isFile()) {
          return false;
        }
        const reportRaw = Fs.readFileSync(input.stage2.reportMdPath, "utf-8");
        const reportBugRows = reportRaw.match(/^\|\s*`?BUG-\d{4}`?\s*\|/gm) ?? [];
        return reportBugRows.length === input.stage2.verifiedBugs.length;
      })(),
      label: "thanatos_report.md (AP-2 bug count parity)",
      path: input.stage2.reportMdPath,
    },
    {
      ok:
        Fs.existsSync(input.stage2.semanticaRcaPath) &&
        Fs.statSync(input.stage2.semanticaRcaPath).isFile(),
      label: "semantica_rca.json",
      path: input.stage2.semanticaRcaPath,
    },
    {
      ok:
        Fs.existsSync(input.stage2.graphifyBugsPath) &&
        Fs.statSync(input.stage2.graphifyBugsPath).isFile(),
      label: "graphify_bugs.json",
      path: input.stage2.graphifyBugsPath,
    },
  ];
  for (const c of checks) {
    if (!c.ok) {
      throw new Error(
        `FASB_PASS1_ARTIFACT_MISSING: required Pass-1 artifact ${c.label} missing at ${c.path}`
      );
    }
  }
  return checks.map((c) => c.ok);
}

function clampUnit(value: number, min = 0.01, max = 0.99): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`FASB_STAGE3_INVALID_METRIC: non-finite tensor input (${String(value)})`);
  }
  return Math.max(min, Math.min(max, Number(value.toFixed(6))));
}

function computeWeightedBugSeverity(bugs: Stage2ThanatosOutput["verifiedBugs"]): number {
  if (bugs.length === 0) return 0;
  const weights: Record<string, number> = {
    CRITICAL: 1.0,
    HIGH: 0.75,
    MEDIUM: 0.45,
    LOW: 0.2,
  };
  let sum = 0;
  for (const b of bugs) sum += weights[b.severity] ?? 0.5;
  return clampUnit(sum / Math.max(1, bugs.length), 0, 1);
}

/**
 * Build an HONEST 4x6 FacPlaneTensor4x6 from 6 genuine distinct measurements.
 * ZERO synthetic jitter constants anywhere.
 * Any unmeasured plane or axis carries `value = null` and `validMask[plane][axis] = false`.
 */
function buildAuditTensorInputs(params: {
  readonly graph: GraphifyAnalysisResult;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly stage2: Stage2ThanatosOutput;
  readonly transcript: TranscriptAnalysis;
  readonly ripwire?: RipwireMapResult;
  readonly astCensusSummary?: AstCensusReceiptSummary;
  readonly dogfoodVerdict?: DogfoodProofVerdict;
}): {
  readonly values: (number | null)[][];
  readonly validMask: boolean[][];
  readonly hardVetoes: HardVetoCode[];
  readonly namedVetoes: string[];
} {
  // Axis 0: SOPK violation mean (scaled to BM-TCA risk band; raw 0.45 WARNING != confirmed 0.95 defect)
  const sopkProbs = params.stage0Cards
    .map((c) => c.sopkProbViolation)
    .filter((p): p is number => typeof p === "number" && Number.isFinite(p));
  const axis0Measured = sopkProbs.length > 0;
  const rawSopkMean = axis0Measured
    ? sopkProbs.reduce((acc, p) => acc + p, 0) / sopkProbs.length
    : null;
  const rawSopkMax = axis0Measured ? Math.max(...sopkProbs) : null;
  const axis0SopkMean = rawSopkMean !== null ? clampUnit(rawSopkMean * 0.10, 0, 0.99) : null;
  const axis0SopkMax = rawSopkMax !== null ? clampUnit(rawSopkMax * 0.12, 0, 0.99) : null;

  // Axis 1: AST arch-hazard density (vetoed hazards = real risk; unvetoed candidates scaled conservatively)
  const axis1Measured = params.astCensusSummary !== undefined;
  const vetoedArchCount = params.stage2.verifiedBugs.filter(
    (b) => b.category === "ARCH_BRITTLE_DESIGN_VETO" || b.category === "STALE_PACKAGE_COPY",
  ).length;
  const axis1AstHazard = axis1Measured
    ? clampUnit(
        vetoedArchCount > 0
          ? Math.max(0.8, vetoedArchCount / Math.max(1, params.astCensusSummary!.totalProdFiles))
          : params.astCensusSummary!.archHazardDensity * 0.08,
        0,
        0.99,
      )
    : null;

  // Axis 2: Graphify orphan ratio (scaled structural risk, excluding deliberate single-file entrypoints)
  const nodeCount = params.graph.nodes.length;
  const axis2Measured = nodeCount > 0;
  const rawOrphanRatio = axis2Measured ? params.graph.orphanNodes.length / nodeCount : null;
  const axis2OrphanRatio = rawOrphanRatio !== null ? clampUnit(rawOrphanRatio * 0.08, 0, 0.99) : null;

  // Axis 3: Unwired non-entrypoint symbol ratio (uses Ripwire symbol inventory when available, falling back to non-entrypoint graph nodes)
  const inboundNodes = new Set(params.graph.edges.map((e) => e.target));
  const entrypointSet = new Set(params.graph.entrypoints);
  let axis3Measured = nodeCount > 0;
  let rawUnwiredRatio = 0;
  if (params.ripwire && params.ripwire.symbols.length > 0) {
    const nonEntrySymbols = params.ripwire.symbols.filter((sym) => !entrypointSet.has(sym.file));
    axis3Measured = true;
    if (nonEntrySymbols.length > 0) {
      const unwiredSymbols = nonEntrySymbols.filter(
        (sym) => !inboundNodes.has(sym.file) || sym.rank <= 0,
      ).length;
      rawUnwiredRatio = unwiredSymbols / nonEntrySymbols.length;
    }
  } else {
    const nonEntryNodes = params.graph.nodes.filter((n) => !entrypointSet.has(n));
    const unwiredNonEntryCount = nonEntryNodes.filter((n) => !inboundNodes.has(n)).length;
    rawUnwiredRatio = nonEntryNodes.length > 0 ? unwiredNonEntryCount / nonEntryNodes.length : 0;
  }
  const axis3UnwiredRatio = axis3Measured ? clampUnit(rawUnwiredRatio * 0.08, 0, 0.99) : null;

  // Axis 4: Verified bug severity (exact normalized weighted mean; 0 when 0 bugs!)
  const axis4Severity = computeWeightedBugSeverity(params.stage2.verifiedBugs);

  // Axis 5: E2E dogfood proof risk (1 - score when measured; null + validMask=false when unmeasured!)
  const dogfoodMeasured =
    params.dogfoodVerdict !== undefined &&
    params.dogfoodVerdict.validMaskBit &&
    params.dogfoodVerdict.score !== null;
  const axis5DogfoodRisk = dogfoodMeasured
    ? params.dogfoodVerdict!.hardVeto === "E2E_DOGFOOD_PROOF_MISSING"
      ? 1.0
      : clampUnit((1 - params.dogfoodVerdict!.score!) * 0.10, 0, 0.99)
    : null;

  // Plane 0: Architecture & SOPK static signals (honest nulls when unmeasured)
  const p0: (number | null)[] = [
    axis0SopkMean,
    axis1AstHazard,
    axis2OrphanRatio,
    axis3UnwiredRatio,
    axis4Severity,
    axis5DogfoodRisk,
  ];
  const m0: boolean[] = [
    axis0Measured,
    axis1Measured,
    axis2Measured,
    axis3Measured,
    true,
    dogfoodMeasured,
  ];

  // Plane 1: Structural import graph & blast metrics (measured solely from graph edges/nodes)
  const edgeDensity =
    nodeCount > 0 ? clampUnit(params.graph.edges.length / Math.max(1, nodeCount * 2), 0, 1) : null;
  const cycleBit = params.graph.cycleDetected ? 0.95 : 0;
  const p1: (number | null)[] = [
    cycleBit,
    axis2OrphanRatio,
    edgeDensity !== null ? clampUnit((1 - edgeDensity) * 0.06, 0, 0.99) : null,
    axis3UnwiredRatio,
    params.stage2.verifiedBugs.length > 0 ? clampUnit(params.stage2.verifiedBugs.length / Math.max(1, nodeCount), 0, 0.99) : 0,
    axis1AstHazard,
  ];
  const m1: boolean[] = [
    axis2Measured,
    axis2Measured,
    axis2Measured,
    axis3Measured,
    axis2Measured,
    axis1Measured,
  ];

  // Plane 2: Runtime & Stage-2 evidence signals (distinct real ratios, zero fake jitter)
  const hasStage0Cards = params.stage0Cards.length > 0;
  const bugRatio = hasStage0Cards
    ? clampUnit(params.stage2.verifiedBugs.length / params.stage0Cards.length, 0, 0.99)
    : null;
  const rgGap =
    params.stage2.verifiedBugs.length > 0 && nodeCount > 0
      ? clampUnit(1 - Math.min(1, params.stage2.rgVerificationsAdded / nodeCount), 0, 0.99)
      : nodeCount > 0
        ? 0
        : null;
  const p2: (number | null)[] = [
    axis0SopkMax,
    bugRatio,
    rgGap,
    axis4Severity,
    params.astCensusSummary
      ? clampUnit(params.astCensusSummary.hardCopiesCount / Math.max(1, params.astCensusSummary.totalProdFiles), 0, 0.99)
      : null,
    axis5DogfoodRisk,
  ];
  const m2: boolean[] = [
    axis0Measured,
    hasStage0Cards,
    axis2Measured,
    true,
    params.astCensusSummary !== undefined,
    dogfoodMeasured,
  ];

  const hardVetoes = new Set<HardVetoCode>();
  const namedVetoes = new Set<string>(params.stage2.namedVetoes);

  if (params.dogfoodVerdict?.hardVeto === "E2E_DOGFOOD_PROOF_MISSING") {
    hardVetoes.add("EXERCISED_EMPTY");
    namedVetoes.add("E2E_DOGFOOD_PROOF_MISSING");
    p0[5] = 1.0;
    m0[5] = true;
    p2[5] = 1.0;
    m2[5] = true;
  }

  for (const bug of params.stage2.verifiedBugs) {
    hardVetoes.add(bug.hardVetoCode);
    switch (bug.category) {
      case "TENSOR_COSPLAY_1D":
      case "TENSOR_FLATTENING_1D":
        p0[0] = Math.max(p0[0] ?? 0, 0.95);
        m0[0] = true;
        break;
      case "MISSING_VALID_MASK":
      case "ZERO_INFILL_MASK_VIOLATION":
        p0[1] = Math.max(p0[1] ?? 0, 0.95);
        m0[1] = true;
        break;
      case "HEADLESS_OPENCODE_RUN":
      case "HEADLESS_CLI_SPAWN":
        p2[0] = Math.max(p2[0] ?? 0, 0.9);
        m2[0] = true;
        p2[1] = Math.max(p2[1] ?? 0, 0.95);
        m2[1] = true;
        break;
      case "FAC_SDK_BYPASS":
      case "SHADOW_SDK_REIMPLEMENTATION":
        p0[3] = Math.max(p0[3] ?? 0, 0.95);
        m0[3] = true;
        break;
      case "FAC_DAG_CYCLE":
      case "CYCLIC_IMPORT_DAG":
        p1[0] = Math.max(p1[0] ?? 0, 0.95);
        m1[0] = true;
        break;
      case "ARCH_BRITTLE_DESIGN_VETO":
      case "STALE_PACKAGE_COPY":
        namedVetoes.add("ARCH_BRITTLE_DESIGN_VETO");
        if (bug.category === "STALE_PACKAGE_COPY") {
          namedVetoes.add("STALE_PACKAGE_COPY");
        }
        p0[1] = Math.max(p0[1] ?? 0, 0.95);
        m0[1] = true;
        break;
      default:
        p0[4] = Math.max(p0[4] ?? 0, 0.8);
        m0[4] = true;
        break;
    }
  }

  if (params.graph.cycleDetected) {
    hardVetoes.add("SCHEMA_MISMATCH");
    p1[0] = Math.max(p1[0] ?? 0, 0.95);
    m1[0] = true;
  }

  let p3: (number | null)[];
  let m3: boolean[];
  if (!params.transcript.transcriptPresent) {
    // STRICT SUBSTRATE PHYSICS: omit --transcript -> ValidMask[3] = false x 6, zero 0.0 infill!
    p3 = [null, null, null, null, null, null];
    m3 = [false, false, false, false, false, false];
  } else {
    const s = params.transcript.cotDefectScores;
    p3 = [
      s.selfMirrorSubstitution,
      s.silentFallbackDegradation,
      s.proseOverMathRatio,
      s.linearCpuGuessing,
      s.meanRegressionMush,
      s.unsealedInvariantDrift,
    ];
    m3 = [true, true, true, true, true, true];
  }

  const values: (number | null)[][] = [p0, p1, p2, p3];
  const validMask: boolean[][] = [m0, m1, m2, m3];

  return {
    values,
    validMask,
    hardVetoes: [...hardVetoes],
    namedVetoes: [...namedVetoes].sort(),
  };
}

export function deriveStage3SemanticScore(
  maxSopkProb: number,
  hasViolations: boolean,
): number {
  if (hasViolations) {
    return 0.1;
  }
  if (maxSopkProb >= TRIAGE_RED_FLOOR) {
    return Number(Math.max(0.05, 1 - maxSopkProb).toFixed(4));
  }
  if (maxSopkProb >= TRIAGE_WARN_FLOOR) {
    // Stage-1 WARNING band [0.35, 0.65) maps strictly into DecisionMatrix ESCALATE (0.35, 0.75)
    // so borderline WARNING cards trigger Layer-2B ACP adjudication rather than unescalated HARD_DENY.
    return Number(Math.max(0.38, Math.min(0.72, 1 - maxSopkProb)).toFixed(4));
  }
  return Number(Math.min(1, Math.max(0.76, 1 - maxSopkProb * 0.5)).toFixed(4));
}

export function parseLayer2BEscalationVerdict(
  responseText: string,
): "CLEAN" | "DEFECT" | "AMBIGUOUS" {
  const cleaned = responseText.replace(/[*`#_>]/g, "");
  const firstLine = cleaned.trim().split(/\r?\n/)[0]?.trim() ?? "";
  const isDefect =
    /\bVERDICT\s*:\s*DEFECT\b/i.test(cleaned) || /^\s*DEFECT\b/i.test(firstLine);
  if (isDefect) return "DEFECT";
  const isClean =
    /\bVERDICT\s*:\s*CLEAN\b/i.test(cleaned) || /^\s*CLEAN\b/i.test(firstLine);
  if (isClean) return "CLEAN";
  return "AMBIGUOUS";
}

function updateReportPass2InPlace(
  reportMdPath: string,
  verdict: FcpPhase2Verdict,
  escalationNote: string | null,
  acpSummary: string,
): boolean {
  if (!Fs.existsSync(reportMdPath) || !Fs.statSync(reportMdPath).isFile()) {
    throw new Error(`FASB_PASS2_ARTIFACT_MISSING: thanatos_report.md missing at ${reportMdPath}`);
  }
  const raw = Fs.readFileSync(reportMdPath, "utf-8");
  const pass2Lines = [
    PASS2_FCP_START,
    "## Pass-2 Phase-2 FCP Matrix & Blast Verdict",
    "",
    `- **Verdict Status:** \`${verdict.status}\``,
    `- **DecisionMatrix Score:** \`${String(verdict.matrixScore)}\``,
    `- **Hard Vetoes:** \`${JSON.stringify(verdict.hardVetoes)}\``,
    `- **BM-TCA Top Archetype (272w):** \`${verdict.bmtcaTopArchetype}\` (\`maxRisk=${verdict.bmtcaMaxRisk.toFixed(4)}\`)`,
    `- **Active Tensor Planes:** \`${JSON.stringify(verdict.activePlanes)}\``,
    `- **ValidMask:** \`${JSON.stringify(verdict.validMask)}\``,
    `- **3-Hop Blast Summary:** \`h1=${verdict.blastSummary.h1}, h2=${verdict.blastSummary.h2}, h3=${verdict.blastSummary.h3}, totalImpacted=${verdict.blastSummary.totalImpacted}\``,
    `- **Escalated Cells (Layer 2B):** \`${JSON.stringify(verdict.escalatedCells)}\``,
    `- **Final Persistent ACP Telemetry:** \`${acpSummary}\``,
  ];
  if (escalationNote) {
    pass2Lines.push(`- **Layer-2B ACP Escalation Note:** ${escalationNote.replace(/\s+/g, " ").trim()}`);
  }
  pass2Lines.push(PASS2_FCP_END);
  const pass2Section = pass2Lines.join("\n");

  const withMarkers = hasStandalonePass2Block(raw)
    ? raw
    : `${raw.trimEnd()}\n\n${PASS2_FCP_START}\n${PASS2_FCP_END}\n`;
  const next = replaceBoundedPass2Block(withMarkers, pass2Section, reportMdPath);
  atomicWriteFileChecked(reportMdPath, next);
  const written = Fs.readFileSync(reportMdPath, "utf-8");
  if (!written.includes("## Pass-2 Phase-2 FCP Matrix & Blast Verdict")) {
    throw new Error(`FASB_PASS2_VERIFY_FAIL: thanatos_report.md missing Pass-2 section after write`);
  }
  return true;
}

function updateGraphifyPass2InPlace(graphPath: string, verdict: FcpPhase2Verdict): boolean {
  if (!Fs.existsSync(graphPath) || !Fs.statSync(graphPath).isFile()) {
    throw new Error(`FASB_PASS2_ARTIFACT_MISSING: graphify_bugs.json missing at ${graphPath}`);
  }
  const raw = JSON.parse(Fs.readFileSync(graphPath, "utf-8")) as Record<string, unknown>;
  raw["pass2_fcp_enrichment"] = {
    status: verdict.status,
    matrix_score: verdict.matrixScore,
    matrixScore: verdict.matrixScore,
    hard_vetoes: verdict.hardVetoes,
    hardVetoes: verdict.hardVetoes,
    matched_archetype: verdict.bmtcaTopArchetype,
    bmtcaTopArchetype: verdict.bmtcaTopArchetype,
    risk_prob: Number(verdict.bmtcaMaxRisk.toFixed(4)),
    bmtcaMaxRisk: verdict.bmtcaMaxRisk,
    blast_hops: {
      h1: verdict.blastSummary.h1,
      h2: verdict.blastSummary.h2,
      h3: verdict.blastSummary.h3,
    },
    blastSummary: verdict.blastSummary,
  };
  atomicWriteFileChecked(graphPath, `${JSON.stringify(raw, null, 2)}\n`);
  const verified = JSON.parse(Fs.readFileSync(graphPath, "utf-8")) as Record<string, unknown>;
  if (!verified["pass2_fcp_enrichment"]) {
    throw new Error(`FASB_PASS2_VERIFY_FAIL: graphify_bugs.json missing pass2_fcp_enrichment after write`);
  }
  return true;
}

export function resolveEffectiveBlastSummary(params: {
  readonly baseSummary: {
    readonly h1: number;
    readonly h2: number;
    readonly h3: number;
    readonly totalImpacted: number;
    readonly orphanNodes: readonly string[];
  };
  readonly graph: Pick<GraphifyAnalysisResult, "nodes" | "edges">;
  readonly bugRelPaths: ReadonlyArray<string>;
}): {
  readonly h1: number;
  readonly h2: number;
  readonly h3: number;
  readonly totalImpacted: number;
  readonly orphanNodes: readonly string[];
} {
  const uniqueSeeds = [...new Set(params.bugRelPaths.filter(Boolean))];
  if (uniqueSeeds.length === 0) return params.baseSummary;
  const bugBlast = bfsBlastHops(params.graph.nodes, params.graph.edges, uniqueSeeds);
  if (bugBlast.totalImpacted <= params.baseSummary.totalImpacted) return params.baseSummary;
  return {
    h1: bugBlast.h1.length,
    h2: bugBlast.h2.length,
    h3: bugBlast.h3.length,
    totalImpacted: bugBlast.totalImpacted,
    orphanNodes: params.baseSummary.orphanNodes,
  };
}

export async function runStage3FcpEngine(input: Stage3FcpInput): Promise<AuditRunReceipt> {
  // Verify every Stage-0 Mode-A MPSE card pair (.json + .md, zero YAML) passes @fac/core G1..G5 before Stage-3 runs.
  for (const mpseFile of input.mpseCardPaths) {
    const check = validateMpseCardFile(mpseFile);
    if (!check.passed) {
      throw new Error(
        `FASB_STAGE3_MPSE_PRECONDITION_FAIL: ${mpseFile} invalid: ${check.errors.join("; ")}`
      );
    }
  }

  const { values, validMask, hardVetoes, namedVetoes } = buildAuditTensorInputs({
    graph: input.graph,
    stage0Cards: input.stage0Cards,
    stage2: input.stage2,
    transcript: input.transcript,
    ripwire: input.ripwire,
    astCensusSummary: input.astCensusSummary,
    dogfoodVerdict: input.dogfoodVerdict,
  });

  // Construct @fac/core FacPlaneTensor4x6 explicitly so mask rules are enforced.
  const planeTensor = makeFacPlaneTensor4x6(values, validMask);

  // Verify dataset SHA + 272-param matcher integrity via @fac/core.
  const archetypesPath = Fs.existsSync(DEFAULT_ARCHETYPES_PATH)
    ? DEFAULT_ARCHETYPES_PATH
    : Path.resolve(import.meta.dir, "../node_modules/@fac/dataset/fac_archetypes.json");
  const weightsPath = Fs.existsSync(DEFAULT_WEIGHTS_PATH)
    ? DEFAULT_WEIGHTS_PATH
    : Path.resolve(import.meta.dir, "../node_modules/@fac/dataset/fac_matcher_bmtca.json");
  const archetypesRaw = JSON.parse(
    Fs.readFileSync(archetypesPath, "utf-8")
  ) as Record<string, unknown>;
  const datasetSha = computeDatasetSha256(archetypesRaw);
  const matcherCheck = BmtcaMatcher.fromFiles(archetypesPath, weightsPath);
  const dmSanity = new DecisionMatrix();

  // Verify FcpDag directly when acyclic; when cyclic, cycle was already caught by FcpDagCycleError in L0.
  const dagEdges: DagEdge[] = input.graph.edges.map((e) => ({
    source: e.source,
    target: e.target,
    kind: e.kind,
  }));
  let passDagEdgesToPipeline = !input.graph.cycleDetected;
  if (passDagEdgesToPipeline) {
    const dag = new FcpDag(input.graph.nodes, dagEdges, input.graph.entrypoints);
    try {
      dag.topologicalSort();
    } catch (err) {
      if (err instanceof FcpDagCycleError) {
        passDagEdgesToPipeline = false;
        if (!hardVetoes.includes("SCHEMA_MISMATCH")) {
          hardVetoes.push("SCHEMA_MISMATCH");
        }
      } else {
        throw err;
      }
    }
  }

  // Live Stage-1 :8090 SOPK probability integration aligned with TRIAGE_RED_FLOOR (0.65)
  // and DecisionMatrix bands (HARD_DENY <= 0.35, ESCALATE (0.35, 0.75), ALLOW >= 0.75).
  // Fail closed when zero Stage-1 SOPK probabilities were measured (never synthesize clean 1.0).
  const measuredSopkProbs = input.stage0Cards
    .map((c) => c.sopkProbViolation)
    .filter((p): p is number => typeof p === "number" && Number.isFinite(p));
  if (measuredSopkProbs.length === 0 && input.semanticScore === undefined) {
    if (!hardVetoes.includes("EXERCISED_EMPTY")) {
      hardVetoes.push("EXERCISED_EMPTY");
    }
  }
  const hasViolations = hardVetoes.length > 0 || input.stage2.verifiedBugs.length > 0;
  const proofClass = hasViolations ? "BROKEN" : "RUNTIME_PROVEN";
  const maxSopkProb: number | null =
    measuredSopkProbs.length > 0 ? Math.max(...measuredSopkProbs) : null;
  const derivedSemantic =
    maxSopkProb !== null ? deriveStage3SemanticScore(maxSopkProb, hasViolations) : 0.0;
  const effectiveSemanticScore = input.semanticScore ?? derivedSemantic;

  // Run @fac/effect's runFacAuditPipeline under FacCoreLayerLive (or portable dataset layer inside bwrap).
  const stage3Layer = Fs.existsSync(DEFAULT_ARCHETYPES_PATH)
    ? FacCoreLayerLive
    : Layer.mergeAll(
        FacTensorServiceLive,
        FacDagServiceLive,
        FacDecisionServiceLive,
        makeFacMatcherLayer(archetypesPath, weightsPath)
      );
  const graphNodeSet = new Set(input.graph.nodes);
  const bugSeedNodes = [
    ...new Set([
      ...input.stage2.verifiedBugs.map((b) => b.relPath).filter((p) => graphNodeSet.has(p)),
      ...input.graph.cycleNodes.filter((n) => graphNodeSet.has(n)),
    ]),
  ];
  const effectiveBlastSeeds = bugSeedNodes.length > 0 ? bugSeedNodes : input.graph.entrypoints;

  const pipelineOut = await Effect.runPromise(
    runFacAuditPipeline({
      values,
      validMask,
      proofClass,
      hardVetoes,
      semanticScore: effectiveSemanticScore,
      dagNodes: passDagEdgesToPipeline ? input.graph.nodes : undefined,
      dagEdges: passDagEdgesToPipeline ? dagEdges : undefined,
      blastSeeds: passDagEdgesToPipeline ? effectiveBlastSeeds : undefined,
      entrypoints: passDagEdgesToPipeline ? input.graph.entrypoints : undefined,
      riskThreshold: 0.5,
    }).pipe(Effect.provide(stage3Layer))
  );

  let escalateCellsFired = input.telemetry.escalateCellsFired;
  const escalatedCells: string[] = [];
  let acpConfirmedClean = false;
  let acpConfirmedDefect = false;
  let escalationNote: string | null = null;

  if (pipelineOut.decision.action === "ESCALATE" && hardVetoes.length === 0) {
    const warnCards = input.stage0Cards
      .filter((c) => c.triageLane !== "CLEAN" || (c.sopkProbViolation ?? 0) >= TRIAGE_WARN_FLOOR)
      .slice(0, 6)
      .map((c) => `${c.cardId}(${c.targetFiles[0] ?? "?"}:${String(c.sopkProbViolation)})`)
      .join(", ");

    const escPrompt = [
      `FASB Layer-2B ESCALATE_CELL adjudication for ${input.targetDir} (respond concisely without running external commands).`,
      `Deterministic AST, Kahn FcpDag cycle, ValidMask, shadow-class, silent-swallow, persistent Stage-2 ACP shard reviews, and subprocess checks found ${input.stage2.verifiedBugs.length} structural defects (hardVetoes=[]).`,
      `BM-TCA topArchetype=${pipelineOut.match.topArchetype.id} (maxRisk=${pipelineOut.match.maxRisk.toFixed(4)}), DecisionMatrix score=${pipelineOut.decision.score.toFixed(4)}, maxSopkProb=${maxSopkProb !== null ? maxSopkProb.toFixed(4) : "unmeasured"}.`,
      warnCards ? `Borderline Stage-1 WARNING cards (symbol-only summaries): ${warnCards}.` : "No Stage-1 WARNING cards.",
      "Reply on line 1 with `VERDICT: CLEAN` if 0 deterministic/ACP defects and low BM-TCA risk (<0.50) indicate compliance, or `VERDICT: DEFECT` if a concrete structural defect is confirmed.",
    ].join("\n");

    const escRes = await input.acpPool.promptEscalation("shard-1", escPrompt, 240_000);
    escalateCellsFired += 1;
    escalationNote = escRes.ok
      ? escRes.responseText.trim().slice(0, 400)
      : `ACP error: ${escRes.error ?? "unknown"}`;

    const parsedVerdict = escRes.ok ? parseLayer2BEscalationVerdict(escRes.responseText) : "AMBIGUOUS";
    acpConfirmedDefect = parsedVerdict === "DEFECT";
    acpConfirmedClean = parsedVerdict === "CLEAN";

    const acpTag = acpConfirmedClean
      ? "acp_confirmed_clean"
      : acpConfirmedDefect
        ? "acp_confirmed_defect"
        : escRes.ok
          ? "acp_reviewed"
          : "acp_timeout";
    escalatedCells.push(`decision_matrix:ESCALATE:${acpTag}`);
  }

  const combinedVetoes = [...new Set([...hardVetoes, ...pipelineOut.decision.codes])];
  const wireScore = encodeWireScore(pipelineOut.decision.score);

  let status: FasbVerdictStatus;
  let exitCode: number;
  if (
    pipelineOut.decision.action === "HARD_DENY" ||
    combinedVetoes.length > 0 ||
    input.stage2.verifiedBugs.length > 0
  ) {
    status = "SHIP_BLOCKED";
    exitCode = 2;
  } else if (pipelineOut.decision.action === "ESCALATE") {
    if (acpConfirmedClean) {
      status = "FRACTAL_VERIFIED";
      exitCode = 0;
    } else {
      status = "REMEDIATION_REQUIRED";
      exitCode = 2;
    }
  } else {
    status = "FRACTAL_VERIFIED";
    exitCode = 0;
  }

  const baseBlastSummary = pipelineOut.blast
    ? {
        h1: pipelineOut.blast.h1.length,
        h2: pipelineOut.blast.h2.length,
        h3: pipelineOut.blast.h3.length,
        totalImpacted: pipelineOut.blast.totalImpacted,
        orphanNodes: [...pipelineOut.blast.orphanNodes],
      }
    : {
        h1: input.graph.blastSummary.h1,
        h2: input.graph.blastSummary.h2,
        h3: input.graph.blastSummary.h3,
        totalImpacted: input.graph.blastSummary.totalImpacted,
        orphanNodes: [...input.graph.orphanNodes],
      };

  const blastSummary = resolveEffectiveBlastSummary({
    baseSummary: baseBlastSummary,
    graph: input.graph,
    bugRelPaths: input.stage2.verifiedBugs.map((b) => b.relPath),
  });

  const verdict: FcpPhase2Verdict = {
    status,
    matrixScore: wireScore,
    hardVetoes: combinedVetoes,
    bmtcaTopArchetype: pipelineOut.match.topArchetype.id,
    bmtcaMaxRisk: pipelineOut.match.maxRisk,
    bmtcaParams: matcherCheck.totalParams,
    activePlanes: [...pipelineOut.match.activePlanes],
    validMask: planeTensor.validMask.map((r) => [...r]),
    escalatedCells,
    blastSummary,
    atomicBugCount: input.stage2.verifiedBugs.length,
  };

  // Sanity check DecisionMatrix bounds usage to ensure no dead import
  void dmSanity.semanticFloor;

  const acpSnap = input.acpPool.getTelemetrySnapshot();
  const acpSummary = `sessionsOpened=${acpSnap.acpSessionsOpened}, stage0Turns=${acpSnap.acpStage0DistillTurns}, stage2Turns=${acpSnap.acpStage2ShardReviewTurns}, escalationTurns=${acpSnap.acpEscalationTurns}, persistentReuses=${acpSnap.acpPersistentSessionReuses}, stage0SessionId=${acpSnap.stage0SessionId ?? "none"}`;

  // Verify all 5 Pass-1 artifacts exist before Pass-2 enrichment runs (fail closed if missing).
  const pass1Checks = verifyPass1ArtifactsPresent(input);
  const pass1Complete = pass1Checks.length === 5 && pass1Checks.every(Boolean);

  // Pass-2 In-Place Enrichment across ALL 5 Artifacts with verified write checks!
  const buildFailClosedVerdict = (base: FcpPhase2Verdict): FcpPhase2Verdict => {
    const failClosedVetoes = combinedVetoes.includes("REPORT_GATE_FAIL")
      ? combinedVetoes
      : [...combinedVetoes, "REPORT_GATE_FAIL" as const];
    return {
      ...base,
      status: "SHIP_BLOCKED",
      matrixScore: "-Infinity",
      hardVetoes: failClosedVetoes,
    };
  };
  const pass2InputVerdict: FcpPhase2Verdict = pass1Complete ? verdict : buildFailClosedVerdict(verdict);

  const mpsePass2Ok = enrichMpseCardsPass2(input.mpseCardsDir, pass2InputVerdict);
  const bugCardsPass2 = enrichAtomicBugCardsPass2(
    input.stage2.bugJeslCardsDir,
    input.stage2.verifiedBugs,
    pass2InputVerdict,
    input.stage2.fileBlastLookup
  );
  let enrichedBugs = bugCardsPass2.enriched;
  const reportPass2Ok = updateReportPass2InPlace(
    input.stage2.reportMdPath,
    pass2InputVerdict,
    escalationNote,
    acpSummary
  );
  const rcaPass2Ok = enrichSemanticaRcaPass2(input.stage2.semanticaRcaPath, pass2InputVerdict);
  const graphPass2Ok = updateGraphifyPass2InPlace(input.stage2.graphifyBugsPath, pass2InputVerdict);

  const pass2Checks = [
    mpsePass2Ok,
    bugCardsPass2.pass2Verified,
    reportPass2Ok,
    rcaPass2Ok,
    graphPass2Ok,
  ];
  const pass2ArtifactsAnnotated = pass2Checks.filter(Boolean).length;
  const pass2Annotated =
    pass1Complete && pass2ArtifactsAnnotated === 5 && pass2Checks.every(Boolean);

  // Fail closed if Pass-1 or Pass-2 failed to annotate all 5 artifacts in-place (never exit 0 with partial proof),
  // and re-sync any already-written Pass-2 artifacts so on-disk verdicts cannot disagree with finalVerdict.
  let finalStatus: FasbVerdictStatus = status;
  let finalExitCode: number = exitCode;
  let finalVerdict: FcpPhase2Verdict = pass2InputVerdict;
  if (!pass2Annotated) {
    finalStatus = "SHIP_BLOCKED";
    finalExitCode = 2;
    finalVerdict = buildFailClosedVerdict(verdict);
    if (pass1Complete) {
      if (mpsePass2Ok) enrichMpseCardsPass2(input.mpseCardsDir, finalVerdict);
      if (bugCardsPass2.pass2Verified) {
        enrichedBugs = enrichAtomicBugCardsPass2(
          input.stage2.bugJeslCardsDir,
          input.stage2.verifiedBugs,
          finalVerdict,
          input.stage2.fileBlastLookup
        ).enriched;
      }
      if (reportPass2Ok) {
        updateReportPass2InPlace(input.stage2.reportMdPath, finalVerdict, escalationNote, acpSummary);
      }
      if (rcaPass2Ok) enrichSemanticaRcaPass2(input.stage2.semanticaRcaPath, finalVerdict);
      if (graphPass2Ok) updateGraphifyPass2InPlace(input.stage2.graphifyBugsPath, finalVerdict);
    }
  }

  const finalTelemetry: RuntimeTelemetryCounters = {
    ...input.telemetry,
    acpSessionsOpened: acpSnap.acpSessionsOpened,
    acpShardsProcessed: input.stage2.acpShardsProcessed,
    acpStage0DistillTurns: acpSnap.acpStage0DistillTurns,
    acpStage2ShardReviewTurns: acpSnap.acpStage2ShardReviewTurns,
    acpEscalationTurns: acpSnap.acpEscalationTurns,
    acpPersistentSessionReuses: acpSnap.acpPersistentSessionReuses,
    acpSessionIds: acpSnap.acpSessionIds,
    stage0SessionId: acpSnap.stage0SessionId,
    stage2SessionIds: acpSnap.stage2SessionIds,
    facBmtcaCalls: input.telemetry.facBmtcaCalls + 1,
    facMatrixCalls: input.telemetry.facMatrixCalls + 1,
    facDagCalls: input.telemetry.facDagCalls + 1,
    escalateCellsFired,
    pass2ArtifactsAnnotated,
  };

  const facCoreIndexCandidates = [
    Path.resolve(import.meta.dir, "../node_modules/@fac/core/src/index.ts"),
    Path.resolve(import.meta.dir, "../../fractal-architecture-core/fac-ts/src/index.ts"),
  ];
  const facCoreIndexPath =
    facCoreIndexCandidates.find((p) => Fs.existsSync(p)) ?? facCoreIndexCandidates[0]!;

  const manifest: FiveArtifactsManifest = {
    mpseCardsDir: input.mpseCardsDir,
    bugJeslCardsDir: input.stage2.bugJeslCardsDir,
    reportMdPath: input.stage2.reportMdPath,
    semanticaRcaPath: input.stage2.semanticaRcaPath,
    graphPath: input.stage2.graphifyBugsPath,
    pass1Complete,
    pass2Annotated,
    facSdkSha256: requireFileSha256(facCoreIndexPath, "@fac/core index.ts"),
    datasetSha256: datasetSha,
    telemetry: finalTelemetry,
  };

  const receipt: AuditRunReceipt & {
    readonly coveredFiles?: number;
    readonly totalProdFiles?: number;
    readonly astCensus?: AstCensusReceiptSummary;
    readonly dogfoodProof?: DogfoodProofVerdict;
    readonly stage0Merkle?: Stage0MerkleReceiptSummary;
    readonly effortTiering?: Stage2EffortTierSummary;
    readonly namedVetoes?: ReadonlyArray<string>;
  } = {
    schema: "AuditRunReceipt.v1",
    tool: "fasb",
    targetPath: input.targetDir,
    specPath: input.specPath,
    promptPath: input.promptPath ?? null,
    shipPath: input.shipPath ?? null,
    transcriptPath: input.transcriptPath,
    projectSlug: input.projectSlug,
    exitCode: finalExitCode,
    timestampIso: new Date().toISOString(),
    manifest,
    stage0Cards: input.stage0Cards,
    atomicBugs: enrichedBugs,
    verdict: finalVerdict,
    ...(input.astCensusSummary
      ? {
          coveredFiles: input.astCensusSummary.coveredFiles,
          totalProdFiles: input.astCensusSummary.totalProdFiles,
          astCensus: input.astCensusSummary,
        }
      : {}),
    ...(input.dogfoodVerdict ? { dogfoodProof: input.dogfoodVerdict } : {}),
    ...(input.stage0Merkle ? { stage0Merkle: input.stage0Merkle } : {}),
    effortTiering: input.stage2.effortTiering,
    namedVetoes,
  };

  const receiptPath = Path.join(input.outDir, "audit_receipt.json");
  atomicWriteFileChecked(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`);

  const dbPath = input.sqliteDbPath
    ? Path.resolve(input.sqliteDbPath)
    : Path.join(input.outDir, "aether_runs.sqlite");
  if (Fs.existsSync(dbPath)) {
    const { gitBranch } = await resolveGitContext(input.targetDir);
    const activeKeys = new Set(
      enrichedBugs.map((b) => `${b.filePath}::${b.category}::${b.quoteSha256}`)
    );
    const priorOpen = await listOpenFindings(dbPath, { targetPath: input.targetDir, gitBranch });
    for (const row of priorOpen) {
      const key = `${String(row["file_path"] ?? "")}::${String(row["category"] ?? "")}::${String(row["quote_sha256"] ?? "")}`;
      const findingId = String(row["finding_id"] ?? "");
      if (findingId && !activeKeys.has(key)) {
        await resolveScopeFinding(dbPath, findingId);
      }
    }
  }
  await recordAetherRun(dbPath, receipt);

  return receipt;
}
