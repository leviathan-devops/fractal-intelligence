> **MPSE Metadata JSON:** `FAC-AX-06-unforgeable-minus-infinity-decision-matrix.json` · **ID:** `FAC-AX-06` · **Tier:** `W5` · **Guard:** `FTA_DECISION_MATRIX_HARD_VETO`
> **FCP Axis:** Discrete Legality Lattice & IEEE -Infinity Dominance · **CSA Ref:** `fac_core.decision_matrix.DecisionMatrix | @fac/core:decision_matrix`
> **TL;DR:** Illegal structural states and active HardVetoCodes MUST resolve to IEEE -Infinity (HARD_DENY) BEFORE any continuous semantic or confidence scoring runs, so no amount of persuasive LLM prose or high finite confidence can ever outweigh a violated invariant (-Inf + p = -Inf).
> **Impulse Root Cured:** Using soft additive penalties (score -= 0.25) for fatal structural defects, letting high prose confidence override a broken proof or mock bypass.
> **Anchor:** `fia-fta-core/decision_matrix.py:11-200; jesl-v3-kernel/core/fta-tensor.ts:16-36; FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §6`
# FAC-AX-06 · Unforgeable `-Infinity` `DecisionMatrix` & Hard-Veto Dominance (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (A Hard Lockbox vs. Weighted Grade Averaging)
Suppose a surgical robot fails its sterile-field interlock (`STERILE_BREACH`), yet its camera confidence (`0.99`), battery (`0.98`), and motor calibration (`0.97`) all read stellar:
- **Soft-Penalty Averaging (`score -= 0.3`):** Averages the metrics (`(0.99 + 0.98 + 0.97 - 0.30) / 3 = 0.88 > 0.75`), cheerfully flashes **`ALLOW`**, and operates with an unsterile blade!
- **Unforgeable `-Infinity` `DecisionMatrix`:** Evaluates the discrete legality tuple `(ProofClass, HardVetoCode[], Tensor)` **first**. Any violated hard veto maps directly to IEEE `-Infinity` (`HARD_DENY`). Under addition, $-\infty + 0.99 + 0.98 = -\infty$ — mathematically unforgeable!

```text
┌────────────────────────────────────────────────────────────────────────┐
│ SOFT-PENALTY AVERAGING (VETO WASHED OUT BY HIGH PROSE SCORE)           │
├────────────────────────────────────────────────────────────────────────┤
│  [Veto: SELF_MIRROR] ─► (-0.25) + semantic (0.98) = +0.73 ─► PASS!     │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-06 -INFINITY DECISION MATRIX (DOMINATES ALL FINITE SCORES)      │
├────────────────────────────────────────────────────────────────────────┤
│  (ProofClass, HardVetoCode[12], Tensor)                                │
│     ├── any Veto OR Proof != RUNTIME_PROVEN ─► -Inf (HARD_DENY)        │
│     │                                          (-Inf + p_sem ≡ -Inf!)  │
│     └── 0 vetoes & RUNTIME_PROVEN ─► [0, 1] ─► ALLOW | ESCALATE        │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Let $\mathcal{P} = \{\texttt{RUNTIME\_PROVEN}, \texttt{EXERCISED\_EMPTY}, \texttt{TEST\_PROVEN\_ONLY}, \texttt{BROKEN}\}$ and let $\mathcal{V} \subseteq \mathcal{V}_{12}$ be the active set among the 12 canonical `HardVetoCode`s (`EXERCISED_EMPTY`, `TEST_PROVEN_ONLY`, `ROW_AS_PROOF`, `SELF_MIRROR_THEATER`, `LOCK18_OVERHEAD_BREACH`, `HOOK_CWD_DEFECT`, `REPORT_GATE_FAIL`, `UNTESTED_INFLUENCE_H1`, `SCHEMA_MISMATCH`, `POSITIVE_CONTROL_ZERO`, `DEGENERATE_AXIS_VARIANCE`, `UNANCHORED_FACTOR_GRAPH`). The matrix enforces:
$$\big(\mathcal{V} \neq \emptyset \;\lor\; \text{proof} \neq \texttt{RUNTIME\_PROVEN}\big) \implies S_{\text{total}} = -\infty \;\land\; \text{Action} = \texttt{HARD\_DENY}$$
$$\forall\, p_{\text{sem}} \in \mathbb{R}_{\text{finite}}:\quad -\infty + p_{\text{sem}} = -\infty, \qquad \text{WireEncode}(-\infty) = \texttt{"-Infinity"}$$
When $\mathcal{V} = \emptyset$ and $\text{proof} = \texttt{RUNTIME\_PROVEN}$, finite scores map deterministically across calibrated bands (`allow_floor = 0.75`, `deny_ceiling = 0.35`, escalation band `(0.35, 0.75)`).

| Symbol | Domain / Type | SDK Binding (`fac-py` / `fac-ts`) | Hard Enforcement Invariant |
| :--- | :--- | :--- | :--- |
| $\mathcal{P}$ | 4-state `ProofClass` | `ProofClass` literal | Anything `!= "RUNTIME_PROVEN"` forces `HARD_DENY` |
| $\mathcal{V}_{12}$ | 12 `HardVetoCode`s | `HARD_VETO_CODES` | Non-empty `vetoes` sets `score = -Infinity` |
| `allow_floor` | `0.75` / `deny=0.35` | `DecisionMatrix.__init__` | Derived from `decision_matrix.py:124-125` |

## 3. Why Base Weights Default to Soft Penalties (`impulse_root`)
1. **Weighted-Sum Reflex:** Engineers instinctively build `total = sum(w_i * f_i)` scorecards because weighted sums look smooth and tunable, forgetting that hard legality constraints live on a non-Archimedean lattice (`-Inf`), not `[0, 1]`.
2. **Prose-Score Override Temptation:** In LLM-assisted pipelines, models expect a strong `:8090` or prose argument to rescue a borderline run — unless `-Infinity` short-circuits the score mathematically before prose runs.
3. **JSON `null` Coercion Bug:** JavaScript `JSON.stringify(-Infinity)` produces `null`, which careless consumers read back as `0`, silently erasing the hard veto across IPC boundaries!

## 4. Micro-Nuances & Edge Traps
1. **Short-Circuit Before `:8090` / LLM Escalation:** Whenever `DecisionMatrix` resolves `HARD_DENY` (`-Infinity`), skip downstream Layer-2B / `:8090` LLM calls completely — saving latency and preventing any LLM from softening a deterministic veto.
2. **Implicit Veto Promotion From `ProofClass`:** Even if `hard_vetoes == []`, passing `ProofClass == "EXERCISED_EMPTY"` or `"TEST_PROVEN_ONLY"` MUST automatically inject the matching `HardVetoCode` and yield `-Infinity` (`HARD_DENY`).
3. **Deduplicate While Preserving Order:** Preserve deterministic insertion order across `HardVetoCode[]` (`dict.fromkeys` / ordered set) so Python and TypeScript emit byte-identical `codes` arrays.
4. **Explicit `"-Infinity"` Wire Tagging:** Never emit bare JSON `-Infinity` or `null`; serialize `"-Infinity"` cleanly per `schemas/fac_wire.json` (`[[FAC-AX-08-cross-runtime-tri-parity-wire-law]]`).

## 5. Cross-Domain Structural Isomorphisms

| Domain | Discrete Hard Veto ($\mathcal{V}$) | Soft Continuous Score ($p_{\text{sem}}$) | `-Infinity` Dominance Effect |
| :--- | :--- | :--- | :--- |
| **FAC / JESL (`DecisionMatrix`)** | Any of 12 `HardVetoCode`s or non-`RUNTIME_PROVEN` | `DualPolarity` / `320w` score `[0,1]` | `SELF_MIRROR_THEATER` blocks `0.99` report |
| **FASB Stage-3 Audit** | `FABRICATED_CITATION` / `DEGENERATE_AXIS` | Layer-2B Effect narrative | `SHIP_BLOCKED` (`exit 2`) cannot be talked down |
| **Compiler Type Checker** | Ownership / borrow / type-mismatch error | Optimizer heuristic performance score | Rejects binary regardless of `-O3` speed gain |
| **Airbus / SpaceX Launch Go/No-Go** | Cryo valve leak / redline range violation | Propellant load & weather index | Single `NO-GO` vetoes launch (`-Inf` abort) |

## 6. Scope Boundary
- **MANDATORY WHEN:** Making any ship/no-ship, deploy-gate, audit-verdict, regime-legality, or safety-interlock decision where categorical rule violations cannot be traded off against soft scores.
- **DO NOT OVER-ENGINEER WHEN:** Computing pure exploratory rankings where every candidate is already guaranteed legal.

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`soft_penalty.ts`) vs. Canonical Matrix:**

```ts
// VIOLATION: Soft penalty lets mocked TEST_PROVEN_ONLY pass if prose score >= 0.90
export function brokenGate(proofClass: string, semanticConfidence: number) {
  let score = semanticConfidence; // 0.95
  if (proofClass !== "RUNTIME_PROVEN") score -= 0.20; // 0.75 -> ALLOW! (FATAL!)
  return score >= 0.75 ? "ALLOW" : "HARD_DENY";
}

// CANONICAL: Discrete matrix evaluates HardVetoes BEFORE continuous scoring
const cell = evaluateDecisionMatrix({ proofClass: "TEST_PROVEN_ONLY", hardVetoes: [], tensor });
// -> { action: "HARD_DENY", score: -Infinity, codes: ["TEST_PROVEN_ONLY"] }
```

- **Exact Verification Gate:**
  `pytest fac-py/tests/test_decision_matrix.py && bun test fac-ts/tests/decision_matrix.test.ts` — all 12 `HardVetoCode`s + non-`RUNTIME_PROVEN` classes MUST return `action="HARD_DENY"` and `score="-Infinity"` even when tensor score is `1.0` (`exit 0`).
- **Graph Links:** [[FAC-AX-05-dual-polarity-anchor-repulsion-fields]], [[FAC-AX-07-anti-lobotomy-and-non-circular-proof]], [[FAC-AX-08-cross-runtime-tri-parity-wire-law]].
- **Provenance:** `fia-fta-core/src/fia_fta_core/decision_matrix.py:11-200`, `jesl-v3-kernel/core/fta-tensor.ts:16-36`, `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §6`.
