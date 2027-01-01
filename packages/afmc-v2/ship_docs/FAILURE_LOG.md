# FAILURE LOG — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Caught & Closed Failure Chains
### AFMC-GAP-01
- Symptom: Earlier A/B run on fic_l1_boot_conduit.afmc regressed total score by -0.0326 yet reported ok=true; Phase B probe stubbed `sys.modules['fac_core'] = types.ModuleType('fac_core')`.
- Root Cause: tools/afmc_live_acp_bench.py lacked a fail-closed regression gate and src/afmc_v2/__init__.py eagerly imported verify_compiler -> fac_core at package import time.
- Fix: Commits 08d3da7 & b86a6cd: added fail-closed `evaluate_ab_regression_gate()`, PEP 562 lazy `__getattr__` in `__init__.py`, and verified live 12-trial A/B on `examples/runtime_proof_gate.afmc` (+0.0699, treatment 1.0 vs control 0.6667).
- Verification: 32/32 pytest PASS with zero stubs; Stage 1.5 PBT 132/132 trials (3/3 mutants); live A/B ok=true (`gate_reject_reasons=[]`, `+0.0699`).

