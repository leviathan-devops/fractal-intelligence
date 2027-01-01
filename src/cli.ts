/**
 * cli.ts — Fail-closed pure RFC 8259 JSON CLI for @fia/engine (`bin/fia-engine`).
 *
 * Subcommands:
 *   freeze-anchor <json-or--> [--db <sqlite>]
 *   add-wall      <json-or--> [--db <sqlite>]
 *   step          <json-or--> [--db <sqlite>]
 *   inspect       <sessionId> [--db <sqlite>]
 *   swe-plan      <json-or--> [--db <sqlite>]
 *   plutus-eval   <json-or--> [--db <sqlite>]
 *   parity-check  [<json-or-->] [--db <sqlite>]
 *
 * Exit codes: 0 = ok, 2 = fail-closed error / HARD_VETO / parity violation.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Cause, Effect, Exit, Option } from "effect";
import {
  CauchyFactorGraph,
  DEFAULT_CAUCHY_MAX_ITER,
  DEFAULT_CAUCHY_SCALE_C,
  DEFAULT_CAUCHY_TOL,
  DecisionMatrix,
  FiaParityError,
  FiaPlannerService,
  FiaSchemaError,
  MAX_PARITY_ABS_DIFF,
  decodeWireScore,
  encodeWireScore,
  evaluatePlutusMultiTf,
  makeFiaPlannerLayer,
  makeStratifiedTensor,
  planSweRemediation,
  solveViterbi2Best,
  toWirePlanStep,
  toWireSessionState,
  type AnchorFactor,
  type FiaSessionDomain,
  type FiaStepInput,
  type HardVetoCode,
  type PairwiseFactor,
  type ParentAnchor,
  type PlutusEvalRequest,
  type ProofClass,
  type RawTensorCell,
  type SwePlanRequest,
} from "./index";

const USAGE = `fia-engine — Stateful Bun + Effect-TS FIA/FTA Planner CLI

USAGE:
  fia-engine freeze-anchor <json-or--> [--db <sqlite>]
  fia-engine add-wall      <json-or--> [--db <sqlite>]
  fia-engine step          <json-or--> [--db <sqlite>]
  fia-engine inspect       <sessionId> [--db <sqlite>]
  fia-engine swe-plan      <json-or--> [--db <sqlite>]
  fia-engine plutus-eval   <json-or--> [--db <sqlite>]
  fia-engine parity-check  [<json-or-->] [--db <sqlite>]

EXIT CODES:
  0  OK (valid execution / parity verified)
  2  HARD_VETO / Fail-closed error`;

function defaultDbPath(): string {
  const dir =
    process.env.FIA_ENGINE_STATE_DIR ??
    Path.join(Os.homedir(), ".local", "share", "fia-engine");
  return Path.join(dir, "fia_state.sqlite");
}

function parseFlags(rawArgs: ReadonlyArray<string>): {
  positionals: string[];
  dbPath: string;
  help: boolean;
} {
  const positionals: string[] = [];
  let dbPath = defaultDbPath();
  let help = false;
  for (let i = 0; i < rawArgs.length; i++) {
    const arg = rawArgs[i]!;
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--db") {
      const next = rawArgs[i + 1];
      if (!next) {
        throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "--db requires a path argument" });
      }
      dbPath = next;
      i += 1;
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, dbPath, help };
}

function readJsonInput(source: string): Record<string, unknown> {
  let text: string;
  try {
    text = source === "-" ? Fs.readFileSync(0, "utf-8") : Fs.readFileSync(source, "utf-8");
  } catch (err) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Failed reading JSON input '${source}': ${err instanceof Error ? err.message : String(err)}`,
    });
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (err) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Malformed JSON input '${source}': ${err instanceof Error ? err.message : String(err)}`,
    });
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "JSON input payload must be an object",
    });
  }
  return parsed as Record<string, unknown>;
}

function decodeWireNumbers(raw: Record<string, number | string>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    out[k] = decodeWireScore(v);
  }
  return out;
}

function callPythonFia(
  subcommand: string,
  payload: Record<string, unknown>,
  allowedExitCodes: ReadonlyArray<number> = [0]
): Record<string, unknown> {
  const derivedHome = Path.dirname(Path.resolve(import.meta.dir, "../../../.."));
  const candidateBins = [
    process.env.FIA_FTA_CORE_BIN?.trim() || "",
    Path.join(Os.homedir(), ".local", "bin", "fia-fta-core"),
    Path.join(derivedHome, ".local", "bin", "fia-fta-core"),
  ].filter(Boolean);
  const binPath = candidateBins.find((p) => Fs.existsSync(p)) ?? candidateBins[0]!;
  if (!Fs.existsSync(binPath)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Missing fia-fta-core wrapper at ${binPath}`,
    });
  }
  const proc = Bun.spawnSync([binPath, subcommand, "-"], {
    stdin: new TextEncoder().encode(JSON.stringify(payload)),
    stdout: "pipe",
    stderr: "pipe",
  });
  const stdout = Buffer.from(proc.stdout).toString("utf-8").trim();
  const stderr = Buffer.from(proc.stderr).toString("utf-8").trim();
  if (!allowedExitCodes.includes(proc.exitCode)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `fia-fta-core ${subcommand} failed closed with exit=${proc.exitCode}: ${stderr || stdout}`,
    });
  }
  if (!stdout) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `fia-fta-core ${subcommand} produced empty stdout (exit=${proc.exitCode}): ${stderr}`,
    });
  }
  try {
    return JSON.parse(stdout) as Record<string, unknown>;
  } catch (err) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `fia-fta-core ${subcommand} emitted malformed JSON: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
}

export function runLiveParityCheck(
  custom?: Record<string, unknown>
): { ok: boolean; maxAbsDiff: number; cauchyMaxDiff: number; viterbiMaxDiff: number; matrixMatched: boolean } {
  const anchors: AnchorFactor[] = (custom?.["anchors"] as AnchorFactor[] | undefined) ?? [
    { node: 0, target: 10.0, weight: 10.0 },
    { node: 3, target: 19.5, weight: 6.0 },
  ];
  const edges: PairwiseFactor[] = (custom?.["edges"] as PairwiseFactor[] | undefined) ?? [
    { i: 0, j: 1, delta: 5.0, weight: 5.0 },
    { i: 1, j: 2, delta: -2.0, weight: 5.0 },
    { i: 2, j: 3, delta: 6.5, weight: 4.0 },
    { i: 0, j: 2, delta: 3.0, weight: 2.0 },
  ];
  const nodeCount = Number(custom?.["nodeCount"] ?? 4);
  const scaleC = Number(custom?.["scaleC"] ?? DEFAULT_CAUCHY_SCALE_C);
  const maxIter = Number(custom?.["maxIter"] ?? DEFAULT_CAUCHY_MAX_ITER);
  const tol = Number(custom?.["tol"] ?? DEFAULT_CAUCHY_TOL);

  const tsCauchy = CauchyFactorGraph.solve(nodeCount, anchors, edges, scaleC, maxIter, tol);
  const pyCauchyResp = callPythonFia("cauchy-solve", {
    node_count: nodeCount,
    anchors,
    edges,
    scale_c: scaleC,
    max_iter: maxIter,
    tol,
  });
  const pyCauchy = pyCauchyResp["solution"] as number[];
  if (!Array.isArray(pyCauchy) || pyCauchy.length !== tsCauchy.length) {
    throw new FiaParityError({
      code: "SCHEMA_MISMATCH",
      metric: "cauchy_length",
      delta: Number.POSITIVE_INFINITY,
      message: "Python vs TS Cauchy solution length mismatch",
    });
  }
  let cauchyMaxDiff = 0;
  for (let i = 0; i < tsCauchy.length; i++) {
    const d = Math.abs(tsCauchy[i]! - pyCauchy[i]!);
    if (d > cauchyMaxDiff) cauchyMaxDiff = d;
  }

  const vSteps = [
    { stepId: "s0", states: ["A", "B", "C"], emission: { A: 2.0, B: 1.5, C: Number.NEGATIVE_INFINITY } },
    { stepId: "s1", states: ["A", "B", "C"], emission: { A: Number.NEGATIVE_INFINITY, B: 3.0, C: 2.4 } },
    { stepId: "s2", states: ["A", "B", "C"], emission: { A: 1.2, B: 0.9, C: 1.8 } },
  ];
  const trans: Record<string, number> = {
    "A->A": 0.5,
    "B->B": 0.5,
    "C->C": 0.5,
    "B->C": Number.NEGATIVE_INFINITY,
  };
  const tsVit = solveViterbi2Best(vSteps, (u, v) => trans[`${u}->${v}`] ?? 0.0);
  const pyVitResp = callPythonFia("viterbi-solve", {
    steps: vSteps.map((s) => ({
      step_id: s.stepId,
      states: s.states,
      emission: Object.fromEntries(
        Object.entries(s.emission).map(([k, v]) => [k, encodeWireScore(v)])
      ),
    })),
    transitions: Object.fromEntries(
      Object.entries(trans).map(([k, v]) => [k, encodeWireScore(v)])
    ),
  });
  const pyPrimary = pyVitResp["primary"] as { path: string[]; score: number | string };
  const pyRunner = pyVitResp["runner_up"] as { path: string[]; score: number | string } | null;
  const viterbiPrimaryDiff = Math.abs(tsVit.primary.score - decodeWireScore(pyPrimary.score));
  const viterbiRunnerDiff =
    tsVit.runnerUp && pyRunner
      ? Math.abs(tsVit.runnerUp.score - decodeWireScore(pyRunner.score))
      : tsVit.runnerUp === null && pyRunner === null
        ? 0
        : Number.POSITIVE_INFINITY;
  const viterbiMaxDiff = Math.max(viterbiPrimaryDiff, viterbiRunnerDiff);

  const cells: RawTensorCell[] = [
    { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "parity" },
    { axis: "SIG", scale: "s2", value: 0.95, valid: true, source: "parity" },
  ];
  const tensor = makeStratifiedTensor(["SIG"], ["s1", "s2"], cells);
  const tsDm = new DecisionMatrix().evaluate("RUNTIME_PROVEN", ["SELF_MIRROR_THEATER"], tensor, 0.95);
  const pyDmResp = callPythonFia(
    "matrix-eval",
    {
      proof_class: "RUNTIME_PROVEN",
      hard_vetoes: ["SELF_MIRROR_THEATER"],
      semantic_score: 0.95,
      tensor: {
        axes: tensor.axes,
        scales: tensor.scales,
        cells: tensor.cells,
        valid_mask: tensor.validMask,
      },
    },
    [0, 2]
  );
  const matrixMatched =
    tsDm.action === pyDmResp["action"] &&
    encodeWireScore(tsDm.score) === pyDmResp["score"];

  const maxAbsDiff = Math.max(cauchyMaxDiff, viterbiMaxDiff);
  const ok = maxAbsDiff < MAX_PARITY_ABS_DIFF && matrixMatched;
  if (!ok) {
    const metric = !matrixMatched
      ? "decision_matrix"
      : cauchyMaxDiff >= viterbiMaxDiff
        ? "cauchy"
        : "viterbi";
    throw new FiaParityError({
      code: "SCHEMA_MISMATCH",
      metric,
      delta: maxAbsDiff,
      message: `Cross-language parity drift exceeded ${MAX_PARITY_ABS_DIFF}: metric=${metric}, maxAbsDiff=${maxAbsDiff}, matrixMatched=${String(matrixMatched)}`,
    });
  }
  return { ok, maxAbsDiff, cauchyMaxDiff, viterbiMaxDiff, matrixMatched };
}

async function runCliEffect<A, E>(eff: Effect.Effect<A, E>): Promise<A> {
  const exit = await Effect.runPromiseExit(eff);
  if (Exit.isSuccess(exit)) {
    return exit.value;
  }
  const failure = Cause.failureOption(exit.cause);
  if (Option.isSome(failure)) {
    throw failure.value;
  }
  throw new FiaSchemaError({
    code: "SCHEMA_MISMATCH",
    message: Cause.pretty(exit.cause),
  });
}

function formatError(err: unknown): { code: string; message: string } {
  if (err && typeof err === "object") {
    const rec = err as Record<string, unknown>;
    const code = typeof rec["code"] === "string" ? rec["code"] : typeof rec["_tag"] === "string" ? rec["_tag"] : "FIA_CLI_ERROR";
    const msg = typeof rec["message"] === "string" ? rec["message"] : String(err);
    return { code, message: msg };
  }
  return { code: "FIA_CLI_ERROR", message: String(err) };
}

async function main(rawArgs: ReadonlyArray<string>): Promise<number> {
  let flags: ReturnType<typeof parseFlags>;
  try {
    flags = parseFlags(rawArgs);
  } catch (err) {
    const formatted = formatError(err);
    process.stdout.write(`${JSON.stringify({ ok: false, error: formatted.code, message: formatted.message })}\n`);
    return 2;
  }

  if (flags.help || flags.positionals.length === 0) {
    process.stdout.write(
      `${JSON.stringify({
        ok: flags.help,
        cli: "fia-engine",
        commands: [
          "freeze-anchor",
          "add-wall",
          "step",
          "inspect",
          "swe-plan",
          "plutus-eval",
          "parity-check",
        ],
        error: flags.help ? null : "SCHEMA_MISMATCH",
        usage: USAGE,
      })}\n`
    );
    return flags.help ? 0 : 2;
  }

  const command = flags.positionals[0]!;
  const arg1 = flags.positionals[1];

  try {
    if (command === "parity-check") {
      const custom = arg1 ? readJsonInput(arg1) : undefined;
      const result = runLiveParityCheck(custom);
      process.stdout.write(`${JSON.stringify({ command, ...result })}\n`);
      return result.ok ? 0 : 2;
    }

    if (!arg1) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Command '${command}' requires an argument`,
      });
    }

    const layer = makeFiaPlannerLayer(flags.dbPath);

    if (command === "inspect") {
      const state = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.loadState(arg1);
        }).pipe(Effect.provide(layer))
      );
      process.stdout.write(`${JSON.stringify({ ok: true, state: toWireSessionState(state) })}\n`);
      return 0;
    }

    const payload = readJsonInput(arg1);

    if (command === "freeze-anchor") {
      const sessionId = String(payload["sessionId"] ?? "");
      const domain = (payload["domain"] ?? "generic") as FiaSessionDomain;
      const anchor = payload["anchor"] as ParentAnchor;
      const state = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.freezeAnchor(sessionId, anchor, domain);
        }).pipe(Effect.provide(layer))
      );
      process.stdout.write(`${JSON.stringify({ ok: true, state: toWireSessionState(state) })}\n`);
      return 0;
    }

    if (command === "add-wall") {
      const sessionId = String(payload["sessionId"] ?? "");
      const id = String(payload["id"] ?? "");
      const weight = Number(payload["weight"]);
      const reason = String(payload["reason"] ?? "");
      const activation = payload["activation"] !== undefined ? Number(payload["activation"]) : 1.0;
      const state = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.addRepulsionWall(sessionId, id, weight, reason, activation);
        }).pipe(Effect.provide(layer))
      );
      process.stdout.write(`${JSON.stringify({ ok: true, state: toWireSessionState(state) })}\n`);
      return 0;
    }

    if (command === "step") {
      const rawTensor = payload["evidenceTensor"] as Record<string, unknown> | undefined;
      if (
        !rawTensor ||
        typeof rawTensor !== "object" ||
        Array.isArray(rawTensor) ||
        !Array.isArray(rawTensor["axes"]) ||
        !Array.isArray(rawTensor["scales"]) ||
        !Array.isArray(rawTensor["cells"])
      ) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "step payload requires evidenceTensor object with axes, scales, and cells arrays",
        });
      }
      const rawActions = (payload["candidateActions"] ?? []) as Array<{
        stepId: string;
        states: string[];
        emission: Record<string, number | string>;
      }>;
      const rawTransitions = (payload["transitions"] ?? {}) as Record<string, number | string>;

      const stepInput: FiaStepInput = {
        sessionId: String(payload["sessionId"] ?? ""),
        evidenceTensor: rawTensor as {
          axes: string[];
          scales: string[];
          cells: RawTensorCell[];
          validMask?: boolean[];
        },
        proofClass: (typeof payload["proofClass"] === "string" ? payload["proofClass"] : "") as ProofClass,
        hardVetoes: (payload["hardVetoes"] ?? []) as HardVetoCode[],
        semanticScore: payload["semanticScore"] !== undefined ? Number(payload["semanticScore"]) : undefined,
        semanticFloor: payload["semanticFloor"] !== undefined ? Number(payload["semanticFloor"]) : undefined,
        denyCeiling: payload["denyCeiling"] !== undefined ? Number(payload["denyCeiling"]) : undefined,
        requiredSpreadAxes: payload["requiredSpreadAxes"] as string[] | undefined,
        varianceEps: payload["varianceEps"] !== undefined ? Number(payload["varianceEps"]) : undefined,
        candidateActions: rawActions.map((a) => ({
          stepId: a.stepId,
          states: a.states,
          emission: decodeWireNumbers(a.emission),
        })),
        transitions: decodeWireNumbers(rawTransitions),
        nodeCount: payload["nodeCount"] !== undefined ? Number(payload["nodeCount"]) : undefined,
        anchorConstraints: (payload["anchorConstraints"] ?? []) as AnchorFactor[],
        pairwiseEdges: (payload["pairwiseEdges"] ?? []) as PairwiseFactor[],
        scaleC: payload["scaleC"] !== undefined ? Number(payload["scaleC"]) : undefined,
        maxIter: payload["maxIter"] !== undefined ? Number(payload["maxIter"]) : undefined,
        tol: payload["tol"] !== undefined ? Number(payload["tol"]) : undefined,
      };

      const step = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.step(stepInput);
        }).pipe(Effect.provide(layer))
      );
      const ok = step.action !== "HARD_VETO";
      process.stdout.write(`${JSON.stringify({ ok, step: toWirePlanStep(step) })}\n`);
      return ok ? 0 : 2;
    }

    if (command === "swe-plan") {
      if (
        typeof payload["sessionId"] !== "string" ||
        !payload["sessionId"].trim() ||
        typeof payload["baselineSha256"] !== "string" ||
        !Array.isArray(payload["cards"])
      ) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "swe-plan payload requires sessionId, baselineSha256, and cards array",
        });
      }
      const res = await runCliEffect(
        planSweRemediation(payload as unknown as SwePlanRequest).pipe(
          Effect.provide(layer)
        )
      );
      const ok = res.step.action !== "HARD_VETO";
      process.stdout.write(
        `${JSON.stringify({
          ok,
          sessionId: res.sessionId,
          cardCount: res.cardCount,
          orderedBugIds: res.orderedBugIds,
          remediationPlan: res.remediationPlan,
          repulsionWallCount: res.repulsionWallCount,
          step: toWirePlanStep(res.step),
          state: toWireSessionState(res.state),
        })}\n`
      );
      return ok ? 0 : 2;
    }

    if (command === "plutus-eval") {
      if (
        typeof payload["sessionId"] !== "string" ||
        !payload["sessionId"].trim() ||
        typeof payload["pair"] !== "string" ||
        typeof payload["month"] !== "string"
      ) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "plutus-eval payload requires sessionId, pair, and month strings",
        });
      }
      const res = await runCliEffect(
        evaluatePlutusMultiTf(payload as unknown as PlutusEvalRequest).pipe(
          Effect.provide(layer)
        )
      );
      const ok = res.step.action !== "HARD_VETO";
      process.stdout.write(
        `${JSON.stringify({
          ok,
          sessionId: res.sessionId,
          pair: res.pair,
          month: res.month,
          sourceSha256: res.sourceSha256,
          catalystStatus: res.catalystStatus,
          barCounts: res.barCounts,
          meanCloses: res.meanCloses,
          step: toWirePlanStep(res.step),
          state: toWireSessionState(res.state),
        })}\n`
      );
      return ok ? 0 : 2;
    }

    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Unknown subcommand '${command}'`,
    });
  } catch (err) {
    const formatted = formatError(err);
    process.stdout.write(`${JSON.stringify({ ok: false, error: formatted.code, message: formatted.message })}\n`);
    return 2;
  }
}

if (import.meta.main) {
  const exitCode = await main(process.argv.slice(2));
  process.exit(exitCode);
}
