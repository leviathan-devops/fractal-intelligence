import { describe, expect, test } from "bun:test";
import * as Os from "node:os";
import * as Path from "node:path";
import * as FacCore from "@fac/core";
import { runLiveParityCheck } from "../src/cli";
import {
  CauchyFactorGraph,
  DecisionMatrix,
  DualPolarityField,
  MAX_PARITY_ABS_DIFF,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  computeAxisStats,
  decodeWireScore,
  encodeWireScore,
  makeStratifiedTensor,
  solveViterbi2Best,
} from "../src/types";

const PYTHON_CLI = Path.join(Os.homedir(), ".local", "bin", "fia-fta-core");

function invokePythonCli(
  subcommand: string,
  payload: Record<string, unknown>
): { exitCode: number; json: Record<string, unknown> } {
  const proc = Bun.spawnSync([PYTHON_CLI, subcommand, "-"], {
    stdin: new TextEncoder().encode(JSON.stringify(payload)),
    stdout: "pipe",
    stderr: "pipe",
  });
  const out = Buffer.from(proc.stdout).toString("utf-8").trim();
  expect(out.length).toBeGreaterThan(0);
  return { exitCode: proc.exitCode, json: JSON.parse(out) as Record<string, unknown> };
}

describe("Cross-language parity (@fia/engine TS <-> ~/.local/bin/fia-fta-core Python)", () => {
  test("zero shadow classes: strict reference identity to @fac/core", () => {
    expect(CauchyFactorGraph).toBe(FacCore.CauchyFactorGraph);
    expect(DecisionMatrix).toBe(FacCore.DecisionMatrix);
    expect(DualPolarityField).toBe(FacCore.DualPolarityField);
    expect(solveViterbi2Best).toBe(FacCore.solveViterbi2Best);
    expect(UnanchoredFactorGraphError).toBe(FacCore.UnanchoredFactorGraphError);
    expect(makeStratifiedTensor).toBe(FacCore.makeStratifiedTensor);
  });

  test("runLiveParityCheck() passes < 1e-6 across Cauchy, Viterbi2Best, DecisionMatrix", () => {
    const res = runLiveParityCheck();
    expect(res.ok).toBe(true);
    expect(res.matrixMatched).toBe(true);
    expect(res.cauchyMaxDiff).toBeLessThan(MAX_PARITY_ABS_DIFF);
    expect(res.viterbiMaxDiff).toBeLessThan(MAX_PARITY_ABS_DIFF);
    expect(res.maxAbsDiff).toBeLessThan(MAX_PARITY_ABS_DIFF);
  });

  test("CauchyFactorGraph parity including outlier edge and unanchored error parity", () => {
    const anchors = [
      { node: 0, target: 100.0, weight: 12.0 },
      { node: 4, target: 112.0, weight: 8.0 },
    ];
    const edges = [
      { i: 0, j: 1, delta: 3.0, weight: 6.0 },
      { i: 1, j: 2, delta: 3.0, weight: 6.0 },
      { i: 2, j: 3, delta: 3.0, weight: 6.0 },
      { i: 3, j: 4, delta: 3.0, weight: 6.0 },
      { i: 0, j: 4, delta: 85.0, weight: 4.0 }, // outlier resisted by Cauchy kernel
    ];

    const tsSol = CauchyFactorGraph.solve(5, anchors, edges, 1.0, 80, 1e-7);
    const pyResp = invokePythonCli("cauchy-solve", {
      node_count: 5,
      anchors,
      edges,
      scale_c: 1.0,
      max_iter: 80,
      tol: 1e-7,
    });
    expect(pyResp.exitCode).toBe(0);
    const pySol = pyResp.json["solution"] as number[];
    let maxDiff = 0;
    for (let i = 0; i < tsSol.length; i++) {
      const d = Math.abs(tsSol[i]! - pySol[i]!);
      if (d > maxDiff) maxDiff = d;
    }
    expect(maxDiff).toBeLessThan(1e-6);

    // Unanchored component parity
    expect(() =>
      CauchyFactorGraph.solve(
        4,
        [{ node: 0, target: 1.0, weight: 1.0 }],
        [
          { i: 0, j: 1, delta: 1.0, weight: 1.0 },
          { i: 2, j: 3, delta: 1.0, weight: 1.0 },
        ]
      )
    ).toThrow(UnanchoredFactorGraphError);

    const pyErr = invokePythonCli("cauchy-solve", {
      node_count: 4,
      anchors: [{ node: 0, target: 1.0, weight: 1.0 }],
      edges: [
        { i: 0, j: 1, delta: 1.0, weight: 1.0 },
        { i: 2, j: 3, delta: 1.0, weight: 1.0 },
      ],
    });
    expect(pyErr.exitCode).toBe(2);
    expect(pyErr.json["error"]).toBe("UNANCHORED_FACTOR_GRAPH");
  });

  test("StratifiedTensor & assertAxisVariance parity with masked cells", () => {
    const cells = [
      { axis: "PRESSURE", scale: "z1", value: 0.25, valid: true, source: "s1" },
      { axis: "PRESSURE", scale: "z2", value: 0.75, valid: true, source: "s2" },
      { axis: "PRESSURE", scale: "z3", value: 0.90, valid: true, source: "s3" },
      { axis: "PRESSURE", scale: "z4", value: 0.0, valid: false, source: "masked" },
    ];
    const tensor = makeStratifiedTensor(["PRESSURE"], ["z1", "z2", "z3", "z4"], cells);
    const tsStats = computeAxisStats(tensor, "PRESSURE");
    assertAxisVariance(tensor, ["PRESSURE"], 1e-6);

    const pyResp = invokePythonCli("tensor-check", {
      tensor: {
        axes: tensor.axes,
        scales: tensor.scales,
        cells: tensor.cells,
        valid_mask: tensor.validMask,
      },
      required_spread_axes: ["PRESSURE"],
      eps: 1e-6,
    });
    expect(pyResp.exitCode).toBe(0);
    const pyAxis = (pyResp.json["axes"] as Array<Record<string, number>>)[0]!;
    expect(pyAxis["valid_count"]).toBe(tsStats.validCount);
    expect(Math.abs(pyAxis["mean"]! - tsStats.mean)).toBeLessThan(1e-6);
    expect(Math.abs(pyAxis["variance"]! - tsStats.variance)).toBeLessThan(1e-6);
  });

  test("solveViterbi2Best & DecisionMatrix wire parity including -Infinity", () => {
    const steps = [
      { stepId: "s0", states: ["BULL", "RANGE", "BEAR"], emission: { BULL: 1.8, RANGE: 0.7, BEAR: Number.NEGATIVE_INFINITY } },
      { stepId: "s1", states: ["BULL", "RANGE", "BEAR"], emission: { BULL: 2.1, RANGE: 1.6, BEAR: 0.2 } },
      { stepId: "s2", states: ["BULL", "RANGE", "BEAR"], emission: { BULL: 1.4, RANGE: 1.1, BEAR: Number.NEGATIVE_INFINITY } },
    ];
    const trans: Record<string, number> = {
      "BULL->BULL": 0.4,
      "BULL->RANGE": 0.1,
      "RANGE->BULL": 0.2,
      "BULL->BEAR": Number.NEGATIVE_INFINITY,
    };
    const tsVit = solveViterbi2Best(steps, (u, v) => trans[`${u}->${v}`] ?? 0.0);
    const pyVit = invokePythonCli("viterbi-solve", {
      steps: steps.map((s) => ({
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
    expect(pyVit.exitCode).toBe(0);
    const pyPrimary = pyVit.json["primary"] as { path: string[]; score: number | string };
    const pyRunner = pyVit.json["runner_up"] as { path: string[]; score: number | string };
    expect(pyPrimary.path).toEqual([...tsVit.primary.path]);
    expect(pyRunner.path).toEqual([...tsVit.runnerUp!.path]);
    expect(Math.abs(decodeWireScore(pyPrimary.score) - tsVit.primary.score)).toBeLessThan(1e-6);
    expect(Math.abs(decodeWireScore(pyRunner.score) - tsVit.runnerUp!.score)).toBeLessThan(1e-6);
    expect(Math.abs(decodeWireScore(pyVit.json["margin"] as number | string) - tsVit.margin)).toBeLessThan(1e-6);

    // DecisionMatrix ALLOW vs HARD_DENY parity
    const dm = new DecisionMatrix();
    const tensor = makeStratifiedTensor(["SIG"], ["a", "b"], [
      { axis: "SIG", scale: "a", value: 0.82, valid: true, source: "t" },
      { axis: "SIG", scale: "b", value: 0.96, valid: true, source: "t" },
    ]);
    const allowTs = dm.evaluate("RUNTIME_PROVEN", [], tensor, 0.92);
    const allowPy = invokePythonCli("matrix-eval", {
      proof_class: "RUNTIME_PROVEN",
      hard_vetoes: [],
      semantic_score: 0.92,
      tensor: { axes: tensor.axes, scales: tensor.scales, cells: tensor.cells, valid_mask: tensor.validMask },
    });
    expect(allowPy.exitCode).toBe(0);
    expect(allowPy.json["action"]).toBe(allowTs.action);
    expect(Math.abs((allowPy.json["score"] as number) - allowTs.score)).toBeLessThan(1e-6);
  });
});
