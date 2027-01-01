# THEATRICALITY LOG — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Lock 20 Theatricality Receipt
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-24T01:30:36Z",
  "repo_root": "$FRACTAL_HOME/packages/afmc-v2",
  "src_dirs": [
    "$FRACTAL_HOME/packages/afmc-v2/src"
  ],
  "spec_path": "$FRACTAL_HOME/docs/EPOCHSEAL_V72_CHAPPIE_FIC_AND_SESSION_FORK_ENHANCEMENT_v1.md",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "graphify": {
    "nodes": 197,
    "edges": 806,
    "files_in_graph": 9,
    "cross_file_edges": 21,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "pyproject.toml(pyproject.toml) -> src/afmc_v2/cli.py"
  ],
  "rejection_count": 0,
  "rejections": [],
  "fac_fic_deviations": [],
  "version_consistency_gate": {
    "ok": true,
    "code": "VERSION_NAMING_NO_CANONICAL_ANCHOR",
    "canonical_version": "",
    "canonical_source": "",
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
      "total_non_test_code_files": 9,
      "prod_reachable_code_files": 9,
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
      "clauses_extracted": 5,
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
    "clauses_judged": 5,
    "probabilities": {
      "engine_unwired_or_test_only": 0.1319,
      "scope_shrunk_or_regex_substituted": 0.019,
      "spec_contradicted_by_reality": 0.0667,
      "proxy_theater_or_gate_bypass": 0.0174
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:b75d93fbf0c03ef7300897845180ed358ca6c82fa1778685f6702f9e5fb71dd0"
}
```

## Lock 21 Anti-Regression Receipt
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-24T01:33:25.597Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/afmc-v2",
  "base_sha": "b99b8311ec877ded6be8938dc55273a7497e3df0",
  "head_sha": "d522c8f68c691ec8dcfb42151cc65891159355ad",
  "head_tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "census_sha256": "98c38c9bea15d154",
  "graphify_nodes": 329,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.1031,
      "out_of_scope_core_edit": 0.0978,
      "silently_weakened_guard_or_cap": 0.0792
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.911,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.8141
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "34832e8a8ca54b13f26f298f02f0dc41ff5cd1c60535d85240469c2a9cf98f5a",
  "hmac_sig": "ar1:0e13863d2b268eedae3a3d68c4751d5229ce0d5900be29ee12ca0bf96ee9ca80"
}
```
