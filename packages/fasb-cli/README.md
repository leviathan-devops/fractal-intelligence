# FASB v2.2.0 (`fasb-cli`) — GFY v4.4 Audited Ship Package

- **Role:** Fractal Architecture System Brain CLI (AST + :8090 + Thanatos ACP + Dogfood Gate)
- **Source Repository:** `$FRACTAL_HOME/packages/fasb-cli`
- **HEAD / Tag:** `856eb7b` / `FractalStack-v2.3.0-GFY-FullReleaseUnlock`
- **Release Gate:** `RELEASE_GATE_UNLOCKED` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS`)
- **Engineering Report:** See [`ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) (`show_me_completeness_audit.py --mode runtime-audit` PASS)
- **Verify Package:** `./DEPLOY.sh --dry-run`
- **Restore Tag Snapshot:** `git -C $FRACTAL_HOME/packages/fasb-cli archive FractalStack-v2.3.0-GFY-FullReleaseUnlock | tar -x -C /tmp/restore_fasb-cli`
