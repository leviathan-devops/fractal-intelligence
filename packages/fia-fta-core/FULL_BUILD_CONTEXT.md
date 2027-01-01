# FULL BUILD CONTEXT — `fia-fta-core` `v2.0.1`

> THIN_SESSION_WAIVER: Grounded library-substrate context reference (zero padding).

## Identity
- **Slug:** `fia-fta-core`
- **Version:** `v2.0.1`
- **Commit:** `09ff4aca23370cee7567936891fbbc2e90327b67`
- **Spec:** `docs/UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md`

## Codegraph Symbol Index (sample `shown=46` of `119` nodes)
| Kind | Symbol | File |
| :--- | :--- | :--- |
| `function` | `_ensure_fac_core_on_path` | `src/fia_fta_core/__init__.py` |
| `function` | `main` | `src/fia_fta_core/__main__.py` |
| `function` | `_detect_assert_and_comparator_erosion` | `src/fia_fta_core/anti_lobotomy.py` |
| `function` | `audit_diff` | `src/fia_fta_core/anti_lobotomy.py` |
| `function` | `detect_guard_deletions` | `src/fia_fta_core/anti_lobotomy.py` |
| `function` | `flush_hunk` | `src/fia_fta_core/anti_lobotomy.py` |
| `function` | `_build_tensor` | `src/fia_fta_core/cli.py` |
| `function` | `_cmd_anti_lobotomy` | `src/fia_fta_core/cli.py` |
| `function` | `_cmd_cauchy_solve` | `src/fia_fta_core/cli.py` |
| `function` | `_cmd_jesl_eval` | `src/fia_fta_core/cli.py` |
| `function` | `_cmd_matrix_eval` | `src/fia_fta_core/cli.py` |
| `function` | `_cmd_tensor_check` | `src/fia_fta_core/cli.py` |
| `function` | `_cmd_viterbi_solve` | `src/fia_fta_core/cli.py` |
| `function` | `_read_json_arg` | `src/fia_fta_core/cli.py` |
| `function` | `main` | `src/fia_fta_core/cli.py` |
| `class` | `JeslBridgeError` | `src/fia_fta_core/jesl_bridge.py` |
| `class` | `JeslEvalResult` | `src/fia_fta_core/jesl_bridge.py` |
| `class` | `TransformedSignal` | `src/fia_fta_core/jesl_bridge.py` |
| `method` | `__init__` | `src/fia_fta_core/jesl_bridge.py` |
| `function` | `_parse_score` | `src/fia_fta_core/jesl_bridge.py` |
| `function` | `_resolve_bun_binary` | `src/fia_fta_core/jesl_bridge.py` |
| `function` | `fta_eval` | `src/fia_fta_core/jesl_bridge.py` |
| `function` | `resolve_jesl_cli_path` | `src/fia_fta_core/jesl_bridge.py` |
| `function` | `transform_gateway_anchor` | `src/fia_fta_core/jesl_bridge.py` |
| `class` | `IntervalTree` | `src/fia_fta_core/tensor.py` |
| `function` | `assert_axis_variance` | `src/fia_fta_core/tensor.py` |
| `method` | `insert` | `src/fia_fta_core/tensor.py` |
| `function` | `_bun_exe` | `tests/test_cross_language_parity.py` |
| `function` | `_run_ts` | `tests/test_cross_language_parity.py` |
| `function` | `test_parity_cauchy_factor_graph` | `tests/test_cross_language_parity.py` |
| `function` | `test_parity_decision_matrix_and_live_jesl_cli` | `tests/test_cross_language_parity.py` |
| `function` | `test_parity_dual_polarity_field_and_viterbi_2best` | `tests/test_cross_language_parity.py` |
| `function` | `test_parity_stratified_tensor_and_axis_variance` | `tests/test_cross_language_parity.py` |
| `function` | `run_cli` | `tests/test_fta_core.py` |
| `function` | `test_anti_lobotomy_catches_assert_deletion_and_comparator_weakening` | `tests/test_fta_core.py` |
| `function` | `test_anti_lobotomy_closes_all_4_bypass_classes` | `tests/test_fta_core.py` |
| `function` | `test_anti_lobotomy_closes_blackhat_evasions_and_query_fp` | `tests/test_fta_core.py` |
| `function` | `test_assert_axis_variance_catches_uniform_and_empty_axes` | `tests/test_fta_core.py` |
| `function` | `test_cauchy_factor_graph_anchor_invariant_and_outlier_rejection` | `tests/test_fta_core.py` |
| `function` | `test_cli_live_subcommands_happy_and_fail_closed` | `tests/test_fta_core.py` |
| `function` | `test_decision_matrix_all_12_hard_vetoes_and_semantic_regimes` | `tests/test_fta_core.py` |
| `function` | `test_fac_core_reexports_and_single_cell_variance_guard` | `tests/test_fta_core.py` |
| `function` | `test_interval_tree_half_open_precision_and_ologn_scaling` | `tests/test_fta_core.py` |
| `function` | `test_jesl_bridge_live_and_fail_closed` | `tests/test_fta_core.py` |
| `function` | `test_stratified_tensor_valid_mask_no_synthetic_infill` | `tests/test_fta_core.py` |
| `function` | `test_viterbi_2best_and_dual_polarity_field` | `tests/test_fta_core.py` |

## Git History
```text
09ff4ac fix(fia-fta-core): wire pyproject.toml CLI through __main__ and package __init__ for 100% root reachability
3bc328f checkpoint(FIA-FTA-v2-Wave1B-FacSdk-ZeroBugs-Verified): Wave 1B B2 sealed: shadow DecisionMatrix/CauchyFactorGraph replaced with direct fac_core imports (-1,496 LOC), CLI added, 6 blueprint paths fixed, 16/16 pytest + FASB (0.9467) + FISB (0.9109) EXIT=0.
8e1766e fix(anti-lobotomy): close constant-arith, if-True wrap, len(const), -float('inf') diff, and generic .query FP (13/13 pass)
af92037 feat: initialize fia-fta-core Python 3.12 kernel with TS parity
```

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `29fccd3` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `29fccd3274ad661702a01fda92c03733769034d9` (`dirty=0`)
- **Unlocked Tree SHA-256:** `ff890c8b2f081a08f410cb6c96185f7448838109d135fa3dfbac0efda8c6a9a9`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9821153846153846`, `pb1=pb1:5cd491e45ae7b8640e92a04d8adc392d5b3b4ba6b9372d48d02c620bc96b19f9`, `pbt1=pbt1:e2bdb0fe0c70209e108b78c853807799e499c5feeabfe180951f3d6a4da13a36`, `ast_missed=0`, `sql_rows=0`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=130`, `tg1:90b4c5eedb0bde6e929c1ba8f994b363b1fe0bd8cb320aedd81cbadd7bc81ceb`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=1`, `ar1:b7ecde31848d2aa0529b0aec340a1bcf6c4d3524180335ac76650ae42334f4db`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=49`, `ses_d45363779ffeCDzDo1VWWPzoRx`), `C2=PASS` (`reads=25`, `ses_d45363728ffeVAFtBhxC2iPcNN`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** 1 ARG MEDIUM (anti_lobotomy.py:27) independently refuted as false positive on live regex test by research auditor 6db850af.


---

## v2.4.1 Live Verification & Hardening Refresh (2026-12-30T20:40:49Z)

- **HEAD:** `c6c0c29dfa142e5065c1e4f3c44168cb95a9f268` (`dirty=0`)
- **Key Delta:** Hardened `cli.py` `_cmd_viterbi_solve` to fail closed (`SCHEMA_MISMATCH`, exit 2) on empty/malformed steps/states/bool emissions, added `FTA-PBT-05` (`204` trials, `5/5` mutants), and verified live under FATE v4.5 `bwrap` (`pb1` score=`0.9816`, `kills=0`, `4/4` malformed viterbi blocked).
- **Receipts:** FATE v4.5 `bwrap` `pb1`=`ALLOW` (`score=0.9816`, `kills=0`, `hmac=pb1:e3f1b0b1ee1b5352`), `pbt`=`PASS` (`204` trials, `0` CE, `5/5` mutants, `sha=aa7a79c4df929fc0`), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections, `hmac=tg1:07f7518a805df5d3`), `pre-commit` ARG `ZERO_REGRESSIONS_DETECTED` (`ar1:0faf20d51c61af62`); full macro ACP ARG blocked by external `OPENCODE_GO_POOL_EXHAUSTED`.
