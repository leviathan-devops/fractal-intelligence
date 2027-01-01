# FAS-AX-01 · Stratified Tensor `ValidMask` & Non-Degenerate Axis Variance (`W5` · Weight `100`)

- **ID:** `FAS-AX-01` (`FAC-AX-01`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Missing, unmeasured, or non-finite tensor cells are NEVER silently backfilled with `0.0`; every cell carries an explicit binary `ValidMask` bit computed as $\mathcal{M}(c) = \mathbb{I}[m_c \land \text{present}(c) \land \text{isfinite}(v_c)]$, statistics aggregate strictly over `M(c) == 1`, and every spread-checked axis with $N_{\text{valid}} \ge 2$ must maintain $\text{Var}(a) > 10^{-6}$ or fail closed with `DEGENERATE_AXIS_VARIANCE`. This kills both silent sensor-dropout poisoning (`raw.get(k, 0.0)`) and uniform scalar cloning across multi-axis tensors.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-01-stratified-tensor-and-validmask.md

## 1. Raw Intuitive Mental Model (Sensor Dropout Is Not Zero Reading)

Suppose an aircraft's pitot airspeed tube freezes solid during climb and stops emitting telemetry packets:
- A **naive pipeline (`0.0` infill)** substitutes `airspeed = 0.0` into the flight-control tensor. Now the stall-protection computer cannot distinguish *"pitot sensor offline"* from *"the jet is literally hovering at zero knots"*, triggering violent pitch-down recovery commands from fabricated zeros.
- A **stratified masked tensor (`ValidMask`)** decouples **data value** from **observation validity**: the absent cell carries `valid = false`, downstream projections zero out only its mask weight, and surviving live channels re-normalize cleanly. Equally lethal is **uniform scalar cloning**: broadcasting one global risk number across all 501 price bins or all 24 `FacPlaneTensor4x6` coordinates fabricates a flat cardboard sheet with `Var(axis) = 0.0`.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ SILENT 0.0 INFILL & CLONE COLLAPSE (POISONS SCORES & HIDES OUTAGES)    │
├────────────────────────────────────────────────────────────────────────┤
│  [Missing P3] ─► float(raw.get("p3", 0.0)) ─► 0.0 fakes valid zero!    │
│  [Scalar s]   ─► broadcast [s, s, s, ..., s] ─► Var(axis) = 0 (CLONE)  │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-01 STRATIFIED TENSOR + EXPLICIT VALIDMASK (CLEAN ISOLATION)     │
├────────────────────────────────────────────────────────────────────────┤
│  [Cell c] ─► present(c) ∧ finite(v) ∧ m_c ─► ValidMask M(c) ∈ {0, 1}   │
│     ├── M(c) = 0 ─► Excluded from μ, Var; returns None/null on lookup  │
│     └── M(c) = 1 ─► assert Var_{M=1}(axis) > 1e-6 ─► StratifiedTensor  │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

Let tensor $\mathcal{T}$ have declared axes $\mathcal{A}$, scales $\mathcal{S}$, and cells $c = (a, s, v_c, m_c) \in \mathcal{C}$. Every cell's effective validity bit $\mathcal{M}(c)$ and per-axis population moments (`ddof=0`) MUST satisfy:
$$\mathcal{M}(c) = \mathbb{I}\!\big[m_c \land \text{present}(c) \land \text{isfinite}(v_c)\big] \in \{0, 1\}, \qquad \mu_a = \frac{\sum_{c \in \mathcal{C}_a} \mathcal{M}(c)\, v_c}{\sum_{c \in \mathcal{C}_a} \mathcal{M}(c)}$$
$$\text{Var}_a = \frac{1}{N_{\text{valid}}(a)} \sum_{c \in \mathcal{C}_a} \mathcal{M}(c)\,(v_c - \mu_a)^2, \qquad N_{\text{valid}}(a) = \sum_{c \in \mathcal{C}_a} \mathcal{M}(c)$$
$$\forall\, a \in \mathcal{A}_{\text{spread}}:\quad N_{\text{valid}}(a) \ge 1 \;\land\; \big(N_{\text{valid}}(a) \ge 2 \implies \text{Var}_a > \epsilon\big), \qquad \epsilon = 10^{-6}$$
Violations fail closed immediately with `DegenerateAxisVarianceError` (`code="DEGENERATE_AXIS_VARIANCE"`):
- **Empty-Tensor Guard:** $\mathcal{A} = \emptyset \implies \texttt{SCHEMA\_MISMATCH}$ (`FAC_EMPTY_TENSOR_AXES`, `tensor.py:224`).
- **Empty-Axis Rejection:** $N_{\text{valid}}(a) = 0 \implies \texttt{DEGENERATE\_AXIS\_VARIANCE}$ (`tensor.py:232-236`, `tensor.ts:158`).
- **Clone-Collapse Rejection:** $N_{\text{valid}}(a) \ge 2 \land \neg(\text{Var}_a > 10^{-6}) \implies \texttt{DEGENERATE\_AXIS\_VARIANCE}$ (`tensor.py:238-246`, `tensor.ts:164`). Note the strict `not (variance > eps)` negation also catches `NaN` variance!
- **Zero-Infill Lookup:** `get_tensor_value` / `getTensorValue` (`tensor.ts:113-116`) returns `None` / `null` whenever a cell is absent or `valid == false` — NEVER `0.0`.

| Runtime Layer | Verified `file:line` Anchor | Key Symbol & Hard Contract |
| :--- | :--- | :--- |
| Python SDK (`fac-py`) | `fac-py/src/fac_core/tensor.py:38-47, 190-247` | `DegenerateAxisVarianceError`, `compute_axis_stats`, `assert_axis_variance(eps=1e-6)` |
| TypeScript SDK (`fac-ts`) | `fac-ts/src/tensor.ts:29-32, 69-169` | `isCellValid`, `getTensorValue`, `computeAxisStats`, `assertAxisVariance` |
| Effect-TS (`fac-effect`) | `fac-effect/src/layers.ts:71-89` | `FacTensorServiceLive` wrapping `assertAxisVariance` in typed `Effect` error channel |
| 4×6 Matrix Container | `fac-py/src/fac_core/tensor.py:250-260`, `fac-ts/src/tensor.ts:179-232` | `FacPlaneTensor4x6` (`values[4][6]` + `valid_mask[4][6]`, `facPlaneToStratifiedTensor`) |
| Wire Schema | `schemas/fac_wire.json:45-100` | `TensorCell`, `StratifiedTensor`, `FacPlaneTensor4x6.v1` (`value: [number, null]`, `valid: boolean`) |

*(All paths relative to `$FRACTAL_HOME/packages/fractal-architecture-core/`.)*

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Exception-Avoidance Reflex:** Autoregressive models instinctively write `dict.get("metric", 0.0)` or `val ?? 0` because it never throws `KeyError` or `TypeError` in toy unit tests, letting silent upstream feed outages masquerade as measured zeros.
2. **Dense-Array Allocation Habit:** Standard NumPy and JSON tutorials initialize `np.zeros(shape)` and overwrite populated indices, permanently erasing the boundary between *"measured zero"* and *"never observed"*.
3. **Fake-Tensor Broadcast Shortcut:** When an intermediate module lacks per-bin features, rushed code writes `tensor[:, ch, :] = scalar_estimate`, preserving multi-dimensional shape metadata while collapsing Shannon entropy to a single scalar.
4. **Naive Comparison Blindness:** Writing `if variance <= eps:` instead of `if not (variance > eps):` allows IEEE `NaN` variance to slip silently past the gate because `NaN <= 1e-6` evaluates to `False`.

## 4. Micro-Nuances & Edge Traps

1. **Non-Finite Sentinels Inside `valid=True` Payloads:** Upstream JSON parsers or JS bridges can deliver `NaN` or `Infinity` tagged `valid: true`. Normalization MUST recompute `is_valid = cell.valid and explicit_ok and isfinite(cell.value)` at construction time rather than trusting incoming flags.
2. **Single-Valid-Cell Spread Exemption:** An axis with `N_valid == 1` legitimately has population variance `0.0` when sibling feeds are offline (`M = 0`). Enforce the variance floor strictly when `N_valid >= 2`, while always requiring `N_valid >= 1` on every declared axis.
3. **Length-Mismatch Mask Rejection:** Passing an external `valid_mask` vector whose length diverges from `cells` MUST fail loudly rather than truncating or zipping short, which would misalign validity bits onto the wrong cells.
4. **Missing Telemetry vs. Corrupt Model Weights:** Omitting optional telemetry (e.g., no `--transcript` setting CoT plane `ValidMask` row to `false`) is valid *only* when explicitly masked `0`. Corrupt numerical parameters (`NaN`/`Inf` inside `fac_matcher_bmtca.json`) are NEVER masked — they fail closed immediately (`FAC_WEIGHTS_CORRUPT`).
5. **Population (`ddof=0`) vs. Sample (`ddof=1`) Parity Trap:** `fac-py` and `fac-ts` both divide variance by `len(valid)` (`ddof=0`). Mixing `statistics.variance` (`N-1`) on one side breaks cross-runtime parity (`[[fas-ax-08-cross-runtime-tri-parity-wire-law]]`).
6. **Zero-Energy `DecisionMatrix` Escalation:** Even if a tensor passes construction with all cells masked `false`, `DecisionMatrix` catches `len(valid_cells) == 0` and emits `HARD_DENY` (`-Infinity`) with `POSITIVE_CONTROL_ZERO` (`decision_matrix.py:150-156`).

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | Observed Tensor & Channel | `ValidMask = 0` Condition | Clone-Collapse Failure Mode |
| :--- | :--- | :--- | :--- |
| **FAC / FASB Codebase Audit** | `FacPlaneTensor4x6` (`4` planes × `6` features) | Omitted `--transcript` sets CoT row `valid=false` | Filling missing AST metrics with `0.0` fakes clean code |
| **Plutus E1 / LTV Quant** | `T_IP_3D[4, 14, 501]` / `T_LTV_3D[4, 8, 501]` | Offline `P3` options or `P4` bank feed | Broadcasting D1 bias across all 501 price bins |
| **BM-TCA Archetype Matcher** | `272w` masked cross-attention (`P=4, D=6`) | Masked plane skipped via `ValidMask` gate | Uniform plane vector fails `DEGENERATE_AXIS_VARIANCE` |
| **EpochSeal FIE Continuity** | `T_FIE_5D[op, shape, phase, pol, scale]` | Absent fork lineage masks `L3` bits `0` | Cloning session-level score onto every operator |
| **Aerospace Sensor Fusion** | IMU + Pitot + GPS state vector | Frozen pitot tube flagged `valid=false` | `0.0` knots infill triggers false stall recovery |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Designing or auditing any multi-channel feature vector, sensor/feed fusion matrix, audit tensor, `FacPlaneTensor4x6` payload, or cross-runtime wire schema where feeds may be absent, heterogeneous, or corrupted.
- **DO NOT OVER-ENGINEER WHEN:** Accumulating guaranteed dense integer loop counters initialized locally inside a closed pure function (`sum(1 for x in items)`).
- **Mechanical Verification Gates:**
  - `pytest fac-py/tests/test_fac_py.py` (`test_fac_py.py:73-74` verifies `DEGENERATE_AXIS_VARIANCE` and `test_fac_py.py:279` verifies all-false mask rejection).
  - `bun test fac-ts/tests/fac_ts.test.ts` and `bun test fac-effect/tests/fac_effect.test.ts` (verify `getTensorValue() === null` on masked cells and `FacTensorServiceLive` failure channel).
  - `cli/fac-ctl parity --fixtures fixtures/golden_24.json --eps 1e-6` (confirms identical `ValidMask` handling across Python, TS, and Effect).

## 7. Failure Counterexamples, Provenance & Graph Links

```python
# VIOLATION: masks absent telemetry as measured 0.0 and clones one scalar across scales
def build_broken_tensor(metrics: dict[str, float], scalar_risk: float):
    row = [metrics.get(k, 0.0) for k in ("cot_a", "cot_b", "ast_c")]  # silent 0.0 infill!
    cloned = [[scalar_risk] * 4 for _ in row]                        # Var(axis) == 0.0 clone!
    return row, cloned

# CANONICAL: explicit ValidMask + strict not-(variance > eps) floor check
cells = [
    TensorCell("cot", s, metrics.get(s, math.nan), valid=(s in metrics), source="tx")
    for s in ("cot_a", "cot_b", "ast_c")
]
tensor = StratifiedTensor(axes=("cot",), scales=("cot_a", "cot_b", "ast_c"), cells=cells)
assert_axis_variance(tensor, required_spread_axes=("cot",), eps=1e-6)
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-01-stratified-tensor-and-validmask.md` & `.json`, `fac-py/src/fac_core/tensor.py:38-260`, `fac-ts/src/tensor.ts:29-232`, `fac-effect/src/layers.ts:71-89`, `schemas/fac_wire.json:45-100`, `fia-fta-core/src/fia_fta_core/tensor.py:1-74` (thin re-export shim wrapping `fac-py/src/fac_core/tensor.py`).
- **Verified Graph Links:** [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]], [[fas-ax-03-zero-tensor-cosplay-rank-fidelity-law]], [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-ax-09-bilinear-masked-tensor-cross-attention-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]], [[src-fas-03-fractal-architecture-core-sdk]].
