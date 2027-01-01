# DECISION CHAIN — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Sealed Architectural Decisions
- Expose `verify_compiler` symbols via PEP 562 `__getattr__` in `src/afmc_v2/__init__.py` and import lazily inside `run_dry_check()` so `afmc_v2` and `afmc_live_acp_bench` run cleanly in isolated `bwrap` without `types.ModuleType` stubs.
- Add fail-closed `evaluate_ab_regression_gate()` requiring `total_delta >= 0`, `treatment_pass_rate >= control_pass_rate`, and `treatment_fasb_pass_rate >= control_fasb_pass_rate`.
- Verify a real non-regressing conduit (`examples/runtime_proof_gate.afmc`, 495 B) across 12 unique live `gemini-helium-medium` ACP sessions (`+0.0699` total delta, `+33.33 pp` pass rate).
- Add Stage 1.5 PBT suite (`testing/pbt/afmc_v2_invariants.pbt.ts`, 132 trials, 3/3 mutants caught) fuzzing byte ceilings, YAML rejection, and regression-gate fail-closed behavior.
