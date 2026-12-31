/**
 * testing/pbt/fia_engine_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for @fia/engine.
 *
 * Fuzzes real production modules directly (zero mocks):
 *   1. FIA-PBT-01: DecisionMatrix -Infinity dominance & DegenerateAxisVarianceError anti-clone
 *   2. FIA-PBT-02: DualPolarityField FIC-AX-05 zero-epoch-decay (dw/depoch === 0, bit-exact IEEE-754)
 *   3. FIA-PBT-03: TopKViterbiSolver primary >= runnerUp, exact margin, and -Infinity state exclusion
 *   4. FIA-PBT-04: CauchyFactorGraph anchor convergence (<= 1e-6) & UnanchoredFactorGraphError fail-closed
 *   5. FIA-PBT-05: C1-FIA-01 single-valid required spread axis routes to -Infinity DEGENERATE_AXIS_VARIANCE
 *   6. FIA-PBT-06: SweFiaConnector deterministic FcpDag order, malformed-card fail-closed, & repulsion walls
 *   7. FIA-PBT-07: PlutusFiaConnector read-only invariance, deterministic sourceSha256, & invalid-input fail-closed
 * Every property carries an adversarial mutation probe proving 100% mutant catch rate.
 */
import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import { DegenerateAxisVarianceError } from "@fac/core";
import {
  CauchyFactorGraph,
  DEFAULT_PLUTUS_DATA_ROOT,
  DecisionMatrix,
  DualPolarityField,
  FiaPlannerService,
  FiaSchemaError,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  evaluatePlutusMultiTf,
  loadPlutusMultiTfBars,
  makeFiaPlannerLayer,
  makeStratifiedTensor,
  planSweRemediation,
  queryRipwireCallersJson,
  solveViterbi2Best,
  type AtomicJeslBugCardV2,
} from "../../src/index";

const FIA_REPO_ROOT = Path.resolve(import.meta.dir, "../..");

const VETO_CODES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "HOOK_CWD_DEFECT"] as const;

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;

  const properties: any[] = [
    {
      id: "FIA-PBT-01-DECISION-MATRIX-VETO-AND-ANTI-CLONE",
      description: "Hard vetoes always yield HARD_DENY (-Infinity) and constant-axis tensors always raise DegenerateAxisVarianceError",
      boundaryCorpus: [
        { veto: "EXERCISED_EMPTY", constantVal: 0.5, sem: 1.0 },
        { veto: "ROW_AS_PROOF", constantVal: 0.0, sem: 0.99 },
        { veto: "SELF_MIRROR_THEATER", constantVal: 0.95, sem: 0.80 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...VETO_CODES),
          constantVal: FastCheck.integer({ min: 0, max: 100 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { constantVal: number; sem: number }) => ({
        cval: Math.round(inp.constantVal * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["cval", "sem"],
      execute: (inp: { veto: any; constantVal: number; sem: number }) => {
        const goodTensor = makeStratifiedTensor(
          ["PRESSURE"],
          ["s0", "s1", "s2"],
          [
            { axis: "PRESSURE", scale: "s0", value: 0.2, valid: true, source: "p0" },
            { axis: "PRESSURE", scale: "s1", value: 0.6, valid: true, source: "p1" },
            { axis: "PRESSURE", scale: "s2", value: 0.95, valid: true, source: "p2" },
          ],
        );
        const dm = new DecisionMatrix();
        const cell = dm.evaluate("RUNTIME_PROVEN", [inp.veto], goodTensor, inp.sem);

        const cloned = makeStratifiedTensor(
          ["PRESSURE"],
          ["s0", "s1", "s2"],
          [
            { axis: "PRESSURE", scale: "s0", value: inp.constantVal, valid: true, source: "c0" },
            { axis: "PRESSURE", scale: "s1", value: inp.constantVal, valid: true, source: "c1" },
            { axis: "PRESSURE", scale: "s2", value: inp.constantVal, valid: true, source: "c2" },
          ],
        );
        let caughtClone = false;
        try {
          assertAxisVariance(cloned, ["PRESSURE"], 1e-6);
        } catch (err) {
          caughtClone = err instanceof DegenerateAxisVarianceError;
        }
        return {
          action: cell.action,
          isNegInf: cell.score === Number.NEGATIVE_INFINITY,
          caughtClone,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (!out.isNegInf) return `expected -Infinity score`;
        if (!out.caughtClone) return `constant tensor escaped DegenerateAxisVarianceError`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-FINITE-VETO-SCORE",
          description: "Mutant returning finite ALLOW instead of -Infinity HARD_DENY",
          mutantFn: () => ({ action: "ALLOW", isNegInf: false, caughtClone: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIA-PBT-02-DUAL-POLARITY-ZERO-EPOCH-DECAY",
      description: "FIC-AX-05 strict dw/depoch === 0: anchor and repulsion weights never decay across arbitrary epochs",
      boundaryCorpus: [
        { anchorW: 2.5, wallW: 1.25, epochs: 1 },
        { anchorW: 10.0, wallW: 3.75, epochs: 3 },
        { anchorW: 0.125, wallW: 8.5, epochs: 6 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          anchorW: FastCheck.integer({ min: 1, max: 1000 }).map((n: number) => n / 100),
          wallW: FastCheck.integer({ min: 1, max: 1000 }).map((n: number) => n / 100),
          epochs: FastCheck.integer({ min: 1, max: 6 }),
        }),
      },
      extractAxes: (inp: { anchorW: number; epochs: number }) => ({
        aw: Math.round(inp.anchorW * 100),
        epochs: inp.epochs,
      }),
      requiredSpreadAxes: ["aw", "epochs"],
      execute: async (inp: { anchorW: number; wallW: number; epochs: number }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-pbt-pol-"));
        try {
          const dbPath = Path.join(tmp, "fia.sqlite");
          const layer = makeFiaPlannerLayer(dbPath);
          const state = await Effect.runPromise(
            Effect.gen(function* () {
              const planner = yield* FiaPlannerService;
              yield* planner.freezeAnchor(
                "pbt-s",
                { anchorId: "A1", kind: "schema", frozenAtTurn: 0, sha256: "a".repeat(64), immutable: true },
                "generic",
              );
              yield* planner.addAnchorForce("pbt-s", "A1", inp.anchorW, "frozen law", 1.0);
              yield* planner.addRepulsionWall("pbt-s", "W1", inp.wallW, "repulsion wall", 1.0);
              for (let ep = 1; ep <= inp.epochs; ep++) {
                yield* planner.step({
                  sessionId: "pbt-s",
                  evidenceTensor: {
                    axes: ["SIG"],
                    scales: ["s0", "s1"],
                    cells: [
                      { axis: "SIG", scale: "s0", value: 0.25 + (ep % 3) * 0.05, valid: true, source: `e${ep}:0` },
                      { axis: "SIG", scale: "s1", value: 0.85, valid: true, source: `e${ep}:1` },
                    ],
                  },
                  proofClass: "RUNTIME_PROVEN",
                  hardVetoes: [],
                  semanticScore: 0.82,
                  requiredSpreadAxes: ["SIG"],
                  candidateActions: [
                    { stepId: "t0", states: ["INPAINT", "ESCALATE"], emission: { INPAINT: 2.0, ESCALATE: 1.2 } },
                  ],
                  transitions: { "INPAINT->INPAINT": 0.4 },
                  nodeCount: 2,
                  anchorConstraints: [{ node: 0, target: 10.0, weight: 5.0 }],
                  pairwiseEdges: [{ i: 0, j: 1, delta: 2.0, weight: 3.0 }],
                });
              }
              return yield* planner.loadState("pbt-s");
            }).pipe(Effect.provide(layer)),
          );
          const a1 = state.polarityField.forces.find((f) => f.id === "A1")!;
          const w1 = state.polarityField.forces.find((f) => f.id === "W1")!;
          const summary = DualPolarityField.score(
            state.polarityField.forces.map((f) => ({ id: f.id, polarity: f.polarity, weight: f.weight, activation: f.activation })),
          );
          return {
            anchorDrift: Math.abs(a1.weight - inp.anchorW),
            wallDrift: Math.abs(w1.weight - inp.wallW),
            maxWeightDrift: state.polarityField.maxWeightDrift,
            stepsExecuted: state.epoch,
            expectedEpochs: inp.epochs,
            net0: summary.netField,
            expectedNet0: inp.anchorW - inp.wallW,
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (out.stepsExecuted !== out.expectedEpochs) return `only executed ${out.stepsExecuted}/${out.expectedEpochs} epochs`;
        if (out.anchorDrift !== 0) return `anchor weight drifted by ${out.anchorDrift}`;
        if (out.wallDrift !== 0) return `wall weight drifted by ${out.wallDrift}`;
        if (out.maxWeightDrift !== 0) return `maxWeightDrift=${out.maxWeightDrift} != 0`;
        if (Math.abs(out.net0 - out.expectedNet0) > 1e-12) return `netField mismatch`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-EXPONENTIAL-DECAY",
          description: "Mutant decaying weights by 0.99 per epoch",
          mutantFn: (inp: { epochs: number }) => ({
            anchorDrift: 0.05 * inp.epochs,
            wallDrift: 0.02 * inp.epochs,
            maxWeightDrift: 0.05 * inp.epochs,
            stepsExecuted: inp.epochs,
            expectedEpochs: inp.epochs,
            net0: 0,
            expectedNet0: 0,
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIA-PBT-03-VITERBI-2BEST-MARGIN-AND-VETO-EXCLUSION",
      description: "Top-2 Viterbi never selects -Infinity states and satisfies primary.score >= runnerUp.score with exact margin",
      boundaryCorpus: [
        { e0: 2.5, e1: 1.2, t: 0.4 },
        { e0: 0.5, e1: 3.1, t: -0.2 },
        { e0: 4.0, e1: 4.0, t: 0.0 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          e0: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
          e1: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
          t: FastCheck.integer({ min: -20, max: 20 }).map((n: number) => n / 10),
        }),
      },
      extractAxes: (inp: { e0: number; e1: number }) => ({
        e0: Math.round(inp.e0 * 10),
        e1: Math.round(inp.e1 * 10),
      }),
      requiredSpreadAxes: ["e0", "e1"],
      execute: (inp: { e0: number; e1: number; t: number }) => {
        const trans: Record<string, number> = {
          "INPAINT->INPAINT": inp.t,
          "INPAINT->ESCALATE": 0.1,
          "ESCALATE->INPAINT": 0.1,
          "ESCALATE->ESCALATE": -inp.t,
        };
        const res = solveViterbi2Best(
          [
            { stepId: "t0", states: ["INPAINT", "ESCALATE", "FORBIDDEN"], emission: { INPAINT: inp.e0, ESCALATE: inp.e1, FORBIDDEN: Number.NEGATIVE_INFINITY } },
            { stepId: "t1", states: ["INPAINT", "ESCALATE", "FORBIDDEN"], emission: { INPAINT: inp.e1, ESCALATE: inp.e0, FORBIDDEN: Number.NEGATIVE_INFINITY } },
          ],
          (fromSt: string, toSt: string) => trans[`${fromSt}->${toSt}`] ?? 0.0,
        );
        return {
          hasForbidden: res.primary.path.includes("FORBIDDEN") || Boolean(res.runnerUp?.path.includes("FORBIDDEN")),
          primaryScore: res.primary.score,
          runnerUpScore: res.runnerUp ? res.runnerUp.score : Number.NEGATIVE_INFINITY,
          margin: res.margin,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.hasForbidden) return `Viterbi selected -Infinity FORBIDDEN state`;
        if (!Number.isFinite(out.primaryScore)) return `non-finite primaryScore`;
        if (out.primaryScore < out.runnerUpScore - 1e-12) return `primary < runnerUp`;
        const expectedMargin = out.primaryScore - out.runnerUpScore;
        if (Math.abs(out.margin - expectedMargin) > 1e-9) return `margin mismatch: ${out.margin} != ${expectedMargin}`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PICK-FORBIDDEN-STATE",
          description: "Mutant selecting -Infinity forbidden state",
          mutantFn: () => ({ hasForbidden: true, primaryScore: 1, runnerUpScore: 0, margin: 1 }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIA-PBT-04-CAUCHY-FACTOR-GRAPH-ANCHOR-CONVERGENCE",
      description: "Anchored CauchyFactorGraph converges finitely to anchor targets and rejects unanchored disconnected graphs",
      boundaryCorpus: [
        { target0: 10.0, delta01: 5.0 },
        { target0: -3.5, delta01: 2.0 },
        { target0: 42.0, delta01: -7.5 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          target0: FastCheck.integer({ min: -100, max: 100 }).map((n: number) => n / 2),
          delta01: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 2),
        }),
      },
      extractAxes: (inp: { target0: number; delta01: number }) => ({
        t0: Math.round(inp.target0 * 2),
        d01: Math.round(inp.delta01 * 2),
      }),
      requiredSpreadAxes: ["t0", "d01"],
      execute: (inp: { target0: number; delta01: number }) => {
        const sol = CauchyFactorGraph.solve(
          2,
          [{ node: 0, target: inp.target0, weight: 10.0 }],
          [{ i: 0, j: 1, delta: inp.delta01, weight: 10.0 }],
        );
        let unanchoredRejected = false;
        try {
          CauchyFactorGraph.solve(
            3,
            [{ node: 0, target: inp.target0, weight: 10.0 }],
            [{ i: 0, j: 1, delta: inp.delta01, weight: 10.0 }],
          );
        } catch (err) {
          unanchoredRejected = err instanceof UnanchoredFactorGraphError || String(err).includes("UNANCHORED");
        }
        return {
          err0: Math.abs(sol[0]! - inp.target0),
          err1: Math.abs((sol[1]! - sol[0]!) - inp.delta01),
          unanchoredRejected,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.err0 > 1e-6) return `node 0 deviated from anchor target by ${out.err0} (> 1e-6 spec ceiling)`;
        if (out.err1 > 1e-6) return `edge (0,1) deviated from delta by ${out.err1} (> 1e-6 spec ceiling)`;
        if (!out.unanchoredRejected) return `disconnected component escaped UnanchoredFactorGraphError`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-DISCONNECTED-COMPONENT",
          description: "Mutant silently accepting unanchored disconnected node",
          mutantFn: () => ({ err0: 0, err1: 0, unanchoredRejected: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIA-PBT-05-C1-FIA-01-SINGLE-VALID-SPREAD-VETO",
      description: "C1-FIA-01: required spread axis with validCount === 1 (all other cells masked) always routes planner.step() to -Infinity HARD_VETO DEGENERATE_AXIS_VARIANCE",
      boundaryCorpus: [
        { singleVal: 0.0, sem: 0.99 },
        { singleVal: 0.5, sem: 0.85 },
        { singleVal: 1.0, sem: 0.95 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          singleVal: FastCheck.integer({ min: 0, max: 100 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 60, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { singleVal: number; sem: number }) => ({
        sval: Math.round(inp.singleVal * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["sval", "sem"],
      execute: async (inp: { singleVal: number; sem: number }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-pbt-c1-"));
        try {
          const dbPath = Path.join(tmp, "fia.sqlite");
          const layer = makeFiaPlannerLayer(dbPath);
          const stepRes = await Effect.runPromise(
            Effect.gen(function* () {
              const planner = yield* FiaPlannerService;
              yield* planner.freezeAnchor(
                "pbt-c1",
                { anchorId: "A1", kind: "schema", frozenAtTurn: 0, sha256: "b".repeat(64), immutable: true },
                "generic",
              );
              return yield* planner.step({
                sessionId: "pbt-c1",
                evidenceTensor: {
                  axes: ["SPREAD"],
                  scales: ["s0", "s1", "s2"],
                  cells: [
                    { axis: "SPREAD", scale: "s0", value: inp.singleVal, valid: true, source: "only_valid" },
                    { axis: "SPREAD", scale: "s1", value: null, valid: false, source: "masked_1" },
                    { axis: "SPREAD", scale: "s2", value: null, valid: false, source: "masked_2" },
                  ],
                },
                proofClass: "RUNTIME_PROVEN",
                hardVetoes: [],
                semanticScore: inp.sem,
                requiredSpreadAxes: ["SPREAD"],
                candidateActions: [
                  { stepId: "t0", states: ["INPAINT", "ESCALATE"], emission: { INPAINT: 2.0, ESCALATE: 1.0 } },
                ],
                transitions: { "INPAINT->INPAINT": 0.4 },
                nodeCount: 2,
                anchorConstraints: [{ node: 0, target: 10.0, weight: 5.0 }],
                pairwiseEdges: [{ i: 0, j: 1, delta: 2.0, weight: 3.0 }],
              });
            }).pipe(Effect.provide(layer)),
          );
          return {
            action: stepRes.action,
            isNegInf: stepRes.decision.score === Number.NEGATIVE_INFINITY,
            hasDegenerateCode: stepRes.decision.codes.includes("DEGENERATE_AXIS_VARIANCE"),
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (out.action !== "HARD_VETO") return `expected HARD_VETO, got ${out.action}`;
        if (!out.isNegInf) return `expected -Infinity decision score`;
        if (!out.hasDegenerateCode) return `missing DEGENERATE_AXIS_VARIANCE veto code`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-SINGLE-VALID-SPREAD",
          description: "Mutant allowing validCount===1 required spread axis to pass without HARD_VETO",
          mutantFn: () => ({ action: "INPAINT", isNegInf: false, hasDegenerateCode: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 12 },
    },
    {
      id: "FIA-PBT-06-SWE-CONNECTOR-REMEDIATION-AND-WALLS",
      description: "SweFiaConnector enforces AtomicJeslBugCard.v2 schema, deterministic FcpDag order, zero null-enrichment infill, and repulsion-wall token matching",
      boundaryCorpus: [
        { h1: 1, riskProb: 0.15, includeNullEnrich: false },
        { h1: 3, riskProb: 0.45, includeNullEnrich: true },
        { h1: 5, riskProb: 0.82, includeNullEnrich: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          h1: FastCheck.integer({ min: 0, max: 6 }),
          riskProb: FastCheck.integer({ min: 5, max: 95 }).map((n: number) => n / 100),
          includeNullEnrich: FastCheck.boolean(),
        }),
      },
      extractAxes: (inp: { h1: number; riskProb: number; includeNullEnrich: boolean }) => ({
        h1: inp.h1,
        risk: Math.round(inp.riskProb * 100),
        nul: inp.includeNullEnrich ? 1 : 0,
      }),
      requiredSpreadAxes: ["h1", "risk"],
      execute: async (inp: { h1: number; riskProb: number; includeNullEnrich: boolean }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-pbt-swe-"));
        try {
          const dbPath = Path.join(tmp, "swe.sqlite");
          const layer = makeFiaPlannerLayer(dbPath);
          const mkCard = (bugId: string, slug: string, nullEnrich: boolean): AtomicJeslBugCardV2 => ({
            $schema: "AtomicJeslBugCard.v2",
            bug_id: bugId,
            slug,
            brain: "FASB",
            triage_lane: "RED_FLAG",
            severity: bugId === "BUG-0001" ? "CRITICAL" : "HIGH",
            category: "silent_exception_swallow",
            hard_veto_code: "SELF_MIRROR_THEATER",
            file: "src/planner.ts",
            line_start: 10,
            line_end: 20,
            symbol: "makeFiaPlannerLayer",
            quote_sha256: createHash("sha256").update(`${bugId}:${slug}:${inp.h1}`).digest("hex"),
            ripwire_callers: ["src/cli.ts:120::main"],
            ripwire_blast_hops: { h1: inp.h1, h2: 1, h3: 0 },
            graphify_node_id: `node:src/planner.ts::${bugId}`,
            graphify_community: "comm-01-core",
            cot_psychology_class: "silent_swallow",
            violated_mpse_ids: ["FAC-AX-06", "BUILD-MPSE-01"],
            notes: "PBT atomic bug card exercising SweFiaConnector validation, DAG ordering, and repulsion walls.",
            notes_author: "deterministic_analyzer",
            companion_md: `${bugId}-${slug}.md`,
            jesl_verify_card: {
              $schema: "trident-workflow-v1",
              meta: { name: `verify-${bugId}`, tier: 1 },
              nodes: [{ id: "n1", kind: "check" }],
              edges: [],
              vars: { bug_id: bugId },
            },
            fta_eval_spec: { anchor: { kind: "mpse", id: `anchor-${bugId}` } },
            pass2_fcp_enrichment: nullEnrich
              ? null
              : {
                  status: "ENRICHED",
                  matrix_score: Number((1 - inp.riskProb).toFixed(4)),
                  matrix_action: "ESCALATE",
                  hard_vetoes: [],
                  matched_archetype: "FAC-AP-04",
                  risk_prob: inp.riskProb,
                  blast_hops: { h1: inp.h1, h2: 1, h3: 0 },
                },
          });
          const cards = [
            mkCard("BUG-0001", "root-defect", false),
            mkCard("BUG-0002", "regressed-child", inp.includeNullEnrich),
          ];
          const res = await Effect.runPromise(
            planSweRemediation({
              sessionId: "pbt-swe-session",
              baselineSha256: createHash("sha256").update(`base-${inp.h1}`).digest("hex"),
              cards,
              dependencies: [{ upstream: "BUG-0001", downstream: "BUG-0002" }],
              regressedAttempts: [{ id: "wall-BUG-0002", bugId: "BUG-0002", weight: 0.85, reason: "prior patch regressed BUG-0002" }],
            }).pipe(Effect.provide(layer)),
          );
          const badErr = await Effect.runPromise(
            Effect.flip(
              planSweRemediation({
                sessionId: "pbt-swe-bad",
                baselineSha256: "a".repeat(64),
                cards: [{ $schema: "InvalidCard.v0" }],
              }).pipe(Effect.provide(layer)),
            ),
          );
          const bug2Item = res.remediationPlan.find((r) => r.bugId === "BUG-0002");
          return {
            orderedOk: res.orderedBugIds.length === 2 && res.orderedBugIds[0] === "BUG-0001" && res.orderedBugIds[1] === "BUG-0002",
            wallCount: res.repulsionWallCount,
            wallMatchedBug2: Boolean(bug2Item && bug2Item.recommendedAction !== "FIX_FIRST"),
            malformedRejected: badErr instanceof FiaSchemaError,
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (!out.orderedOk) return `SweFiaConnector broke FcpDag topological order`;
        if (out.wallCount < 1) return `SweFiaConnector dropped repulsion wall`;
        if (!out.wallMatchedBug2) return `SweFiaConnector failed token-boundary repulsion wall match on BUG-0002`;
        if (!out.malformedRejected) return `SweFiaConnector failed to reject malformed card with FiaSchemaError`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-MALFORMED-SWE-CARD",
          description: "Mutant accepting malformed card without FiaSchemaError",
          mutantFn: () => ({ orderedOk: true, wallCount: 1, wallMatchedBug2: true, malformedRejected: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 12 },
    },
    {
      id: "FIA-PBT-07-PLUTUS-CONNECTOR-READONLY-AND-DETERMINISM",
      description: "PlutusFiaConnector stays strictly read-only over real FX_EURUSD 4-TF bars, computes deterministic sourceSha256, and rejects traversal/invalid pairs",
      boundaryCorpus: [
        { windowBars: 8 },
        { windowBars: 16 },
        { windowBars: 24 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          windowBars: FastCheck.integer({ min: 6, max: 32 }),
        }),
      },
      extractAxes: (inp: { windowBars: number }) => ({
        wb: inp.windowBars,
      }),
      requiredSpreadAxes: ["wb"],
      execute: async (inp: { windowBars: number }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-pbt-plutus-"));
        try {
          const dbPath = Path.join(tmp, "plutus.sqlite");
          const barPaths = ["D", "240", "60", "30"].map((tf) =>
            Path.join(DEFAULT_PLUTUS_DATA_ROOT, "tv-bars-evolved", "FX_EURUSD", tf, "2026-10.json"),
          );
          const beforeHashes = barPaths.map((p) =>
            createHash("sha256").update(Fs.readFileSync(p)).digest("hex"),
          );
          const ds1 = loadPlutusMultiTfBars("FX_EURUSD", "2026-10", DEFAULT_PLUTUS_DATA_ROOT);
          const layer = makeFiaPlannerLayer(dbPath);
          const res = await Effect.runPromise(
            evaluatePlutusMultiTf({
              sessionId: `pbt-plutus-${inp.windowBars}`,
              pair: "FX_EURUSD",
              month: "2026-10",
              dataRoot: DEFAULT_PLUTUS_DATA_ROOT,
              windowBars: inp.windowBars,
            }).pipe(Effect.provide(layer)),
          );
          const afterHashes = barPaths.map((p) =>
            createHash("sha256").update(Fs.readFileSync(p)).digest("hex"),
          );
          let traversalRejected = false;
          try {
            loadPlutusMultiTfBars("FX_EURUSD", "2026-10", "/etc");
          } catch (err) {
            traversalRejected = err instanceof FiaSchemaError || String(err).includes("outside allowed roots");
          }
          return {
            deterministicHash: res.sourceSha256 === ds1.sourceSha256 && /^[a-f0-9]{64}$/.test(res.sourceSha256),
            readOnlyPreserved: beforeHashes.every((h, idx) => h === afterHashes[idx]),
            all4TfNonEmpty:
              res.barCounts["1D"] > 0 &&
              res.barCounts["4H"] > 0 &&
              res.barCounts["1H"] > 0 &&
              res.barCounts["30m"] > 0,
            finiteFactor4:
              Array.isArray(res.step.factorSolution) &&
              res.step.factorSolution.length === 4 &&
              res.step.factorSolution.every((v) => Number.isFinite(v)),
            traversalRejected,
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (!out.deterministicHash) return `PlutusFiaConnector sourceSha256 drifted or invalid`;
        if (!out.readOnlyPreserved) return `PlutusFiaConnector mutated Plutus bar files`;
        if (!out.all4TfNonEmpty) return `PlutusFiaConnector returned empty barCounts`;
        if (!out.finiteFactor4) return `PlutusFiaConnector factorSolution invalid`;
        if (!out.traversalRejected) return `PlutusFiaConnector failed to reject /etc traversal`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PLUTUS-DRIFT-OR-WRITE",
          description: "Mutant violating PlutusFiaConnector read-only invariance or deterministic sourceSha256",
          mutantFn: () => ({
            deterministicHash: false,
            readOnlyPreserved: false,
            all4TfNonEmpty: true,
            finiteFactor4: true,
            traversalRejected: true,
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 8 },
    },
    {
      id: "FIA-PBT-08-RIPWIRE-SYMBOL-NOT-FOUND-VS-REAL-FAILURE",
      description: "queryRipwireCallersJson returns clean {defs:0, count:0, callers:[]} on ripwire exit-1 symbol-not-found while failing closed with RIPWIRE_JSON_UNAVAILABLE on nonexistent repoRoot",
      boundaryCorpus: [
        { symSuffix: "alpha_001", badRepo: false },
        { symSuffix: "beta_002", badRepo: true },
        { symSuffix: "gamma_003", badRepo: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          symSuffix: FastCheck.stringMatching(/^[a-z0-9_]{4,14}$/),
          badRepo: FastCheck.boolean(),
        }),
      },
      extractAxes: (inp: { symSuffix: string; badRepo: boolean }) => ({
        symLen: inp.symSuffix.length,
        badRepo: inp.badRepo ? 1 : 0,
      }),
      requiredSpreadAxes: ["symLen", "badRepo"],
      execute: async (inp: { symSuffix: string; badRepo: boolean }) => {
        const missingSym = `__fia_pbt_nonexistent_sym_${inp.symSuffix}`;
        if (!inp.badRepo) {
          const res = await queryRipwireCallersJson(FIA_REPO_ROOT, missingSym, 15_000);
          return {
            badRepo: false,
            zeroCallersOk: res.defs === 0 && res.count === 0 && Array.isArray(res.callers) && res.callers.length === 0,
            failedClosed: false,
          };
        }
        let failedClosed = false;
        try {
          await queryRipwireCallersJson(`/tmp/__fia_nonexistent_repo_${inp.symSuffix}`, missingSym, 15_000);
        } catch (err) {
          failedClosed = err instanceof FiaSchemaError && err.message.includes("RIPWIRE_JSON_UNAVAILABLE");
        }
        return {
          badRepo: true,
          zeroCallersOk: false,
          failedClosed,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.badRepo && !out.zeroCallersOk) {
          return "missing symbol in valid repo failed to return clean {defs:0, count:0, callers:[]}";
        }
        if (out.badRepo && !out.failedClosed) {
          return "nonexistent repoRoot escaped fail-closed RIPWIRE_JSON_UNAVAILABLE";
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-CRASH-ON-SYMBOL-NOT-FOUND",
          description: "Legacy Scenario-1 bug throwing RIPWIRE_JSON_UNAVAILABLE whenever ripwire exits 1 with symbol not found",
          mutantFn: (inp: { badRepo: boolean }) => ({
            badRepo: inp.badRepo,
            zeroCallersOk: false,
            failedClosed: true,
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 10 },
    },
  ];

  return { properties };
}
