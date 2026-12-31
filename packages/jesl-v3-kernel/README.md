# JESL v3 Kernel (`jesl-v3-kernel`) — GFY v4.4 Audited Ship Package

- **Role:** Zero-LLM Deterministic RFC 8259 Executable Card & FTA Eval Kernel
- **Source Repository:** `$FRACTAL_HOME/packages/jesl-v3-kernel`
- **HEAD / Tag:** `8b6d835` / `FractalStack-v2.3.0-GFY-FullReleaseUnlock`
- **Release Gate:** `RELEASE_GATE_UNLOCKED` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS`)
- **Engineering Report:** See [`ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) (`show_me_completeness_audit.py --mode runtime-audit` PASS)
- **Verify Package:** `./DEPLOY.sh --dry-run`
- **Restore Tag Snapshot:** `git -C $FRACTAL_HOME/packages/jesl-v3-kernel archive FractalStack-v2.3.0-GFY-FullReleaseUnlock | tar -x -C /tmp/restore_jesl-v3-kernel`
