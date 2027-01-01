# FAS-AX-09 · Bilinear Masked Tensor Cross-Attention Law (`W5` · Weight `99`)

- **ID:** `FAS-AX-09`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Classify structural codebase and cognitive defects by projecting a `ValidMask`-gated 4-plane tensor `[P=4, D=6]` against the frozen canonical 16-archetype basis via a live `272`-parameter bilinear cross-attention kernel (`W_Q=96 + W_K=96 + plane_gates=64 + bias=16 = 272`, `2,176 B`, `pos_min=0.980625`, `clean_max=0.007705`, `sep=0.97292`). Pin both the canonical JSON digest and raw file bytes via dual SHA-256 verification (`FAC_DATASET_SHA_MISMATCH`), and explicitly document the historical `320w` flat `16×8` drift left behind in Blueprint v1 and `FAC-AX-09.md`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-09-bilinear-masked-tensor-cross-attention.md

## 1. Raw Intuitive Mental Model (A 2.1 KB Precision Caliper vs. a 10M-Param Word Blender)
Imagine diagnosing structural fatigue inside a multi-spar wing. You measure four distinct physical planes — geometry, metallurgy, load history, and weld continuity — with six calibrated strain gauges per plane.
- **Over-Parameterized Prose Classifier (`>10M` params):** Feeds free-form inspection essays into a giant language embedder. It memorizes whether an inspector wrote *"verified solid"* instead of *"looks clean,"* burns hundreds of milliseconds per check, and collapses when a single plane's sensors are unplugged.
- **Live `272`-Parameter `BM-TCA` (`2,176 B` L1-Resident Kernel):** Multiplies each plane's `6`-dim vector strictly by its binary `ValidMask`, projects both observations and the frozen 16-archetype basis into a `R=4` shared latent subspace (`W_Q=96`, `W_K=96`), weights plane contribution per archetype with `plane_gates=64`, adds calibrated archetype bias `bias=16`, and scores all 16 archetypes in `< 0.1 ms` on CPU — aborting before a single multiply if even 1 byte of the basis drifts!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ RAW-PROSE EMBEDDER (>10M PARAMS — PHRASING DRIFT & UNMASKED ZEROES)     │
├─────────────────────────────────────────────────────────────────────────┤
│  [Markdown Prose] ──► 10M Embedder ──► Memorizes tone, blind to AST!    │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-09 LIVE 272w BM-TCA (P=4, D=6, R=4, A=16 · 2,176 B L1 CACHE)     │
├─────────────────────────────────────────────────────────────────────────┤
│  [X[4,6] ⊙ M[4,6]] ──► Q = einsum(W_Q[4,6,4])  (96 params)  ──┐         │
│                                                                ├─► S    │
│  [D_FAC (2× SHA)]  ──► K = einsum(W_K[4,6,4])  (96 params)  ──┘   │     │
│     plane_gates[4,16] (64) + bias[16] (16) ──► sigmoid(agg) ──────┘     │
│  Result: pos_min=0.980625 | clean_max=0.007705 | sep=0.97292 (0 FP)     │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
Let observation tensor $\mathbf{X} \in \mathbb{R}^{P \times D}$ carry binary validity mask $\mathbf{M} \in \{0,1\}^{P \times D}$ with frozen live dimensions $(P, D, R, A) = (4, 6, 4, 16)$ (`dataset/fac_matcher_bmtca.json:2-9`), and let frozen archetype tensor $\mathbf{D}_{\text{FAC}} \in [0,1]^{A \times P \times D}$ represent the 16 canonical `FAC-AX-*` signatures. Each masked plane $p \in \{0,1,2,3\}$ computes queries, keys, plane-gated bilinear logits, and calibrated probabilities:
$$\mathbf{Q}_p = (\mathbf{X}_p \odot \mathbf{M}_p)\,\mathbf{W}_Q^{(p)} \in \mathbb{R}^{R}, \qquad \mathbf{K}_{a,p} = \mathbf{D}_{a,p}\,\mathbf{W}_K^{(p)} \in \mathbb{R}^{R}$$
$$\text{agg}(a) = \frac{\sum_{p \in \mathcal{P}_{\text{active}}} \sigma(g_{p,a})\,\ell_{p,a}}{\sum_{p \in \mathcal{P}_{\text{active}}} \sigma(g_{p,a})} + b_a, \qquad \ell_{p,a} = \frac{\langle \mathbf{Q}_p,\, \mathbf{K}_{a,p} \rangle}{\sqrt{R}}, \qquad S(a) = \sigma\!\big(\text{agg}(a)\big)$$
where $\mathcal{P}_{\text{active}} = \{p : \sum_d M_{p,d} > 0\}$, `plane_gates` $g_{p,a} \in \mathbb{R}^{4 \times 16}$ (indexed `plane_gates[p][a]`, matching `dataset/fac_matcher_bmtca.json`, `fac-ts/src/bmtca_matcher.ts:401-409`, and `fac-py/src/fac_core/bmtca_matcher.py:376-379`), and sigmoid evaluation uses branch-stable clamping across Python (`fac-py/src/fac_core/bmtca_matcher.py:61-66`) and TypeScript (`fac-ts/src/bmtca_matcher.ts`). Exact live parameter budget in IEEE-754 `float64`:
$$|\theta_{\text{live}}| = \underbrace{P \cdot D \cdot R}_{\mathbf{W}_Q = 96} + \underbrace{P \cdot D \cdot R}_{\mathbf{W}_K = 96} + \underbrace{P \cdot A}_{\text{plane\_gates} = 64} + \underbrace{A}_{\text{bias} = 16} = 272 \text{ params} = 2{,}176\text{ B}$$

| Tensor / Field | Live Shape | Count | Live Disk Verification (`fac_matcher_bmtca.json`) |
| :--- | :--- | :--- | :--- |
| `W_Q` / `W_K` | `[4, 6, 4]` each | `96 + 96` | Finite `float64`; `NaN`/`Inf` -> `FAC_WEIGHTS_CORRUPT` |
| `plane_gates` | `[4, 16]` | `64` | Indexed `plane_gates[p][a]`; sigmoid-normalized over active planes |
| `bias` | `[16]` | `16` | Lines `395-411` (`-4.858` .. `-7.654` calibrated) |
| `calibration_metrics` | scalar dict | `58` samples | `pos_min=0.980625`, `clean_max=0.007705`, `sep=0.97292`, `0` FP |
| `dataset_sha256` | hex64 | canonical | `2f1b99f92ba2acdba4db2dda74f53fc65d62d22cc1b254147dac4e531cbcc960` |
| `archetypes_file_sha256` | hex64 | raw bytes | `61d5a503a56870655b2b737d665b0fe07950523d26a53087a5d22ec32f2aba9a` |

**Dual SHA-256 Pinning (`FAC_DATASET_SHA_MISMATCH`):** Both `fac-py/src/fac_core/bmtca_matcher.py:149-223` and `fac-ts/src/bmtca_matcher.ts:136-174,295-305` enforce two independent digests before ANY dot product runs: (1) `compute_dataset_sha256()` over deterministic sorted canonical JSON (with `round(x, 12)` float normalization, lines `32-58`), and (2) raw byte SHA-256 over `dataset/fac_archetypes.json`. Mutating a single whitespace byte or archetype coordinate aborts with `FAC_DATASET_SHA_MISMATCH` (`exit 2`).

**Honest Drift Record (`272w` Live vs. `320w` Flat `16×8` Doc Drift):** Blueprint v1 and the prose body of `cards/FAC-AX-09-bilinear-masked-tensor-cross-attention.md` describe a legacy *flat* `320`-parameter design (`W_Q, W_K ∈ R^{16×8}`, `b ∈ R^{64}`, citing `train_320w.py`). The **live shipped engine** across `dataset/fac_matcher_bmtca.json`, `fac-py`, and `fac-ts` is strictly the superior **4-plane stratified `272`-parameter** tensor kernel (`[4,6,4]` + `[4,16]` + `[16]`). Docs referencing `320w` represent stale v1 prose drift — never revert live `272w` code back to flat `16×8`!

## 3. Why Base Weights Collapse (`impulse_root`)
1. **Heavy-Model Reflex:** Vanilla ML completions reflexively reach for transformers or dense embeddings even when the true structural manifold is a compact 24-dim (`4×6`) AST/graph telemetry tensor where 272 inspectable weights achieve `0.97292` margin separation.
2. **Flat-Vector Relapse:** Flattening `4×6` into a 16-dim or 24-dim 1D vector destroys plane semantics so missing plane 3 silently shifts plane 0's logits (exactly the drift documented between v1 `320w` prose and live `272w` code).
3. **Unpinned Dataset Mutation:** Editing an archetype JSON file without re-sealing weights creates silent coordinate misalignment — scores stay syntactically finite floats while pointing at the wrong defects.
4. **Canonical-Only Blind Spot:** Checking only canonical JSON hashes misses tampering of comments/metadata/ordering inside raw files, while checking only raw bytes breaks harmless cross-OS formatting unless both checks are explicitly defined and verified.

## 4. Micro-Nuances & Edge Traps
1. **Dual Hash MUST Fire Before Multiply:** `fac-ts/src/bmtca_matcher.ts:136-146` and `fac-py/src/fac_core/bmtca_matcher.py:183-195` validate both hashes during loader initialization so corrupted weights never emit even a single partial logit.
2. **Plane-Skip Normalization Over $\mathcal{P}_{\text{active}}$:** When an optional plane (e.g., runtime transcript) has `ValidMask == 0` across all 6 coordinates, exclude it from the sum instead of substituting mean values — preventing synthetic hallucination while keeping remaining active planes sharp.
3. **Branch-Stable Sigmoid Parity:** In `bmtca_matcher.py:61-66`, evaluate `1/(1+exp(-z))` for `z >= 0` and `exp(z)/(1+exp(z))` for `z < 0` so negative logits like `-7.65` or `-80.0` never overflow `exp(-z)` to `Infinity` and stay within `<= 1e-12` across Python and TypeScript.
4. **Never Confuse Prose Spec With Live Artifact:** Always inspect `dataset/fac_matcher_bmtca.json` (`dims.total_params == 272`) rather than trusting a card title claiming `320w`. Record honest drift explicitly whenever documentation lags live code.
5. **Cross-Runtime Float Canonicalization:** `_normalize_for_canonical` normalizes `-0.0 -> 0`, integer-valued floats `1.0 -> 1`, and rounds non-integer floats to 12 decimals so JS `JSON.stringify` and Python `json.dumps` hash identically.
6. **Zero Non-Finite Leakage:** Every single element of `W_Q`, `W_K`, `plane_gates`, and `bias` passes `_require_finite()` (`FAC_WEIGHTS_CORRUPT`), rejecting booleans, strings, `NaN`, and `Infinity`.

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Stratified Input (`X ⊙ M`) | Frozen Basis / Library | Compact Bilinear Kernel Role | Failure Mode Prevented |
| :--- | :--- | :--- | :--- | :--- |
| **FAC Codebase Audit (`272w`)** | `FacPlaneTensor4x6` (4 AST/proof planes) | `fac_archetypes.json` (`16` axioms) | Sub-`0.1 ms` `FAC-AX-*` scoring (`sep=0.9729`) | Prose-tone overfitting & unmasked zeroes |
| **FASB Stage-3 Pass-2** | Per-bug structural feature planes | Dual-SHA-pinned FAC basis | Injects `fac_272w` + `risk_prob` in place | Unscored raw bug lists missing macro risk |
| **FISB Cognitive Audit** | 4-plane claim/CoT/canon/proof tensor | `FIC` archetype basis | Detects derailment vs canonical axioms | Verbose CoT hiding structural failure |
| **Plutus Hybrid E2 (2A+2B)** | Masked multi-TF market feature planes | Canonical structural setup library | Low-param resonance without curve-fit | Over-parameterized tick memorization |
| **Radar Low-SWaP ATR** | Masked RCS/Doppler/kinematic planes | Frozen emitter signature matrix | L1-cache-resident `<1 ms` classification | Unplugged-sensor bias poisoning target ID |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Matching structured multi-plane telemetry against a bounded library of canonical archetypes under sub-millisecond latency, full inspectability, and zero-overfit requirements.
- **DO NOT OVER-ENGINEER WHEN:** Evaluating exact boolean graph or syntax invariants (use deterministic `KahnSort`, AST checks, or SHA equality directly rather than learned weights).
- **Mechanical Gates:**
  1. `dims.total_params == 272` (`W_Q=96, W_K=96, plane_gates=64 [4,16], bias=16`, `2,176 B`) with all weights finite (`FAC_WEIGHTS_CORRUPT`).
  2. Dual SHA-256 check (`dataset_sha256` + `archetypes_file_sha256`): 1 mutated byte MUST abort with `FAC_DATASET_SHA_MISMATCH` (`exit 2`).
  3. Calibration margin check: `pos_min_prob >= 0.95`, `clean_max_prob <= 0.05`, `false_blocks == 0` (live: `0.980625 / 0.007705 / 0`).
  4. Tri-parity wire check: TS, Effect-TS, and Python agree within float epsilon on identical fixtures.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`flat_unpinned_v1.py`) vs. Canonical Live `272w` Kernel:**

```python
# VIOLATION: Flat 1D projection, unmasked absent planes, no raw-file SHA pin
def broken_flat_bmtca(x_flat_16, W_Q_16x8, W_K_16x8, D_FAC_16x16):
    # Drops plane boundaries + ValidMask + archetypes_file_sha256 check!
    return (x_flat_16 @ W_Q_16x8) @ (D_FAC_16x16 @ W_K_16x8).T / (8.0 ** 0.5)

# CANONICAL: 4-plane stratified 272w kernel + dual SHA-256 pre-multiply gate
assert compute_dataset_sha256(archetypes) == weights["dataset_sha256"]
assert raw_sha256(archetypes_path) == weights["archetypes_file_sha256"]
# Else raise FacDatasetShaMismatchError("FAC_DATASET_SHA_MISMATCH") before dot!
# Active planes only: W_Q[4,6,4]=96 + W_K[4,6,4]=96 + plane_gates[4,16]=64 + bias[16]=16
# Exact match to fac-ts/src/bmtca_matcher.ts:401-409 & fac-py/.../bmtca_matcher.py:376-379
probs = []
for a in range(16):
    gates_active = [sigmoid(plane_gates[p][a]) for p in active_planes]
    denom = sum(gates_active)
    agg = sum((gates_active[idx] / denom) * per_plane_logits[p][a] for idx, p in enumerate(active_planes)) + bias[a]
    prob = sigmoid(agg)
    probs.append(prob)
```

- **Honest Spec-vs-Code Audit Note:** Both `dataset/fac_matcher_bmtca.json` (`total_params: 272`) and `fac-py` / `fac-ts` run the 4-plane `272w` kernel (`pos_min=0.980625`, `clean_max=0.007705`, `sep=0.97292`, `0` FP, `58` training samples). Legacy `320w` prose in Blueprint v1 and `FAC-AX-09.md` is stale documentation drift — track closure in `[[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]`.
- **Exact Verification Command:** `cli/fac-ctl match fixtures/quarantine_features.json` flags `FAC-AX-03/07` (`exit 2`); mutating 1 byte of `dataset/fac_archetypes.json` exits `2` with `FAC_DATASET_SHA_MISMATCH`.
- **Live Verification Anchor:** `fractal-architecture-core/dataset/fac_matcher_bmtca.json:1-419`, `fac-py/src/fac_core/bmtca_matcher.py:1-225`, `fac-ts/src/bmtca_matcher.ts:136-305`, `cards/FAC-AX-09-bilinear-masked-tensor-cross-attention.md`.
- **Provenance:** [[src-fas-03-fractal-architecture-core-sdk]], [[fas-fnd-07-embedded-ai-four-speed-brain-and-bmtca-272w]], [[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]].
- **Graph Links:** [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-03-zero-tensor-cosplay-rank-fidelity-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-ax-12-two-pass-five-artifact-conservation-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]].
