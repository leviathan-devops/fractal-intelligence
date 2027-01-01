# FAS-AX-05 · Dual-Polarity Coupled Anchor & Repulsion Fields (`W5` · Weight `99`)

- **ID:** `FAS-AX-05` (`FAC-AX-05`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Guidance and continuous scoring systems MUST couple `+1` attractive structural anchors with `-1` repulsive hazard walls under strict zero-epoch-decay invariance ($\partial w_k / \partial \text{epoch} \equiv 0$) and exact polarity anti-symmetry ($F(-p) \equiv -F(p)$). This replaces reactive-only crash checks (`if err_count > 0`) and brittle 1D `if/else` penalty ladders that remain completely blind to silent green-test regressions.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-05-dual-polarity-anchor-repulsion-fields.md

## 1. Raw Intuitive Mental Model (Potential Field Navigation vs. Bumper Cars)

Consider two ways to guide an autonomous drone through a narrow canyon at high speed:
- **Reactive-Only Guidance (`if err > 0`):** Fly blind until the chassis slams into rock before firing an alarm. When a build drifts silently off-course with zero exceptions (`pytest 100% green`), reactive sensors broadcast **`ALL CLEAR`** right up to catastrophic failure.
- **Dual-Polarity Coupled Field (`+1` Anchor / `-1` Repulsion):** Every candidate state experiences simultaneous **attractive pull (`+1`)** toward verified `W5` structural anchors and **repulsive push (`-1`)** away from known silent failure cliffs, evaluated with zero arbitrary wall-clock decay so a verified invariant never fades simply because days passed.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ REACTIVE 1D IF/ELSE PROXY LADDER (BLIND TO SILENT DRIFT)               │
├────────────────────────────────────────────────────────────────────────┤
│  if crash_count == 0: return 1.0  ─► Silent lobotomy walks right past! │
│  if score < 0.5: score -= 0.2     ─► Ad-hoc cutoffs fight each other   │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-05 DUAL-POLARITY COUPLED FIELD (+1 ANCHOR / -1 REPULSION WALL)  │
├────────────────────────────────────────────────────────────────────────┤
│  [+1 Anchor Pulls: AST/Live Proven] ─┐                                 │
│                                      ├──► F = E_anchor - E_repel       │
│  [-1 Repulsion Walls: Cliff Guard]  ─┘    (∂w/∂epoch ≡ 0; F(-p)≡-F(p)) │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

Given active polarity terms $\{(p_k, w_k, a_k)\}_{k=1}^m$ with strict polarity $p_k \in \{+1, -1\}$, weight $w_k \ge 0$, and activation $a_k \in [0, 1]$, the **constitutional normalized field** and the **raw energy-difference SDK formulation** obey:
$$F_{\text{norm}} = \operatorname{clip}_{[-1,\, +1]}\!\left( \frac{\sum_{p_k = +1} w_k s_k - \sum_{p_k = -1} w_k s_k}{\sum_{k=1}^m w_k + \varepsilon} \right) \in [-1, +1], \qquad F_{\text{raw}} = \underbrace{\sum_{p_k = +1} w_k a_k}_{E_{\text{anchor}}} - \underbrace{\sum_{p_k = -1} w_k a_k}_{E_{\text{repel}}}$$
Both formulations enforce **exact time-invariance** and **exact anti-symmetry under polarity inversion**:
$$\frac{\partial w_k}{\partial \text{epoch}} \equiv 0, \qquad F\big(\{(-p_k, w_k, a_k)\}_{k=1}^m\big) \equiv -F\big(\{(+p_k, w_k, a_k)\}_{k=1}^m\big)$$
with deadband dominance threshold `1e-9` (`dominant_polarity = +1` if `net_field > 1e-9`, `-1` if `net_field < -1e-9`, else `0`; `solvers.py:611-616`, `cauchy.ts:539`).

| Runtime Layer | Verified `file:line` Anchor | Key Symbol & Hard Contract |
| :--- | :--- | :--- |
| Python SDK (`fac-py`) | `fac-py/src/fac_core/solvers.py:578-630` | `PolarityForce`, `DualPolarityResult`, `evaluate_dual_polarity_field`, `DualPolarityField.score` |
| TypeScript SDK (`fac-ts`) | `fac-ts/src/cauchy.ts:512-545` | `PolarityForce`, `DualPolarityResult`, `evaluateDualPolarityField`, `DualPolarityField.score` |
| Effect-TS (`fac-effect`) | `fac-effect/src/services.ts:114`, `layers.ts:230-235` | `FacDecisionServiceLive.evaluatePolarity` |
| Constitutional Card | `cards/FAC-AX-05-dual-polarity-anchor-repulsion-fields.md` | Fail-closed `FAC_POLARITY_NAN` guard specification & bounded `[-1, +1]` normalization |

> **Honest Spec-vs-Code Drift Recorded:** The constitutional `FAC-AX-05` contract mandates raising `FAC_POLARITY_NAN` on non-finite (`NaN`/`Infinity`) weights or activations and normalizing `F ∈ [-1, +1]`. In the current live SDK (`solvers.py:604-605`, `cauchy.ts:533-534`), non-finite `weight`/`activation` values silently clamp to `0.0` (`float(f.weight) if math.isfinite(f.weight) else 0.0`) and `net_field` is returned unnormalized as `anchor_energy - repulsion_energy`. Downstream gates and audits MUST validate finiteness before calling `DualPolarityField.score` until that drift is closed (`[[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]`).

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Binary Crash Fixation:** Base weights equate *"zero exceptions raised"* with *"healthy architecture"*, staying completely blind to silent green-test regressions such as relaxed thresholds, dead mocks, or truncated lookback windows.
2. **Threshold Stacking Spaghetti:** Fixing each newly discovered failure by appending `elif x > c_i: score -= d_i` produces order-dependent, non-commutative `if/else` ladders whose net polarity cannot be audited or inverted cleanly.
3. **Arbitrary Recency Decay:** Engineers instinctively multiply historical hazard weights by `0.9 ** age`. Immutable structural cliff laws do NOT lose validity just because 100 epochs passed — decaying them quietly re-arms old catastrophes!
4. **One-Sided Negativity Freeze:** Relying only on `-1` hazard penalties without paired `+1` structural anchors stalls planners in paralysis instead of providing a crisp safe gradient.

## 4. Micro-Nuances & Edge Traps

1. **Strict Polarity Domain Check:** Only exact integers `+1` and `-1` are legal (`solvers.py:602-603`, `cauchy.ts:530-532`); passing `0`, `2`, or booleans throws `ValueError` / `Error` loudly.
2. **Deadband `1e-9` Symmetry Guard:** Tiny IEEE rounding dust like `1e-16` around a balanced zero field must map to `dominant_polarity = 0`, NOT flicker between `+1` and `-1` across Python and V8.
3. **Zero-Total-Weight Edge Case:** Under normalized `F_norm`, when `sum(w_k) == 0`, return an explicit neutral unobserved state (`0.0`, `active_count=0`) rather than dividing `0 / 0 -> NaN`.
4. **Soft Field vs. `-Infinity` Hard Vetoes:** `DualPolarityField` scores *continuous* directional alignment. Categorical disqualifications (`HardVetoCode`, broken proofs, lobotomies) MUST NEVER sit at polarity `-1` hoping weights are big enough — they escalate immediately to IEEE `-Infinity` in `DecisionMatrix` (`[[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]]`).
5. **Empirical Bayesian Precision Pairing:** In historical learning loops, pair zero-decay field forces with empirical Bayesian precision `(hits + 1) / (hits + 2 * fp + 2)` rather than exponential forgetting (`[[fas-fnd-06-dual-polarity-fields-and-bayesian-invariance]]`).
6. **Negative Weight Trap:** Passing a negative weight silently flips `+1` into `-1` if clamped carelessly or passed raw. Validate `weight >= 0` and `isfinite` upfront at caller boundaries.

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | `+1` Attractive Anchor | `-1` Repulsion Wall | What 1D Reactive Checks Miss |
| :--- | :--- | :--- | :--- |
| **FAC SDK (`DualPolarityField`)** | Verified `RUNTIME_PROVEN` + AST match | Bypass proximity, `ValidMask` drop, blast depth | Silent `+2 LOC` threshold relaxation |
| **EpochSeal FIE Continuity** | Phase-transition `W5` operator pull | `E4` anti-lobotomy / cliff repulsion | Quiet horizon amputation (`LOOKBACK=180`) |
| **Plutus Institutional Physics** | Target liquidity & parent HTF magnet | Untouched opposing wall / trap sweep | Momentum chase directly into HTF supply |
| **Robotics Potential Fields** | Goal pose parabolic attractor | Inverse-square obstacle boundary repulsion | Bumper sensor fires only post-collision |
| **Aircraft Flight Envelope** | Optimal climb/cruise attitude guidance | Alpha-floor & overspeed stick pusher | Stall horn sounding after wing departure |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Ranking competing architectural hypotheses, fusing continuous structural evidence with hazard cliffs, or steering autonomous workflows away from silent degradation regimes.
- **DO NOT OVER-ENGINEER WHEN:** Evaluating a purely binary syntactic invariant (e.g., valid RFC-8259 JSON parse — use a deterministic `HardVetoCode` check).
- **Mechanical Verification Gates:**
  - `pytest fac-py/tests/test_fac_py.py` and `bun test fac-ts/tests/fac_ts.test.ts` (verify `F(-p) == -F(p)`, `1e-9` deadband, and zero epoch decay).
  - Pre-call finiteness assertion at caller boundary guarding against the open `solvers.py:604-605` / `cauchy.ts:533-534` silent-clamp drift until `FAC_POLARITY_NAN` throws natively.
  - `cli/fac-ctl parity --fixtures fixtures/golden_24.json` (proves exact `netField` & `dominantPolarity` match across Python, TS, and Effect).

## 7. Failure Counterexamples, Provenance & Graph Links

```python
# VIOLATION: Reactive check ignores silent threshold drift & applies lethal epoch decay
def score_build(errors: int, llm_conf: float, epoch_age: int) -> float:
    return llm_conf * (0.9 ** epoch_age) if errors == 0 else -0.2  # decays verified cliffs!

# CANONICAL: Coupled +1 anchor & -1 repulsion wall, zero decay, finite-checked inputs
terms = [
    PolarityForce(id="ast_clean", polarity=1, weight=2.0, activation=0.90),
    PolarityForce(id="threshold_relax", polarity=-1, weight=5.0, activation=0.95),
]
assert all(math.isfinite(t.weight) and t.weight >= 0 and math.isfinite(t.activation) for t in terms), "FAC_POLARITY_NAN"
res = DualPolarityField.score(terms)
assert res.net_field < 0 and res.dominant_polarity == -1
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-05-dual-polarity-anchor-repulsion-fields.md` & `.json`, `fac-py/src/fac_core/solvers.py:578-630`, `fac-ts/src/cauchy.ts:512-545`, `fac-effect/src/layers.ts:230-235`, `fia-fta-core/src/fia_fta_core/solvers.py:1-38` (thin shim re-exporting from `fac-py/src/fac_core/solvers.py`).
- **Verified Graph Links:** [[fas-fnd-06-dual-polarity-fields-and-bayesian-invariance]], [[fas-ax-04-cauchy-factor-graph-anchor-connectivity-law]], [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]], [[src-fas-03-fractal-architecture-core-sdk]].
