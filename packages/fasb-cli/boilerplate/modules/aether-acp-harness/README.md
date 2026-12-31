# Boilerplate Module — `aether-acp-harness` (extracted from `fasb-cli` `FASB-v2.1.2-RedTeamConverged-ShipReady-Verified`)

- **Provenance Repo:** `$FRACTAL_HOME/packages/fasb-cli`
- **Pinned Commit / Tag:** `857236a` · `FASB-v2.1.2-RedTeamConverged-ShipReady-Verified`
- **Source Path:** `src/aether_acp_harness.ts` (`887` lines, `0`-byte diff)
- **SHA-256:** `507ae4af75eb25104763ed98f324ad7065fb6bd2ee8fdc73c8a1c98795f27601`

## Verbatim Purpose & Invariants
Persistent `opencode acp` stdio NDJSON JSON-RPC 2.0 worker harness enforcing `<= 250k`-token community shards, capped at `MAX_PERSISTENT_ACP_AGENTS = 4`, multi-turn session reuse, safe non-HOME cwd resolution, and absolute ban on ephemeral `opencode run` / `--print` subprocesses (`FAC-AX-10`).

## Plug-In Contract
- Runtime: Bun `>= 1.2` + TypeScript `>= 5.9` + `@fac/core` (`fractal-architecture-core@c7b8470`).
- Drop `aether_acp_harness.ts` into any Effect-TS / Bun agent auditor or MCP server and bind its typed contracts.
- Zero secrets, zero YAML emission, zero silent fallback catches.
