import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  BmtcaMatcher,
  DecisionMatrix,
  FcpDag,
  FcpDagCycleError,
  computeDatasetSha256,
  makeFacPlaneTensor4x6,
} from "@fac/core";
import {
  FacCoreLayerLive,
  makeFacMatcherLayer,
  FacTensorService,
  FacTensorServiceLive,
  FacDagService,
  FacDagServiceLive,
  FacDecisionService,
  FacDecisionServiceLive,
  runFacAuditPipeline,
} from "@fac/effect";
import { createEmptyTelemetryCounters, type AuditRunReceipt } from "../src/contracts";

const FISB_DATASET_DIR = Path.resolve(import.meta.dir, "../../fisb-cli/dataset");
const FIC_ARCHETYPES_PATH = Path.join(FISB_DATASET_DIR, "fic_archetypes.json");
const FIC_WEIGHTS_PATH = Path.join(FISB_DATASET_DIR, "fic_matcher_272w.json");

describe("FASB W0 FAC v1.0 SDK binding & 272w FIC separation", () => {
  test("@fac/core + @fac/effect FacCoreLayerLive executes clean pipeline -> ALLOW", async () => {
    const cleanValues = [
      [0.02, 0.01, 0.03, 0.01, 0.02, 0.01],
      [0.01, 0.02, 0.01, 0.03, 0.02, 0.01],
      [0.03, 0.01, 0.02, 0.01, 0.01, 0.02],
      [0.01, 0.03, 0.01, 0.02, 0.01, 0.02],
    ];
    const res = await Effect.runPromise(
      runFacAuditPipeline({
        values: cleanValues,
        proofClass: "RUNTIME_PROVEN",
        semanticScore: 0.94,
        dagNodes: ["L0", "L1", "L2", "L3", "L4"],
        dagEdges: [
          ["L4", "L3"],
          ["L3", "L2"],
          ["L2", "L1"],
          ["L1", "L0"],
        ],
        blastSeeds: ["L4"],
        entrypoints: ["L4"],
      }).pipe(Effect.provide(FacCoreLayerLive))
    );

    expect(res.match.totalParams).toBe(272);
    expect(res.match.maxRisk).toBeLessThan(0.15);
    expect(res.decision.action).toBe("ALLOW");
    expect(res.blast?.h1).toEqual(["L3"]);
    expect(res.blast?.h2).toEqual(["L2"]);
    expect(res.blast?.h3).toEqual(["L1"]);
  });

  test("272w FIC dataset loads cleanly and separates clean vs PREBUILD_1D_COLLAPSE / ROW_AS_PROOF", async () => {
    const dataset = JSON.parse(Fs.readFileSync(FIC_ARCHETYPES_PATH, "utf-8")) as {
      archetypes: Array<{ id: string; matrix: number[][] }>;
      dataset_sha256: string;
    };
    const weights = JSON.parse(Fs.readFileSync(FIC_WEIGHTS_PATH, "utf-8")) as Record<string, unknown>;

    expect(computeDatasetSha256(dataset as unknown as Record<string, unknown>)).toBe(dataset.dataset_sha256);

    const matcherFromFiles = BmtcaMatcher.fromFiles(FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH);
    const matcherFromCtor = new BmtcaMatcher(dataset as unknown as Record<string, unknown>, weights);
    expect(matcherFromFiles.totalParams).toBe(272);
    expect(matcherFromCtor.totalParams).toBe(272);

    const cleanTensor = [
      [0.03, 0.02, 0.01, 0.04, 0.02, 0.01],
      [0.02, 0.01, 0.03, 0.02, 0.01, 0.02],
      [0.01, 0.04, 0.02, 0.01, 0.03, 0.02],
      [0.02, 0.01, 0.02, 0.03, 0.01, 0.02],
    ];
    const cleanMatch = matcherFromFiles.match(cleanTensor);
    expect(cleanMatch.maxRisk).toBeLessThan(0.15);

    const rowAsProof = dataset.archetypes.find((a) => a.id === "FIC-AP-13_ROW_AS_PROOF")!;
    const prebuild1d = dataset.archetypes.find((a) => a.id === "FIC-AP-14_PREBUILD_1D_COLLAPSE")!;

    const rowMatch = matcherFromFiles.match(rowAsProof.matrix);
    expect(rowMatch.maxRisk).toBeGreaterThanOrEqual(0.85);
    expect(rowMatch.topArchetype.id).toBe("FIC-AP-13_ROW_AS_PROOF");

    const prebuildMatch = matcherFromFiles.match(prebuild1d.matrix);
    expect(prebuildMatch.maxRisk).toBeGreaterThanOrEqual(0.85);
    expect(prebuildMatch.topArchetype.id).toBe("FIC-AP-14_PREBUILD_1D_COLLAPSE");

    const ficLayer = Layer.mergeAll(
      FacTensorServiceLive,
      FacDagServiceLive,
      FacDecisionServiceLive,
      makeFacMatcherLayer(FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH)
    );
    const pipelineOut = await Effect.runPromise(
      runFacAuditPipeline({
        values: prebuild1d.matrix,
        proofClass: "RUNTIME_PROVEN",
        semanticScore: 0.9,
      }).pipe(Effect.provide(ficLayer))
    );
    expect(pipelineOut.match.maxRisk).toBeGreaterThanOrEqual(0.85);
    expect(pipelineOut.decision.action).toBe("HARD_DENY");
    expect(pipelineOut.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(pipelineOut.decision.codes).toContain("DEGENERATE_AXIS_VARIANCE");

    const prebuildEffect = await Effect.runPromise(
      Effect.gen(function* () {
        const tensorSvc = yield* FacTensorService;
        const decisionSvc = yield* FacDecisionService;
        const plane = yield* tensorSvc.makePlaneTensor4x6(prebuild1d.matrix);
        expect(plane.planes.length).toBe(4);
        return yield* decisionSvc.evaluate({
          proofClass: "RUNTIME_PROVEN",
          hardVetoes: [prebuildMatch.topArchetype.hardVetoCode as "DEGENERATE_AXIS_VARIANCE"],
          tensor: {
            axes: ["p0"],
            scales: ["s0"],
            cells: [{ axis: "p0", scale: "s0", value: 0.9, valid: true, source: "test" }],
            validMask: [true],
          },
          semanticScore: 0.95,
        });
      }).pipe(Effect.provide(FacCoreLayerLive))
    );
    expect(prebuildEffect.action).toBe("HARD_DENY");
    expect(prebuildEffect.score).toBe(Number.NEGATIVE_INFINITY);
  });

  test("FcpDag enforces Kahn acyclicity and L0 contracts instantiate cleanly", () => {
    const dag = new FcpDag(["L4", "L3", "L2", "L1", "L0"], [
      ["L4", "L3"],
      ["L3", "L2"],
      ["L2", "L1"],
      ["L1", "L0"],
    ]);
    expect(dag.topologicalSort()).toEqual(["L4", "L3", "L2", "L1", "L0"]);

    const cyclic = new FcpDag(["l0_store", "l3_engine"], [
      ["l0_store", "l3_engine"],
      ["l3_engine", "l0_store"],
    ]);
    expect(() => cyclic.topologicalSort()).toThrow(FcpDagCycleError);

    const dm = new DecisionMatrix();
    const plane = makeFacPlaneTensor4x6(
      Array.from({ length: 4 }, () => [0.9, 0.9, 0.9, 0.9, 0.9, 0.9])
    );
    expect(plane.values.length).toBe(4);
    expect(dm.semanticFloor).toBe(0.75);

    const telemetry = createEmptyTelemetryCounters();
    const receipt: AuditRunReceipt = {
      schema: "AuditRunReceipt.v1",
      tool: "fasb",
      targetPath: "/tmp/sample",
      exitCode: 0,
      timestampIso: new Date().toISOString(),
      manifest: {
        mpseCardsDir: "/tmp/sample/mpse_cards",
        bugJeslCardsDir: "/tmp/sample/bug_jesl_cards",
        reportMdPath: "/tmp/sample/thanatos_report.md",
        semanticaRcaPath: "/tmp/sample/semantica_rca.json",
        graphPath: "/tmp/sample/graphify_bugs.json",
        pass1Complete: true,
        pass2Annotated: true,
        facSdkSha256: "0".repeat(64),
        datasetSha256: "0".repeat(64),
        telemetry,
      },
      stage0Cards: [],
      atomicBugs: [],
      verdict: {
        status: "FRACTAL_VERIFIED",
        matrixScore: 0.95,
        hardVetoes: [],
        bmtcaTopArchetype: "NONE",
        bmtcaMaxRisk: 0.02,
        bmtcaParams: 272,
        activePlanes: [0, 1, 2, 3],
        validMask: Array.from({ length: 4 }, () => [true, true, true, true, true, true]),
        escalatedCells: [],
        blastSummary: { h1: 0, h2: 0, h3: 0, totalImpacted: 0, orphanNodes: [] },
        atomicBugCount: 0,
      },
    };
    expect(receipt.tool).toBe("fasb");
    expect(FacDagService).toBeDefined();
  });
});
