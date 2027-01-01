/**
 * decision_matrix.ts — Exhaustive discrete DecisionMatrix with unforgeable -Infinity hard vetoes.
 */

import { FtaKernelError, isCellValid, type StratifiedTensor } from "./tensor";
export {
  DualPolarityField,
  evaluateDualPolarityField,
  type DualPolarityResult,
  type PolarityForce,
} from "./cauchy";

export const PROOF_CLASSES = [
  "RUNTIME_PROVEN",
  "EXERCISED_EMPTY",
  "TEST_PROVEN_ONLY",
  "BROKEN",
] as const;

export type ProofClass = (typeof PROOF_CLASSES)[number];

export const HARD_VETO_CODES = [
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
  "UNANCHORED_FACTOR_GRAPH",
] as const;

export type HardVetoCode = (typeof HARD_VETO_CODES)[number];
export type DecisionAction = "ALLOW" | "HARD_DENY" | "RETRY" | "ESCALATE";

const PROOF_CLASS_SET = new Set<string>(PROOF_CLASSES);
const HARD_VETO_SET = new Set<string>(HARD_VETO_CODES);

export function encodeWireScore(score: number): number | "-Infinity" | "Infinity" {
  if (score === Number.NEGATIVE_INFINITY) return "-Infinity";
  if (score === Number.POSITIVE_INFINITY) return "Infinity";
  if (!Number.isFinite(score)) {
    throw new FtaKernelError("SCHEMA_MISMATCH", "NaN score is forbidden on the FAC wire");
  }
  return score;
}

export function decodeWireScore(raw: number | string): number {
  if (raw === "-Infinity") return Number.NEGATIVE_INFINITY;
  if (raw === "Infinity") return Number.POSITIVE_INFINITY;
  if (typeof raw === "number") {
    if (Number.isNaN(raw)) {
      throw new FtaKernelError("SCHEMA_MISMATCH", "NaN score is forbidden on the FAC wire");
    }
    return raw;
  }
  throw new FtaKernelError("SCHEMA_MISMATCH", `Invalid wire score: ${String(raw)}`);
}

export interface DecisionCell {
  readonly action: DecisionAction;
  readonly score: number;
  readonly codes: ReadonlyArray<HardVetoCode>;
  readonly reason: string;
}

export interface WireDecisionCell {
  readonly action: DecisionAction;
  readonly score: number | "-Infinity" | "Infinity";
  readonly codes: ReadonlyArray<HardVetoCode>;
  readonly reason: string;
}

export function toWireDecisionCell(cell: DecisionCell): WireDecisionCell {
  return {
    action: cell.action,
    score: encodeWireScore(cell.score),
    codes: cell.codes,
    reason: cell.reason,
  };
}

export interface DecisionMatrixInput {
  readonly proofClass: ProofClass;
  readonly hardVetoes: ReadonlyArray<HardVetoCode>;
  readonly tensor: StratifiedTensor;
  readonly semanticScore?: number;
  readonly semanticFloor?: number;
  readonly denyCeiling?: number;
}

export function evaluateDecisionMatrix(inp: DecisionMatrixInput): DecisionCell {
  if (!PROOF_CLASS_SET.has(inp.proofClass)) {
    throw new FtaKernelError("SCHEMA_MISMATCH", `Unknown proofClass: ${String(inp.proofClass)}`);
  }
  for (const code of inp.hardVetoes) {
    if (!HARD_VETO_SET.has(code)) {
      throw new FtaKernelError("SCHEMA_MISMATCH", `Unknown hard veto code: ${String(code)}`);
    }
  }

  const vetoes = new Set<HardVetoCode>(inp.hardVetoes);
  if (inp.proofClass === "EXERCISED_EMPTY") vetoes.add("EXERCISED_EMPTY");
  if (inp.proofClass === "TEST_PROVEN_ONLY") vetoes.add("TEST_PROVEN_ONLY");
  if (inp.proofClass === "BROKEN" && vetoes.size === 0) vetoes.add("SCHEMA_MISMATCH");

  if (vetoes.size > 0) {
    const codes = [...vetoes];
    return {
      action: "HARD_DENY",
      score: Number.NEGATIVE_INFINITY,
      codes,
      reason: `FTA_DECISION_MATRIX_HARD_VETO (-Infinity): [${codes.join(", ")}] under proofClass=${inp.proofClass}`,
    };
  }

  const validCells = inp.tensor.cells.filter(isCellValid);
  if (validCells.length === 0) {
    return {
      action: "HARD_DENY",
      score: Number.NEGATIVE_INFINITY,
      codes: ["POSITIVE_CONTROL_ZERO"],
      reason: "FTA_DECISION_MATRIX_HARD_VETO (-Infinity): tensor contains 0 valid finite evidence cells",
    };
  }

  const floor = inp.semanticFloor ?? 0.75;
  const ceiling = inp.denyCeiling ?? 0.35;
  if (!Number.isFinite(floor) || !Number.isFinite(ceiling) || !(ceiling < floor)) {
    return {
      action: "HARD_DENY",
      score: Number.NEGATIVE_INFINITY,
      codes: ["SCHEMA_MISMATCH"],
      reason: `INVALID_DECISION_BOUNDS: ceiling=${ceiling}, floor=${floor} must be finite with ceiling < floor`,
    };
  }
  const tensorMean = validCells.reduce((s, c) => s + c.value, 0) / validCells.length;

  if (inp.semanticScore !== undefined) {
    const sem = inp.semanticScore;
    if (!Number.isFinite(sem) || sem <= ceiling) {
      return {
        action: "HARD_DENY",
        score: Number.NEGATIVE_INFINITY,
        codes: [],
        reason: `SEMANTIC_8090_DENY: score=${sem} <= ceiling=${ceiling}`,
      };
    }
    if (sem < floor) {
      return {
        action: "ESCALATE",
        score: 0.5 * (tensorMean + sem),
        codes: [],
        reason: `SEMANTIC_8090_UNCERTAIN: score=${sem} in (${ceiling}, ${floor})`,
      };
    }
    return {
      action: "ALLOW",
      score: 0.5 * (tensorMean + sem),
      codes: [],
      reason: `RUNTIME_PROVEN_ALLOW: tensorMean=${tensorMean.toFixed(4)}, semantic8090=${sem.toFixed(4)}`,
    };
  }

  if (tensorMean <= ceiling) {
    return {
      action: "HARD_DENY",
      score: Number.NEGATIVE_INFINITY,
      codes: [],
      reason: `TENSOR_ENERGY_DENY: tensorMean=${tensorMean.toFixed(4)} <= ceiling=${ceiling}`,
    };
  }
  if (tensorMean < floor) {
    return {
      action: "ESCALATE",
      score: tensorMean,
      codes: [],
      reason: `TENSOR_ENERGY_ESCALATE: tensorMean=${tensorMean.toFixed(4)} < floor=${floor}`,
    };
  }
  return {
    action: "ALLOW",
    score: tensorMean,
    codes: [],
    reason: `RUNTIME_PROVEN_ALLOW: deterministic tensorMean=${tensorMean.toFixed(4)}`,
  };
}

export class DecisionMatrix {
  readonly semanticFloor: number;
  readonly denyCeiling: number;

  constructor(semanticFloor = 0.75, denyCeiling = 0.35) {
    this.semanticFloor = semanticFloor;
    this.denyCeiling = denyCeiling;
  }

  evaluate(
    proofClass: ProofClass,
    hardVetoes: ReadonlyArray<HardVetoCode>,
    tensor: StratifiedTensor,
    semanticScore?: number
  ): DecisionCell {
    return evaluateDecisionMatrix({
      proofClass,
      hardVetoes,
      tensor,
      semanticScore,
      semanticFloor: this.semanticFloor,
      denyCeiling: this.denyCeiling,
    });
  }
}
