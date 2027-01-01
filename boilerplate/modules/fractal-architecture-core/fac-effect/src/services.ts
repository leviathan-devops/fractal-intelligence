/**
 * services.ts — Effect Context.Tag service interfaces for FAC v1.0.
 */

import { Context, Effect } from "effect";
import type {
  AnchorFactor,
  AxisStats,
  BmtcaMatchResult,
  DagEdge,
  DecisionCell,
  DecisionMatrixInput,
  DualPolarityResult,
  FacPlaneTensor4x6,
  FcpBlastResult,
  PairwiseFactor,
  PolarityForce,
  RawTensorCell,
  StratifiedTensor,
  TensorCell,
  Viterbi2BestResult,
  ViterbiStep,
} from "../../fac-ts/src/index";
import type {
  FacDagCycleError,
  FacDatasetShaMismatch,
  FacHardVetoError,
  FacKernelTaggedError,
  FacWeightsCorrupt,
} from "./schemas";

export interface FacTensorServiceApi {
  readonly makeStratified: (
    axes: ReadonlyArray<string>,
    scales: ReadonlyArray<string>,
    cells: ReadonlyArray<TensorCell | RawTensorCell>,
    validMask?: ReadonlyArray<boolean>
  ) => Effect.Effect<StratifiedTensor, FacKernelTaggedError>;

  readonly makePlaneTensor4x6: (
    values: ReadonlyArray<ReadonlyArray<number | null>>,
    validMask?: ReadonlyArray<ReadonlyArray<boolean>>
  ) => Effect.Effect<FacPlaneTensor4x6, FacKernelTaggedError>;

  readonly assertVariance: (
    tensor: StratifiedTensor,
    requiredSpreadAxes?: ReadonlyArray<string>,
    eps?: number
  ) => Effect.Effect<ReadonlyArray<AxisStats>, FacKernelTaggedError>;

  readonly solveCauchy: (
    nodeCount: number,
    anchors: ReadonlyArray<AnchorFactor>,
    edges: ReadonlyArray<PairwiseFactor>,
    scaleC?: number,
    maxIter?: number,
    tol?: number
  ) => Effect.Effect<ReadonlyArray<number>, FacKernelTaggedError>;

  readonly solveViterbi2Best: (
    steps: ReadonlyArray<ViterbiStep>,
    transitionFn: (fromState: string, toState: string) => number
  ) => Effect.Effect<Viterbi2BestResult, FacKernelTaggedError>;
}

export class FacTensorService extends Context.Tag("@fac/effect/FacTensorService")<
  FacTensorService,
  FacTensorServiceApi
>() {}

export interface FacMatcherServiceApi {
  readonly datasetSha256: string;
  readonly totalParams: number;
  readonly match: (
    tAudit: ReadonlyArray<ReadonlyArray<number | null>>,
    mValid?: ReadonlyArray<ReadonlyArray<boolean>>
  ) => Effect.Effect<BmtcaMatchResult, FacDatasetShaMismatch | FacWeightsCorrupt | FacKernelTaggedError>;
}

export class FacMatcherService extends Context.Tag("@fac/effect/FacMatcherService")<
  FacMatcherService,
  FacMatcherServiceApi
>() {}

export interface FacDagServiceApi {
  readonly topologicalSort: (
    nodes: ReadonlyArray<string>,
    edges: ReadonlyArray<DagEdge | readonly [string, string]>
  ) => Effect.Effect<ReadonlyArray<string>, FacDagCycleError | FacKernelTaggedError>;

  readonly propagateBlast: (
    nodes: ReadonlyArray<string>,
    edges: ReadonlyArray<DagEdge | readonly [string, string]>,
    seeds: ReadonlyArray<string>,
    entrypoints?: ReadonlyArray<string>,
    maxHops?: number
  ) => Effect.Effect<FcpBlastResult, FacDagCycleError | FacKernelTaggedError>;
}

export class FacDagService extends Context.Tag("@fac/effect/FacDagService")<
  FacDagService,
  FacDagServiceApi
>() {}

export interface FacDecisionServiceApi {
  readonly evaluate: (
    input: DecisionMatrixInput
  ) => Effect.Effect<DecisionCell, FacKernelTaggedError>;

  readonly evaluateOrVeto: (
    input: DecisionMatrixInput
  ) => Effect.Effect<DecisionCell, FacHardVetoError | FacKernelTaggedError>;

  readonly evaluatePolarity: (
    forces: ReadonlyArray<PolarityForce>
  ) => Effect.Effect<DualPolarityResult, FacKernelTaggedError>;
}

export class FacDecisionService extends Context.Tag("@fac/effect/FacDecisionService")<
  FacDecisionService,
  FacDecisionServiceApi
>() {}
