> **MPSE Metadata JSON:** `FAC-AX-01-stratified-tensor-and-validmask.json` · **ID:** `FAC-AX-01` · **Tier:** `W5` · **Guard:** `DEGENERATE_AXIS_VARIANCE`
> **FCP Axis:** Tensor Observation Integrity & Zero-Infill Masking · **CSA Ref:** `fac_core.tensor.StratifiedTensor | @fac/core:tensor`
> **TL;DR:** Missing, unmeasured, or non-finite tensor cells are NEVER silently backfilled with 0.0; every cell carries an explicit binary ValidMask bit, statistics aggregate strictly over valid_mask == true, and every spread-checked axis must maintain Var(axis) > 1e-6 to kill uniform scalar cloning.
> **Impulse Root Cured:** Coercing absent feeds or NaN telemetry to 0.0 (raw.get(k, 0.0)) and broadcasting one global scalar across every tensor slice.
> **Anchor:** `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §5; fia-fta-core/tensor.py:43-230`
# FAC-AX-01 · Stratified Tensor `ValidMask` & Non-Degenerate Axis Variance (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (Sensor Dropout Is Not Zero Reading)
Suppose an aircraft airspeed pitot tube freezes over during climb and stops reporting telemetry:
- A **naive pipeline (`0.0` infill)** substitutes `airspeed = 0.0` into the flight tensor. Now the stall-protection computer cannot distinguish *"pitot sensor offline"* from *"the plane is literally hovering at zero knots"*, triggering violent pitch-down commands from fake zero readings.
- A **stratified masked tensor (`ValidMask`)** separates **data value** from **observation validity**: the cell carries `valid = false`, downstream projections zero out only its mask weight, and remaining intact channels re-normalize cleanly. Equally lethal is **uniform scalar cloning**: copying one single global pressure value into all 501 price bins or all 16 diagnostic channels creates a flat cardboard sheet whose variance is zero.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ SILENT 0.0 INFILL & CLONE COLLAPSE (POISONS SCORES & HIDES OUTAGES)    │
├────────────────────────────────────────────────────────────────────────┤
│  [Missing P3] ─► float(raw.get("p3", 0.0)) ─► 0.0 looks like valid 0!  │
│  [Scalar s]   ─► broadcast [s, s, s, ..., s] ─► Var(axis) = 0 (CLONE)  │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-01 STRATIFIED TENSOR + EXPLICIT VALIDMASK (CLEAN ISOLATION)     │
├────────────────────────────────────────────────────────────────────────┤
│  [Cell c] ─► finite(v) & present(c) ─► ValidMask M(c) ∈ {0, 1}         │
│     ├── M(c) = 0 ─► Excluded from mean/var; shifts weight to live cells│
│     └── M(c) = 1 ─► assert Var_{M=1}(axis) > 1e-6 ─► StratifiedTensor  │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Let tensor $\mathcal{T}$ have declared axes $\mathcal{A}$, scales $\mathcal{S}$, and cells $c = (a, s, v_c, m_c) \in \mathcal{C}$. Every cell validity bit $\mathcal{M}(c)$ and per-axis moment MUST obey:
$$\mathcal{M}(c) = \mathbb{I}\!\big[m_c \land \text{present}(c) \land \text{isfinite}(v_c)\big] \in \{0, 1\}, \qquad \mu_a = \frac{\sum_{c \in \mathcal{C}_a} \mathcal{M}(c)\, v_c}{\sum_{c \in \mathcal{C}_a} \mathcal{M}(c)}$$
$$\forall\, a \in \mathcal{A}_{\text{spread}}:\quad N_{\text{valid}}(a) = \sum_{c \in \mathcal{C}_a} \mathcal{M}(c) \ge 1 \;\land\; \left(N_{\text{valid}}(a) \ge 2 \implies \text{Var}_{c \in \mathcal{C}_a,\,\mathcal{M}(c)=1}(v_c) > \epsilon\right)$$
where $\epsilon = 10^{-6}$ (`AXIS_VARIANCE_FLOOR`). Violations fail closed with `DEGENERATE_AXIS_VARIANCE`:
- **Empty-Axis Rejection:** $N_{\text{valid}}(a) = 0 \implies \text{raise } \texttt{DegenerateAxisVarianceError}$ (prevents silent empty aggregation returning `0.0` or `NaN`).
- **Clone-Collapse Rejection:** $N_{\text{valid}}(a) \ge 2 \land \text{Var}(a) \le 10^{-6} \implies \text{raise } \texttt{DegenerateAxisVarianceError}$ (catches uniform scalar broadcasting).
- **Zero-Infill Lookup:** `get_value(axis, scale)` returns `None` (`null` in TS) whenever a cell is absent or `valid == False` — NEVER `0.0`.

| Symbol | Domain / Type | SDK Binding (`fac-py` / `fac-ts`) | Hard Enforcement Invariant |
| :--- | :--- | :--- | :--- |
| $\mathcal{M}(c)$ | $\{0, 1\}$ boolean bit | `TensorCell.valid` / `valid_mask` | Forced `false` when `missing` or `¬isfinite(v)` |
| $\mu_a, \text{Var}_a$ | $\mathbb{R}_{\text{finite}}$ | `compute_axis_stats()` / `computeAxisStats()` | Computed strictly over `M(c) == 1` (`ddof=0`) |
| $\epsilon$ | $10^{-6}$ constant | `assert_axis_variance(eps=1e-6)` | Raises `DEGENERATE_AXIS_VARIANCE` if `Var <= eps` |

## 3. Why Base Weights Default to Silent `0.0` Infill (`impulse_root`)
1. **Exception Avoidance Reflex:** `dict.get("metric", 0.0)` or `val ?? 0` never throws `KeyError` or `TypeError` in toy unit tests, letting broken upstream data pipelines pass silently.
2. **Dense-Array Convenience:** Standard NumPy/JSON tutorials initialize `np.zeros(shape)` and overwrite populated slots, leaving unvisited slots indistinguishable from measured zeros.
3. **Fake-Tensor Broadcast Shortcut:** When an intermediate module lacks per-bin features, rushed code fills `tensor[:, ch, :] = scalar_estimate`, mimicking a multi-dimensional shape while carrying 1-bit entropy.

## 4. Micro-Nuances & Edge Traps
1. **Non-Finite Sentinels Inside `valid=True` Payloads:** Upstream JSON parsers or TypeScript bridges can pass `NaN` or `Infinity` tagged `valid: true`. `StratifiedTensor` normalization MUST re-mask `cell_valid = cell.valid and explicit_ok and math.isfinite(cell.value)` at construction time.
2. **Single-Valid-Cell Spread Exemption:** An axis with `N_valid == 1` legitimately has sample variance `0.0` when all other feeds are offline (`ValidMask == 0`). Apply the variance floor strictly when `N_valid >= 2` while still enforcing `N_valid >= 1`.
3. **Length-Mismatch Mask Rejection:** Passing an external `valid_mask` vector whose length differs from `cells` MUST raise an immediate `ValueError` rather than truncating or zipping short.
4. **Missing-Plane Graceful Degradation vs. Corruption:** Missing optional telemetry (e.g., omitted `--transcript` setting CoT plane `ValidMask[12..15] = 0`) is valid *only* when explicitly masked `False`; corrupt weights (`NaN` inside `fac_matcher_bmtca.json`) fail closed immediately (`FAC_WEIGHTS_CORRUPT`).

## 5. Cross-Domain Structural Isomorphisms

| Domain | Observed Tensor & Channel | `ValidMask = 0` Condition | Clone-Collapse Failure Mode |
| :--- | :--- | :--- | :--- |
| **Codebase Audit (`FAC / FASB`)** | `X_audit[16]` structural audit features | Omitted `--transcript` sets `cot[12..15]=0` | Filling missing AST metrics with `0.0` fakes clean code |
| **Multi-Feed Quant (`Plutus E1`)** | `T_IP_3D[4, 14, 501]` institutional feeds | Offline `P3` options or `P4` bank API | Broadcasting D1 trend across all 501 price bins |
| **Agent Continuity (`EpochSeal v7`)** | `T_FIE_5D[op, shape, phase, pol, scale]` | Absent fork lineage sets `L3` mask `0` | Cloning session-level score onto every operator |
| **Aerospace Sensor Fusion** | IMU + Pitot + GPS navigation state tensor | Frozen pitot tube flagged `valid=false` | `0.0` knots infill triggers false stall recovery |

## 6. Scope Boundary
- **MANDATORY WHEN:** Building any multi-channel feature vector, sensor/feed fusion matrix, audit tensor, or cross-runtime wire payload where feeds can be absent, heterogeneous, or corrupted.
- **DO NOT OVER-ENGINEER WHEN:** Summing guaranteed dense integer counts initialized cleanly inside a closed local loop (`sum(1 for x in items)`).

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`bad_infill.py`) vs. Canonical Fix:**

```python
# VIOLATION: masks missing P3/CoT telemetry as measured 0.0 and clones across scales
def build_broken_tensor(metrics: dict[str, float], scalar_risk: float):
    row = [metrics.get(k, 0.0) for k in ("cot_a", "cot_b", "ast_c")]  # 0.0 infill!
    cloned = [[scalar_risk] * 4 for _ in row]  # Var(axis) == 0.0 -> clone theater!
    return row, cloned

# CANONICAL FIX: explicit ValidMask + assert_axis_variance()
cells = [TensorCell("cot", s, metrics.get(s, math.nan), valid=(s in metrics), source="tx")
         for s in ("cot_a", "cot_b", "ast_c")]
tensor = StratifiedTensor(axes=("cot",), scales=("cot_a", "cot_b", "ast_c"), cells=cells)
tensor.assert_axis_variance(required_spread_axes=("cot",), eps=1e-6)
```

- **Exact Verification Gate:**
  `pytest fac-py/tests/test_tensor.py && bun test fac-ts/tests/tensor.test.ts` — missing cells MUST yield `get_value() is None` (`valid=False`) and uniform multi-cell spread axes MUST raise `DEGENERATE_AXIS_VARIANCE` (`exit 0`).
- **Graph Links:** [[FAC-AX-03-zero-tensor-cosplay-rank-fidelity]], [[FAC-AX-08-cross-runtime-tri-parity-wire-law]], [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]].
- **Provenance:** `fia-fta-core/src/fia_fta_core/tensor.py:43-230`, `jesl-v3-kernel/core/fta-tensor.ts:44-125`, `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §5`.
