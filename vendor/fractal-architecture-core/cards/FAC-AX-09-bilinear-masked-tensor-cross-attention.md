> **MPSE Metadata JSON:** `FAC-AX-09-bilinear-masked-tensor-cross-attention.json` · **ID:** `FAC-AX-09` · **Tier:** `W5` · **Guard:** `FAC_DATASET_SHA_MISMATCH`
> **FCP Axis:** Compact Active-Plane Bilinear Archetype Matching Over Frozen Basis · **CSA Ref:** `fac_core.bmtca_matcher | @fac/core:bmtca_matcher`
> **TL;DR:** Classify structural defects by projecting ValidMask-gated `[P=4, D=6]` feature tensors against the frozen `16x4x6` canonical archetype basis via a compact `272`-parameter active-plane bilinear cross-attention kernel (`W_Q[4,6,4]=96 + W_K[4,6,4]=96 + plane_gates[4,16]=64 + bias[16]=16 = 272`), sigmoid-normalized across active planes and pinned by dataset SHA-256.
> **Impulse Root Cured:** Training bloated raw-vocabulary token classifiers (>10M params) over prose logs, flat unmasked cross-attention over missing planes, or evaluating against unpinned archetype files.
> **Anchor:** `fac-ts/src/bmtca_matcher.ts:401-409; fac-py/src/fac_core/bmtca_matcher.py:376-379; dataset/fac_matcher_bmtca.json; scripts/calibrate_bmtca.py`
# FAC-AX-09 · Bilinear Masked Tensor Cross-Attention (`BM-TCA` · `272w`) (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (A Multi-Plane Caliper vs. a 10-Million-Parameter Word Blender)
Suppose you want to match a repository's measured structural telemetry across 4 orthogonal planes (`code_ast_geometry`, `graphify_ripwire_topology`, `proof_test_integrity`, `semantica_cot_psychology`, 6 features per plane) against 16 frozen architectural defect archetypes:
- **Raw-Prose Overfitting (`>10M` params):** Feeds English markdown reports into a giant text classifier. It memorizes phrasing quirks (*"verified 100%"* vs *"looks solid"*), blows past latency budgets, and collapses on unseen repositories.
- **Flat Unmasked Vector Matching:** Collapses all planes into one flat 16-dim vector without plane gating, so an absent optional plane (e.g., omitted Plane 3 `semantica_cot_psychology`) corrupts logits with synthetic zeros.
- **Compact Active-Plane `BM-TCA` (`272` inspectable float64 parameters):** Restricts computation strictly to `active_planes` where `ValidMask` has at least one `True` feature, projects each active plane's `D=6` features into rank `R=4` (`W_Q[4,6,4]`, `W_K[4,6,4]`), aggregates per-plane logits using sigmoid-normalized `plane_gates[4,16]` over only the active planes, adds `bias[16]`, and refuses to run if 1 byte of `fac_archetypes.json` drifts from its pinned SHA-256.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ RAW-PROSE CLASSIFIER (OVERFIT & UNGROUNDED)                            │
├────────────────────────────────────────────────────────────────────────┤
│  [Markdown Prose] ─► 10M NLP Embedder ─► Memorizes phrasing, not AST!  │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-09 ACTIVE-PLANE BM-TCA (272 PARAMS, P=4, D=6, R=4, A=16)        │
├────────────────────────────────────────────────────────────────────────┤
│  Active p ∈ A: [X_p ⊙ M_p] ─► q_p = (X_p ⊙ M_p) @ W_Q[p]  (96 total)  │
│  Frozen D_FAC[a,p]         ─► K[p,a] = D_FAC[a,p] @ W_K[p](96 total)  │
│  Per-plane logit: l[p,a] = (q_p · K[p,a]) / sqrt(4)                    │
│  g[p,a] = sigmoid(plane_gates[p,a]) (64 total), renorm over p ∈ A      │
│  S[a] = sigmoid(sum_{p ∈ A} (g[p,a] / sum_A g) * l[p,a] + bias[a])     │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Let observation tensor $\mathbf{X} \in \mathbb{R}^{P \times D}$ and binary mask $\mathbf{M} \in \{0, 1\}^{P \times D}$ with shipped dimensions $P=4$, $D=6$, $R=4$, $A=16$, frozen canonical basis $\mathbf{D}_{\text{FAC}} \in [0, 1]^{A \times P \times D}$, projection tensors $\mathbf{W}_Q, \mathbf{W}_K \in \mathbb{R}^{P \times D \times R}$, plane gate logits $\mathbf{G} \in \mathbb{R}^{P \times A}$, and bias $\mathbf{b} \in \mathbb{R}^{A}$.

The active plane set is $\mathcal{A} = \{p \in \{0,\dots,P-1\} : \exists d,\, M_{p,d} = 1\}$. If $\mathcal{A} = \emptyset$, the kernel MUST fail closed with `DEGENERATE_AXIS_VARIANCE`. Otherwise (`fac-ts/src/bmtca_matcher.ts:401-409`, `fac-py/src/fac_core/bmtca_matcher.py:376-379`):
$$\mathbf{q}_p = (\mathbf{X}_p \odot \mathbf{M}_p)\,\mathbf{W}_{Q,p} \in \mathbb{R}^{R}, \qquad \mathbf{K}_{p,a} = \mathbf{D}_{\text{FAC},a,p}\,\mathbf{W}_{K,p} \in \mathbb{R}^{R}, \qquad \ell_{p,a} = \frac{\mathbf{q}_p \cdot \mathbf{K}_{p,a}}{\sqrt{R}}$$
$$g_{p,a} = \sigma(G_{p,a}), \qquad \hat{g}_{p,a} = \frac{g_{p,a}}{\sum_{p' \in \mathcal{A}} g_{p',a}}, \qquad z_a = \sum_{p \in \mathcal{A}} \hat{g}_{p,a}\,\ell_{p,a} + b_a, \qquad P_a = \sigma(z_a)$$
subject to exact parameter-count, finite-weight, and cryptographic basis invariants:
$$|\theta| = 2 P D R + P A + A = 96 + 96 + 64 + 16 = 272 < 1{,}000, \qquad \text{Sha256}(\mathbf{D}_{\text{FAC}}) \equiv \text{W.dataset\_sha256}$$
Any hash mismatch or non-finite weight (`NaN`/`Infinity`) MUST fail closed with `FAC_DATASET_SHA_MISMATCH` or `FAC_WEIGHTS_CORRUPT`. Canonical calibration metrics recorded in `dataset/fac_matcher_bmtca.json` (`scripts/calibrate_bmtca.py`) achieve `pos_min_prob=0.980625`, `clean_max_prob=0.007705`, `separation=0.97292`, `false_blocks=0` across `58` training samples.

| Parameter Tensor | Shape | Count | Hard Safety Gate |
| :--- | :--- | :--- | :--- |
| $\mathbf{W}_Q$ | `4 x 6 x 4` | `96` | Finite `float64`; `ValidMask` applied to $\mathbf{X}_p$ first |
| $\mathbf{W}_K$ | `4 x 6 x 4` | `96` | Finite `float64`; projects frozen $\mathbf{D}_{\text{FAC}}$ |
| `plane_gates` ($\mathbf{G}$) | `4 x 16` | `64` | Sigmoid-renormalized over active planes $\mathcal{A}$ only |
| `bias` ($\mathbf{b}$) | `16` | `16` | Total `272`; `NaN`/`Inf` -> `FAC_WEIGHTS_CORRUPT` |
| $\mathbf{D}_{\text{FAC}}$ | `16 x 4 x 6` in `[0,1]` | Frozen | `dataset_sha256` mismatch -> `FAC_DATASET_SHA_MISMATCH` |

## 3. Why Base Weights Over-Parameterize or Skip Masking (`impulse_root`)
1. **Embedding-Everything Reflex:** Modern ML instincts reach for heavy neural embeddings even when the true structural state fits cleanly inside 4 orthogonal `6`-feature AST/graph/proof/cot planes.
2. **Unmasked Zero-Pollution:** Averaging over inactive planes or multiplying raw `X @ W_Q` without `ValidMask M` lets absent optional planes (e.g., omitted Plane 3 `semantica_cot_psychology`) dilute active-plane logits or inject nonzero bias shifts.
3. **Unpinned Dataset Drift:** Editing `dataset/fac_archetypes.json` without recalibrating via `scripts/calibrate_bmtca.py` and sealing `dataset/fac_matcher_bmtca.json` silently misaligns `W_K` and `D_FAC`.

## 4. Micro-Nuances & Edge Traps
1. **Verify `dataset_sha256` & `archetypes_file_sha256` BEFORE Projection:** Hash canonicalized `fac_archetypes.json` at load time; 1 mutated byte MUST abort with `FAC_DATASET_SHA_MISMATCH` before emitting any score.
2. **Exact `1/sqrt(4)` Scaling & Branch-Stable Sigmoid:** Both TS (`fac-ts/src/bmtca_matcher.ts`) and Python (`fac-py/src/fac_core/bmtca_matcher.py`) use `1 / sqrt(R)` and branch-stable sigmoid (`z >= 0 ? 1 / (1 + exp(-z)) : exp(z) / (1 + exp(z))`) to avoid overflow while maintaining `< 1e-12` parity.
3. **Dynamic Formula Enforcement:** Both runtimes recompute `2 * P * D * R + P * A + A` and fail closed with `FAC_WEIGHTS_CORRUPT` if `dims.total_params` or tensor shapes diverge.
4. **Empty `ValidMask` Fail-Closed:** If all 4 planes are masked `False`, `active_planes` is empty and the matcher MUST raise `DEGENERATE_AXIS_VARIANCE` rather than dividing by zero in `denom`.

## 5. Cross-Domain Structural Isomorphisms

| Domain | Masked Input ($\mathbf{X}_p \odot \mathbf{M}_p$) | Frozen Basis ($\mathbf{D}$) | Compact Cross-Attention Role |
| :--- | :--- | :--- | :--- |
| **FAC Codebase Audit** | 4x6 AST/graph/proof/cot telemetry | `D_FAC[16x4x6]` (`FAC-AX-*` archetypes) | Flags `FAC-AX-03/07` defects in `< 0.1 ms` |
| **FISB Cognitive Audit** | 4x6 transcript/claim/canon features | `D_FIC[16x4x6]` (`FIC-AX-*` archetypes) | Detects cognitive derailment vs `FIC` |
| **Plutus Hybrid E2 (2A+2B)** | Masked multi-TF market tensor planes | Canonical structural setup archetypes | Compact `272`-param structural resonance |
| **Radar Target ID (ATR)** | Masked RCS/Doppler/PRI feature planes | Frozen emitter signature library | Sub-millisecond low-SWaP classification |

## 6. Scope Boundary
- **MANDATORY WHEN:** Matching structured multi-plane telemetry against a bounded library of canonical archetypes under strict latency, inspectability, missing-plane resilience, and zero-overfit requirements.
- **DO NOT OVER-ENGINEER WHEN:** Evaluating exact deterministic rules (e.g., `KahnSort` cycle check or `AST` constant-return detection — compute exact boolean invariants directly).

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (Flat Unpinned Matcher) vs. Canonical Active-Plane Match:**

```python
# VIOLATION: Flat 16-dim unmasked dot product, ignores active_planes & dataset_sha256
def broken_match(X_raw, W_Q, W_K, D_FAC):
    return (X_raw @ W_Q) @ (D_FAC @ W_K).T / math.sqrt(8.0)  # No mask, no gate norm, no SHA pin!

# CANONICAL: Fail-closed SHA check + active-plane sigmoid-normalized cross-attention (272w)
# Mirrors fac-py/src/fac_core/bmtca_matcher.py:376-379 and fac-ts/src/bmtca_matcher.ts:401-409
active_planes = [p for p in range(P) if any(norm_m[p][d] for d in range(D))]
if not active_planes:
    raise FtaKernelError("DEGENERATE_AXIS_VARIANCE", "Empty ValidMask")
gates_active = [_sigmoid(plane_gates[p][a]) for p in active_planes]
denom = sum(gates_active)
agg = sum((gates_active[idx] / denom) * per_plane_logits[p][a] for idx, p in enumerate(active_planes)) + bias[a]
prob = _sigmoid(agg)
```

- **Exact Verification Gate:**
  `python3 scripts/calibrate_bmtca.py` regenerates the pinned `272w` basis/weights, `cli/fac-ctl parity --fixtures fixtures/golden_24.json` verifies TS/Effect/Python parity, mutating 1 byte of `dataset/fac_archetypes.json` MUST raise `FAC_DATASET_SHA_MISMATCH`, and setting any weight to `NaN` MUST raise `FAC_WEIGHTS_CORRUPT`.
- **Graph Links:** [[FAC-AX-01-stratified-tensor-and-validmask]], [[FAC-AX-03-zero-tensor-cosplay-rank-fidelity]], [[FAC-AX-08-cross-runtime-tri-parity-wire-law]].
- **Provenance:** `fac-ts/src/bmtca_matcher.ts:401-409`, `fac-py/src/fac_core/bmtca_matcher.py:376-379`, `dataset/fac_matcher_bmtca.json`, `scripts/calibrate_bmtca.py`.
