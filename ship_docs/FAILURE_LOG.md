# FAILURE LOG — `fic-runtime-v2` `v2.1.1`

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fic-runtime-v2` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`main`)
- **Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Caught & Closed Failure Chains
### FIC-BUG-01
- Symptom: Pre-fix `fic-boot-conduit` emitted `{"decision":"allow","additionalContext":...}`, which caused Antigravity's strict Go `protojson` parser to drop the entire hook with 0 injections.
- Root Cause: Official Antigravity `SessionStart` schema (`agy-customizations/docs/hooks.md:149-153,300-314`) accepts ONLY `injectSteps[].systemMessage.systemMessage` or `{}`.
- Fix: Commit fdcf6da: migrated both `boot_injector.py` copies to emit strict `injectSteps` protojson (`{}` on skip) and added `MUT-UNRECOGNIZED-PROTOJSON-KEY` PBT mutant.
- Verification: 7/7 pytest PASS; 132/132 PBT trials (4/4 mutants caught); live headed CLI 1.6.3 container emitted `SYSTEM_MESSAGE` at `step_index: 1`.

### FIC-BUG-02
- Symptom: Even after fixing `injectSteps`, headed container still skipped injection whenever Turn-1 user text mentioned `[FIC-V2-L1`.
- Root Cause: Antigravity CLI writes Turn-1 `USER_INPUT` (`step_index: 0`) to `transcript.jsonl` BEFORE invoking `SessionStart`, and `_already_injected()` did a raw substring match across all lines.
- Fix: Commit 237851d: restricted `_already_injected()` to parse JSON lines and match `CONDUIT_MARKER` strictly on `SYSTEM_MESSAGE` / `source == 'SYSTEM'` entries.
- Verification: Live headed CLI 1.6.3 container (`0358e9a`) organically injected `[FIC-V2-L1|AFMC2.1|CAP=950B]` verbatim at `step_index: 1` (`11/11` functions hit, `4/4` cards PASS).

