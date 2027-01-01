# Graph Report - fia-fta-core  (2026-12-27)

## Corpus Check
- 13 files · ~14,393 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 97 nodes · 167 edges · 13 communities (9 shown, 4 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 20 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `09ff4aca`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cli.py
- test_fta_core.py
- audit_diff
- IntervalTree
- test_cross_language_parity.py
- __init__.py
- JeslBridgeError
- fta_eval
- jesl_bridge.py
- fia-fta-core — Checkpoint Manifest
- JeslEvalResult
- VISUAL_CHECKPOINTS_LOG.md
- fia-fta-core

## God Nodes (most connected - your core abstractions)
1. `fta_eval()` - 15 edges
2. `main()` - 11 edges
3. `assert_axis_variance()` - 10 edges
4. `audit_diff()` - 9 edges
5. `JeslBridgeError` - 9 edges
6. `transform_gateway_anchor()` - 8 edges
7. `detect_guard_deletions()` - 7 edges
8. `_run_ts()` - 7 edges
9. `IntervalTree` - 6 edges
10. `_build_tensor()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `test_anti_lobotomy_closes_blackhat_evasions_and_query_fp()` --calls--> `detect_guard_deletions()`  [INFERRED]
  tests/test_fta_core.py → src/fia_fta_core/anti_lobotomy.py
- `test_anti_lobotomy_catches_assert_deletion_and_comparator_weakening()` --calls--> `audit_diff()`  [INFERRED]
  tests/test_fta_core.py → src/fia_fta_core/anti_lobotomy.py
- `test_anti_lobotomy_closes_all_4_bypass_classes()` --calls--> `audit_diff()`  [INFERRED]
  tests/test_fta_core.py → src/fia_fta_core/anti_lobotomy.py
- `test_parity_decision_matrix_and_live_jesl_cli()` --calls--> `fta_eval()`  [INFERRED]
  tests/test_cross_language_parity.py → src/fia_fta_core/jesl_bridge.py
- `test_parity_stratified_tensor_and_axis_variance()` --calls--> `assert_axis_variance()`  [INFERRED]
  tests/test_cross_language_parity.py → src/fia_fta_core/tensor.py

## Import Cycles
- None detected.

## Communities (13 total, 4 thin omitted)

### Community 0 - "cli.py"
Cohesion: 0.25
Nodes (15): _build_tensor(), _cmd_anti_lobotomy(), _cmd_cauchy_solve(), _cmd_jesl_eval(), _cmd_matrix_eval(), _cmd_tensor_check(), _cmd_viterbi_solve(), main() (+7 more)

### Community 1 - "test_fta_core.py"
Cohesion: 0.14
Nodes (11): AxisStats, Path, _ensure_fac_core_on_path(), assert_axis_variance(), StratifiedTensor, Enforce non-empty valid_mask, >=2 valid cells on spread-checked axes, and…, Comprehensive unit, adversarial, and live-bridge tests for fia_fta_core., test_anti_lobotomy_closes_all_4_bypass_classes() (+3 more)

### Community 2 - "audit_diff"
Cohesion: 0.21
Nodes (11): AntiLobotomyFinding, AntiLobotomyReport, audit_diff(), _detect_assert_and_comparator_erosion(), detect_guard_deletions(), Python AST & unified-diff anti-lobotomy auditor composing…, Bypass class (c): detect deletion of fail-closed guards, asserts, and strict…, Run unified-diff anti-lobotomy audit for fail-closed guard deletions. (+3 more)

### Community 3 - "IntervalTree"
Cohesion: 0.20
Nodes (8): _FacIntervalTree, Interval, IntervalTree, Any, StratifiedTensor and IntervalTree composed directly from frozen fac_core SDK., AVL-augmented half-open interval tree preserving ValueError contract on invalid…, Insert a non-empty half-open interval [low, high) in O(log n)., test_interval_tree_half_open_precision_and_ologn_scaling()

### Community 4 - "test_cross_language_parity.py"
Cohesion: 0.36
Nodes (8): _bun_exe(), Any, Cross-language parity tests comparing Python fia_fta_core against live…, _run_ts(), test_parity_cauchy_factor_graph(), test_parity_decision_matrix_and_live_jesl_cli(), test_parity_dual_polarity_field_and_viterbi_2best(), test_parity_stratified_tensor_and_axis_variance()

### Community 5 - "__init__.py"
Cohesion: 0.25
Nodes (5): Exhaustive discrete DecisionMatrix re-exported directly from frozen fac_core…, Python 3.12 FIA/FTA core library composing fac_core with TS parity to…, Gateway anchor signal matching TypeScript TransformedSignal., TransformedSignal, Mathematical solvers re-exported directly from frozen fac_core SDK.

### Community 6 - "JeslBridgeError"
Cohesion: 0.40
Nodes (5): FtaKernelError, JeslBridgeError, _parse_score(), Any, Raised when the JESL v3 CLI bridge cannot execute or fails closed.

### Community 7 - "fta_eval"
Cohesion: 0.40
Nodes (6): MonkeyPatch, fta_eval(), Execute `bun run <jesl-v3-kernel/cli/main.ts> fta-eval -` fail-closed over…, Transform a GatewayAnchorSpec via the live JESL v3 CLI into a Python…, transform_gateway_anchor(), test_jesl_bridge_live_and_fail_closed()

### Community 8 - "jesl_bridge.py"
Cohesion: 0.40
Nodes (4): Fail-closed subprocess bridge to TypeScript jesl-v3-kernel (`fta-eval -`)., Resolve JESL CLI path from explicit argument or JESL_V3_CLI_PATH env var., _resolve_bun_binary(), resolve_jesl_cli_path()

## Knowledge Gaps
- **3 isolated node(s):** `fia-fta-core`, `Checkpoints`, `fia-fta-core — Visual Checkpoints Log`
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `IntervalTree` connect `IntervalTree` to `__init__.py`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Why does `fta_eval()` connect `fta_eval` to `cli.py`, `test_fta_core.py`, `test_cross_language_parity.py`, `__init__.py`, `JeslBridgeError`, `jesl_bridge.py`, `JeslEvalResult`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Why does `assert_axis_variance()` connect `test_fta_core.py` to `cli.py`, `IntervalTree`, `test_cross_language_parity.py`, `__init__.py`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `fta_eval()` (e.g. with `test_parity_decision_matrix_and_live_jesl_cli()` and `test_jesl_bridge_live_and_fail_closed()`) actually correct?**
  _`fta_eval()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `main()` (e.g. with `_cmd_cauchy_solve()` and `_cmd_jesl_eval()`) actually correct?**
  _`main()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `assert_axis_variance()` (e.g. with `test_parity_stratified_tensor_and_axis_variance()` and `test_assert_axis_variance_catches_uniform_and_empty_axes()`) actually correct?**
  _`assert_axis_variance()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `audit_diff()` (e.g. with `test_anti_lobotomy_catches_assert_deletion_and_comparator_weakening()` and `test_anti_lobotomy_closes_all_4_bypass_classes()`) actually correct?**
  _`audit_diff()` has 2 INFERRED edges - model-reasoned connections that need verification._