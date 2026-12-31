# TESTING LOG — `fractal-intel-mcp` `v1.0.1`

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`main`)
- **Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Phase A Census
```json
{
  "schema": "fate.phase-a-census.v2",
  "at": "2026-12-24T03:57:48Z",
  "project": "fractal-intel-mcp",
  "repo": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 5,
  "suites_passed": 5,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 4,
    "current_files": 5
  },
  "suites": [
    {
      "suite": "fractal-intel-mcp/tests/l1_fac_firewall_wal.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.64,
      "tail": "ver, runtime_layers, brain_job_supervisor, rg_ripwire_bridge, and substrate_health inside bwrap [398.29ms]\n\n 6 pass\n 0 fail\n 75 expect() calls\nRan 6 tests across 1 file. [633.00ms]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l1_sandbox_runtime.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 1.19,
      "tail": "s, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch [944.47ms]\n\n 2 pass\n 0 fail\n 60 expect() calls\nRan 2 tests across 1 file. [1188.00ms]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l2_stdio_wire_16tools.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 4.76,
      "tail": "ools + non-blocking async) > CLI --help and --version exit 0 immediately without blocking on stdin [209.87ms]\n\n 2 pass\n 0 fail\n 62 expect() calls\nRan 2 tests across 1 file. [4.75s]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l3_live_audits.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 103.22,
      "tail": "tdio real sealed fi_fasb_audit + fi_fisb_audit persist live fi_jobs rows in runs.sqlite (AC-4) [103183.67ms]\n\n 1 pass\n 0 fail\n 31 expect() calls\nRan 1 test across 1 file. [103.21s]"
    },
    {
      "suite": "fractal-intel-mcp/tests/l3_live_substrates.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 68.63,
      "tail": "-4/:8090/ACP positive paths: fi_fisb_drift, fi_fisb_seal_check, fi_fisb_triage, fi_fasb_triage [66756.28ms]\n\n 6 pass\n 0 fail\n 129 expect() calls\nRan 6 tests across 1 file. [68.62s]"
    }
  ],
  "census_sha256": "3c26237d32b58cae",
  "hmac_sig": "pa1:de83d535b0fa6c4d0a11937d89d84ac5546c69310c7c0f527c402ce78bc756e6"
}
```

## Stage 1.5 PBT Receipt
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-24T03:57:51Z",
  "project": "fractal-intel-mcp",
  "repo": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "spec_path": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fractal-intel-mcp_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 173,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 4,
  "total_mutants_caught": 4,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/fractal-intel-mcp/testing/pbt/fractal_intel_mcp_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fractal-intel-mcp_stage15_pbt_raw_fractal_intel_mcp_invariants.pbt.json",
      "sha256": "25ac2823272b3eb3bf1945eacdb56a31f2ec27fb676bde1ba6038096dc117e12",
      "run_id": "pbt-1798084671463-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 173,
      "mutants_caught": 4,
      "mutants_tested": 4,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:9e3b6cd03d2761eaf358590d5cebc338b9a51651376ce75561cbf09c39ea42fd"
}
```

## Phase B Receipt
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-24T03:57:53Z",
  "container": "fate-fractal-intel-mcp-84489",
  "repo_root": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "target_class": "cli_or_mcp_tool",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "simulated_host_manifest_sha256": "9c90674e14feac14",
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 12
  },
  "throw_ledger": {
    "positive_specific": 4,
    "negative_zero_misfire": 1,
    "generic_preemptions": 0,
    "grounded_in": [
      "runtime_audit.jsonl",
      "exec_audit.jsonl",
      "ast_cov_files=12",
      "cli_help_smoke=1",
      "sqlite_nonempty=1",
      "runtime_probe_stdout.txt"
    ],
    "negative_control_signals_observed": 1
  },
  "cli_entrypoint_smoke": {
    "ok": true,
    "bins_tested": 1,
    "results": [
      {
        "name": "fractal-intel-mcp",
        "source": "package.json:bin",
        "path": "$FRACTAL_HOME/packages/fractal-intel-mcp/bin/fractal-intel-mcp",
        "rc": 0,
        "ok": true,
        "stdout_head": "fractal-intel-mcp \u2014 Unified Fractal Intelligence MCP Server (v1.0.0)\n\nUSAGE:\n  fractal-intel-mcp            Start stdio JSON-RPC 2.0 MCP server (16 fi_* tools)\n  fractal-intel-mcp --help     Show this",
        "stderr_head": ""
      }
    ],
    "failures": []
  },
  "sqlite_nonempty_audit": {
    "ok": true,
    "dbs_checked": 1,
    "audited": [
      {
        "db": "$FRACTAL_HOME/state/fractal-intel-mcp/runs.sqlite",
        "tables": {
          "fi_job_events": 3,
          "fi_jobs": 1
        },
        "total_rows": 4,
        "ok": true
      }
    ],
    "failures": []
  },
  "fta_verdict_ok": true,
  "q_real_host_usecase_p": 0.8921,
  "plugin_class_waiver": null,
  "ab_regressions": [],
  "systemone_4layer": {
    "score_0_9": 8.411,
    "choice_class": {
      "argmax": "CLEAN_NO_DEFECT",
      "confidence": 0.9717,
      "probabilities": {
        "TR05_STUB_OR_ALWAYS_TRUE": 0.0035,
        "AR03_IMMUTABLE_ZONE_VIOLATION": 0.002,
        "AR12_SIMULATED_HOST_PROOF_MISSING": 0.0042,
        "VISUAL_TUI_DEFECT": 0.001,
        "CLEAN_NO_DEFECT": 0.9717,
        "AR05_TEST_EROSION": 0.0026,
        "AR08_SQL_OR_HTTP_DRIFT": 0.0024,
        "TR17_CONTAINER_RUNTIME_THEATER": 0.0051,
        "SILENT_FALLBACK_SLOP": 0.0036,
        "AR01_DROPPED_PROD_EDGE": 0.004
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
    "elapsed_s": 0.33,
    "stdout": "bun test v1.4.5 (a7733435c)",
    "stdout_head": "bun test v1.4.5 (a7733435c)",
    "stdout_tail": "bun test v1.4.5 (a7733435c)",
    "stderr_tail": "tests/l1_sandbox_runtime.test.ts:\n(pass) L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules) > FAC eval/query, OutputFirewall YAML + 32KB spill, ToolValidator, CanonReader, and JobStore [18.07ms]\n(pass) L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules) > CLI flags, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch [64.80ms]\n\n 2 pass\n 0 fail\n 60 expect() calls\nRan 2 tests across 1 file. [273.00ms]",
    "stdout_total_bytes": 27,
    "stderr_total_bytes": 467,
    "stdout_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/runtime_probe_stdout.txt"
  },
  "artifacts": {
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/runtime_audit.jsonl",
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/exec_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_coverage_report.json",
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/hook_injections",
    "exported_state_dir": "$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state"
  },
  "hmac_sig": "pb1:a4fe9cbe05b54856b791c7dd01f570a31ee5a264ed57c95278bf6558517b81d3"
}
```
