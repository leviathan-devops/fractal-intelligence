# FAS-SYS-13 · `mpse-pbt-kernel` Stage 1.5 PBT & Mutant-Kill Engine (`W5` · Weight `99`)

- **ID:** `FAS-SYS-13`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `mpse-pbt-kernel` (`HEAD: 6cbfc63`, binary: `~/.local/bin/pbt`)
- **Status:** `prod_verified`
- **TLDR:** `mpse-pbt-kernel` fuses deterministic MPSE property-card discharge (`24+6` strict Math IR operators, zero silent coercion), Effect `FastCheck` scale-stratified fuzzing and shrinking (`L0_BOUNDARY..L3_STATEFUL_CHAOS`), FTA `StratifiedTensor` anti-generator-cosplay variance enforcement, and non-theatrical mutant-kill self-verification into a single crash-proof Stage 1.5 fast-fail gate executed before `bwrap` inside `FATE v4.4`. Across all 9 core Fractal Stack repositories in Dec 27 Round-2 verification, it achieved `9/9` `PASS` with `31/31` planted mutants killed and SHA-256 hash-chained `PbtJournalChain` receipts signed with `pbt1:`.
anchor: $FRACTAL_HOME/packages/mpse-pbt-kernel/src/pbt-engine.ts

## 1. Architectural Purpose & Mental Model
Traditional unit tests are human-selected happy-path examples that validate what an author already remembered to test — and silently forgive edge-case regressions, `NaN`/`Infinity` coercions, constant-input cosplay generators, and broken mutants that slip straight past 100% green `bun test` runs. `mpse-pbt-kernel` (`~/.local/bin/pbt`) replaces static example assertions with an executable mathematical oracle and adversarial property-based testing kernel that tries to **break** code before expensive `bwrap --seccomp` container dogfooding ever launches.

Its mental model mirrors a hardware verification testbench sitting in front of silicon tapeout: every Markdown CAD blueprint yields deterministic formal obligations (`spec-extractor.ts`), every obligation compiles into a typed Effect `FastCheck` + strict MPSE `MathExpr` harness (`math-ir.ts` + `stratified-gen.ts`), every trial feeds a live `StratifiedCoverageAccumulator` (`ValidMask` + `Var(axis) > 1e-9`) so degenerate generators fail loudly, and every property suite must **kill every planted mutant** (`PBT_THEATRICAL_MUTANT_ESCAPED`) or its own test suite is rejected as theater.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ mpse-pbt-kernel@6cbfc63 — STAGE 1.5 FAST-FAIL VERIFICATION PIPELINE      │
├──────────────────────────────────────────────────────────────────────────┤
│  Blueprint / Spec .md ──► spec-extractor.ts (5 contract surfaces)        │
│                                     │                                    │
│  ~/.local/bin/pbt run ──► pbt-engine.ts (5-stage runPropertySpec)        │
│   ├─ [1] Replay shrunk witnesses (fixtures/regressions/*.witnesses.json) │
│   ├─ [2] Deterministic L0_BOUNDARY edge-case battery                     │
│   ├─ [3] Stratified FastCheck fuzz + shrink (L0..L3 stateful chaos)      │
│   ├─ [4] Mutant-kill probes (must kill 100% -> else SELF_MIRROR_THEATER) │
│   └─ [5] Anti-cosplay FTA tensor (assertAxisVariance eps=1e-9)           │
│                                     │                                    │
│                                     ▼                                    │
│  jesl-workflow.ts: [mpse-pbt-fuzz] ──(pbt_signal)──► [fta-decision-gate] │
│  Emit PbtJournalChain (SHA-256) + HMAC pbt1: receipt -> FATE Stage 1.5   │
│  FAST_FAIL_PBT_STAGE15 aborts BEFORE spawning bwrap --seccomp!           │
└──────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Architecture, Rules/Tables, Wire/HMAC/SQLite Contracts & Equations

### 2.1 Four CLI Verbs & Verbatim `journalChain` Wire Law (`src/cli.ts`)
| CLI Verb | Primary Function | Key Contract / Failure Mode |
| :--- | :--- | :--- |
| `extract` | `extractBlueprintContractFromText()` | Parses Markdown CAD specs into 5 typed contract surfaces without LLM guesswork (`cli.ts:49`). |
| `run` | `runPropertySpec()` / `jesl-workflow.ts` | Executes full 5-stage PBT suite + `mpse-pbt-fuzz -> fta-decision-gate` DAG, writes `PbtReceipt` (`cli.ts:128`). |
| `meta-test` | `scenarios/meta-self-test.ts` | Self-verifies kernel math IR, NUL/non-finite firewalls, mutant traps, and journal tamper rejection (`cli.ts:117`). |
| `verify-receipt` | `verifyPbtJournalChain()` | Independent cryptographic verification; `6cbfc63` preserves literal `journalChain` wire strings (`"-Infinity"`, `"Infinity"`, `"NaN"`) verbatim before SHA-256 recomputation (`cli.ts:69-70`). |

### 2.2 Five Deterministic Contract Surfaces (`src/spec-extractor.ts`)
1. **Embedded JSON `mpse_pbt_cards` / `cards` blocks:** Validated into typed `MpsePropertyCard[]` with exact `sourceAnchor` (`<path>:L<start>`). Malformed `mpse_pbt_cards` emit loud stderr diagnostics instead of silent skips.
2. **Declared `HardVetoCode` / Error Tokens:** Backticked multi-segment `ALL_CAPS_WITH_UNDERSCORE` identifiers containing veto/failure stems (`VETO`, `ERROR`, `DENY`, `FAIL`, `DRIFT`, `CONTRADICT`, `REFUSE`, `THEATER`, `ESCAPE`, `INVALID`).
3. **Monotonic FSM Transition Chains:** Directed `STATE_A -> STATE_B` / `→` pairs deduplicated for stateful `L3_STATEFUL_CHAOS` command model checking.
4. **Quantitative Numeric Bounds:** Operator/threshold triples (`<`, `<=`, `>`, `>=`, `==`) with finite IEEE-754 bounds anchored to exact source line numbers.
5. **Numbered Invariant / Law Bullets:** Markdown bullet/numbered bold-headed laws captured verbatim for traceability.

### 2.3 Strict `24+6` MPSE Math IR & Non-Finite Wire Safety (`src/math-ir.ts`)
| Guard / Constant | Exact Value / Behavior | Error / Veto Code |
| :--- | :--- | :--- |
| `MAX_EXPR_DEPTH` | `256` recursion limit across `evalMathExpr`, `canonicalSerialize`, `containsNulByte` | `MPSE_DEPTH_EXCEEDED` |
| `MAX_DOMAIN_LEN` | `10_000` max quantifier domain cardinality | `CONTRADICTED` |
| `lookaheadOff` | When `true`, forbids future temporal operators (`eventually`, `until`) enforcing strict causal replay | `CONTRADICTED` |
| NUL-byte firewall | `containsNulByte(expr)` scans string values and object keys recursively | `MPSE_NUL_BYTE` |
| Tautology detector | `isReflexiveTautology()` flags `eq`/`le`/`lte`/`ge`/`gte` with identical serialized operands | `MPSE_REFLEXIVE_TAUTOLOGY` |
| IEEE-754 canonicalizer | Rejects `NaN`, `±Infinity` via `throw`, normalizes `-0` → `0`, sorts object keys deterministically | `MPSE_NON_FINITE` / `CONTRADICTED` → `-Infinity` |

The 24+6 IR covers arithmetic, comparisons, boolean logic, `if`, list/index, calls (`abs`/`min`/`max`/`distinct`/`diff`), quantifiers (`forall`, `exists`), set ops (`card`, `subset`, `member`, `sumAggr`/`sum-aggr`), lag (`prev`), and temporal operators (`globally`, `eventually`, `until`). Any `CONTRADICTED` card evaluation maps through `mapToFacHardVetoes()` into non-compensatory `-Infinity` dominance inside `@fac/core`'s `DecisionMatrix`.

### 2.4 Scale-Stratified Coverage Tensor & Anti-Cosplay Law (`src/stratified-gen.ts`)
Trials stratify across four scales: `L0_BOUNDARY` (edges: `0`, `-0`, `±1`, `±1e-9`, `MAX_SAFE_INTEGER`, `poisonNumber`/`poisonString`), `L1_SESSION`, `L2_AGED_SCALE`, and `L3_STATEFUL_CHAOS` (`FastCheck.asyncModelRun` with `prev`/`temporal` history). Every trial pushes its numeric feature projection into `StratifiedCoverageAccumulator.record(stratum, sampleIdx, features)` building an `@fac/core` `StratifiedTensor` + explicit `ValidMask`. Post-run, `auditAntiCosplay(requiredSpreadAxes, eps = 1e-9)` enforces:
$$\mathrm{Var}_{\text{valid}}(axis) > \varepsilon = 10^{-9} \quad \forall\, axis \in \mathcal{A}_{\text{spread}}$$
A constant or degenerate generator fails loudly with `DEGENERATE_AXIS_VARIANCE` (`-Infinity` hard deny).

### 2.5 Five-Stage `runPropertySpec`, `PersistentJsonWorker` & JESL DAG
`src/pbt-engine.ts` runs: (1) **Replay-first regression witness lock** (`fixtures/regressions/*.witnesses.json`, deduplicated with `__NaN__`/`__Infinity__`/`__-Infinity__` tags), (2) **L0 boundary pass**, (3) **Stratified FastCheck fuzz + automatic minimal witness shrinking** (persisted via `freezeRegressionWitness()`), (4) **Non-theatrical Mutant-Kill self-verification** (every mutant must fail ≥1 trial, else `PBT_THEATRICAL_MUTANT_ESCAPED` → `SELF_MIRROR_THEATER`), and (5) **Anti-cosplay variance audit**. Polyglot subprocess suites (Python/Rust/Go/CLI) reuse `PersistentJsonWorker` (persistent JSON-lines child process avoiding per-trial cold-start overhead) and seal every trial step into a SHA-256 `PbtJournalChain`. Inside `src/jesl-workflow.ts`, `ensureMpsePbtNodeRegistered()` append-only registers `mpse-pbt-fuzz` into the live 41-node `@jesl/kernel` `NodeRegistry`, compiles `[mpse-pbt-fuzz] --(pbt_signal)--> [fta-decision-gate]` via `compileCard()`, and executes via `runProgram()` (Law 2: construction ≠ execution).

### 2.6 Polyglot FAC Differential Oracle (`scenarios/fac_py_oracle.py`, `scenario1-fac-polyglot.ts`)
Six differential properties verify TypeScript `@fac/core` vs Python `fac_core` parity across 392 trials:
| Property ID | Surface Verified | Planted Mutant / Edge Law |
| :--- | :--- | :--- |
| `FAC-01-TENSOR-POLYGLOT-PARITY` | `StratifiedTensor` + `ValidMask` TS↔Py parity | `MUT-ZERO-INFILL-INVALID-MASK` (kills `0.0` infill) |
| `FAC-02-CAUCHY-POLYGLOT-AND-ANCHOR-LAW` | `CauchyFactorGraph` IRLS + anchor connectivity | Unanchored component refusal |
| `FAC-03-DECISION-MATRIX-NEG-INF-PARITY` | Non-compensatory `-Infinity` veto dominance | Tagged wire `"-Infinity"` parity |
| `FAC-04-INTERVAL-TREE-ORACLE` | AVL `IntervalTree` overlap queries | `MUT-CLOSED-UPPER-BOUND-BUG` (half-open boundary) |
| `FAC-05-FCP-DAG-CYCLE-AND-TOPO` | `FcpDag` acyclicity & topological sort | Cycle injection rejection |
| `FAC-06-DUAL-POLARITY-AND-VITERBI2BEST` | Dual-polarity `+1`/`-1` fields & 2-Best Viterbi | Order invariance & barrier checks |

## 3. Why Base Weights / Naive Systems Fail Here (`impulse_root`)
Vanilla agents write three unit tests matching the exact branch they just coded and declare "100% tested." Base weights exhibit three predictable failure impulses: (1) **Example bias** — testing `x = 1, 2` while ignoring `0`, `-0`, `NaN`, `\0`, and `MAX_SAFE_INTEGER`; (2) **Tautology & constant-generator cosplay** — checking `f(x) == f(x)` or feeding identical inputs so assertions pass vacuously; and (3) **Silent JSON coercion** — trusting `JSON.stringify(NaN) === "null"` which silently masks non-finite numerical drift across TS/Python boundaries.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Live Reality / Caveats
- **The `journalChain` Re-Serialization Trap (`6cbfc63`):** Prior to `6cbfc63`, `verify-receipt` parsed and re-serialized `journalChain` entries in ways that coerced literal wire strings like `"-Infinity"` before hashing, falsely failing valid receipts. `src/cli.ts:69-70` explicitly short-circuits `if (fieldKey === "journalChain") return v`.
- **Stage 1.5 Pre-`bwrap` Coupling:** Inside `FATE v4.4` (`static_preflight.py`), `FAST_FAIL_PBT_STAGE15` invokes `mpse-pbt-kernel run` AND an independent `verify-receipt` subprocess before spinning up `bwrap`. A tampered journal or escaping mutant stops the run in milliseconds.
- **Honest Live Caveat (Round-2 `hmac.key` Rotation):** While all 9 Fractal Stack repos recorded `pbt_verdict=PASS` and `31/31` mutants killed (`2026-12-27T18:03–18:50Z`), `fate_v42/state/hmac.key` rotated at `2026-12-27T19:29:03Z` — invalidating earlier `pbt1:` HMAC signatures until re-run on the current key (see [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]]).

## 5. Cross-System Integration Table
| Upstream / Downstream System | Coupling Seam | Contract / Artifact |
| :--- | :--- | :--- |
| [[fas-sys-01-fac-sdk-tri-parity-architecture]] | Imports `@fac/core` + `fac_py_oracle.py` | `StratifiedTensor`, `DecisionMatrix`, `assertAxisVariance`, polyglot parity |
| [[fas-sys-12-jesl-v3-kernel-effect-runtime]] | `src/jesl-workflow.ts` registers `mpse-pbt-fuzz` | Live `compileCard` + `runProgram` DAG `[mpse-pbt-fuzz -> fta-decision-gate]` |
| [[fas-sys-14-fate-v44-adversarial-dogfood-engine]] | `static_preflight.py` Stage 1.5 | `FAST_FAIL_PBT_STAGE15`, `pbt1:` HMAC receipt, independent `verify-receipt` |
| [[fas-sys-15-theatricality-and-anti-regression-gates]] | Lock 20 / Lock 21 mutant-kill synergy | Blocks `SELF_MIRROR_THEATER` and unit-test substitution |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Self-test strict math-ir, NUL/non-finite firewalls, mutant traps, journal chain
~/.local/bin/pbt meta-test
# Extract 5 deterministic contract surfaces from any CAD Blueprint
~/.local/bin/pbt extract /path/to/BLUEPRINT.md
# Execute suite + emit SHA-256 journal receipt, then verify independently
~/.local/bin/pbt run --spec repo/pbt/suite.pbt.ts --out pbt_receipt.json
~/.local/bin/pbt verify-receipt pbt_receipt.json
```
- **Hard Pass Bar:** `returncode == 0`, `overall_verdict == "PASS"`, `0` shrunk counterexamples, `100%` planted mutants caught, `auditAntiCosplay` variance `> 1e-9`, and `verify-receipt` `shaValid == true` with `journal_entries > 0`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Counterexample 1 (Theatrical Test Suite):** A suite asserting `result !== undefined` passes even when `MUT-ZERO-INFILL-INVALID-MASK` replaces missing `ValidMask` cells with `0.0` → blocked by `PBT_THEATRICAL_MUTANT_ESCAPED` (`SELF_MIRROR_THEATER`).
- **Counterexample 2 (Lookahead Leak):** An MPSE temporal card using `eventually`/`until` evaluated with `lookaheadOff: true` → blocked immediately with `CONTRADICTED` (`-Infinity`).
- **Counterexample 3 (Constant Generator):** Generator emitting `42` on every trial → `StratifiedCoverageAccumulator` reports `Var == 0 <= 1e-9` → `DEGENERATE_AXIS_VARIANCE`.
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-03-zero-tensor-cosplay-rank-fidelity-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]].
- **Provenance:** [[src-fas-09-jesl-v3-and-mpse-pbt-kernels]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]].
