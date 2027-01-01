/**
 * types.ts — Public contracts, typed errors, and Effect Context.Tag for @fia/engine.
 *
 * Strictly imports and re-exports mathematical primitives from frozen @fac/core
 * and @fac/effect (ZERO shadow math classes).
 */

import { Context, Data, type Effect } from "effect";
import {
  CauchyFactorGraph,
  DecisionMatrix,
  DualPolarityField,
  FcpDag,
  HARD_VETO_CODES,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  computeAxisStats,
  decodeWireScore,
  encodeWireScore,
  makeStratifiedTensor,
  solveViterbi2Best,
  toWireDecisionCell,
  type AnchorFactor,
  type AxisStats,
  type DecisionAction,
  type DecisionCell,
  type DualPolarityResult,
  type HardVetoCode,
  type PairwiseFactor,
  type PolarityForce,
  type ProofClass,
  type RawTensorCell,
  type StratifiedTensor,
  type TensorCell,
  type Viterbi2BestResult,
  type ViterbiCandidate,
  type ViterbiStep,
  type WireDecisionCell,
} from "@fac/core";
import type { FacKernelTaggedError } from "@fac/effect";

export {
  CauchyFactorGraph,
  DecisionMatrix,
  DualPolarityField,
  FcpDag,
  HARD_VETO_CODES,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  computeAxisStats,
  decodeWireScore,
  encodeWireScore,
  makeStratifiedTensor,
  solveViterbi2Best,
  toWireDecisionCell,
  type AnchorFactor,
  type AxisStats,
  type DecisionAction,
  type DecisionCell,
  type DualPolarityResult,
  type HardVetoCode,
  type PairwiseFactor,
  type PolarityForce,
  type ProofClass,
  type RawTensorCell,
  type StratifiedTensor,
  type TensorCell,
  type Viterbi2BestResult,
  type ViterbiCandidate,
  type ViterbiStep,
  type WireDecisionCell,
};

export const DEFAULT_SQLITE_BUSY_TIMEOUT_MS = 15000;
export const DEFAULT_VARIANCE_EPS = 1e-6;
export const DEFAULT_CAUCHY_SCALE_C = 1.0;
export const DEFAULT_CAUCHY_MAX_ITER = 80;
export const DEFAULT_CAUCHY_TOL = 1e-7;
export const MAX_PARITY_ABS_DIFF = 1e-6;
export const SHA256_HEX_LEN = 64;

const SHA256_HEX_RE = /^[a-f0-9]{64}$/;

export function isValidSha256Hex(value: string): boolean {
  return SHA256_HEX_RE.test(value);
}

export type ParentAnchorKind =
  | "schema"
  | "port"
  | "contract"
  | "exit_wall"
  | "baseline_sha";

export type FiaSessionDomain = "swe" | "plutus" | "generic";
export type FiaPlanAction = "INPAINT_LEAF" | "ESCALATE" | "HARD_VETO";

export interface ParentAnchor {
  readonly anchorId: string;
  readonly kind: ParentAnchorKind;
  readonly frozenAtTurn: number;
  readonly sha256: string;
  readonly immutable: true;
  readonly overrideReceiptSha?: string;
}

export interface PolarityForceRecord extends PolarityForce {
  readonly originalWeight: number;
  readonly reason: string;
  readonly createdAtEpoch: number;
}

export interface PolarityFieldSnapshot {
  readonly forces: ReadonlyArray<PolarityForceRecord>;
  readonly summary: DualPolarityResult;
  readonly maxWeightDrift: number;
}

export interface FiaSessionState {
  readonly sessionId: string;
  readonly domain: FiaSessionDomain;
  readonly epoch: number;
  readonly stateVersion: number;
  readonly stateSha256: string;
  readonly parentAnchors: ReadonlyArray<ParentAnchor>;
  readonly polarityField: PolarityFieldSnapshot;
  readonly lastDecision: DecisionCell | null;
  readonly lastTrajectory: Viterbi2BestResult | null;
  readonly lastFactorSolution: ReadonlyArray<number> | null;
}

export interface FiaCandidateActionStep {
  readonly stepId: string;
  readonly states: ReadonlyArray<string>;
  readonly emission: Readonly<Record<string, number>>;
}

export interface FiaStepInput {
  readonly sessionId: string;
  readonly evidenceTensor: StratifiedTensor | {
    readonly axes: ReadonlyArray<string>;
    readonly scales: ReadonlyArray<string>;
    readonly cells: ReadonlyArray<TensorCell | RawTensorCell>;
    readonly validMask?: ReadonlyArray<boolean>;
  };
  readonly proofClass?: ProofClass;
  readonly hardVetoes: ReadonlyArray<HardVetoCode>;
  readonly semanticScore?: number;
  readonly semanticFloor?: number;
  readonly denyCeiling?: number;
  readonly requiredSpreadAxes?: ReadonlyArray<string>;
  readonly varianceEps?: number;
  readonly candidateActions: ReadonlyArray<FiaCandidateActionStep>;
  readonly transitions: Readonly<Record<string, number>>;
  readonly nodeCount?: number;
  readonly anchorConstraints: ReadonlyArray<AnchorFactor>;
  readonly pairwiseEdges: ReadonlyArray<PairwiseFactor>;
  readonly scaleC?: number;
  readonly maxIter?: number;
  readonly tol?: number;
}

export interface FiaPlanStep {
  readonly action: FiaPlanAction;
  readonly decision: DecisionCell;
  readonly factorSolution: ReadonlyArray<number> | null;
  readonly trajectory: Viterbi2BestResult | null;
  readonly polarity: DualPolarityResult;
  readonly stateVersion: number;
  readonly stateSha256: string;
}

export interface WireViterbiCandidate {
  readonly path: ReadonlyArray<string>;
  readonly score: number | "-Infinity" | "Infinity";
}

export interface WireViterbi2BestResult {
  readonly primary: WireViterbiCandidate;
  readonly runnerUp: WireViterbiCandidate | null;
  readonly margin: number | "-Infinity" | "Infinity";
}

export interface WireFiaPlanStep {
  readonly action: FiaPlanAction;
  readonly decision: WireDecisionCell;
  readonly factorSolution: ReadonlyArray<number> | null;
  readonly trajectory: WireViterbi2BestResult | null;
  readonly polarity: DualPolarityResult;
  readonly stateVersion: number;
  readonly stateSha256: string;
}

export interface WireFiaSessionState {
  readonly sessionId: string;
  readonly domain: FiaSessionDomain;
  readonly epoch: number;
  readonly stateVersion: number;
  readonly stateSha256: string;
  readonly parentAnchors: ReadonlyArray<ParentAnchor>;
  readonly polarityField: PolarityFieldSnapshot;
  readonly lastDecision: WireDecisionCell | null;
  readonly lastTrajectory: WireViterbi2BestResult | null;
  readonly lastFactorSolution: ReadonlyArray<number> | null;
}

export interface FiaHistoryEntry {
  readonly seq: number;
  readonly sessionId: string;
  readonly stateVersion: number;
  readonly epoch: number;
  readonly eventKind: string;
  readonly action: string | null;
  readonly scoreWire: string | null;
  readonly codes: ReadonlyArray<HardVetoCode>;
  readonly stateSha256: string;
  readonly detail: Record<string, unknown>;
  readonly createdAtIso: string;
}

export function toWireViterbi2Best(res: Viterbi2BestResult): WireViterbi2BestResult {
  return {
    primary: {
      path: res.primary.path,
      score: encodeWireScore(res.primary.score),
    },
    runnerUp: res.runnerUp
      ? {
          path: res.runnerUp.path,
          score: encodeWireScore(res.runnerUp.score),
        }
      : null,
    margin: encodeWireScore(res.margin),
  };
}

export function fromWireViterbi2Best(wire: WireViterbi2BestResult): Viterbi2BestResult {
  return {
    primary: {
      path: wire.primary.path,
      score: decodeWireScore(wire.primary.score),
    },
    runnerUp: wire.runnerUp
      ? {
          path: wire.runnerUp.path,
          score: decodeWireScore(wire.runnerUp.score),
        }
      : null,
    margin: decodeWireScore(wire.margin),
  };
}

export function toWirePlanStep(step: FiaPlanStep): WireFiaPlanStep {
  return {
    action: step.action,
    decision: toWireDecisionCell(step.decision),
    factorSolution: step.factorSolution,
    trajectory: step.trajectory ? toWireViterbi2Best(step.trajectory) : null,
    polarity: step.polarity,
    stateVersion: step.stateVersion,
    stateSha256: step.stateSha256,
  };
}

export function toWireSessionState(state: FiaSessionState): WireFiaSessionState {
  return {
    sessionId: state.sessionId,
    domain: state.domain,
    epoch: state.epoch,
    stateVersion: state.stateVersion,
    stateSha256: state.stateSha256,
    parentAnchors: state.parentAnchors,
    polarityField: state.polarityField,
    lastDecision: state.lastDecision ? toWireDecisionCell(state.lastDecision) : null,
    lastTrajectory: state.lastTrajectory ? toWireViterbi2Best(state.lastTrajectory) : null,
    lastFactorSolution: state.lastFactorSolution,
  };
}

export class FiaUnanchoredSessionError extends Data.TaggedError("FiaUnanchoredSessionError")<{
  readonly code: "UNANCHORED_FACTOR_GRAPH";
  readonly action: "HARD_VETO";
  readonly score: "-Infinity";
  readonly sessionId: string;
  readonly message: string;
}> {}

export class FiaAnchorTamperError extends Data.TaggedError("FiaAnchorTamperError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly sessionId: string;
  readonly anchorId: string;
  readonly expectedSha256: string;
  readonly attemptedSha256: string;
  readonly message: string;
}> {}

export class FiaStateNotFoundError extends Data.TaggedError("FiaStateNotFoundError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly sessionId: string;
  readonly message: string;
}> {}

export class FiaParityError extends Data.TaggedError("FiaParityError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly metric: string;
  readonly delta: number;
  readonly message: string;
}> {}

export class FiaSchemaError extends Data.TaggedError("FiaSchemaError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly message: string;
}> {}

export type FiaAnchorViolationError =
  | FiaAnchorTamperError
  | FiaSchemaError;

export type FiaEngineError =
  | FiaUnanchoredSessionError
  | FiaAnchorTamperError
  | FiaStateNotFoundError
  | FiaParityError
  | FiaSchemaError
  | UnanchoredFactorGraphError
  | FacKernelTaggedError;

export interface FiaPlannerServiceApi {
  readonly freezeAnchor: (
    sessionId: string,
    anchor: ParentAnchor,
    domain?: FiaSessionDomain
  ) => Effect.Effect<FiaSessionState, FiaAnchorViolationError | FiaParityError>;
  readonly addRepulsionWall: (
    sessionId: string,
    id: string,
    weight: number,
    reason: string,
    activation?: number
  ) => Effect.Effect<FiaSessionState, FiaEngineError>;
  readonly addAnchorForce: (
    sessionId: string,
    id: string,
    weight: number,
    reason: string,
    activation?: number
  ) => Effect.Effect<FiaSessionState, FiaEngineError>;
  readonly step: (
    input: FiaStepInput
  ) => Effect.Effect<FiaPlanStep, FiaEngineError>;
  readonly loadState: (
    sessionId: string
  ) => Effect.Effect<FiaSessionState, FiaStateNotFoundError | FiaParityError | FiaSchemaError>;
  readonly listHistory: (
    sessionId: string
  ) => Effect.Effect<ReadonlyArray<FiaHistoryEntry>, FiaSchemaError>;
}

export class FiaPlannerService extends Context.Tag("@fia/engine/FiaPlannerService")<
  FiaPlannerService,
  FiaPlannerServiceApi
>() {}
