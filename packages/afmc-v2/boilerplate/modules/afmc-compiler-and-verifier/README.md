# Boilerplate Module — `afmc-compiler-and-verifier` (extracted from `afmc-v2` `v2.1.1`)

- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f` (`d522c8f68c691ec8dcfb42151cc65891159355ad`)
- **Verified Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Extraction Law:** 0-byte-diff copy from production HEAD; zero secrets; zero YAML.

## Files
| File | Source Path | Bytes | SHA-256 (16) |
| :--- | :--- | ---: | :--- |
| `compiler.py` | `src/afmc_v2/compiler.py` | `11511` | `96bc23093c53bbdc` |
| `link_verifier.py` | `src/afmc_v2/link_verifier.py` | `11350` | `9a481ea6743becef` |
| `verify_compiler.py` | `src/afmc_v2/verify_compiler.py` | `33820` | `3c5b9ec019a670c6` |
| `semantic_judge.py` | `src/afmc_v2/semantic_judge.py` | `18137` | `a082aa5ad8d639f7` |

## Plug-In Contract & Invariants
- Extracted verbatim from `afmc-v2` `v2.1.1` without mocks or weakened error handling.
- Retains fail-closed validation, typed error classes, and zero-regex semantic routing.
- Excluded from standalone extraction: repo-specific CLI bootstrap and test fixtures (see package `tests/`).
