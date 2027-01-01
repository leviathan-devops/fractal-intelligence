/**
 * contracts.ts — FISB v2.2 Thin Re-Export of Shared @fac/brain-core Contracts.
 */

export * from "@fac/brain-core/contracts";
export { createEmptyTelemetryCounters } from "@fac/brain-core/contracts";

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
