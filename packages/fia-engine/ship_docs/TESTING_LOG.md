# TESTING LOG — `fia-engine` `v2.1.1`

- **Package:** `fia-engine` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`main`)
- **Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Phase A Census
```json
{
  "schema": "fate.phase-a-census.v2",
  "at": "2026-12-24T00:15:25Z",
  "project": "fia-engine",
  "repo": "$FRACTAL_HOME/packages/fia-engine",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 4,
  "suites_passed": 4,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 3,
    "current_files": 4
  },
  "suites": [
    {
      "suite": "fia-engine/tests/bwrap_connectors.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.14,
      "tail": ") > PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV [0.69ms]\n\n 2 pass\n 0 fail\n 10 expect() calls\nRan 2 tests across 1 file. [136.00ms]"
    },
    {
      "suite": "fia-engine/tests/connectors.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 1.15,
      "tail": "2 (fasb): PlutusFiaConnector rejects null/string/boolean OHLCV values instead of coercing to 0 [5.70ms]\n\n 11 pass\n 0 fail\n 89 expect() calls\nRan 11 tests across 1 file. [1149.00ms]"
    },
    {
      "suite": "fia-engine/tests/parity.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.46,
      "tail": "al/bin/fia-fta-core Python) > solveViterbi2Best & DecisionMatrix wire parity including -Infinity [93.27ms]\n\n 5 pass\n 0 fail\n 34 expect() calls\nRan 5 tests across 1 file. [455.00ms]"
    },
    {
      "suite": "fia-engine/tests/planner.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.17,
      "tail": "() detects out-of-band parent_anchors and dual-column polarity_forces tampering via state_sha256 [14.39ms]\n\n 9 pass\n 0 fail\n 58 expect() calls\nRan 9 tests across 1 file. [169.00ms]"
    }
  ],
  "census_sha256": "236f34f114f2f9ca",
  "hmac_sig": "pa1:fdc2588b940fa6e9bb1cbfc40164dfeaa73f177159f54bc515d1341bc9c656b8"
}
```

## Stage 1.5 PBT Receipt
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-24T00:15:29Z",
  "project": "fia-engine",
  "repo": "$FRACTAL_HOME/packages/fia-engine",
  "spec_path": "$FRACTAL_HOME/docs/UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fia-engine_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 172,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 4,
  "total_mutants_caught": 4,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/fia-engine/testing/pbt/fia_engine_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fia-engine_stage15_pbt_raw_fia_engine_invariants.pbt.json",
      "sha256": "3a504993e1297fc5e9911576838fb45979b1bbba693a58b8e7cb95f0b397c727",
      "run_id": "pbt-1798071329255-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 172,
      "mutants_caught": 4,
      "mutants_tested": 4,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:28bc6bdb03ce1e9fb4033ecaa7f30ba6135394ea35ffbcccd80d93453b213b11"
}
```

## Phase B Receipt
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-24T00:15:31Z",
  "container": "fate-fia-engine-71323",
  "repo_root": "$FRACTAL_HOME/packages/fia-engine",
  "target_class": "cli_or_mcp_tool",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "simulated_host_manifest_sha256": "09d44a13861f44a8",
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 6
  },
  "throw_ledger": {
    "positive_specific": 3,
    "negative_zero_misfire": 1,
    "generic_preemptions": 0,
    "grounded_in": [
      "runtime_audit.jsonl",
      "exec_audit.jsonl",
      "ast_cov_files=6",
      "cli_help_smoke=1",
      "runtime_probe_stdout.txt"
    ],
    "negative_control_signals_observed": 2
  },
  "cli_entrypoint_smoke": {
    "ok": true,
    "bins_tested": 1,
    "results": [
      {
        "name": "fia-engine",
        "source": "package.json:bin",
        "path": "$FRACTAL_HOME/packages/fia-engine/bin/fia-engine",
        "rc": 0,
        "ok": true,
        "stdout_head": "fia-engine \u2014 Stateful Bun + Effect-TS FIA/FTA Planner CLI\n\nUSAGE:\n  fia-engine freeze-anchor <json-or--> [--db <sqlite>]\n  fia-engine add-wall      <json-or--> [--db <sqlite>]\n  fia-engine step       ",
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
  "q_real_host_usecase_p": 0.9005,
  "plugin_class_waiver": null,
  "ab_regressions": [],
  "systemone_4layer": {
    "score_0_9": 7.911,
    "choice_class": {
      "argmax": "CLEAN_NO_DEFECT",
      "confidence": 0.9559,
      "probabilities": {
        "SILENT_FALLBACK_SLOP": 0.0043,
        "TR17_CONTAINER_RUNTIME_THEATER": 0.0092,
        "AR05_TEST_EROSION": 0.0044,
        "TR05_STUB_OR_ALWAYS_TRUE": 0.0054,
        "CLEAN_NO_DEFECT": 0.9559,
        "AR03_IMMUTABLE_ZONE_VIOLATION": 0.0028,
        "VISUAL_TUI_DEFECT": 0.0015,
        "AR08_SQL_OR_HTTP_DRIFT": 0.0029,
        "AR12_SIMULATED_HOST_PROOF_MISSING": 0.0082,
        "AR01_DROPPED_PROD_EDGE": 0.0054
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
    "elapsed_s": 0.14,
    "stdout": "bun test v1.4.5 (a7733435c)",
    "stdout_head": "bun test v1.4.5 (a7733435c)",
    "stdout_tail": "bun test v1.4.5 (a7733435c)",
    "stderr_tail": "tests/bwrap_connectors.test.ts:\n(pass) Bwrap-safe Connectors (unfiltered) > SweFiaConnector validates AtomicJeslBugCard.v2, rejects unknown hard_vetoes & cyclic DAG [18.65ms]\n(pass) Bwrap-safe Connectors (unfiltered) > PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV [0.49ms]\n\n 2 pass\n 0 fail\n 10 expect() calls\nRan 2 tests across 1 file. [119.00ms]",
    "stdout_total_bytes": 27,
    "stderr_total_bytes": 395,
    "stdout_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/runtime_probe_stdout.txt"
  },
  "artifacts": {
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/runtime_audit.jsonl",
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/exec_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_coverage_report.json",
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/hook_injections",
    "exported_state_dir": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state"
  },
  "hmac_sig": "pb1:ffe893b242c2800fc3eacb042bef05406bb717051636e687c341b3005a338ed9"
}
```
