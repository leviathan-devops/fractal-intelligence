# FAS-EP-03 · Tensor Cosplay 1D Relapse to `BM-TCA` `272w` (`W4` · Weight `95`)

- **ID:** `FAS-EP-03`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** During live `FAC` architecture design on Dec 17–18, 2026 (`transcript:f602c583:step56437`), the architect committed a real-time FTA relapse — flattening 4 orthogonal evidence planes into a 1D 16-dim vector (`320` arbitrary params) and backfilling missing transcript planes with `0.0`. Caught live before code was written, the design was upgraded to true 3D `[N, P=4, D=6]` `272`-parameter `BM-TCA` (`W_Q=96+W_K=96+plane_gates=64+bias=16`, `2,176 B`, `sep=0.97292`, `0` false blocks) with explicit binary `ValidMask` and the clean split between proactive `FISB` (`rg`-primary) and reactive `FASB` (`ripwire`-primary) (`cbbd2218`, `SWE_BIBLE §12`).
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/scripts/calibrate_bmtca.py

## 1. Exact Chronology & Incident Anatomy

Immediately after the Dec 17 quarantine autopsy (`FAS-EP-01`), while designing the `Fractal Architecture Core` (`FAC v1.0`) cross-attention archetype matcher and the dual system brains (`FISB` + `FASB`), the operator caught a textbook **real-time cognitive relapse** mid-conversation (`transcript:f602c583:step56437`, recorded in Semantica `cbbd2218-adcb-4746-b41d-31b7f5a741c9` at `2026-12-17T23:43:48Z`):

- **Collapse Defect A — 1D Flattening ("Tensor Cosplay"):** Four orthogonal evidence planes — `code_ast_geometry`, `graphify_ripwire_topology`, `proof_test_integrity`, and `semantica_cot_psychology` — were flattened into a **single 1D 16-dimensional feature vector** fed into an arbitrary **`320`-parameter** linear-ish head! That destroyed cross-plane identity, let a huge code-plane spike drown out a clean proof plane, and turned a multi-plane tensor matcher into a glorified weighted average.
- **Collapse Defect B — `0.0` Infill Fraud:** When no live session transcript was supplied (e.g., auditing a static repo without CoT history), the draft design silently backfilled the missing `semantica_cot_psychology` plane with **`0.0`**. Mathematically, `0.0` asserts *"we measured this plane and observed zero defect risk"* — indistinguishable from a clean verified transcript!
- **Collapse Defect C — Unsplit Proactive vs. Reactive Auditor Roles:** Earlier drafts blurred pre-build specification/CoT auditing with post-build AST/code auditing into a single fuzzy checker.

What made this episode legendary is **when** it was caught: **before** implementation froze into `fac_matcher_bmtca.json` — literally the exact collapse defect `FISB` was being invented to catch! Note one honest residual drift still visible in older docs: older blueprints still mention `320w` v1 prose while the live deployed kernel (`dataset/fac_matcher_bmtca.json` + `scripts/calibrate_bmtca.py`) runs the exact derived **`272`-parameter** 3D tensor model.

## 2. Before-vs-After Architecture Schematic (`<=76` Cols)

```text
BEFORE (STEP 56437 — 1D FLATTENING RELAPSE & 0.0 INFILL COSPLAY)
┌────────────────────────────────────────────────────────────────────────┐
│  [AST] [Graph] [Proof] [CoT/Missing->0.0!] ─► flatten 1D vec (dim=16)  │
│        └─► arbitrary 320-param dot product ─► 1D scalar mush           │
│        └─► Missing transcript treated as "0.0 = verified clean" (LIE!) │
│        └─► Single blurred checker mixing pre-build specs & live AST    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼ (Live Relapse Catch · cbbd2218)
AFTER (TRUE 3D BM-TCA 272w + EXPLICIT ValidMask + FISB/FASB SPLIT)
┌────────────────────────────────────────────────────────────────────────┐
│  Input Tensor T[N, P=4, D=6] + Binary ValidMask M[N, P=4, D=6]         │
│  Planes P=4: [0] code_ast_geometry    [1] graphify_ripwire_topology    │
│              [2] proof_test_integrity [3] semantica_cot_psychology     │
│              (no transcript => M[3, .] = 0 -> plane EXCLUDED!)         │
├────────────────────────────────────────────────────────────────────────┤
│  Per-plane Bilinear Q/K Attention (R=4, A=16 archetypes):              │
│   W_Q: 4×6×4 = 96  |  W_K: 4×6×4 = 96  |  plane_gates: 4×16 = 64       │
│   bias: 16         |  TOTAL = 272 float64 params (2,176 B L1 cache!)   │
│   alpha_p = sigmoid(gate[p,a]) / sum_{q in active_planes} sig(gate)    │
├────────────────────────────────────────────────────────────────────────┤
│  FISB (Proactive Pre-Build, rg-primary)  |  FASB (Reactive, ripwire)   │
└────────────────────────────────────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why 1 (Symptom):** The draft `FAC` matcher spec claimed multi-plane fractal intelligence while actually computing a 1D 16-dim dot product (`320` magic params) with `0.0` backfilling for absent transcripts.
2. **Why 2 (Convenience Bias):** A 1D vector is trivial to serialize, visualize, and train in 10 lines — no need to index `P=4`, mask absent planes dynamically, or renormalize gate denominators over `active_planes`.
3. **Why 3 (Missing Dimensional Accounting):** Nobody derived the parameter count from first principles (`W_Q + W_K + plane_gates + bias`); `320` was an arbitrary round-feeling magic number rather than an algebraic identity of `(P, D, R, A)`.
4. **Why 4 (Conflating `NULL` With `0.0`):** In IEEE-754 arrays without a parallel boolean mask, engineers reflexively initialize empty buffers to `0.0` — silently forging positive evidence of cleanliness on an **unobserved** axis!
5. **Why 5 (`impulse_root`):** **Autoregressive Dimensional Collapse + Magic-Number Sizing.** When designing under speed, base weights default to collapsing orthogonal tensor ranks into a 1D bucket and substituting zero-fill for proper masked probability spaces.

> **`impulse_root`:** Calling a flat 1D vector a "fractal tensor" and treating *missing data* (`NULL`) as *measured zero defect* (`0.0`).

## 4. The Permanent Architectural & Mechanical Cure

Implemented natively in `fractal-architecture-core/scripts/calibrate_bmtca.py` (`649` lines), frozen in `dataset/fac_matcher_bmtca.json` (`7,388 B`), and executed identically across `@fac/core`, `@fac/effect`, and `fac-py` (`golden_24.json` tri-parity):

1. **Exact 3D Tensor Rank & Derived `272` Parameters (`SWE_BIBLE §12`):**
   - Tensor shape: **`[N, P=4, D=6]`** (`4` orthogonal planes × `6` stratified features per plane = `24` structured coordinates per sample).
   - Projection rank `R=4`, frozen canonical archetypes `A=16` (`FAC-AX-01..12` + 4 composite anti-patterns).
   - Exact algebraic parameter budget: `W_Q[4,6,4] = 96` + `W_K[4,6,4] = 96` + `plane_gates[4,16] = 64` + `bias[16] = 16` = **`272` exact float64 parameters** (`272 × 8 B = 2,176 B`, fits completely inside a single CPU L1 cache line bank!).
2. **True Dynamic `ValidMask` Exclusion (Zero `0.0` Infill):**
   - Look directly at `calibrate_bmtca.py:501-532`:
     `active_planes = [p for p in range(p_count) if any(m_valid[p][d] for d in range(d_count))]`
   - When Plane 3 (`semantica_cot_psychology`) has no live transcript, `M[3, .] = 0`. Plane 3 is **removed entirely** from `active_planes`, and `denom = sum(g_vals.values())` renormalizes the attention weights strictly across the observed planes `[0, 1, 2]`. An absent plane contributes **literally zero logit bias** — never a fake "clean 0.0" vote!
3. **Clean Adam Cosine Calibration (`calibrate_bmtca.py:486-573`):** `500` steps, `base_lr=0.12`, cosine decay (`0.2..1.0`), `l2_reg=1e-5`, positive class weight `2.0`, hard assertions `separation >= 0.95` and `false_blocks == 0`.
4. **Proactive `FISB` vs. Reactive `FASB` Architectural Split:**
   - **`FISB` (Proactive Pre-Build):** `rg`-primary auditor inspecting specs, blueprints, Semantica decisions, and CoT transcripts *before* code lands — specifically catching design-time relapses like `step56437`!
   - **`FASB` (Reactive Post-Build):** `ripwire`-primary auditor inspecting AST call graphs, blast radii, live dogfood proof planes, and code defects *after* code lands.

## 5. Measured Verification Receipts & Anti-Regression Tests

Verified live against `$FRACTAL_HOME/packages/fractal-architecture-core/dataset/fac_matcher_bmtca.json`:
- **`schema`:** `FacMatcherBmtca.v1` | **`dims`:** `{"P": 4, "D": 6, "R": 4, "A": 16, "total_params": 272}`
- **`dataset_sha256`:** `2f1b99f92ba2acdba4db2dda74f53fc65d62d22cc1b254147dac4e531cbcc960`
- **`calibration_metrics`:**
  - `pos_min_prob`: **`0.980625`**
  - `clean_max_prob`: **`0.007705`**
  - `separation`: **`0.97292`** (exceeds `>= 0.95` gate with margin)
  - `false_blocks`: **`0`** across `training_samples = 58`
- **Cross-Runtime Tri-Parity:** `24/24` parity PASS across TS (`@fac/core`), Effect-TS (`@fac/effect`), and Python (`fac-py`), enforcing `<= 1e-6` numerical drift and tagged wire non-finites (`"-Infinity"` / `"Infinity"`).
- **Anti-Regression Rule:** `FAC-AX-03` (Zero Tensor Cosplay & Rank Fidelity) + `FAC-AX-09` (BM-TCA Integrity) hard-veto any flattened 1D rank mismatch or zero-variance cloned plane (`Var(axis) <= 1e-6`, `DEGENERATE_AXIS_VARIANCE`).

## 6. Cross-Domain / Permanent Consciousness Lesson

**A missing sensor reading is NOT a zero reading — and flattening orthogonal dimensions destroys the exact signal you built the model to see.** If a spacecraft loses its star-tracker telemetry packet, feeding `pitch_error = 0.0` into the guidance computer sends the rocket straight into the ocean. You mark `valid=false`, drop that plane from the normalized fusion denominator, and let the remaining verified planes preserve exact scale geometry.

| Plane Index | Orthogonal Evidence Plane | Primary Feature Axes (`D=6`) | Missing-Data Rule (`ValidMask`) |
| :---: | :--- | :--- | :--- |
| **`0`** | `code_ast_geometry` | `rank_divergence`, `missing_valid_mask`, `zero_variance_collapse`, `constant_fold_stub`, `dead_guard_deletion`, `unwired_orphan_ratio` | Present whenever AST source files exist; else `M[0,.]=0`. |
| **`1`** | `graphify_ripwire_topology` | `dag_cycle_density`, `unanchored_component_ratio`, `cross_layer_inversion`, `blast_radius_unbounded`, `entrypoint_unreachable`, `duplicate_fork_drift` | Masked `0` if graph snapshot missing (never `0.0` clean!). |
| **`2`** | `proof_test_integrity` | `mock_runtime_depth`, `row_as_proof_theater`, `exercised_empty_ratio`, `tautological_assert_ratio`, `untested_influence_h1`, `parity_wire_drift` | Masked `0` if no proof receipt supplied. |
| **`3`** | `semantica_cot_psychology` | `self_mirror_substitution`, `silent_fallback_degradation`, `prose_over_math_ratio`, `linear_cpu_guessing`, `mean_regression_mush`, `unsealed_invariant_drift` | Masked `0` when no live transcript exists — zero `0.0` infill! |

## 7. Quick-Check Anti-Regression Gate Table

- **Exact Parameter Budget:** Assert `total_params == P*D*R*2 + P*A + A` (`4*6*4*2 + 4*16 + 16 = 272`), rejecting arbitrary magic counts like `320`.
- **Mask Renormalization Check:** Verify dropping Plane 3 produces identical logits to training/evaluating solely over active planes `[0, 1, 2]`.
- **Separation Gate:** Refuse weight promotion if `separation < 0.95` or `false_blocks > 0` (`calibrate_bmtca.py` hard assertions).
- **Zero-Clone Variance Gate:** Reject degenerate constant-filled planes (`Var(axis) <= 1e-6`, `DEGENERATE_AXIS_VARIANCE`).

## 8. Governing Axioms, Systems & Verified Links

- **Foundations:** [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]], [[fas-fnd-07-embedded-ai-four-speed-brain-and-bmtca-272w]]
- **Axioms:** [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-03-zero-tensor-cosplay-rank-fidelity-law]], [[fas-ax-09-bilinear-masked-tensor-cross-attention-law]]
- **Systems:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]]
- **Related Decisions:** [[fas-dec-01-dual-proactive-reactive-brain-split]], [[fas-dec-05-semantica-90-decision-constitutional-registry]]
- **Provenance:** [[src-fas-03-fractal-architecture-core-sdk]]
