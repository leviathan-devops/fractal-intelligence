# Fractal Intel MCP v1.0 (`fractal-intel-mcp`) — GFY v4.4 Audited Ship Package

- **Role:** 16-Tool Unified Stdio MCP Server Over FASB/FISB/FAC/FIC/FTA/FIA
- **Source Repository:** `$FRACTAL_HOME/packages/fractal-intel-mcp`
- **HEAD / Tag:** `a6d6a99` / `FractalStack-v2.3.0-GFY-FullReleaseUnlock`
- **Release Gate:** `RELEASE_GATE_UNLOCKED` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS`)
- **Engineering Report:** See [`ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) (`show_me_completeness_audit.py --mode runtime-audit` PASS)
- **Verify Package:** `./DEPLOY.sh --dry-run`
- **Restore Tag Snapshot:** `git -C $FRACTAL_HOME/packages/fractal-intel-mcp archive FractalStack-v2.3.0-GFY-FullReleaseUnlock | tar -x -C /tmp/restore_fractal-intel-mcp`
