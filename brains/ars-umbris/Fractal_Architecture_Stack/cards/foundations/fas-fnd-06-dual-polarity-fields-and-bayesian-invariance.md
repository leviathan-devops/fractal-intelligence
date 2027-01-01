# FAS-FND-06 · Dual-Polarity Fields & Bayesian Invariance (`W5` · Weight `99`)

- **ID:** `FAS-FND-06`
- **Category:** `Foundation`
- **Weight Tier:** `W5`
- **TLDR:** Defines the coupled `+1` Proactive Anchor and `-1` Repulsion Wall physics (`evaluateDualPolarityField`, `cauchy.ts:501-545`) paired with the strict zero-epoch-decay invariant (`∂w/∂epoch ≡ 0`, enforced byte-exact in `fia-engine/src/store.ts:143-174`). Replaces lethal exponential decay `exp(-Δep/60)` — which destroyed `+105..+129`-epoch transfers down to `0.11..0.17` — with empirical Bayesian precision `(hits + 1) / (hits + 2*fp + 2)`, cold-start seed prior `(hits=3, fp=0 -> 0.80)`, and `fp >= 2 -> TOMBSTONED` active falsification.
anchor: $FRACTAL_HOME/packages/fia-engine/src/store.ts

## 1. The Raw Intuitive Mental Model (Why Vanilla Agents Fail Here)
Two coupled errors cripple long-horizon intelligent systems. **Error 1 (Single-Polarity Blindness):** Modeling rules solely as negative prohibitions ("don't do X") produces timid, paralyzed agents; modeling solely as positive goals ("try to achieve Y") ignores hard fatal walls. Real agency runs on **coupled dual-polarity vector fields**: `+1` Proactive Anchor forces pull toward verified invariants, while `-1` Repulsion Walls push away from verified failure modes — and their net energy determines dominant direction cleanly without flattening both into gray mush.

**Error 2 (Time-Decay Murder of Truth):** Engineers borrow `exp(-Δt / τ)` from news feeds and LRU caches and slap it onto **permanent structural laws**. Did Newton's second law become 87% less true after 122 epochs? No — yet `exp(-122 / 60) = 0.131` silently kills proven long-horizon architectural laws purely because a session worked productively for many epochs! Durable laws must obey **zero wall-clock / epoch decay (`∂w/∂epoch ≡ 0`)**, modified ONLY by empirical evidence (`hits`, `false_positives`) or formal `OVERRIDES` supersession.

```text
┌───────────────────────────────────────────────────────────────────────┐
│ DUAL-POLARITY COUPLED FIELD (cauchy.ts:515-539)                       │
│  (+1 Anchor Forces)   -> E_anchor    = sum(w_i * a_i) [polarity = +1] │
│  (-1 Repulsion Walls) -> E_repulsion = sum(w_j * a_j) [polarity = -1] │
│  netField = E_anchor - E_repulsion  (dominant: >1e-9 / <-1e-9 / 0)    │
├───────────────────────────────────────────────────────────────────────┤
│ EXPONENTIAL ROT (LETHAL) vs. BAYESIAN INVARIANCE (TIME-INVARIANT)     │
│  exp(-Δep / 60):   Δep=1 -> 0.98 | Δep=60 -> 0.37 | Δep=122 -> 0.13!  │
│                    (+105..+129 epoch transfers dropped to 0.11..0.17) │
│  P_Bayes = (hits + 1) / (hits + 2*fp + 2):                            │
│    • Seed prior (hits=3, fp=0):    4/5  = 0.80  at Δep=1 & Δep=10,000 │
│    • Proven law (hits=18, fp=0):  19/20 = 0.95  at Δep=1 & Δep=10,000 │
│    • Noisy rule (hits=4, fp=2):    5/10 = 0.50  -> TOMBSTONED (fp>=2) │
└───────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

### 2.1 Dual-Polarity Field Equations (`cauchy.ts:501-545`)
Each `PolarityForce` carries `{ id, polarity ∈ {+1, -1}, weight >= 0, activation ∈ [0, 1] }` (non-finite weights clamp to `0`; activations clamp into `[0, 1]`; invalid polarity throws):

$$E_{\text{anchor}} = \sum_{f:\, p_f = +1} w_f a_f, \qquad E_{\text{repulsion}} = \sum_{f:\, p_f = -1} w_f a_f, \qquad F_{\text{net}} = E_{\text{anchor}} - E_{\text{repulsion}}$$

$$\text{dominantPolarity} = \begin{cases} +1 & F_{\text{net}} > 10^{-9} \\ -1 & F_{\text{net}} < -10^{-9} \\ 0 & |F_{\text{net}}| \le 10^{-9} \end{cases}$$

### 2.2 Zero-Epoch-Decay Persistence Enforcement (`fia-engine/src/store.ts:143-174`)
Inside `FiaStateStore`, every persisted force stores BOTH `weight` and `original_weight` (SQLite `CHECK (polarity IN (1, -1))`, `store.ts:257-265`). On every load and transaction, `buildPolaritySnapshot()` enforces exact IEEE-754 zero drift:

$$\frac{\partial w}{\partial \text{epoch}} \equiv 0 \iff \bigl|w_{\text{reloaded}} - w_{\text{original}}\bigr| === 0$$

Any non-finite value or non-zero drift (`drift > 0`, even `1e-16`!) immediately throws `FiaParityError("SCHEMA_MISMATCH", "FIC-AX-05 zero-epoch-decay violation...")` — AND `addPolarityForce()` (`store.ts:659-735`) blocks mutating an existing force's polarity or weight. Every atomic state mutation hashes `{ parentAnchors, forces, lastDecision, lastTrajectory, lastFactorSolution }` via canonical SHA-256 (`store.ts:95-138`), verified on reload (`store.ts:436-443`).

### 2.3 Empirical Bayesian Precision & Asymmetric Tombstoning (`FIC-AX-06`)
For durable operators, invariants, and RSI reflexes:

$$P_{\text{Bayes}}(o) = \frac{\text{hits}(o) + \alpha}{\text{hits}(o) + \lambda_{\text{fp}} \cdot \text{fp}(o) + \alpha + \beta}, \qquad \alpha = 1,\; \beta = 1,\; \lambda_{\text{fp}} = 2.0$$

- **Why `λ_fp = 2.0` + `fp >= 2 -> TOMBSTONED`:** One false-positive nag erodes operator trust far faster than one missed advisory. Double-weighting `fp` combined with hard `fp >= 2` tombstoning retires noisy rules strictly on **observed empirical falsification**, never arbitrary calendar age.
- **Cold-Start Seed Prior:** Global `W5` seed axioms enter fresh sessions with `(hits=3, fp=0) -> 4/5 = 0.80`, strong enough to guide Turn 1 immediately yet light enough to be refined locally or explicitly superseded via an immutable `OVERRIDES` edge.
- **Historical Proof:** In the `154`-compaction production trajectory (`fic-ax-06-bayesian-structural-invariance.md:29,69,79`), `exp(-Δep/60)` reduced real `+105..+129`-epoch transfers (`+105 -> 0.174`, `+122 -> 0.131`, `+129 -> 0.116`) to **`0.11..0.17`**, killing 5 of 6 proven cross-epoch laws before Bayesian invariance fixed it permanently.

### 2.4 Numerical Comparison Table: Exponential Decay vs. Bayesian Precision
| Scenario / Transfer Age | `exp(-Δep / 60)` | `P_Bayes(hits, fp)` | FSM Status |
| :--- | :--- | :--- | :--- |
| Cold-start `W5` seed (`Δep = 0`, `h=3, fp=0`) | `1.000` | **`0.800`** | `GLOBAL_W5` active immediately |
| Proven transfer (`Δep = +105`, `h=10, fp=0`) | `0.174` (crippled!) | **`0.917`** | `ACTIVE_OPERATOR` (unchanged!) |
| Proven transfer (`Δep = +122`, `h=18, fp=0`) | `0.131` (dead!) | **`0.950`** | `ACTIVE_OPERATOR` (unchanged!) |
| Proven transfer (`Δep = +129`, `h=20, fp=0`) | `0.116` (dead!) | **`0.955`** | `ACTIVE_OPERATOR` (unchanged!) |
| Drifted / noisy rule (`Δep = +2`, `h=4, fp=2`) | `0.967` (still fires!) | **`0.500`** | **`TOMBSTONED`** (`fp >= 2` kill!) |

Notice the double irony exposed by the table: exponential decay simultaneously **murders proven `+122`-epoch laws (`0.131`)** while letting a **fresh broken rule (`Δep=+2, fp=2`) keep firing at `0.967`!**

### 2.5 SQLite-WAL Integrity Schema (`fia-engine/src/store.ts:212-278`)
- `PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 15000; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;`
- `parent_anchors` (`store.ts:245-255`) enforces `CHECK (immutable = 1)` and `CHECK (kind IN ('schema','port','contract','exit_wall','baseline_sha'))`; overriding requires a valid 64-hex `overrideReceiptSha` (validated/loaded/enforced at `store.ts:335-340, 499-502, 546-597`).
- `polarity_forces` (`store.ts:257-265`) stores `(weight REAL NOT NULL, original_weight REAL NOT NULL)` with `CHECK (polarity IN (1, -1))`; `buildPolaritySnapshot` rejects even 1-ULP drift (`Math.abs(weight - originalWeight) > 0`).
- `decision_history` appends an immutable SHA-256-stamped audit row for every `FREEZE_ANCHOR`, `OVERRIDE_ANCHOR`, `ADD_ANCHOR_FORCE`, and `ADD_REPULSION_WALL` event.

## 3. Why Base Weights Collapse Without This (`impulse_root`)
1. **News-Feed Cargo Culting:** Base weights copy `exp(-age / τ)` from IR/caching tutorials into epistemic memory stores where recency has zero correlation with truth.
2. **Lazy Garbage Collection:** Instead of building real counterfactual `(hits, fp)` attribution and `fp >= 2` tombstoning, naive designs hope bad rules "eventually fade out after 60 epochs".
3. **Scalar Collapse:** Averaging positive anchors and negative warnings into one unlabelled score destroys visibility into *whether* `E_anchor` and `E_repulsion` are both huge (active high-stakes conflict!) vs. both near zero (genuinely empty quiet case!).

## 4. Micro-Nuances & Edge Traps That Bite Even Smart Engineers
1. **Conflict Cancels in `netField` — Always Read All 3 Numbers!** If `E_anchor = 10.0` and `E_repulsion = 10.0`, `netField = 0.0` (`dominantPolarity = 0`) looks identical to `E_anchor = 0, E_repulsion = 0` unless you inspect `anchorEnergy` and `repulsionEnergy` separately!
2. **Ephemeral vs. Durable Tier Separation:** Working scratchpads (`W2`, active caches, `stale <= 2t` turn buffers) *should* use TTL eviction. Never confuse TTL on `W1/W2` caches with epoch decay on `W4/W5` laws!
3. **Echo-Chamber Hit Inflation (`+1/wave` Cap):** Under parallel swarm workers sharing one prompt, 10 workers firing the same rule simultaneously would inflate `hits += 10` in seconds. Cap exposure credit to `+1` per `(wave_id, defect_class)`.
4. **Mutable Snapshot Freshness Is Binary, Not Decayed:** Codebase indices (`Graphify`, snapshots) don't smoothly decay with age — check `indexed_sha == HEAD` and emit loud binary `[STALE @ <sha>]` when drifted.

## 5. Cross-Domain & Cross-System Structural Isomorphisms

| Domain | `+1` Anchor Force | `-1` Repulsion Wall | Time-Invariant Law vs. TTL Cache |
| :--- | :--- | :--- | :--- |
| **`fia-engine` / `FAC`** | Verified parent contracts & schema pins | Verified `HARD_VETO_CODES` & failure walls | `original_weight === weight` (`0` drift) vs. turn state |
| **Memory & RSI (`W5–W1`)** | `Ars Umbris` canon + `SEALED` Semantica | `TOMBSTONED` rules & `impulse_root` traps | `P_Bayes` + `OVERRIDES` vs. `W2` 30d TTL |
| **Aviation Safety** | Certified flight-envelope targets | Airworthiness directives (immutable!) | 1995 latch defect AD vs. 60-min METAR weather |
| **Database Integrity** | Primary-key / canonical schema constraints | Foreign-key / `CHECK` rejection walls | `UNIQUE` constraint (forever) vs. MVCC undo buffer |

## 6. When To Apply, Mechanical Gates & Verification Surface
- **Mandatory Whenever:** Persisting long-horizon rules/operators across sessions/epochs, combining competing pull/push evidence forces, or gating `fia_state.sqlite` session continuity.
- **Verification Surface:** `fia-engine/src/store.ts` (`894L` total; lines `95-138,143-174,245-265,335-340,436-443,499-502,546-597,659-735`), `fac-ts/src/cauchy.ts:501-545`, `FAC-AX-05` archetype inside `BM-TCA`, and `[[fas-sys-07-fia-engine-stateful-effect-planner]]`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Lethal Decay Incident:** `exp(-Δep/60)` dropping real `+105..+129`-epoch transfers to `0.11..0.17` (`fic-ax-06` empirical proof cited above).
- **Tamper Guard:** `fia-engine` `buildPolaritySnapshot()` + SHA-256 `state_sha256` blocking silent weight mutation or drift `> 0`.
- **Graph Links:** [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]] · [[fas-fnd-05-cauchy-factor-graph-viterbi-and-interval-tree]] · [[fas-ax-05-dual-polarity-anchor-repulsion-law]] · [[fas-sys-07-fia-engine-stateful-effect-planner]] · [[fas-sys-17-five-plane-multibrain-cognitive-runtime]] · [[fas-dec-05-semantica-90-decision-constitutional-registry]] · [[fas-dec-06-non-cloning-five-plane-memory-boundaries]] · [[src-fas-06-fractal-intel-mcp-fia-fta]]
