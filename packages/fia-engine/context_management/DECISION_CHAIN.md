# DECISION CHAIN — `fia-engine` `v2.1.1`

- **Package:** `fia-engine` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`main`)
- **Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Sealed Architectural Decisions
- Compose frozen `@fac/core` and `@fac/effect` directly with zero shadow tensor/matrix/solver reimplementations.
- Enforce `PRAGMA busy_timeout=15000` before `PRAGMA journal_mode=WAL` and verify `state_sha256` before every read/mutation to catch out-of-band SQLite weight decay or anchor tampering.
- Confine `PlutusFiaConnector` strictly to `DEFAULT_PLUTUS_DATA_ROOT` plus explicit `FIA_PLUTUS_ALLOWED_ROOTS` and validate every OHLCV field as a finite JS number.
- Replace filtered `-t` bwrap test execution with dedicated unfiltered `tests/bwrap_connectors.test.ts` and multi-epoch Stage 1.5 PBT (`testing/pbt/fia_engine_invariants.pbt.ts`, 172 trials, 4/4 mutants caught).
