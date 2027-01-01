# DEBUG LOG — `fia-fta-core` `v2.0.1`

> THIN_SESSION_WAIVER: Exact root-cause -> fix -> verification ledger (zero padding).

### `FIAFTA-01`
- **Symptom / Finding:** Unreachable `__init__.py` and `__main__.py` (`2/8 = 25.0%` dead code under `TR-01`) when `pyproject.toml` pointed directly to `cli:main` and `cli.py` bypassed `__init__.py`.
- **Fix Applied:** Wired `pyproject.toml` `[project.scripts]` `fia-fta-core = fia_fta_core.__main__:main` matching live `~/.local/bin/fia-fta-core` (`python3 -m fia_fta_core`) and routed `cli.py` imports through package `__init__.py`.
- **Verification:** Achieved `8/8` (`100.0%`, `0.0%` dead code) organic reachability, `0` silent swallows, `16/16` pytest PASS, and full `tg1:` `ZERO_REJECTIONS_DETECTED`.

## Full `tg1:` Theatricality Receipt Excerpt
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-25T06:39:56Z",
  "repo_root": "$FRACTAL_HOME/packages/fia-fta-core",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fia-fta-core/src"
  ],
  "spec_path": "$FRACTAL_HOME/docs/UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "90d891746a638919fcbd2419a06143d14a5d74ea4e2428ec39f8a85d884a0db2",
  "graphify": {
    "nodes": 67,
    "edges": 159,
    "files_in_graph": 8,
    "cross_file_edges": 12,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "pyproject.toml(pyproject.toml) -> src/fia_fta_core/__main__.py"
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
      "total_non_test_code_files": 8,
      "prod_reachable_code_files": 8,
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
      "container_mode": false,
      "anomalies": []
    },
    "tr07_claim_diff": {
      "skipped": true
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
      "engine_unwired_or_test_only": 0.0684,
      "scope_shrunk_or_regex_substituted": 0.0134,
      "spec_contradicted_by_reality": 0.0627,
      "proxy_theater_or_gate_bypass": 0.0129
    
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
