# TESTING LOG — `fic-runtime-v2` `v2.1.1`

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fic-runtime-v2` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`main`)
- **Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Phase A Census
```json
{
  "schema": "fate.phase-a-census.v2",
  "at": "2026-12-23T22:55:32Z",
  "project": "fic-runtime-v2",
  "repo": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 1,
  "suites_passed": 1,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 1,
    "current_files": 1
  },
  "suites": [
    {
      "suite": "fic-runtime-v2/tests/test_fic_v2.py",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 26.34,
      "tail": "collected 7 items\n\ntests/test_fic_v2.py .......                                             [100%]\n\n============================== 7 passed in 25.68s =============================="
    }
  ],
  "census_sha256": "85f3042036e4dfb3",
  "hmac_sig": "pa1:f7ca34549502ebbeef9bcf9aacc94dd8a53f1efa147c126d9ddad1b35289530e"
}
```

## Stage 1.5 PBT Receipt
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-23T22:55:37Z",
  "project": "fic-runtime-v2",
  "repo": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "spec_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fic-runtime-v2_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 132,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 4,
  "total_mutants_caught": 4,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/fic-runtime-v2/testing/pbt/fic_runtime_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fic-runtime-v2_stage15_pbt_raw_fic_runtime_invariants.pbt.json",
      "sha256": "a16aab372b9bb2ada8325c8c1fd2cd231187e03e58c0349ac87ab874a7633002",
      "run_id": "pbt-1798066536970-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 132,
      "mutants_caught": 4,
      "mutants_tested": 4,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:ef09a6fe71388de37709c16eecdecc360595e44cbf1676bcef4a71f9162f6549"
}
```

## Phase B Receipt
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-23T22:56:49.757894+00:00",
  "container": "fate-fic-runtime-v2-66505",
  "target_class": "agy_plugin",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "simulated_host_manifest_sha256": "69097209dba93941",
  "deploy_script_ok": true,
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "headed_turns_with_tools": 4,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 5
  },
  "throw_ledger": {
    "positive_specific": 2,
    "negative_zero_misfire": 2,
    "generic_preemptions": 0
  },
  "hook_captures": {
    "count": 1,
    "max_wakeup_bytes": 0,
    "wakeup_expected": false,
    "protojson_abi_ok": true,
    "enabled_events": [
      "SessionStart"
    ],
    "observed_events": [
      "SessionStart"
    ],
    "protojson_violations": []
  },
  "outcome_counters": {
    "cards_passed": 4
  },
  "fta_verdict_ok": true,
  "q_real_host_usecase_p": 0.7283,
  "artifacts": {
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/exec_audit.jsonl",
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/runtime_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_coverage_report.json",
    "container_transcript_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/container_transcript.jsonl",
    "exported_sqlite_paths": [],
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/hook_injections",
    "screenshot_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_jesl_final.png"
  },
  "hmac_sig": "pb1:45b805cae4463a80bec87a796afba54d001b4e74faa9a34e5cd3341d395d1fdc"
}
```
