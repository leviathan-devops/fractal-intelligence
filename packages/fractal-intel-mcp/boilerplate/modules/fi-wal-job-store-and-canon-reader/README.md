# Boilerplate Module — `fi-wal-job-store-and-canon-reader` (extracted from `fractal-intel-mcp` `v1.0.1`)

- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8e` (`e0fee8eec3c41809903b496e98f486731b56548f`)
- **Verified Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Extraction Law:** 0-byte-diff copy from production HEAD; zero secrets; zero YAML.

## Files
| File | Source Path | Bytes | SHA-256 (16) |
| :--- | :--- | ---: | :--- |
| `job_store.ts` | `src/job_store.ts` | `7396` | `8d362e98df834ac5` |
| `canon_reader.ts` | `src/canon_reader.ts` | `8402` | `21ec10ec9bb86089` |
| `substrate_health.ts` | `src/substrate_health.ts` | `9493` | `8d7045673d62e27d` |

## Plug-In Contract & Invariants
- Extracted verbatim from `fractal-intel-mcp` `v1.0.1` without mocks or weakened error handling.
- Retains fail-closed validation, typed error classes, and zero-regex semantic routing.
- Excluded from standalone extraction: repo-specific CLI bootstrap and test fixtures (see package `tests/`).
