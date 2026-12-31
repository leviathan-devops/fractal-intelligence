/**
 * layers.ts — Composable Layer.succeed and Layer.effect live layers for FAC v1.0.
 */

import { Effect, Layer } from "effect";
import {
  BmtcaMatcher,
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_WEIGHTS_PATH,
  FacDatasetShaMismatchError,
  FacWeightsCorruptError,
  FcpDag,
  FcpDagCycleError as CoreFcpDagCycleError,
  FtaKernelError,
  assertAxisVariance,
  evaluateDecisionMatrix,
  evaluateDualPolarityField,
  makeFacPlaneTensor4x6,
  makeStratifiedTensor,
  solveCauchyFactorGraph,
  solveViterbi2Best,
} from "../../fac-ts/src/index";
import {
  FacDagCycleError,
  FacDatasetShaMismatch,
  FacHardVetoError,
  FacKernelTaggedError,
  FacWeightsCorrupt,
} from "./schemas";
import {
  FacDagService,
  FacDecisionService,
  FacMatcherService,
  FacTensorService,
} from "./services";

function toKernelError(err: unknown): FacKernelTaggedError {
  if (err instanceof FtaKernelError) {
    return new FacKernelTaggedError({
      code: err.code,
      message: err.message,
      detail: err.detail,
    });
  }
  return new FacKernelTaggedError({
    code: "SCHEMA_MISMATCH",
    message: err instanceof Error ? err.message : String(err),
  });
}

function toMatcherError(
  err: unknown
): FacDatasetShaMismatch | FacWeightsCorrupt | FacKernelTaggedError {
  if (err instanceof FacDatasetShaMismatchError) {
    return new FacDatasetShaMismatch({
      code: "FAC_DATASET_SHA_MISMATCH",
      message: err.message,
      detail: err.detail,
    });
  }
  if (err instanceof FacWeightsCorruptError) {
    return new FacWeightsCorrupt({
      code: "FAC_WEIGHTS_CORRUPT",
      message: err.message,
      detail: err.detail,
    });
  }
  return toKernelError(err);
}

export const FacTensorServiceLive = Layer.succeed(FacTensorService, {
  makeStratified: (axes, scales, cells, validMask) =>
    Effect.try({
      try: () => makeStratifiedTensor(axes, scales, cells, validMask),
      catch: toKernelError,
    }),

  makePlaneTensor4x6: (values, validMask) =>
    Effect.try({
      try: () => makeFacPlaneTensor4x6(values, validMask),
      catch: toKernelError,
    }),

  assertVariance: (tensor, requiredSpreadAxes, eps = 1e-6) =>
    Effect.try({
      try: () => assertAxisVariance(tensor, requiredSpreadAxes, eps),
      catch: toKernelError,
    }),

  solveCauchy: (nodeCount, anchors, edges, scaleC = 1.0, maxIter = 80, tol = 1e-7) =>
    Effect.try({
      try: () => solveCauchyFactorGraph(nodeCount, anchors, edges, scaleC, maxIter, tol),
      catch: toKernelError,
    }),

  solveViterbi2Best: (steps, transitionFn) =>
    Effect.try({
      try: () => solveViterbi2Best(steps, transitionFn),
      catch: toKernelError,
    }),
});

export function makeFacMatcherLayerFromInstance(matcher: BmtcaMatcher) {
  return Layer.succeed(FacMatcherService, {
    datasetSha256: matcher.datasetSha256,
    totalParams: matcher.totalParams,
    match: (tAudit, mValid) =>
      Effect.try({
        try: () => matcher.match(tAudit, mValid),
        catch: toMatcherError,
      }),
  });
}

export function makeFacMatcherLayerFromDicts(
  dataset: Record<string, unknown>,
  weights: Record<string, unknown>
): Layer.Layer<FacMatcherService, FacDatasetShaMismatch | FacWeightsCorrupt | FacKernelTaggedError> {
  return Layer.effect(
    FacMatcherService,
    Effect.try({
      try: () => BmtcaMatcher.fromDicts(dataset, weights),
      catch: toMatcherError,
    }).pipe(
      Effect.map((matcher) => ({
        datasetSha256: matcher.datasetSha256,
        totalParams: matcher.totalParams,
        match: (tAudit, mValid) =>
          Effect.try({
            try: () => matcher.match(tAudit, mValid),
            catch: toMatcherError,
          }),
      }))
    )
  );
}

export function makeFacMatcherLayer(
  archetypesPath = DEFAULT_ARCHETYPES_PATH,
  weightsPath = DEFAULT_WEIGHTS_PATH
): Layer.Layer<FacMatcherService, FacDatasetShaMismatch | FacWeightsCorrupt | FacKernelTaggedError> {
  return Layer.effect(
    FacMatcherService,
    Effect.try({
      try: () => BmtcaMatcher.fromFiles(archetypesPath, weightsPath),
      catch: toMatcherError,
    }).pipe(
      Effect.map((matcher) => ({
        datasetSha256: matcher.datasetSha256,
        totalParams: matcher.totalParams,
        match: (tAudit, mValid) =>
          Effect.try({
            try: () => matcher.match(tAudit, mValid),
            catch: toMatcherError,
          }),
      }))
    )
  );
}

export const FacMatcherServiceLive = makeFacMatcherLayer(
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_WEIGHTS_PATH
);

export const FacDagServiceLive = Layer.succeed(FacDagService, {
  topologicalSort: (nodes, edges) =>
    Effect.try({
      try: () => new FcpDag(nodes, edges).topologicalSort(),
      catch: (err) => {
        if (err instanceof CoreFcpDagCycleError) {
          return new FacDagCycleError({
            code: "FAC_DAG_CYCLE",
            cycleNodes: err.cycleNodes,
            message: err.message,
          });
        }
        return toKernelError(err);
      },
    }),

  propagateBlast: (nodes, edges, seeds, entrypoints = [], maxHops = 3) =>
    Effect.try({
      try: () => new FcpDag(nodes, edges, entrypoints).propagateBlast(seeds, maxHops),
      catch: (err) => {
        if (err instanceof CoreFcpDagCycleError) {
          return new FacDagCycleError({
            code: "FAC_DAG_CYCLE",
            cycleNodes: err.cycleNodes,
            message: err.message,
          });
        }
        return toKernelError(err);
      },
    }),
});

export const FacDecisionServiceLive = Layer.succeed(FacDecisionService, {
  evaluate: (input) =>
    Effect.try({
      try: () => evaluateDecisionMatrix(input),
      catch: toKernelError,
    }),

  evaluateOrVeto: (input) =>
    Effect.gen(function* () {
      const cell = yield* Effect.try({
        try: () => evaluateDecisionMatrix(input),
        catch: toKernelError,
      });
      if (cell.action === "HARD_DENY") {
        const inferredCode = cell.codes[0]
          ?? (cell.reason.includes("SEMANTIC_8090_DENY")
            ? "SEMANTIC_8090_DENY"
            : cell.reason.includes("TENSOR_ENERGY_DENY")
              ? "TENSOR_ENERGY_DENY"
              : "HARD_DENY");
        return yield* Effect.fail(
          new FacHardVetoError({
            code: inferredCode,
            codes: [...cell.codes],
            score: "-Infinity",
            reason: cell.reason,
          })
        );
      }
      return cell;
    }),

  evaluatePolarity: (forces) =>
    Effect.try({
      try: () => evaluateDualPolarityField(forces),
      catch: toKernelError,
    }),
});

export const FacCoreLayerLive = Layer.mergeAll(
  FacTensorServiceLive,
  FacMatcherServiceLive,
  FacDagServiceLive,
  FacDecisionServiceLive
);
