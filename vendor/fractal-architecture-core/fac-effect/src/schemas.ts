/**
 * schemas.ts — Effect Schema definitions and Schema.TaggedError domain errors for FAC v1.0.
 */

import { Schema } from "effect";

export const ProofClassSchema = Schema.Literal(
  "RUNTIME_PROVEN",
  "EXERCISED_EMPTY",
  "TEST_PROVEN_ONLY",
  "BROKEN"
);

export const HardVetoCodeSchema = Schema.Literal(
  "EXERCISED_EMPTY",
  "TEST_PROVEN_ONLY",
  "ROW_AS_PROOF",
  "SELF_MIRROR_THEATER",
  "LOCK18_OVERHEAD_BREACH",
  "HOOK_CWD_DEFECT",
  "REPORT_GATE_FAIL",
  "UNTESTED_INFLUENCE_H1",
  "SCHEMA_MISMATCH",
  "POSITIVE_CONTROL_ZERO",
  "DEGENERATE_AXIS_VARIANCE",
  "UNANCHORED_FACTOR_GRAPH"
);

export const DecisionActionSchema = Schema.Literal(
  "ALLOW",
  "HARD_DENY",
  "RETRY",
  "ESCALATE"
);

export const TensorCellSchema = Schema.Struct({
  axis: Schema.String,
  scale: Schema.String,
  value: Schema.Number,
  valid: Schema.Boolean,
  source: Schema.String,
});

export const StratifiedTensorSchema = Schema.Struct({
  axes: Schema.Array(Schema.String),
  scales: Schema.Array(Schema.String),
  cells: Schema.Array(TensorCellSchema),
  validMask: Schema.Array(Schema.Boolean),
});

export const FacPlaneTensor4x6Schema = Schema.Struct({
  planes: Schema.Array(Schema.String),
  values: Schema.Array(Schema.Array(Schema.Number)),
  validMask: Schema.Array(Schema.Array(Schema.Boolean)),
});

export const DagEdgeSchema = Schema.Struct({
  source: Schema.String,
  target: Schema.String,
  kind: Schema.optional(Schema.String),
});

export const DecisionCellWireSchema = Schema.Struct({
  action: DecisionActionSchema,
  score: Schema.Union(Schema.Number, Schema.Literal("-Infinity"), Schema.Literal("Infinity")),
  codes: Schema.Array(HardVetoCodeSchema),
  reason: Schema.String,
});

export class FacDatasetShaMismatch extends Schema.TaggedError<FacDatasetShaMismatch>()(
  "FacDatasetShaMismatch",
  {
    code: Schema.Literal("FAC_DATASET_SHA_MISMATCH"),
    message: Schema.String,
    detail: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.Unknown })),
  }
) {}

export class FacWeightsCorrupt extends Schema.TaggedError<FacWeightsCorrupt>()(
  "FacWeightsCorrupt",
  {
    code: Schema.Literal("FAC_WEIGHTS_CORRUPT"),
    message: Schema.String,
    detail: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.Unknown })),
  }
) {}

export class FacHardVetoError extends Schema.TaggedError<FacHardVetoError>()(
  "FacHardVetoError",
  {
    code: Schema.String,
    codes: Schema.Array(HardVetoCodeSchema),
    score: Schema.Literal("-Infinity"),
    reason: Schema.String,
  }
) {}

export class FacDagCycleError extends Schema.TaggedError<FacDagCycleError>()(
  "FacDagCycleError",
  {
    code: Schema.Literal("FAC_DAG_CYCLE"),
    cycleNodes: Schema.Array(Schema.String),
    message: Schema.String,
  }
) {}

export class FacKernelTaggedError extends Schema.TaggedError<FacKernelTaggedError>()(
  "FacKernelTaggedError",
  {
    code: Schema.String,
    message: Schema.String,
    detail: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.Unknown })),
  }
) {}

export type FacError =
  | FacDatasetShaMismatch
  | FacWeightsCorrupt
  | FacHardVetoError
  | FacDagCycleError
  | FacKernelTaggedError;
