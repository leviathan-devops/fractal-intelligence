/**
 * bmtca_matcher.ts — Zero-dependency 272-param Bilinear Masked Tensor Cross-Attention (BM-TCA).
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { FtaKernelError } from "./tensor";

const THIS_DIR = Path.dirname(new URL(import.meta.url).pathname);
export const DEFAULT_DATASET_DIR = Path.resolve(THIS_DIR, "../../dataset");
export const DEFAULT_ARCHETYPES_PATH = Path.join(DEFAULT_DATASET_DIR, "fac_archetypes.json");
export const DEFAULT_WEIGHTS_PATH = Path.join(DEFAULT_DATASET_DIR, "fac_matcher_bmtca.json");

export class FacDatasetShaMismatchError extends FtaKernelError {
  constructor(message: string, detail: Record<string, unknown> = {}) {
    super("FAC_DATASET_SHA_MISMATCH", message, detail);
    this.name = "FacDatasetShaMismatchError";
  }
}

export class FacWeightsCorruptError extends FtaKernelError {
  constructor(message: string, detail: Record<string, unknown> = {}) {
    super("FAC_WEIGHTS_CORRUPT", message, detail);
    this.name = "FacWeightsCorruptError";
  }
}

function normalizeForCanonical(obj: unknown): unknown {
  if (typeof obj === "boolean" || typeof obj === "string" || obj === null) return obj;
  if (typeof obj === "number") {
    if (!Number.isFinite(obj)) {
      throw new FacDatasetShaMismatchError(`Non-finite float in dataset: ${String(obj)}`);
    }
    if (obj === 0) return 0;
    if (Number.isInteger(obj)) return Math.trunc(obj);
    return Math.round(obj * 1e12) / 1e12;
  }
  if (Array.isArray(obj)) {
    return obj.map(normalizeForCanonical);
  }
  if (typeof obj === "object") {
    const rec = obj as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(rec).sort()) {
      sorted[key] = normalizeForCanonical(rec[key]);
    }
    return sorted;
  }
  return obj;
}

export function canonicalJson(obj: unknown): string {
  return JSON.stringify(normalizeForCanonical(obj));
}

export function computeDatasetSha256(dataset: Record<string, unknown>): string {
  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(dataset)) {
    if (k !== "dataset_sha256") payload[k] = v;
  }
  return Crypto.createHash("sha256").update(canonicalJson(payload), "utf-8").digest("hex");
}

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1.0 / (1.0 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1.0 + ez);
}

function requireFinite(val: unknown, context: string): number {
  if (typeof val !== "number" || !Number.isFinite(val)) {
    throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: non-finite weight at ${context}: ${String(val)}`);
  }
  return val;
}

export interface ArchetypeMatch {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly hardVetoCode: string;
  readonly probability: number;
  readonly logit: number;
}

export interface BmtcaMatchResult {
  readonly datasetSha256: string;
  readonly totalParams: number;
  readonly activePlanes: ReadonlyArray<number>;
  readonly probabilities: Readonly<Record<string, number>>;
  readonly logits: Readonly<Record<string, number>>;
  readonly ranked: ReadonlyArray<ArchetypeMatch>;
  readonly topArchetype: ArchetypeMatch;
  readonly maxRisk: number;
}

interface ArchetypeMeta {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly hardVetoCode: string;
}

export class BmtcaMatcher {
  readonly P!: number;
  readonly D!: number;
  readonly R!: number;
  readonly A!: number;
  readonly totalParams!: number;
  readonly datasetSha256!: string;
  private readonly W_Q!: number[][][];
  private readonly W_K!: number[][][];
  private readonly planeGates!: number[][];
  private readonly bias!: number[];
  private readonly K!: number[][][];
  private readonly archetypeMeta!: ArchetypeMeta[];
  private readonly invSqrtR!: number;

  constructor(
    dataset: Record<string, unknown>,
    weights: Record<string, unknown>,
    rawDatasetBytes?: Buffer
  ) {
    if (!dataset || typeof dataset !== "object" || !weights || typeof weights !== "object") {
      throw new FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: dataset and weights must be JSON objects");
    }

    const computedSha = computeDatasetSha256(dataset);
    const declaredDsSha = String(dataset["dataset_sha256"] ?? "");
    const pinnedWtSha = String(weights["dataset_sha256"] ?? "");
    if (computedSha !== declaredDsSha || computedSha !== pinnedWtSha) {
      throw new FacDatasetShaMismatchError("FAC_DATASET_SHA_MISMATCH: canonical dataset SHA-256 mismatch", {
        computedSha,
        declaredDsSha,
        pinnedWtSha,
      });
    }
    if (rawDatasetBytes !== undefined) {
      const pinnedFileSha = String(weights["archetypes_file_sha256"] ?? "");
      const actualFileSha = Crypto.createHash("sha256").update(rawDatasetBytes).digest("hex");
      if (pinnedFileSha && actualFileSha !== pinnedFileSha) {
        throw new FacDatasetShaMismatchError("FAC_DATASET_SHA_MISMATCH: raw archetypes file bytes modified", {
          actualFileSha,
          pinnedFileSha,
        });
      }
    }

    const dims = weights["dims"] as Record<string, unknown> | undefined;
    if (!dims || typeof dims !== "object") {
      throw new FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: missing dims block");
    }
    const pDim = Number(dims["P"]);
    const dDim = Number(dims["D"]);
    const rDim = Number(dims["R"]);
    const aDim = Number(dims["A"]);
    const declaredTotal = Number(dims["total_params"]);
    if (![pDim, dDim, rDim, aDim, declaredTotal].every((n) => Number.isInteger(n) && n > 0)) {
      throw new FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: invalid dims");
    }
    const expectedTotal = 2 * pDim * dDim * rDim + pDim * aDim + aDim;
    if (declaredTotal !== expectedTotal) {
      throw new FacWeightsCorruptError(
        `FAC_WEIGHTS_CORRUPT: total_params=${declaredTotal} != dynamic formula ${expectedTotal}`
      );
    }

    const archetypes = dataset["archetypes"];
    if (!Array.isArray(archetypes) || archetypes.length !== aDim) {
      throw new FacDatasetShaMismatchError("FAC_DATASET_SHA_MISMATCH: archetypes count mismatch");
    }

    const rawWq = weights["W_Q"];
    const rawWk = weights["W_K"];
    const rawGates = weights["plane_gates"];
    const rawBias = weights["bias"];
    if (!Array.isArray(rawWq) || rawWq.length !== pDim) {
      throw new FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: W_Q plane count mismatch");
    }
    if (!Array.isArray(rawWk) || rawWk.length !== pDim) {
      throw new FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: W_K plane count mismatch");
    }
    if (!Array.isArray(rawGates) || rawGates.length !== pDim) {
      throw new FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: plane_gates plane count mismatch");
    }
    if (!Array.isArray(rawBias) || rawBias.length !== aDim) {
      throw new FacWeightsCorruptError("FAC_WEIGHTS_CORRUPT: bias length mismatch");
    }

    const wQ: number[][][] = [];
    const wK: number[][][] = [];
    for (let p = 0; p < pDim; p++) {
      const pq = rawWq[p];
      const pk = rawWk[p];
      if (!Array.isArray(pq) || pq.length !== dDim) {
        throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: W_Q[${p}] feature dim mismatch`);
      }
      if (!Array.isArray(pk) || pk.length !== dDim) {
        throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: W_K[${p}] feature dim mismatch`);
      }
      const qPlane: number[][] = [];
      const kPlane: number[][] = [];
      for (let d = 0; d < dDim; d++) {
        const qRow = pq[d];
        const kRow = pk[d];
        if (!Array.isArray(qRow) || qRow.length !== rDim) {
          throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: W_Q[${p}][${d}] rank mismatch`);
        }
        if (!Array.isArray(kRow) || kRow.length !== rDim) {
          throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: W_K[${p}][${d}] rank mismatch`);
        }
        qPlane.push(qRow.map((v, r) => requireFinite(v, `W_Q[${p}][${d}][${r}]`)));
        kPlane.push(kRow.map((v, r) => requireFinite(v, `W_K[${p}][${d}][${r}]`)));
      }
      wQ.push(qPlane);
      wK.push(kPlane);
    }

    const planeGates: number[][] = [];
    for (let p = 0; p < pDim; p++) {
      const gRow = rawGates[p];
      if (!Array.isArray(gRow) || gRow.length !== aDim) {
        throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: plane_gates[${p}] length mismatch`);
      }
      planeGates.push(gRow.map((v, a) => requireFinite(v, `plane_gates[${p}][${a}]`)));
    }
    const bias = rawBias.map((v, a) => requireFinite(v, `bias[${a}]`));

    const dFac: number[][][] = [];
    const meta: ArchetypeMeta[] = [];
    for (let idx = 0; idx < archetypes.length; idx++) {
      const arch = archetypes[idx] as Record<string, unknown>;
      const mat = arch["matrix"];
      if (!Array.isArray(mat) || mat.length !== pDim) {
        throw new FacDatasetShaMismatchError(`Archetype ${idx} matrix plane mismatch`);
      }
      const cleanMat: number[][] = [];
      for (let p = 0; p < pDim; p++) {
        const row = mat[p];
        if (!Array.isArray(row) || row.length !== dDim) {
          throw new FacDatasetShaMismatchError(`Archetype ${idx} matrix[${p}] feature mismatch`);
        }
        cleanMat.push(row.map((v, d) => requireFinite(v, `D_FAC[${idx}][${p}][${d}]`)));
      }
      dFac.push(cleanMat);
      meta.push({
        id: String(arch["id"]),
        name: String(arch["name"]),
        category: String(arch["category"]),
        hardVetoCode: String(arch["hard_veto_code"]),
      });
    }

    this.P = pDim;
    this.D = dDim;
    this.R = rDim;
    this.A = aDim;
    this.totalParams = expectedTotal;
    this.datasetSha256 = computedSha;
    this.W_Q = wQ;
    this.W_K = wK;
    this.planeGates = planeGates;
    this.bias = bias;
    this.archetypeMeta = meta;
    this.invSqrtR = 1.0 / Math.sqrt(rDim);

    const kTensor: number[][][] = [];
    for (let p = 0; p < pDim; p++) {
      const kPlane: number[][] = [];
      for (let a = 0; a < aDim; a++) {
        const kAr: number[] = [];
        for (let r = 0; r < rDim; r++) {
          let sum = 0;
          for (let d = 0; d < dDim; d++) {
            sum += dFac[a]![p]![d]! * wK[p]![d]![r]!;
          }
          kAr.push(sum);
        }
        kPlane.push(kAr);
      }
      kTensor.push(kPlane);
    }
    this.K = kTensor;
  }

  static fromFiles(
    archetypesPath = DEFAULT_ARCHETYPES_PATH,
    weightsPath = DEFAULT_WEIGHTS_PATH
  ): BmtcaMatcher {
    if (!Fs.existsSync(archetypesPath)) {
      throw new FacDatasetShaMismatchError(`FAC_DATASET_SHA_MISMATCH: missing dataset file ${archetypesPath}`);
    }
    if (!Fs.existsSync(weightsPath)) {
      throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: missing weights file ${weightsPath}`);
    }
    const rawBytes = Fs.readFileSync(archetypesPath);
    let dataset: Record<string, unknown>;
    try {
      dataset = JSON.parse(rawBytes.toString("utf-8")) as Record<string, unknown>;
    } catch (err) {
      throw new FacDatasetShaMismatchError(`FAC_DATASET_SHA_MISMATCH: invalid dataset JSON: ${String(err)}`);
    }
    let weights: Record<string, unknown>;
    try {
      weights = JSON.parse(Fs.readFileSync(weightsPath, "utf-8")) as Record<string, unknown>;
    } catch (err) {
      throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: invalid weights JSON: ${String(err)}`);
    }
    return new BmtcaMatcher(dataset, weights, rawBytes);
  }

  static fromDicts(dataset: Record<string, unknown>, weights: Record<string, unknown>): BmtcaMatcher {
    return new BmtcaMatcher(dataset, weights);
  }

  match(
    tAudit: ReadonlyArray<ReadonlyArray<number | null>>,
    mValid?: ReadonlyArray<ReadonlyArray<boolean>>
  ): BmtcaMatchResult {
    if (tAudit.length !== this.P) {
      throw new FtaKernelError("SCHEMA_MISMATCH", `Expected ${this.P} planes, got ${tAudit.length}`);
    }
    if (mValid !== undefined && mValid.length !== this.P) {
      throw new FtaKernelError("SCHEMA_MISMATCH", `Expected ${this.P} mask planes, got ${mValid.length}`);
    }

    const normX: number[][] = [];
    const normM: boolean[][] = [];
    for (let p = 0; p < this.P; p++) {
      const row = tAudit[p]!;
      if (row.length !== this.D) {
        throw new FtaKernelError("SCHEMA_MISMATCH", `Plane ${p} expected ${this.D} features, got ${row.length}`);
      }
      const mRow = mValid ? mValid[p]! : row.map((v) => v !== null);
      if (mRow.length !== this.D) {
        throw new FtaKernelError("SCHEMA_MISMATCH", `Mask plane ${p} expected ${this.D} flags, got ${mRow.length}`);
      }
      const xRow: number[] = [];
      const bRow: boolean[] = [];
      for (let d = 0; d < this.D; d++) {
        const rawV = row[d];
        if (rawV === null || rawV === undefined) {
          xRow.push(0);
          bRow.push(false);
        } else if (mRow[d]) {
          const fv = Number(rawV);
          if (!Number.isFinite(fv)) {
            throw new FtaKernelError("SCHEMA_MISMATCH", `Valid cell (${p},${d}) has non-finite value ${String(rawV)}`);
          }
          xRow.push(fv);
          bRow.push(true);
        } else {
          xRow.push(0);
          bRow.push(false);
        }
      }
      normX.push(xRow);
      normM.push(bRow);
    }

    const activePlanes: number[] = [];
    for (let p = 0; p < this.P; p++) {
      if (normM[p]!.some(Boolean)) activePlanes.push(p);
    }
    if (activePlanes.length === 0) {
      throw new FtaKernelError(
        "DEGENERATE_AXIS_VARIANCE",
        "Empty ValidMask: at least 1 plane must have valid features"
      );
    }

    const perPlaneLogits = new Map<number, number[]>();
    for (const p of activePlanes) {
      const qP = new Array<number>(this.R).fill(0);
      for (let d = 0; d < this.D; d++) {
        const val = normM[p]![d] ? normX[p]![d]! : 0;
        for (let r = 0; r < this.R; r++) {
          qP[r]! += val * this.W_Q[p]![d]![r]!;
        }
      }
      const logitsP: number[] = [];
      for (let a = 0; a < this.A; a++) {
        let dot = 0;
        for (let r = 0; r < this.R; r++) {
          dot += qP[r]! * this.K[p]![a]![r]!;
        }
        logitsP.push(dot * this.invSqrtR);
      }
      perPlaneLogits.set(p, logitsP);
    }

    const probabilities: Record<string, number> = {};
    const logits: Record<string, number> = {};
    const matches: ArchetypeMatch[] = [];

    for (let a = 0; a < this.A; a++) {
      const gatesActive = activePlanes.map((p) => sigmoid(this.planeGates[p]![a]!));
      const denom = gatesActive.reduce((s, g) => s + g, 0);
      let agg = 0;
      for (let idx = 0; idx < activePlanes.length; idx++) {
        const p = activePlanes[idx]!;
        agg += (gatesActive[idx]! / denom) * perPlaneLogits.get(p)![a]!;
      }
      agg += this.bias[a]!;
      const prob = sigmoid(agg);
      if (!Number.isFinite(agg) || !Number.isFinite(prob)) {
        throw new FacWeightsCorruptError(`FAC_WEIGHTS_CORRUPT: non-finite output at archetype ${a}`);
      }
      const meta = this.archetypeMeta[a]!;
      probabilities[meta.id] = prob;
      logits[meta.id] = agg;
      matches.push({
        id: meta.id,
        name: meta.name,
        category: meta.category,
        hardVetoCode: meta.hardVetoCode,
        probability: prob,
        logit: agg,
      });
    }

    const ranked = [...matches].sort((x, y) => (y.probability !== x.probability ? y.probability - x.probability : x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
    return {
      datasetSha256: this.datasetSha256,
      totalParams: this.totalParams,
      activePlanes,
      probabilities,
      logits,
      ranked,
      topArchetype: ranked[0]!,
      maxRisk: ranked[0]!.probability,
    };
  }
}

export function matchArchetypes(
  tAudit: ReadonlyArray<ReadonlyArray<number | null>>,
  mValid?: ReadonlyArray<ReadonlyArray<boolean>>,
  archetypesPath = DEFAULT_ARCHETYPES_PATH,
  weightsPath = DEFAULT_WEIGHTS_PATH
): BmtcaMatchResult {
  const matcher = BmtcaMatcher.fromFiles(archetypesPath, weightsPath);
  return matcher.match(tAudit, mValid);
}
