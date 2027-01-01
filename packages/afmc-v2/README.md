# AFMC v2.1.0 (`afmc-v2`) — GFY v4.4 Audited Ship Package

- **Role:** Executable L1 Boot Conduit Compiler & Verification Gate
- **Source Repository:** `$FRACTAL_HOME/packages/afmc-v2`
- **HEAD / Tag:** `55ecbe5` / `FractalStack-v2.3.0-GFY-FullReleaseUnlock`
- **Release Gate:** `RELEASE_GATE_UNLOCKED` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS`)
- **Engineering Report:** See [`ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) (`show_me_completeness_audit.py --mode runtime-audit` PASS)
- **Verify Package:** `./DEPLOY.sh --dry-run`
- **Restore Tag Snapshot:** `git -C $FRACTAL_HOME/packages/afmc-v2 archive FractalStack-v2.3.0-GFY-FullReleaseUnlock | tar -x -C /tmp/restore_afmc-v2`
