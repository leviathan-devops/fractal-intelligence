# CHANGELOG — `fractal-intel-mcp` `v1.0.1`

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`main`)
- **Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Commit Lineage
```text
e0fee8e test(fractal-intel-mcp): execute all 12 src/*.ts modules and live tools/call RPC dispatch in bwrap with zero typeof placeholders
8aa6fbc fix(fractal-intel-mcp): add --help/--version CLI flags, ignore .codegraph, add unfiltered bwrap tests and Stage 1.5 PBT invariants
7173e91 fix(fractal-intel-mcp): restore 360000ms outer bun test timeout on live L3 suites (Lock-21 macro regression fix)
7023b22 test(fractal-intel-mcp): split live sealed audits into l3_live_audits.test.ts (<165s/suite)
e28c21d test(fractal-intel-mcp): close C1-01/C1-02/C1-03/C1-05 (real sealed audits, 12/12 bwrap cov, dead fixture)
b07177e test(fractal-intel-mcp): exercise live positive MCP stdio paths in L3 (closes D-03)
b12bc2b fix(fractal-intel-mcp): guard non-object JSON-RPC frames and multiline/URI YAML scans (MF-01, MF-02)
e7bb846 feat(fractal-intel-mcp): initial verified v1.0.0 release (16 fi_* tools, fasb v9 FRACTAL_VERIFIED, fisb FIC_ALIGNED)
```
