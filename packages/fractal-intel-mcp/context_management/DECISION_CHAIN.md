# DECISION CHAIN — `fractal-intel-mcp` `v1.0.1`

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`main`)
- **Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Sealed Architectural Decisions
- Handle `--help`/`-h` and `--version`/`-v` via pure `handleCliFlags(argv)` before binding stdin so CLI probes exit 0 immediately instead of blocking on stdio.
- Enforce `YAML_FORBIDDEN` at both input (`assertNoYamlPath`) and output (`scanForYamlViolations`/`assertOutputClean`) boundaries and spill payloads > 32 KB cleanly to `state/artifacts/`.
- Keep `.codegraph/` ignored in `.gitignore` so live graphify/codegraph indexing never leaves untracked working-tree debris.
- Exercise all 12 `src/*.ts` modules functionally inside bwrap (`tests/l1_sandbox_runtime.test.ts`, 60 expect() calls, live `tools/call` JSON-RPC dispatch, zero `typeof` placeholders, zero `-t` filters).
