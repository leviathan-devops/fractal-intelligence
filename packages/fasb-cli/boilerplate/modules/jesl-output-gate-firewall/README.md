# Boilerplate Module — `jesl-output-gate-firewall` (extracted from `fasb-cli` `FASB-v2.1.2-RedTeamConverged-ShipReady-Verified`)

- **Provenance Repo:** `$FRACTAL_HOME/packages/fasb-cli`
- **Pinned Commit / Tag:** `857236a` · `FASB-v2.1.2-RedTeamConverged-ShipReady-Verified`
- **Source Path:** `src/jesl_output_gate.ts` (`939` lines, `0`-byte diff)
- **SHA-256:** `5b17edb64d7f2a3c2258eddc847b3d7a2d44fb9ba6e65ebece3787f3a6f00e69`

## Verbatim Purpose & Invariants
3-chokepoint mechanical serialization firewall enforcing pure RFC 8259 `.jesl.json` + dense Aether-authored `.md` pairing, zero `.yaml`/`.yml` writes (`YAML_FORBIDDEN`), zero `.jesl.md` hybrids, zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec` checks, and idempotent Pass-2 JSON-only mutation with bounded Markdown footer updates.

## Plug-In Contract
- Runtime: Bun `>= 1.2` + TypeScript `>= 5.9` + `@fac/core` (`fractal-architecture-core@c7b8470`).
- Drop `jesl_output_gate.ts` into any Effect-TS / Bun agent auditor or MCP server and bind its typed contracts.
- Zero secrets, zero YAML emission, zero silent fallback catches.
