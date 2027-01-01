---
name: mpse-pbt-kernel
description: Run Pillar 1 Property-Based Testing via ~/.local/bin/pbt (@antigravity/mpse-pbt-kernel v1.1.0) — MPSE MathExpr oracle, Effect-TS Schema + FastCheck stratified generators & automatic shrinking, replay-first regression witnesses, non-degenerate FTA axis variance (Var > 0), 100% fault-injected mutant kills, and cryptographically chained SHA-256 pbt1: receipts. Permanently replaces banned unit tests (bun test, pytest, vitest, jest, mocks).
---

# MPSE Property-Based Testing Kernel (`mpse-pbt-kernel` · `~/.local/bin/pbt`)

> **Hard Law:** Static example unit tests (`bun test`, `pytest`, `jest`, `vitest`, synthetic mocks) are **PERMANENTLY BANNED** as proof. Pillar 1 of the mandatory 3-pillar verification triad (`pbt run` + live multi-file `/e2e-dogfood-crash-test` + `bwrap` `fate run`) is **`mpse-pbt-kernel`**.

## 1. CLI Verbs (`~/.local/bin/pbt` -> `$FRACTAL_HOME/packages/mpse-pbt-kernel/src/cli.ts`)

```bash
# 1. Extract executable MPSE/FTA contracts from a Markdown blueprint
pbt extract --spec <blueprint.md>

# 2. Compile & execute full MPSE + JESL + FTA PBT workflow (L0_BOUNDARY + L1_SESSION + mutant probes)
pbt run --spec <blueprint.md> [--suite <suite.pbt.ts>] [--out <receipt.json>] [--seed <N>] [--regression-dir <dir>]

# 3. Cryptographically verify SHA-256 hash-chained journalChain, receiptSha256 & PASS consistency
pbt verify-receipt --receipt <receipt.json>

# 4. Self-hosting meta-verification of the PBT kernel on itself
pbt meta-test [--out <receipt.json>]
```

## 2. Three-Component Architecture Law (Discord `#jarvis-admin-terminal` Canon)

1. **MPSE Mathematical Oracle (`math-ir.ts`):** Evaluates `24+6` `MathExpr` IR expressions over generated inputs; fails loud with `CONTRADICTED` on `NaN`, `Infinity`, or tautologies — never silently skips invalid math.
2. **JESL Generator, Shrinker & Replay Ledger (`jesl-workflow.ts` + `pbt-engine.ts`):** Generates randomized inputs via `effect/Schema` + `Arbitrary` + `FastCheck` across `L0_BOUNDARY` and `L1_SESSION` strata, automatically shrinks any counterexample to a minimal witness, persists witnesses in `fixtures/regressions/` (replayed FIRST on every subsequent run), and seals every trial into a SHA-256 hash-chained `journalChain`.
3. **FTA Anti-Cosplay Judge (`StratifiedTensor` + `DecisionMatrix`):**
   - `assertAxisVariance(eps)` catches constant/degenerate generators (`DEGENERATE_AXIS_VARIANCE` -> `-Infinity` hard veto).
   - `mutationProbes` inject real faults into the target code/oracle and REQUIRE **`100%` mutant kill rate** (`totalMutantsTested > 0 && totalMutantsCaught === totalMutantsTested`); any surviving mutant fires `PBT_THEATRICAL_MUTANT_ESCAPED` (`-Infinity` hard veto).

## 3. Done-When Gate (`pbt1:` Receipt)

A PBT run counts as proof ONLY when:
- `pbt verify-receipt --receipt <receipt.json>` exits `0` with `chainValid: true`, `shaValid: true`, `verdictConsistent: true`,
- `overallVerdict === "PASS"`, `totalCounterexamples === 0`, `totalContradictions === 0`, `hardVetoes.length === 0`,
- `totalMutantsTested > 0 && totalMutantsCaught === totalMutantsTested` (`100%` mutant kill), and
- All regression fixtures under `fixtures/regressions/` replay cleanly before randomized trials run.
