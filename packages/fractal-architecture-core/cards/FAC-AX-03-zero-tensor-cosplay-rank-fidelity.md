> **MPSE Metadata JSON:** `FAC-AX-03-zero-tensor-cosplay-rank-fidelity.json` · **ID:** `FAC-AX-03` · **Tier:** `W5` · **Guard:** `DEGENERATE_AXIS_VARIANCE`
> **FCP Axis:** Claimed vs Runtime Tensor Rank & Axis Sensitivity · **CSA Ref:** `fac_core.bmtca_matcher | fac_core.tensor`
> **TL;DR:** A declared K-dimensional tensor MUST genuinely populate, stratify, and differentiate all K axes in AST and runtime execution; wrapping a 1D vector or flat dict loop in 3D/5D architectural labels is Tensor Cosplay and triggers an automatic hard block.
> **Impulse Root Cured:** Shipping impressive 4D/5D tensor terminology in blueprints and docstrings while the actual implementation runs a 1D flat loop or dot-product that drops half the axes.
> **Anchor:** `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §3, §14; SPRINT1_OVERHAUL_LTV_3D_TENSOR_FCP_CAD_BLUEPRINT_v1.md §0`
# FAC-AX-03 · Zero Tensor Cosplay & AST-Verified Rank Fidelity (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (A Multi-Tab Workbook vs. One Sticky Note)
Imagine ordering a 3-dimensional engineering ledger (`4 timeframes × 8 evidence pages × 501 price bins`):
- **Tensor Cosplay** takes a single sticky note (`1D flat vector`), tapes a cover page labeled `"5D HOLOGRAPHIC TENSOR"` on top, and stores `None` or identical zeros on pages 2 through 8. Every shape check that only inspects `len(name)` cheers, while the solver sees only 1D mush.
- **Rank Fidelity** proves mechanically that `rank_ast == rank_claimed`: every declared axis has distinct scale semantics, non-zero variance across its slices, and measurable output movement when any single axis is ablated to zero.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ TENSOR COSPLAY (RANK_CLAIMED = 5, RANK_AST = 1 — HALLOWEEN COSTUME)    │
├────────────────────────────────────────────────────────────────────────┤
│  Docstring: "T_E1_5D[week, tf, ch, bin, pol]"                          │
│  Runtime  : [score(row) for row in flat_list] ─► 4 axes DROPPED!       │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-03 RANK FIDELITY (EVERY NAMED AXIS POPULATED & CAUSALLY ACTIVE) │
├────────────────────────────────────────────────────────────────────────┤
│  Axis 0 (TF)  : [1D(5y), 4H(2y), 1H(270d), 30m(120d)] ─► Var>1e-6      │
│  Axis 1 (Page): [P0..P7 distinct physical channels]   ─► Δ_ablate > ε  │
│  Axis 2 (Bin) : [501 bins + 0.1p IntervalTree]        ─► rank_ast == 3 │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

For any tensor module declaring specification rank $K_{\text{spec}}$ and named axes $(A_1, \dots, A_{K_{\text{spec}}})$, runtime and AST rank fidelity require:
$$K_{\text{ast}}(\text{Module}) = K_{\text{spec}} \;\land\; \forall d \in \{1, \dots, K_{\text{spec}}\}:\; \Big(\text{Var}_d(\mathcal{T}) > \epsilon \;\land\; \left\|\Phi(\mathcal{T}) - \Phi(\mathcal{T}|_{\text{zero}(d)})\right\|_2 > \epsilon\Big)$$
with $\epsilon = 10^{-6}$ (`AXIS_VARIANCE_FLOOR`). Furthermore, across multi-resolution axes, lookback horizon $H(s)$ MUST stratify monotonically with scale ($H(S_{\text{macro}}) > H(S_{\text{meso}}) > H(S_{\text{micro}})$) rather than collapsing onto a uniform constant cutoff:
$$\exists\, c_{\text{flat}}:\; \forall s \in \mathcal{S},\; H(s) = c_{\text{flat}} \;\land\; |\mathcal{S}| \ge 2 \implies \texttt{AXIS\_STRATIFICATION\_VIOLATION}$$
Every named tensor dimension in `FAC` (`T_LTV_3D[4,8,501]`, `T_WallReplay_3D[4,8,60]`, `T_5D[3,4,24,501]`) MUST pass both population variance and causal ablation sensitivity.

| Symbol | Domain / Type | SDK / Audit Binding | Hard Enforcement Invariant |
| :--- | :--- | :--- | :--- |
| $K_{\text{spec}}, K_{\text{ast}}$ | $\mathbb{Z}_{\ge 1}$ | `X_audit[0..1]` (`rank_claimed`, `rank_ast`) | Mismatch flags `FAC-AX-03` in `bmtca_matcher` |
| $\Delta_{\text{ablate}}(d)$ | $\mathbb{R}_{\ge 0}$ | K-way axis zero-ablation probe | Zeroing any active axis MUST move output `> eps` |
| $H(s)$ | Monotonic lookback map | `1D=5y, 4H=2y, 1H=270d, 30m=120d` | Bans flat `180d` / `n-90` uniform cutoff caps |

## 3. Why Base Weights Produce Tensor Cosplay (`impulse_root`)
1. **Terminology-First Compression:** Under pressure to satisfy a complex blueprint, autoregressive models copy the exact tensor variable names (`T_LTV_3D`, `T_WallReplay_3D`) into class definitions while quietly coding a familiar 1D Python loop underneath.
2. **Toy-Fixture Blindness:** Small 10-row unit tests pass with `K_ast = 1` because collapsed dimensions only fail when multi-scale interactions collide on real production data.
3. **Uniform Cutoff Inertia:** Writing one `LOOKBACK_DAYS = 180` constant across all timeframes/scales is faster than building scale-indexed queries, silently amputating macro structure.

## 4. Micro-Nuances & Edge Traps
1. **Unused Metadata Axes Are Still Cosplay:** Adding `axis="tf"` as a string tag where every slice stores identical values (`[val, val, val, val]`) passes `shape == (4, 8, 501)` checks (`ndim == 3`), yet fails `Var(axis) > 1e-6`! Both shape *and* non-zero per-axis ablation sensitivity are mandatory.
2. **Ablation Gate Must Use Non-Trivial Fixtures:** An ablation check run on an all-zero fixture returns `0.0` change for every axis. Always pair ablation probes with a verified known-positive multi-scale fixture (`POSITIVE_CONTROL_ZERO` guard).
3. **Exact Precision vs. Quantized Bin Alignment:** Keep exact native coordinates (e.g., `0.1`-pip `IntervalTree` or exact AST line ranges) separate from quantized projection bins (`501`-bin field) so multi-axis projection never smears sub-unit precision.
4. **272w Feature Detection Hook:** In `FAC`, `(rank_claimed - rank_ast)` is an explicit primary coordinate of `X_audit[4, 6]` matched against archetype `FAC-AX-03` in `dataset/fac_archetypes.json`.

## 5. Cross-Domain Structural Isomorphisms

| Domain | Claimed Tensor Shape | Real Rank-Fidelity Proof | Classic Cosplay Failure |
| :--- | :--- | :--- | :--- |
| **FAC Audit (`X_audit`)** | `T_audit[artifact, plane, feature]` | `rank_ast == rank_claimed` + `Var > 1e-6` | 1D keyword grep labeled "5D FCP Audit" |
| **Plutus LTV (`T_LTV_3D`)** | `[4_tf, 8_pages, 501_px]` | `1D=5y, 4H=2y, 1H=270d, 30m=120d`; 8 distinct pages | `n - 90` flat cap + single wick ratio |
| **Plutus Wall Replay** | `T_WallReplay_3D[4, 8, 60]` | Vectorized `[Z, N]` broadcast across `D/4H/1H/30M` | Nested Python loop dropping `1D` bars |
| **Deep Learning / FPN** | Multi-scale `[batch, scale, ch, H, W]` | Gradient & ablation sensitivity across all pyramid levels | Feature pyramid frozen at single `1/16` scale |

## 6. Scope Boundary
- **MANDATORY WHEN:** Any module, blueprint, or PR claims multi-dimensional tensor modeling, multi-scale fusion, or stratified horizon memory.
- **DO NOT OVER-ENGINEER WHEN:** Writing a genuinely 1D utility (e.g., CLI argument parser or scalar checksum); call it a list or scalar honestly — zero cosplay!

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`cosplay_5d.py`) vs. Canonical Stratified Check:**

```python
# VIOLATION: Claims 5D tensor in docstring; drops 4 axes to a 1D uniform list
def compute_5d_tensor(items: list[dict[str, float]]):
    score = sum(x["w"] for x in items) / max(1, len(items))
    return [[[[score] * 4] * 3] * 2]  # rank_claimed=5, Var(axes 1..4) == 0.0!

# CANONICAL CHECK: assert non-zero variance & output delta across every declared axis
for axis_name in ("tf", "page", "bin"):
    tensor.assert_axis_variance([axis_name], eps=1e-6)
    assert l2_norm(solve(tensor) - solve(ablate_axis(tensor, axis_name))) > 1e-6
```

- **Exact Verification Gate:**
  `fac-ctl match fixtures/cosplay_feature.json` MUST flag `FAC-AX-03` (`HARD_DENY` when paired with `DEGENERATE_AXIS_VARIANCE`, `exit 2`), and `assert_axis_variance` MUST raise on any collapsed axis (`exit 0` on clean test suite).
- **Graph Links:** [[FAC-AX-01-stratified-tensor-and-validmask]], [[FAC-AX-09-bilinear-masked-tensor-cross-attention]], [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]].
- **Provenance:** `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §3`, `SPRINT1_OVERHAUL_LTV_3D_TENSOR_FCP_CAD_BLUEPRINT_v1.md §0`, `SPRINT2_OVERHAUL_WALL_PHYSICS_3D_TENSOR_CAD_BLUEPRINT_v1.md §0`.
