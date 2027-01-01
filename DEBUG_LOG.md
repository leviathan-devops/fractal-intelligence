# DEBUG LOG — `jesl-v3-kernel` `v3.0.2`

> THIN_SESSION_WAIVER: Exact root-cause -> fix -> verification ledger (zero padding).

### `JESL-01`
- **Symptom / Finding:** Key-order-sensitive `JSON.stringify` equality + empty `catch { return false }` `TR-05` silent exception swallow in `nodes/config-lock.ts:14`.
- **Fix Applied:** Replaced local `deepEqual` with shared recursive `canonicalDeepEq` imported from `nodes/math-eval.ts` and added regression test in `tests/math-eval-canonical-eq.test.ts`.
- **Verification:** Verified `521/521` vitest tests PASS (`51/51` files) including nested key-permuted `LOCKED_MATCH` and real `MUTATION` refusal.

### `JESL-02`
- **Symptom / Finding:** Missing root `@jesl/kernel` library barrel (`package.json:main`), 3 hidden `TR-05` swallows (`lexicon.ts:11,15`, `testing/shapes.ts:69`), unwired `dispatchSubagent` production adapter (`TR-02`), and unguarded top-level `Effect.runPromise` in 5 `kernels/*/proof.ts` runners.
- **Fix Applied:** Added pure side-effect-free `index.ts` + `package.json:main`, logged stderr on all 3 catch sites, added `createHostTransport` in `bindings/opencode-binding.ts`, wrapped 5 `kernels/*/proof.ts` runners in `if (import.meta.main)` with exported `proofProgram`, and symlinked `~/.local/bin/jesl`.
- **Verification:** Achieved full `tg1:` `ZERO_REJECTIONS_DETECTED` (`rej=0`, `swallows=0`, `dead=3.8% <= 5.0%`, Key-2 `:8090` `ZERO_CONTRADICTIONS`, `521/521` vitest PASS).

## Full `tg1:` Theatricality Receipt Excerpt
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-25T06:51:52Z",
  "repo_root": "$FRACTAL_HOME/packages/jesl-v3-kernel",
  "src_dirs": [
    "$FRACTAL_HOME/packages/jesl-v3-kernel"
  ],
  "spec_path": "$FRACTAL_HOME/packages/jesl-v3-kernel/JESL_AUTHORITATIVE_RUNTIME_BIBLE.md",
  "tree_sha256": "99bc40e33ec97ed3fe494e95547f2bbe2e355f18ad0dd112d52899f0c3f6a47d",
  "graphify": {
    "nodes": 2118,
    "edges": 5007,
    "files_in_graph": 249,
    "cross_file_edges": 710,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "package.json:main(package.json) -> index.ts",
    "package.json:bin.jesl(package.json) -> cli/main.ts"
  ],
  "rejection_count": 0,
  "rejections": [],
  "fac_fic_deviations": [],
  "version_consistency_gate": {
    "ok": true,
    "code": "VERSION_NAMING_CONSISTENT",
    "canonical_version": "v1.4.2",
    "canonical_source": "spec-heading:JESL_AUTHORITATIVE_RUNTIME_BIBLE.md",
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
      "total_non_test_code_files": 130,
      "prod_reachable_code_files": 125,
      "dead_code_files_count": 5,
      "dead_code_pct": 3.8,
      "non_provenance_dead_count": 5,
      "non_provenance_dead_pct": 3.8,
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
      "clauses_extracted": 22,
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
      "engine_unwired_or_test_only": 0.1019,
      "scope_shrunk_or_regex_substituted": 0.0181,

```

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:56:35Z` · `8b6d835` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `8b6d83563f8ee2d9f2c9931bbdb0295acc970a76` (`dirty=0`)
- **Unlocked Tree SHA-256:** `476632814d10e37a072f3bab2059d41ef2645e35082b1a537f5ef62228e116ef`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9834423076923078`, `pb1=pb1:6c304d26090701d694f8ede9bff980d2aaab9c611e1233e45f3fd85c81771236`, `pbt1=pbt1:17a359e8107f52b674cede00192724b05316284ca27a418461456c850a6aff31`, `ast_missed=0`, `sql_rows=5`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=2166`, `tg1:ea82edf9972107698c2dc6860372ed4dd2bd9b10d74cc2f47e454a98db341e7c`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:c482986f1449623a53c8f87949b973d60d69c37065ed0e294d83abb6af764c0b`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=24`, `ses_d445f7492ffeHCwY0eY4YasfM9`), `C2=PASS` (`reads=19`, `ses_d445f743affeSUuTykQHOu3Pcs`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** net_unshared=false in Phase B container (required for live local host :8090 / runtime bridge); 0 open defects.


---

## v2.4.1 Live Verification & Hardening Refresh (2026-12-30T20:40:49Z)

- **HEAD:** `3cb0ebe5bb300ce7fa08dd4580861f7a5e5ea7fd` (`dirty=0`)
- **Key Delta:** Enforced runtime Effect.Schema decoding across all 7 gateway anchor kinds in `core/input-transformer.ts` (closing 3 TypeError crashes + silent ALLOW on `{kind:'mpse'}`), added `JESL-PBT-04` (`179` trials, `5/5` mutants), and verified live under FATE v4.5 `bwrap` (`pb1` score=`0.9694`, `kills=0`, `9/9` malformed anchors fail closed `SCHEMA_MISMATCH`).
- **Receipts:** FATE v4.5 `bwrap` `pb1`=`ALLOW` (`score=0.9694`, `kills=0`, `hmac=pb1:94c09e6994a19ca2`), `pbt`=`PASS` (`179` trials, `0` CE, `5/5` mutants, `sha=4f611378add3afda`), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections, `hmac=tg1:4b6fb77d12431d0f`), Full macro+micro ARG `ZERO_REGRESSIONS_DETECTED` (`ar1:eb76d1f87a773fcf`) + `pre-commit` ARG `ZERO_REGRESSIONS_DETECTED` (`ar1:a00fa3835138075b`).
