# THEATRICALITY LOG — `fractal-intel-mcp` `v1.0.1`

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`main`)
- **Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Lock 20 Theatricality Receipt
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-24T03:57:56Z",
  "repo_root": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fractal-intel-mcp/src"
  ],
  "spec_path": "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "graphify": {
    "nodes": 144,
    "edges": 438,
    "files_in_graph": 12,
    "cross_file_edges": 34,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "package.json:main(package.json) -> src/mcp_server.ts",
    "package.json:bin.fractal-intel-mcp(package.json) -> bin/fractal-intel-mcp"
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
      "total_non_test_code_files": 12,
      "prod_reachable_code_files": 12,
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
      "engine_unwired_or_test_only": 0.133,
      "scope_shrunk_or_regex_substituted": 0.019,
      "spec_contradicted_by_reality": 0.0819,
      "proxy_theater_or_gate_bypass": 0.0151
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:086a3e4cbb8313df9f248a95381ae24a256853e80e6bd402d80dee4e4469ca45"
}
```

## Lock 21 Anti-Regression Receipt
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-24T03:58:54.187Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/fractal-intel-mcp",
  "base_sha": "7173e91073943cfd682a3a81c5c4f302ffb772ca",
  "head_sha": "e0fee8eec3c41809903b496e98f486731b56548f",
  "head_tree_sha256": "0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884",
  "census_sha256": "3c26237d32b58cae",
  "graphify_nodes": 229,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.0464,
      "out_of_scope_core_edit": 0.0661,
      "silently_weakened_guard_or_cap": 0.0567
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.592,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.8754
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "f383076bd1d13b898195f3e40659116dd15750a7bdd704b766d3fb785163cb36",
  "hmac_sig": "ar1:d88327b7466e3256626fa70ca01e79df62dedbd4f5b782ef5140dad4285a570a"
}
```
