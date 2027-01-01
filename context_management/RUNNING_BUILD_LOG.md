# RUNNING BUILD LOG — `fic-runtime-v2` `v2.1.1`

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fic-runtime-v2` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`main`)
- **Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Executed Milestones
- edc1d2f -> 1cd6cda: Initial FIC L1 boot conduit, 12-axiom AFMC v2.1 conduit, and dynamic light-tier A/B harness.
- fdcf6da: Migrated `SessionStart` hook stdout to strict Antigravity Go `protojson` `injectSteps` schema + Stage 1.5 PBT (`MUT-UNRECOGNIZED-PROTOJSON-KEY`).
- 237851d: Fixed Turn-1 `USER_INPUT` dedup bug caught live inside headed CLI 1.6.3 container.
- 0358e9a: Replaced synthetic card with real multi-turn engineering bugfix cards; proved live `SessionStart` injection at `step_index: 1` (`11/11` functions covered, `4/4` cards PASS).
