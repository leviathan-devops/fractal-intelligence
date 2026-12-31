/**
 * plutus.ts — Strictly READ-ONLY PlutusFiaConnector over real plutus-vision-evolved
 * multi-timeframe OHLCV bars ([D, 240, 60, 30] -> [1D, 4H, 1H, 30m]) and optional
 * p3_p4_live catalyst status JSON.
 *
 * Guarantees:
 * - Read-only access (Fs.readFileSync only; zero writes into repos/plutus-vision-evolved/).
 * - Missing/unavailable feeds stay masked valid=false (zero fabricated prices).
 * - Uses the exact same FiaSessionPlanner + @fac/core StratifiedTensor / CauchyFactorGraph /
 *   solveViterbi2Best primitives as SweFiaConnector, proving domain-agnostic isomorphism.
 */

import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  FiaPlannerService,
  FiaSchemaError,
  type FiaEngineError,
  type FiaPlanStep,
  type FiaSessionState,
  type HardVetoCode,
  type ParentAnchor,
  type RawTensorCell,
} from "../types";

export const DEFAULT_PLUTUS_DATA_ROOT =
  (process.env.PLUTUS_DATA_DIR || `${process.env.HOME || "."}/.fractal-intelligence/data/plutus`);

export const PLUTUS_TIMEFRAMES = [
  { label: "1D", dir: "D" },
  { label: "4H", dir: "240" },
  { label: "1H", dir: "60" },
  { label: "30m", dir: "30" },
] as const;

export type PlutusTfLabel = (typeof PLUTUS_TIMEFRAMES)[number]["label"];

export interface PlutusBar {
  readonly time: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly volume: number;
}

export interface PlutusMultiTfDataset {
  readonly pair: string;
  readonly month: string;
  readonly sourcePaths: Readonly<Record<PlutusTfLabel, string>>;
  readonly sourceSha256: string;
  readonly barsByTf: Readonly<Record<PlutusTfLabel, ReadonlyArray<PlutusBar>>>;
}

export interface PlutusP3P4Status {
  readonly pair: string;
  readonly monday: string;
  readonly p3Status: string;
  readonly p4Status: string;
  readonly p3LevelCount: number;
  readonly p4LevelCount: number;
  readonly sourceSha256: string;
}

export interface PlutusEvalRequest {
  readonly sessionId: string;
  readonly pair: string;
  readonly month: string;
  readonly dataRoot?: string;
  readonly p3P4Monday?: string;
  readonly p3P4PairPrefix?: string;
  readonly windowBars?: number;
  readonly hardVetoes?: ReadonlyArray<HardVetoCode>;
}

export interface PlutusEvalResult {
  readonly sessionId: string;
  readonly pair: string;
  readonly month: string;
  readonly sourceSha256: string;
  readonly catalystStatus: { readonly p3: string; readonly p4: string } | null;
  readonly barCounts: Readonly<Record<PlutusTfLabel, number>>;
  readonly meanCloses: Readonly<Record<PlutusTfLabel, number>>;
  readonly step: FiaPlanStep;
  readonly state: FiaSessionState;
}

function readJsonReadOnly(filePath: string): { raw: Buffer; parsed: unknown } {
  if (!Fs.existsSync(filePath)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus read-only input file not found: ${filePath}`,
    });
  }
  const fd = Fs.openSync(filePath, "r");
  try {
    const raw = Fs.readFileSync(fd);
    const parsed = JSON.parse(raw.toString("utf-8")) as unknown;
    return { raw, parsed };
  } finally {
    Fs.closeSync(fd);
  }
}

function parseBars(raw: unknown, filePath: string): PlutusBar[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus bar file must be a non-empty JSON array: ${filePath}`,
    });
  }
  return raw.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid bar at index ${idx} in ${filePath}`,
      });
    }
    const b = item as Record<string, unknown>;
    const reqFiniteNumber = (field: string): number => {
      const v = b[field];
      if (typeof v !== "number" || !Number.isFinite(v)) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Non-numeric or non-finite OHLCV field '${field}' at index ${idx} in ${filePath}`,
        });
      }
      return v;
    };
    const time = reqFiniteNumber("time");
    const open = reqFiniteNumber("open");
    const high = reqFiniteNumber("high");
    const low = reqFiniteNumber("low");
    const close = reqFiniteNumber("close");
    const volume = reqFiniteNumber("volume");
    return { time, open, high, low, close, volume };
  });
}

const PAIR_RE = /^[A-Z0-9_]{3,20}$/;
const PAIR_PREFIX_RE = /^[A-Z0-9]{3,12}$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const MONDAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function resolveConfinedPath(baseDir: string, ...segments: string[]): string {
  const resolvedBase = Path.resolve(baseDir);
  const resolvedTarget = Path.resolve(resolvedBase, ...segments);
  if (!resolvedTarget.startsWith(resolvedBase + Path.sep)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus path escapes confined base directory '${resolvedBase}': ${resolvedTarget}`,
    });
  }
  return resolvedTarget;
}

function resolveAllowedPlutusDataRoot(dataRoot: string): string {
  const envRaw = (process.env.FIA_PLUTUS_ALLOWED_ROOTS ?? "").trim();
  const allowedBases = [
    Path.resolve(DEFAULT_PLUTUS_DATA_ROOT),
    ...(envRaw
      ? envRaw
          .split(Path.delimiter)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => Path.resolve(s))
      : []),
  ];
  const resolvedRoot = Path.resolve(dataRoot);
  const isInside = (target: string, bases: ReadonlyArray<string>): boolean =>
    bases.some((base) => target === base || target.startsWith(base + Path.sep));
  if (!isInside(resolvedRoot, allowedBases)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus dataRoot '${resolvedRoot}' is outside allowed roots (${allowedBases.join(", ")})`,
    });
  }
  if (Fs.existsSync(resolvedRoot)) {
    const realRoot = Fs.realpathSync(resolvedRoot);
    const realBases = allowedBases.filter((b) => Fs.existsSync(b)).map((b) => Fs.realpathSync(b));
    if (realBases.length > 0 && !isInside(realRoot, realBases)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Plutus dataRoot realpath '${realRoot}' escapes allowed roots (${realBases.join(", ")})`,
      });
    }
  }
  return resolvedRoot;
}

export function loadPlutusMultiTfBars(
  pair: string,
  month: string,
  dataRoot = DEFAULT_PLUTUS_DATA_ROOT
): PlutusMultiTfDataset {
  if (!PAIR_RE.test(pair)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus pair token '${pair}' (expected ^[A-Z0-9_]{3,20}$)`,
    });
  }
  if (!MONTH_RE.test(month)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus month token '${month}' (expected YYYY-MM)`,
    });
  }
  const safeRoot = resolveAllowedPlutusDataRoot(dataRoot);
  const barsBaseDir = Path.join(safeRoot, "tv-bars-evolved");
  const hash = createHash("sha256");
  const sourcePaths = {} as Record<PlutusTfLabel, string>;
  const barsByTf = {} as Record<PlutusTfLabel, ReadonlyArray<PlutusBar>>;

  for (const tf of PLUTUS_TIMEFRAMES) {
    const filePath = resolveConfinedPath(barsBaseDir, pair, tf.dir, `${month}.json`);
    const { raw, parsed } = readJsonReadOnly(filePath);
    hash.update(tf.label, "utf-8");
    hash.update(raw);
    sourcePaths[tf.label] = filePath;
    barsByTf[tf.label] = parseBars(parsed, filePath);
  }

  return {
    pair,
    month,
    sourcePaths,
    sourceSha256: hash.digest("hex"),
    barsByTf,
  };
}

export function loadPlutusP3P4Status(
  pairPrefix: string,
  monday: string,
  dataRoot = DEFAULT_PLUTUS_DATA_ROOT
): PlutusP3P4Status {
  if (!PAIR_PREFIX_RE.test(pairPrefix)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus pairPrefix token '${pairPrefix}' (expected ^[A-Z0-9]{3,12}$)`,
    });
  }
  if (!MONDAY_RE.test(monday)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus monday token '${monday}' (expected YYYY-MM-DD)`,
    });
  }
  const safeRoot = resolveAllowedPlutusDataRoot(dataRoot);
  const statusBaseDir = Path.join(safeRoot, "p3_p4_live");
  const filePath = resolveConfinedPath(statusBaseDir, `${pairPrefix}_${monday}.json`);
  const { raw, parsed } = readJsonReadOnly(filePath);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid p3_p4_live JSON in ${filePath}`,
    });
  }
  const obj = parsed as Record<string, unknown>;
  const p3 = (obj["p3"] ?? {}) as Record<string, unknown>;
  const p4 = (obj["p4"] ?? {}) as Record<string, unknown>;
  const p3Levels = Array.isArray(p3["levels"]) ? p3["levels"] : [];
  const p4Levels = Array.isArray(p4["levels"]) ? p4["levels"] : [];
  return {
    pair: String(obj["pair"] ?? pairPrefix),
    monday: String(obj["monday"] ?? monday),
    p3Status: String(p3["status"] ?? "UNKNOWN"),
    p4Status: String(p4["status"] ?? "UNKNOWN"),
    p3LevelCount: p3Levels.length,
    p4LevelCount: p4Levels.length,
    sourceSha256: createHash("sha256").update(raw).digest("hex"),
  };
}

interface TfSummary {
  meanClose: number;
  meanBodyRatio: number;
  meanNormRange: number;
  meanClosePos: number | null;
  volActivity: number | null;
  signedDrift: number;
}

function summarizeWindow(bars: ReadonlyArray<PlutusBar>, windowBars: number): TfSummary {
  const slice = bars.slice(-Math.max(2, windowBars));
  const meanClose = slice.reduce((s, b) => s + b.close, 0) / slice.length;
  let bodySum = 0;
  let rangeSum = 0;
  let posSum = 0;
  let posCount = 0;
  let volSum = 0;
  let volCount = 0;
  let minLow = slice[0]!.low;
  let maxHigh = slice[0]!.high;

  for (const b of slice) {
    const span = b.high - b.low;
    if (b.low < minLow) minLow = b.low;
    if (b.high > maxHigh) maxHigh = b.high;
    if (span > 0) {
      bodySum += Math.abs(b.close - b.open) / span;
      posSum += (b.close - b.low) / span;
      posCount += 1;
    }
    rangeSum += span / Math.max(1e-9, b.open);
    if (b.volume > 0) {
      volSum += b.volume;
      volCount += 1;
    }
  }

  const maxVol = slice.reduce((m, b) => (b.volume > m ? b.volume : m), 0);
  const fullSpan = Math.max(1e-9, maxHigh - minLow);
  const signedDrift = (slice[slice.length - 1]!.close - slice[0]!.open) / fullSpan;

  return {
    meanClose,
    meanBodyRatio: Math.max(0.0, Math.min(1.0, bodySum / slice.length)),
    meanNormRange: Math.max(0.0, Math.min(1.0, (rangeSum / slice.length) * 100.0)),
    meanClosePos: posCount > 0 ? Math.max(0.0, Math.min(1.0, posSum / posCount)) : null,
    volActivity: volCount > 0 && maxVol > 0 ? Math.max(0.0, Math.min(1.0, (volSum / volCount) / maxVol)) : null,
    signedDrift,
  };
}

export const evaluatePlutusMultiTf = (
  req: PlutusEvalRequest
): Effect.Effect<PlutusEvalResult, FiaEngineError, FiaPlannerService> =>
  Effect.gen(function* () {
    const planner = yield* FiaPlannerService;
    const dataRoot = req.dataRoot ?? DEFAULT_PLUTUS_DATA_ROOT;
    const windowBars = req.windowBars ?? 16;

    const dataset = yield* Effect.try({
      try: () => loadPlutusMultiTfBars(req.pair, req.month, dataRoot),
      catch: (err) =>
        err instanceof FiaSchemaError
          ? err
          : new FiaSchemaError({
              code: "SCHEMA_MISMATCH",
              message: err instanceof Error ? err.message : String(err),
            }),
    });

    const p3P4 = req.p3P4Monday
      ? yield* Effect.try({
          try: () =>
            loadPlutusP3P4Status(
              req.p3P4PairPrefix ?? req.pair.replace(/^[A-Z]+_/, ""),
              req.p3P4Monday!,
              dataRoot
            ),
          catch: (err) =>
            err instanceof FiaSchemaError
              ? err
              : new FiaSchemaError({
                  code: "SCHEMA_MISMATCH",
                  message: err instanceof Error ? err.message : String(err),
                }),
        })
      : null;

    const barAnchor: ParentAnchor = {
      anchorId: `plutus:bars:${req.pair}:${req.month}`,
      kind: "baseline_sha",
      frozenAtTurn: 0,
      sha256: dataset.sourceSha256,
      immutable: true,
    };
    yield* planner.freezeAnchor(req.sessionId, barAnchor, "plutus");

    if (p3P4) {
      const catAnchor: ParentAnchor = {
        anchorId: `plutus:catalyst:${p3P4.pair}:${p3P4.monday}`,
        kind: "contract",
        frozenAtTurn: 0,
        sha256: p3P4.sourceSha256,
        immutable: true,
      };
      yield* planner.freezeAnchor(req.sessionId, catAnchor, "plutus");
    }

    const tfLabels: PlutusTfLabel[] = ["1D", "4H", "1H", "30m"];
    const scales = p3P4
      ? ["body_ratio", "norm_range", "close_pos", "vol_activity", "p3_live_catalyst", "p4_live_catalyst"]
      : ["body_ratio", "norm_range", "close_pos", "vol_activity"];

    const summaries = {} as Record<PlutusTfLabel, TfSummary>;
    const barCounts = {} as Record<PlutusTfLabel, number>;
    const meanCloses = {} as Record<PlutusTfLabel, number>;
    const cells: RawTensorCell[] = [];

    for (const label of tfLabels) {
      const bars = dataset.barsByTf[label];
      barCounts[label] = bars.length;
      const sum = summarizeWindow(bars, windowBars);
      summaries[label] = sum;
      meanCloses[label] = sum.meanClose;

      cells.push({ axis: label, scale: "body_ratio", value: sum.meanBodyRatio, valid: true, source: dataset.sourcePaths[label] });
      cells.push({ axis: label, scale: "norm_range", value: sum.meanNormRange, valid: true, source: dataset.sourcePaths[label] });
      cells.push({
        axis: label,
        scale: "close_pos",
        value: sum.meanClosePos,
        valid: sum.meanClosePos !== null,
        source: dataset.sourcePaths[label],
      });
      cells.push({
        axis: label,
        scale: "vol_activity",
        value: sum.volActivity,
        valid: sum.volActivity !== null,
        source: dataset.sourcePaths[label],
      });
      if (p3P4) {
        const p3Ok = p3P4.p3LevelCount > 0 && !p3P4.p3Status.includes("UNAVAILABLE");
        const p4Ok = p3P4.p4LevelCount > 0 && !p3P4.p4Status.includes("UNAVAILABLE");
        cells.push({
          axis: label,
          scale: "p3_live_catalyst",
          value: p3Ok ? Math.min(1.0, p3P4.p3LevelCount / 10.0) : null,
          valid: p3Ok,
          source: "p3_p4_live",
        });
        cells.push({
          axis: label,
          scale: "p4_live_catalyst",
          value: p4Ok ? Math.min(1.0, p3P4.p4LevelCount / 10.0) : null,
          valid: p4Ok,
          source: "p3_p4_live",
        });
      }
    }

    // Cauchy IRLS coupling across [1D, 4H, 1H, 30m] anchored at 1D mean close
    const anchorConstraints = [{ node: 0, target: meanCloses["1D"], weight: 10.0 }];
    const pairwiseEdges = [
      { i: 0, j: 1, delta: meanCloses["4H"] - meanCloses["1D"], weight: 6.0 },
      { i: 1, j: 2, delta: meanCloses["1H"] - meanCloses["4H"], weight: 5.0 },
      { i: 2, j: 3, delta: meanCloses["30m"] - meanCloses["1H"], weight: 4.0 },
      { i: 0, j: 2, delta: meanCloses["1H"] - meanCloses["1D"], weight: 2.0 },
    ];

    const candidateActions = tfLabels.map((label) => {
      const drift = summaries[label].signedDrift;
      const bullScore = Math.max(-2.0, Math.min(2.0, drift * 2.0));
      const bearScore = Math.max(-2.0, Math.min(2.0, -drift * 2.0));
      const rangeScore = Math.max(0.0, 1.0 - Math.abs(drift));
      return {
        stepId: label,
        states: ["BULL", "RANGE", "BEAR"],
        emission: {
          BULL: bullScore,
          RANGE: rangeScore,
          BEAR: bearScore,
        },
      };
    });

    const transitions: Record<string, number> = {
      "BULL->BULL": 0.45,
      "BEAR->BEAR": 0.45,
      "RANGE->RANGE": 0.3,
      "BULL->RANGE": 0.15,
      "BEAR->RANGE": 0.15,
      "RANGE->BULL": 0.1,
      "RANGE->BEAR": 0.1,
      "BULL->BEAR": -0.4,
      "BEAR->BULL": -0.4,
    };

    const step = yield* planner.step({
      sessionId: req.sessionId,
      evidenceTensor: { axes: tfLabels, scales, cells },
      proofClass: "RUNTIME_PROVEN",
      hardVetoes: req.hardVetoes ?? [],
      requiredSpreadAxes: tfLabels,
      semanticFloor: 0.45,
      denyCeiling: 0.10,
      candidateActions,
      transitions,
      nodeCount: 4,
      anchorConstraints,
      pairwiseEdges,
    });

    const state = yield* planner.loadState(req.sessionId);

    return {
      sessionId: req.sessionId,
      pair: req.pair,
      month: req.month,
      sourceSha256: dataset.sourceSha256,
      catalystStatus: p3P4 ? { p3: p3P4.p3Status, p4: p3P4.p4Status } : null,
      barCounts,
      meanCloses,
      step,
      state,
    };
  });
