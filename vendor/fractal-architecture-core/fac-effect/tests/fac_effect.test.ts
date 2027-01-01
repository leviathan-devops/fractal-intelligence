import { describe, expect, test } from "bun:test";
import { Effect } from "effect";
import * as Fs from "node:fs";
import { DEFAULT_ARCHETYPES_PATH, DEFAULT_WEIGHTS_PATH, makeStratifiedTensor } from "../../fac-ts/src/index";
import {
  FacCoreLayerLive,
  FacDagCycleError,
  FacDagService,
  FacDatasetShaMismatch,
  FacDecisionService,
  FacHardVetoError,
  FacMatcherService,
  FacTensorService,
  FacWeightsCorrupt,
  makeFacMatcherLayerFromDicts,
  runFacAuditPipeline,
} from "../src/index";

describe("fac-effect @fac/effect Effect-TS runtime suite", () => {
  test("FacCoreLayerLive runs clean audit pipeline -> ALLOW", async () => {
    const cleanValues = Array.from({ length: 4 }, () => [0.02, 0.01, 0.03, 0.02, 0.01, 0.02]);
    const res = await Effect.runPromise(
      runFacAuditPipeline({
        values: cleanValues,
        proofClass: "RUNTIME_PROVEN",
        semanticScore: 0.92,
        dagNodes: ["L0", "L1", "L2", "L3"],
        dagEdges: [
          ["L0", "L1"],
          ["L1", "L2"],
          ["L2", "L3"],
        ],
        blastSeeds: ["L0"],
        entrypoints: ["L0"],
      }).pipe(Effect.provide(FacCoreLayerLive))
    );
    expect(res.match.maxRisk).toBeLessThan(0.05);
    expect(res.decision.action).toBe("ALLOW");
    expect(res.decision.score).toBeGreaterThan(0.9);
    expect(res.blast?.h1).toEqual(["L1"]);
    expect(res.blast?.h2).toEqual(["L2"]);
    expect(res.blast?.h3).toEqual(["L3"]);
  });

  test("Cosplay repo with missing Plane 3 escalates to HARD_DENY (-Infinity)", async () => {
    const dataset = JSON.parse(Fs.readFileSync(DEFAULT_ARCHETYPES_PATH, "utf-8")) as {
      archetypes: Array<{ matrix: number[][] }>;
    };
    const cosplayMatrix = dataset.archetypes[2]!.matrix;
    const noP3Mask = [
      [true, true, true, true, true, true],
      [true, true, true, true, true, true],
      [true, true, true, true, true, true],
      [false, false, false, false, false, false],
    ];
    const res = await Effect.runPromise(
      runFacAuditPipeline({
        values: cosplayMatrix,
        validMask: noP3Mask,
        proofClass: "RUNTIME_PROVEN",
        semanticScore: 0.99,
      }).pipe(Effect.provide(FacCoreLayerLive))
    );
    expect(res.match.probabilities["FAC-AX-03"]!).toBeGreaterThanOrEqual(0.95);
    expect(res.decision.action).toBe("HARD_DENY");
    expect(res.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(res.decision.codes).toContain("DEGENERATE_AXIS_VARIANCE");
  });

  test("Typed Schema.TaggedError failures: FacHardVetoError, FacDagCycleError, FacDatasetShaMismatch, FacWeightsCorrupt", async () => {
    const vetoErr = await Effect.runPromise(
      Effect.gen(function* () {
        const tensorSvc = yield* FacTensorService;
        const decisionSvc = yield* FacDecisionService;
        const t = yield* tensorSvc.makeStratified(
          ["SIG"],
          ["s1"],
          [{ axis: "SIG", scale: "s1", value: 0.95, valid: true, source: "live" }]
        );
        return yield* decisionSvc.evaluateOrVeto({
          proofClass: "RUNTIME_PROVEN",
          hardVetoes: ["SELF_MIRROR_THEATER"],
          tensor: t,
          semanticScore: 0.99,
        });
      }).pipe(Effect.flip, Effect.provide(FacCoreLayerLive))
    );
    expect(vetoErr).toBeInstanceOf(FacHardVetoError);
    expect(vetoErr._tag).toBe("FacHardVetoError");

    const cycleErr = await Effect.runPromise(
      Effect.gen(function* () {
        const dagSvc = yield* FacDagService;
        return yield* dagSvc.topologicalSort(["A", "B"], [
          ["A", "B"],
          ["B", "A"],
        ]);
      }).pipe(Effect.flip, Effect.provide(FacCoreLayerLive))
    );
    expect(cycleErr).toBeInstanceOf(FacDagCycleError);
    expect(cycleErr._tag).toBe("FacDagCycleError");

    const dataset = JSON.parse(Fs.readFileSync(DEFAULT_ARCHETYPES_PATH, "utf-8")) as Record<string, unknown>;
    const weights = JSON.parse(Fs.readFileSync(DEFAULT_WEIGHTS_PATH, "utf-8")) as Record<string, unknown>;

    const badDs = structuredClone(dataset) as { archetypes: Array<{ matrix: number[][] }> };
    badDs.archetypes[0]!.matrix[0]![0] = 0.999;
    const shaErr = await Effect.runPromise(
      Effect.gen(function* () {
        const m = yield* FacMatcherService;
        return m.datasetSha256;
      }).pipe(
        Effect.provide(makeFacMatcherLayerFromDicts(badDs as unknown as Record<string, unknown>, weights)),
        Effect.flip
      )
    );
    expect(shaErr).toBeInstanceOf(FacDatasetShaMismatch);

    const badWt = structuredClone(weights) as { bias: number[] };
    badWt.bias[0] = Number.NaN;
    const wtErr = await Effect.runPromise(
      Effect.gen(function* () {
        const m = yield* FacMatcherService;
        return m.totalParams;
      }).pipe(
        Effect.provide(makeFacMatcherLayerFromDicts(dataset, badWt as unknown as Record<string, unknown>)),
        Effect.flip
      )
    );
    expect(wtErr).toBeInstanceOf(FacWeightsCorrupt);
  });

  test("FacTensorService solveCauchy & assertVariance parity", async () => {
    const sol = await Effect.runPromise(
      Effect.gen(function* () {
        const ts = yield* FacTensorService;
        return yield* ts.solveCauchy(
          3,
          [{ node: 0, target: 10.0, weight: 10.0 }],
          [
            { i: 0, j: 1, delta: 2.0, weight: 5.0 },
            { i: 1, j: 2, delta: 3.0, weight: 5.0 },
          ]
        );
      }).pipe(Effect.provide(FacCoreLayerLive))
    );
    expect(Math.abs(sol[0]! - 10.0)).toBeLessThan(1e-6);
    expect(Math.abs(sol[1]! - 12.0)).toBeLessThan(1e-6);
    expect(Math.abs(sol[2]! - 15.0)).toBeLessThan(1e-6);
  });

  test("RB-05: FacDecisionServiceLive preserves SEMANTIC_8090_DENY code (not SCHEMA_MISMATCH)", async () => {
    const tOk = makeStratifiedTensor(["a"], ["s1", "s2"], [
      { axis: "a", scale: "s1", value: 0.85, valid: true, source: "test" },
      { axis: "a", scale: "s2", value: 0.95, valid: true, source: "test" },
    ]);
    const err = await Effect.runPromise(
      Effect.gen(function* () {
        const dec = yield* FacDecisionService;
        return yield* dec.evaluateOrVeto({
          proofClass: "RUNTIME_PROVEN",
          hardVetoes: [],
          tensor: tOk,
          semanticScore: 0.1,
        });
      }).pipe(Effect.provide(FacCoreLayerLive), Effect.flip)
    );
    expect(err).toBeInstanceOf(FacHardVetoError);
    expect((err as FacHardVetoError).code).toBe("SEMANTIC_8090_DENY");
  });
});
