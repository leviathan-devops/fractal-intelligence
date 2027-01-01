# THEATRICALITY LOG — `fic-runtime-v2` `v2.1.1`

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fic-runtime-v2` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`main`)
- **Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Lock 20 Theatricality Receipt
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-23T22:56:50Z",
  "repo_root": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fic-runtime-v2"
  ],
  "spec_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "graphify": {
    "nodes": 99,
    "edges": 281,
    "files_in_graph": 10,
    "cross_file_edges": 9,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "hooks.json(plugins/fic-boot-conduit/hooks.json) -> plugins/fic-boot-conduit/scripts/boot_injector.py",
    "pyproject.toml(pyproject.toml) -> src/fic_v2/cli.py"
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
      "total_non_test_code_files": 6,
      "prod_reachable_code_files": 6,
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
      "clauses_extracted": 4,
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
    "clauses_judged": 4,
    "probabilities": {
      "engine_unwired_or_test_only": 0.0783,
      "scope_shrunk_or_regex_substituted": 0.0199,
      "spec_contradicted_by_reality": 0.0683,
      "proxy_theater_or_gate_bypass": 0.0184
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:21f6ef6c556b3345d6c28deca7603de4f4ef90e566df94067fe5659f9bf7383c"
}
```

## Lock 21 Anti-Regression Receipt
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-23T22:57:24.415Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "base_sha": "1cd6cdaa094e6c0589060051b815ce73aa81be6c",
  "head_sha": "f99919e2c83a21f703347ca612537681d9241d6e",
  "head_tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "census_sha256": "85f3042036e4dfb3",
  "graphify_nodes": 99,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.1184,
      "out_of_scope_core_edit": 0.0554,
      "silently_weakened_guard_or_cap": 0.2065
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.819,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.7582
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "df442838de7a6e3eebcd7311d9c3f3c0994a1acac9437216579166e4f32f1eee",
  "hmac_sig": "ar1:ea4f27a41367ed039e0a24b79b5e4277650227a1a57bac4eb37ef80e069e9c72"
}
```
