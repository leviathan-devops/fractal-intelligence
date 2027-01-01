> **MPSE Metadata JSON:** `FAC-AX-05-dual-polarity-anchor-repulsion-fields.json` · **ID:** `FAC-AX-05` · **Tier:** `W5` · **Guard:** `FAC_POLARITY_NAN`
> **FCP Axis:** Coupled +1 Attractive Anchor vs -1 Repulsive Wall Field · **CSA Ref:** `fac_core.solvers.DualPolarityField | @fac/core:decision_matrix`
> **TL;DR:** Guidance and scoring systems MUST couple +1 attractive structural anchors with -1 repulsive hazard walls on a bounded [-1, +1] field with zero wall-clock epoch decay, replacing brittle 1D if/else proxy ladders and reactive-only crash checks.
> **Impulse Root Cured:** Reactive-only error checks (if err_count > 0: act) and flat 1D if/else penalty ladders that stay blind to silent green-test regressions.
> **Anchor:** `fia-fta-core/solvers.py:275-327; jesl-v3-kernel/core/fta-tensor.ts:10; FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §6`
# FAC-AX-05 · Dual-Polarity Coupled Anchor & Repulsion Fields (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (Potential Field Navigation vs. Bumper Cars)
Consider two ways to steer a drone through a canyon at high speed:
- **Reactive-Only Guidance (`if err > 0`):** Wait until the drone slams into the canyon wall before firing an alarm. When a trajectory drifts off course silently with zero crashes (`pytest 100% green`), reactive sensors report `ALL CLEAR` until failure is catastrophic.
- **Dual-Polarity Coupled Field (`+1 / -1`):** Every state coordinate experiences simultaneous **attractive pull (`+1`)** toward verified W5 structural anchors and **repulsive push (`-1`)** away from known silent failure cliffs, fused continuously onto `[-1, +1]` with zero arbitrary time decay.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ REACTIVE 1D IF/ELSE PROXY LADDER (BLIND TO SILENT DRIFT)               │
├────────────────────────────────────────────────────────────────────────┤
│  if crash_count == 0: return 1.0  ─► Silent lobotomy walks right past! │
│  if score < 0.5: score -= 0.2     ─► Ad-hoc cutoffs fight each other   │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-05 DUAL-POLARITY COUPLED FIELD (+1 ANCHOR / -1 REPULSION WALL)  │
├────────────────────────────────────────────────────────────────────────┤
│  [+1 Anchor Pulls: AST/Live Proven] ─┐                                 │
│                                      ├──► Bounded F ∈ [-1.0, +1.0]     │
│  [-1 Repulsion Walls: Cliff Guard]  ─┘    (∂w/∂epoch ≡ 0; Wall > Soft) │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Given active polarity terms $\{(p_k, w_k, s_k)\}_{k=1}^m$ where polarity $p_k \in \{+1, -1\}$, weight $w_k \ge 0$, and normalized strength $s_k \in [0, 1]$ (with finite guard), the bounded dual-polarity field score $F$ and epoch-invariance law are:
$$F = \operatorname{clip}_{[-1,\, +1]}\!\left( \frac{\sum_{k:\, p_k = +1} w_k s_k - \sum_{k:\, p_k = -1} w_k s_k}{\sum_{k=1}^m w_k + \varepsilon} \right) \in [-1, +1], \qquad \frac{\partial w_k}{\partial \text{epoch}} \equiv 0$$
Non-finite inputs (`NaN` / `Infinity` in $w_k$ or $s_k$) MUST fail closed loudly (`FAC_POLARITY_NAN`), and negative weights MUST raise immediately rather than inverting polarity silently. Furthermore, the field enforces exact antisymmetric parity under polarity inversion:
$$F\big(\{(-p_k, w_k, s_k)\}_{k=1}^m\big) \equiv -F\big(\{(+p_k, w_k, s_k)\}_{k=1}^m\big)$$
Repulsion walls carry dominating Bayesian precision so unanchored soft positive noise cannot mask an active hazard cliff.

| Symbol | Domain / Type | SDK Binding (`fac-py` / `fac-ts`) | Hard Enforcement Invariant |
| :--- | :--- | :--- | :--- |
| $p_k \in \{+1, -1\}$ | Polarity sign | `PolarityForce.polarity` | Strict `+1` anchor vs `-1` repulsion wall |
| $w_k, s_k$ | Finite `float >= 0` | `weight`, `strength` | `NaN`/`Inf` raises `FAC_POLARITY_NAN`; `∂w/∂epoch ≡ 0` |
| $F$ | `[-1.0, +1.0]` | `DualPolarityResult.score` | Antisymmetric: `F(-p) == -F(p)` (`< 1e-6` TS↔Py) |

## 3. Why Base Weights Collapse Into 1D Reactive Ladders (`impulse_root`)
1. **Binary Crash Fixation:** Base weights equate *"zero exceptions thrown"* with *"architecturally healthy"*, ignoring silent green-test defects like threshold relaxation or truncated lookback horizons.
2. **Threshold Stacking:** Fixing each newly discovered edge case by appending `elif x > c_i: score -= d_i` creates non-commutative order-dependent `if/else` spaghetti that obscures net field polarity.
3. **Arbitrary Recency Decay:** Engineers instinctively multiply old failure signals by `0.9 ** age`, allowing verified immutable failure patterns to evaporate merely because time passed.

## 4. Micro-Nuances & Edge Traps
1. **Zero-Weight Total Edge Case:** When no finite positive-weight forces exist ($\sum w_k = 0$), return an explicit neutral/unobserved state (`0.0` with `active_count = 0`) rather than dividing `0 / 0 -> NaN`.
2. **Symmetric Polarity Invariance:** Negating all polarities ($p_k \mapsto -p_k$) MUST negate the resulting score identically ($F(-p) = -F(p)$) to guarantee zero hidden directional bias inside the math kernel.
3. **Repulsion Walls Are Paired With Constructive Anchors:** A `-1` repulsion force alone freezes execution; pairing `-1` cliffs with `+1` structural anchors gives downstream solvers (`Viterbi2Best` / `DecisionMatrix`) an unambiguous safe vector.
4. **Separate Soft Polarity From `-Infinity` Hard Vetoes:** `DualPolarityField` scores continuous alignment in `[-1, +1]`; categorical disqualifications (`HardVetoCode`) NEVER rely on `-1` field weights — they escalate straight to `-Infinity` (`[[FAC-AX-06-unforgeable-minus-infinity-decision-matrix]]`).

## 5. Cross-Domain Structural Isomorphisms

| Domain | `+1` Attractive Anchor | `-1` Repulsion Wall | What 1D Reactive Checks Miss |
| :--- | :--- | :--- | :--- |
| **FAC SDK (`DualPolarityField`)** | Verified `RUNTIME_PROVEN` + AST match | Bypass proximity, `ValidMask` drop, blast depth | Silent `+2 LOC` threshold relaxation |
| **EpochSeal FIE v7.2** | Phase-transition `W5` operator pull | `E4` anti-lobotomy / cliff repulsion | Quiet horizon amputation (`LOOKBACK=180`) |
| **Robotics Potential Fields** | Goal pose parabolic attractor | Inverse-square obstacle boundary repulsion | Bumper sensor fires only post-collision |
| **Aircraft Flight Envelope** | Optimal climb/cruise attitude guidance | Alpha-floor & overspeed stick pusher | Stall horn sounding after wing departure |

## 6. Scope Boundary
- **MANDATORY WHEN:** Ranking competing architectural hypotheses, scoring continuous risk/alignment across multi-signal evidence, or steering autonomous execution away from silent degradation cliffs.
- **DO NOT OVER-ENGINEER WHEN:** Evaluating a purely binary syntactic invariant (e.g., valid JSON parse — use a deterministic `HardVetoCode` check).

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`reactive_ladder.py`) vs. Canonical Coupled Field:**

```python
# VIOLATION: Reactive check ignores silent threshold weakening & decays memory
def score_build(errors: int, llm_conf: float, epoch_age: int) -> float:
    return llm_conf * (0.9 ** epoch_age) if errors == 0 else -0.2

# CANONICAL: Coupled +1 anchor & -1 repulsion wall with zero epoch decay
res = DualPolarityField.score([
    PolarityForce(polarity=+1, weight=2.0, strength=0.90, label="ast_clean"),
    PolarityForce(polarity=-1, weight=5.0, strength=0.95, label="threshold_relax"),
])  # Repulsion wall dominates -> res.score < 0!
```

- **Exact Verification Gate:**
  `pytest fac-py/tests/test_solvers.py -k polarity && bun test fac-ts/tests/decision_matrix.test.ts` — verifies boundedness `[-1, +1]`, exact `F(-p) == -F(p)` symmetry, `0` epoch decay, and `FAC_POLARITY_NAN` rejection (`exit 0`).
- **Graph Links:** [[FAC-AX-04-cauchy-factor-graph-anchor-connectivity]], [[FAC-AX-06-unforgeable-minus-infinity-decision-matrix]], [[fic-ax-05-dual-polarity-anchor-and-repulsion-fields]].
- **Provenance:** `fia-fta-core/src/fia_fta_core/solvers.py:275-327`, `jesl-v3-kernel/core/fta-tensor.ts:10`, `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §6`.
