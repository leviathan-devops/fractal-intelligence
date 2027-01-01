---
type: fic-axiom
id: "FIC-AX-06"
name: "Bayesian Structural Invariance — Laws Never Rot on a Wall Clock"
weight_tier: W5
importance_weight: "99"
relevance_score: "0.99"
memory_layer: subconscious_ssd
fcp_axis: "Long-Horizon Memory Weighting & Epistemic Permanence"
jesl_guard: "FIC-V2-04"
csa_ref: "csa:fic-fcp-pipeline"
tldr: "Strictly separate ephemeral working state (which SHOULD decay on TTL) from durable structural laws and invariants (which NEVER rot with wall-clock time or epoch count). Exponential age decay like exp(-Δep/60) mathematically murders proven long-horizon transfers; weight durable laws strictly by empirical Bayesian precision (hits+1)/(hits+2*fp+2) until formally superseded or tombstoned."
impulse_root_cured: "Mindlessly slapping exponential time/epoch decay curves onto durable architectural laws and memory items as a lazy substitute for real epistemic validation."
anchor: "$FRACTAL_HOME/docs/ADVANCED_SOFTWARE_ARCHITECTURE_FUNDAMENTALS_BIBLE.md"
---

# FIC-AX-06 · Bayesian Structural Invariance — Laws Never Rot on a Wall Clock (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (Does Newton's Second Law Expire After 60 Days?)
Ask yourself one devastatingly simple question:
**Did $F = ma$ become 87% less true because 122 days passed since you learned it?**
Of course not! Yet in software engineering, machine learning, and agent memory systems, normie designers slap `weight *= math.exp(-age / 60)` onto EVERYTHING — conflating **two completely different species of information**:
1. **Ephemeral Working State (`W1 / W2` — Scratchpads, Active Bugs, Temp Caches):** *"The dev server on port 3000 is currently crashed."* That fact genuinely DOES go stale in minutes or days. TTL eviction is 100% correct here.
2. **Structural Laws & Governing Invariants (`W4 / W5` — Physics, Architecture, `SEALED` Decisions, Proven Anti-Patterns):** *"Never mutate a running worker's earlier prompt prefix or you bust the KV cache."* *"Never put a redescending Cauchy loss on a temporal continuity bridge."* Those laws are **TIME-INVARIANT**! They remain 100% true at Epoch `#154`, Epoch `#500`, and Epoch `#5,000` until **empirical counter-evidence or a formal architectural supersession (`OVERRIDES`)** proves the underlying substrate changed!

Look at the brutal arithmetic we caught live in [[fic-ep-04-exponential-decay-murdering-long-horizon-laws]]:
- A designer wrote `recency_weight = exp(-Δep / 60)`.
- At `Δep = 122` epochs (a real proven transfer from Epoch `#31` firing cleanly at Epoch `#153`!), `exp(-122 / 60) = 0.131` — **mathematically killing 87% of the weight of a rock-solid permanent law**, dropping it below every firing threshold purely because the session lived a long, productive life!

```text
WALL-CLOCK / EPOCH EXPONENTIAL ROT (DESTROYS LONG-HORIZON INTELLIGENCE):
  Weight(Δep) = exp(-Δep / 60)
    Δep =   1 -> 0.98  (fires)
    Δep =  60 -> 0.37  (crippled!)
    Δep = 122 -> 0.13  (DEAD! 5 of 6 proven long-horizon laws murdered!)

BAYESIAN EMPIRICAL PRECISION (ZERO AGE ROT — EVIDENCE-DRIVEN ONLY):
  Precision(hits, fp) = (hits + 1) / (hits + 2 * fp + 2)
    • Cold-start FIC seed (hits=3, fp=0):   p = 4 / 5  = 0.80 at Δep=1 AND Δep=500!
    • Proven session law  (hits=18, fp=0):  p = 19/20  = 0.95 at Δep=1 AND Δep=500!
    • Noisy / drifted rule (hits=4, fp=2):  p = 5 / 10 = 0.50 -> TOMBSTONED (2*fp penalty!)
```

## 2. Exact Mathematical Formulation (Asymmetric Beta-Binomial Precision + Monotonic FSM)
For every durable operator, invariant, or reflex $o$ in state `ACTIVE_OPERATOR` or `GLOBAL_W5`:
$$P_{\text{Bayes}}(o) = \frac{\text{verified\_hits}(o) + \alpha}{\text{verified\_hits}(o) + \lambda_{\text{fp}} \cdot \text{false\_positives}(o) + \alpha + \beta}$$
with calibrated defaults $\alpha = 1.0$, $\beta = 1.0$, and asymmetric false-positive penalty $\lambda_{\text{fp}} = 2.0$:
- **Zero time variable ($t$ or $\Delta\text{ep}$) appears anywhere in the formula!** $\partial P_{\text{Bayes}} / \partial \Delta\text{ep} \equiv 0$.
- **Why $\lambda_{\text{fp}} = 2.0$ (Asymmetric Penalty):** In high-agency systems, one false-positive nag costs far more trust than one missed advisory. Double-weighting `false_positives` (plus hard `fp >= 2 -> TOMBSTONED` FSM transition) kills noisy rules rapidly based on **observed empirical failure**, never arbitrary calendar age!
- **Cold-Start Seeding (`Fractal_Intelligence_Core`):** Frozen global seed axioms enter a brand-new session with light empirical prior $(\text{prior\_hits} = 3, \text{prior\_fp} = 0) \implies P_0 = 4/5 = 0.80$: high enough to guide Turn 1 immediately, light enough that live session evidence refines or overrides it locally without mutating the immutable global seed!
- **Formal Supersession (`OVERRIDES` Edge):** When substrate physics genuinely change (e.g., `:8090` upgrades from `imajev-4b` `24K` to `gemini-decision-2` `262K`), the old law is **explicitly superseded** via `semantica_override_decision` (linking an immutable `OVERRIDES` causal edge + evidence receipt), NOT silently decayed to 0.13!

## 3. Why Base Weights Slap Exponential Decay Everywhere (`impulse_root`)
1. **"Information Retrieval" Habit:** In news feeds, chat logs, and cache eviction (LRU), recency IS strongly correlated with relevance. Base weights blindly copy-paste `exp(-Δt / τ)` from news-ranking into **engineering knowledge graphs and cognitive laws**, where recency has ZERO correlation with truth!
2. **Fear of Infinite Accumulation:** Engineers worry *"If nothing decays, won't old bad rules pile up forever?"* That's a lazy dodge! Bad rules shouldn't "eventually fade away after 60 epochs" — they should be **actively killed immediately** by counterfactual verification (`Tokenflow` `(hits, fp)` attribution + `U7` holdout + `fp >= 2 -> TOMBSTONED`)!

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **Separate Storage Tiers (`W5–W1` Routing):**
   - `W1` (ephemeral logs/greps) -> dies immediately at compaction.
   - `W2` (active sprint loops/working set) -> `30d` TTL / heat-score GC in Brain 1 Hot RAM.
   - `W3/W4/W5` (sealed decisions, axioms, verified failure episodes) -> **ZERO age decay!** Governed strictly by Bayesian precision + `OVERRIDES` / `TOMBSTONED` FSM!
2. **Preventing Echo-Chamber Inflation (`+1/wave` Correlated Cap):** Under `N = 8..12` parallel workers sharing one parent prompt, if all 10 workers trigger the same operator once, naive counting gives `verified_hits += 10` in 30 seconds — artificially locking precision at `0.92` on an untested guess! Always cap Bayesian exposure credit to **`+1` per `(wave_id, defect_class)`** and enforce **1 verified failure = immediate wave VETO** (`[[fic-ax-08-kraken-n12-scale-invariance]]`).
3. **Explicit Provenance Freshness vs. Truth Decay:** A *compiled runtime snapshot* of mutable code (like a `v7.2.1` Codebase Hologram or `Graphify` index) DOES become stale when `git HEAD` moves — but you NEVER decay its score softly with `exp(-age)`. You check exact deterministic hash equality (`git_head_sha == live HEAD`) and emit a loud binary **`[STALE @ <old_sha>]`** (`[[fic-ax-09-ch-law-01-deterministic-substrate-truth]]`)!

## 5. Cross-Domain Structural Isomorphisms (Same Law Across 4+ Disciplines)

| Domain | Ephemeral State (TTL Valid) | Durable Invariant (Bayesian / Formal Override ONLY) | What Exponential Age Decay Breaks |
| :--- | :--- | :--- | :--- |
| **Agent Continuity & RSI (`EpochSeal v7.2`)** | Active tool stdout, `next_turn_radar.json` (`stale<=2t`) | `T_FIE_5D` `ACTIVE_OPERATOR` / `GLOBAL_W5`, Semantica `SEALED` laws | `exp(-Δep/60)` killed 5/6 real `+105..+129`-epoch transfers |
| **Aviation Safety & FAA Directives** | Live weather METAR (expires every 60 min) | Structural airworthiness directives (e.g., cargo door lock geometry) | "Forgetting" a fatal 1995 latch defect because 30 years passed |
| **Database Systems (MVCC / WAL)** | In-flight uncommitted tx buffers | Committed schema constraints & foreign-key invariants | Silently relaxing a uniqueness constraint because the table is 5 years old |
| **Quantitative Market Structure** | Intraday 5m micro-noise | Untouched 1D/4H structural liquidity fortresses (2y–5y) | Deleting a virgin 9-month macro wall because `age > 180d` (`[[fic-ep-02-uniform-lookback-horizon-amputation]]`) |

## 6. When To Apply vs. When NOT To Apply
- **MANDATORY WHEN:** Ranking, weighting, or persisting architectural laws, learned RSI operators, failure postmortems, safety invariants, or untouched long-horizon spatial walls.
- **USE TTL / RECENCY DECAY WHEN:** Managing genuinely ephemeral working caches, rate-limit sliding windows (`60s` / `10s`), turn-scoped shadow buffers (`stale<=2t`), or `W2` scratchpads.

## 7. Failure Counterexamples & Graph Links
- **Real Incident:** [[fic-ep-04-exponential-decay-murdering-long-horizon-laws]] (`exp(-Δep/60)` dropped proven `+122`-epoch law weight to `0.13`).
- **Real Incident:** [[fic-ep-02-uniform-lookback-horizon-amputation]] (calendar cutoff amputated untouched 9-month macro fortress).
- **Related Axioms:** [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]], [[fic-ax-05-dual-polarity-anchor-and-repulsion-fields]], [[fic-ax-08-kraken-n12-scale-invariance]], [[fic-ax-09-ch-law-01-deterministic-substrate-truth]].
- **Provenance:** [[src-ag-setup-v72-codesign-audit]], [[src-advanced-swe-fundamentals-bible]].
