# TESTING LOG — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Phase A Census
```json
{
  "schema": "fate.phase-a-census.v2",
  "at": "2026-12-24T01:30:27Z",
  "project": "afmc-v2",
  "repo": "$FRACTAL_HOME/packages/afmc-v2",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 2,
  "suites_passed": 2,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 2,
    "current_files": 2
  },
  "suites": [
    {
      "suite": "afmc-v2/tests/test_afmc_v2.py",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 3.94,
      "tail": "...................                                                      [100%]\n19 passed in 3.11s"
    },
    {
      "suite": "afmc-v2/tests/test_afmc_v2_1.py",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 7.45,
      "tail": ".............                                                            [100%]\n13 passed in 6.60s"
    }
  ],
  "census_sha256": "98c38c9bea15d154",
  "hmac_sig": "pa1:6f6f094c7d9f901133a13ef5f2ba02bead4bd04985082758b1d050f50a047342"
}
```

## Stage 1.5 PBT Receipt
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-24T01:30:33Z",
  "project": "afmc-v2",
  "repo": "$FRACTAL_HOME/packages/afmc-v2",
  "spec_path": "$FRACTAL_HOME/docs/EPOCHSEAL_V72_CHAPPIE_FIC_AND_SESSION_FORK_ENHANCEMENT_v1.md",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/afmc-v2_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 132,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 3,
  "total_mutants_caught": 3,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/afmc-v2/testing/pbt/afmc_v2_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/afmc-v2_stage15_pbt_raw_afmc_v2_invariants.pbt.json",
      "sha256": "71c9f3f678034510764e97b27f1f28ccd1ab533a33ee7660818c4e0ef45350b2",
      "run_id": "pbt-1798075832738-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 132,
      "mutants_caught": 3,
      "mutants_tested": 3,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:88d8e330cf85da2edb564e91cb40e0020ea71be0c194ee0ec75dd297791cb5c4"
}
```

## Phase B Receipt
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-24T01:30:35Z",
  "container": "fate-afmc-v2-75816",
  "repo_root": "$FRACTAL_HOME/packages/afmc-v2",
  "target_class": "cli_or_mcp_tool",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "simulated_host_manifest_sha256": "d0afb55c35451442",
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 8
  },
  "throw_ledger": {
    "positive_specific": 3,
    "negative_zero_misfire": 1,
    "generic_preemptions": 0,
    "grounded_in": [
      "runtime_audit.jsonl",
      "exec_audit.jsonl",
      "ast_cov_files=8",
      "cli_help_smoke=2",
      "runtime_probe_stdout.txt"
    ],
    "negative_control_signals_observed": 5
  },
  "cli_entrypoint_smoke": {
    "ok": true,
    "bins_tested": 2,
    "results": [
      {
        "name": "afmc",
        "source": "pyproject.toml:[project.scripts]",
        "path": "$FRACTAL_HOME/packages/afmc-v2/pyproject.toml#afmc_v2.cli:main",
        "rc": 0,
        "ok": true,
        "stdout_head": "usage: afmc-v2 [-h] [--version]\n               {compile,check,verify-gate,emit-jesl,emit-psycho,bench} ...\n\nAFMC v2.1 Compiler & afmc-test Verification CLI\n\npositional arguments:\n  {compile,check,veri",
        "stderr_head": ""
      },
      {
        "name": "afmc-v2",
        "source": "pyproject.toml:[project.scripts]",
        "path": "$FRACTAL_HOME/packages/afmc-v2/pyproject.toml#afmc_v2.cli:main",
        "rc": 0,
        "ok": true,
        "stdout_head": "usage: afmc-v2 [-h] [--version]\n               {compile,check,verify-gate,emit-jesl,emit-psycho,bench} ...\n\nAFMC v2.1 Compiler & afmc-test Verification CLI\n\npositional arguments:\n  {compile,check,veri",
        "stderr_head": ""
      }
    ],
    "failures": []
  },
  "sqlite_nonempty_audit": {
    "ok": true,
    "dbs_checked": 0,
    "audited": [],
    "failures": []
  },
  "fta_verdict_ok": true,
  "q_real_host_usecase_p": 0.9383,
  "plugin_class_waiver": null,
  "ab_regressions": [],
  "systemone_4layer": {
    "score_0_9": 8.513,
    "choice_class": {
      "argmax": "CLEAN_NO_DEFECT",
      "confidence": 0.9711,
      "probabilities": {
        "TR17_CONTAINER_RUNTIME_THEATER": 0.0049,
        "AR12_SIMULATED_HOST_PROOF_MISSING": 0.0043,
        "AR08_SQL_OR_HTTP_DRIFT": 0.0021,
        "AR01_DROPPED_PROD_EDGE": 0.0042,
        "AR03_IMMUTABLE_ZONE_VIOLATION": 0.0022,
        "AR05_TEST_EROSION": 0.0027,
        "VISUAL_TUI_DEFECT": 0.0011,
        "TR05_STUB_OR_ALWAYS_TRUE": 0.0039,
        "SILENT_FALLBACK_SLOP": 0.0036,
        "CLEAN_NO_DEFECT": 0.9711
      }
    },
    "verdict": "ALLOW",
    "recommended_effort": "high",
    "primitives_used": [
      "score",
      "noul",
      "choice"
    ]
  },
  "domain_runtime_proof": {
    "verified_artifacts": 1,
    "exported_probe_outputs": [
      "runtime_probe_stdout.txt"
    ],
    "bwrap_isolated": true,
    "probe_rc": 0,
    "elapsed_s": 0.45,
    "stdout": "(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError\n(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError\n(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError\n(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError\n(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS\n7 passed, 0 failed\n{\n  \"ok\": true,\n  \"l1_bytes\": 495,\n  \"controls_verified\": [\n    \"pep562_unknown_attr_rejected\",\n    \"runtime_proof_gate_compiled\",\n    \"valid_ref_verified\",\n    \"broken_ref_rejected\",\n    \"l1_budget_overflow_rejected\",\n    \"syntax_error_rejected\",\n    \"ab_regression_gate_positive_and_negative\"\n  ]\n}",
    "stdout_head": "(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError\n(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError\n(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError\n(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError\n(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS\n7 passed, 0 failed\n{\n  \"ok\": true,\n  \"l1_bytes\": 495,\n  \"controls_verified\": [\n    \"pep562_unknown_attr_rejected\",\n    \"runtime_proof_gate_compiled\",",
    "stdout_tail": "(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError\n(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError\n(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS\n7 passed, 0 failed\n{\n  \"ok\": true,\n  \"l1_bytes\": 495,\n  \"controls_verified\": [\n    \"pep562_unknown_attr_rejected\",\n    \"runtime_proof_gate_compiled\",\n    \"valid_ref_verified\",\n    \"broken_ref_rejected\",\n    \"l1_budget_overflow_rejected\",\n    \"syntax_error_rejected\",\n    \"ab_regression_gate_positive_and_negative\"\n  ]\n}",
    "stderr_tail": "",
    "stdout_total_bytes": 765,
    "stderr_total_bytes": 0,
    "stdout_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/runtime_probe_stdout.txt"
  },
  "artifacts": {
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/runtime_audit.jsonl",
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/exec_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_coverage_report.json",
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/hook_injections",
    "exported_state_dir": "$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state"
  },
  "hmac_sig": "pb1:89aeb9d16a18681da4894bf4776113a23cb82adac6a379dab27596788f247f5e"
}
```
