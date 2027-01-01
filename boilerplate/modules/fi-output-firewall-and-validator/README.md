# Boilerplate Module — `fi-output-firewall-and-validator` (extracted from `fractal-intel-mcp` `v1.0.1`)

- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8e` (`e0fee8eec3c41809903b496e98f486731b56548f`)
- **Verified Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Extraction Law:** 0-byte-diff copy from production HEAD; zero secrets; zero YAML.

## Files
| File | Source Path | Bytes | SHA-256 (16) |
| :--- | :--- | ---: | :--- |
| `output_firewall.ts` | `src/output_firewall.ts` | `6588` | `20b4f16155dd401e` |
| `tool_validator.ts` | `src/tool_validator.ts` | `6154` | `e34dcd11023fe54f` |
| `contracts.ts` | `src/contracts.ts` | `20170` | `dd7bef23de1bf7b1` |

## Plug-In Contract & Invariants
- Extracted verbatim from `fractal-intel-mcp` `v1.0.1` without mocks or weakened error handling.
- Retains fail-closed validation, typed error classes, and zero-regex semantic routing.
- Excluded from standalone extraction: repo-specific CLI bootstrap and test fixtures (see package `tests/`).
