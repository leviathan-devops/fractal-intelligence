# Graph Report - fia-engine  (2026-12-30)

## Corpus Check
- 20 files · ~30,008 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 345 nodes · 578 edges · 16 communities (13 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8c826c27`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- FiaStateStore
- types.ts
- cli.ts
- package.json
- BUG-0001-missing-valid-mask.jesl.json
- FiaSchemaError
- BUG-0002-semantic-spec-betrayal.jesl.json
- pass2_fcp_enrichment
- pass2_fcp_enrichment
- compilerOptions
- vars
- vars
- FIA Engine (`@fia/engine` v1.0.0) — Stateful Effect-TS Fractal Planner Spec
- fia-engine — Checkpoint Manifest
- fia-engine
- VISUAL_CHECKPOINTS_LOG.md

## God Nodes (most connected - your core abstractions)
1. `FiaSchemaError` - 35 edges
2. `FiaStateStore` - 19 edges
3. `main()` - 13 edges
4. `planSweRemediation()` - 12 edges
5. `makePlannerApi()` - 12 edges
6. `FiaParityError` - 12 edges
7. `FiaSessionState` - 11 edges
8. `compilerOptions` - 11 edges
9. `FIA Engine (`@fia/engine` v1.0.0) — Stateful Effect-TS Fractal Planner Spec` - 11 edges
10. `loadPlutusMultiTfBars()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `buildSuite()` --calls--> `makeFiaPlannerLayer()`  [EXTRACTED]
  testing/pbt/fia_engine_invariants.pbt.ts → src/planner.ts
- `buildSuite()` --calls--> `loadPlutusMultiTfBars()`  [EXTRACTED]
  testing/pbt/fia_engine_invariants.pbt.ts → src/connectors/plutus.ts
- `buildSuite()` --calls--> `evaluatePlutusMultiTf()`  [EXTRACTED]
  testing/pbt/fia_engine_invariants.pbt.ts → src/connectors/plutus.ts
- `buildSuite()` --calls--> `queryRipwireCallersJson()`  [EXTRACTED]
  testing/pbt/fia_engine_invariants.pbt.ts → src/connectors/swe.ts
- `buildSuite()` --calls--> `planSweRemediation()`  [EXTRACTED]
  testing/pbt/fia_engine_invariants.pbt.ts → src/connectors/swe.ts

## Import Cycles
- None detected.

## Communities (16 total, 3 thin omitted)

### Community 0 - "FiaStateStore"
Cohesion: 0.26
Nodes (9): makePlannerApi(), buildPolaritySnapshot(), computeStateSha256(), FiaStateStore, parseFactorSolution(), FiaParityError, FiaSessionState, FiaStateNotFoundError (+1 more)

### Community 1 - "types.ts"
Cohesion: 0.08
Nodes (38): FacEngineDepsLive, inferNodeCount(), mapStoreError(), AnchorRow, ForceRow, HistoryRow, parseDecisionCell(), parseTrajectory() (+30 more)

### Community 2 - "cli.ts"
Cohesion: 0.19
Nodes (16): RFC-8259, callPythonFia(), decodeWireNumbers(), defaultDbPath(), formatError(), main(), parseFlags(), readJsonInput() (+8 more)

### Community 3 - "package.json"
Cohesion: 0.06
Nodes (32): effect, @fac/brain-core, @fac/core, @fac/dataset, @fac/effect, bin, fia-engine, dependencies (+24 more)

### Community 4 - "BUG-0001-missing-valid-mask.jesl.json"
Cohesion: 0.06
Nodes (30): FAC-AX-01, src/store.ts:373::buildStateFromRow, src/store.ts:599::addPolarityForce, src/store.ts:714::recordStep, brain, bug_id, category, companion_md (+22 more)

### Community 5 - "FiaSchemaError"
Cohesion: 0.08
Nodes (48): DEFAULT_PLUTUS_DATA_ROOT, evaluatePlutusMultiTf(), loadPlutusMultiTfBars(), loadPlutusP3P4Status(), parseBars(), PLUTUS_TIMEFRAMES, PlutusBar, PlutusEvalRequest (+40 more)

### Community 6 - "BUG-0002-semantic-spec-betrayal.jesl.json"
Cohesion: 0.07
Nodes (29): FAC-AX-02, FIC-AX-01, src/cli.ts:271::main, brain, bug_id, category, companion_md, cot_psychology_class (+21 more)

### Community 7 - "pass2_fcp_enrichment"
Cohesion: 0.10
Nodes (21): exitCode, forbiddenSubstrings, id, isMockedFixture, kind, stdout, h1, h2 (+13 more)

### Community 8 - "pass2_fcp_enrichment"
Cohesion: 0.10
Nodes (21): exitCode, forbiddenSubstrings, id, isMockedFixture, kind, stdout, h1, h2 (+13 more)

### Community 9 - "compilerOptions"
Cohesion: 0.10
Nodes (19): bun, dist, node_modules, src/**/*.ts, testing/**/*.ts, tests/**/*.ts, compilerOptions, esModuleInterop (+11 more)

### Community 10 - "vars"
Cohesion: 0.13
Nodes (15): jesl_verify_card, edges, meta, nodes, $schema, vars, description, name (+7 more)

### Community 11 - "vars"
Cohesion: 0.13
Nodes (15): jesl_verify_card, edges, meta, nodes, $schema, vars, description, name (+7 more)

### Community 12 - "FIA Engine (`@fia/engine` v1.0.0) — Stateful Effect-TS Fractal Planner Spec"
Cohesion: 0.17
Nodes (11): §0 · Architecture & One-Way Plane Stack, §1 · Strict Reuse & Non-Duplication Contract, §2 · Domain Contracts & Fail-Closed Error Algebra (`src/types.ts`), §3 · Stateful Execution Order & Numerical Laws, §4 · Derived Constants, §5 · Domain Connectors (Zero Toy Stubs), §6 · File Layout, §7 · Layered Verification Matrix (`L0..L4`) (+3 more)

## Knowledge Gaps
- **187 isolated node(s):** `name`, `version`, `type`, `private`, `main` (+182 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `FiaSchemaError` connect `FiaSchemaError` to `FiaStateStore`, `types.ts`, `cli.ts`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Why does `jesl_verify_card` connect `vars` to `BUG-0001-missing-valid-mask.jesl.json`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Why does `jesl_verify_card` connect `vars` to `BUG-0002-semantic-spec-betrayal.jesl.json`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `makePlannerApi()` (e.g. with `.addPolarityForce()` and `.freezeAnchor()`) actually correct?**
  _`makePlannerApi()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _187 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0753045404208195 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._