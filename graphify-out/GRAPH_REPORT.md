# Graph Report - afmc-v2  (2026-12-30)

## Corpus Check
- 45 files · ~37,916 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 354 nodes · 1033 edges · 17 communities (13 shown, 4 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 105 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `55ecbe5b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- _Parser
- verify_compiler.py
- __init__.py
- test_afmc_v2_1.py
- semantic_judge.py
- AFMC v2.1 Specification — Aether Fractal Machine Code
- _FakeRunner
- afmc-v2
- verify_runs
- Force
- score_axis
- solve_chain
- policy_hook.py
- afmc-v2 — Checkpoint Manifest
- afmc_v2_invariants.pbt.ts
- VISUAL_CHECKPOINTS_LOG.md

## God Nodes (most connected - your core abstractions)
1. `_Parser` - 60 edges
2. `SourceSpan` - 23 edges
3. `ExprNode` - 23 edges
4. `ModuleNode` - 23 edges
5. `parse_afmc()` - 22 edges
6. `AfmcVerifyError` - 19 edges
7. `verify_refs()` - 18 edges
8. `compile_fta_payload()` - 18 edges
9. `main()` - 17 edges
10. `compile_workflow_doc()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `test_k03_afmc_live_acp_bench_reader_errors_recorded()` --uses--> `LiveAcpSession`  [INFERRED]
  tests/test_afmc_v2_1.py → tools/afmc_live_acp_bench.py
- `test_syntax_errors_fail_closed_with_exact_line_col()` --uses--> `AfmcSyntaxError`  [INFERRED]
  tests/test_afmc_v2.py → src/afmc_v2/grammar.py
- `test_broken_ref_rejected_with_afmc_broken_ref()` --uses--> `AfmcBrokenRefError`  [INFERRED]
  tests/test_afmc_v2.py → src/afmc_v2/grammar.py
- `handle()` --uses--> `AfmcL1BudgetExceededError`  [INFERRED]
  testing/pbt/afmc_pbt_oracle.py → src/afmc_v2/grammar.py
- `test_deep_ref_missing_card_and_conduit_cap_fail_closed()` --uses--> `AfmcL1BudgetExceededError`  [INFERRED]
  tests/test_afmc_v2_1.py → src/afmc_v2/grammar.py

## Import Cycles
- None detected.

## Communities (17 total, 4 thin omitted)

### Community 0 - "_Parser"
Cohesion: 0.12
Nodes (34): AfmcSyntaxError, AxiomNode, BinaryExpr, ConduitNode, DictExpr, ExecNode, expr_to_compact_str(), expr_to_python() (+26 more)

### Community 1 - "verify_compiler.py"
Cohesion: 0.08
Nodes (64): parametrize, _load_module(), main(), Path, AFMC v2.1 Command-Line Interface: compile, check, verify-gate, emit-jesl, emit-…, AfmcError, AfmcVerifyError, expr_to_mpse_ast() (+56 more)

### Community 2 - "__init__.py"
Cohesion: 0.12
Nodes (38): _compact_approved_label(), _compact_card_index(), compile_file(), compile_module(), compile_source(), CompiledBundle, _emit_l1_conduit(), _format_num_ranges() (+30 more)

### Community 3 - "test_afmc_v2_1.py"
Cohesion: 0.10
Nodes (26): HardVetoCode, MonkeyPatch, ProofClass, AfmcBrokenRefError, Raised when an @REF target path does not exist on disk., build_bundle_verification_tensor(), evaluate_bundle_with_fac(), Evaluate a compiled AFMC v2.1 bundle strictly via frozen fac_core (zero shadow… (+18 more)

### Community 4 - "semantic_judge.py"
Cohesion: 0.06
Nodes (53): CodingBenchmarkTask, compute_combined_score(), evaluate_coding_fixture_repo(), _extract_fasb_result(), load_coding_benchmark_tasks(), _load_stream_watchdog(), normalize_light_model(), Any (+45 more)

### Community 5 - "AFMC v2.1 Specification — Aether Fractal Machine Code"
Cohesion: 0.18
Nodes (10): 1. Core Thesis & Architectural Invariants, 2. End-to-End Architecture & Module Map, 3. All 14 Supported Directives (`src/afmc_v2/grammar.py`, `parser.py`), 4. Frozen `fac_core` Integration (`src/afmc_v2/verify_compiler.py`), 5. CLI Contract (`~/.local/bin/afmc-v2` & `~/.local/bin/afmc`), 6. External Consumer Proof & Zero-Regex Coding Benchmark, 7. Verification Contract (Live Consumer Dogfooding + PBT Only — Zero Unit-Test Proof), AFMC v2.1 Specification — Aether Fractal Machine Code (+2 more)

### Community 6 - "_FakeRunner"
Cohesion: 0.29
Nodes (7): Any, Pipeline verification gate (contains planted defects: silent swallow + >= 0…, run_gate(), _FakeRunner, test_exception_fails_closed(), test_positive_verified_hits_passes(), test_zero_verified_hits_fails_closed()

### Community 8 - "verify_runs"
Cohesion: 0.33
Nodes (8): Connection, SQLite run verifier (contains planted defect: COUNT(*) >= 1 row-existence-as-…, verify_runs(), _make_db(), Connection, test_empty_outcome_rows_fail(), test_positive_outcomes_pass(), test_zero_rows_fail()

### Community 9 - "Force"
Cohesion: 0.47
Nodes (7): effective_weight(), Force, net_field(), Dual-polarity anchor/repulsion evaluator (contains planted defect: exponential…, test_immutable_anchor_and_wall_have_zero_epoch_decay(), test_mutable_telemetry_still_decays(), test_net_field_preserves_long_horizon_balance()

### Community 10 - "score_axis"
Cohesion: 0.33
Nodes (7): Multi-scale axis scorer (contains planted defect: synthetic 0.5 infill + zero-…, Evaluate a multi-scale axis without synthetic infill or constant-vector…, score_axis(), test_all_missing_axis_rejected(), test_constant_uniform_axis_rejected(), test_missing_observations_stay_masked_not_infilled(), test_non_finite_values_masked_out()

### Community 11 - "solve_chain"
Cohesion: 0.36
Nodes (6): 1D factor-graph relaxation solver (contains planted defect: silent unanchored…, Solve x_j - x_i ≈ delta given anchors (node, target, weight) and pairwise edges…, solve_chain(), test_anchored_chain_converges_accurately(), test_unanchored_component_raises_value_error(), test_zero_anchors_raises_value_error()

### Community 12 - "policy_hook.py"
Cohesion: 0.67
Nodes (3): evaluate(), main(), Policy hook script (contains planted defect: CWD-relative config path).

## Knowledge Gaps
- **11 isolated node(s):** `afmc-v2`, `ORACLE_PY`, `Checkpoints`, `afmc-v2 — Visual Checkpoints Log`, `Formal Invariants (MPSE)` (+6 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `_Parser` connect `_Parser` to `verify_compiler.py`, `__init__.py`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Why does `LiveAcpSession` connect `semantic_judge.py` to `test_afmc_v2_1.py`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Why does `parse_afmc()` connect `verify_compiler.py` to `_Parser`, `__init__.py`, `test_afmc_v2_1.py`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 25 inferred relationships involving `_Parser` (e.g. with `AfmcSyntaxError` and `AxiomNode`) actually correct?**
  _`_Parser` has 25 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `ModuleNode` (e.g. with `compile_module()` and `CompiledBundle`) actually correct?**
  _`ModuleNode` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `parse_afmc()` (e.g. with `ModuleNode` and `main()`) actually correct?**
  _`parse_afmc()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `afmc-v2`, `ORACLE_PY`, `Checkpoints` to the rest of the system?**
  _11 weakly-connected nodes found - possible documentation gaps or missing edges._