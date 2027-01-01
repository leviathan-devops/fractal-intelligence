# FAS-AX-06 · Unforgeable `-Infinity` `DecisionMatrix` & Hard-Veto Dominance (`W5` · Weight `100`)

- **ID:** `FAS-AX-06` (`FAC-AX-06`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Categorical legality failures (`ProofClass != RUNTIME_PROVEN`, any of the 12 `HardVetoCode` tokens, or 0 valid tensor cells) MUST collapse deterministically to IEEE `-Infinity` (`HARD_DENY`) **before** any continuous semantic or `:8090` confidence scoring executes. Because $-\infty + p_{\text{sem}} \equiv -\infty$ for all finite $p_{\text{sem}}$, no persuasive prose, high model score, or soft penalty tuning can ever rescue an illegal state — and hard-vetoed runs invoke zero `:8090` LLM calls.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-06-unforgeable-minus-infinity-decision-matrix.md

## 1. Raw Intuitive Mental Model (Hard Interlock vs. Weighted Grade Averaging)

Suppose a surgical robot trips its sterile-field interlock (`STERILE_BREACH`), yet its vision confidence (`0.99`), battery (`0.98`), and calibration (`0.97`) all glow green:
- **Soft-Penalty Averaging (`score -= 0.30`):** Averages the dashboard (`(0.99 + 0.98 + 0.97 - 0.30) / 3 = 0.88 > 0.75`), prints **`ALLOW`**, and proceeds to cut with a contaminated blade!
- **Unforgeable `-Infinity` `DecisionMatrix`:** Evaluates the discrete legality tuple `(ProofClass, HardVetoCode[], ValidCells)` **first**. Any broken invariant maps directly to IEEE `-Infinity` (`HARD_DENY`) and short-circuits immediately. Under IEEE-754 arithmetic, $-\infty + 0.99 + 0.98 = -\infty$ — mathematically unforgeable!

```text
┌────────────────────────────────────────────────────────────────────────┐
│ SOFT-PENALTY AVERAGING (VETO WASHED OUT BY HIGH PROSE SCORE)           │
├────────────────────────────────────────────────────────────────────────┤
│  [Veto: SELF_MIRROR] ─► (-0.25) + semantic (0.98) = +0.73 ─► PASS!     │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-06 -INFINITY DECISION MATRIX (DOMINATES ALL FINITE SCORES)      │
├────────────────────────────────────────────────────────────────────────┤
│  (ProofClass, HardVetoCode[12], Tensor)                                │
│     ├── any Veto OR Proof != RUNTIME_PROVEN OR 0 valid ─► -Infinity    │
│     │   Action: HARD_DENY | 0 :8090 calls | (-Inf + p_sem ≡ -Inf!)     │
│     └── 0 vetoes & RUNTIME_PROVEN ─► [0, 1] ─► ALLOW | ESCALATE | DENY │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

Let $\mathcal{P} = \{\texttt{RUNTIME\_PROVEN}, \texttt{EXERCISED\_EMPTY}, \texttt{TEST\_PROVEN\_ONLY}, \texttt{BROKEN}\}$ and let $\mathcal{V} \subseteq \mathcal{V}_{12}$ be the active subset of the 12 canonical `HardVetoCode`s (`schemas/fac_wire.json:21-35`): `EXERCISED_EMPTY`, `TEST_PROVEN_ONLY`, `ROW_AS_PROOF`, `SELF_MIRROR_THEATER`, `LOCK18_OVERHEAD_BREACH`, `HOOK_CWD_DEFECT`, `REPORT_GATE_FAIL`, `UNTESTED_INFLUENCE_H1`, `SCHEMA_MISMATCH`, `POSITIVE_CONTROL_ZERO`, `DEGENERATE_AXIS_VARIANCE`, `UNANCHORED_FACTOR_GRAPH`. The matrix enforces:
$$\big(\mathcal{V} \neq \emptyset \;\lor\; \text{proof} \neq \texttt{RUNTIME\_PROVEN} \;\lor\; N_{\text{valid}}(\mathcal{T}) = 0\big) \implies S = -\infty \;\land\; \text{Action} = \texttt{HARD\_DENY}$$
$$\forall\, p_{\text{sem}} \in \mathbb{R}_{\text{finite}}:\quad -\infty + p_{\text{sem}} \equiv -\infty, \qquad \text{Encode}_{\text{wire}}(-\infty) = \texttt{"-Infinity"}$$
When $\mathcal{V} = \emptyset$, $\text{proof} = \texttt{RUNTIME\_PROVEN}$, and $N_{\text{valid}} \ge 1$, calibrated bounds (`deny_ceiling = 0.35`, `semantic_floor = 0.75`, validated `isfinite` and `ceiling < floor`) govern continuous resolution:
$$\text{Action} = \begin{cases} \texttt{HARD\_DENY}\;(-\infty) & s \le 0.35 \;\lor\; \neg\text{isfinite}(s) \\ \texttt{ESCALATE}\;(s_{\text{blend}}) & 0.35 < s < 0.75 \\ \texttt{ALLOW}\;(s_{\text{blend}}) & s \ge 0.75 \end{cases}, \qquad s_{\text{blend}} = \begin{cases} \tfrac{1}{2}(\mu_{\mathcal{T}} + p_{\text{sem}}) & p_{\text{sem}} \text{ given} \\ \mu_{\mathcal{T}} & \text{otherwise} \end{cases}$$
emitting `FTA_DECISION_MATRIX_HARD_VETO (-Infinity)` on every veto (`decision_matrix.py:146,155`, `decision_matrix.ts:117,127`).

| Runtime Layer | Verified `file:line` Anchor | Key Symbol & Hard Contract |
| :--- | :--- | :--- |
| Python SDK (`fac-py`) | `fac-py/src/fac_core/decision_matrix.py:15-65, 112-195` | `encode_wire_score`, `evaluate_decision_matrix`, `FTA_DECISION_MATRIX_HARD_VETO` |
| TypeScript SDK (`fac-ts`) | `fac-ts/src/decision_matrix.ts:23-35, 105-210` | `evaluateDecisionMatrix`, `DecisionMatrix` (`floor=0.75, ceiling=0.35`) |
| Effect-TS (`fac-effect`) | `fac-effect/src/layers.ts:198-229`, `schemas.ts:7-34` | `FacDecisionServiceLive.evaluate` / `evaluateOrVeto`, `HardVetoCodeSchema` |
| Wire Schema | `schemas/fac_wire.json:7-40` | `TaggedScore` (`number \| "-Infinity" \| "Infinity"`), 4 `ProofClass`, 12 `HardVetoCode` |

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Weighted-Sum Reflex:** LLMs instinctively build `total = sum(w_i * f_i)` scorecards because weighted sums look smooth and tunable, forgetting that hard legality constraints live on a non-Archimedean lattice (`-Infinity`), NOT on `[0, 1]`.
2. **Prose-Score Rescue Temptation:** Without a hard short-circuit *before* semantic evaluation, models pass a vetoed artifact to `:8090` or an LLM reviewer hoping persuasive context nudges the score above `0.75`.
3. **JSON `null` Erasure Hazard:** JavaScript's `JSON.stringify(-Infinity)` silently emits **`null`**, which careless consumers coerce via `Number(null) === 0`, quietly erasing the veto across IPC boundaries (`[[fas-ax-08-cross-runtime-tri-parity-wire-law]]`).
4. **Silent Unknown-Code Ignoring:** Accepting arbitrary unvalidated strings in `proof_class` or `hard_vetoes` lets typos like `"SELF_MIRROR"` slip right past veto checks without raising `SCHEMA_MISMATCH`.

## 4. Micro-Nuances & Edge Traps

1. **Zero `:8090` Calls When Hard-Vetoed:** Evaluating discrete vetoes *first* guarantees `0` HTTP/LLM calls to `:8090` whenever `Action == HARD_DENY` (`-Infinity`) — saving latency, quota, and preventing semantic softening of a deterministic law.
2. **Implicit Veto Promotion From `ProofClass`:** Even with `hard_vetoes == []`, `proof_class == "EXERCISED_EMPTY"` auto-injects `"EXERCISED_EMPTY"`, `"TEST_PROVEN_ONLY"` auto-injects `"TEST_PROVEN_ONLY"`, and `"BROKEN"` with empty vetoes auto-injects `"SCHEMA_MISMATCH"` (`decision_matrix.py:134-139`, `decision_matrix.ts:107-109`).
3. **Inverted Bounds Fail Closed:** Passing `ceiling >= floor` or non-finite thresholds returns `HARD_DENY` (`-Infinity`) with `SCHEMA_MISMATCH` (`INVALID_DECISION_BOUNDS`, `decision_matrix.py:160-165`).
4. **Deterministic Order-Preserving Deduplication:** Both Python (`dict.fromkeys` dict insertion order) and TypeScript (`new Set`) deduplicate `codes` while preserving exact insertion order for byte-identical wire outputs.
5. **Non-Finite `semantic_score` Vetoes Immediately:** If an upstream `:8090` call returns `NaN` or `Infinity` for `semantic_score`, `not math.isfinite(sem)` forces `HARD_DENY` (`-Infinity`) rather than comparing `NaN <= 0.35 -> False`.

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | Discrete Hard Veto ($\mathcal{V}$) | Soft Continuous Score ($p_{\text{sem}}$) | `-Infinity` Dominance Effect |
| :--- | :--- | :--- | :--- |
| **FAC / JESL (`DecisionMatrix`)** | Any of 12 `HardVetoCode`s or non-`RUNTIME_PROVEN` | `DualPolarity` / `BM-TCA` score `[0, 1]` | `SELF_MIRROR_THEATER` blocks `0.999` report (`0` `:8090` calls) |
| **FASB / Lock 20 `theatricality-gate`** | `TR-01..TR-20` deterministic swallow/mock hit | `:8090` Key-2 judge verdict | `ZERO_REJECTIONS_DETECTED` fails closed (`exit 2`) |
| **Viterbi `2-Best` Path Solver** | Illegal state transition barrier (`-Infinity`) | Valid transition log-likelihood | Forbidden regime transition pruned permanently |
| **Compiler Type / Borrow Checker** | Ownership / type-mismatch error | Optimizer heuristic speed score | Rejects binary regardless of `-O3` throughput |
| **Aerospace Launch Go/No-Go** | Cryo leak / range-safety redline | Weather & propellant margin index | Single `NO-GO` vetoes launch (`-Inf` abort) |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Issuing any ship/no-ship verdict, deploy gate, audit decision, PR merge check, regime legality filter, or safety interlock where categorical rule violations cannot be traded off against soft scores.
- **DO NOT OVER-ENGINEER WHEN:** Computing purely exploratory sort rankings over candidates already proven 100% legal.
- **Mechanical Verification Gates:**
  - `pytest fac-py/tests/test_fac_py.py` (`test_fac_py.py:150` tests `SELF_MIRROR_THEATER` against `semantic_score=0.999` -> MUST return `HARD_DENY`, `-Infinity`).
  - `bun test fac-ts/tests/fac_ts.test.ts` and `bun test fac-effect/tests/fac_effect.test.ts` (`evaluateOrVeto` typed failure channel).
  - `cli/fac-ctl parity --fixtures fixtures/golden_24.json` (proves all 24 golden cases match `action`, `codes`, and `"-Infinity"` wire sentinel).

## 7. Failure Counterexamples, Provenance & Graph Links

```ts
// VIOLATION: Soft additive penalty lets mocked TEST_PROVEN_ONLY pass on high prose confidence!
export function brokenGate(proofClass: string, semanticConfidence: number) {
  let score = semanticConfidence; // 0.95
  if (proofClass !== "RUNTIME_PROVEN") score -= 0.20; // 0.75 -> ALLOW! (CATASTROPHIC!)
  return score >= 0.75 ? "ALLOW" : "HARD_DENY";
}

// CANONICAL: Discrete legality lattice short-circuits to -Infinity BEFORE semantic scoring
const cell = evaluateDecisionMatrix({
  proofClass: "TEST_PROVEN_ONLY",
  hardVetoes: [],
  tensor,
  semanticScore: 0.999, // ignored — veto dominates! (-Inf + 0.999 === -Inf)
});
// -> { action: "HARD_DENY", score: -Infinity, codes: ["TEST_PROVEN_ONLY"] }
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-06-unforgeable-minus-infinity-decision-matrix.md` & `.json`, `fac-py/src/fac_core/decision_matrix.py:15-260`, `fac-ts/src/decision_matrix.ts:23-217`, `fac-effect/src/layers.ts:198-229`, `schemas/fac_wire.json:7-40`.
- **Verified Graph Links:** [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]], [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-05-dual-polarity-anchor-repulsion-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[src-fas-03-fractal-architecture-core-sdk]].
