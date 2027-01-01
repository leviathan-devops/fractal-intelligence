---
type: fic-episode
id: "FIC-EP-04"
name: "Episode 04: Exponential Age Decay Murdering Proven +120-Epoch Structural Transfers"
weight_tier: W4
importance_weight: "93"
relevance_score: "0.96"
memory_layer: subconscious_ssd
tldr: "How a naive recency multiplier exp(-Δep/60) inside an initial RSI design mathematically crushed 5 of 6 proven cross-epoch structural transfers (+105..+129 epochs) down to weight 0.13 — proving structural laws must be weighted strictly by Bayesian empirical precision (hits+1)/(hits+2*fp+2) with zero wall-clock or epoch rot."
normie_failure_mode: "Multiplying durable structural laws and learned RSI operators by an exponential epoch-age decay curve exp(-Δep/60) copied lazily from ephemeral news-feed or LRU cache ranking."
agi_architectural_cure: "Eliminate ALL time/epoch decay terms from durable W4/W5 structural laws; weight strictly by asymmetric Beta-Binomial Bayesian precision (hits+1)/(hits+2*fp+2) with automatic TOMBSTONED FSM transition on 2 confirmed false positives or formal OVERRIDES edge on substrate supersession."
impulse_root: "Conflating ephemeral working-memory TTL with the epistemic validity of permanent structural invariants."
jesl_guard: "FIC-V2-04"
anchor: "$FRACTAL_HOME/docs/EpochSeal_v72_v721_PLUTUS_Adversarial_Overhaul_v1.md"
---

# FIC-EP-04 · Exponential Age Decay Murdering Proven `+120`-Epoch Transfers (`W4` · Weight `93`)

## 1. The Triggering Real-World Failure
During the adversarial audit of a proposed cross-epoch RSI cognitive engine (`EpochSeal v7.2`), the initial scoring equation multiplied every learned structural operator by a recency decay factor:
$$\text{score}(o, \Delta\text{ep}) = \text{base\_score}(o) \cdot e^{-\Delta\text{ep} / 60}$$
Because the author had tested the formula only on synthetic `Δep = 1..5` turn fixtures (`e^{-3/60} = 0.95`), the decay term looked completely harmless!

Then we ran a **concrete numerical dry-run** (`claim-audit`) against **6 real, empirically verified cross-epoch structural breakthroughs** from a 154-compaction production session (`Δep` ranging from `+105` to `+129` epochs between when the law was first discovered and when it saved a critical architecture build later in the same session!):
- At `Δep = 105`: $e^{-105 / 60} = 0.174$ (82.6% weight destroyed!)
- At `Δep = 122`: $e^{-122 / 60} = 0.131$ (86.9% weight destroyed!)
- At `Δep = 129`: $e^{-129 / 60} = 0.116$ (88.4% weight destroyed!)

**5 out of 6 real, proven long-horizon transfers were silently suppressed below the firing threshold!** The very laws that made a 150-compaction agent exponentially wiser than a Turn-1 agent were being **mathematically euthanized by the continuity engine itself**!

```text
NUMERICAL DRY-RUN PROOF OF WHY exp(-Δep / 60) IS FATAL FOR DURABLE LAWS:
  Epoch Discovered  | Epoch Re-Applied | Δep  | exp(-Δep/60) | Verdict
  ------------------+------------------+------+--------------+------------------------
  Ep #24 (DAG Law)  | Ep #153 (v7.2)   | +129 |    0.116     | KILLED (< 0.50 thresh!)
  Ep #31 (FCP Law)  | Ep #153 (v7.2)   | +122 |    0.131     | KILLED (< 0.50 thresh!)
  Ep #48 (Audit)    | Ep #153 (v7.2)   | +105 |    0.174     | KILLED (< 0.50 thresh!)
  Bayesian (18h,0f) | ANY Δep = 1..999 | +999 |    0.950     | ALIVE & RAZOR SHARP!
```

## 2. The Exact Architectural Cure
1. **Hard Separation of Ephemeral vs. Durable Classes (`[[fic-ax-06-bayesian-structural-invariance]]`):**
   - Ephemeral scratchpads (`W2` active loops, `next_turn_radar.json` turn buffers) keep explicit strict TTL (`stale<=2t`, `30d` RAM GC).
   - Durable `W4/W5` operators and laws contain **ZERO time/epoch variables** in their scoring function (`grep 'exp(-' fie_tensor_5d.py == 0` enforced as a permanent unit test!).
2. **Asymmetric Bayesian Precision (`(verified_hits + 1) / (verified_hits + 2*false_positives + 2)`):**
   - A law discovered 150 epochs ago with `18` verified hits and `0` false positives scores `19/20 = 0.950` identically at `Δep = 1` AND `Δep = 500`.
   - A broken or obsolete law that fires falsely twice (`fp = 2`) immediately crashes in precision and transitions monotonically to `TOMBSTONED` — retiring bad laws **10x faster than age decay ever could**, based strictly on real empirical evidence!
3. **Always Run a Concrete Numerical Dry-Run at Real Long-Horizon Scale:** Any scoring formula MUST be numerically evaluated at `Δep = 1`, `Δep = 150`, and `Δep = 500` BEFORE writing code!

## 3. Permanent Lesson Encoded Into Consciousness
**Time does not falsify physics; only counter-evidence falsifies physics. Always dry-run every proposed mathematical formula at `100x` scale before coding.**

- **Governing Axioms:** [[fic-ax-06-bayesian-structural-invariance]], [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]], [[fic-ax-07-three-signal-anti-lobotomy-integrity]].
- **Provenance:** [[src-ag-setup-v72-codesign-audit]], [[src-plutus-154-epoch-trajectory]].
