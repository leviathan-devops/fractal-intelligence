# THEATRICALITY LOG — `fia-engine` `v2.1.1`

- **Package:** `fia-engine` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`main`)
- **Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Lock 20 Theatricality Receipt
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-24T00:15:31Z",
  "repo_root": "$FRACTAL_HOME/packages/fia-engine",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fia-engine/src"
  ],
  "spec_path": "$FRACTAL_HOME/docs/UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "graphify": {
    "nodes": 121,
    "edges": 392,
    "files_in_graph": 7,
    "cross_file_edges": 15,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "package.json:main(package.json) -> src/cli.ts",
    "package.json:bin.fia-engine(package.json) -> bin/fia-engine"
  ],
  "rejection_count": 0,
  "rejections": [],
  "fac_fic_deviations": [],
  "version_consistency_gate": {
    "ok": true,
    "code": "VERSION_NAMING_CONSISTENT",
    "canonical_version": "v1.0.0",
    "canonical_source": "manifest:package.json",
    "checked": [],
    "mismatches": []
  },
  "sopk_semantic_naming_gate": {
    "status": "SKIPPED_NOT_REQUESTED",
    "ok": true,
    "rejections": []
  },
  "key1": {
    "tr01_dead_modules": {
      "total_non_test_code_files": 7,
      "prod_reachable_code_files": 7,
      "dead_code_files_count": 0,
      "dead_code_pct": 0.0,
      "non_provenance_dead_count": 0,
      "non_provenance_dead_pct": 0.0,
      "provenance_manifests": []
    },
    "tr02_test_only_orphans": {
      "orphans_found": [],
      "count": 0
    },
    "tr03_dead_producers_and_chokes": {
      "dead_producers": [],
      "choke_straws": []
    },
    "tr04_sticker_swaps": {
      "alias_collapses": [],
      "engine_substitutions": []
    },
    "tr05_swallows_and_stubs": {
      "silent_swallows_count": 0,
      "silent_swallows_sample": [],
      "always_true_stubs": []
    },
    "tr06_runtime_reality": {
      "skipped": false,
      "container_mode": true,
      "anomalies": []
    },
    "tr07_claim_diff": {
      "skipped": false,
      "mismatches": []
    },
    "tr08_spec_binding": {
      "clauses_extracted": 8,
      "unbound_artifacts": []
    },
    "tr09_light_switch_and_health_ping": {
      "health_ping_engines": [],
      "light_switches": [],
      "unconsumed_audit_prose": []
    },
    "tr10_armed_overrides_and_forged_green": {
      "forged_or_override_hits": [],
      "armed_calibration_overrides": []
    },
    "tr11_self_defeating_contracts": {
      "landmines": [],
      "live_sqlite_schema_drifts": [],
      "threshold_contradictions": []
    },
    "tr12_test_and_manifest_theater": {
      "unknown_assertion_keys": [],
      "vacuous_probes": [],
      "zero_assert_tests": [],
      "fake_test_schemas": []
    },
    "tr13_headless_and_daemon_substitution": {
      "headless_wrapper_hits": [],
      "agy_print_scripting_hits": [],
      "daemon_as_gui_hits": [],
      "entrypoint_mismatches": []
    },
    "tr14_release_gate_and_deploy_drift": {
      "stale_ledgers": [],
      "ungated_deploys": []
    },
    "tr15_spec_laundering_and_consumer_slop": {
      "spec_laundering": [],
      "consumer_slop": [],
      "oracle_conflation": []
    },
    "tr16_security_surface_parity": {
      "hook_side_doors": [],
      "fastpath_tool_drops": [],
      "unprotected_keys": [],
      "underscore_enum_traps": []
    },
    "tr17_container_runtime_theater": {
      "kill_trips": [],
      "unsanctioned_execs": [],
      "noop_captures": [],
      "stub_scripts": [],
      "ab_regressions": []
    },
    "tr18_hardcoded_gemini_codenames": {
      "hardcoded_codenames": [],
      "count": 0
    }
  },
  "key2": {
    "status": "ZERO_CONTRADICTIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "clauses_judged": 8,
    "probabilities": {
      "engine_unwired_or_test_only": 0.07,
      "scope_shrunk_or_regex_substituted": 0.0158,
      "spec_contradicted_by_reality": 0.0654,
      "proxy_theater_or_gate_bypass": 0.0119
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:b4d46e468b829b418c2ee52acf49420bc21ec5db3b392b8f8075045d2bacafd6"
}
```

## Lock 21 Anti-Regression Receipt
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-24T00:19:46.335Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/fia-engine",
  "base_sha": "4e42d184d2612bd8435dc92608d3f0244f661b2a",
  "head_sha": "42b4573099cbb87f205cfc3196457e2444a719a4",
  "head_tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "census_sha256": "236f34f114f2f9ca",
  "graphify_nodes": 320,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.0392,
      "out_of_scope_core_edit": 0.0591,
      "silently_weakened_guard_or_cap": 0.0502
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.483,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.8918
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "9027ffad6adc4fde354e8d6bc00cc5d819efe33c2808e42dcdec6a045b1c0bc0",
  "hmac_sig": "ar1:11bf595ca430fdf3c759453edc2624aa3cf8697323669bd2114fe6768ec2fda7"
}
```
