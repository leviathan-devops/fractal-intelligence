# Boilerplate Module — `fia-domain-connectors` (extracted from `fia-engine` `v2.1.1`)

- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573` (`42b4573099cbb87f205cfc3196457e2444a719a4`)
- **Verified Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Extraction Law:** 0-byte-diff copy from production HEAD; zero secrets; zero YAML.

## Files
| File | Source Path | Bytes | SHA-256 (16) |
| :--- | :--- | ---: | :--- |
| `swe.ts` | `src/connectors/swe.ts` | `21954` | `78d781d9269841ed` |
| `plutus.ts` | `src/connectors/plutus.ts` | `16487` | `0c8a329845868ec9` |

## Plug-In Contract & Invariants
- Extracted verbatim from `fia-engine` `v2.1.1` without mocks or weakened error handling.
- Retains fail-closed validation, typed error classes, and zero-regex semantic routing.
- Excluded from standalone extraction: repo-specific CLI bootstrap and test fixtures (see package `tests/`).
