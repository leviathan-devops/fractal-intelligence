# FIA/FTA Core (`fia-fta-core`) — GFY v4.4 Audited Ship Package

- **Role:** 4x6 Tensor Math Kernel, Viterbi Solver, Cauchy Graph & Anti-Lobotomy
- **Source Repository:** `$FRACTAL_HOME/packages/fia-fta-core`
- **HEAD / Tag:** `29fccd3` / `FractalStack-v2.3.0-GFY-FullReleaseUnlock`
- **Release Gate:** `RELEASE_GATE_UNLOCKED` (`pb1` + `pbt1` + `tg1` + `ar1` + `C1=PASS` + `C2=PASS`)
- **Engineering Report:** See [`ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) (`show_me_completeness_audit.py --mode runtime-audit` PASS)
- **Verify Package:** `./DEPLOY.sh --dry-run`
- **Restore Tag Snapshot:** `git -C $FRACTAL_HOME/packages/fia-fta-core archive FractalStack-v2.3.0-GFY-FullReleaseUnlock | tar -x -C /tmp/restore_fia-fta-core`
