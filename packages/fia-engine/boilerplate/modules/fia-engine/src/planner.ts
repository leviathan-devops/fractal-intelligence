/**
 * planner.ts — Stateful multi-turn FiaSessionPlanner (Effect Service / Layer).
 *
 * Strictly composes frozen @fac/core + @fac/effect services:
 * 1. Parent-Before-Leaf Gate (FIC-AX-01): fails closed with FiaUnanchoredSessionError
 *    when parentAnchors.length === 0.
 * 2. StratifiedTensor normalization (ValidMask intact; zero synthetic infill).
 * 3. DecisionMatrix hard-veto dominance (-Infinity) BEFORE scoring and solving.
 * 4. assertAxisVariance spread check (DEGENERATE_AXIS_VARIANCE -> HARD_VETO -Infinity).
 * 5. CauchyFactorGraph IRLS solver (preserving UnanchoredFactorGraphError directly).
 * 6. solveViterbi2Best exact K=2 decoder preserving -Infinity barriers.
 * 7. DualPolarityField evaluation with strict zero-epoch-decay verification (FIC-AX-05).
 * 8. Atomic SQLite-WAL persistence across process restarts.
 */

import { Effect, Layer } from "effect";
import {
  FacDagServiceLive,
  FacDecisionService,
  FacDecisionServiceLive,
  FacTensorService,
  FacTensorServiceLive,
} from "@fac/effect";
import { FiaStateStore } from "./store";
import {
  DEFAULT_CAUCHY_MAX_ITER,
  DEFAULT_CAUCHY_SCALE_C,
  DEFAULT_CAUCHY_TOL,
  DEFAULT_VARIANCE_EPS,
  DualPolarityField,
  FiaAnchorTamperError,
  FiaParityError,
  FiaPlannerService,
  FiaSchemaError,
  FiaStateNotFoundError,
  FiaUnanchoredSessionError,
  UnanchoredFactorGraphError,
  type FiaEngineError,
  type FiaPlanAction,
  type FiaPlanStep,
  type FiaPlannerServiceApi,
  type FiaSessionDomain,
  type FiaStepInput,
  type HardVetoCode,
  type ParentAnchor,
  type ProofClass,
  type ViterbiStep,
} from "./types";

function mapStoreError<E>(err: unknown): E {
  if (
    err instanceof FiaAnchorTamperError ||
    err instanceof FiaParityError ||
    err instanceof FiaSchemaError ||
    err instanceof FiaStateNotFoundError ||
    err instanceof FiaUnanchoredSessionError
  ) {
    return err as E;
  }
  return new FiaSchemaError({
    code: "SCHEMA_MISMATCH",
    message: err instanceof Error ? err.message : String(err),
  }) as E;
}

function inferNodeCount(input: FiaStepInput): number {
  if (input.nodeCount !== undefined) {
    if (!Number.isInteger(input.nodeCount) || input.nodeCount < 0) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `nodeCount must be a non-negative integer, got ${String(input.nodeCount)}`,
      });
    }
    return input.nodeCount;
  }
  let maxIdx = -1;
  for (const a of input.anchorConstraints) {
    if (a.node > maxIdx) maxIdx = a.node;
  }
  for (const e of input.pairwiseEdges) {
    if (e.i > maxIdx) maxIdx = e.i;
    if (e.j > maxIdx) maxIdx = e.j;
  }
  return maxIdx + 1;
}

function makePlannerApi(
  store: FiaStateStore,
  tensorSvc: Effect.Effect.Success<typeof FacTensorService>,
  decisionSvc: Effect.Effect.Success<typeof FacDecisionService>
): FiaPlannerServiceApi {
  return {
    freezeAnchor: (
      sessionId: string,
      anchor: ParentAnchor,
      domain: FiaSessionDomain = "generic"
    ) =>
      Effect.try({
        try: () => store.freezeAnchor(sessionId, anchor, domain),
        catch: (err) => mapStoreError<FiaAnchorTamperError | FiaSchemaError | FiaParityError>(err),
      }),

    addRepulsionWall: (
      sessionId: string,
      id: string,
      weight: number,
      reason: string,
      activation = 1.0
    ) =>
      Effect.try({
        try: () => store.addPolarityForce(sessionId, id, -1, weight, reason, activation),
        catch: (err) => mapStoreError<FiaEngineError>(err),
      }),

    addAnchorForce: (
      sessionId: string,
      id: string,
      weight: number,
      reason: string,
      activation = 1.0
    ) =>
      Effect.try({
        try: () => store.addPolarityForce(sessionId, id, 1, weight, reason, activation),
        catch: (err) => mapStoreError<FiaEngineError>(err),
      }),

    loadState: (sessionId: string) =>
      Effect.try({
        try: () => store.loadState(sessionId),
        catch: (err) =>
          mapStoreError<FiaStateNotFoundError | FiaParityError | FiaSchemaError>(err),
      }),

    listHistory: (sessionId: string) =>
      Effect.try({
        try: () => store.listHistory(sessionId),
        catch: (err) => mapStoreError<FiaSchemaError>(err),
      }),

    step: (input: FiaStepInput): Effect.Effect<FiaPlanStep, FiaEngineError> =>
      Effect.gen(function* () {
        const existing = yield* Effect.try({
          try: () => store.maybeLoadState(input.sessionId),
          catch: (err) => mapStoreError<FiaEngineError>(err),
        });

        // 1. Parent-Before-Leaf Gate (FIC-AX-01)
        if (!existing || existing.parentAnchors.length === 0) {
          return yield* Effect.fail(
            new FiaUnanchoredSessionError({
              code: "UNANCHORED_FACTOR_GRAPH",
              action: "HARD_VETO",
              score: "-Infinity",
              sessionId: input.sessionId,
              message: `FIC-AX-01 HARD_VETO: session '${input.sessionId}' has 0 frozen parentAnchors; freeze parent containers before calling step()`,
            })
          );
        }

        // 2. Explicit evidenceTensor schema guard + StratifiedTensor normalization via @fac/effect
        if (
          !input.evidenceTensor ||
          typeof input.evidenceTensor !== "object" ||
          !Array.isArray(input.evidenceTensor.axes) ||
          !Array.isArray(input.evidenceTensor.scales) ||
          !Array.isArray(input.evidenceTensor.cells)
        ) {
          return yield* Effect.fail(
            new FiaSchemaError({
              code: "SCHEMA_MISMATCH",
              message: "FiaStepInput.evidenceTensor must be an object with axes, scales, and cells arrays",
            })
          );
        }
        const tensor = yield* tensorSvc.makeStratified(
          input.evidenceTensor.axes,
          input.evidenceTensor.scales,
          input.evidenceTensor.cells,
          input.evidenceTensor.validMask
        );

        // 3. DecisionMatrix hard-veto dominance (-Infinity) BEFORE variance scoring & solving
        const VALID_PROOF_CLASSES: ReadonlySet<string> = new Set([
          "RUNTIME_PROVEN",
          "EXERCISED_EMPTY",
          "TEST_PROVEN_ONLY",
          "BROKEN",
        ]);
        const normalizedProofClass =
          typeof input.proofClass === "string" ? input.proofClass.trim() : "";
        if (!normalizedProofClass || !VALID_PROOF_CLASSES.has(normalizedProofClass)) {
          return yield* Effect.fail(
            new FiaSchemaError({
              code: "SCHEMA_MISMATCH",
              message: `step input requires valid ProofClass (${[...VALID_PROOF_CLASSES].join("|")}); got '${String(input.proofClass)}'`,
            })
          );
        }
        const proofClass = normalizedProofClass as ProofClass;
        const initialDecision = yield* decisionSvc.evaluate({
          proofClass,
          hardVetoes: input.hardVetoes,
          tensor,
          semanticScore: input.semanticScore,
          semanticFloor: input.semanticFloor,
          denyCeiling: input.denyCeiling,
        });

        if (initialDecision.action === "HARD_DENY") {
          const vetoPolarity = existing.polarityField.summary;
          const persisted = yield* Effect.try({
            try: () =>
              store.recordStep({
                sessionId: input.sessionId,
                action: "HARD_VETO",
                decision: initialDecision,
                factorSolution: null,
                trajectory: null,
                detail: {
                  stage: "decision_matrix_pre_solve",
                  polarityNetField: vetoPolarity.netField,
                },
              }),
            catch: (err) => mapStoreError<FiaEngineError>(err),
          });
          return {
            action: "HARD_VETO" as FiaPlanAction,
            decision: initialDecision,
            factorSolution: null,
            trajectory: null,
            polarity: vetoPolarity,
            stateVersion: persisted.stateVersion,
            stateSha256: persisted.stateSha256,
          };
        }

        // 4. Axis variance spread check (degenerate axes route to -Infinity HARD_VETO)
        const eps = input.varianceEps ?? DEFAULT_VARIANCE_EPS;
        const varianceOutcome = yield* Effect.either(
          tensorSvc.assertVariance(tensor, input.requiredSpreadAxes, eps)
        );
        const varianceStats = varianceOutcome._tag === "Right" ? varianceOutcome.right : [];
        let degenerateVarianceMsg: string | null =
          varianceOutcome._tag === "Left" ? varianceOutcome.left.message : null;
        if (degenerateVarianceMsg === null) {
          const statsByAxis = new Map(varianceStats.map((st): [string, typeof st] => [st.axis, st]));
          const spreadAxes = input.requiredSpreadAxes ?? tensor.axes;
          for (const spreadAxis of spreadAxes) {
            const st = statsByAxis.get(spreadAxis);
            if (!st || st.validCount < 2 || !(st.variance > eps)) {
              degenerateVarianceMsg = `Required spread axis '${spreadAxis}' has validCount=${st?.validCount ?? 0} (< 2) or variance=${st?.variance ?? 0} <= ${eps}`;
              break;
            }
          }
        }
        if (degenerateVarianceMsg !== null) {
          const vetoPolarity = existing.polarityField.summary;
          const vetoes: HardVetoCode[] = input.hardVetoes.includes("DEGENERATE_AXIS_VARIANCE")
            ? [...input.hardVetoes]
            : [...input.hardVetoes, "DEGENERATE_AXIS_VARIANCE"];
          const vetoDecision = yield* decisionSvc.evaluate({
            proofClass,
            hardVetoes: vetoes,
            tensor,
            semanticScore: input.semanticScore,
            semanticFloor: input.semanticFloor,
            denyCeiling: input.denyCeiling,
          });
          const persisted = yield* Effect.try({
            try: () =>
              store.recordStep({
                sessionId: input.sessionId,
                action: "HARD_VETO",
                decision: vetoDecision,
                factorSolution: null,
                trajectory: null,
                detail: {
                  stage: "axis_variance_gate",
                  varianceError: degenerateVarianceMsg,
                },
              }),
            catch: (err) => mapStoreError<FiaEngineError>(err),
          });
          return {
            action: "HARD_VETO" as FiaPlanAction,
            decision: vetoDecision,
            factorSolution: null,
            trajectory: null,
            polarity: vetoPolarity,
            stateVersion: persisted.stateVersion,
            stateSha256: persisted.stateSha256,
          };
        }

        // 5. CauchyFactorGraph IRLS solver (preserves @fac/core UnanchoredFactorGraphError)
        const nodeCount = yield* Effect.try({
          try: () => inferNodeCount(input),
          catch: (err) => mapStoreError<FiaSchemaError>(err),
        });
        const scaleC = input.scaleC ?? DEFAULT_CAUCHY_SCALE_C;
        const maxIter = input.maxIter ?? DEFAULT_CAUCHY_MAX_ITER;
        const tol = input.tol ?? DEFAULT_CAUCHY_TOL;

        const cauchyOutcome = yield* Effect.either(
          tensorSvc.solveCauchy(
            nodeCount,
            input.anchorConstraints,
            input.pairwiseEdges,
            scaleC,
            maxIter,
            tol
          )
        );
        if (cauchyOutcome._tag === "Left") {
          const err = cauchyOutcome.left;
          if (err.code === "UNANCHORED_FACTOR_GRAPH") {
            return yield* Effect.fail(new UnanchoredFactorGraphError(err.message, err.detail));
          }
          return yield* Effect.fail(err);
        }
        const factorSolution = cauchyOutcome.right;

        // 6. Exact 2-Best Viterbi trajectory decoding preserving -Infinity barriers
        const viterbiSteps: ViterbiStep[] = input.candidateActions.map((s) => ({
          stepId: s.stepId,
          states: s.states,
          emission: s.emission,
        }));
        const trajectory = yield* tensorSvc.solveViterbi2Best(
          viterbiSteps,
          (fromState, toState) => input.transitions[`${fromState}->${toState}`] ?? 0.0
        );

        // 7. DualPolarityField evaluation strictly AFTER hard-veto, Cauchy, and Viterbi stages
        const polaritySummary = DualPolarityField.score(
          existing.polarityField.forces.map((f) => ({
            id: f.id,
            polarity: f.polarity,
            weight: f.weight,
            activation: f.activation,
          }))
        );

        // 8. Resolve final FiaPlanAction — enforce FIA_ENGINE_SPEC §3.2 hard-veto consistency
        // (HARD_VETO MUST carry decision.score === -Infinity, factorSolution: null, trajectory: null).
        if (!Number.isFinite(trajectory.primary.score)) {
          const barrierVetoes: HardVetoCode[] = Array.from(
            new Set<HardVetoCode>([...input.hardVetoes, "SCHEMA_MISMATCH"])
          );
          const vetoDecision = yield* decisionSvc.evaluate({
            proofClass,
            hardVetoes: barrierVetoes,
            tensor,
            semanticScore: input.semanticScore,
            semanticFloor: input.semanticFloor,
            denyCeiling: input.denyCeiling,
          });
          const persistedVeto = yield* Effect.try({
            try: () =>
              store.recordStep({
                sessionId: input.sessionId,
                action: "HARD_VETO",
                decision: vetoDecision,
                factorSolution: null,
                trajectory: null,
                detail: {
                  stage: "viterbi_barrier_hard_veto",
                  axisCount: varianceStats.length,
                  nodeCount,
                  polarityNetField: polaritySummary.netField,
                  dominantPolarity: polaritySummary.dominantPolarity,
                  anchorCount: existing.parentAnchors.length,
                },
              }),
            catch: (err) => mapStoreError<FiaEngineError>(err),
          });
          return {
            action: "HARD_VETO" as FiaPlanAction,
            decision: vetoDecision,
            factorSolution: null,
            trajectory: null,
            polarity: polaritySummary,
            stateVersion: persistedVeto.stateVersion,
            stateSha256: persistedVeto.stateSha256,
          };
        }

        const action: FiaPlanAction =
          initialDecision.action === "ESCALATE" ||
          polaritySummary.dominantPolarity === -1
            ? "ESCALATE"
            : "INPAINT_LEAF";

        // 9. Atomic SQLite-WAL snapshot commit
        const persisted = yield* Effect.try({
          try: () =>
            store.recordStep({
              sessionId: input.sessionId,
              action,
              decision: initialDecision,
              factorSolution,
              trajectory,
              detail: {
                stage: "solved",
                axisCount: varianceStats.length,
                nodeCount,
                polarityNetField: polaritySummary.netField,
                dominantPolarity: polaritySummary.dominantPolarity,
                anchorCount: existing.parentAnchors.length,
              },
            }),
          catch: (err) => mapStoreError<FiaEngineError>(err),
        });

        return {
          action,
          decision: initialDecision,
          factorSolution,
          trajectory,
          polarity: polaritySummary,
          stateVersion: persisted.stateVersion,
          stateSha256: persisted.stateSha256,
        };
      }),
  };
}

export const FacEngineDepsLive = Layer.mergeAll(
  FacTensorServiceLive,
  FacDecisionServiceLive,
  FacDagServiceLive
);

export function makeFiaPlannerLayer(
  dbPath: string
): Layer.Layer<FiaPlannerService> {
  return Layer.scoped(
    FiaPlannerService,
    Effect.gen(function* () {
      const store = yield* Effect.acquireRelease(
        Effect.sync(() => new FiaStateStore(dbPath)),
        (s) => Effect.sync(() => s.close())
      );
      const tensorSvc = yield* FacTensorService;
      const decisionSvc = yield* FacDecisionService;
      return makePlannerApi(store, tensorSvc, decisionSvc);
    })
  ).pipe(Layer.provide(FacEngineDepsLive));
}
