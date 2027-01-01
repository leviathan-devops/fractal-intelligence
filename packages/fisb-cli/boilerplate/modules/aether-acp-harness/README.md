# Boilerplate Module — `aether-acp-harness` (extracted from `fisb-cli` `FISB-v2.1.2b-AsyncRb06-ShipReady-Verified`)

- **Provenance Repo:** `$FRACTAL_HOME/packages/fisb-cli`
- **Pinned Commit / Tag:** `38a0330` · `FISB-v2.1.2b-AsyncRb06-ShipReady-Verified`
- **Source Path:** `src/aether_acp_harness.ts` (`913` lines, `0`-byte diff)
- **SHA-256:** `e9b8db84a5cc23b057851c4608dc6468e3a4a255adb2e0fdde19b497ddd55687`

## Verbatim Purpose & Invariants
Persistent `opencode acp` stdio NDJSON JSON-RPC 2.0 worker harness enforcing `<= 250k`-token community shards, capped at `MAX_PERSISTENT_ACP_AGENTS = 4`, multi-turn session reuse, safe non-HOME cwd resolution, and absolute ban on ephemeral `opencode run` / `--print` subprocesses (`FAC-AX-10`).

## Plug-In Contract
- Runtime: Bun `>= 1.2` + TypeScript `>= 5.9` + `@fac/core` (`fractal-architecture-core@c7b8470`).
- Drop `aether_acp_harness.ts` into any Effect-TS / Bun agent auditor or MCP server and bind its typed contracts.
- Zero secrets, zero YAML emission, zero silent fallback catches.
