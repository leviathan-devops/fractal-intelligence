# RUNNING BUILD LOG — `fractal-intel-mcp` `v1.0.1`

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`main`)
- **Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Executed Milestones
- b07177e -> e28c21d -> 7173e91: Full 16-tool MCP server + live L2 stdio wire + live L3 substrate & audit tests.
- 8aa6fbc: Added `--help`/`--version` CLI flags, `.gitignore` `.codegraph/`, Stage 1.5 PBT (`173` trials, `4/4` mutants), and unfiltered bwrap sandbox tests.
- e0fee8e: Upgraded `tests/l1_sandbox_runtime.test.ts` to execute real functions + `tools/call` RPC dispatch across all 12 `src/*.ts` modules -> FATE v2.3.1 `RELEASE_GATE_UNLOCKED` (12/12 AST fn coverage, 0 C1/C2 defects).
