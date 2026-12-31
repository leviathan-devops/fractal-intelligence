# Boilerplate Module — `afmc-ab-regression-gate` (extracted from `afmc-v2` `v2.1.1`)

- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f` (`d522c8f68c691ec8dcfb42151cc65891159355ad`)
- **Verified Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Extraction Law:** 0-byte-diff copy from production HEAD; zero secrets; zero YAML.

## Files
| File | Source Path | Bytes | SHA-256 (16) |
| :--- | :--- | ---: | :--- |
| `afmc_live_acp_bench.py` | `tools/afmc_live_acp_bench.py` | `25386` | `3aa43f0bd29e9da0` |
| `bwrap_runtime_probe.py` | `testing/bwrap_runtime_probe.py` | `6185` | `35a5b455dec6bfca` |

## Plug-In Contract & Invariants
- Extracted verbatim from `afmc-v2` `v2.1.1` without mocks or weakened error handling.
- Retains fail-closed validation, typed error classes, and zero-regex semantic routing.
- Excluded from standalone extraction: repo-specific CLI bootstrap and test fixtures (see package `tests/`).
