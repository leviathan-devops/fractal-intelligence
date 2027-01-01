/**
 * src/types.ts — Core wire & runtime contracts for @antigravity/mpse-pbt-kernel.
 * Unifies MPSE MathExpr cards, JESL Effect-TS 3.22 FastCheck/Arbitrary execution,
 * and FTA (@fac/core) StratifiedTensor + DecisionMatrix -Infinity verdicts.
 */
import type { FastCheck, Schema } from "effect"
import type {
  AxisStats,
  DecisionCell,
  HardVetoCode,
  ProofClass,
  StratifiedTensor,
} from "@fac/core"

export type StratumId = "L0_BOUNDARY" | "L1_SESSION" | "L2_AGED_SCALE" | "L3_STATEFUL_CHAOS"

export type PbtVetoCode =
  | HardVetoCode
  | "PBT_COUNTEREXAMPLE_FOUND"
  | "PBT_ORACLE_CONTRADICTED"
  | "PBT_THEATRICAL_MUTANT_ESCAPED"
  | "PBT_REGRESSION_WITNESS_FAILED"
  | "PBT_DIFFERENTIAL_DRIFT"
  | "PBT_MONOTONIC_FSM_VIOLATION"
  | "PBT_JOURNAL_CHAIN_BROKEN"

export interface MathExpr {
  readonly _tag: string
  readonly [key: string]: unknown
}

export interface MpsePropertyCard {
  readonly id: string
  readonly description?: string
  readonly expr: MathExpr
  readonly expected: unknown
  readonly tolerance?: number
  readonly severity?: "hard" | "warn"
  readonly sourceAnchor?: string
}

export type MathEvalOutcome =
  | { readonly status: "OK"; readonly value: unknown }
  | { readonly status: "CONTRADICTED"; readonly code: string; readonly reason: string }

export interface DischargeOutcome {
  readonly cardId: string
  readonly status: "PASS" | "FAIL" | "CONTRADICTED"
  readonly expected: unknown
  readonly actual: unknown
  readonly reason?: string
}

export interface ShrunkWitness {
  readonly propertyId: string
  readonly stratum: StratumId
  readonly seed: number
  readonly path: string
  readonly numRuns: number
  readonly numShrinks: number
  readonly minimalInput: unknown
  readonly actualOutput?: unknown
  readonly discharge: ReadonlyArray<DischargeOutcome>
  readonly errorMessage: string
  readonly timestampIso: string
}

export interface MutationProbeSpec<TInput> {
  readonly id: string
  readonly description: string
  readonly mutantFn: (input: TInput) => unknown | Promise<unknown>
}

export interface PropertySpec<TInput = unknown> {
  readonly id: string
  readonly description: string
  /** Effect Schema (optional — derives base Arbitrary automatically via Arbitrary.make) */
  readonly inputSchema?: Schema.Schema<TInput, any, never>
  /** Custom per-stratum FastCheck arbitraries overriding or augmenting Schema derivation */
  readonly strataArbitraries?: Partial<Record<StratumId, FastCheck.Arbitrary<TInput>>>
  /** Deterministic boundary corpus for L0_BOUNDARY (always exercised!) */
  readonly boundaryCorpus?: ReadonlyArray<TInput>
  /** Extract numeric projection axes from each generated input for FTA StratifiedTensor Var>0 anti-cosplay audit */
  readonly extractAxes: (input: TInput) => Record<string, number | null | undefined>
  /** Required spread axes that MUST have Var > eps (proves generator isn't constant/cosplay) */
  readonly requiredSpreadAxes: ReadonlyArray<string>
  /** Live execution target (real function, compiled JESL card, or subprocess CLI/Python runner) */
  readonly execute: (input: TInput, stratum: StratumId) => unknown | Promise<unknown>
  /** MPSE property cards evaluated over the binding env produced from (input, output) */
  readonly cards?: ReadonlyArray<MpsePropertyCard>
  /** Build MPSE env dict from (input, output) */
  readonly buildEnv?: (input: TInput, output: unknown) => Record<string, unknown>
  /** Optional direct imperative invariant predicate returning null if valid or error string if violated */
  readonly invariant?: (input: TInput, output: unknown, stratum: StratumId) => string | null | Promise<string | null>
  /** Optional adversarial mutation probes proving this property catches real broken code (kills theatrical tests!) */
  readonly mutationProbes?: ReadonlyArray<MutationProbeSpec<TInput>>
  /** Runs per stratum (default: { L0: boundary+40, L1: 120, L2: 40 }) */
  readonly runsPerStratum?: Partial<Record<StratumId, number>>
  /** Explicit seed for deterministic reproducibility */
  readonly seed?: number
}

export interface StatefulCommandSpec<TModel extends object, TReal> {
  readonly id: string
  readonly description: string
  readonly initialModel: () => TModel
  readonly createReal: () => TReal | Promise<TReal>
  readonly destroyReal?: (real: TReal) => void | Promise<void>
  readonly commandsArb: FastCheck.Arbitrary<Iterable<FastCheck.AsyncCommand<TModel, TReal, boolean>>>
  /** Optional MPSE invariant checked on every step history trace (supports `prev` and `temporal`) */
  readonly traceCards?: ReadonlyArray<MpsePropertyCard>
  readonly runs?: number
  readonly seed?: number
}

export interface ExtractedBlueprintContract {
  readonly sourcePath: string
  readonly title: string
  readonly extractedCards: ReadonlyArray<MpsePropertyCard>
  readonly hardVetoCodes: ReadonlyArray<string>
  readonly fsmTransitions: ReadonlyArray<{ readonly from: string; readonly to: string }>
  readonly numericBounds: ReadonlyArray<{ readonly symbol: string; readonly op: string; readonly bound: number; readonly line: number }>
  readonly invariantLines: ReadonlyArray<{ readonly id: string; readonly text: string; readonly line: number }>
}

export interface PropertyRunResult {
  readonly propertyId: string
  readonly description: string
  readonly status: "PASS" | "FAIL"
  readonly totalTrials: number
  readonly regressionReplays: number
  readonly stratumCounts: Record<string, number>
  readonly contradictCount: number
  readonly witnesses: ReadonlyArray<ShrunkWitness>
  readonly mutationResults: ReadonlyArray<{
    readonly probeId: string
    readonly caught: boolean
    readonly minimalInput?: unknown
    readonly reason: string
  }>
  readonly coverageTensor: StratifiedTensor
  readonly axisStats: ReadonlyArray<AxisStats>
  readonly hardVetoes: ReadonlyArray<PbtVetoCode>
  readonly durationMs: number
}

export interface PbtJournalEntry {
  readonly seq: number
  readonly ts: number
  readonly event: "RUN_START" | "SPEC_EXTRACTED" | "PROPERTY_RESULT" | "WITNESS_FROZEN" | "FTA_DECISION" | "RUN_CLOSE"
  readonly payload: Record<string, unknown>
  readonly prevHash: string
  readonly selfHash: string
}

export interface PbtReceipt {
  readonly receiptVersion: "mpse-pbt-v1"
  readonly runId: string
  readonly timestampIso: string
  readonly specPath?: string
  readonly extractedContract?: ExtractedBlueprintContract
  readonly seed: number
  readonly overallVerdict: "PASS" | "HARD_DENY"
  readonly decisionCell: DecisionCell
  readonly proofClass: ProofClass
  readonly hardVetoes: ReadonlyArray<PbtVetoCode>
  readonly totalTrials: number
  readonly totalCounterexamples: number
  readonly totalContradictions: number
  readonly totalMutantsTested: number
  readonly totalMutantsCaught: number
  readonly propertyResults: ReadonlyArray<PropertyRunResult>
  readonly jeslRunSummary: {
    readonly compiledNodes: ReadonlyArray<string>
    readonly executedBatches: ReadonlyArray<ReadonlyArray<string>>
    readonly jeslVerdict: string
    readonly journalRowsCount: number
  }
  readonly journalChain: ReadonlyArray<PbtJournalEntry>
  readonly chainValid: boolean
  readonly receiptSha256: string
}
