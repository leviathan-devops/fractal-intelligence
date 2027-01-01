# FAS-FND-07 · Embedded AI, 4-Speed Brain & `272w` `BM-TCA` (`W5` · Weight `99`)

- **ID:** `FAS-FND-07`
- **Category:** `Foundation`
- **Weight Tier:** `W5`
- **TLDR:** Distills SWE Bible `§12` (`L4134-4543`) from 3 silicon primitives (`x·w`, `Wx`, masked softmax $e^{-\infty} = 0$) through all 6 Transformer families mapped onto the unified `FTA` 4-Speed Brain (`Speed 0` deterministic -> `Speed 1` `272`-param `BM-TCA` -> `Speed 2` `:8090` `gemini-decision-2` -> `Speed 3` `opencode acp` / Looped Transformers). Documents the exact `BM-TCA` implementation (`bmtca_matcher.ts:1-448`), Adam calibration (`58` samples, `sep=0.97292`, `false_blocks=0`), the honest no-holdout caveat in `calibrate_bmtca.py`, and the `320w -> 272w` v1 parameter evolution.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/fac-ts/src/bmtca_matcher.ts

## 1. The Raw Intuitive Mental Model (Why Vanilla Agents Fail Here)
Vanilla teams get trapped in a false binary: *"either dumb brittle `if/else` scripts, or call a 100B-parameter autoregressive chatbot for everything."* SWE Bible `§12` smashes that binary by reducing every neural network at silicon level to **three arithmetic ops** — dot product ($x \cdot w$), coordinate projection ($Wx$), and masked softmax ($e^{-\infty} = 0.0$) — and showing that an autoregressive LLM is only **one** of six ways to wire attention!

By matching each machine's physics to its job, the `FTA` stack locks all six Transformer families into a **4-Speed AI Brain**: deterministic compilers (`Speed 0`, `<0.05ms`) enforce unbreakable `-Infinity` walls; a `272`-float64 `BM-TCA` cross-attention kernel (`Speed 1`, `2,176 B` L1 cache, `<0.1ms` CPU) matches `4×6` structural planes against `16` frozen archetypes; `:8090` `gemini-decision-2` (`Speed 2`, `~250ms` single prefill pass, `262K` ctx, `1,000` Qs/call) judges batched semantic predicates; and frontier autoregressive / looped models (`Speed 3`, seconds) touch strictly the `~5%` boundary cells escalated via `ESCALATE_CELL`.

```text
  SPEED 3 · FRONTIER AUTOREGRESSIVE / LOOPED LLM (Arch 1 & 4: acp)
    Open synthesis, Stage-0 M_spec, Stage-2 shards, Layer-2B edge cases
    Cost: seconds (cloud/GPU) · Invoked on ~5% ambiguous cells only
                                    ▲
                                    │ ESCALATE_CELL (margin < delta_min)
  SPEED 2 · BATCHED PREFILL JUDGE (Arch 2 role: :8090 gemini-decision-2)
    Single prefill pass, 0 decode loop, 262K ctx, 1,000 batched Qs/call
    Cost: ~250 ms · Feeds structured semantic scores into Plane 3 (Sem)
                                    ▲
                                    │ Plane 3 scores + margin checks
  SPEED 1 · EMBEDDED NEURO-SYMBOLIC KERNEL (Arch 3+4+5+6, local CPU)
    • BM-TCA (272 float64 = 2,176 B L1 cache) on [N,P=4,D=6] + ValidMask
    • CauchyFactorGraph (3-hop refinement) · MinGRU/FSM O(1) stream state
    Cost: < 0.1 - 1.0 ms · 100% deterministic · 0 GPU required
                                    ▲
                                    │ Hard-clamped & SHA-256 verified by
  SPEED 0 · DETERMINISTIC COMPILER & -Infinity VETO SUBSTRATE (§6.1-6.6)
    Ripwire AST + Kahn DAG + O(log N) IntervalTree + e^-inf = 0.0 Matrix
    Cost: < 0.05 ms · 0% hallucination · mathematically unbypassable floor
```

## 2. Exact Mathematical & Mechanical Specification

### 2.1 Six Transformer Families → `FTA` Mapping (SWE Bible `§12.3`, `L4282-4464`)

| # | Architecture Family | Mask $M$ & Topology | Exact `FTA` Role |
| :--- | :--- | :--- | :--- |
| `1` | **Causal Decoder-Only** (Gemini/DeepSeek/GPT) | Lower-triangular (`-inf` future), serial decode | `Speed 3`: open synthesis, `M_spec`, `Layer 2B` |
| `2` | **Bidirectional Encoder** (BERT/DeBERTa) | Full `M=0`, single forward pass (`2–15ms`) | Whole-container evaluation; `:8090` role (`~250ms`) |
| `3` | **Encoder-Decoder Cross-Attn** (Perceiver IO) | $Q_B$ queries fixed $(K_A, V_A)$, $O(N \cdot A)$ | **Direct parent of `BM-TCA` (`A=16` archetypes)** |
| `4` | **Diffusion / Looped TF** (GLM-5.4 Loop) | Full `M=0`, $K$ shared-weight canvas passes | Neural twin of clamped `CauchyFactorGraph` |
| `5` | **Linear Recurrence / SSM** (MinGRU/Mamba) | No $T \times T$ matrix; $O(1)$ running state $h_t$ | Streaming wear / telemetry (`EpochSeal`, `1 kHz`) |
| `6` | **Embedded Neuro-Symbolic Hybrid** | Stratified `ValidMask` + `-inf` veto cage | `Speed 1 + 0`: `BM-TCA` + `Cauchy` + `DecisionMatrix` |

*(Hardware honesty note from SWE Bible `L4348-4350`: live `:8090` `gemini-decision-2` runs a causal decoder backbone clipped to 1 forward prefill pass with 0 token decode loop, trading `10ms` -> `250ms` for zero-shot arbitrary JESL questions without retraining!)*

### 2.2 Exact `272`-Parameter `BM-TCA` Equation (`bmtca_matcher.ts:154-431`)
Dimensions: `P = 4` planes, `D = 6` features/plane, `R = 4` latent projection rank, `A = 16` canonical archetypes (`FAC-AX-01..12` + 4 composite anti-patterns). Parameter count formula enforced dynamically (`bmtca_matcher.ts:160`):

$$N_{\text{params}} = 2 P D R + P A + A = \underbrace{4\cdot 6\cdot 4}_{W_Q = 96} + \underbrace{4\cdot 6\cdot 4}_{W_K = 96} + \underbrace{4\cdot 16}_{\text{plane\_gates} = 64} + \underbrace{16}_{\text{bias} = 16} = \mathbf{272\text{ float64}} \;(\mathbf{2,176\text{ B}})$$

Precomputing key tensor $K_{p,a,r} = \sum_{d=0}^{D-1} D^{\text{FAC}}_{a,p,d} W_{K,p,d,r}$ at load time, inference over active planes $\mathcal{P}_{\text{act}} = \{p \mid \exists d:\, m_{p,d} = 1\}$ computes:

$$q_{p,r} = \sum_{d=0}^{D-1} (m_{p,d} x_{p,d}) W_{Q,p,d,r}, \qquad \ell_{p,a} = \frac{q_p \cdot K_{p,a}}{\sqrt{R}}, \qquad s_a = b_a + \frac{\sum_{p \in \mathcal{P}_{\text{act}}} \sigma(g_{p,a}) \, \ell_{p,a}}{\sum_{p \in \mathcal{P}_{\text{act}}} \sigma(g_{p,a})}, \qquad p_a = \sigma(s_a)$$

Notice three critical guards in `bmtca_matcher.ts`: (1) canonical JSON SHA-256 verification of BOTH `dataset_sha256` AND raw file bytes `archetypes_file_sha256` (`:129-145`); (2) empty `ValidMask` throws `DEGENERATE_AXIS_VARIANCE` (`:358-363`); (3) **no cross-plane zero dilution** because the gate denominator sums strictly over $\mathcal{P}_{\text{act}}$ (`:387-393`).

### 2.3 Empirical Calibration Stats & Honest Caveats (`fac_matcher_bmtca.json`)
Verified live directly from `dataset/fac_matcher_bmtca.json` (`schema: FacMatcherBmtca.v1`, `dataset_sha256: 2f1b99f9...960`, trained via deterministic Adam in `scripts/calibrate_bmtca.py:423`):
- `training_samples = 58` · `pos_min_prob = 0.980625` · `clean_max_prob = 0.007705` · **`separation = 0.97292`** · `false_blocks = 0`
- **Honest Holdout Caveat:** `scripts/calibrate_bmtca.py` fits and reports metrics over the `58` canonical training samples with **no separate chronological holdout split** — treat `sep = 0.97292` as in-sample separability proof, NOT out-of-distribution generalization until a commit-pinned holdout is added (`SWE Bible §12.6 #2`).
- **`320w -> 272w` Evolution Note:** Early v1 specs/drafts referenced `320` weights; the live verified artifact across TS/Effect/Python uses **`272` exact weights** (`2*4*6*4 + 4*16 + 16 = 272`), checked at load time (`FAC_WEIGHTS_CORRUPT` on mismatch).

### 2.4 Forward Embedded-AI Roadmap (`SWE Bible §12.6`, `L4506-4543` Surface Scope)
The Bible maps 7 next layers beyond the static forward pass (`v1.2.0` expansion pending):
1. **Loss & Gradient Descent** (Cross-Entropy / Margin Loss / L-BFGS / Adam)
2. **Chronological Holdout Splits & `L2` Regularization** (commit-SHA split — directly closes `calibrate_bmtca.py`'s current no-holdout gap!)
3. **Probability Calibration & Temperature Scaling** (`ECE`, Brier, ROC/PR for principled `ESCALATE_CELL` margins)
4. **Feature Normalization** (`Z-score`, `RMSNorm`, log-scaling so `LOC=10,000` never drowns `0..1` flags)
5. **Graph Neural Message Passing** (`GNN` ↔ `Factor Graph` attention over `Graphify`/`Ripwire` edges)
6. **Policy Gradients (`PPO` / `GRPO`)** (compact `<5M` `PufferTank Angels` inside `-Infinity` cages)
7. **Quantization & SIMD Packing** (`float64 -> int8` / `AVX-512` 64-byte L1 cache lines)

## 3. Why Base Weights Collapse Without This (`impulse_root`)
LLMs reflexively prescribe heavy neural models or raw prose prompts for classification tasks whose decision boundary is cleanly linearly separable in 4 dimensions once `AST`/`Graphify` extract structured planes (`AI-N2`, `L4462`). Burning `10s` and `100K` CoT tokens to guess whether `observed_rank < claimed_rank` wastes `1,000,000x` compute while introducing nondeterministic hallucination risk.

## 4. Micro-Nuances & Edge Traps That Bite Even Smart Engineers
1. **Per-Archetype Independent Sigmoid (Multi-Label!):** `BM-TCA` uses `sigmoid(agg)` per archetype (`bmtca_matcher.ts:395`) rather than cross-archetype softmax, so a compound bad module can fire `0.99` on *both* `FAC-AX-01` and `FAC-AX-03` simultaneously!
2. **Temperature & Confidence Calibration (`AI-N3`):** Uncalibrated dot products measure *geometric alignment*, never legal authority (`AI-N4`) — always pair `BM-TCA` output with hard `-Infinity` `DecisionMatrix` vetoes.
3. **Dataset Tamper Pinning:** Modifying even a single space/number in `fac_archetypes.json` fails both canonical `dataset_sha256` and raw `archetypes_file_sha256` with `FAC_DATASET_SHA_MISMATCH`.
4. **Re-Read Live `total_params` Formula:** Never hardcode `320` or stale param counts in docs or tests — `bmtca_matcher.ts:160` derives `2*P*D*R + P*A + A` dynamically.

## 5. Cross-Domain & Cross-System Structural Isomorphisms

| Scenario (`SWE Bible §12.5`) | 4 Isolated Planes | `Speed 1` Kernel | `Speed 0` Hard Veto | `Speed 2/3` Escalation |
| :--- | :--- | :--- | :--- | :--- |
| **`FASB` Codebase Policing** | `AST`, `Graph`, `Proof`, `Semantica` | `272w` `BM-TCA` (`<0.1ms`) | `kahn_cycles>0`, rank lie | `ESCALATE_CELL` -> `:8090`/ACP |
| **`FISB` Pre-Build Spec Audit** | Spec `rg`, CoT trace, AU axioms, Semantica | `272w` `BM-TCA` | 1D flattening in blueprint | Deep spec dispute adjudication |
| **Aerospace Flight Fault Isolation** | `IMU`, `Pitot`, `Surface`, `Strain` | Masked cross-attn (`<50µs`) | Actuator hard torque limits | Ground review of novel faults |
| **Autonomous Robotics SLAM** | `LiDAR`, `Torque`, `FootPlate`, `OptFlow` | `MinGRU` + `BM-TCA` slip | `-Infinity` joint-snap cap | Mission-level planner |

## 6. When To Apply, Mechanical Gates & Verification Surface
- **Mandatory Whenever:** Designing multi-speed AI routing, calibrating embedded pattern matchers, or choosing between deterministic math, `BM-TCA`, `:8090`, and full frontier ACP agents.
- **Verification Surface:** `fac-ts/src/bmtca_matcher.ts:1-448`, `fac-py/src/fac_core/bmtca_matcher.py`, `dataset/fac_matcher_bmtca.json`, `scripts/calibrate_bmtca.py:423,598`, and SWE Bible `§12` (`L4134-4543`).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Live 1D Relapse Cure:** `[[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]]` (catching unmasked 1D flattening and restoring `[N,4,6]` `272w` `BM-TCA`).
- **Stale `320w` Drift Record:** Tracked in `[[fas-ax-09-bilinear-masked-tensor-cross-attention-law]]` and `[[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]`.
- **Graph Links:** [[fas-fnd-02-advanced-swe-fundamentals-bible-primitives]] · [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]] · [[fas-ax-09-bilinear-masked-tensor-cross-attention-law]] · [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]] · [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]] · [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]] · [[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]] · [[src-fas-01-advanced-swe-fundamentals-bible]]
