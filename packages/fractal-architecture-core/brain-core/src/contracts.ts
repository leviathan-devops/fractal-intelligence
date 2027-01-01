/**
 * contracts.ts — Shared L0 Wire Contracts for @fac/brain-core, FASB, and FISB.
 *
 * Strictly bound to immutable @fac/core types; zero shadow re-implementations.
 */

import type { HardVetoCode } from "@fac/core";

export type BrainToolName = "fasb" | "fisb";
export type TriageLane = "CLEAN" | "WARNING" | "RED_FLAG" | "UNTRIAGED";
export type BugSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type DerailmentCategory =
  | "PREBUILD_1D_COLLAPSE"
  | "TENSOR_FLATTENING_PROPOSAL"
  | "ROW_AS_PROOF"
  | "ROW_AS_PROOF_CLAIM"
  | "PHANTOM_CITATION"
  | "SEALED_INVARIANT_BYPASS"
  | "SEALED_INVARIANT_CONFLICT"
  | "SOPK_RED_FLAG"
  | "SEMANTIC_COGNITIVE_DERAILMENT"
  | "COT_SANDBAGGING"
  | "YAML_FORBIDDEN_SPEC"
  | "JESL_CONTRACT_DERAILMENT_SPEC"
  | "MPSE_PROSE_SPEC_DERAILMENT"
  | "COT_SHORTCUT_PATCH_IMPULSE";

export interface RawDerailmentFinding {
  readonly category: DerailmentCategory;
  readonly severity: BugSeverity;
  readonly hardVetoCode: HardVetoCode;
  readonly boundAxioms: ReadonlyArray<string>;
  readonly filePath: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly verbatimQuote: string;
  readonly cotImpulseRoot: string;
  readonly cotPsychologyClass: string;
  readonly symbol: string;
  readonly summary: string;
  readonly aetherNotes?: string;
}

export type FasbVerdictStatus =
  | "FRACTAL_VERIFIED"
  | "REMEDIATION_REQUIRED"
  | "SHIP_BLOCKED";

export type FisbVerdictStatus =
  | "FIC_ALIGNED"
  | "COGNITIVE_WARNING"
  | "COGNITIVE_VIOLATION";

export type VerdictStatus = FasbVerdictStatus | FisbVerdictStatus;

export interface RuntimeTelemetryCounters {
  readonly acpSessionsOpened: number;
  readonly acpShardsProcessed: number;
  readonly acpStage0DistillTurns: number;
  readonly acpStage2ShardReviewTurns: number;
  readonly acpEscalationTurns: number;
  readonly acpPersistentSessionReuses: number;
  readonly acpSessionIds: ReadonlyArray<string>;
  readonly stage0SessionId: string | null;
  readonly stage2SessionIds: ReadonlyArray<string>;
  readonly sopk8090Calls: number;
  readonly ripwireCalls: number;
  readonly graphifyNodes: number;
  readonly rgVerifications: number;
  readonly arsumbrisCardsLoaded: number;
  readonly jeslCanonCardsLoaded?: number;
  readonly mpseCanonCardsLoaded?: number;
  readonly semanticaDecisionsLoaded: number;
  readonly facBmtcaCalls: number;
  readonly facMatrixCalls: number;
  readonly facDagCalls: number;
  readonly escalateCellsFired: number;
  readonly pass2ArtifactsAnnotated: number;
}

export interface FiveArtifactsManifest {
  readonly mpseCardsDir: string;
  readonly bugJeslCardsDir: string;
  readonly reportMdPath: string;
  readonly semanticaRcaPath: string;
  readonly graphPath: string;
  readonly pass1Complete: boolean;
  readonly pass2Annotated: boolean;
  readonly facSdkSha256: string;
  readonly datasetSha256: string;
  readonly telemetry: RuntimeTelemetryCounters;
}

export interface Stage0InputCard {
  readonly schema: string;
  readonly cardId: string;
  readonly claimSource: string;
  readonly targetFiles: ReadonlyArray<string>;
  readonly claimText: string;
  readonly boundAxioms: ReadonlyArray<string>;
  readonly triageLane: TriageLane;
  readonly sopkProbViolation: number | null;
}

export interface BlastHopsSummary {
  readonly h1: number;
  readonly h2: number;
  readonly h3: number;
}

export interface Pass2FcpEnrichment {
  readonly status: VerdictStatus;
  readonly matrix_score: number | "-Infinity" | "Infinity";
  readonly matrix_action: "ALLOW" | "ESCALATE" | "HARD_DENY";
  readonly hard_vetoes: ReadonlyArray<HardVetoCode>;
  readonly matched_archetype: string;
  readonly risk_prob: number;
  readonly blast_hops: BlastHopsSummary;
}

export interface AtomicBugRecord {
  readonly bugId: string;
  readonly slug?: string;
  readonly severity: BugSeverity;
  readonly category: string;
  readonly filePath: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly verbatimDiskQuote: string;
  readonly quoteSha256: string;
  readonly boundAxioms: ReadonlyArray<string>;
  readonly cotImpulseRoot: string;
  readonly mpseViolationEq: string;
  readonly mpseObservedState: string;
  readonly mpseTargetFixInvariant: string;
  readonly notes: string;
  readonly notesAuthor?: "aether_acp" | "deterministic_analyzer";
  readonly aetherNotes?: string;
  readonly jeslCardPath?: string;
  readonly companionMdPath?: string;
  readonly jeslVerifyCard?: Record<string, unknown>;
  readonly ftaEvalSpec?: Record<string, unknown>;
  readonly pass2_fcp_enrichment?: Pass2FcpEnrichment | null;
  readonly pass2FacArchetype: string | null;
  readonly pass2RiskProb: number | null;
  readonly pass2BlastHops: BlastHopsSummary | null;
}

export interface FcpPhase2BlastSummary {
  readonly h1: number;
  readonly h2: number;
  readonly h3: number;
  readonly totalImpacted: number;
  readonly orphanNodes: ReadonlyArray<string>;
}

export interface FcpPhase2Verdict {
  readonly status: VerdictStatus;
  readonly matrixScore: number | "-Infinity" | "Infinity";
  readonly hardVetoes: ReadonlyArray<HardVetoCode>;
  readonly bmtcaTopArchetype: string;
  readonly bmtcaMaxRisk: number;
  readonly bmtcaParams: number;
  readonly activePlanes: ReadonlyArray<number>;
  readonly validMask: ReadonlyArray<ReadonlyArray<boolean>>;
  readonly escalatedCells: ReadonlyArray<string>;
  readonly blastSummary: FcpPhase2BlastSummary;
  readonly atomicBugCount: number;
}

export interface AuditRunReceipt {
  readonly schema: "AuditRunReceipt.v1";
  readonly tool: BrainToolName;
  readonly targetPath: string;
  readonly specPath?: string | null;
  readonly promptPath?: string | null;
  readonly shipPath?: string | null;
  readonly transcriptPath?: string | null;
  readonly projectSlug?: string | null;
  readonly exitCode: number;
  readonly timestampIso: string;
  readonly manifest: FiveArtifactsManifest;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly atomicBugs: ReadonlyArray<AtomicBugRecord>;
  readonly verdict: FcpPhase2Verdict;
}

export function createEmptyTelemetryCounters(): RuntimeTelemetryCounters {
  return {
    acpSessionsOpened: 0,
    acpShardsProcessed: 0,
    acpStage0DistillTurns: 0,
    acpStage2ShardReviewTurns: 0,
    acpEscalationTurns: 0,
    acpPersistentSessionReuses: 0,
    acpSessionIds: [],
    stage0SessionId: null,
    stage2SessionIds: [],
    sopk8090Calls: 0,
    ripwireCalls: 0,
    graphifyNodes: 0,
    rgVerifications: 0,
    arsumbrisCardsLoaded: 0,
    semanticaDecisionsLoaded: 0,
    facBmtcaCalls: 0,
    facMatrixCalls: 0,
    facDagCalls: 0,
    escalateCellsFired: 0,
    pass2ArtifactsAnnotated: 0,
  };
}
