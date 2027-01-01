# FAILURE LOG — `fia-engine` `v2.1.1`

- **Package:** `fia-engine` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`main`)
- **Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Caught & Closed Failure Chains
### FIA-GAP-01
- Symptom: Earlier FATE v2.2 coverage reported organic_hit_functions=[] on 6/6 src/*.ts modules and used `bun test -t` filter inside bwrap.
- Root Cause: Bun LCOV omitted FNDA lines and bwrap invoked tests/connectors.test.ts (which had host /home fixture paths) with a `-t` regex filter.
- Fix: Created unfiltered bwrap-safe tests/bwrap_connectors.test.ts exercising SweFiaConnector + PlutusFiaConnector + FiaStateStore, and ran against FATE v2.3.1 AST-backed LCOV DA: coverage.
- Verification: FATE v2.3.1 coverage_report.json: ok=true, missed=[], 5/5 non-barrel modules have non-empty organic_hit_functions (plutus=8, swe=5, planner=10, store=20, types=3; index.ts type_only_module=true).

### FIA-GAP-02
- Symptom: Lock 21 macro auditor rejected tests/bwrap_connectors.test.ts for checking only `err !== null`, omitting the promised cyclic DAG test, and passing an options object to positional `loadPlutusMultiTfBars(pair, month, dataRoot)`.
- Root Cause: tests/bwrap_connectors.test.ts:112,134 checked `not.toBeNull()` without verifying exact error token strings, masking the wrong call signature.
- Fix: Commit f3cb600: fixed positional `loadPlutusMultiTfBars('FX_EURUSD', '2026-10', ...)`, asserted exact `outside allowed roots`, `Non-numeric or non-finite OHLCV field`, `Unknown pass2_fcp_enrichment.hard_vetoes code`, and added a real 2-card cyclic DAG test asserting `FcpDag cycle or invalid edge in SweFiaConnector`.
- Verification: 11/11 tests (68 expect() calls) pass in 215ms; Lock 21 ar1: ZERO_REGRESSIONS_DETECTED (0 rejections).

### FIA-GAP-03
- Symptom: Blind audit caught skipped Stage 1.5 PBT; initial FIA-PBT-02 generated `epochs` without calling `planner.step()` across epochs.
- Root Cause: testing/pbt/fia_engine_invariants.pbt.ts:115 generated `epochs` in FastCheck but loaded state at epoch 0.
- Fix: Commit 42b4573: stepped real `planner.step(...)` for `1..inp.epochs` turns inside `FIA-PBT-02` and asserted `state.epoch === inp.epochs` and `maxWeightDrift === 0`.
- Verification: pbt1: PASS (172 trials, 0 counterexamples, 4/4 mutants caught); C1 & C2 both READY with 0 defects.

