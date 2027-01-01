# Graph Report - fia-fta-core  (2026-12-30)

## Corpus Check
- 15 files · ~24,707 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 135 nodes · 260 edges · 11 communities (7 shown, 4 thin omitted)
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 51 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c6c0c29d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- __init__.py
- cli.py
- anti_lobotomy.py
- test_fta_core.py
- IntervalTree
- StratifiedTensor
- test_cross_language_parity.py
- fia_fta_core_invariants.pbt.ts
- fia-fta-core — Checkpoint Manifest
- VISUAL_CHECKPOINTS_LOG.md
- fia-fta-core

## God Nodes (most connected - your core abstractions)
1. `StratifiedTensor` - 18 edges
2. `fta_eval()` - 16 edges
3. `assert_axis_variance()` - 14 edges
4. `audit_diff()` - 11 edges
5. `main()` - 11 edges
6. `JeslBridgeError` - 9 edges
7. `make_stratified_tensor()` - 9 edges
8. `transform_gateway_anchor()` - 8 edges
9. `IntervalTree` - 8 edges
10. `_detect_assert_and_comparator_erosion()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `test_anti_lobotomy_closes_blackhat_evasions_and_query_fp()` --calls--> `detect_guard_deletions()`  [INFERRED]
  tests/test_fta_core.py → src/fia_fta_core/anti_lobotomy.py
- `handle()` --calls--> `audit_diff()`  [INFERRED]
  testing/pbt/fia_fta_pbt_oracle.py → src/fia_fta_core/anti_lobotomy.py
- `test_anti_lobotomy_catches_assert_deletion_and_comparator_weakening()` --calls--> `audit_diff()`  [INFERRED]
  tests/test_fta_core.py → src/fia_fta_core/anti_lobotomy.py
- `test_parity_decision_matrix_and_live_jesl_cli()` --calls--> `fta_eval()`  [INFERRED]
  tests/test_cross_language_parity.py → src/fia_fta_core/jesl_bridge.py
- `test_parity_decision_matrix_and_live_jesl_cli()` --calls--> `StratifiedTensor`  [INFERRED]
  tests/test_cross_language_parity.py → src/fia_fta_core/tensor.py

## Import Cycles
- None detected.

## Communities (11 total, 4 thin omitted)

### Community 0 - "__init__.py"
Cohesion: 0.14
Nodes (21): MonkeyPatch, Exhaustive discrete DecisionMatrix re-exported directly from frozen fac_core…, Python 3.12 FIA/FTA core library composing fac_core with TS parity to…, fta_eval(), JeslBridgeError, JeslEvalResult, _parse_score(), Any (+13 more)

### Community 1 - "cli.py"
Cohesion: 0.25
Nodes (15): FtaKernelError, _build_tensor(), _cmd_anti_lobotomy(), _cmd_cauchy_solve(), _cmd_jesl_eval(), _cmd_matrix_eval(), _cmd_tensor_check(), _cmd_viterbi_solve() (+7 more)

### Community 2 - "anti_lobotomy.py"
Cohesion: 0.11
Nodes (25): AntiLobotomyFinding, expr, _bracket_depth_delta(), _classify_added_assert_line(), _count_line_comparators(), _detect_assert_and_comparator_erosion(), detect_guard_deletions(), _has_tautological_disjunction() (+17 more)

### Community 3 - "test_fta_core.py"
Cohesion: 0.14
Nodes (20): AntiLobotomyReport, Path, audit_diff(), Run unified-diff anti-lobotomy audit for fail-closed guard deletions., _ensure_fac_core_on_path(), make_stratified_tensor(), Construct a StratifiedTensor preserving fac_core inheritance and >=2 valid-cell…, TensorCell (+12 more)

### Community 4 - "IntervalTree"
Cohesion: 0.22
Nodes (8): _FacIntervalTree, Interval, IntervalTree, Any, Return intervals overlapping point `low` or half-open `[low, high)`; raises…, AVL-augmented half-open interval tree preserving ValueError contract on invalid…, Insert a non-empty half-open interval [low, high) in O(log n)., test_interval_tree_half_open_precision_and_ologn_scaling()

### Community 5 - "StratifiedTensor"
Cohesion: 0.24
Nodes (11): AxisStats, _FacStratifiedTensor, assert_axis_variance(), StratifiedTensor and IntervalTree composed directly from frozen fac_core SDK., Enforce non-empty valid_mask, >=2 valid cells on spread-checked axes, and…, StratifiedTensor composing frozen fac_core while enforcing >=2 valid cells on…, Enforce non-empty valid_mask, >=2 valid cells on spread-checked axes, and…, _stratified_tensor_assert_axis_variance() (+3 more)

### Community 6 - "test_cross_language_parity.py"
Cohesion: 0.36
Nodes (8): _bun_exe(), Any, Cross-language parity tests comparing Python fia_fta_core against live…, _run_ts(), test_parity_cauchy_factor_graph(), test_parity_decision_matrix_and_live_jesl_cli(), test_parity_dual_polarity_field_and_viterbi_2best(), test_parity_stratified_tensor_and_axis_variance()

## Knowledge Gaps
- **5 isolated node(s):** `fia-fta-core`, `ORACLE_PY`, `VETO_CODES`, `Checkpoints`, `fia-fta-core — Visual Checkpoints Log`
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `IntervalTree` connect `IntervalTree` to `__init__.py`, `test_fta_core.py`, `StratifiedTensor`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Why does `audit_diff()` connect `test_fta_core.py` to `__init__.py`, `cli.py`, `anti_lobotomy.py`, `StratifiedTensor`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Why does `StratifiedTensor` connect `StratifiedTensor` to `__init__.py`, `cli.py`, `test_fta_core.py`, `test_cross_language_parity.py`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `StratifiedTensor` (e.g. with `fta_eval()` and `JeslEvalResult`) actually correct?**
  _`StratifiedTensor` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `fta_eval()` (e.g. with `StratifiedTensor` and `test_parity_decision_matrix_and_live_jesl_cli()`) actually correct?**
  _`fta_eval()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `assert_axis_variance()` (e.g. with `StratifiedTensor` and `handle()`) actually correct?**
  _`assert_axis_variance()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `audit_diff()` (e.g. with `handle()` and `test_anti_lobotomy_catches_assert_deletion_and_comparator_weakening()`) actually correct?**
  _`audit_diff()` has 4 INFERRED edges - model-reasoned connections that need verification._