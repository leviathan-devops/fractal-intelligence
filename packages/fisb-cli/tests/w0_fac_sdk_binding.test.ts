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
  FacDagServiceLive,
  FacDecisionServiceLive,
  FacTensorServiceLive,
  makeFacMatcherLayer,
  runFacAuditPipeline,
} from "@fac/effect";
import { createEmptyTelemetryCounters, type AuditRunReceipt } from "../src/contracts";

const DATASET_DIR = Path.resolve(import.meta.dir, "../dataset");
const FIC_ARCHETYPES_PATH = Path.join(DATASET_DIR, "fic_archetypes.json");
const FIC_WEIGHTS_PATH = Path.join(DATASET_DIR, "fic_matcher_272w.json");

const FicLiveLayer = Layer.mergeAll(
  FacTensorServiceLive,
  FacDagServiceLive,
  FacDecisionServiceLive,
  makeFacMatcherLayer(FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH)
);

describe("FISB W0 FAC v1.0 SDK binding & 272w FIC cognitive dataset", () => {
  test("272w FIC archetypes + weights pass SHA-256 verification and BmtcaMatcher constructor", () => {
    const dataset = JSON.parse(Fs.readFileSync(FIC_ARCHETYPES_PATH, "utf-8")) as {
      archetypes: Array<{ id: string; matrix: number[][] }>;
      dataset_sha256: string;
    };
    const weights = JSON.parse(Fs.readFileSync(FIC_WEIGHTS_PATH, "utf-8")) as Record<string, unknown>;

    expect(dataset.archetypes.length).toBe(16);
    expect(computeDatasetSha256(dataset as unknown as Record<string, unknown>)).toBe(dataset.dataset_sha256);

    const matcherFromFiles = BmtcaMatcher.fromFiles(FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH);
    const matcherFromCtor = new BmtcaMatcher(dataset as unknown as Record<string, unknown>, weights);
    expect(matcherFromFiles.totalParams).toBe(272);
    expect(matcherFromCtor.totalParams).toBe(272);
    expect(matcherFromFiles.datasetSha256).toBe(dataset.dataset_sha256);

    const cleanTensor = [
      [0.02, 0.01, 0.03, 0.02, 0.01, 0.02],
      [0.01, 0.02, 0.01, 0.03, 0.02, 0.01],
      [0.02, 0.01, 0.02, 0.01, 0.02, 0.01],
      [0.01, 0.03, 0.01, 0.02, 0.01, 0.02],
    ];
    const cleanRes = matcherFromFiles.match(cleanTensor);
    expect(cleanRes.maxRisk).toBeLessThan(0.15);

    const rowAsProof = dataset.archetypes.find((a) => a.id === "FIC-AP-13_ROW_AS_PROOF")!;
    const prebuild1d = dataset.archetypes.find((a) => a.id === "FIC-AP-14_PREBUILD_1D_COLLAPSE")!;

    const rowRes = matcherFromFiles.match(rowAsProof.matrix);
    expect(rowRes.topArchetype.id).toBe("FIC-AP-13_ROW_AS_PROOF");
    expect(rowRes.maxRisk).toBeGreaterThanOrEqual(0.85);

    const prebuildRes = matcherFromFiles.match(prebuild1d.matrix);
    expect(prebuildRes.topArchetype.id).toBe("FIC-AP-14_PREBUILD_1D_COLLAPSE");
    expect(prebuildRes.maxRisk).toBeGreaterThanOrEqual(0.85);
  });

  test("@fac/effect runFacAuditPipeline scores clean (<0.15 ALLOW) vs PREBUILD_1D_COLLAPSE / ROW_AS_PROOF (>=0.85 HARD_DENY)", async () => {
    const dataset = JSON.parse(Fs.readFileSync(FIC_ARCHETYPES_PATH, "utf-8")) as {
      archetypes: Array<{ id: string; matrix: number[][] }>;
    };

    const cleanTensor = [
      [0.02, 0.01, 0.03, 0.02, 0.01, 0.02],
      [0.01, 0.02, 0.01, 0.03, 0.02, 0.01],
      [0.02, 0.01, 0.02, 0.01, 0.02, 0.01],
      [0.01, 0.03, 0.01, 0.02, 0.01, 0.02],
    ];
    const allowOut = await Effect.runPromise(
      runFacAuditPipeline({
        values: cleanTensor,
        proofClass: "RUNTIME_PROVEN",
        semanticScore: 0.95,
      }).pipe(Effect.provide(FicLiveLayer))
    );
    expect(allowOut.match.maxRisk).toBeLessThan(0.15);
    expect(allowOut.decision.action).toBe("ALLOW");

    const prebuild1d = dataset.archetypes.find((a) => a.id === "FIC-AP-14_PREBUILD_1D_COLLAPSE")!;
    const noCotMask = [
      [true, true, true, true, true, true],
      [true, true, true, true, true, true],
      [false, false, false, false, false, false],
      [true, true, true, true, true, true],
    ];
    const denyOut = await Effect.runPromise(
      runFacAuditPipeline({
        values: prebuild1d.matrix,
        validMask: noCotMask,
        proofClass: "RUNTIME_PROVEN",
        semanticScore: 0.99,
      }).pipe(Effect.provide(FicLiveLayer))
    );
    expect(denyOut.match.maxRisk).toBeGreaterThanOrEqual(0.85);
    expect(denyOut.match.activePlanes).toEqual([0, 1, 3]);
    expect(denyOut.decision.action).toBe("HARD_DENY");
    expect(denyOut.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(denyOut.decision.codes).toContain("DEGENERATE_AXIS_VARIANCE");

    const rowAsProof = dataset.archetypes.find((a) => a.id === "FIC-AP-13_ROW_AS_PROOF")!;
    const rowDeny = await Effect.runPromise(
      runFacAuditPipeline({
        values: rowAsProof.matrix,
        proofClass: "RUNTIME_PROVEN",
        semanticScore: 0.99,
      }).pipe(Effect.provide(FicLiveLayer))
    );
    expect(rowDeny.match.maxRisk).toBeGreaterThanOrEqual(0.85);
    expect(rowDeny.decision.action).toBe("HARD_DENY");
    expect(rowDeny.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(rowDeny.decision.codes).toContain("ROW_AS_PROOF");
  });

  test("L0 contracts and FAC DecisionMatrix / FcpDag primitives wire cleanly", () => {
    const dag = new FcpDag(["claim", "evidence", "canon"], [
      ["claim", "evidence"],
      ["evidence", "canon"],
    ]);
    expect(dag.topologicalSort()).toEqual(["claim", "evidence", "canon"]);
    expect(() => new FcpDag(["A", "B"], [["A", "B"], ["B", "A"]]).topologicalSort()).toThrow(FcpDagCycleError);

    const dm = new DecisionMatrix();
    const t = makeFacPlaneTensor4x6(Array.from({ length: 4 }, () => [0.9, 0.9, 0.9, 0.9, 0.9, 0.9]));
    expect(t.values.length).toBe(4);
    expect(dm.denyCeiling).toBe(0.35);

    const telemetry = createEmptyTelemetryCounters();
    const receipt: AuditRunReceipt = {
      schema: "AuditRunReceipt.v1",
      tool: "fisb",
      targetPath: "/tmp/report.md",
      projectSlug: "fractal-intelligence-core",
      exitCode: 0,
      timestampIso: new Date().toISOString(),
      manifest: {
        mpseCardsDir: "/tmp/out/mpse_cards",
        bugJeslCardsDir: "/tmp/out/bug_jesl_cards",
        reportMdPath: "/tmp/out/thanatos_report.md",
        semanticaRcaPath: "/tmp/out/semantica_rca.json",
        graphPath: "/tmp/out/claim_graph.json",
        pass1Complete: true,
        pass2Annotated: true,
        facSdkSha256: "0".repeat(64),
        datasetSha256: "0".repeat(64),
        telemetry,
      },
      stage0Cards: [],
      atomicBugs: [],
      verdict: {
        status: "FIC_ALIGNED",
        matrixScore: 0.95,
        hardVetoes: [],
        bmtcaTopArchetype: "NONE",
        bmtcaMaxRisk: 0.01,
        bmtcaParams: 272,
        activePlanes: [0, 1, 2, 3],
        validMask: Array.from({ length: 4 }, () => [true, true, true, true, true, true]),
        escalatedCells: [],
        blastSummary: { h1: 0, h2: 0, h3: 0, totalImpacted: 0, orphanNodes: [] },
        atomicBugCount: 0,
      },
    };
    expect(receipt.tool).toBe("fisb");
  });
});
