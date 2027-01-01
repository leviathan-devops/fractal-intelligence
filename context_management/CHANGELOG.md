# CHANGELOG — `fia-engine` `v2.1.1`

- **Package:** `fia-engine` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`main`)
- **Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Commit Lineage
```text
42b4573 test(fia-engine): step real FiaPlannerService epochs in FIA-PBT-02 (closes C1 PBT_EPOCH_DECAY_VACUOUS)
f3cb600 test(fia-engine): assert exact FiaSchemaError messages, real cyclic DAG rejection, and positional Plutus confinement in bwrap tests
e69f097 test(fia-engine): add unfiltered bwrap connector tests and Stage 1.5 PBT invariant suite
4e42d18 fix(fia-engine): validate hard_vetoes/non-finite scores, confine Plutus dataRoot, verify hash pre-mutation, strict OHLCV numbers (FE-01, FE-02)
e94bbba fix(fia-engine): close Kraken audit F-02, F-03, F-04, F-05, F-06 findings
1a2a718 feat(fia-engine): build stateful Bun+Effect-TS @fia/engine composing @fac/core and @fac/effect
```
