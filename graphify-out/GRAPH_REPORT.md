# Graph Report - fic-runtime-v2  (2026-12-30)

## Corpus Check
- 21 files · ~29,105 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 126 nodes · 244 edges · 13 communities (9 shown, 4 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0d541f3f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ab_harness.py
- verify_manifest
- fic_v2/boot_injector.py
- scripts/boot_injector.py
- FIC Runtime v2.1 Specification
- test_fic_v2.py
- AFMC v2 L1 Conduit Compiler
- FIA / FTA Tensor Kernel
- fic-runtime-v2 — Checkpoint Manifest
- __init__.py
- fic_runtime_invariants.pbt.ts
- VISUAL_CHECKPOINTS_LOG.md
- fic-runtime-v2

## God Nodes (most connected - your core abstractions)
1. `verify_manifest()` - 17 edges
2. `compile_conduit()` - 16 edges
3. `LightAcpUnavailableError` - 13 edges
4. `ColdLightAcpSession` - 13 edges
5. `ConduitCompileError` - 13 edges
6. `run_ab_suite()` - 12 edges
7. `evaluate_hook()` - 12 edges
8. `evaluate_hook()` - 9 edges
9. `run_single_trial()` - 9 edges
10. `main()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `handle()` --uses--> `ConduitCompileError`  [INFERRED]
  testing/pbt/fic_pbt_oracle.py → src/fic_v2/conduit_compiler.py
- `test_boot_injector_fails_closed_on_missing_or_mismatched_manifest()` --uses--> `ConduitCompileError`  [INFERRED]
  tests/test_fic_v2.py → src/fic_v2/conduit_compiler.py
- `test_ab_harness_model_ban_and_zero_regex_8090_scorer()` --uses--> `ColdLightAcpSession`  [INFERRED]
  tests/test_fic_v2.py → src/fic_v2/ab_harness.py
- `test_jesl_v3_fta_eval_composite_gate()` --calls--> `run_ab_suite()`  [EXTRACTED]
  tests/test_fic_v2.py → src/fic_v2/ab_harness.py
- `test_boot_injector_fails_closed_on_missing_or_mismatched_manifest()` --calls--> `load_verified_conduit()`  [EXTRACTED]
  tests/test_fic_v2.py → src/fic_v2/boot_injector.py

## Import Cycles
- None detected.

## Communities (13 total, 4 thin omitted)

### Community 0 - "ab_harness.py"
Cohesion: 0.14
Nodes (19): CodingBenchmarkTask, Exception, ColdLightAcpSession, __getattr__(), LightAcpUnavailableError, main(), normalize_hydrogen_model(), Any (+11 more)

### Community 1 - "verify_manifest"
Cohesion: 0.20
Nodes (21): CompiledBundle, main(), FIC Runtime v2.1 Command-Line Interface: compile, verify, hook, bench., _check_markers_and_budget(), compile_conduit(), ConduitCompileError, _extract_bundle_cards(), main() (+13 more)

### Community 2 - "fic_v2/boot_injector.py"
Cohesion: 0.37
Nodes (12): _already_injected(), _conv_id_from_payload(), evaluate_hook(), is_subagent_payload(), _is_valid_sha256_hex(), load_verified_conduit(), main(), _mark_injected() (+4 more)

### Community 3 - "scripts/boot_injector.py"
Cohesion: 0.37
Nodes (12): _already_injected(), _conv_id_from_payload(), evaluate_hook(), is_subagent_payload(), _is_valid_sha256_hex(), load_verified_conduit(), main(), _mark_injected() (+4 more)

### Community 4 - "FIC Runtime v2.1 Specification"
Cohesion: 0.17
Nodes (11): 1. Purpose and Scope, 2. System Architecture and Data Flow, 3. Core Components and Exact File Anchors, 4.1 Direct `afmc-v2` Compilation, Byte Budget & 22-Card Certified Inventory, 4.2 Anchored 22-Card Certified Inventory (`22` AU Canon Disk + `0` Pending Mailbox), 4.3 Staged Lock-1 Standalone Plugin & Fail-Closed `SessionStart` Injection, 4.4 Zero-Regex `:8090` + `FASB` Multi-Turn Coding A/B Harness (`FIC-AX-04`), 4. Formal Invariants and Fail-Closed Gates (+3 more)

### Community 5 - "test_fic_v2.py"
Cohesion: 0.27
Nodes (8): CaptureFixture, MonkeyPatch, Path, End-to-end verification tests for FIC Runtime v2.1 (AFMC v2.1 compiled, Lock-1…, test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(), test_boot_injector_foreign_cwd_subagent_and_dedupe(), test_jesl_v3_fta_eval_composite_gate(), test_staged_lock1_plugin_isolation_and_foreign_cwd()

### Community 6 - "AFMC v2 L1 Conduit Compiler"
Cohesion: 0.50
Nodes (3): AFMC v2 L1 Conduit Compiler, Commands, Hard Contracts

### Community 7 - "FIA / FTA Tensor Kernel"
Cohesion: 0.50
Nodes (3): FIA / FTA Tensor Kernel, Mandatory Primitives, Retrieval & Gates

### Community 9 - "__init__.py"
Cohesion: 0.33
Nodes (5): __getattr__(), Any, FIC v2.1 (Fractal Intelligence Core v2.1) verification-first runtime package., handle(), main()

## Knowledge Gaps
- **17 isolated node(s):** `fic-runtime-v2`, `ORACLE_PY`, `Checkpoints`, `fic-runtime-v2 — Visual Checkpoints Log`, `1. Purpose and Scope` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `LightAcpUnavailableError` connect `ab_harness.py` to `verify_manifest`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Why does `verify_manifest()` connect `verify_manifest` to `ab_harness.py`, `__init__.py`, `test_fic_v2.py`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `ConduitCompileError` (e.g. with `main()` and `handle()`) actually correct?**
  _`ConduitCompileError` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `fic-runtime-v2`, `ORACLE_PY`, `Checkpoints` to the rest of the system?**
  _17 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ab_harness.py` be split into smaller, more focused modules?**
  _Cohesion score 0.13793103448275862 - nodes in this community are weakly interconnected._