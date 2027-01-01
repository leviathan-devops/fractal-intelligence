# DECISION CHAIN — `fic-runtime-v2` `v2.1.1`

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fic-runtime-v2` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`main`)
- **Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Sealed Architectural Decisions
- Migrate `SessionStart` stdout from invalid `decision`/`additionalContext` to strict Antigravity Go `protojson` `{"injectSteps": [{"systemMessage": {"systemMessage": conduit}}]}` (skip -> `{}`).
- Restrict `_already_injected()` transcript scanning strictly to `SYSTEM_MESSAGE` / `source == "SYSTEM"` records because Antigravity CLI writes Turn-1 `USER_INPUT` (`step_index: 0`) BEFORE invoking `SessionStart`.
- Maintain byte-identical copies between `src/fic_v2/boot_injector.py`, `plugins/fic-boot-conduit/scripts/boot_injector.py`, and live `~/.gemini/config/plugins/fic-boot-conduit/scripts/boot_injector.py`.
- Verify with a REAL 4-card headed `target_class=agy_plugin` FATE container gauntlet (2 multi-turn engineering positives + 2 unscripted negative controls) plus Stage 1.5 PBT (`132/132` trials, `4/4` mutants).
