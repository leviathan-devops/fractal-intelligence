# RUNNING BUILD LOG — `fia-engine` `v2.1.1`

- **Package:** `fia-engine` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`main`)
- **Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Executed Milestones
- 1a2a718: Initial Bun + Effect-TS `@fia/engine` composing `@fac/core` and `@fac/effect`.
- e94bbba: Closed Kraken audit findings F-02..F-06 (WAL tamper verification, cyclic DAG fail-closed).
- 4e42d18: Closed FE-01/FE-02 (unknown hard_vetoes validation, Plutus root confinement, strict finite OHLCV).
- e69f097 -> f3cb600: Added unfiltered bwrap connector suite + exact FiaSchemaError/cyclic-DAG/positional-Plutus assertions.
- 42b4573: Upgraded FIA-PBT-02 to execute real multi-epoch FiaPlannerService steps -> FATE v2.3.1 RELEASE_GATE_UNLOCKED (0 C1/C2 defects, 172/172 PBT, 4/4 mutants).
