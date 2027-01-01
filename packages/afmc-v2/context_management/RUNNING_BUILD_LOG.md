# RUNNING BUILD LOG — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Executed Milestones
- a1326dc -> b99b831: Initial AFMC v2.1 compiler, validator, CLI install, and coding A/B harness.
- 08d3da7: Made `verify_compiler` import lazy, added fail-closed `evaluate_ab_regression_gate()`, verified 12-trial live coding A/B (+0.0699), and added Stage 1.5 PBT.
- b86a6cd: Added PEP 562 `__getattr__` in `src/afmc_v2/__init__.py` eliminating every `types.ModuleType` bwrap stub (`32/32 pytest PASS`).
