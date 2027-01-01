# FAS-AX-03 · Zero Tensor Cosplay & AST-Verified Rank Fidelity (`W5` · Weight `99`)

- **ID:** `FAS-AX-03` (`FAC-AX-03`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** A declared $K$-dimensional tensor MUST genuinely populate, stratify, and differentiate all $K$ axes in both AST structure and live runtime execution (`K_ast == K_spec`, `Var_d > 1e-6`, non-zero K-way ablation delta). Wrapping a 1D flat loop, global dot-product, or uniform constant cutoff (`180d` / `n-90`) inside 3D/5D architectural labels is Tensor Cosplay — the exact relapse that hit live `step56437` — and triggers an automatic hard block via `DEGENERATE_AXIS_VARIANCE` and BM-TCA archetype matching.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-03-zero-tensor-cosplay-rank-fidelity.md

## 1. Raw Intuitive Mental Model (A Multi-Tab Workbook vs. One Sticky Note)

Imagine ordering a 3-dimensional engineering ledger (`4 timeframes × 8 evidence pages × 501 price bins`):
- **Tensor Cosplay (`rank_claimed = 5, rank_ast = 1`)** takes a single sticky note (a 1D flat list), staples a shiny cover sheet labeled `"5D HOLOGRAPHIC TENSOR"` on top, and either drops pages 2–8 entirely or copies the same scalar across every tab. Any shallow check that inspects only class names or `ndim` cheers loudly, while the downstream solver eats 1D mush.
- **Rank Fidelity** demands mechanical proof that `K_ast == K_spec`: every named axis carries distinct scale semantics, maintains non-zero population variance (`Var > 1e-6`), and moves the final solver output meaningfully when ablated to zero.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ TENSOR COSPLAY (RANK_CLAIMED = 5, RANK_AST = 1 — HALLOWEEN COSTUME)    │
├────────────────────────────────────────────────────────────────────────┤
│  Docstring: "T_E1_5D[week, tf, ch, bin, pol]"                          │
│  Runtime  : [score(row) for row in flat_list] ─► 4 axes DROPPED!       │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-03 RANK FIDELITY (EVERY NAMED AXIS POPULATED & CAUSALLY ACTIVE) │
├────────────────────────────────────────────────────────────────────────┤
│  Axis 0 (TF)  : [1D(5y), 4H(2y), 1H(270d), 30m(120d)] ─► Var > 1e-6    │
│  Axis 1 (Page): [P0..P7 distinct physical channels]   ─► Δ_ablate > ε  │
│  Axis 2 (Bin) : [501 bins + 0.1p IntervalTree]        ─► K_ast == K_sp │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

For any module declaring specification rank $K_{\text{spec}}$ and named axes $(A_1, \dots, A_{K_{\text{spec}}})$, runtime and AST rank fidelity require ALL three conditions simultaneously:
$$K_{\text{ast}}(\text{Module}) = K_{\text{spec}} \;\land\; \forall d \in \{1, \dots, K_{\text{spec}}\}:\; \Big(\text{Var}_d(\mathcal{T}) > \epsilon \;\land\; \left\|\Phi(\mathcal{T}) - \Phi(\mathcal{T}|_{\text{zero}(d)})\right\|_2 > \epsilon\Big)$$
with variance/ablation floor $\epsilon = 10^{-6}$. Additionally, across multi-resolution scale axes $\mathcal{S}$ with $|\mathcal{S}| \ge 2$, lookback horizon $H(s)$ MUST stratify strictly monotonically rather than collapsing onto one flat cutoff $c_{\text{flat}}$:
$$H(S_{\text{macro}}) > H(S_{\text{meso}}) > H(S_{\text{micro}}), \qquad \neg\Big(\exists\, c_{\text{flat}}:\; \forall s \in \mathcal{S},\; H(s) = c_{\text{flat}}\Big)$$
Violations fail closed via `DEGENERATE_AXIS_VARIANCE` (`tensor.py:238-246`, `bmtca_matcher.py:356`, `bmtca_matcher.ts:371`) and trigger the `FAC-AX-03` archetype signature in `scripts/calibrate_bmtca.py:124-125` (`"Claims multi-axis stratified rank while flattening to 1D scalar or cloned uniform rows (Var <= 1e-6)"`).

| Runtime Layer | Verified `file:line` Anchor | Key Symbol & Hard Contract |
| :--- | :--- | :--- |
| Variance Gate (`fac-py`) | `fac-py/src/fac_core/tensor.py:217-247` | `assert_axis_variance(..., eps=1e-6)` rejects uniform cloned axes |
| Variance Gate (`fac-ts`) | `fac-ts/src/tensor.ts:144-169` | `assertAxisVariance(..., eps=1e-6)` (`DEGENERATE_AXIS_VARIANCE`) |
| BM-TCA Archetype (`FAC-AX-03`) | `scripts/calibrate_bmtca.py:120-128` | Archetype hard-veto `DEGENERATE_AXIS_VARIANCE` on rank-collapse vector |
| BM-TCA Matcher (`Py` / `TS`) | `fac-py/src/fac_core/bmtca_matcher.py:356`, `fac-ts/src/bmtca_matcher.ts:371` | Rejects zero-variance masked matcher inputs fail-closed |
| 4×6 Stratified Planes | `schemas/fac_wire.json:63-100` | Explicit 4-plane × 6-feature geometry (`code_ast`, `graph`, `proof`, `cot`) |

The four orthogonal planes enforced inside `FacPlaneTensor4x6.v1` (`schemas/fac_wire.json:70-79`) MUST remain structurally separate rather than flattened into a 1D vector:
1. `code_ast_geometry` (6 features): syntactic/AST rank, guards, and complexity signals.
2. `graphify_ripwire_topology` (6 features): structural caller/callee, cycle, and orphan topology.
3. `proof_test_integrity` (6 features): live invocation, mock depth, anti-lobotomy, and SHA parity signals.
4. `semantica_cot_psychology` (6 features): reasoning-trace and decision-contract alignment (independently maskable when `--transcript` is absent).

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Terminology-First Compression:** Under pressure to satisfy ambitious blueprints, autoregressive transformers faithfully copy impressive tensor names (`T_LTV_3D`, `T_WallReplay_3D`, `T_Context_5D`) into docstrings and types while quietly implementing a familiar 1D flat loop underneath — precisely how the `step56437` flat 16-dim relapse slipped past prose review (`[[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]]`).
2. **Toy-Fixture Blindness:** Small 10-row unit tests pass identically with `K_ast = 1` because collapsed dimensions only explode when multi-scale regimes conflict on real aged production data.
3. **Uniform Cutoff Inertia:** Hardcoding one `LOOKBACK_DAYS = 180` or `n - 90` constant across all timeframes is faster than writing scale-indexed queries, silently amputating macro structure and flattening `H(s)`.
4. **Shape-Only Validation Theater:** Checking `arr.shape == (4, 8, 501)` confirms allocation memory layout, NOT that axes carry distinct causal information.

## 4. Micro-Nuances & Edge Traps

1. **Metadata-Only Axes Are Still Cosplay:** Adding `axis="tf"` where every slice stores identical values (`[v, v, v, v]`) passes `ndim == 3` and `shape == (4, 8, 501)` checks, yet fails `Var(axis) > 1e-6` immediately. Both shape *and* per-axis ablation sensitivity are mandatory.
2. **Positive-Control Requirement for Ablation Probes:** Zeroing an axis on an all-zero fixture produces `Δ_ablate = 0.0` for *every* axis. Always pair ablation probes with a known-positive multi-scale fixture (`POSITIVE_CONTROL_ZERO` guard).
3. **Exact Precision vs. Quantized Bin Separation:** Keep exact native coordinates (e.g., `0.1`-pip AVL `IntervalTree` or exact AST line spans) separate from quantized projection grids (`501`-bin fields) so multi-axis projection never smears sub-unit precision.
4. **BM-TCA Flat-Vector Relapse Guard:** The live `272w` `BM-TCA` matcher explicitly operates on a **3D masked `[N, 4, 6]`** plane structure (`P=4` orthogonal planes × `D=6` features per plane) rather than concatenating into one flat 24-dim vector — preserving plane-level gating (`plane_gates` in `calibrate_bmtca.py:614`).
5. **Honest Scalar Naming Exemption:** Never inflate a simple utility into fake tensor language; a genuinely 1D CLI parser or checksum helper should be named a list or scalar cleanly — zero cosplay!
6. **K-Way Causal Ablation Bar (`>= 5.0p`):** In high-stakes physical solvers (like Plutus `Z -> A`), dropping any claimed primary evidence plane must trigger measurable degradation (`>= 5.0` pips or `> ε` L2 norm shift) rather than remaining inert.

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | Claimed Tensor Shape | Real Rank-Fidelity Proof | Classic Cosplay Failure |
| :--- | :--- | :--- | :--- |
| **FAC / BM-TCA (`272w`)** | `FacPlaneTensor4x6` (`[4, 6]` + `ValidMask`) | `plane_gates` + `Var > 1e-6` per axis + `K_ast == K_spec` | Flat 16-dim / 24-dim concatenation (`step56437`) |
| **Plutus LTV (`T_LTV_3D`)** | `[4_tf, 8_pages, 501_px]` | `1D=5y, 4H=2y, 1H=270d, 30m=120d`; 8 distinct pages | `n - 90` flat cap + single wick ratio |
| **Plutus Wall Replay** | `T_WallReplay_3D[4, 8, 60]` | Vectorized `[Z, N]` broadcast across `D/4H/1H/30M` | Nested Python loop dropping `1D` bars |
| **FAC / FASB Code Audit** | `T_audit[artifact, plane, feature]` | AST + Graphify + Proof + CoT distinct planes | 1D keyword grep labeled `"5D FCP Audit"` |
| **Vision Feature Pyramids (FPN)** | `[batch, scale, ch, H, W]` | Non-zero gradient & ablation delta across all levels | Pyramid frozen at single `1/16` stride map |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Any blueprint, PR, skill, or module claims multi-dimensional tensor modeling, multi-scale fusion, stratified lookback memory, or masked cross-attention.
- **DO NOT OVER-ENGINEER WHEN:** Implementing an explicitly 1D utility (scalar checksum, sorted list helper, CLI flag parser).
- **Mechanical Verification Gates:**
  - `assert_axis_variance(tensor, required_spread_axes=..., eps=1e-6)` in `fac-py` / `fac-ts` / `fac-effect` (must fail closed with `DEGENERATE_AXIS_VARIANCE` on any collapsed axis).
  - `cli/fac-ctl match <fixture.json>` (`calibrate_bmtca.py:120-128` surfaces archetype `FAC-AX-03` with `DEGENERATE_AXIS_VARIANCE` when claimed rank outstrips active runtime variance).
  - K-way ablation check on a verified positive control (`||Φ(T) - Φ(T|zero(d))||_2 > 1e-6` for every declared axis `d`).

## 7. Failure Counterexamples, Provenance & Graph Links

```python
# VIOLATION: Claims 5D tensor in docstring; collapses axes 1..4 to one uniform scalar
def compute_5d_tensor(items: list[dict[str, float]]):
    score = sum(x["w"] for x in items) / max(1, len(items))
    return [[[[score] * 4] * 3] * 2]  # K_spec=5, K_ast=1, Var(axes 1..4) == 0.0!

# CANONICAL: Verify non-zero variance AND non-zero ablation delta across every axis
for axis_name in ("tf", "page", "bin"):
    assert_axis_variance(tensor, required_spread_axes=[axis_name], eps=1e-6)
    delta = l2_norm(solve(tensor) - solve(ablate_axis(tensor, axis_name)))
    assert delta > 1e-6, f"AXIS_INERT_COSPLAY: ablating '{axis_name}' moved output by {delta}"
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-03-zero-tensor-cosplay-rank-fidelity.md` & `.json`, `scripts/calibrate_bmtca.py:120-128, 612-615`, `fac-py/src/fac_core/tensor.py:217-247`, `fac-ts/src/tensor.ts:144-169`.
- **Verified Graph Links:** [[fas-fnd-01-tensor-discovery-and-plutus-pause-lineage]], [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]], [[fas-fnd-08-anti-lobotomy-ast-and-inverse-za-physics]], [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-09-bilinear-masked-tensor-cross-attention-law]], [[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[src-fas-03-fractal-architecture-core-sdk]].
