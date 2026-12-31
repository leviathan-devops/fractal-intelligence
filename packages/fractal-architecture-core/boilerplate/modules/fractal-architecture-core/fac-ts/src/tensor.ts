/**
 * tensor.ts — Zero-dependency StratifiedTensor with explicit ValidMask,
 * axis variance > 1e-6 enforcement, and 4-plane x 6-feature FAC tensor.
 */

export const FAC_PLANES = [
  "code_ast_geometry",
  "graphify_ripwire_topology",
  "proof_test_integrity",
  "semantica_cot_psychology",
] as const;

export type FacPlaneName = (typeof FAC_PLANES)[number];
export const FAC_FEATURES_PER_PLANE = 6;

export class FtaKernelError extends Error {
  readonly code: string;
  readonly detail: Record<string, unknown>;

  constructor(code: string, message?: string, detail: Record<string, unknown> = {}) {
    const msg = message ?? code;
    super(msg !== code ? `${code}: ${msg}` : code);
    this.name = "FtaKernelError";
    this.code = code;
    this.detail = detail;
  }
}

export class DegenerateAxisVarianceError extends FtaKernelError {
  constructor(message = "DEGENERATE_AXIS_VARIANCE", detail: Record<string, unknown> = {}) {
    super("DEGENERATE_AXIS_VARIANCE", message, detail);
    this.name = "DegenerateAxisVarianceError";
  }
}

export interface TensorCell {
  readonly axis: string;
  readonly scale: string;
  readonly value: number;
  readonly valid: boolean;
  readonly source: string;
}

export interface RawTensorCell {
  readonly axis: string;
  readonly scale: string;
  readonly value: number | null;
  readonly valid: boolean;
  readonly source?: string;
}

export interface AxisStats {
  readonly axis: string;
  readonly validCount: number;
  readonly totalCount: number;
  readonly mean: number;
  readonly variance: number;
  readonly min: number;
  readonly max: number;
}

export interface StratifiedTensor {
  readonly axes: ReadonlyArray<string>;
  readonly scales: ReadonlyArray<string>;
  readonly cells: ReadonlyArray<TensorCell>;
  readonly validMask: ReadonlyArray<boolean>;
}

export function isCellValid(cell: TensorCell): boolean {
  return Boolean(cell.valid && Number.isFinite(cell.value));
}

export function makeStratifiedTensor(
  axes: ReadonlyArray<string>,
  scales: ReadonlyArray<string>,
  cells: ReadonlyArray<TensorCell | RawTensorCell>,
  validMask?: ReadonlyArray<boolean>
): StratifiedTensor {
  if (validMask !== undefined && validMask.length !== cells.length) {
    throw new Error(`validMask length (${validMask.length}) must match cells length (${cells.length})`);
  }
  const normalized: TensorCell[] = [];
  const mask: boolean[] = [];
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]!;
    const explicitOk = validMask === undefined ? true : Boolean(validMask[i]);
    const val = c.value === null ? Number.NaN : Number(c.value);
    const ok = Boolean(c.valid && explicitOk && Number.isFinite(val));
    normalized.push({
      axis: String(c.axis),
      scale: String(c.scale),
      value: val,
      valid: ok,
      source: String(c.source ?? ""),
    });
    mask.push(ok);
  }
  return {
    axes: [...axes],
    scales: [...scales],
    cells: normalized,
    validMask: mask,
  };
}

export function getTensorCell(tensor: StratifiedTensor, axis: string, scale: string): TensorCell | null {
  for (const c of tensor.cells) {
    if (c.axis === axis && c.scale === scale) return c;
  }
  return null;
}

export function getTensorValue(tensor: StratifiedTensor, axis: string, scale: string): number | null {
  const cell = getTensorCell(tensor, axis, scale);
  if (!cell || !isCellValid(cell)) return null;
  return cell.value;
}

export function computeAxisStats(tensor: StratifiedTensor, axis: string): AxisStats {
  const all = tensor.cells.filter((c) => c.axis === axis);
  const valid = all.filter(isCellValid);
  if (valid.length === 0) {
    return {
      axis,
      validCount: 0,
      totalCount: all.length,
      mean: Number.NaN,
      variance: Number.NaN,
      min: Number.NaN,
      max: Number.NaN,
    };
  }
  const mean = valid.reduce((s, c) => s + c.value, 0) / valid.length;
  const variance = valid.reduce((s, c) => s + (c.value - mean) ** 2, 0) / valid.length;
  let min = valid[0]!.value;
  let max = valid[0]!.value;
  for (const c of valid) {
    if (c.value < min) min = c.value;
    if (c.value > max) max = c.value;
  }
  return { axis, validCount: valid.length, totalCount: all.length, mean, variance, min, max };
}

export function assertAxisVariance(
  tensor: StratifiedTensor,
  requiredSpreadAxes?: ReadonlyArray<string>,
  eps = 1e-6
): AxisStats[] {
  if (tensor.axes.length === 0) {
    throw new FtaKernelError("SCHEMA_MISMATCH", "FAC_EMPTY_TENSOR_AXES: tensor has 0 axes");
  }
  const spreadSet = new Set(requiredSpreadAxes ?? tensor.axes);
  const out: AxisStats[] = [];
  for (const axis of tensor.axes) {
    const st = computeAxisStats(tensor, axis);
    out.push(st);
    if (st.validCount === 0) {
      throw new DegenerateAxisVarianceError(
        `Axis '${axis}' has 0 valid cells (valid_mask all false — no synthetic infill allowed)`,
        { axis, totalCount: st.totalCount }
      );
    }
    if (spreadSet.has(axis) && st.validCount >= 2 && !(st.variance > eps)) {
      throw new DegenerateAxisVarianceError(
        `Axis '${axis}' collapsed to uniform values (variance=${st.variance} <= ${eps})`,
        { axis, mean: st.mean, variance: st.variance, validCount: st.validCount }
      );
    }
  }
  return out;
}

export interface FacPlaneTensor4x6 {
  readonly planes: ReadonlyArray<string>;
  readonly values: ReadonlyArray<ReadonlyArray<number>>;
  readonly validMask: ReadonlyArray<ReadonlyArray<boolean>>;
}

export function makeFacPlaneTensor4x6(
  values: ReadonlyArray<ReadonlyArray<number | null>>,
  validMask?: ReadonlyArray<ReadonlyArray<boolean>>,
  planes: ReadonlyArray<string> = FAC_PLANES
): FacPlaneTensor4x6 {
  if (values.length !== FAC_PLANES.length) {
    throw new FtaKernelError("SCHEMA_MISMATCH", `Expected ${FAC_PLANES.length} planes, got ${values.length}`);
  }
  if (planes.length !== FAC_PLANES.length) {
    throw new FtaKernelError("SCHEMA_MISMATCH", `FAC_PLANE_COUNT_MISMATCH: expected ${FAC_PLANES.length} plane names, got ${planes.length}`);
  }
  if (validMask !== undefined && validMask.length !== FAC_PLANES.length) {
    throw new FtaKernelError("SCHEMA_MISMATCH", `Expected ${FAC_PLANES.length} mask planes, got ${validMask.length}`);
  }
  const normVals: number[][] = [];
  const normMask: boolean[][] = [];
  for (let p = 0; p < FAC_PLANES.length; p++) {
    const row = values[p]!;
    if (row.length !== FAC_FEATURES_PER_PLANE) {
      throw new FtaKernelError("SCHEMA_MISMATCH", `Plane ${p} expected ${FAC_FEATURES_PER_PLANE} features, got ${row.length}`);
    }
    const mRow = validMask ? validMask[p]! : row.map((v) => v !== null);
    if (mRow.length !== FAC_FEATURES_PER_PLANE) {
      throw new FtaKernelError("SCHEMA_MISMATCH", `Mask plane ${p} expected ${FAC_FEATURES_PER_PLANE} flags, got ${mRow.length}`);
    }
    const vCells: number[] = [];
    const mCells: boolean[] = [];
    for (let d = 0; d < FAC_FEATURES_PER_PLANE; d++) {
      const rawV = row[d];
      if (rawV === null || rawV === undefined) {
        vCells.push(Number.NaN);
        mCells.push(false);
      } else {
        const fv = Number(rawV);
        const ok = Boolean(mRow[d]) && Number.isFinite(fv);
        vCells.push(ok ? fv : Number.NaN);
        mCells.push(ok);
      }
    }
    normVals.push(vCells);
    normMask.push(mCells);
  }
  return { planes: [...planes], values: normVals, validMask: normMask };
}

export function getActivePlanes(tensor: FacPlaneTensor4x6): number[] {
  const active: number[] = [];
  for (let p = 0; p < tensor.planes.length; p++) {
    if (tensor.validMask[p]!.some(Boolean)) active.push(p);
  }
  return active;
}

export function facPlaneToStratifiedTensor(tensor: FacPlaneTensor4x6, source = "fac_4x6"): StratifiedTensor {
  const cells: TensorCell[] = [];
  const scales = Array.from({ length: FAC_FEATURES_PER_PLANE }, (_, d) => `f${d}`);
  for (let p = 0; p < tensor.planes.length; p++) {
    const planeName = tensor.planes[p]!;
    for (let d = 0; d < FAC_FEATURES_PER_PLANE; d++) {
      const ok = tensor.validMask[p]![d]!;
      const val = ok ? tensor.values[p]![d]! : 0.0;
      cells.push({ axis: planeName, scale: `f${d}`, value: val, valid: ok, source });
    }
  }
  return makeStratifiedTensor(tensor.planes, scales, cells);
}
