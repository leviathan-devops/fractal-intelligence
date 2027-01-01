---
type: fic-episode
id: "FIC-EP-02"
name: "Episode 02: Uniform Lookback Horizon Amputation Blinded Multi-Scale Detection"
weight_tier: W4
importance_weight: "94"
relevance_score: "0.96"
memory_layer: subconscious_ssd
tldr: "How a flat uniform lookback dictionary (180 days on a higher resolution scale) silently amputated a massive untouched 9-month structural anchor that controlled an entire week's reversal — and how the exact same bug resurfaced in an unrelated continuity radar using a flat [6 turns] cutoff, proving scale-stratified horizon tensors are a universal cross-domain law."
normie_failure_mode: "Applying a single uniform temporal cutoff (LOOKBACK_DAYS=180 or context=last_6_turns) across fundamentally different resolution scales, plus hard-deleting structural entities on recency rather than FSM depletion."
agi_architectural_cure: "Replace flat lookback loops with a Scale-Stratified Horizon Tensor (each resolution scale receives its own proportional horizon: e.g. 5y / 2y / 12m / 6m / 8w OR L0 diff / L1 6-turn / L2 epoch ckpt / L3 cross-epoch W5) backed by an O(log N) Interval Tree where untouched walls remain immortal until FSM depletion."
impulse_root: "Optimizing implementation convenience via uniform array slice cutoffs that pass tiny synthetic unit fixtures while silently amputating long-range macro anchors in real production runs."
jesl_guard: "FIC-V2-02"
anchor: "$FRACTAL_HOME/docs/PLUTUS_VISION_EVOLVED_FCP_MASTER_CAD_BLUEPRINT_v2.md"
---

# FIC-EP-02 · Uniform Lookback Horizon Amputation Blinded Multi-Scale Detection (`W4` · Weight `94`)

## 1. The Triggering Real-World Failure (Two Completely Different Domains, ONE Identical Bug!)
### Instance A — Spatial/Temporal Signal Engine
An automated multi-timeframe zone detector passed 100% of its unit tests and looked crisp on visual inspection — YET completely missed TWO towering, visibly obvious macro fortress anchors that caused exact major reversals in live data!
- **Root Cause Found on Disk:** A single flat configuration dict capped the meso-scale lookback at `180` days (`6` months). One of the two decisive macro fortress anchors had formed **`9` months earlier** and remained completely untouched (`VIRGIN`!) the entire time.
- Because the flat loop sliced `bars[-180d:]`, the detector was **physically blind** to the exact wall sitting right in front of the live trajectory! Worse, a second flat filter (`wick_ratio > 0.42` cliff + `n - 90` cap + `BROKEN -> continue` deletion) threw away flipped polarity anchors and mid-range structural steps.

### Instance B — Agent Cognitive Continuity Radar (Same Bug, Different Nouns!)
Months later in a completely different domain (agent continuity hooks), a freshly designed Shadow-Buffer Radar wrote:
`context_pack = [last 6 turns] + [git diff]`!
- **Identical Structural Failure:** During turn 45 of a complex multi-wave build, a non-negotiable architectural pin set on turn 4 (or inherited across a session fork!) sat **41 turns behind the flat `[6 turns]` window** — making the radar blind to the exact parent-container boundary governing turn 45!

```text
THE EXACT SAME AMPUTATION BUG ACROSS TWO UNRELATED DOMAINS:

  Domain 1 (Multi-TF):  bars[-180d:] -> Amputates 9-mo 4H Fortress!
  Domain 2 (Cog Radar): turns[-6:]   -> Amputates 40-turn Parent Pin!

THE SINGLE UNIVERSAL CURE (SCALE-STRATIFIED HORIZON TENSOR + IMMORTAL O(log N) INDEX):
  Domain 1: 1D(5y) + 4H(2y) + 1H(12m) + 30m(6m) + 15m(8w) + O(log N) IntervalTree (0 age eviction!)
  Domain 2: L0(active diff) + L1(6 turns) + L2(epoch ckpt + ALL open P-pins) + L3(fork lineage + W5 FIC)
```

## 2. The Exact Architectural Cure
1. **Stratify Lookback Strictly by Scale (`[[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]]`):** Never share a single lookback window across macro and micro layers. Macro scales carry orders-of-magnitude longer memory horizons than micro scales.
2. **Evict by Lifecycle FSM, NEVER by Calendar Clock (`[[fic-ax-06-bayesian-structural-invariance]]`):** An untouched structural wall (or an unresolved operator `P-pin`) stays alive in an `O(log N)` spatial/key index until an actual physical transition (`DEPLETED`, `BROKEN`, `RESOLVED`, `OVERRIDDEN`) retires it — NEVER because `N` days or `N` turns ticked past!
3. **Preserve Polarity Flips Instead of Deleting (`BROKEN -> FLIPPED`):** When a major resistance/boundary breaks cleanly, it often flips polarity to act as support/constraint on the opposite side. Replacing `if broken: continue` with monotonic FSM transitions (`ACTIVE -> FLIPPED_BEAR / FLIPPED_BULL -> DEPLETED`) recovers critical second-order structure.
4. **Always Add an Aged-Scale Recall Test (`L4/L5`):** Never trust a tiny 20-bar / 5-turn fixture to validate horizon memory! Every multi-scale system MUST include an explicit long-horizon recall test proving an untouched anchor placed `>2x` past the old uniform cutoff is still recalled in `<2ms`.

## 3. Permanent Lesson Encoded Into Consciousness
**Whenever you see `items[-K:]` or `LOOKBACK = C` anywhere in a multi-scale system, stop immediately and ask: *"What untouched parent-scale anchor sits at `K + 1` that this flat slice just amputated?"***

- **Governing Axioms:** [[fic-ax-01-parent-container-gpu-inpainting]], [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]], [[fic-ax-06-bayesian-structural-invariance]], [[fic-ax-12-cross-domain-isomorphism-and-rsi-distillation]].
- **Provenance:** [[src-plutus-154-epoch-trajectory]], [[src-ag-setup-v72-codesign-audit]].
