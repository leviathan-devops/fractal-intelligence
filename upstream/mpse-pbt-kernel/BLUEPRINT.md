# MPSE-PBT Kernel — Executable Design Blueprint (v1.1.0)

**Object:** `mpse-pbt-kernel` (`~/.local/bin/pbt`, package `@antigravity/mpse-pbt-kernel` v1.1.0), a production Property-Based Testing kernel unifying **MPSE** (24+6 `MathExpr` IR + loud `CONTRADICTED` oracle), **JESL** (`@jesl/kernel` Effect-TS 3.22 `compileCard` + `runProgram` + `effect/Schema` + `effect/Arbitrary` + `effect/FastCheck` + hash-chained journal), and **FTA** (`@fac/core` `StratifiedTensor + ValidMask`, `assertAxisVariance`, `DecisionMatrix` `-Infinity` hard veto dominance, `DualPolarityField`, `Viterbi2Best`) wired as **Stage 1.5 `FATE_PROPERTY_INVARIANT_FUZZ_GATE`** (`pbt1:`) inside **FATE v2.2**.

## §1 · Hard Invariants & Anti-Theatrical Laws

1. **Canonical Deep Equality (`MPSE-PBT-01`):** Object key permutation NEVER changes `eq(a, b)`, `subset(A, B)`, or `member(x, S)`. `eq(NaN, null)` and `eq(NaN, NaN)` MUST refuse loudly (`CONTRADICTED`), NEVER silently return `true` or `false`.
2. **Loud Non-Finite / Type Refusal (`MPSE-PBT-02`):** Any `NaN`, `Infinity`, `-Infinity`, division by zero, NUL byte (`\0`), depth > 256, or type mismatch in arithmetic/set/comparison operators emits `CONTRADICTED` (`report.contradict > 0` → `HARD_DENY -Infinity`, honoring JESL Erratum E4).
3. **Set-Algebra & Monoid Coherence (`MPSE-PBT-03`):**
   - `card([]) == 0`
   - `subset([], B) == true` (vacuous truth)
   - `subset(A, B) => card(distinct(A)) <= card(distinct(B))`
   - `sumAggr(A ++ B, f) == sumAggr(A, f) + sumAggr(B, f)` (monoid homomorphism)
   - `sumAggr([], f) == 0`
4. **Anti-Generator-Cosplay (`MPSE-PBT-04` · `FIC-AX-03`):** Every fuzz run populates `StratifiedTensor[strata(L0..L3) x input_axes]` with explicit `ValidMask`. Any required spread axis with `Var <= 1e-9` or `0` valid cells fires `DEGENERATE_AXIS_VARIANCE` (`score = -Infinity`, `HARD_DENY`).
5. **Unforgeable `-Infinity` DecisionMatrix Dominance (`MPSE-PBT-05`):** Any shrunk counterexample, any `CONTRADICTED`, any `DEGENERATE_AXIS_VARIANCE`, or any uncaught mutation probe forces `DecisionMatrix.score === -Infinity` (`HARD_DENY`), even if `semanticScore == 1.0`.
6. **Non-Theatrical Mutation-Catcher Proof (`MPSE-PBT-06` · `runtime-testing`):** Every property suite can attach a fault-injected mutant (`mutantFn`); the PBT kernel MUST catch and shrink the mutant (`mutantCaught == true`). If the oracle passes a known-broken mutant, the oracle itself is flagged `PBT_THEATRICAL_MUTANT_ESCAPED` (`-Infinity`).
7. **Replay-First Shrunk Regression Lock & Hash-Chained Receipt (`MPSE-PBT-07`):** Any counterexample discovered by shrinking persists deterministically to `fixtures/regressions/` (`--regression-dir`) and replays FIRST on every subsequent run. Every JESL journal row chains `prevHash -> selfHash` SHA-256 hashes; tampering with any row breaks `verifyPbtJournalChain() == false` and causes `pbt verify-receipt` to exit `2`.
8. **Persistent Line-Delimited JSON Stdio Worker (`MPSE-PBT-08` · v1.1.0):** Polyglot differential suites (TypeScript ↔ Python/Rust/Go/CLI) execute over `PersistentJsonWorker` (`src/pbt-engine.ts`) with serialized request queuing, per-call timeout enforcement, auto-respawn on unexpected EOF, and `process.once("exit")` child reaping so 300+ cross-runtime trials finish in `< 200 ms` with zero orphaned subprocesses.

## §2 · Embedded Executable MPSE Property Cards

```json
{
  "mpse_pbt_cards": [
    {
      "id": "PBT-MONOID-EMPTY",
      "description": "Empty monoid fold equals zero",
      "expr": { "_tag": "eq", "left": { "_tag": "sumAggr", "set": { "_tag": "literal", "value": [] }, "elemVar": "x", "fn": { "_tag": "var", "name": "x" } }, "right": { "_tag": "literal", "value": 0 } },
      "expected": true
    },
    {
      "id": "PBT-CARD-EMPTY",
      "description": "Empty set cardinality equals zero",
      "expr": { "_tag": "eq", "left": { "_tag": "card", "expr": { "_tag": "literal", "value": [] } }, "right": { "_tag": "literal", "value": 0 } },
      "expected": true
    },
    {
      "id": "PBT-SUBSET-VACUOUS",
      "description": "Empty set is subset of any array",
      "expr": { "_tag": "subset", "left": { "_tag": "literal", "value": [] }, "right": { "_tag": "var", "name": "domain" } },
      "expected": true
    },
    {
      "id": "PBT-VETO-DOMINANCE",
      "description": "Zero counterexamples and zero contradictions required for PASS",
      "expr": { "_tag": "and", "left": { "_tag": "eq", "left": { "_tag": "var", "name": "counterexampleCount" }, "right": { "_tag": "literal", "value": 0 } }, "right": { "_tag": "eq", "left": { "_tag": "var", "name": "contradictCount" }, "right": { "_tag": "literal", "value": 0 } } },
      "expected": true
    }
  ]
}
```

## §3 · Monotonic Lifecycle FSM & CLI Contract

- **States:** `INIT -> EXTRACTED -> FUZZED -> DISCHARGED -> VERIFIED` (or `REJECTED`). Backward transitions are strictly illegal (`FIA_FSM_ILLEGAL_TRANSITION`).
- **CLI Entrypoint (`src/cli.ts` / `~/.local/bin/pbt`):**
  - `pbt extract --spec <blueprint.md>` — extracts embedded `mpse_pbt_cards`, veto codes, FSM transitions, and numeric bounds.
  - `pbt run --spec <blueprint.md> [--suite <mod.pbt.ts>] [--regression-dir <dir>] [--seed N] [--out <receipt.json>]` — executes the live `@jesl/kernel` `mpse-pbt-fuzz -> fta-decision-gate` DAG and emits a hash-chained `PbtReceipt` (`exit 0` on `PASS`, `exit 2` on `HARD_DENY`).
  - `pbt meta-test [--out <receipt.json>]` — runs the self-hosting `scenarios/meta-self-test.ts` gauntlet over the PBT kernel itself.
  - `pbt verify-receipt --receipt <receipt.json>` — out-of-band SHA-256 journal-chain cryptographic verifier (`exit 0` iff `chainValid == true`, `exit 2` otherwise).

## §4 · Scope & Forward-Iteration Edit Boundaries (v1.1.0)

- **Allowed Edit Zones (v1.1.0):**
  - `src/pbt-engine.ts` (`PersistentJsonWorker` persistent stdio pool + child reaper).
  - `src/cli.ts` (`meta-test` + `--regression-dir` + `buildSuite(ctx)` CLI wiring) & `src/index.ts`.
  - `src/math-ir.ts` & `src/spec-extractor.ts` (replace silent empty `catch {}` blocks with explicit stderr diagnostics).
  - `scenarios/fac_py_oracle.py`, `scenarios/scenario1-fac-polyglot.ts`, `scenarios/scenario2-jesl-and-orderbook.ts`, `scenarios/meta-self-test.ts` (persistent worker migration + live JESL `mathEvalNode` key-permutation regression check).
  - `testing/mpse_pbt_kernel_unit.test.ts`, `testing/pbt/mpse_pbt_kernel_invariants.pbt.ts`, `testing/v1.1.0_forward_iteration_contract.json`, `BLUEPRINT.md`, `package.json`, `.gitignore`.
- **Immutable Zones (v1.1.0):**
  - `src/jesl-workflow.ts`, `src/stratified-gen.ts`, `src/types.ts` — frozen JESL DAG compiler, stratified coverage accumulator, and wire receipt schema (`0` unauthorized mutations).

## §5 · Universal Layered Testing Matrix (L0..L7)

| Layer | Verification Command / Probe | Success Criteria | Hard-Blocking Failure Criteria | Evidence Seam |
| :--- | :--- | :--- | :--- | :--- |
| **L0 · Static & Type Safety** | `npm run typecheck` (`tsc --noEmit`) + `FATE_THEATRICALITY_AUDIT_GATE` static + SOPK semantic naming & version consistency | `0` TS errors, `ZERO_REJECTIONS_DETECTED`, `SEMANTIC_AND_VERSION_NAMING_PASS`, `v1.1.0` parity | Any TS error, `TR-01..18` rejection, `error: version-naming-mismatch`, or `error: semantic-naming-conventions-drift` | `phase_a_census.json`, `lock20_preflight.json` |
| **L1 · Unit & Core Invariants** | `bun test testing/mpse_pbt_kernel_unit.test.ts` | `4/4` tests PASS, `0` skips, canonical deep-eq & `PersistentJsonWorker` & journal tamper checks green | Any test fail, skip, vacuous run, or AST assertion erosion | Signed `pa1:` census receipt |
| **L2 · Stage 1.5 Self-PBT** | `pbt run --spec BLUEPRINT.md --suite testing/pbt/mpse_pbt_kernel_invariants.pbt.ts` + `pbt verify-receipt` | `overallVerdict == PASS`, `chainValid == true`, `0` counterexamples, `0` contradictions, `3/3` mutants caught, `Var > 0` on all axes | `FAST_FAIL_PBT_STAGE15`, any escaped mutant, degenerate axis variance, or broken hash chain | Signed `pbt1:` Stage 1.5 receipt + raw `mpse-pbt-v1` JSON |
| **L3 · Polyglot & Gauntlet Integration** | `npm run scenario1` (persistent stdio TS↔Py parity) + `npm run scenario2` (JESL `mathEvalNode` + orderbook shrinker) + `pbt meta-test` | `scenario1` `< 1s` (`392` trials `PASS`, `2/2` mutants), `scenario2` live JESL `PASS` (`0` counterexamples), `meta-test` `633` trials `PASS` | Any polyglot drift `> 1e-6`, cold-spawn regression, or failed shrunk witness replay | `runtime_probe_stdout.txt` |
| **L4 · Anti-Regression** | `FATE_ANTI_REGRESSION_GATE` (`AR-01..12` Micro diff + OpenCode Thanatos Macro A/B against `13f09ee`) | `ZERO_REGRESSIONS_DETECTED`, `0` immutable-zone edits, `0` symbol/API regressions | Any `AR-*` rejection or macro regression finding | Signed `ar1:` anti-regression receipt |
| **L5 · Simulated-Host `bwrap` (`cli_or_mcp_tool`)** | `fate --harness agy run --target-class cli_or_mcp_tool` inside `bwrap --unshare-pid` with `RUNTIME_STUB_KILLSWITCH_COVERAGE` armed | Real `pbt extract`, `pbt meta-test`, `pbt verify-receipt`, negative tamper probe (`exit 2`), `0` kill-switch trips, `:8090` `Q_REAL >= 0.70` | `SANDBOX_ISOLATION_REFUSED`, `PHASE_B_KILLSWITCH_TRIPPED`, or `Q_REAL < 0.70` | Signed `pb1:` receipt + `crash_test_dossier.md` |
| **L6 · Disjoint Hostile Auditors (Job B)** | `fate --harness agy run-auditors --verify` (`thanatos-auditor` OpenCode ACP C1 + C2, `0` AGY quota) | Both C1 (`pa1:`/`pbt1:`/`tg1:`/`ar1:`) and C2 (`pb1:`/`runtime_audit`/`exported_state`) return `READY` -> `RELEASE_GATE_UNLOCKED` | Any `NOT_READY`, `JOB_B_AGY_AUDITOR_FORBIDDEN`, or unread primary evidence | Signed `oa1:` transcripts + `cf2:` ledger |
| **L7 · Checkpoint & CodeGraph Seal** | `agy-checkpoint commit` + `agy-checkpoint sync-graph` | Clean git (`dirty=0`), annotated tag `MpsePbtKernel-v1.1.0-PersistentWorker-FateV22Sealed`, TDAI CodeGraph synced | Dirty worktree or leaked secrets | Git tag + TDAI CodeGraph receipt |

## §6 · Module-by-Module Architecture Inventory (`src/`)

1. **`src/types.ts`:** Declares strict TypeScript wire contracts for `StratumId` (`L0_BOUNDARY`, `L1_SESSION`, `L2_AGED_SCALE`, `L3_STATEFUL_CHAOS`), `PbtVetoCode`, `MathExpr`, `MpsePropertyCard`, `MathEvalOutcome`, `DischargeOutcome`, `ShrunkWitness`, `MutationProbeSpec`, `PropertySpec`, `StatefulCommandSpec`, `ExtractedBlueprintContract`, `PropertyRunResult`, `PbtJournalEntry`, and `PbtReceipt` (`receiptVersion: "mpse-pbt-v1"`).
2. **`src/math-ir.ts`:** Implements the deterministic 24+6 MPSE `MathExpr` evaluator (`evalMathExpr`, `dischargeMpseCard`, `canonicalSerialize`) with recursive key-sorted structural equality, depth guard (`<= 256`), set/monoid folds (`card`, `subset`, `member`, `distinct`, `diff`, `sumAggr`), temporal/previous-state trace evaluation (`prev`, `globally`, `eventually`), and loud `CONTRADICTED` refusal on `NaN`, `±Infinity`, division by zero, NUL bytes (`\0`), or reflexive tautologies.
3. **`src/stratified-gen.ts`:** Derives `FastCheck` arbitraries from `effect/Schema`, supplies `AdversarialArbs` (`finiteNumber`, `safeString`, extreme numeric edges, empty/singleton/duplicate collections), and implements `StratifiedCoverageAccumulator` populating FTA `StratifiedTensor + ValidMask` across strata and input axes.
4. **`src/pbt-engine.ts`:** Executes replay-first frozen witnesses from `--regression-dir`, scale-stratified property runs (`runPropertySpec`), stateful command sequences (`runStatefulSpec` via `FastCheck.asyncModelRun`), adversarial mutation probes (`mutationProbes`), FTA `assertAxisVariance(eps=1e-9)` anti-cosplay checks, SHA-256 `PbtJournalChain` + `verifyPbtJournalChain`, `computeReceiptSha256`, `callSubprocessJson`, and the v1.1.0 `PersistentJsonWorker` persistent line-delimited JSON stdio worker pool with automatic `process.once("exit")` child reaping.
5. **`src/jesl-workflow.ts`:** Registers append-only `mpse-pbt-fuzz` into live `@jesl/kernel` `NodeRegistry`, compiles the real 2-node DAG `[pbt-fuzz] --(pbt_signal)--> [fta-gate]` via `compileCard` (Law 2: construction != execution), executes via `runProgram`, enforces Erratum E4 (`totalContradictions == 0`), computes `@fac/core` `evaluateDecisionMatrix` (`-Infinity` dominance on any veto), and writes the signed SHA-256 hash-chained `PbtReceipt`.
6. **`src/spec-extractor.ts`:** Extracts executable `mpse_pbt_cards` JSON blocks, hard veto codes, FSM transitions, numeric bounds, and numbered invariants directly from any Markdown blueprint (`BLUEPRINT.md`).
7. **`src/cli.ts`:** Implements the `pbt` CLI (`extract`, `run`, `meta-test`, `verify-receipt`) with `PBT_CALLER_CWD` path resolution and context injection (`FastCheck`, `Schema`, `Arbitrary`, `PersistentJsonWorker`, `AdversarialArbs`, `evalMathExpr`, `dischargeMpseCard`, `PbtJournalChain`, `verifyPbtJournalChain`) into external `buildSuite(ctx)` modules so zero-`node_modules` target repositories can run Stage 1.5 PBT natively.
8. **`src/index.ts`:** Public TypeScript barrel re-exporting all modules plus `Arbitrary`, `FastCheck`, and `Schema` from `effect`.

## §7 · Gauntlet Scenarios & Polyglot Differential Proof (`scenarios/`)

- **`scenarios/meta-self-test.ts` (Gauntlet A · `pbt meta-test`):** Self-hosts the PBT kernel against its own `BLUEPRINT.md`, verifying canonical deep-eq, set/monoid laws, temporal/prev traces, anti-generator-cosplay (`DEGENERATE_AXIS_VARIANCE`), `-Infinity` DecisionMatrix dominance, shrinking, mutation-probe catching (`2/2`), witness replay lock, and SHA-256 receipt tamper detection (`633` trials, `0` counterexamples).
- **`scenarios/fac_py_oracle.py` & `scenarios/scenario1-fac-polyglot.ts` (Gauntlet B):** Runs `392` TS ↔ Python differential parity trials across `tensor_stats`, `cauchy`, `decision_matrix`, and `fcp_dag` via `PersistentJsonWorker` (`--serve`) within `< 1e-6` tolerance in `< 200 ms` with `2/2` mutants caught.
- **`scenarios/scenario2-jesl-and-orderbook.ts` (Gauntlet C):** Exercises live `jesl-v3-kernel` `mathEvalNode` key-permutation invariance (`0` counterexamples after `canonicalDeepEq` fix + `MUT-LEGACY-JSON-STRINGIFY-EQ` mutant catcher), shrinks a buggy orderbook escrow leak to 3 minimal commands, and proves the clean orderbook workflow (`246` trials, `chainValid == true`).

## §8 · FATE v2.2 Stage 1.5 Integration Contract (`pbt1:`)

- **Trigger:** `fate --harness agy|dsh run` auto-discovers `<repo>/testing/pbt/*.pbt.ts` (or explicit `--pbt-suite` / embedded `mpse_pbt_cards`) immediately after Stage 1.2 static pre-flight and strictly BEFORE Stage 2.0 `bwrap` startup.
- **Cryptographic Binding:** `fate_crash_test.py` invokes `pbt run` -> re-verifies every raw receipt via `pbt verify-receipt` -> wraps into `fate.mpse-pbt-receipt.v1` sealed with HMAC `pbt1:` (`goal_closure_ledger.py::sign_pbt_receipt`) bound to live `tree_sha256` -> stamps `stage15_pbt_invariant_gate` onto the monotonic `testing_lifecycle_ledger.py` FSM.
- **Fail-Fast Guarantee:** Any counterexample, `CONTRADICTED` oracle error, degenerate axis variance, escaped mutation probe, or broken SHA-256 chain exits `2` (`FAST_FAIL_PBT_STAGE15`, `phase_b_booted == false`) before `bwrap` or Job B Thanatos tokens are ever spent.
- **Audit Surface:** Stage 1.5 `pbt1:` summary is machine-compiled into `crash_test_dossier.md` and appended to `C1_CODE_INTEGRITY`'s `mandatory_primary_reads` for independent OpenCode Thanatos verification.

## §9 · Cryptographic Receipt Schemas & Error Codes

1. **Raw Kernel Receipt (`receiptVersion: "mpse-pbt-v1"`):**
   - Fields: `runId`, `timestampIso`, `specPath`, `seed`, `overallVerdict` (`PASS | HARD_DENY`), `decisionCell` (`action`, `score`, `codes`), `proofClass`, `hardVetoes`, `totalTrials`, `totalCounterexamples`, `totalContradictions`, `totalMutantsTested`, `totalMutantsCaught`, `propertyResults[]`, `jeslRunSummary`, `journalChain[]`, `chainValid`, `receiptSha256`.
   - Every journal entry chains `prevHash -> selfHash` via canonical SHA-256 (`PbtJournalChain` / `verifyPbtJournalChain`).
   - Re-verified out-of-band by `pbt verify-receipt --receipt <path>` (exits `0` iff `chainValid == true`, else `2`).
2. **FATE v2.2 Wrapped Receipt (`schema: "fate.mpse-pbt-receipt.v1"`, HMAC `pbt1:`):**
   - Signed by `goal_closure_ledger.py::sign_pbt_receipt` and verified by `verify_pbt_receipt` against live `tree_sha256` plus SHA-256 hash parity of every raw receipt listed in `raw_receipts[]`.
   - Hard-blocking named failure codes: `PBT_RECEIPT_MISSING`, `PBT_RECEIPT_UNSIGNED`, `PBT_RECEIPT_TAMPERED`, `PBT_RECEIPT_TREE_SHA_MISMATCH`, `PBT_RAW_RECEIPT_SHA_MISMATCH`, `PBT_INVARIANT_FAILED`, `PBT_JOURNAL_CHAIN_BROKEN`, `PBT_ZERO_TRIALS_THEATER`, `PBT_COUNTEREXAMPLE_FOUND`, `PBT_ORACLE_CONTRADICTED`, `PBT_THEATRICAL_MUTANT_ESCAPED`, `DEGENERATE_AXIS_VARIANCE`, and `FAST_FAIL_PBT_STAGE15`.
3. **Host Safety & Isolation Invariants:**
   - Inside FATE Stage 2.0 (`bwrap --unshare-pid --die-with-parent`), `pbt` executes strictly against `/workspace/repo` (read-only) with `/home` masked (`--tmpfs /home`) and `RUNTIME_STUB_KILLSWITCH_COVERAGE` armed (`0` kill-switch trips, `0` host writes).
   - No host plugin directory (`~/.gemini/config/plugins/*`) or live host SQLite database is read or modified by `mpse-pbt-kernel` at any stage.


