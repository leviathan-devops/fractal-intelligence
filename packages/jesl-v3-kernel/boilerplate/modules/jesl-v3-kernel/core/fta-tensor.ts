/**
 * core/fta-tensor.ts — Native Effect-TS Fractal Tensor Architecture (FTA) Kernel.
 *
 * Composes @fac/core (fractal-architecture-core/fac-ts) primitives directly into JESL v3
 * with Effect-TS TaggedError wrappers (zero shadow tensor cosplay, zero Python hop):
 *   1. StratifiedTensor + ValidMask (zero synthetic infill; NaN/missing cells stay masked false)
 *   2. assertAxisVariance(eps) (Var > 0 law; catches uniform-clone collapse)
 *   3. Exhaustive DecisionMatrix with unforgeable -Infinity hard vetoes
 *   4. DualPolarityField (+1 Anchor / -1 Repulsion, zero wall-clock decay ∂w/∂epoch ≡ 0)
 *   5. Viterbi2Best decoder (top-2 joint trajectories + structural margin)
 *   6. CauchyFactorGraph with connected-component anchor invariant (rejects unanchored components)
 */
import { Data, Effect } from "effect"
import {
  assertAxisVariance as facAssertAxisVariance,
  computeAxisStats as facComputeAxisStats,
  evaluateDecisionMatrix as facEvaluateDecisionMatrix,
  evaluateDualPolarityField as facEvaluateDualPolarityField,
  makeStratifiedTensor as facMakeStratifiedTensor,
  solveCauchyFactorGraph as facSolveCauchyFactorGraph,
  solveViterbi2Best as facSolveViterbi2Best,
  type AnchorFactor,
  type AxisStats,
  type DecisionAction,
  type DecisionCell,
  type DecisionMatrixInput,
  type DualPolarityResult,
  type HardVetoCode,
  type PairwiseFactor,
  type PolarityForce,
  type ProofClass,
  type StratifiedTensor,
  type TensorCell,
  type Viterbi2BestResult,
  type ViterbiCandidate,
  type ViterbiStep,
} from "@fac/core"

export type {
  AnchorFactor,
  AxisStats,
  DecisionAction,
  DecisionCell,
  DecisionMatrixInput,
  DualPolarityResult,
  HardVetoCode,
  PairwiseFactor,
  PolarityForce,
  ProofClass,
  StratifiedTensor,
  TensorCell,
  Viterbi2BestResult,
  ViterbiCandidate,
  ViterbiStep,
}

export class FtaKernelError extends Data.TaggedError("FtaKernelError")<{
  readonly code: HardVetoCode
  readonly message: string
  readonly detail?: Record<string, unknown>
}> {}

export function makeStratifiedTensor(
  axes: ReadonlyArray<string>,
  scales: ReadonlyArray<string>,
  cells: ReadonlyArray<TensorCell>
): StratifiedTensor {
  return facMakeStratifiedTensor(axes, scales, cells)
}

/** Compute exact statistics strictly over valid_mask == true cells (zero synthetic infill!). */
export function computeAxisStats(tensor: StratifiedTensor, axis: string): AxisStats {
  return facComputeAxisStats(tensor, axis)
}

/** Enforce Var(axis) > eps for multi-cell axes that require spread (prevents cloned uniform zones). */
export const assertAxisVariance = (
  tensor: StratifiedTensor,
  requiredSpreadAxes: ReadonlyArray<string>,
  eps = 1e-9
): Effect.Effect<ReadonlyArray<AxisStats>, FtaKernelError> =>
  Effect.try({
    try: () => facAssertAxisVariance(tensor, requiredSpreadAxes, eps),
    catch: (e: any) =>
      new FtaKernelError({
        code: (e?.code as HardVetoCode) ?? "DEGENERATE_AXIS_VARIANCE",
        message: e?.message ?? String(e),
        detail: e?.detail,
      }),
  })

/**
 * Exhaustive discrete DecisionMatrix over (ProofClass x HardVetoes x SemanticScore).
 * Delegates directly to @fac/core's DecisionMatrix kernel.
 */
export function evaluateDecisionMatrix(inp: DecisionMatrixInput): DecisionCell {
  const tensor = inp.tensor.validMask
    ? inp.tensor
    : facMakeStratifiedTensor(inp.tensor.axes, inp.tensor.scales, inp.tensor.cells)
  return facEvaluateDecisionMatrix({ ...inp, tensor })
}

/** Dual-Polarity Anchor (+1) / Repulsion (-1) field with strict zero-epoch-decay invariance. */
export function evaluateDualPolarityField(forces: ReadonlyArray<PolarityForce>): DualPolarityResult {
  return facEvaluateDualPolarityField(forces)
}

/**
 * Exact 2-Best Viterbi decoder across multi-stage JESL verification lattices.
 * Preserves hard -Infinity masks and returns both optimal path and runner-up invalidation path.
 */
export function solveViterbi2Best(
  steps: ReadonlyArray<ViterbiStep>,
  transitionScore: (fromState: string, toState: string) => number
): Viterbi2BestResult {
  return facSolveViterbi2Best(steps, transitionScore)
}

/**
 * Cauchy IRLS Factor Graph solver with mandatory connected-component anchor check.
 * Rejects any disconnected component lacking >= 1 hard anchor (no LM damping mask!).
 */
export const solveCauchyFactorGraph = (
  nNodes: number,
  anchors: ReadonlyArray<AnchorFactor>,
  edges: ReadonlyArray<PairwiseFactor>,
  scaleC = 1.0,
  iters = 25
): Effect.Effect<ReadonlyArray<number>, FtaKernelError> =>
  Effect.try({
    try: () => facSolveCauchyFactorGraph(nNodes, anchors, edges, scaleC, iters),
    catch: (e: any) =>
      new FtaKernelError({
        code: (e?.code as HardVetoCode) ?? "UNANCHORED_FACTOR_GRAPH",
        message: e?.message ?? String(e),
        detail: e?.detail,
      }),
  })
