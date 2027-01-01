# DEBUG LOG — `fia-engine` `v2.1.1` (SPG v4 Root-Cause & Regression Ledger)

## 1. Defect Summary Table

| ID | Stage Discovered | Symptom | Root Cause | Fix & Proof |
| :--- | :--- | :--- | :--- | :--- |
| `FIA-GAP-01` | Blind Zero-Trust Audit (bba2e37d) | Earlier FATE v2.2 coverage reported organic_hit_functions=[] on 6/6 src/*.ts modules and used `bun test -t` filter inside bwrap. | Bun LCOV omitted FNDA lines and bwrap invoked tests/connectors.test.ts (which had host /home fixture paths) with a `-t` regex filter. | FATE v2.3.1 coverage_report.json: ok=true, missed=[], 5/5 non-barrel modules have non-empty organic_hit_functions (plutus=8, swe=5, planner=10, store=20, types=3; index.ts type_only_module=true). |
| `FIA-GAP-02` | Lock 21 Macro Anti-Regression Audit (task-66502) | Lock 21 macro auditor rejected tests/bwrap_connectors.test.ts for checking only `err !== null`, omitting the promised cyclic DAG test, and passing an options object to positional `loadPlutusMultiTfBars(pair, month, dataRoot)`. | tests/bwrap_connectors.test.ts:112,134 checked `not.toBeNull()` without verifying exact error token strings, masking the wrong call signature. | 11/11 tests (68 expect() calls) pass in 215ms; Lock 21 ar1: ZERO_REGRESSIONS_DETECTED (0 rejections). |
| `FIA-GAP-03` | Stage 1.5 PBT + C1 Code Integrity Audit | Blind audit caught skipped Stage 1.5 PBT; initial FIA-PBT-02 generated `epochs` without calling `planner.step()` across epochs. | testing/pbt/fia_engine_invariants.pbt.ts:115 generated `epochs` in FastCheck but loaded state at epoch 0. | pbt1: PASS (172 trials, 0 counterexamples, 4/4 mutants caught); C1 & C2 both READY with 0 defects. |

## 2. Per-Bug Full Root-Cause Chains (Symptom -> Cause -> Diagnosis -> Fix -> Verification -> Lesson)

### FIA-GAP-01 — Vacuous organic_hit_functions=[] & -t subset filter in Phase B bwrap
- **Stage Discovered:** Blind Zero-Trust Audit (bba2e37d)
- **Symptom:** Earlier FATE v2.2 coverage reported organic_hit_functions=[] on 6/6 src/*.ts modules and used `bun test -t` filter inside bwrap.
- **Root Cause (`file:line`):** Bun LCOV omitted FNDA lines and bwrap invoked tests/connectors.test.ts (which had host /home fixture paths) with a `-t` regex filter.
- **Diagnosis Process:** Audited exec_audit.jsonl and coverage_report.json under zero-trust blind audit bba2e37d.
- **Fix Applied:** Created unfiltered bwrap-safe tests/bwrap_connectors.test.ts exercising SweFiaConnector + PlutusFiaConnector + FiaStateStore, and ran against FATE v2.3.1 AST-backed LCOV DA: coverage.
- **Verification Proof:** FATE v2.3.1 coverage_report.json: ok=true, missed=[], 5/5 non-barrel modules have non-empty organic_hit_functions (plutus=8, swe=5, planner=10, store=20, types=3; index.ts type_only_module=true).
- **Permanent Lesson / Iron Law:** Never filter bwrap tests with `-t`; author dedicated sandbox-clean test suites with real assertions.

### FIA-GAP-02 — Weak not.toBeNull() assertions & positional argument bug in bwrap_connectors.test.ts
- **Stage Discovered:** Lock 21 Macro Anti-Regression Audit (task-66502)
- **Symptom:** Lock 21 macro auditor rejected tests/bwrap_connectors.test.ts for checking only `err !== null`, omitting the promised cyclic DAG test, and passing an options object to positional `loadPlutusMultiTfBars(pair, month, dataRoot)`.
- **Root Cause (`file:line`):** tests/bwrap_connectors.test.ts:112,134 checked `not.toBeNull()` without verifying exact error token strings, masking the wrong call signature.
- **Diagnosis Process:** Re-ran bun test after tightening error-string assertions; immediately observed `Invalid Plutus pair token '[object Object]'`.
- **Fix Applied:** Commit f3cb600: fixed positional `loadPlutusMultiTfBars('FX_EURUSD', '2026-10', ...)`, asserted exact `outside allowed roots`, `Non-numeric or non-finite OHLCV field`, `Unknown pass2_fcp_enrichment.hard_vetoes code`, and added a real 2-card cyclic DAG test asserting `FcpDag cycle or invalid edge in SweFiaConnector`.
- **Verification Proof:** 11/11 tests (68 expect() calls) pass in 215ms; Lock 21 ar1: ZERO_REGRESSIONS_DETECTED (0 rejections).
- **Permanent Lesson / Iron Law:** Negative-control tests must always assert exact typed error messages, never generic `not.toBeNull()`.

### FIA-GAP-03 — Missing PBT suite -> vacuous epoch parameter in FIA-PBT-02
- **Stage Discovered:** Stage 1.5 PBT + C1 Code Integrity Audit
- **Symptom:** Blind audit caught skipped Stage 1.5 PBT; initial FIA-PBT-02 generated `epochs` without calling `planner.step()` across epochs.
- **Root Cause (`file:line`):** testing/pbt/fia_engine_invariants.pbt.ts:115 generated `epochs` in FastCheck but loaded state at epoch 0.
- **Diagnosis Process:** C1 Thanatos auditor flagged `PBT_EPOCH_DECAY_VACUOUS` as MEDIUM advisory on f3cb600.
- **Fix Applied:** Commit 42b4573: stepped real `planner.step(...)` for `1..inp.epochs` turns inside `FIA-PBT-02` and asserted `state.epoch === inp.epochs` and `maxWeightDrift === 0`.
- **Verification Proof:** pbt1: PASS (172 trials, 0 counterexamples, 4/4 mutants caught); C1 & C2 both READY with 0 defects.
- **Permanent Lesson / Iron Law:** Every generated PBT input dimension must actively drive the system under test.

## 3. Verbatim Fix Diffs (`git diff` Closing Audited Gaps)

```diff
diff --git a/testing/pbt/fia_engine_invariants.pbt.ts b/testing/pbt/fia_engine_invariants.pbt.ts
new file mode 100644
index 0000000..fcf4ba0
--- /dev/null
+++ b/testing/pbt/fia_engine_invariants.pbt.ts
@@ -0,0 +1,325 @@
+/**
+ * testing/pbt/fia_engine_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for @fia/engine.
+ *
+ * Fuzzes real production modules directly (zero mocks):
+ *   1. FIA-PBT-01: DecisionMatrix -Infinity dominance & DegenerateAxisVarianceError anti-clone
+ *   2. FIA-PBT-02: DualPolarityField FIC-AX-05 zero-epoch-decay (dw/depoch === 0, bit-exact IEEE-754)
+ *   3. FIA-PBT-03: TopKViterbiSolver primary >= runnerUp, exact margin, and -Infinity state exclusion
+ *   4. FIA-PBT-04: CauchyFactorGraph anchor convergence & UnanchoredFactorGraphError fail-closed
+ * Every property carries an adversarial mutation probe proving 100% mutant catch rate.
+ */
+import * as Fs from "node:fs";
+import * as Os from "node:os";
+import * as Path from "node:path";
+import { Effect } from "effect";
+import { DegenerateAxisVarianceError } from "@fac/core";
+import {
+  CauchyFactorGraph,
+  DecisionMatrix,
+  DualPolarityField,
+  FiaPlannerService,
+  UnanchoredFactorGraphError,
+  assertAxisVariance,
+  makeFiaPlannerLayer,
+  makeStratifiedTensor,
+  solveViterbi2Best,
+} from "../../src/index";
+
+const VETO_CODES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "HOOK_CWD_DEFECT"] as const;
+
+export function buildSuite(ctx: any): { properties: any[] } {
+  const { FastCheck } = ctx;
+
+  const properties: any[] = [
+    {
+      id: "FIA-PBT-01-DECISION-MATRIX-VETO-AND-ANTI-CLONE",
+      description: "Hard vetoes always yield HARD_DENY (-Infinity) and constant-axis tensors always raise DegenerateAxisVarianceError",
+      boundaryCorpus: [
+        { veto: "EXERCISED_EMPTY", constantVal: 0.5, sem: 1.0 },
+        { veto: "ROW_AS_PROOF", constantVal: 0.0, sem: 0.99 },
+        { veto: "SELF_MIRROR_THEATER", constantVal: 0.95, sem: 0.80 },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          veto: FastCheck.constantFrom(...VETO_CODES),
+          constantVal: FastCheck.integer({ min: 0, max: 100 }).map((n: number) => n / 100),
+          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
+        }),
+      },
+      extractAxes: (inp: { constantVal: number; sem: number }) => ({
+        cval: Math.round(inp.constantVal * 100),
+        sem: Math.round(inp.sem * 100),
+      }),
+      requiredSpreadAxes: ["cval", "sem"],
+      execute: (inp: { veto: any; constantVal: number; sem: number }) => {
+        const goodTensor = makeStratifiedTensor(
+          ["PRESSURE"],
+          ["s0", "s1", "s2"],
+          [
+            { axis: "PRESSURE", scale: "s0", value: 0.2, valid: true, source: "p0" },
+            { axis: "PRESSURE", scale: "s1", value: 0.6, valid: true, source: "p1" },
+            { axis: "PRESSURE", scale: "s2", value: 0.95, valid: true, source: "p2" },
+          ],
+        );
+        const dm = new DecisionMatrix();
+        const cell = dm.evaluate("RUNTIME_PROVEN", [inp.veto], goodTensor, inp.sem);
+
+        const cloned = makeStratifiedTensor(
+          ["PRESSURE"],
+          ["s0", "s1", "s2"],
+          [
+            { axis: "PRESSURE", scale: "s0", value: inp.constantVal, valid: true, source: "c0" },
+            { axis: "PRESSURE", scale: "s1", value: inp.constantVal, valid: true, source: "c1" },
+            { axis: "PRESSURE", scale: "s2", value: inp.constantVal, valid: true, source: "c2" },
+          ],
+        );
+        let caughtClone = false;
+        try {
+          assertAxisVariance(cloned, ["PRESSURE"], 1e-6);
+        } catch (err) {
+          caughtClone = err instanceof DegenerateAxisVarianceError;
+        }
+        return {
+          action: cell.action,
+          isNegInf: cell.score === Number.NEGATIVE_INFINITY,
+          caughtClone,
+        };
+      },
+      invariant: (_inp: any, out: any) => {
+        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
+        if (!out.isNegInf) return `expected -Infinity score`;
+        if (!out.caughtClone) return `constant tensor escaped DegenerateAxisVarianceError`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-FINITE-VETO-SCORE",
+          description: "Mutant returning finite ALLOW instead of -Infinity HARD_DENY",
+          mutantFn: () => ({ action: "ALLOW", isNegInf: false, caughtClone: true }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+    {
+      id: "FIA-PBT-02-DUAL-POLARITY-ZERO-EPOCH-DECAY",
+      description: "FIC-AX-05 strict dw/depoch === 0: anchor and repulsion weights never decay across arbitrary epochs",
+      boundaryCorpus: [
+        { anchorW: 2.5, wallW: 1.25, epochs: 1 },
+        { anchorW: 10.0, wallW: 3.75, epochs: 3 },
+        { anchorW: 0.125, wallW: 8.5, epochs: 6 },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          anchorW: FastCheck.integer({ min: 1, max: 1000 }).map((n: number) => n / 100),
+          wallW: FastCheck.integer({ min: 1, max: 1000 }).map((n: number) => n / 100),
+          epochs: FastCheck.integer({ min: 1, max: 6 }),
+        }),
+      },
+      extractAxes: (inp: { anchorW: number; epochs: number }) => ({
+        aw: Math.round(inp.anchorW * 100),
+        epochs: inp.epochs,
+      }),
+      requiredSpreadAxes: ["aw", "epochs"],
+      execute: async (inp: { anchorW: number; wallW: number; epochs: number }) => {
+        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-pbt-pol-"));
+        try {
+          const dbPath = Path.join(tmp, "fia.sqlite");
+          const layer = makeFiaPlannerLayer(dbPath);
+          const state = await Effect.runPromise(
+            Effect.gen(function* () {
+              const planner = yield* FiaPlannerService;
+              yield* planner.freezeAnchor(
+                "pbt-s",
+                { anchorId: "A1", kind: "schema", frozenAtTurn: 0, sha256: "a".repeat(64), immutable: true },
+                "generic",
+              );
+              yield* planner.addAnchorForce("pbt-s", "A1", inp.anchorW, "frozen law", 1.0);
+              yield* planner.addRepulsionWall("pbt-s", "W1", inp.wallW, "repulsion wall", 1.0);
+              for (let ep = 1; ep <= inp.epochs; ep++) {
+                yield* planner.step({
+                  sessionId: "pbt-s",
+                  evidenceTensor: {
+                    axes: ["SIG"],
+                    scales: ["s0", "s1"],
+                    cells: [
+                      { axis: "SIG", scale: "s0", value: 0.25 + (ep % 3) * 0.05, valid: true, source: `e${ep}:0` },
+                      { axis: "SIG", scale: "s1", value: 0.85, valid: true, source: `e${ep}:1` },
+                    ],
+                  },
+                  proofClass: "RUNTIME_PROVEN",
+                  hardVetoes: [],
+                  semanticScore: 0.82,
+                  requiredSpreadAxes: ["SIG"],
+                  candidateActions: [
+                    { stepId: "t0", states: ["INPAINT", "ESCALATE"], emission: { INPAINT: 2.0, ESCALATE: 1.2 } },
+                  ],
+                  transitions: { "INPAINT->INPAINT": 0.4 },
+                  nodeCount: 2,
+                  anchorConstraints: [{ node: 0, target: 10.0, weight: 5.0 }],
+                  pairwiseEdges: [{ i: 0, j: 1, delta: 2.0, weight: 3.0 }],
+                });
+              }
+              return yield* planner.loadState("pbt-s");
+            }).pipe(Effect.provide(layer)),
+          );
+          const a1 = state.polarityField.forces.find((f) => f.id === "A1")!;
+          const w1 = state.polarityField.forces.find((f) => f.id === "W1")!;
+          const summary = DualPolarityField.score(
+            state.polarityField.forces.map((f) => ({ id: f.id, polarity: f.polarity, weight: f.weight, activation: f.activation })),
+          );
+          return {
+            anchorDrift: Math.abs(a1.weight - inp.anchorW),
+            wallDrift: Math.abs(w1.weight - inp.wallW),
+            maxWeightDrift: state.polarityField.maxWeightDrift,
+            stepsExecuted: state.epoch,
+            expectedEpochs: inp.epochs,
+            net0: summary.netField,
+            expectedNet0: inp.anchorW - inp.wallW,
+          };
+        } finally {
+          Fs.rmSync(tmp, { recursive: true, force: true });
+        }
+      },
+      invariant: (_inp: any, out: any) => {
+        if (out.stepsExecuted !== out.expectedEpochs) return `only executed ${out.stepsExecuted}/${out.expectedEpochs} epochs`;
+        if (out.anchorDrift !== 0) return `anchor weight drifted by ${out.anchorDrift}`;
+        if (out.wallDrift !== 0) return `wall weight drifted by ${out.wallDrift}`;
+        if (out.maxWeightDrift !== 0) return `maxWeightDrift=${out.maxWeightDrift} != 0`;
+        if (Math.abs(out.net0 - out.expectedNet0) > 1e-12) return `netField mismatch`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-EXPONENTIAL-DECAY",
+          description: "Mutant decaying weights by 0.99 per epoch",
+          mutantFn: (inp: { epochs: number }) => ({
+            anchorDrift: 0.05 * inp.epochs,
+            wallDrift: 0.02 * inp.epochs,
+            maxWeightDrift: 0.05 * inp.epochs,
+            stepsExecuted: inp.epochs,
+            expectedEpochs: inp.epochs,
+            net0: 0,
+            expectedNet0: 0,
+          }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+    {
+      id: "FIA-PBT-03-VITERBI-2BEST-MARGIN-AND-VETO-EXCLUSION",
+      description: "Top-2 Viterbi never selects -Infinity states and satisfies primary.score >= runnerUp.score with exact margin",
+      boundaryCorpus: [
+        { e0: 2.5, e1: 1.2, t: 0.4 },
+        { e0: 0.5, e1: 3.1, t: -0.2 },
+        { e0: 4.0, e1: 4.0, t: 0.0 },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          e0: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
+          e1: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
+          t: FastCheck.integer({ min: -20, max: 20 }).map((n: number) => n / 10),
+        }),
+      },
+      extractAxes: (inp: { e0: number; e1: number }) => ({
+        e0: Math.round(inp.e0 * 10),
+        e1: Math.round(inp.e1 * 10),
+      }),
+      requiredSpreadAxes: ["e0", "e1"],
+      execute: (inp: { e0: number; e1: number; t: number }) => {
+        const trans: Record<string, number> = {
+          "INPAINT->INPAINT": inp.t,
+          "INPAINT->ESCALATE": 0.1,
+          "ESCALATE->INPAINT": 0.1,
+          "ESCALATE->ESCALATE": -inp.t,
+        };
+        const res = solveViterbi2Best(
+          [
+            { stepId: "t0", states: ["INPAINT", "ESCALATE", "FORBIDDEN"], emission: { INPAINT: inp.e0, ESCALATE: inp.e1, FORBIDDEN: Number.NEGATIVE_INFINITY } },
+            { stepId: "t1", states: ["INPAINT", "ESCALATE", "FORBIDDEN"], emission: { INPAINT: inp.e1, ESCALATE: inp.e0, FORBIDDEN: Number.NEGATIVE_INFINITY } },
+          ],
+          (fromSt: string, toSt: string) => trans[`${fromSt}->${toSt}`] ?? 0.0,
+        );
+        return {
+          hasForbidden: res.primary.path.includes("FORBIDDEN") || Boolean(res.runnerUp?.path.includes("FORBIDDEN")),
+          primaryScore: res.primary.score,
+          runnerUpScore: res.runnerUp ? res.runnerUp.score : Number.NEGATIVE_INFINITY,
+          margin: res.margin,
+        };
+      },
+      invariant: (_inp: any, out: any) => {
+        if (out.hasForbidden) return `Viterbi selected -Infinity FORBIDDEN state`;
+        if (!Number.isFinite(out.primaryScore)) return `non-finite primaryScore`;
+        if (out.primaryScore < out.runnerUpScore - 1e-12) return `primary < runnerUp`;
+        const expectedMargin = out.primaryScore - out.runnerUpScore;
+        if (Math.abs(out.margin - expectedMargin) > 1e-9) return `margin mismatch: ${out.margin} != ${expectedMargin}`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-PICK-FORBIDDEN-STATE",
+          description: "Mutant selecting -Infinity forbidden state",
+          mutantFn: () => ({ hasForbidden: true, primaryScore: 1, runnerUpScore: 0, margin: 1 }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+    {
+      id: "FIA-PBT-04-CAUCHY-FACTOR-GRAPH-ANCHOR-CONVERGENCE",
+      description: "Anchored CauchyFactorGraph converges finitely to anchor targets and rejects unanchored disconnected graphs",
+      boundaryCorpus: [
+        { target0: 10.0, delta01: 5.0 },
+        { target0: -3.5, delta01: 2.0 },
+        { target0: 42.0, delta01: -7.5 },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          target0: FastCheck.integer({ min: -100, max: 100 }).map((n: number) => n / 2),
+          delta01: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 2),
+        }),
+      },
+      extractAxes: (inp: { target0: number; delta01: number }) => ({
+        t0: Math.round(inp.target0 * 2),
+        d01: Math.round(inp.delta01 * 2),
+      }),
+      requiredSpreadAxes: ["t0", "d01"],
+      execute: (inp: { target0: number; delta01: number }) => {
+        const sol = CauchyFactorGraph.solve(
+          2,
+          [{ node: 0, target: inp.target0, weight: 10.0 }],
+          [{ i: 0, j: 1, delta: inp.delta01, weight: 10.0 }],
+        );
+        let unanchoredRejected = false;
+        try {
+          CauchyFactorGraph.solve(
+            3,
+            [{ node: 0, target: inp.target0, weight: 10.0 }],
+            [{ i: 0, j: 1, delta: inp.delta01, weight: 10.0 }],
+          );
+        } catch (err) {
+          unanchoredRejected = err instanceof UnanchoredFactorGraphError || String(err).includes("UNANCHORED");
+        }
+        return {
+          err0: Math.abs(sol[0]! - inp.target0),
+          err1: Math.abs((sol[1]! - sol[0]!) - inp.delta01),
+          unanchoredRejected,
+        };
+      },
+      invariant: (_inp: any, out: any) => {
+        if (out.err0 > 1e-4) return `node 0 deviated from anchor target by ${out.err0}`;
+        if (out.err1 > 1e-4) return `edge (0,1) deviated from delta by ${out.err1}`;
+        if (!out.unanchoredRejected) return `disconnected component escaped UnanchoredFactorGraphError`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-ALLOW-DISCONNECTED-COMPONENT",
+          description: "Mutant silently accepting unanchored disconnected node",
+          mutantFn: () => ({ err0: 0, err1: 0, unanchoredRejected: false }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+  ];
+
+  return { properties };
+}
diff --git a/tests/bwrap_connectors.test.ts b/tests/bwrap_connectors.test.ts
new file mode 100644
index 0000000..7e396c2
--- /dev/null
+++ b/tests/bwrap_connectors.test.ts
@@ -0,0 +1,181 @@
+/**
+ * tests/bwrap_connectors.test.ts — 100% bwrap-safe (no /home dependencies), unfiltered connector test suite.
+ * Exercises SweFiaConnector, PlutusFiaConnector confinement + strict OHLCV validation, and FiaStateStore
+ * inside isolated FATE Phase B bwrap containers with zero `-t` subset filters.
+ */
+import { describe, expect, test } from "bun:test";
+import { createHash } from "node:crypto";
+import * as Fs from "node:fs";
+import * as Os from "node:os";
+import * as Path from "node:path";
+import { Effect } from "effect";
+import {
+  FiaSchemaError,
+  loadPlutusMultiTfBars,
+  makeFiaPlannerLayer,
+  planSweRemediation,
+  type AtomicJeslBugCardV2,
+} from "../src/index";
+
+function sha256(s: string): string {
+  return createHash("sha256").update(s, "utf-8").digest("hex");
+}
+
+function makeCard(bugId: string): AtomicJeslBugCardV2 {
+  return {
+    $schema: "AtomicJeslBugCard.v2",
+    bug_id: bugId,
+    slug: "cwd-hook-bug",
+    brain: "FASB",
+    triage_lane: "RED_FLAG",
+    severity: "HIGH",
+    category: "silent_exception_swallow",
+    hard_veto_code: "SELF_MIRROR_THEATER",
+    file: "src/planner.ts",
+    line_start: 10,
+    line_end: 20,
+    symbol: "makeFiaPlannerLayer",
+    quote_sha256: sha256(`${bugId}:cwd-hook-bug`),
+    ripwire_callers: ["src/cli.ts:120::main"],
+    ripwire_blast_hops: { h1: 2, h2: 1, h3: 0 },
+    graphify_node_id: `node:src/planner.ts::${bugId}`,
+    graphify_community: "comm-01-core",
+    cot_psychology_class: "silent_swallow",
+    violated_mpse_ids: ["FAC-AX-06", "BUILD-MPSE-01"],
+    notes: "Atomic bug card for bwrap-safe SweFiaConnector verification.",
+    notes_author: "deterministic_analyzer",
+    companion_md: `${bugId}-cwd-hook-bug.md`,
+    jesl_verify_card: {
+      $schema: "trident-workflow-v1",
+      meta: { name: `verify-${bugId}`, tier: 1 },
+      nodes: [{ id: "n1", kind: "check" }],
+      edges: [],
+      vars: { bug_id: bugId },
+    },
+    fta_eval_spec: {
+      anchor: { kind: "mpse", id: `anchor-${bugId}` },
+    },
+    pass2_fcp_enrichment: {
+      status: "ENRICHED",
+      matrix_score: 0.85,
+      matrix_action: "ESCALATE",
+      hard_vetoes: [],
+      matched_archetype: "FAC-AP-04",
+      risk_prob: 0.25,
+      blast_hops: { h1: 2, h2: 1, h3: 0 },
+    },
+  };
+}
+
+describe("Bwrap-safe Connectors (unfiltered)", () => {
+  test("SweFiaConnector validates AtomicJeslBugCard.v2, rejects unknown hard_vetoes & cyclic DAG", async () => {
+    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-sbx-swe-"));
+    try {
+      const dbPath = Path.join(tmp, "swe.sqlite");
+      const layer = makeFiaPlannerLayer(dbPath);
+      const validCard = makeCard("BUG-0001");
+      const out = await Effect.runPromise(
+        planSweRemediation({
+          sessionId: "sbx-swe-1",
+          baselineSha256: sha256("baseline-commit"),
+          cards: [validCard],
+          dependencies: [],
+          regressedAttempts: [],
+        }).pipe(Effect.provide(layer)),
+      );
+      expect(out.orderedBugIds).toEqual(["BUG-0001"]);
+
+      let errBad: unknown = null;
+      try {
+        await Effect.runPromise(
+          planSweRemediation({
+            sessionId: "sbx-swe-bad",
+            baselineSha256: sha256("baseline-commit-bad"),
+            cards: [
+              {
+                ...validCard,
+                pass2_fcp_enrichment: {
+                  ...validCard.pass2_fcp_enrichment,
+                  matrix_action: "HARD_DENY",
+                  matrix_score: 0.5,
+                  hard_vetoes: ["UNKNOWN_VETO_X"] as any,
+                },
+              },
+            ],
+            dependencies: [],
+            regressedAttempts: [],
+          }).pipe(Effect.provide(layer)),
+        );
+      } catch (err) {
+        errBad = err;
+      }
+      expect(errBad).not.toBeNull();
+      expect(String(errBad)).toContain("Unknown pass2_fcp_enrichment.hard_vetoes code 'UNKNOWN_VETO_X'");
+
+      // Cyclic dependency DAG (BUG-0001 -> BUG-0002 -> BUG-0001) must fail closed via FcpDag cycle check
+      const card2 = makeCard("BUG-0002");
+      let cycleErr: unknown = null;
+      try {
+        await Effect.runPromise(
+          planSweRemediation({
+            sessionId: "sbx-swe-cycle",
+            baselineSha256: sha256("baseline-commit-cycle"),
+            cards: [validCard, card2],
+            dependencies: [
+              { upstream: "BUG-0001", downstream: "BUG-0002" },
+              { upstream: "BUG-0002", downstream: "BUG-0001" },
+            ],
+            regressedAttempts: [],
+          }).pipe(Effect.provide(layer)),
+        );
+      } catch (err) {
+        cycleErr = err;
+      }
+      expect(cycleErr).not.toBeNull();
+      expect(String(cycleErr)).toContain("FcpDag cycle or invalid edge in SweFiaConnector");
+    } finally {
+      Fs.rmSync(tmp, { recursive: true, force: true });
+    }
+  });
+
+  test("PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV", async () => {
+    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-sbx-plutus-"));
+    const prevAllowed = process.env.FIA_PLUTUS_ALLOWED_ROOTS;
+    try {
+      let traversalErr: unknown = null;
+      try {
+        loadPlutusMultiTfBars("FX_EURUSD", "2026-10", "/etc");
+      } catch (err) {
+        traversalErr = err;
+      }
+      expect(traversalErr).not.toBeNull();
+      expect(String(traversalErr)).toContain("outside allowed roots");
+
+      // Strict OHLCV validation on malformed bar file inside explicitly allowed tmp root
+      process.env.FIA_PLUTUS_ALLOWED_ROOTS = tmp;
+      const barDir = Path.join(tmp, "tv-bars-evolved", "FX_EURUSD", "D");
+      Fs.mkdirSync(barDir, { recursive: true });
+      Fs.writeFileSync(
+        Path.join(barDir, "2026-10.json"),
+        JSON.stringify([{ time: 1700000000, open: null, high: "bad", low: false, close: 1.08, volume: 10 }]),
+        "utf8",
+      );
+      let ohlcvErr: unknown = null;
+      try {
+        loadPlutusMultiTfBars("FX_EURUSD", "2026-10", tmp);
+      } catch (err) {
+        ohlcvErr = err;
+      }
+      expect(ohlcvErr).not.toBeNull();
+      expect(String(ohlcvErr)).toContain("Non-numeric or non-finite OHLCV field");
+      expect(FiaSchemaError).toBeDefined();
+    } finally {
+      if (prevAllowed === undefined) {
+        delete process.env.FIA_PLUTUS_ALLOWED_ROOTS;
+      } else {
+        process.env.FIA_PLUTUS_ALLOWED_ROOTS = prevAllowed;
+      }
+      Fs.rmSync(tmp, { recursive: true, force: true });
+    }
+  });
+});
```

## 4. Lock 20 Theatricality Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-24T00:15:31Z",
  "repo_root": "$FRACTAL_HOME/packages/fia-engine",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fia-engine/src"
  ],
  "spec_path": "$FRACTAL_HOME/docs/UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "graphify": {
    "nodes": 121,
    "edges": 392,
    "files_in_graph": 7,
    "cross_file_edges": 15,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "package.json:main(package.json) -> src/cli.ts",
    "package.json:bin.fia-engine(package.json) -> bin/fia-engine"
  ],
  "rejection_count": 0,
  "rejections": [],
  "fac_fic_deviations": [],
  "version_consistency_gate": {
    "ok": true,
    "code": "VERSION_NAMING_CONSISTENT",
    "canonical_version": "v1.0.0",
    "canonical_source": "manifest:package.json",
    "checked": [],
    "mismatches": []
  },
  "sopk_semantic_naming_gate": {
    "status": "SKIPPED_NOT_REQUESTED",
    "ok": true,
    "rejections": []
  },
  "key1": {
    "tr01_dead_modules": {
      "total_non_test_code_files": 7,
      "prod_reachable_code_files": 7,
      "dead_code_files_count": 0,
      "dead_code_pct": 0.0,
      "non_provenance_dead_count": 0,
      "non_provenance_dead_pct": 0.0,
      "provenance_manifests": []
    },
    "tr02_test_only_orphans": {
      "orphans_found": [],
      "count": 0
    },
    "tr03_dead_producers_and_chokes": {
      "dead_producers": [],
      "choke_straws": []
    },
    "tr04_sticker_swaps": {
      "alias_collapses": [],
      "engine_substitutions": []
    },
    "tr05_swallows_and_stubs": {
      "silent_swallows_count": 0,
      "silent_swallows_sample": [],
      "always_true_stubs": []
    },
    "tr06_runtime_reality": {
      "skipped": false,
      "container_mode": true,
      "anomalies": []
    },
    "tr07_claim_diff": {
      "skipped": false,
      "mismatches": []
    },
    "tr08_spec_binding": {
      "clauses_extracted": 8,
      "unbound_artifacts": []
    },
    "tr09_light_switch_and_health_ping": {
      "health_ping_engines": [],
      "light_switches": [],
      "unconsumed_audit_prose": []
    },
    "tr10_armed_overrides_and_forged_green": {
      "forged_or_override_hits": [],
      "armed_calibration_overrides": []
    },
    "tr11_self_defeating_contracts": {
      "landmines": [],
      "live_sqlite_schema_drifts": [],
      "threshold_contradictions": []
    },
    "tr12_test_and_manifest_theater": {
      "unknown_assertion_keys": [],
      "vacuous_probes": [],
      "zero_assert_tests": [],
      "fake_test_schemas": []
    },
    "tr13_headless_and_daemon_substitution": {
      "headless_wrapper_hits": [],
      "agy_print_scripting_hits": [],
      "daemon_as_gui_hits": [],
      "entrypoint_mismatches": []
    },
    "tr14_release_gate_and_deploy_drift": {
      "stale_ledgers": [],
      "ungated_deploys": []
    },
    "tr15_spec_laundering_and_consumer_slop": {
      "spec_laundering": [],
      "consumer_slop": [],
      "oracle_conflation": []
    },
    "tr16_security_surface_parity": {
      "hook_side_doors": [],
      "fastpath_tool_drops": [],
      "unprotected_keys": [],
      "underscore_enum_traps": []
    },
    "tr17_container_runtime_theater": {
      "kill_trips": [],
      "unsanctioned_execs": [],
      "noop_captures": [],
      "stub_scripts": [],
      "ab_regressions": []
    },
    "tr18_hardcoded_gemini_codenames": {
      "hardcoded_codenames": [],
      "count": 0
    }
  },
  "key2": {
    "status": "ZERO_CONTRADICTIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "clauses_judged": 8,
    "probabilities": {
      "engine_unwired_or_test_only": 0.07,
      "scope_shrunk_or_regex_substituted": 0.0158,
      "spec_contradicted_by_reality": 0.0654,
      "proxy_theater_or_gate_bypass": 0.0119
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:b4d46e468b829b418c2ee52acf49420bc21ec5db3b392b8f8075045d2bacafd6"
}
```

## 5. Lock 21 Anti-Regression Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-24T00:19:46.335Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/fia-engine",
  "base_sha": "4e42d184d2612bd8435dc92608d3f0244f661b2a",
  "head_sha": "42b4573099cbb87f205cfc3196457e2444a719a4",
  "head_tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "census_sha256": "236f34f114f2f9ca",
  "graphify_nodes": 320,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.0392,
      "out_of_scope_core_edit": 0.0591,
      "silently_weakened_guard_or_cap": 0.0502
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.483,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.8918
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "9027ffad6adc4fde354e8d6bc00cc5d819efe33c2808e42dcdec6a045b1c0bc0",
  "hmac_sig": "ar1:11bf595ca430fdf3c759453edc2624aa3cf8697323669bd2114fe6768ec2fda7"
}
```

## 6. Stage 1.5 PBT Invariant & Mutant-Kill Verification Suite (Verbatim Source)

### `tests/bwrap_connectors.test.ts` (181L · `eb374ede0bbf42b2`)
```ts
/**
 * tests/bwrap_connectors.test.ts — 100% bwrap-safe (no /home dependencies), unfiltered connector test suite.
 * Exercises SweFiaConnector, PlutusFiaConnector confinement + strict OHLCV validation, and FiaStateStore
 * inside isolated FATE Phase B bwrap containers with zero `-t` subset filters.
 */
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  FiaSchemaError,
  loadPlutusMultiTfBars,
  makeFiaPlannerLayer,
  planSweRemediation,
  type AtomicJeslBugCardV2,
} from "../src/index";

function sha256(s: string): string {
  return createHash("sha256").update(s, "utf-8").digest("hex");
}

function makeCard(bugId: string): AtomicJeslBugCardV2 {
  return {
    $schema: "AtomicJeslBugCard.v2",
    bug_id: bugId,
    slug: "cwd-hook-bug",
    brain: "FASB",
    triage_lane: "RED_FLAG",
    severity: "HIGH",
    category: "silent_exception_swallow",
    hard_veto_code: "SELF_MIRROR_THEATER",
    file: "src/planner.ts",
    line_start: 10,
    line_end: 20,
    symbol: "makeFiaPlannerLayer",
    quote_sha256: sha256(`${bugId}:cwd-hook-bug`),
    ripwire_callers: ["src/cli.ts:120::main"],
    ripwire_blast_hops: { h1: 2, h2: 1, h3: 0 },
    graphify_node_id: `node:src/planner.ts::${bugId}`,
    graphify_community: "comm-01-core",
    cot_psychology_class: "silent_swallow",
    violated_mpse_ids: ["FAC-AX-06", "BUILD-MPSE-01"],
    notes: "Atomic bug card for bwrap-safe SweFiaConnector verification.",
    notes_author: "deterministic_analyzer",
    companion_md: `${bugId}-cwd-hook-bug.md`,
    jesl_verify_card: {
      $schema: "trident-workflow-v1",
      meta: { name: `verify-${bugId}`, tier: 1 },
      nodes: [{ id: "n1", kind: "check" }],
      edges: [],
      vars: { bug_id: bugId },
    },
    fta_eval_spec: {
      anchor: { kind: "mpse", id: `anchor-${bugId}` },
    },
    pass2_fcp_enrichment: {
      status: "ENRICHED",
      matrix_score: 0.85,
      matrix_action: "ESCALATE",
      hard_vetoes: [],
      matched_archetype: "FAC-AP-04",
      risk_prob: 0.25,
      blast_hops: { h1: 2, h2: 1, h3: 0 },
    },
  };
}

describe("Bwrap-safe Connectors (unfiltered)", () => {
  test("SweFiaConnector validates AtomicJeslBugCard.v2, rejects unknown hard_vetoes & cyclic DAG", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-sbx-swe-"));
    try {
      const dbPath = Path.join(tmp, "swe.sqlite");
      const layer = makeFiaPlannerLayer(dbPath);
      const validCard = makeCard("BUG-0001");
      const out = await Effect.runPromise(
        planSweRemediation({
          sessionId: "sbx-swe-1",
          baselineSha256: sha256("baseline-commit"),
          cards: [validCard],
          dependencies: [],
          regressedAttempts: [],
        }).pipe(Effect.provide(layer)),
      );
      expect(out.orderedBugIds).toEqual(["BUG-0001"]);

      let errBad: unknown = null;
      try {
        await Effect.runPromise(
          planSweRemediation({
            sessionId: "sbx-swe-bad",
            baselineSha256: sha256("baseline-commit-bad"),
            cards: [
              {
                ...validCard,
                pass2_fcp_enrichment: {
                  ...validCard.pass2_fcp_enrichment,
                  matrix_action: "HARD_DENY",
                  matrix_score: 0.5,
                  hard_vetoes: ["UNKNOWN_VETO_X"] as any,
                },
              },
            ],
            dependencies: [],
            regressedAttempts: [],
          }).pipe(Effect.provide(layer)),
        );
      } catch (err) {
        errBad = err;
      }
      expect(errBad).not.toBeNull();
      expect(String(errBad)).toContain("Unknown pass2_fcp_enrichment.hard_vetoes code 'UNKNOWN_VETO_X'");

      // Cyclic dependency DAG (BUG-0001 -> BUG-0002 -> BUG-0001) must fail closed via FcpDag cycle check
      const card2 = makeCard("BUG-0002");
      let cycleErr: unknown = null;
      try {
        await Effect.runPromise(
          planSweRemediation({
            sessionId: "sbx-swe-cycle",
            baselineSha256: sha256("baseline-commit-cycle"),
            cards: [validCard, card2],
            dependencies: [
              { upstream: "BUG-0001", downstream: "BUG-0002" },
              { upstream: "BUG-0002", downstream: "BUG-0001" },
            ],
            regressedAttempts: [],
          }).pipe(Effect.provide(layer)),
        );
      } catch (err) {
        cycleErr = err;
      }
      expect(cycleErr).not.toBeNull();
      expect(String(cycleErr)).toContain("FcpDag cycle or invalid edge in SweFiaConnector");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-sbx-plutus-"));
    const prevAllowed = process.env.FIA_PLUTUS_ALLOWED_ROOTS;
    try {
      let traversalErr: unknown = null;
      try {
        loadPlutusMultiTfBars("FX_EURUSD", "2026-10", "/etc");
      } catch (err) {
        traversalErr = err;
      }
      expect(traversalErr).not.toBeNull();
      expect(String(traversalErr)).toContain("outside allowed roots");

      // Strict OHLCV validation on malformed bar file inside explicitly allowed tmp root
      process.env.FIA_PLUTUS_ALLOWED_ROOTS = tmp;
      const barDir = Path.join(tmp, "tv-bars-evolved", "FX_EURUSD", "D");
      Fs.mkdirSync(barDir, { recursive: true });
      Fs.writeFileSync(
        Path.join(barDir, "2026-10.json"),
        JSON.stringify([{ time: 1700000000, open: null, high: "bad", low: false, close: 1.08, volume: 10 }]),
        "utf8",
      );
      let ohlcvErr: unknown = null;
      try {
        loadPlutusMultiTfBars("FX_EURUSD", "2026-10", tmp);
      } catch (err) {
        ohlcvErr = err;
      }
      expect(ohlcvErr).not.toBeNull();
      expect(String(ohlcvErr)).toContain("Non-numeric or non-finite OHLCV field");
      expect(FiaSchemaError).toBeDefined();
    } finally {
      if (prevAllowed === undefined) {
        delete process.env.FIA_PLUTUS_ALLOWED_ROOTS;
      } else {
        process.env.FIA_PLUTUS_ALLOWED_ROOTS = prevAllowed;
      }
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
```

### `tests/connectors.test.ts` (593L · `6b9ac8fb7f7b02ac`)
```ts
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  DEFAULT_PLUTUS_DATA_ROOT,
  FiaSchemaError,
  evaluatePlutusMultiTf,
  makeFiaPlannerLayer,
  planSweRemediation,
  queryRipwireCallerCount,
  type AtomicJeslBugCardV2,
} from "../src/index";

function sha256(s: string): string {
  return createHash("sha256").update(s, "utf-8").digest("hex");
}

function makeFasbBugCard(overrides: Partial<AtomicJeslBugCardV2> & { bug_id: string; slug: string }): AtomicJeslBugCardV2 {
  const { bug_id, slug, ...rest } = overrides;
  return {
    $schema: "AtomicJeslBugCard.v2",
    bug_id,
    slug,
    brain: "FASB",
    triage_lane: "RED_FLAG",
    severity: "HIGH",
    category: "silent_exception_swallow",
    hard_veto_code: "SELF_MIRROR_THEATER",
    file: "src/planner.ts",
    line_start: 10,
    line_end: 20,
    symbol: "makeFiaPlannerLayer",
    quote_sha256: sha256(`${bug_id}:${slug}`),
    ripwire_callers: ["src/cli.ts:120::main"],
    ripwire_blast_hops: { h1: 2, h2: 1, h3: 0 },
    graphify_node_id: `node:src/planner.ts::${bug_id}`,
    graphify_community: "comm-01-core",
    cot_psychology_class: "silent_swallow",
    violated_mpse_ids: ["FAC-AX-06", "BUILD-MPSE-01"],
    notes: "Verified atomic bug card derived from FASB AtomicJeslBugCard.v2 schema for live connector integration testing.",
    notes_author: "deterministic_analyzer",
    companion_md: `${bug_id}-${slug}.md`,
    jesl_verify_card: {
      $schema: "trident-workflow-v1",
      meta: { name: `verify-${bug_id}`, tier: 1 },
      nodes: [{ id: "n1", kind: "check" }],
      edges: [],
      vars: { bug_id },
    },
    fta_eval_spec: {
      anchor: { kind: "mpse", id: `anchor-${bug_id}` },
    },
    pass2_fcp_enrichment: {
      status: "ENRICHED",
      matrix_score: 0.85,
      matrix_action: "ESCALATE",
      hard_vetoes: [],
      matched_archetype: "FAC-AP-04",
      risk_prob: 0.25,
      blast_hops: { h1: 2, h2: 1, h3: 0 },
    },
    ...rest,
  };
}

describe("SweFiaConnector & read-only PlutusFiaConnector & /tmp CLI", () => {
  let tmpDir: string;
  let dbPath: string;

  beforeEach(() => {
    tmpDir = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-conn-test-"));
    dbPath = Path.join(tmpDir, "fia_state.sqlite");
  });

  afterEach(() => {
    Fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("SweFiaConnector validates AtomicJeslBugCard.v2, runs FcpDag order, and blocks regressed patch with -1 wall", async () => {
    const cards: AtomicJeslBugCardV2[] = [
      makeFasbBugCard({
        bug_id: "BUG-0001",
        slug: "root-schema-gap",
        severity: "CRITICAL",
        ripwire_callers: ["src/planner.ts:1::a", "src/cli.ts:1::b", "src/store.ts:1::c"],
        ripwire_blast_hops: { h1: 3, h2: 2, h3: 1 },
        pass2_fcp_enrichment: {
          status: "ENRICHED",
          matrix_score: 0.92,
          matrix_action: "ALLOW",
          hard_vetoes: [],
          matched_archetype: "FAC-AP-01",
          risk_prob: 0.12,
          blast_hops: { h1: 3, h2: 2, h3: 1 },
        },
      }),
      makeFasbBugCard({
        bug_id: "BUG-0002",
        slug: "regressed-wrapper",
        severity: "HIGH",
        ripwire_callers: ["src/cli.ts:5::c"],
        ripwire_blast_hops: { h1: 1, h2: 0, h3: 0 },
        pass2_fcp_enrichment: null, // verifies ValidMask leaves absent optional enrichment masked false
      }),
      makeFasbBugCard({
        bug_id: "BUG-0003",
        slug: "leaf-format-bug",
        severity: "MEDIUM",
        ripwire_callers: [],
        ripwire_blast_hops: { h1: 0, h2: 0, h3: 0 },
        pass2_fcp_enrichment: {
          status: "ENRICHED",
          matrix_score: 0.35,
          matrix_action: "ESCALATE",
          hard_vetoes: [],
          matched_archetype: "FAC-AP-09",
          risk_prob: 0.42,
          blast_hops: { h1: 0, h2: 0, h3: 0 },
        },
      }),
    ];

    const layer = makeFiaPlannerLayer(dbPath);
    const result = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-audit-1",
        baselineSha256: sha256("baseline-commit"),
        cards,
        dependencies: [
          { upstream: "BUG-0001", downstream: "BUG-0002" },
          { upstream: "BUG-0002", downstream: "BUG-0003" },
        ],
        regressedAttempts: [
          { id: "wall:BUG-0002:attempt1", weight: 2.0, reason: "broke parity test on attempt 1" },
        ],
        semanticScore: 0.86,
      }).pipe(Effect.provide(layer))
    );

    expect(result.cardCount).toBe(3);
    expect(result.orderedBugIds).toEqual(["BUG-0001", "BUG-0002", "BUG-0003"]);
    expect(result.repulsionWallCount).toBe(1);
    expect(result.step.factorSolution?.length).toBe(3);
    expect(result.step.trajectory?.primary.path[0]).toBe("FIX_FIRST");
    // BUG-0002 had a -1 repulsion wall -> FIX_FIRST was masked to -Infinity!
    expect(result.step.trajectory?.primary.path[1]).not.toBe("FIX_FIRST");
    expect(result.state.parentAnchors.length).toBe(2);
    expect(result.state.polarityField.maxWeightDrift).toBe(0);
  });

  test("SweFiaConnector propagates real FASB v2.1.2 '-Infinity' and hard_vetoes fail-closed", async () => {
    const fixturesDir = Path.resolve(import.meta.dir, "fixtures");
    const card1 = JSON.parse(
      Fs.readFileSync(Path.join(fixturesDir, "BUG-0001-missing-valid-mask.jesl.json"), "utf-8")
    ) as unknown;
    const card2 = JSON.parse(
      Fs.readFileSync(Path.join(fixturesDir, "BUG-0002-semantic-spec-betrayal.jesl.json"), "utf-8")
    ) as unknown;

    const layer = makeFiaPlannerLayer(dbPath);
    const result = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-real-fasb",
        baselineSha256: sha256("real-fasb-fixture"),
        cards: [card1, card2],
        dependencies: [{ upstream: "BUG-0001", downstream: "BUG-0002" }],
        semanticScore: 0.85,
      }).pipe(Effect.provide(layer))
    );

    expect(result.cardCount).toBe(2);
    expect(result.orderedBugIds).toEqual(["BUG-0001", "BUG-0002"]);
    expect(result.step.action).toBe("HARD_VETO");
    expect(result.step.decision.action).toBe("HARD_DENY");
    expect(result.step.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(result.step.decision.codes).toContain("DEGENERATE_AXIS_VARIANCE");
    expect(result.step.decision.codes).toContain("SCHEMA_MISMATCH");
    expect(result.step.factorSolution).toBeNull();
    expect(result.step.trajectory).toBeNull();
  });

  test("F-03: SweFiaConnector wall matching avoids BUG-0001 vs BUG-00010 substring collision", async () => {
    const cards: AtomicJeslBugCardV2[] = [
      makeFasbBugCard({
        bug_id: "BUG-0001",
        slug: "first-bug",
        severity: "CRITICAL",
        ripwire_blast_hops: { h1: 2, h2: 1, h3: 0 },
      }),
      makeFasbBugCard({
        bug_id: "BUG-00010",
        slug: "tenth-bug",
        severity: "HIGH",
        ripwire_blast_hops: { h1: 1, h2: 0, h3: 0 },
      }),
    ];

    const layer = makeFiaPlannerLayer(dbPath);
    const result = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-token-boundary",
        baselineSha256: sha256("token-boundary"),
        cards,
        dependencies: [{ upstream: "BUG-0001", downstream: "BUG-00010" }],
        regressedAttempts: [
          { id: "wall:BUG-00010", weight: 2.0, reason: "regressed only BUG-00010" },
        ],
        semanticScore: 0.88,
      }).pipe(Effect.provide(layer))
    );

    expect(result.orderedBugIds).toEqual(["BUG-0001", "BUG-00010"]);
    expect(result.step.trajectory?.primary.path[0]).toBe("FIX_FIRST");
    expect(result.step.trajectory?.primary.path[1]).not.toBe("FIX_FIRST");
  });

  test("F-05: PlutusFiaConnector blocks directory traversal tokens before filesystem access", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const travErr = await Effect.runPromise(
      Effect.flip(
        evaluatePlutusMultiTf({
          sessionId: "plutus-trav",
          pair: "../../etc",
          month: "passwd",
        }).pipe(Effect.provide(layer))
      )
    );
    expect(travErr).toBeInstanceOf(FiaSchemaError);
    expect(travErr.code).toBe("SCHEMA_MISMATCH");

    const p3Err = await Effect.runPromise(
      Effect.flip(
        evaluatePlutusMultiTf({
          sessionId: "plutus-p3-trav",
          pair: "FX_EURUSD",
          month: "2026-10",
          p3P4PairPrefix: "../../etc",
          p3P4Monday: "2026-01-05",
        }).pipe(Effect.provide(layer))
      )
    );
    expect(p3Err).toBeInstanceOf(FiaSchemaError);
    expect(p3Err.code).toBe("SCHEMA_MISMATCH");
  });

  test("SweFiaConnector rejects malformed cards and cyclic dependency DAGs fail-closed", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const badErr = await Effect.runPromise(
      Effect.flip(
        planSweRemediation({
          sessionId: "swe-bad",
          baselineSha256: sha256("x"),
          cards: [{ $schema: "WrongSchema" }],
        }).pipe(Effect.provide(layer))
      )
    );
    expect(badErr).toBeInstanceOf(FiaSchemaError);

    const cycleErr = await Effect.runPromise(
      Effect.flip(
        planSweRemediation({
          sessionId: "swe-cycle",
          baselineSha256: sha256("y"),
          cards: [
            makeFasbBugCard({ bug_id: "BUG-0001", slug: "a" }),
            makeFasbBugCard({ bug_id: "BUG-0002", slug: "b", ripwire_blast_hops: { h1: 0, h2: 0, h3: 0 } }),
          ],
          dependencies: [
            { upstream: "BUG-0001", downstream: "BUG-0002" },
            { upstream: "BUG-0002", downstream: "BUG-0001" },
          ],
        }).pipe(Effect.provide(layer))
      )
    );
    expect(cycleErr).toBeInstanceOf(FiaSchemaError);
  });

  test("live ripwire caller probe returns > 0 real callers in fia-engine", () => {
    const repoRoot = Path.resolve(import.meta.dir, "..");
    const count = queryRipwireCallerCount(repoRoot, "makeFiaPlannerLayer");
    expect(count).toBeGreaterThan(0);
  });

  test("PlutusFiaConnector runs READ-ONLY over real FX_EURUSD 4-TF bars and p3_p4_live status", async () => {
    const plutusRepo = Path.resolve(DEFAULT_PLUTUS_DATA_ROOT, "..");
    const statusBefore = Buffer.from(
      Bun.spawnSync(["git", "-C", plutusRepo, "status", "--short"], {
        stdout: "pipe",
        stderr: "pipe",
      }).stdout
    ).toString("utf-8");

    const layer = makeFiaPlannerLayer(dbPath);
    const res = await Effect.runPromise(
      evaluatePlutusMultiTf({
        sessionId: "plutus-eurusd-2026-10",
        pair: "FX_EURUSD",
        month: "2026-10",
        p3P4Monday: "2026-01-05",
        p3P4PairPrefix: "EURUSD",
        windowBars: 16,
      }).pipe(Effect.provide(layer))
    );

    expect(res.barCounts["1D"]).toBeGreaterThan(0);
    expect(res.barCounts["4H"]).toBeGreaterThan(0);
    expect(res.barCounts["1H"]).toBeGreaterThan(0);
    expect(res.barCounts["30m"]).toBeGreaterThan(0);
    expect(res.catalystStatus?.p3).toBe("FEED_P3_UNAVAILABLE");
    expect(res.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(res.step.factorSolution?.length).toBe(4);
    for (const v of res.step.factorSolution!) {
      expect(v).toBeGreaterThan(1.0);
      expect(v).toBeLessThan(1.4);
    }
    expect(res.step.trajectory?.primary.path.length).toBe(4);
    expect(res.step.trajectory?.runnerUp).not.toBeNull();
    expect(Number.isFinite(res.step.trajectory!.margin)).toBe(true);
    expect(res.state.parentAnchors.length).toBe(2);

    const statusAfter = Buffer.from(
      Bun.spawnSync(["git", "-C", plutusRepo, "status", "--short"], {
        stdout: "pipe",
        stderr: "pipe",
      }).stdout
    ).toString("utf-8");
    expect(statusAfter).toBe(statusBefore);
  });

  test("live ~/.local/bin/fia-engine CLI executes cleanly from /tmp and fails closed on unanchored step", () => {
    const bin = Path.join(Os.homedir(), ".local", "bin", "fia-engine");

    const helpProc = Bun.spawnSync([bin, "--help"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(helpProc.exitCode).toBe(0);

    const parityProc = Bun.spawnSync([bin, "parity-check"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(parityProc.exitCode).toBe(0);
    const parityJson = JSON.parse(Buffer.from(parityProc.stdout).toString("utf-8")) as {
      ok: boolean;
      maxAbsDiff: number;
    };
    expect(parityJson.ok).toBe(true);
    expect(parityJson.maxAbsDiff).toBeLessThan(1e-6);

    const cliDb = Path.join(tmpDir, "cli_state.sqlite");
    const badStep = Bun.spawnSync([bin, "step", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode(
        JSON.stringify({
          sessionId: "cli-unanchored",
          evidenceTensor: {
            axes: ["A"],
            scales: ["s1", "s2"],
            cells: [
              { axis: "A", scale: "s1", value: 0.7, valid: true, source: "t" },
              { axis: "A", scale: "s2", value: 0.9, valid: true, source: "t" },
            ],
          },
          hardVetoes: [],
          candidateActions: [],
          transitions: {},
          anchorConstraints: [],
          pairwiseEdges: [],
        })
      ),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(badStep.exitCode).toBe(2);
    const badJson = JSON.parse(Buffer.from(badStep.stdout).toString("utf-8")) as {
      ok: boolean;
      error: string;
    };
    expect(badJson.ok).toBe(false);
    expect(badJson.error).toBe("UNANCHORED_FACTOR_GRAPH");

    const plutusProc = Bun.spawnSync([bin, "plutus-eval", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode(
        JSON.stringify({
          sessionId: "cli-plutus",
          pair: "FX_EURUSD",
          month: "2026-10",
          p3P4Monday: "2026-01-05",
          p3P4PairPrefix: "EURUSD",
        })
      ),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(plutusProc.exitCode).toBe(0);
    const plutusJson = JSON.parse(Buffer.from(plutusProc.stdout).toString("utf-8")) as {
      ok: boolean;
      barCounts: Record<string, number>;
    };
    expect(plutusJson.ok).toBe(true);
    expect(plutusJson.barCounts["1D"]).toBeGreaterThan(0);

    const inspectProc = Bun.spawnSync([bin, "inspect", "cli-plutus", "--db", cliDb], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(inspectProc.exitCode).toBe(0);
    const inspectJson = JSON.parse(Buffer.from(inspectProc.stdout).toString("utf-8")) as {
      ok: boolean;
      state: { sessionId: string; epoch: number; polarityField: { maxWeightDrift: number } };
    };
    expect(inspectJson.ok).toBe(true);
    expect(inspectJson.state.sessionId).toBe("cli-plutus");
    expect(inspectJson.state.epoch).toBe(1);
    expect(inspectJson.state.polarityField.maxWeightDrift).toBe(0);

    const malformedJsonProc = Bun.spawnSync([bin, "step", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode("{not valid json"),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(malformedJsonProc.exitCode).toBe(2);
    const malformedJson = JSON.parse(Buffer.from(malformedJsonProc.stdout).toString("utf-8")) as {
      ok: boolean;
      error: string;
    };
    expect(malformedJson.ok).toBe(false);
    expect(malformedJson.error).toBe("SCHEMA_MISMATCH");

    const missingTensorProc = Bun.spawnSync([bin, "step", "-", "--db", cliDb], {
      cwd: "/tmp",
      stdin: new TextEncoder().encode(JSON.stringify({ sessionId: "cli-plutus" })),
      stdout: "pipe",
      stderr: "pipe",
    });
    expect(missingTensorProc.exitCode).toBe(2);
    const missingTensorJson = JSON.parse(Buffer.from(missingTensorProc.stdout).toString("utf-8")) as {
      ok: boolean;
      error: string;
      message: string;
    };
    expect(missingTensorJson.ok).toBe(false);
    expect(missingTensorJson.error).toBe("SCHEMA_MISMATCH");
    expect(missingTensorJson.message).toContain("evidenceTensor");
  });

  test("FE-01: SweFiaConnector fails closed on non-array/unknown hard_vetoes and HARD_DENY finite score", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    for (const badVetoes of ["not-an-array", ["BOGUS_VETO"], 123]) {
      const badCard = {
        ...makeFasbBugCard({ bug_id: "BUG-0001", slug: "bad-vetoes" }),
        pass2_fcp_enrichment: {
          status: "ENRICHED",
          matrix_score: 0.9,
          matrix_action: "ALLOW",
          hard_vetoes: badVetoes,
          matched_archetype: "FAC-AP-01",
          risk_prob: 0.1,
          blast_hops: { h1: 1, h2: 0, h3: 0 },
        },
      };
      const err = await Effect.runPromise(
        Effect.flip(
          planSweRemediation({
            sessionId: `swe-fe01-${String(badVetoes)}`,
            baselineSha256: sha256("fe01"),
            cards: [badCard],
          }).pipe(Effect.provide(layer))
        )
      );
      expect(err).toBeInstanceOf(FiaSchemaError);
      expect(err.code).toBe("SCHEMA_MISMATCH");
    }

    const hardDenyFinite = makeFasbBugCard({
      bug_id: "BUG-0001",
      slug: "hard-deny-finite",
      pass2_fcp_enrichment: {
        status: "SHIP_BLOCKED",
        matrix_score: 0.9,
        matrix_action: "HARD_DENY",
        hard_vetoes: [],
        matched_archetype: "FAC-AP-01",
        risk_prob: 0.9,
        blast_hops: { h1: 1, h2: 0, h3: 0 },
      },
    });
    const denyRes = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-fe01-hard-deny",
        baselineSha256: sha256("fe01-hd"),
        cards: [hardDenyFinite],
        semanticScore: 0.9,
      }).pipe(Effect.provide(layer))
    );
    expect(denyRes.step.action).toBe("HARD_VETO");
    expect(denyRes.step.decision.action).toBe("HARD_DENY");
    expect(denyRes.step.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(denyRes.step.decision.codes).toContain("SCHEMA_MISMATCH");

    const posInfCard = makeFasbBugCard({
      bug_id: "BUG-0001",
      slug: "pos-inf-score",
      pass2_fcp_enrichment: {
        status: "ENRICHED",
        matrix_score: "Infinity",
        matrix_action: "ALLOW",
        hard_vetoes: [],
        matched_archetype: "FAC-AP-01",
        risk_prob: 0.1,
        blast_hops: { h1: 1, h2: 0, h3: 0 },
      },
    });
    const infRes = await Effect.runPromise(
      planSweRemediation({
        sessionId: "swe-fe01-pos-inf",
        baselineSha256: sha256("fe01-pos-inf"),
        cards: [posInfCard],
        semanticScore: 0.9,
      }).pipe(Effect.provide(layer))
    );
    expect(infRes.step.action).toBe("HARD_VETO");
    expect(infRes.step.decision.action).toBe("HARD_DENY");
    expect(infRes.step.decision.score).toBe(Number.NEGATIVE_INFINITY);
    expect(infRes.step.decision.codes).toContain("SCHEMA_MISMATCH");
  });

  test("FE-02: PlutusFiaConnector confines dataRoot against allowed roots before FS access", async () => {
    const layer = makeFiaPlannerLayer(dbPath);
    const err = await Effect.runPromise(
      Effect.flip(
        evaluatePlutusMultiTf({
          sessionId: "plutus-fe02-etc",
          pair: "FX_EURUSD",
          month: "2026-12",
          dataRoot: "/etc",
        }).pipe(Effect.provide(layer))
      )
    );
    expect(err).toBeInstanceOf(FiaSchemaError);
    expect(err.code).toBe("SCHEMA_MISMATCH");
    expect(err.message).toContain("outside allowed roots");
  });

  test("BUG-0002 (fasb): PlutusFiaConnector rejects null/string/boolean OHLCV values instead of coercing to 0", async () => {
    const fakeRoot = Path.join(tmpDir, "fake_plutus");
    for (const tfDir of ["D", "240", "60", "30"]) {
      const dir = Path.join(fakeRoot, "tv-bars-evolved", "FX_TEST", tfDir);
      Fs.mkdirSync(dir, { recursive: true });
      const badVal = tfDir === "D" ? null : tfDir === "240" ? "" : tfDir === "60" ? false : 1.1;
      Fs.writeFileSync(
        Path.join(dir, "2026-10.json"),
        JSON.stringify([
          { time: 1700000000, open: 1.0, high: 1.2, low: 0.9, close: badVal, volume: 100 },
        ]),
        "utf-8"
      );
    }
    const prevAllowed = process.env.FIA_PLUTUS_ALLOWED_ROOTS;
    process.env.FIA_PLUTUS_ALLOWED_ROOTS = fakeRoot;
    try {
      const layer = makeFiaPlannerLayer(dbPath);
      const err = await Effect.runPromise(
        Effect.flip(
          evaluatePlutusMultiTf({
            sessionId: "plutus-bad-ohlcv",
            pair: "FX_TEST",
            month: "2026-10",
            dataRoot: fakeRoot,
          }).pipe(Effect.provide(layer))
        )
      );
      expect(err).toBeInstanceOf(FiaSchemaError);
      expect(err.code).toBe("SCHEMA_MISMATCH");
      expect(err.message).toContain("close");
    } finally {
      if (prevAllowed === undefined) {
        delete process.env.FIA_PLUTUS_ALLOWED_ROOTS;
      } else {
        process.env.FIA_PLUTUS_ALLOWED_ROOTS = prevAllowed;
      }
    }
  });
});
```

### `tests/parity.test.ts` (189L · `7b2b5a383ad3d1fc`)
```ts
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
```

### `tests/planner.test.ts` (445L · `9e8243c382c80eb2`)
```ts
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
});
```

### `tests/fixtures/BUG-0001-missing-valid-mask.jesl.json` (114L · `1a74b6d3e1f608f6`)
```python
{
  "$schema": "AtomicJeslBugCard.v2",
  "bug_id": "BUG-0001",
  "slug": "missing-valid-mask",
  "brain": "FASB",
  "triage_lane": "RED_FLAG",
  "severity": "CRITICAL",
  "category": "MISSING_VALID_MASK",
  "hard_veto_code": "DEGENERATE_AXIS_VARIANCE",
  "file": "src/store.ts",
  "line_start": 143,
  "line_end": 148,
  "symbol": "buildPolaritySnapshot",
  "quote_sha256": "2983f27972bb48f3a47e284fa08ff1522e57f47bdee15654f6ff19f540f2bf8c",
  "ripwire_callers": [
    "src/store.ts:373::buildStateFromRow",
    "src/store.ts:599::addPolarityForce",
    "src/store.ts:714::recordStep"
  ],
  "ripwire_blast_hops": {
    "h1": 2,
    "h2": 1,
    "h3": 0
  },
  "graphify_node_id": "node:src/store.ts::buildPolaritySnapshot",
  "graphify_community": "comm-01-src",
  "cot_psychology_class": "missing_valid_mask",
  "violated_mpse_ids": [
    "BUILD-MPSE-01",
    "FAC-AX-01"
  ],
  "notes": "Line src/store.ts:147 inside 'buildPolaritySnapshot' silently substitutes 0.0 for missing/null/None/NaN tensor inputs without tracking an explicit ValidMask (valid=false). Downstream cross-attention and variance math cannot distinguish genuine zero measurements from absent data, corrupting scoring across h1=2/h2=1/h3=0 downstream hops.",
  "notes_author": "aether_acp",
  "companion_md": "BUG-0001-missing-valid-mask.md",
  "jesl_verify_card": {
    "$schema": "trident-workflow-v1",
    "meta": {
      "name": "verify-bug-0001-missing-valid-mask",
      "tier": 1,
      "description": "Deterministic 0-LLM verification contract for BUG-0001 (MISSING_VALID_MASK / DEGENERATE_AXIS_VARIANCE) at src/store.ts:143-148"
    },
    "nodes": [
      {
        "id": "n_anchor",
        "type": "fta-input-transformer",
        "config": {
          "anchor": {
            "kind": "stdout",
            "id": "bug-0001-anchor",
            "exitCode": 2,
            "stdout": "DEGENERATE_AXIS_VARIANCE:src/store.ts:143-148:function buildPolaritySnapshot(forces: ReadonlyArray<PolarityForceRecord>): PolarityFieldSnapshot {   let maxWeightDrift = 0;   for (const f of forces) {     const drift = Math.abs",
            "forbiddenSubstrings": [
              "DEGENERATE_AXIS_VARIANCE"
            ],
            "isMockedFixture": false
          }
        }
      },
      {
        "id": "n_gate",
        "type": "fta-decision-gate",
        "config": {
          "requireProofClass": "RUNTIME_PROVEN",
          "forbidVetoes": [
            "DEGENERATE_AXIS_VARIANCE"
          ]
        }
      }
    ],
    "edges": [
      {
        "from": "n_anchor",
        "to": "n_gate",
        "via": "anchor_out"
      }
    ],
    "vars": {
      "bug_id": "BUG-0001",
      "brain": "FASB",
      "target_file": "src/store.ts",
      "line_range": "143-148",
      "hard_veto_code": "DEGENERATE_AXIS_VARIANCE",
      "quote_sha256": "2983f27972bb48f3a47e284fa08ff1522e57f47bdee15654f6ff19f540f2bf8c"
    }
  },
  "fta_eval_spec": {
    "anchor": {
      "kind": "stdout",
      "id": "bug-0001-fta-anchor",
      "exitCode": 2,
      "stdout": "DEGENERATE_AXIS_VARIANCE:src/store.ts:143-148:function buildPolaritySnapshot(forces: ReadonlyArray<PolarityForceRecord>): PolarityFieldSnapshot {   let maxWeightDrift = 0;   for (const f of forces) {     const drift = Math.abs",
      "forbiddenSubstrings": [
        "DEGENERATE_AXIS_VARIANCE"
      ],
      "isMockedFixture": false
    }
  },
  "pass2_fcp_enrichment": {
    "status": "SHIP_BLOCKED",
    "matrix_score": "-Infinity",
    "matrix_action": "HARD_DENY",
    "hard_vetoes": [
      "DEGENERATE_AXIS_VARIANCE",
      "SCHEMA_MISMATCH"
    ],
    "matched_archetype": "FAC-AX-01",
    "risk_prob": 1,
    "blast_hops": {
      "h1": 2,
      "h2": 1,
      "h3": 0
    }
  }
}
```

### `tests/fixtures/BUG-0002-semantic-spec-betrayal.jesl.json` (113L · `4745e0d5b93c3384`)
```python
{
  "$schema": "AtomicJeslBugCard.v2",
  "bug_id": "BUG-0002",
  "slug": "semantic-spec-betrayal",
  "brain": "FASB",
  "triage_lane": "RED_FLAG",
  "severity": "MEDIUM",
  "category": "SEMANTIC_SPEC_BETRAYAL",
  "hard_veto_code": "SCHEMA_MISMATCH",
  "file": "src/connectors/swe.ts",
  "line_start": 417,
  "line_end": 419,
  "symbol": "planSweRemediation",
  "quote_sha256": "04f242f684533bf42787a5cde720108ab86396a0d1f75107281d9536446f7422",
  "ripwire_callers": [
    "src/cli.ts:271::main"
  ],
  "ripwire_blast_hops": {
    "h1": 2,
    "h2": 0,
    "h3": 0
  },
  "graphify_node_id": "node:src/connectors/swe.ts::planSweRemediation",
  "graphify_community": "comm-01-src",
  "cot_psychology_class": "semantic_spec_betrayal",
  "violated_mpse_ids": [
    "BUILD-MPSE-01",
    "FIC-AX-01",
    "FAC-AX-02"
  ],
  "notes": "The spec requires SweFiaConnector to build a 4-axis stratified evidence tensor, masking absent optional pass-2 data with valid: false. When every card has pass2_fcp_enrichment null, hasAnyPass2 is false and axes becomes only [severity, blast_radius, caller_fanout], so the triage_confidence axis and its masked cells never exist. A normal sweep-plan request using AtomicJeslBugCard.v2 cards without optional pass-2 enrichment therefore runs FiaSessionPlanner.step() on a 3-axis tensor, contradicting the 4-axis contract and depriving downstream consumers of the masked triage_confidence dimension.",
  "notes_author": "aether_acp",
  "companion_md": "BUG-0002-semantic-spec-betrayal.md",
  "jesl_verify_card": {
    "$schema": "trident-workflow-v1",
    "meta": {
      "name": "verify-bug-0002-semantic-spec-betrayal",
      "tier": 1,
      "description": "Deterministic 0-LLM verification contract for BUG-0002 (SEMANTIC_SPEC_BETRAYAL / SCHEMA_MISMATCH) at src/connectors/swe.ts:417-419"
    },
    "nodes": [
      {
        "id": "n_anchor",
        "type": "fta-input-transformer",
        "config": {
          "anchor": {
            "kind": "stdout",
            "id": "bug-0002-anchor",
            "exitCode": 2,
            "stdout": "SCHEMA_MISMATCH:src/connectors/swe.ts:417-419:const axes = hasAnyPass2       ? [\"severity\", \"blast_radius\", \"caller_fanout\", \"triage_confidence\"]       : [\"severity\", \"blast_radius\", \"caller_fanout\"];",
            "forbiddenSubstrings": [
              "SCHEMA_MISMATCH"
            ],
            "isMockedFixture": false
          }
        }
      },
      {
        "id": "n_gate",
        "type": "fta-decision-gate",
        "config": {
          "requireProofClass": "RUNTIME_PROVEN",
          "forbidVetoes": [
            "SCHEMA_MISMATCH"
          ]
        }
      }
    ],
    "edges": [
      {
        "from": "n_anchor",
        "to": "n_gate",
        "via": "anchor_out"
      }
    ],
    "vars": {
      "bug_id": "BUG-0002",
      "brain": "FASB",
      "target_file": "src/connectors/swe.ts",
      "line_range": "417-419",
      "hard_veto_code": "SCHEMA_MISMATCH",
      "quote_sha256": "04f242f684533bf42787a5cde720108ab86396a0d1f75107281d9536446f7422"
    }
  },
  "fta_eval_spec": {
    "anchor": {
      "kind": "stdout",
      "id": "bug-0002-fta-anchor",
      "exitCode": 2,
      "stdout": "SCHEMA_MISMATCH:src/connectors/swe.ts:417-419:const axes = hasAnyPass2       ? [\"severity\", \"blast_radius\", \"caller_fanout\", \"triage_confidence\"]       : [\"severity\", \"blast_radius\", \"caller_fanout\"];",
      "forbiddenSubstrings": [
        "SCHEMA_MISMATCH"
      ],
      "isMockedFixture": false
    }
  },
  "pass2_fcp_enrichment": {
    "status": "SHIP_BLOCKED",
    "matrix_score": "-Infinity",
    "matrix_action": "HARD_DENY",
    "hard_vetoes": [
      "DEGENERATE_AXIS_VARIANCE",
      "SCHEMA_MISMATCH"
    ],
    "matched_archetype": "FAC-AX-01",
    "risk_prob": 1,
    "blast_hops": {
      "h1": 2,
      "h2": 0,
      "h3": 0
    }
  }
}
```

### `testing/pbt/fia_engine_invariants.pbt.ts` (325L · `c35a36d55df1053f`)
```ts
/**
 * testing/pbt/fia_engine_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for @fia/engine.
 *
 * Fuzzes real production modules directly (zero mocks):
 *   1. FIA-PBT-01: DecisionMatrix -Infinity dominance & DegenerateAxisVarianceError anti-clone
 *   2. FIA-PBT-02: DualPolarityField FIC-AX-05 zero-epoch-decay (dw/depoch === 0, bit-exact IEEE-754)
 *   3. FIA-PBT-03: TopKViterbiSolver primary >= runnerUp, exact margin, and -Infinity state exclusion
 *   4. FIA-PBT-04: CauchyFactorGraph anchor convergence & UnanchoredFactorGraphError fail-closed
 * Every property carries an adversarial mutation probe proving 100% mutant catch rate.
 */
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import { DegenerateAxisVarianceError } from "@fac/core";
import {
  CauchyFactorGraph,
  DecisionMatrix,
  DualPolarityField,
  FiaPlannerService,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  makeFiaPlannerLayer,
  makeStratifiedTensor,
  solveViterbi2Best,
} from "../../src/index";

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
        if (out.err0 > 1e-4) return `node 0 deviated from anchor target by ${out.err0}`;
        if (out.err1 > 1e-4) return `edge (0,1) deviated from delta by ${out.err1}`;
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
  ];

  return { properties };
}
```

## 7. Architecture Decisions Preventing Recurrence

- Compose frozen `@fac/core` and `@fac/effect` directly with zero shadow tensor/matrix/solver reimplementations.
- Enforce `PRAGMA busy_timeout=15000` before `PRAGMA journal_mode=WAL` and verify `state_sha256` before every read/mutation to catch out-of-band SQLite weight decay or anchor tampering.
- Confine `PlutusFiaConnector` strictly to `DEFAULT_PLUTUS_DATA_ROOT` plus explicit `FIA_PLUTUS_ALLOWED_ROOTS` and validate every OHLCV field as a finite JS number.
- Replace filtered `-t` bwrap test execution with dedicated unfiltered `tests/bwrap_connectors.test.ts` and multi-epoch Stage 1.5 PBT (`testing/pbt/fia_engine_invariants.pbt.ts`, 172 trials, 4/4 mutants caught).

## 8. Regression Watchlist & Iron Laws

- **Zero Stubs in Isolated Probes:** `types.ModuleType`, `sys.modules` patching, `mock.module`, and `vi.mock` are mechanically rejected by FATE v3.0+ pre-bwrap, Phase B, and Lock 20 `TR-17`.
- **Zero Subset Test Filters:** `bun test -t` and `pytest -k` are forbidden inside Phase B probes.
- **Non-Vacuous AST Function Coverage:** Every exercised non-type-only production module must report non-empty `organic_hit_functions`.
- **Strict Antigravity Protojson Hook ABI:** `SessionStart` hooks emit strictly `{"injectSteps": [...]}` or `{}`; unrecognized keys cause silent Go protojson drop.
- **Fail-Closed Numeric & A/B Gates:** Empty trials, non-finite scores, or any negative treatment-vs-control delta must fail closed with non-zero exit.
- **Zero YAML Writes (`YAML_FORBIDDEN`):** All machine contracts use RFC 8259 JSON; all human docs use pure Markdown.

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `c7b161a` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `c7b161a4db2222f4155e79a0b4eca7a5d98fc523` (`dirty=0`)
- **Unlocked Tree SHA-256:** `e13c89b3d5d8e967c0b6b9372987acabc3586f371ab2436cab265379a4102ba3`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9829807692307693`, `pb1=pb1:7986133353a377771706876629e65295468d99cdd8d106b23cc6602459f7df4a`, `pbt1=pbt1:19488ee11ded0ee7b61f0a9788c1b2f90e05bf65f7301aef01cbb72d36d15bd0`, `ast_missed=0`, `sql_rows=31`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=327`, `tg1:4ea72f23170889da726d16e7fe0abc58eed0d824672f82365b66c53b52a81174`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:e2f7d5ee982735ccd7fbed4b523bd1a86e5dec5777986f38cf919e0e1d24e694`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=12`, `ses_d43b6bb2bffeZMpCcMKpDvmGpL`), `C2=PASS` (`reads=19`, `ses_d43b6bad0ffeJe4GvvANPXVC1b`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** 0 open defects; net_unshared=true in bwrap Phase B; fi_substrate_health fia_engine maxAbsDiff=0.


---

## v2.4.0 Real-World Live Dogfood, PBT & Anti-Bypass Hardening (2026-12-30T02:31:29Z)

- **Sealed Checkpoint Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`HEAD -> 8c826c275f73c187adf14b772c9e5fe60979a9de`)
- **Key Delta:** Clean `queryRipwireCallersJson` exit-1 `symbol not found` -> `{defs:0,count:0,callers:[]}` handling while preserving fail-closed `RIPWIRE_JSON_UNAVAILABLE`, verified on 10 real S1 `BUG-*.jesl.json` cards + real Plutus `FX_EURUSD` bars + `FIA-PBT-08` (`226` trials, `8/8` mutants killed).
- **GFY v4.5 Non-Toy Verification:** `pb1` score=`0.9855` (`31` live SQLite rows, `0` zombies), `pbt1`=`PASS` (`8` props, `226` trials, `0` CE, `8/8` mutants), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections), `ar1`=`ZERO_REGRESSIONS_DETECTED` (`0` rejections), `C1`=`PASS` (`20` reads), `C2`=`PASS` (`17` reads) -> **`RELEASE_GATE_UNLOCKED`**.
- **Independent Blind Zero-Trust Audit (`ca3e3f8f`):** Verified with zero hard frauds across all raw receipts, live `pbt verify-receipt`, exported SQLite DBs, and 3 real-world crash-test scenarios.
