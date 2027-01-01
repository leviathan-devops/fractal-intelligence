/**
 * contracts.ts — FASB v2.2 Re-Export of Shared @fac/brain-core Contracts + Additive v2.2 Fields.
 */

export * from "@fac/brain-core/contracts";
export { createEmptyTelemetryCounters } from "@fac/brain-core/contracts";

export interface AstFileProfile {
  readonly relPath: string;
  readonly language: "ts" | "py";
  readonly loc: number;
  readonly wallClockTimerSites: ReadonlyArray<number>;
  readonly syncSleepOrPollSites: ReadonlyArray<number>;
  readonly stdoutScrapeSites: ReadonlyArray<number>;
  readonly broadCatchSites: ReadonlyArray<number>;
  readonly regexSemanticCandidates: ReadonlyArray<number>;
}

export type DogfoodMode = "auto" | "require" | "static-triage";

export type DogfoodProofStatus =
  | "RUNTIME_PROVEN"
  | "UNIT_ONLY_FAIL"
  | "UNMEASURED_STATIC_TRIAGE";

export interface DogfoodProofVerdict {
  readonly schema: "fractal.e2e_dogfood_proof.v1";
  readonly mode: DogfoodMode;
  readonly status: DogfoodProofStatus;
  readonly proofPath: string | null;
  readonly score: number | null;
  readonly validMaskBit: boolean;
  readonly hardVeto: "E2E_DOGFOOD_PROOF_MISSING" | null;
  readonly gatesPassed: number;
  readonly gatesTotal: 5;
  readonly repoHeadSha: string | null;
  readonly proofHeadSha: string | null;
  readonly consumerSurface: string | null;
  readonly reasons: ReadonlyArray<string>;
}

export interface AstCensusReceiptSummary {
  readonly totalProdFiles: number;
  readonly coveredFiles: number;
  readonly tsFiles: number;
  readonly pyFiles: number;
  readonly candidatesCount: number;
  readonly archHazardSites: number;
  readonly archHazardDensity: number;
  readonly hardCopiesCount: number;
}

export interface Stage0MerkleReceiptSummary {
  readonly cacheStatus: "HIT" | "MISS" | "FORCED_FRESH" | "CORRUPT_INVALIDATED";
  readonly inputMerkleSha256: string;
  readonly revalidatedMpsePair: boolean;
  readonly ttlAgeSeconds: number;
  readonly componentDigests: {
    readonly prodTreeSha256: string;
    readonly specSha256: string;
    readonly promptSha256: string;
    readonly shipSha256: string;
    readonly transcriptSha256: string;
    readonly auCanonSha256: string;
    readonly semanticaSealedSha256: string;
    readonly astSchemaVersion: string;
    readonly stage0PromptVersion: string;
  };
  readonly stage0DurationMs: number;
  readonly invalidationReason?: string;
}

export interface Stage2EffortTierSummary {
  readonly sweepEffort: string;
  readonly highEffortChunks: number;
  readonly lowEffortChunks: number;
  readonly escalatedToHighChunks: number;
  readonly coveredFiles: number;
  readonly totalProdFiles: number;
}
