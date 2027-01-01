# CURRENT STATE — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Live Verified Surfaces
Installed on PATH at `~/.local/bin/afmc-v2` (`--help EXIT=0`), PEP 562 lazy `verify_compiler` exports in `src/afmc_v2/__init__.py` and lazy `DEFAULT_LIGHT_MODEL` in `tools/afmc_live_acp_bench.py` (zero bwrap stubs via `testing/bwrap_runtime_probe.py`), fail-closed `evaluate_ab_regression_gate()`, and verified live 12-trial `gemini-helium-medium` coding A/B benchmark on `examples/runtime_proof_gate.afmc` (`495 B`, `total_delta=+0.0699`, `treatment_pass_rate=1.0` vs `control_pass_rate=0.6667`, `ok=true`).
