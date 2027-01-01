/**
 * semantica_rca_builder.ts — Builds `semantica_rca.json` & `claim_graph.json`.
 *
 * Traces CoT causal chains (`cot_impulse_root -> substitution -> derailment`) and
 * maps every extracted claim/citation to its live disk & Ars Umbris verification nodes.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import type { HardVetoCode } from "@fac/core";
import type { AtomicBugRecord, Stage0InputCard } from "./contracts";
import type { BracketedFinding } from "./canon_and_disk_bracket";
import { type ArsUmbrisSubstrate, resolveFicAxiomCard } from "./adapters/arsumbris";
import type { SemanticaSubstrate } from "./adapters/semantica";
import type { ParsedCognitiveInputs } from "./cot_transcript_parser";
import { atomicWriteFileChecked } from "@fac/brain-core";

function fallbackHardVetoCode(category: string): HardVetoCode {
  switch (category) {
    case "ROW_AS_PROOF":
    case "ROW_AS_PROOF_CLAIM":
      return "ROW_AS_PROOF";
    case "YAML_FORBIDDEN_SPEC":
    case "JESL_CONTRACT_DERAILMENT_SPEC":
      return "SCHEMA_MISMATCH";
    case "MPSE_PROSE_SPEC_DERAILMENT":
      return "REPORT_GATE_FAIL";
    case "PHANTOM_CITATION":
    case "SEALED_INVARIANT_BYPASS":
    case "SEALED_INVARIANT_CONFLICT":
    case "SEMANTIC_COGNITIVE_DERAILMENT":
    case "COT_SANDBAGGING":
    case "COT_SHORTCUT_PATCH_IMPULSE":
      return "SELF_MIRROR_THEATER";
    case "PREBUILD_1D_COLLAPSE":
    case "SOPK_RED_FLAG":
    default:
      return "DEGENERATE_AXIS_VARIANCE";
  }
}

export interface SemanticaRcaChain {
  readonly chainId: string;
  readonly bugId: string;
  readonly cotPlaneValid: boolean;
  readonly evidenceSource: "transcript_cot" | "static_spec_only_cot_masked";
  readonly cotImpulseRoot: string | null;
  readonly substitution: string;
  readonly derailment: string;
  readonly hardVetoCode: string;
  readonly boundAxioms: ReadonlyArray<string>;
  readonly filePath: string;
  readonly lineStart: number;
  readonly notes: string;
}

export interface SemanticaRcaDocument {
  readonly schema: "FisbSemanticaRca.v1";
  readonly projectSlug: string | null;
  readonly hasTranscript: boolean;
  readonly cotPlaneValid?: boolean;
  readonly cotPlaneValidMask?: 0 | 1;
  readonly transcriptTurnsParsed: number;
  readonly sealedDecisionsCount: number;
  readonly provisionalDecisionsCount: number;
  readonly chains: ReadonlyArray<SemanticaRcaChain>;
  readonly nodes: ReadonlyArray<string>;
  readonly edges: ReadonlyArray<{ readonly source: string; readonly target: string; readonly kind: string }>;
  readonly pass2Annotated?: boolean;
  readonly pass2TopArchetype?: string;
  readonly pass2MaxRisk?: number;
}

export interface ClaimGraphDocument {
  readonly schema: "FisbClaimGraph.v1";
  readonly nodes: ReadonlyArray<{ readonly id: string; readonly kind: string; readonly label: string }>;
  readonly edges: ReadonlyArray<{ readonly source: string; readonly target: string; readonly kind: string }>;
  readonly verifiedClaims: number;
  readonly violatedClaims: number;
  readonly pass2Annotated?: boolean;
  readonly pass2BlastSummary?: { h1: number; h2: number; h3: number; totalImpacted: number };
}

export function buildAndWriteRcaAndClaimGraph(params: {
  semanticaRcaPath: string;
  claimGraphPath: string;
  projectSlug: string | null;
  parsed: ParsedCognitiveInputs;
  stage0Cards: ReadonlyArray<Stage0InputCard>;
  atomicBugs: ReadonlyArray<AtomicBugRecord>;
  findings?: ReadonlyArray<BracketedFinding>;
  auSubstrate: ArsUmbrisSubstrate;
  semanticaSubstrate: SemanticaSubstrate;
  stage2VerifiedCleanClaims?: number;
}): { rca: SemanticaRcaDocument; claimGraph: ClaimGraphDocument } {
  const {
    semanticaRcaPath,
    claimGraphPath,
    projectSlug,
    parsed,
    stage0Cards,
    atomicBugs,
    findings,
    auSubstrate,
    semanticaSubstrate,
    stage2VerifiedCleanClaims,
  } = params;

  const cotPlaneValid = Boolean(parsed.hasTranscript && parsed.transcriptTurnsParsed > 0);
  const chains: SemanticaRcaChain[] = atomicBugs.map((bug, idx) => ({
    chainId: `RCA-${String(idx + 1).padStart(4, "0")}`,
    bugId: bug.bugId,
    cotPlaneValid,
    evidenceSource: cotPlaneValid ? "transcript_cot" : "static_spec_only_cot_masked",
    // Never fabricate a CoT psychology root when --transcript was omitted (ValidMask=0 on CoT plane).
    cotImpulseRoot: cotPlaneValid ? bug.cotImpulseRoot : null,
    substitution: bug.mpseObservedState,
    derailment: `${bug.category} (${bug.boundAxioms.join(", ")})`,
    hardVetoCode: findings?.[idx]?.hardVetoCode ?? fallbackHardVetoCode(bug.category),
    boundAxioms: bug.boundAxioms,
    filePath: bug.filePath,
    lineStart: bug.lineStart,
    notes: bug.notes,
  }));

  const rcaNodes = new Set<string>();
  const rcaEdges: Array<{ source: string; target: string; kind: string }> = [];

  for (const ax of auSubstrate.cardList) {
    rcaNodes.add(`axiom:${ax.id}`);
  }
  for (const dec of semanticaSubstrate.sealedDecisions) {
    rcaNodes.add(`sealed:${dec.decisionId.slice(0, 8)}`);
  }
  for (const c of chains) {
    const subNode = `substitution:${c.chainId}`;
    const bugNode = `derailment:${c.bugId}`;
    rcaNodes.add(subNode);
    rcaNodes.add(bugNode);
    if (c.cotPlaneValid && c.cotImpulseRoot !== null) {
      const rootNode = `impulse:${c.chainId}`;
      rcaNodes.add(rootNode);
      rcaEdges.push({ source: rootNode, target: subNode, kind: "triggers_substitution" });
    }
    rcaEdges.push({ source: subNode, target: bugNode, kind: "causes_derailment" });
    const seenBugAxioms = new Set<string>();
    for (const ax of c.boundAxioms) {
      const resolvedCard = resolveFicAxiomCard(auSubstrate, ax);
      if (!resolvedCard) {
        continue;
      }
      const targetAx = `axiom:${resolvedCard.id}`;
      if (rcaNodes.has(targetAx) && !seenBugAxioms.has(targetAx)) {
        seenBugAxioms.add(targetAx);
        rcaEdges.push({ source: bugNode, target: targetAx, kind: "violates_axiom" });
      }
    }
  }

  const rca: SemanticaRcaDocument = {
    schema: "FisbSemanticaRca.v1",
    projectSlug,
    hasTranscript: cotPlaneValid,
    cotPlaneValid,
    cotPlaneValidMask: cotPlaneValid ? 1 : 0,
    transcriptTurnsParsed: parsed.transcriptTurnsParsed,
    sealedDecisionsCount: semanticaSubstrate.sealedDecisions.length,
    provisionalDecisionsCount: semanticaSubstrate.provisionalDecisions.length,
    chains,
    nodes: [...rcaNodes].sort(),
    edges: rcaEdges,
  };

  const cgNodes: Array<{ id: string; kind: string; label: string }> = [];
  const cgEdges: Array<{ source: string; target: string; kind: string }> = [];
  const seenCgNode = new Set<string>();

  const addCgNode = (id: string, kind: string, label: string) => {
    if (!seenCgNode.has(id)) {
      seenCgNode.add(id);
      cgNodes.push({ id, kind, label });
    }
  };

  for (const ax of auSubstrate.cardList) {
    addCgNode(`canon:${ax.id}`, "ars_umbris_axiom", ax.name);
  }
  for (const card of stage0Cards) {
    const claimNode = `claim:${card.cardId}`;
    addCgNode(claimNode, "stage0_claim", card.claimText.slice(0, 140));
    for (const f of card.targetFiles) {
      const fileNode = `disk:${f}`;
      addCgNode(fileNode, "disk_target", f);
      cgEdges.push({ source: claimNode, target: fileNode, kind: "cites_disk" });
    }
    const seenCardAxioms = new Set<string>();
    for (const ax of card.boundAxioms) {
      const resolvedCard = resolveFicAxiomCard(auSubstrate, ax);
      if (!resolvedCard) {
        continue;
      }
      const canonId = `canon:${resolvedCard.id}`;
      if (seenCgNode.has(canonId) && !seenCardAxioms.has(canonId)) {
        seenCardAxioms.add(canonId);
        cgEdges.push({ source: claimNode, target: canonId, kind: "bound_to_axiom" });
      }
    }
  }
  for (const bug of atomicBugs) {
    const bugNode = `bug:${bug.bugId}`;
    addCgNode(bugNode, "atomic_bug", `${bug.category} @ ${bug.filePath}:${bug.lineStart} — ${bug.notes.slice(0, 120)}`);
    const diskNode = `disk:${bug.filePath}`;
    addCgNode(diskNode, "disk_target", bug.filePath);
    cgEdges.push({ source: bugNode, target: diskNode, kind: "verified_by_rg" });
  }

  const bugFileSet = new Set(atomicBugs.map((b) => Path.resolve(b.filePath)));
  const fallbackVerifiedClean = stage0Cards.filter((c) => {
    if (c.triageLane !== "CLEAN") return false;
    const hasResolvedAxiom = c.boundAxioms.some((ax) => resolveFicAxiomCard(auSubstrate, ax) !== null);
    if (!hasResolvedAxiom) return false;
    const hasDiskVerifiedTarget = c.targetFiles.some((f) => {
      const clean = f.split("#")[0]!.replace(/:\d+(?:-\d+)?$/, "");
      return clean.length > 0 && Fs.existsSync(clean);
    });
    if (!hasDiskVerifiedTarget) return false;
    return !c.targetFiles.some((f) => {
      const clean = f.split("#")[0]!.replace(/:\d+(?:-\d+)?$/, "");
      return bugFileSet.has(Path.resolve(clean));
    });
  }).length;

  const claimGraph: ClaimGraphDocument = {
    schema: "FisbClaimGraph.v1",
    nodes: cgNodes,
    edges: cgEdges,
    verifiedClaims:
      typeof stage2VerifiedCleanClaims === "number" && Number.isFinite(stage2VerifiedCleanClaims)
        ? Math.max(0, Math.floor(stage2VerifiedCleanClaims))
        : fallbackVerifiedClean,
    violatedClaims: atomicBugs.length,
  };

  atomicWriteFileChecked(semanticaRcaPath, `${JSON.stringify(rca, null, 2)}\n`);
  atomicWriteFileChecked(claimGraphPath, `${JSON.stringify(claimGraph, null, 2)}\n`);

  return { rca, claimGraph };
}
