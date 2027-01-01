import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  FiaAnchorTamperError,
  FiaParityError,
  FiaPlannerService,
  FiaStateStore,
  FiaUnanchoredSessionError,
  UnanchoredFactorGraphError,
  makeFiaPlannerLayer,
  type FiaStepInput,
  type ParentAnchor,
} from "../src/index";

const SHA_A = "a".repeat(64);
const SHA_B = "b".repeat(64);
const SHA_OVERRIDE = "c".repeat(64);

function makeHappyStepInput(sessionId: string): FiaStepInput {
  return {
    sessionId,
    evidenceTensor: {
      axes: ["PRESSURE", "CONFIDENCE"],
      scales: ["s1", "s2", "s3"],
      cells: [
        { axis: "PRESSURE", scale: "s1", value: 0.72, valid: true, source: "test" },
        { axis: "PRESSURE", scale: "s2", value: 0.88, valid: true, source: "test" },
        { axis: "PRESSURE", scale: "s3", value: 0.94, valid: true, source: "test" },
        { axis: "CONFIDENCE", scale: "s1", value: 0.78, valid: true, source: "test" },
        { axis: "CONFIDENCE", scale: "s2", value: 0.90, valid: true, source: "test" },
        { axis: "CONFIDENCE", scale: "s3", value: null, valid: false, source: "missing" },
      ],
    },
    proofClass: "RUNTIME_PROVEN",
    hardVetoes: [],
    semanticScore: 0.88,
    requiredSpreadAxes: ["PRESSURE", "CONFIDENCE"],
    candidateActions: [
      { stepId: "t0", states: ["INPAINT", "ESCALATE", "SKIP"], emission: { INPAINT: 2.2, ESCALATE: 1.4, SKIP: Number.NEGATIVE_INFINITY } },
      { stepId: "t1", states: ["INPAINT", "ESCALATE", "SKIP"], emission: { INPAINT: 1.9, ESCALATE: 1.5, SKIP: 0.4 } },
    ],
    transitions: {
      "INPAINT->INPAINT": 0.5,
      "INPAINT->ESCALATE": 0.2,
      "ESCALATE->INPAINT": 0.1,
    },
    nodeCount: 4,
    anchorConstraints: [
      { node: 0, target: 10.0, weight: 10.0 },
      { node: 3, target: 19.5, weight: 6.0 },
    ],
    pairwiseEdges: [
      { i: 0, j: 1, delta: 5.0, weight: 5.0 },
      { i: 1, j: 2, delta: -2.0, weight: 5.0 },
      { i: 2, j: 3, delta: 6.5, weight: 4.0 },
      { i: 0, j: 2, delta: 3.0, weight: 2.0 },
    ],
  };
}

describe("FiaSessionPlanner & SQLite-WAL store", () => {
  let tmpDir: string;
  let dbPath: string;

  beforeEach(() => {
    tmpDir = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-planner-test-"));
    dbPath = Path.join(tmpDir, "fia_state.sqlite");
  });

  afterEach(() => {
    Fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("SQLite WAL mode and busy_timeout=15000 are active", () => {
    const store = new FiaStateStore(dbPath);
    try {
      expect(store.getJournalMode().toLowerCase()).toBe("wal");
      expect(store.getBusyTimeoutMs()).toBe(15000);
    } finally {
      store.close();
    }
  });

  test("happy path freezeAnchor -> polarities -> step -> persist -> reload", async () => {
    const anchor: ParentAnchor = {
      anchorId: "parent:schema",
      kind: "schema",
      frozenAtTurn: 0,
      sha256: SHA_A,
      immutable: true,
    };

    const layer1 = makeFiaPlannerLayer(dbPath);
    const res1 = await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        yield* planner.freezeAnchor("sess-happy", anchor, "generic");
        yield* planner.addAnchorForce("sess-happy", "law-anchor", 2.5, "immutable contract", 1.0);
        yield* planner.addRepulsionWall("sess-happy", "wall-bad-patch", 1.25, "regressed earlier", 0.8);
        return yield* planner.step(makeHappyStepInput("sess-happy"));
      }).pipe(Effect.provide(layer1))
    );

    expect(res1.action).toBe("INPAINT_LEAF");
    expect(res1.decision.action).toBe("ALLOW");
    expect(Number.isFinite(res1.decision.score)).toBe(true);
    expect(res1.factorSolution).not.toBeNull();
    expect(res1.factorSolution!.length).toBe(4);
    expect(res1.trajectory).not.toBeNull();
    expect(res1.trajectory!.primary.path).toEqual(["INPAINT", "INPAINT"]);
    expect(res1.trajectory!.runnerUp).not.toBeNull();
    expect(res1.trajectory!.margin).toBeGreaterThan(0);
    expect(res1.polarity.anchorEnergy).toBeCloseTo(2.5, 12);
    expect(res1.polarity.repulsionEnergy).toBeCloseTo(1.0, 12);
    expect(res1.stateSha256).toMatch(/^[a-f0-9]{64}$/);

    // Simulate full process restart with a brand new Layer over the same SQLite-WAL file
    const layer2 = makeFiaPlannerLayer(dbPath);
    const reloaded = await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        const st = yield* planner.loadState("sess-happy");
        const hist = yield* planner.listHistory("sess-happy");
        return { st, hist };
      }).pipe(Effect.provide(layer2))
    );

    expect(reloaded.st.epoch).toBe(1);
    expect(reloaded.st.stateVersion).toBe(res1.stateVersion);
    expect(reloaded.st.stateSha256).toBe(res1.stateSha256);
    expect(reloaded.st.parentAnchors.length).toBe(1);
    expect(reloaded.st.parentAnchors[0]!.sha256).toBe(SHA_A);
    expect(reloaded.st.polarityField.maxWeightDrift).toBe(0);
    expect(reloaded.hist.length).toBe(4);
  });

  test("step() without frozen parentAnchors fails closed with FiaUnanchoredSessionError", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const err = await Effect.runPromise(
      Effect.flip(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.step(makeHappyStepInput("sess-unanchored"));
        }).pipe(Effect.provide(layer))
      )
    );

    expect(err).toBeInstanceOf(FiaUnanchoredSessionError);
    expect(err.code).toBe("UNANCHORED_FACTOR_GRAPH");
    if (err instanceof FiaUnanchoredSessionError) {
      expect(err.action).toBe("HARD_VETO");
      expect(err.score).toBe("-Infinity");
    }
  });

  test("modifying frozen ParentAnchor fails with FiaAnchorTamperError unless overrideReceiptSha provided", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const badReceiptAnchor: ParentAnchor = {
      anchorId: "parent:bad-receipt",
      kind: "contract",
      frozenAtTurn: 0,
      sha256: SHA_A,
      immutable: true,
      overrideReceiptSha: "not-a-sha256",
    };
    const badReceiptErr = await Effect.runPromise(
      Effect.flip(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.freezeAnchor("sess-bad-receipt", badReceiptAnchor, "swe");
        }).pipe(Effect.provide(layer))
      )
    );
    expect(badReceiptErr.code).toBe("SCHEMA_MISMATCH");

    const anchor1: ParentAnchor = {
      anchorId: "parent:contract",
      kind: "contract",
      frozenAtTurn: 0,
      sha256: SHA_A,
      immutable: true,
    };
    const tamper: ParentAnchor = {
      anchorId: "parent:contract",
      kind: "contract",
      frozenAtTurn: 2,
      sha256: SHA_B,
      immutable: true,
    };
    const legalOverride: ParentAnchor = {
      anchorId: "parent:contract",
      kind: "contract",
      frozenAtTurn: 3,
      sha256: SHA_B,
      immutable: true,
      overrideReceiptSha: SHA_OVERRIDE,
    };

    const tamperErr = await Effect.runPromise(
      Effect.flip(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          yield* planner.freezeAnchor("sess-tamper", anchor1, "swe");
          // Idempotent repeat with identical SHA passes
          yield* planner.freezeAnchor("sess-tamper", anchor1, "swe");
          return yield* planner.freezeAnchor("sess-tamper", tamper, "swe");
        }).pipe(Effect.provide(layer))
      )
    );

    expect(tamperErr).toBeInstanceOf(FiaAnchorTamperError);
    if (tamperErr instanceof FiaAnchorTamperError) {
      expect(tamperErr.expectedSha256).toBe(SHA_A);
      expect(tamperErr.attemptedSha256).toBe(SHA_B);
    }

    const overridden = await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        return yield* planner.freezeAnchor("sess-tamper", legalOverride, "swe");
      }).pipe(Effect.provide(layer))
    );
    expect(overridden.parentAnchors[0]!.sha256).toBe(SHA_B);
    expect(overridden.parentAnchors[0]!.overrideReceiptSha).toBe(SHA_OVERRIDE);
  });

  test("DecisionMatrix -Infinity hard veto dominates BEFORE scoring and solving", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const res = await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        yield* planner.freezeAnchor("sess-veto", {
          anchorId: "parent:baseline",
          kind: "baseline_sha",
          frozenAtTurn: 0,
          sha256: SHA_A,
          immutable: true,
        });
        const inp = makeHappyStepInput("sess-veto");
        return yield* planner.step({
          ...inp,
          hardVetoes: ["SELF_MIRROR_THEATER"],
          semanticScore: 0.99,
        });
      }).pipe(Effect.provide(layer))
    );

    expect(res.action).toBe("HARD_VETO");
    expect(res.decision.action).toBe("HARD_DENY");
    expect(res.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(res.decision.codes).toContain("SELF_MIRROR_THEATER");
    expect(res.factorSolution).toBeNull();
    expect(res.trajectory).toBeNull();
  });

  test("degenerate uniform axis variance routes to HARD_VETO (-Infinity)", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const res = await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        yield* planner.freezeAnchor("sess-var", {
          anchorId: "parent:baseline",
          kind: "baseline_sha",
          frozenAtTurn: 0,
          sha256: SHA_A,
          immutable: true,
        });
        const inp = makeHappyStepInput("sess-var");
        return yield* planner.step({
          ...inp,
          evidenceTensor: {
            axes: ["UNIFORM"],
            scales: ["s1", "s2"],
            cells: [
              { axis: "UNIFORM", scale: "s1", value: 0.85, valid: true, source: "clone" },
              { axis: "UNIFORM", scale: "s2", value: 0.85, valid: true, source: "clone" },
            ],
          },
          requiredSpreadAxes: ["UNIFORM"],
        });
      }).pipe(Effect.provide(layer))
    );

    expect(res.action).toBe("HARD_VETO");
    expect(res.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(res.decision.codes).toContain("DEGENERATE_AXIS_VARIANCE");
    expect(res.factorSolution).toBeNull();
  });

  test("CauchyFactorGraph preserves UnanchoredFactorGraphError on disconnected component", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const err = await Effect.runPromise(
      Effect.flip(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          yield* planner.freezeAnchor("sess-fg", {
            anchorId: "parent:baseline",
            kind: "baseline_sha",
            frozenAtTurn: 0,
            sha256: SHA_A,
            immutable: true,
          });
          const inp = makeHappyStepInput("sess-fg");
          return yield* planner.step({
            ...inp,
            nodeCount: 4,
            anchorConstraints: [{ node: 0, target: 1.0, weight: 2.0 }],
            pairwiseEdges: [
              { i: 0, j: 1, delta: 1.0, weight: 1.0 },
              { i: 2, j: 3, delta: 1.0, weight: 1.0 },
            ],
          });
        }).pipe(Effect.provide(layer))
      )
    );

    expect(err).toBeInstanceOf(UnanchoredFactorGraphError);
    expect(err.code).toBe("UNANCHORED_FACTOR_GRAPH");
  });

  test("FIC-AX-05 strict zero-epoch-decay (dw/depoch === 0) across 5 epochs & tamper detection", async () => {
    const originalWeight = 3.141592653589793;
    const layer = makeFiaPlannerLayer(dbPath);
    await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        yield* planner.freezeAnchor("sess-decay", {
          anchorId: "parent:wall",
          kind: "exit_wall",
          frozenAtTurn: 0,
          sha256: SHA_A,
          immutable: true,
        });
        yield* planner.addRepulsionWall("sess-decay", "w-pi", originalWeight, "zero decay law", 1.0);
        for (let i = 0; i < 5; i++) {
          const step = yield* planner.step(makeHappyStepInput("sess-decay"));
          expect(step.action).toBe("ESCALATE");
        }
      }).pipe(Effect.provide(layer))
    );

    const store = new FiaStateStore(dbPath);
    try {
      const state = store.loadState("sess-decay");
      expect(state.epoch).toBe(5);
      const wall = state.polarityField.forces.find((f) => f.id === "w-pi")!;
      expect(Math.abs(wall.weight - originalWeight)).toBe(0);
      expect(state.polarityField.maxWeightDrift).toBe(0);
    } finally {
      store.close();
    }

    // Negative control: simulate unauthorized epoch decay directly in SQLite
    const rawDb = new Database(dbPath);
    rawDb.exec("UPDATE polarity_forces SET weight = weight * 0.99 WHERE id = 'w-pi'");
    rawDb.close();

    const storeAfterTamper = new FiaStateStore(dbPath);
    try {
      expect(() => storeAfterTamper.loadState("sess-decay")).toThrow(FiaParityError);
    } finally {
      storeAfterTamper.close();
    }
  });

  test("F-02: loadState() detects out-of-band parent_anchors and dual-column polarity_forces tampering via state_sha256", async () => {
    const dbAnchorTamper = Path.join(tmpDir, "anchor_tamper.sqlite");
    const dbDualTamper = Path.join(tmpDir, "dual_tamper.sqlite");

    const layerA = makeFiaPlannerLayer(dbAnchorTamper);
    await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        yield* planner.freezeAnchor("tamper-a", {
          anchorId: "parent:sha",
          kind: "baseline_sha",
          frozenAtTurn: 0,
          sha256: SHA_A,
          immutable: true,
        });
      }).pipe(Effect.provide(layerA))
    );
    const rawA = new Database(dbAnchorTamper);
    rawA.exec(`UPDATE parent_anchors SET sha256 = '${"d".repeat(64)}' WHERE session_id = 'tamper-a'`);
    rawA.close();
    const checkA = new FiaStateStore(dbAnchorTamper);
    try {
      expect(() => checkA.loadState("tamper-a")).toThrow(FiaParityError);
    } finally {
      checkA.close();
    }

    const layerB = makeFiaPlannerLayer(dbDualTamper);
    await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        yield* planner.freezeAnchor("tamper-b", {
          anchorId: "parent:sha",
          kind: "baseline_sha",
          frozenAtTurn: 0,
          sha256: SHA_A,
          immutable: true,
        });
        yield* planner.addRepulsionWall("tamper-b", "w-dual", 2.5, "immutable", 1.0);
      }).pipe(Effect.provide(layerB))
    );
    const rawB = new Database(dbDualTamper);
    rawB.exec("UPDATE polarity_forces SET weight = 0.001, original_weight = 0.001 WHERE id = 'w-dual'");
    rawB.close();
    const checkB = new FiaStateStore(dbDualTamper);
    try {
      expect(() => checkB.loadState("tamper-b")).toThrow(FiaParityError);
      // BUG-0001 (fasb): mutators MUST reject tampered DB before any write (never re-seal!)
      expect(() =>
        checkB.addPolarityForce("tamper-b", "w-new", -1, 1.0, "must fail before reseal")
      ).toThrow(FiaParityError);
      expect(() =>
        checkB.freezeAnchor("tamper-b", {
          anchorId: "parent:second",
          kind: "contract",
          frozenAtTurn: 0,
          sha256: SHA_A,
          immutable: true,
        })
      ).toThrow(FiaParityError);
      expect(() =>
        checkB.recordStep({
          sessionId: "tamper-b",
          action: "ESCALATE",
          decision: { action: "ESCALATE", score: 0.5, codes: [], reason: "must fail" },
          factorSolution: null,
          trajectory: null,
        })
      ).toThrow(FiaParityError);
      // Still tampered after rejected mutations
      expect(() => checkB.loadState("tamper-b")).toThrow(FiaParityError);
    } finally {
      checkB.close();
    }
  });

  test("C1-FIA-01: required spread axis with validCount === 1 triggers HARD_VETO (-Infinity) DEGENERATE_AXIS_VARIANCE", async () => {
    const anchor: ParentAnchor = {
      anchorId: "parent:spread-gate",
      kind: "schema",
      frozenAtTurn: 0,
      sha256: SHA_A,
      immutable: true,
    };
    const layer = makeFiaPlannerLayer(dbPath);
    const singleCellInput: FiaStepInput = {
      ...makeHappyStepInput("sess-single-valid-spread"),
      evidenceTensor: {
        axes: ["SIG"],
        scales: ["z1", "z2"],
        cells: [
          { axis: "SIG", scale: "z1", value: 0.5, valid: true, source: "test" },
          { axis: "SIG", scale: "z2", value: null, valid: false, source: "masked" },
        ],
      },
      requiredSpreadAxes: ["SIG"],
    };

    const res = await Effect.runPromise(
      Effect.gen(function* () {
        const planner = yield* FiaPlannerService;
        yield* planner.freezeAnchor("sess-single-valid-spread", anchor, "generic");
        return yield* planner.step(singleCellInput);
      }).pipe(Effect.provide(layer))
    );

    expect(res.action).toBe("HARD_VETO");
    expect(res.decision.action).toBe("HARD_DENY");
    expect(res.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(res.decision.codes).toContain("DEGENERATE_AXIS_VARIANCE");
    expect(res.factorSolution).toBeNull();
    expect(res.trajectory).toBeNull();
  });
});
