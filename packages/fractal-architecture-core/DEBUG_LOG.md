# DEBUG LOG — `fractal-architecture-core` `v1.0.3`

> THIN_SESSION_WAIVER: Exact root-cause -> fix -> verification ledger (zero padding).

### `FAC-01`
- **Symptom / Finding:** Sub-package TS manifests lacked `main` entrypoints (`fac-ts/package.json`, `fac-effect/package.json`) and `fac-py` lacked a `[project.scripts]` CLI entrypoint.
- **Fix Applied:** Added `main: ./src/index.ts` to both TS packages and added `fac_core.__main__:main` (`health`, `validate-mpse`) registered in `fac-py/pyproject.toml`, plus `~/.local/bin/fac-ctl` symlink.
- **Verification:** Reduced `TR-01` unreachable code from 95.2% -> 4.5% (`21/22` reachable) and exposed live `fac-core health` JSON telemetry.

### `FAC-02`
- **Symptom / Finding:** Broad `except Exception: return False, None` silent exception swallow in `fac-py/src/fac_core/anti_lobotomy.py:245` (`_eval_static_const`).
- **Fix Applied:** Narrowed exception handler to `(TypeError, ZeroDivisionError, ValueError, OverflowError)` with explicit `_LOGGER.debug(...)` diagnostics.
- **Verification:** Cleared `TR-05_SILENT_EXCEPTION_SWALLOW` to `0` swallows and drove Key-2 `:8090` `spec_contradicted_by_reality` from `0.9186` -> `0.2432` (`ZERO_CONTRADICTIONS`).

## Full `tg1:` Theatricality Receipt Excerpt
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-25T06:39:56Z",
  "repo_root": "$FRACTAL_HOME/packages/fractal-architecture-core",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fractal-architecture-core/fac-ts",
    "$FRACTAL_HOME/packages/fractal-architecture-core/fac-py",
    "$FRACTAL_HOME/packages/fractal-architecture-core/fac-effect",
    "$FRACTAL_HOME/packages/fractal-architecture-core/cli"
  ],
  "spec_path": "$FRACTAL_HOME/docs/FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "de436511869d9a14919afb178e8e7ecf3faca18b580afeb83d4945257a5ce3cd",
  "graphify": {
    "nodes": 946,
    "edges": 1777,
    "files_in_graph": 46,
    "cross_file_edges": 82,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "package.json:main(fac-effect/package.json) -> fac-effect/src/index.ts",
    "pyproject.toml(fac-py/pyproject.toml) -> fac-py/src/fac_core/__main__.py",
    "package.json:main(fac-ts/package.json) -> fac-ts/src/index.ts"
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
      "total_non_test_code_files": 22,
      "prod_reachable_code_files": 21,
      "dead_code_files_count": 1,
      "dead_code_pct": 4.5,
      "non_provenance_dead_count": 1,
      "non_provenance_dead_pct": 4.5,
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
      "clauses_extracted": 1,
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
      "ab_re
```

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `1330472` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `13304723a806610929607e2f19784be8433c6d81` (`dirty=0`)
- **Unlocked Tree SHA-256:** `37b823b656c94f0eaa63ea5f7663edca65e97a8395e6b92d9f99e8de4d21de2f`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9801538461538462`, `pb1=pb1:993bd442037583b6c29356419cef9dc0843c53ec6952441d30dd40db44ae4853`, `pbt1=pbt1:2ebcc56f6fd65dc08f71cd15a3694179eff897a66a6db70b2bd4f0f5be76117a`, `ast_missed=0`, `sql_rows=54`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=1364`, `tg1:9a244a0ff6eb6c48e9c443b34248a00383f71bff68412a8b82bdb1d43c7e33c6`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:7cb4014ba755575a66e60a0c8ea9c35a54c1f3314b3567f84d5a8bdd2dca8eb8`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=29`, `ses_d43c5c9baffe43RTb6i4MZFZKb`), `C2=PASS` (`reads=55`, `ses_d43c5c96cffea1YMhxI4ulQ0aH`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** All 5 IMMUTABLE_ZONES bit-exact intact; leftover pre-unlock testing_lifecycle_ledger.json remains in reports dir outside repo.


---

## v2.4.0 Real-World Live Dogfood, PBT & Anti-Bypass Hardening (2026-12-30T02:31:29Z)

- **Sealed Checkpoint Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`HEAD -> af8701d4a1bede4a33e027b297545a2d44ff41e9`)
- **Key Delta:** Iterative regex wrapper peeling (`countWordAlternations` / `count_word_alts`), ACP cold-boot retry + diagnostics, and `FAC-PBT-05` (`215` trials, `5/5` mutants killed).
- **GFY v4.5 Non-Toy Verification:** `pb1` score=`0.9829` (`51` live SQLite rows, `0` zombies), `pbt1`=`PASS` (`5` props, `215` trials, `0` CE, `5/5` mutants), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections), `ar1`=`ZERO_REGRESSIONS_DETECTED` (`0` rejections), `C1`=`PASS` (`72` reads), `C2`=`PASS` (`62` reads) -> **`RELEASE_GATE_UNLOCKED`**.
- **Independent Blind Zero-Trust Audit (`ca3e3f8f`):** Verified with zero hard frauds across all raw receipts, live `pbt verify-receipt`, exported SQLite DBs, and 3 real-world crash-test scenarios.
