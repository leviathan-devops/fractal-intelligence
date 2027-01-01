# FISB v2.2.0 (`fisb-cli`) — GFY v4.4 Audited Ship Package

- **Role:** Fractal Spec, Canon & Decision-Chain System Brain CLI
- **Source Repository:** `$FRACTAL_HOME/packages/fisb-cli`
- **HEAD / Tag:** `ce178d2` / `FractalStack-v2.3.0-GFY-FullReleaseUnlock`
- **Release Gate:** `RELEASE_GATE_UNLOCKED` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS`)
- **Engineering Report:** See [`ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) (`show_me_completeness_audit.py --mode runtime-audit` PASS)
- **Verify Package:** `./DEPLOY.sh --dry-run`
- **Restore Tag Snapshot:** `git -C $FRACTAL_HOME/packages/fisb-cli archive FractalStack-v2.3.0-GFY-FullReleaseUnlock | tar -x -C /tmp/restore_fisb-cli`
