# FIA Engine v1.0 (`fia-engine`) — GFY v4.4 Audited Ship Package

- **Role:** Effect-TS Multi-Turn Parent-Anchor Planner & Polarity Force Engine
- **Source Repository:** `$FRACTAL_HOME/packages/fia-engine`
- **HEAD / Tag:** `c7b161a` / `FractalStack-v2.3.0-GFY-FullReleaseUnlock`
- **Release Gate:** `RELEASE_GATE_UNLOCKED` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS`)
- **Engineering Report:** See [`ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) (`show_me_completeness_audit.py --mode runtime-audit` PASS)
- **Verify Package:** `./DEPLOY.sh --dry-run`
- **Restore Tag Snapshot:** `git -C $FRACTAL_HOME/packages/fia-engine archive FractalStack-v2.3.0-GFY-FullReleaseUnlock | tar -x -C /tmp/restore_fia-engine`
