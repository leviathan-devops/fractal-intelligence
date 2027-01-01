import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import {
  BmtcaMatcher,
  CauchyFactorGraph,
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_WEIGHTS_PATH,
  DecisionMatrix,
  DegenerateAxisVarianceError,
  DualPolarityField,
  FacDatasetShaMismatchError,
  FacWeightsCorruptError,
  FcpDag,
  FcpDagCycleError,
  FtaKernelError,
  IntervalTree,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  canonicalJson,
  computeAxisStats,
  computeDatasetSha256,
  decodeWireScore,
  encodeWireScore,
  evaluateDecisionMatrix,
  makeFacPlaneTensor4x6,
  makeStratifiedTensor,
  matchArchetypes,
  solveCauchyFactorGraph,
  solveViterbi2Best,
  toWireDecisionCell,
  validateMpseCardText,
} from "../src/index";

describe("fac-ts @fac/core suite", () => {
  test("StratifiedTensor ValidMask & variance > 1e-6", () => {
    const tensor = makeStratifiedTensor(
      ["P0", "UNIFORM"],
      ["f0", "f1", "f2"],
      [
        { axis: "P0", scale: "f0", value: 0.2, valid: true, source: "ast" },
        { axis: "P0", scale: "f1", value: 0.8, valid: true, source: "ast" },
        { axis: "P0", scale: "f2", value: 0.0, valid: false, source: "missing" },
        { axis: "UNIFORM", scale: "f0", value: 0.5, valid: true, source: "u1" },
        { axis: "UNIFORM", scale: "f1", value: 0.5, valid: true, source: "u2" },
      ]
    );
    const st = computeAxisStats(tensor, "P0");
    expect(st.validCount).toBe(2);
    expect(Math.abs(st.mean - 0.5)).toBeLessThan(1e-12);
    expect(() => assertAxisVariance(tensor, ["P0", "UNIFORM"], 1e-6)).toThrow(DegenerateAxisVarianceError);

    const ft = makeFacPlaneTensor4x6([
      [0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
      [0.0, 0.1, 0.2, 0.3, 0.4, 0.5],
      [0.2, 0.4, 0.6, 0.8, 0.1, 0.3],
      [null, null, null, null, null, null],
    ]);
    expect(ft.validMask[3]!.every((v) => !v)).toBe(true);
  });

  test("CauchyFactorGraph IRLS & unanchored guard & IntervalTree", () => {
    const sol = CauchyFactorGraph.solve(
      4,
      [
        { node: 0, target: 10.0, weight: 10.0 },
        { node: 3, target: 19.5, weight: 6.0 },
      ],
      [
        { i: 0, j: 1, delta: 5.0, weight: 5.0 },
        { i: 1, j: 2, delta: -2.0, weight: 5.0 },
        { i: 2, j: 3, delta: 6.5, weight: 4.0 },
      ]
    );
    expect(Math.abs(sol[0]! - 10.0)).toBeLessThan(0.1);
    // Adversarial outlier-first equal-weight edge regression (escapes single-BFS local minimum)
    const solOutlier = CauchyFactorGraph.solve(
      4,
      [
        { node: 0, target: 1.08572, weight: 10.0 },
        { node: 3, target: 1.09772, weight: 8.0 },
      ],
      [
        { i: 0, j: 2, delta: 50.0, weight: 6.0 },
        { i: 0, j: 1, delta: 0.004, weight: 6.0 },
        { i: 1, j: 2, delta: 0.004, weight: 6.0 },
        { i: 2, j: 3, delta: 0.004, weight: 6.0 },
      ],
      0.002
    );
    const expClean = [1.08572, 1.08972, 1.09372, 1.09772];
    for (let k = 0; k < expClean.length; k++) {
      expect(Math.abs(solOutlier[k]! - expClean[k]!)).toBeLessThan(1e-6);
    }
    expect(() =>
      solveCauchyFactorGraph(
        4,
        [{ node: 0, target: 1.0, weight: 1.0 }],
        [
          { i: 0, j: 1, delta: 1.0, weight: 1.0 },
          { i: 2, j: 3, delta: 1.0, weight: 1.0 },
        ]
      )
    ).toThrow(UnanchoredFactorGraphError);

    const tree = new IntervalTree<string>([
      [0.1, 0.5, "a"],
      [0.4, 0.9, "b"],
      [1.0, 2.0, "c"],
    ]);
    expect(tree.query(0.45).map((x) => x.value).sort()).toEqual(["a", "b"]);
    expect(tree.query(0.5, 1.0).map((x) => x.value)).toEqual(["b"]);
  });

  test("DecisionMatrix -Infinity dominance, DualPolarityField, Viterbi2Best", () => {
    const tensor = makeStratifiedTensor(
      ["SIG"],
      ["s1", "s2"],
      [
        { axis: "SIG", scale: "s1", value: 0.95, valid: true, source: "live" },
        { axis: "SIG", scale: "s2", value: 0.85, valid: true, source: "live" },
      ]
    );
    const dm = new DecisionMatrix();
    const allow = dm.evaluate("RUNTIME_PROVEN", [], tensor, 0.92);
    expect(allow.action).toBe("ALLOW");

    const veto = evaluateDecisionMatrix({
      proofClass: "RUNTIME_PROVEN",
      hardVetoes: ["SELF_MIRROR_THEATER"],
      tensor,
      semanticScore: 0.999,
    });
    expect(veto.action).toBe("HARD_DENY");
    expect(veto.score).toBe(Number.NEGATIVE_INFINITY);
    expect(toWireDecisionCell(veto).score).toBe("-Infinity");
    expect(decodeWireScore(encodeWireScore(Number.NEGATIVE_INFINITY))).toBe(Number.NEGATIVE_INFINITY);

    const pol = DualPolarityField.score([
      { id: "a", polarity: 1, weight: 2.0, activation: 0.9 },
      { id: "r", polarity: -1, weight: 3.0, activation: 1.0 },
    ]);
    expect(pol.dominantPolarity).toBe(-1);
    expect(Math.abs(pol.netField - -1.2)).toBeLessThan(1e-12);

    const vit = solveViterbi2Best(
      [
        { stepId: "s0", states: ["A", "B"], emission: { A: 2.0, B: 1.0 } },
        { stepId: "s1", states: ["A", "B"], emission: { A: Number.NEGATIVE_INFINITY, B: 2.5 } },
      ],
      (u, v) => (u === v ? 0.5 : 0.0)
    );
    expect(vit.primary.path).toEqual(["A", "B"]);
    expect(vit.runnerUp?.path).toEqual(["B", "B"]);
    expect(Math.abs(vit.margin - 0.5)).toBeLessThan(1e-12);
  });

  test("FcpDag Kahn sort, cycle refusal, and 3-hop blast", () => {
    const dag = new FcpDag(
      ["L0_wire", "L1_tensor", "L2_matrix", "L3_matcher", "L4_cli", "ORPHAN_dead"],
      [
        { source: "L0_wire", target: "L1_tensor" },
        { source: "L1_tensor", target: "L2_matrix" },
        { source: "L2_matrix", target: "L3_matcher" },
        { source: "L3_matcher", target: "L4_cli" },
      ],
      ["L0_wire"]
    );
    const blast = dag.propagateBlast(["L0_wire"], 3);
    expect(blast.h1).toEqual(["L1_tensor"]);
    expect(blast.h2).toEqual(["L2_matrix"]);
    expect(blast.h3).toEqual(["L3_matcher"]);
    expect(blast.orphanNodes).toEqual(["ORPHAN_dead"]);

    const cyclic = new FcpDag(["A", "B", "C"], [
      ["A", "B"],
      ["B", "C"],
      ["C", "A"],
    ]);
    expect(() => cyclic.topologicalSort()).toThrow(FcpDagCycleError);
  });

  test("BmtcaMatcher 272-param calibration, missing Plane 3, and fault guards", () => {
    const dataset = JSON.parse(Fs.readFileSync(DEFAULT_ARCHETYPES_PATH, "utf-8")) as Record<string, unknown>;
    const weights = JSON.parse(Fs.readFileSync(DEFAULT_WEIGHTS_PATH, "utf-8")) as Record<string, unknown>;
    expect(computeDatasetSha256(dataset)).toBe(String(dataset["dataset_sha256"]));

    const cleanRes = matchArchetypes(
      Array.from({ length: 4 }, () => new Array<number>(6).fill(0.02)),
      Array.from({ length: 4 }, () => new Array<boolean>(6).fill(true))
    );
    expect(cleanRes.maxRisk).toBeLessThan(0.05);

    const archetypes = dataset["archetypes"] as Array<{ matrix: number[][] }>;
    const cosplayMat = archetypes[2]!.matrix;
    const noP3Mask = [
      [true, true, true, true, true, true],
      [true, true, true, true, true, true],
      [true, true, true, true, true, true],
      [false, false, false, false, false, false],
    ];
    const cosplayRes = matchArchetypes(cosplayMat, noP3Mask);
    expect(cosplayRes.activePlanes).toEqual([0, 1, 2]);
    expect(cosplayRes.probabilities["FAC-AX-03"]!).toBeGreaterThanOrEqual(0.95);

    const badDs = structuredClone(dataset) as { archetypes: Array<{ matrix: number[][] }> };
    badDs.archetypes[0]!.matrix[0]![0] = 0.999;
    expect(() => BmtcaMatcher.fromDicts(badDs as unknown as Record<string, unknown>, weights)).toThrow(
      FacDatasetShaMismatchError
    );

    const badWt = structuredClone(weights) as { bias: number[] };
    badWt.bias[0] = Number.NaN;
    expect(() => BmtcaMatcher.fromDicts(dataset, badWt as unknown as Record<string, unknown>)).toThrow(
      FacWeightsCorruptError
    );

    const matcher = BmtcaMatcher.fromFiles();
    expect(() =>
      matcher.match(
        Array.from({ length: 4 }, () => new Array<number>(6).fill(0)),
        Array.from({ length: 4 }, () => new Array<boolean>(6).fill(false))
      )
    ).toThrow(FtaKernelError);
  });

  test("MPSE validator G1..G5, YAML_FORBIDDEN ban, and canonicalJson parity", () => {
    const meta = {
      type: "fac-axiom",
      id: "FAC-AX-99",
      name: "Test ValidMask Invariant",
      weight_tier: "W5",
      importance_weight: "100",
      relevance_score: "1.00",
      memory_layer: "subconscious_ssd",
      fcp_axis: "L1.ValidMask",
      jesl_guard: "DEGENERATE_AXIS_VARIANCE",
      csa_ref: "fac-ts/src/tensor.ts",
      tldr: "Missing cells stay masked false.",
      impulse_root_cured: "Silent zero infill",
      anchor: "fac-ts/src/tensor.ts:1",
    };
    const lines = [
      "# FAC-AX-99 · ValidMask Law",
      "┌──────────────────────────┐    ┌──────────────────────────┐",
      "│ BROKEN: missing -> 0.0   │───►│ CANON: valid = false     │",
      "└──────────────────────────┘    └──────────────────────────┘",
      "$$\\forall c \\in \\mathcal{T}: \\text{missing}(c) \\implies \\mathcal{M}(c) = 0$$",
      "## Failure Counterexample",
      "Uniform row fails `assertAxisVariance` -> `HARD_DENY` (`exit 2`).",
    ];
    while (lines.length < 85) lines.push(`- Note ${lines.length}`);
    const good = validateMpseCardText(lines.join("\n"), "FAC-AX-99.md", meta);
    expect(good.passed).toBe(true);

    const yamlHybrid = validateMpseCardText(["---", 'id: "FAC-AX-99"', "---", ...lines].join("\n"), "FAC-AX-99.md", meta);
    expect(yamlHybrid.passed).toBe(false);
    expect(yamlHybrid.errors.some((e) => e.includes("YAML_FORBIDDEN"))).toBe(true);

    const bad = validateMpseCardText("# Short\n+---+ slop +---+\n", "BAD.md");
    expect(bad.passed).toBe(false);
    expect(bad.errors.length).toBe(5);
    expect(canonicalJson({ b: 1.0, a: 0.0 })).toBe('{"a":0,"b":1}');
  });

  test("RB-01..RB-04 hardening: NaN bounds, Cauchy non-finite inputs, plane count, empty axes", () => {
    const tOk = makeStratifiedTensor(["a"], ["s1", "s2"], [
      { axis: "a", scale: "s1", value: 0.85, valid: true, source: "test" },
      { axis: "a", scale: "s2", value: 0.95, valid: true, source: "test" },
    ]);
    const nanBounds = evaluateDecisionMatrix({
      proofClass: "RUNTIME_PROVEN",
      hardVetoes: [],
      tensor: tOk,
      semanticScore: 0.0,
      semanticFloor: Number.NaN,
      denyCeiling: Number.NaN,
    });
    expect(nanBounds.action).toBe("HARD_DENY");
    expect(nanBounds.score).toBe(Number.NEGATIVE_INFINITY);
    expect(nanBounds.reason).toContain("INVALID_DECISION_BOUNDS");

    const invBounds = evaluateDecisionMatrix({
      proofClass: "RUNTIME_PROVEN",
      hardVetoes: [],
      tensor: tOk,
      semanticScore: 0.5,
      semanticFloor: 0.3,
      denyCeiling: 0.7,
    });
    expect(invBounds.action).toBe("HARD_DENY");

    expect(() =>
      solveCauchyFactorGraph(2, [{ node: 0, target: Number.NaN, weight: 1 }], [{ i: 0, j: 1, delta: 1, weight: 1 }])
    ).toThrow(/FAC_CAUCHY_NON_FINITE_INPUT/);
    expect(() =>
      solveCauchyFactorGraph(2, [{ node: 0, target: 1, weight: -1 }], [{ i: 0, j: 1, delta: 1, weight: 1 }])
    ).toThrow(/FAC_CAUCHY_NON_FINITE_INPUT/);

    expect(() =>
      makeFacPlaneTensor4x6([[0.1, 0.2, 0.3, 0.4, 0.5, 0.6], [0.1, 0.2, 0.3, 0.4, 0.5, 0.6], [0.1, 0.2, 0.3, 0.4, 0.5, 0.6], [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]], undefined, ["only_one"])
    ).toThrow(/FAC_PLANE_COUNT_MISMATCH/);

    const emptyTensor = makeStratifiedTensor([], [], []);
    expect(() => assertAxisVariance(emptyTensor)).toThrow(/FAC_EMPTY_TENSOR_AXES/);
  });
});
