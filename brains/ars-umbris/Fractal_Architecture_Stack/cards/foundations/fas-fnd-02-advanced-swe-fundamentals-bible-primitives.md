# FAS-FND-02 · Advanced SWE Fundamentals Bible Primitives (`W5` · Weight `99`)

- **ID:** `FAS-FND-02`
- **Category:** `Foundation`
- **Weight Tier:** `W5`
- **TLDR:** Synthesizes `ADVANCED_SOFTWARE_ARCHITECTURE_FUNDAMENTALS_BIBLE.md` (`4,543L`, v1.0.0 `2026-12-14` + `§12` v1.1.0 `2026-12-18`), the canonical deterministic CS textbook underlying the entire Fractal stack. Defines the 5 core primitives (`§6.1–§6.5`), 3 companion structural locks (`§6.6`), and the Operator Metacognitive OS (`§6.7`, `105` total engineering scenarios, `MC-N1..5`, `MC-F1..5`) — plus honestly documents the minor `D001–D014` numbering drift between `§5` and `§7.1`.
anchor: $FRACTAL_HOME/docs/ADVANCED_SOFTWARE_ARCHITECTURE_FUNDAMENTALS_BIBLE.md

## 1. The Raw Intuitive Mental Model (Why Vanilla Agents Fail Here)
Vanilla coding agents think software architecture means picking frameworks (React vs. Vue, FastAPI vs. Bun) and writing nested `if/elif/else` glue around objects in Python dicts. That produces brittle software where every new feature multiplies edge-case branches and slows down `O(N^2)`. The `ADVANCED_SOFTWARE_ARCHITECTURE_FUNDAMENTALS_BIBLE.md` replaces framework cargo-culting with the **8 deterministic computer-science primitives** that real production engines (physics sims, EDA routers, SLAM robots, databases, and trading kernels) actually execute in microseconds.

The stack flows strictly upward from raw domain sensors (`L0`) to operator metacognition (`L5`): raw measurements are aligned into **Tensors (`L1`)**, routed exhaustively by **Decision Matrices (`L2`)**, solved globally against pinned anchors via **Factor Graphs + Log-Space Viterbi DP (`L3`)**, bounded inside **Hierarchical ASTs + Kahn DAGs + Monotonic FSMs + Interval Trees (`L4`)**, and steered by human-AI primitive prompting (`L5`). Every primitive earns its place via concrete asymptotic complexity bounds and measured sub-2 ms budgets — zero academic fluff, zero prompt theater.

```text
  L5 · METACOGNITIVE OS (§6.7: 105 scenarios, MC-N1..5, MC-F1..5)
       Prompts in exact CS primitives; kills 1D if/else slippage
                                │
                                ▼
  L4 · STRUCTURAL CONTAINMENT & COMPANION LOCKS (§6.5 + §6.6)
  ┌───────────────────┬──────────────────┬──────────────────┬─────────────┐
  │ Hierarchical AST  │ One-Way Kahn DAG │ Monotonic LASME  │ AVL Interval│
  │ O(V) · <0.1 ms    │ O(V+E) · <0.05ms │ FSM O(1)·<0.01ms │ <0.02 ms    │
  └───────────────────┴──────────────────┴──────────────────┴─────────────┘
                                │
                                ▼
  L3 · GLOBAL CONSTRAINT & SEQUENCE SOLVERS (§6.3 + §6.4)
  ┌──────────────────────────────────┬────────────────────────────────────┐
  │ Factor Graph (stiffness k=1/s^2) │ Log-Space Viterbi DP (+ 2-Best)    │
  │ Cauchy/Huber · <1.5 ms           │ O(T*S^2) · -inf bans · <2.0 ms     │
  └──────────────────────────────────┴────────────────────────────────────┘
                                │
                                ▼
  L2 · EXHAUSTIVE DECISION MATRIX (§6.2 · O(1)/O(R) · <0.05 ms)
       Cartesian rules + >=3-sigma hysteresis + veto-before-sum (-inf)
                                │
                                ▼
  L1 · ALIGNED STATE TENSOR (§6.1 · O(N) SIMD · <0.3 ms dense / <0.2 sparse)
       Shared coordinates + C-contiguous stride + ValidMask (0.0!=missing)
                                │
                                ▼
  L0 · RAW CAUSAL SENSORS (OHLC, AST, Graph, Telemetry, News, Silicon PHY)
```

## 2. Exact Mathematical & Mechanical Specification

### 2.1 Five Core Primitives + Three Companion Locks (`§6.1–§6.6`, `§7` Registry `L3859-3867`)

| Section | Primitive | Key Complexity / Budget | Exact Mathematical / Structural Role |
| :--- | :--- | :--- | :--- |
| `§6.1` | **Multi-Dimensional Tensor** | `O(N)` SIMD, `< 0.3 ms` dense (`< 0.2 ms` sparse) | Vertical stacking on shared grid + binary `ValidMask` (`0.0 != missing`) |
| `§6.2` | **Decision Matrix** | `O(1)` hash / `O(R)` scan, `< 0.05 ms` | Exhaustive rule routing, `>= 3σ` hysteresis deadbands, `-inf` vetoes |
| `§6.3` | **Factor Graph + BP** | `O(V + F)` sparse / `iSAM2`, `< 1.5 ms` | Simultaneous anchor-first solve; precision stiffness $k = 1/\sigma^2$ |
| `§6.4` | **Log-Space Viterbi DP** | `O(T \cdot S^2)` (`O(TKS)` beam), `< 2.0 ms` | Additive log-likelihood path + `-inf` barriers + `2-Best` margin |
| `§6.5` | **Hierarchical AST** | `O(V)` pre/post-order walk, `< 0.1 ms` | Parent->child telescoping containment (`AST-ERR-01..08` static checks) |
| `§6.6a` | **One-Way Kahn DAG** | `O(V + E)` topological sort, `< 0.05 ms` | Acyclic plane isolation (`L4 -> L0`); 0 back-imports |
| `§6.6b` | **Monotonic LASME FSM** | `O(1)` table lookup, `< 0.01 ms` | Irreversible entity lifecycle & wear locks (zero mutable counter hacks) |
| `§6.6c` | **Augmented Interval Tree** | `O(\log N + k)` query, `O(N)` RAM, `< 0.02 ms` | Multi-month `[low, high)` overlaps without calendar-age truncation |

In `§6.3`, precision stiffness weights each factor inversely by its squared uncertainty so a rock-solid anchor ($\sigma = 0.01 \implies k = 10{,}000$) naturally dominates a fuzzy heuristic clue ($\sigma = 10 \implies k = 0.01$) without brittle magic constants:

$$k_i = \frac{1}{\sigma_i^2}, \qquad \mathbf{x}^* = \arg\min_{\mathbf{x}} \sum_{f \in \mathcal{F}} \rho_f\!\left(k_f^{1/2} \, r_f(\mathbf{x})\right)$$

where $\rho_f$ selects quadratic $L_2$ for continuity constraints and redescending Huber/Cauchy loss for competing outlier anchors.

### 2.2 Operator Metacognitive OS (`§6.7`, `L3308-3655`) & `105`-Scenario Corpus (`L3836,4126`)
The Bible pairs CS theory with **`105` total worked scenarios**: `90` domain examples (`15` per primitive across `§6.1–§6.6`), `10` Operator Prompting Scenarios, and `5` Live Steering Scripts (`§6.7`).
- **5 Metacognitive Composition Laws (`MC-N1..MC-N5`, `L3344-3391`):**
  - `MC-N1` **Dimensional Promotion Law:** `concat` unequal pages (`3D -> deeper 3D`) vs. `stack` matched axes (`3D + 3D -> 4D`) under an explicit dimension budget cap.
  - `MC-N2` **Typed Pipeline Chaining:** Every layer's output contract feeds the next layer's exact input signature.
  - `MC-N3` **Anti-Reductionism Radar:** Spot AI `if/else` slippage inside 5 seconds.
  - `MC-N4` **4-Slot Principal-Architect Prompt Formula (`L3381-3386`):**
    1. *Slot 1 — Parent Container & DAG Ownership:* pin owning stage/plane, read-only upstream consumer, zero upward writes, parent bounds freeze children.
    2. *Slot 2 — Exact Mathematical Primitives & Shapes:* name exact tensor shapes + `ValidMask`, veto-gated Decision Matrix (`0` catch-all `else`), anchored Factor Graph + log-space Viterbi (`-inf` bans, Top-2 margin).
    3. *Slot 3 — Hard Physical Laws & Micro-Nuance Guards:* domain biases banned, hysteresis deadbands, Cauchy kernels on noisy clues, min dwell duration.
    4. *Slot 4 — Static Compiler Validator & Proof Gate:* separate `validate_ast()` pass before render rejecting escaping children; prove via live execution + native visual check.
  - `MC-N5` **3-Force / 3-Variable Simplicity Floor (`L3388-3391`):** `1–2` clean stateless rules -> write a `5`-line pure function (zero Factor Graph bloat); `>= 3` interacting forces, noisy/conflicting sensors, multi-step sequence legality, OR nested multi-scale containment -> deploy matching `§6.1–§6.5` primitives.
- **5 Recurring Failure Loops (`MC-F1..MC-F5`, `L3557-3605`):**
  - `MC-F1` Mean-regression "safe middle" collapse (`Flat-SS` sawtooth)
  - `MC-F2` 1D single-factor drop under load
  - `MC-F3` Post-hoc cosmetic clamping (faking visual compliance)
  - `MC-F4` Upstream baseline pollution (silent circular mutation)
  - `MC-F5` Unbounded prose rules replacing hard `-inf` / veto gates

### 2.3 Static AST Codes (`AST-ERR-01..08`), `FM-01..14` & 15 Iron Laws (`§10`)
- **`AST-ERR-01..08` (`L2791-2798`, all `HARD REJECT`, zero post-hoc clamp):**
  - `01` child time `[t_lo, t_hi]` escapes parent `t_bounds` · `02` child price `[p_lo, p_hi]` escapes parent `p_bounds` (`> 0.0` pips)
  - `03` sibling leg time gap (`leg[i].t_hi != leg[i+1].t_lo`) · `04` sibling leg price jump (`leg[i].p_end != leg[i+1].p_start`)
  - `05` downstream `E2/E3` mutating upstream `E1` · `06` child referencing `BROKEN` zone FSM as active bounce wall
  - `07` `E3` trade opposing enclosing `E2` `Macro4HShapeNode.dir` · `08` post-cutoff lookahead (`bar_ms > root.cutoff_ms`)
- **`§8.1` Failure-Mode Diagnostics (`FM-01..FM-14`, `L3889-3906`):**
  - Tensor (`01–04`): `01` coordinate drift · `02` broadcast rank explosion · `03` `0.0 == missing` lie · `04` stride cache thrash
  - Matrix (`05–07`): `05` unhandled `else` hole · `06` soft score overriding fatal veto · `07` boundary chatter (`< 3σ`)
  - Factor/Viterbi (`08–13`): `08` `L2` outlier poison · `09` equal-vote anchor dilution · `10` loopy BP oscillation · `11` Viterbi `float64` underflow · `12` soft `-5` physics breach · `13` 1-tick state chatter
  - Containment (`14`): `14` post-hoc visual clamping & DAG back-edge leak
- **`§10` 15 Iron Laws (`L4055-4100`):** `01` shared-coord Tensor · `02` assert shapes post-op · `03` `ValidMask` (`0.0 != missing`) · `04` hot inner axis last · `05` zero catch-all `else` · `06` veto-before-sum (`0 × soft = 0`) · `07` `>= 3σ` hysteresis deadbands · `08` bidirectional anchored Factor Graph (`k = 1/σ²`) · `09` Cauchy/Huber over `L2` on fallible sensors · `10` log-space Viterbi + `-inf` bans · `11` min-dwell + Top-2 margin · `12` commit Top-1 (never blend competing trajectories) · `13` Pre-Order AST + static `validate_ast()` · `14` One-Way Kahn DAG · `15` monotonic LASME FSM + `O(log N)` Interval Tree.

### 2.4 Honest Audit Note: `§5` vs. `§7.1` `D001–D014` Numbering Drift
Cross-checking `ADVANCED_SOFTWARE_ARCHITECTURE_FUNDAMENTALS_BIBLE.md:108-203` against `:3813-3830` reveals a real **internal numbering drift**: `§5` assigns `D001–D014` across conceptual principles (`D004` = Hysteresis, `D005` = Factor Graph, `D008` = Margin Decoding, `D013` = Deterministic before ML, `D014` = Primitives as Prompting Language), whereas `§7.1` re-indexes `D001–D014` to match `§6` table order (`D004` = Memory Stride Layout, `D005` = ValidMask, `D008` = Factor Graph `k=1/sigma^2`, `D013` = One-Way DAG, `D014` = Monotonic FSM + Interval Tree). Always cite **both section and title** (`§5 D012` vs `§7.1 D014`), never a bare `D0xx` ID alone!

## 3. Why Base Weights Collapse Without This (`impulse_root`)
LLMs memorize surface library idioms (ORMs, REST wrappers, prompt templates) far more densely than classical numerical CS. When left unguided, base weights emit `400`-line nested `if/elif/else` ladders (`MC-F2`/`MC-F5`), scan historical lists linearly in `O(N^2)` instead of querying an Interval Tree, multiply raw probabilities until float64 underflows to `0.0` at step 40 instead of using log-space Viterbi, and "smooth out" structural conflicts by averaging them into mean-regressed mush (`MC-F1`).

## 4. Micro-Nuances & Edge Traps That Bite Even Smart Engineers
1. **Citing Bare `D0xx` Without Section:** Because `§5` and `§7.1` shifted indices after `D002` (both keep `D001`/`D002` aligned, then diverge starting at `D003`), referencing "`D008`" without `§5` vs `§7.1` silently confuses Viterbi margin decoding with Factor Graph stiffness!
2. **Don't Apply Heavy Primitives to Trivial Code (`MC-N5`):** Wrapping a 10-line string formatter in a Factor Graph is cargo-culting. Match primitive rank strictly to coupling rank.
3. **Version Boundary (`v1.0.0` vs `v1.1.0`):** `§1–§11` represent `v1.0.0` (`2026-12-14`), while `§12` (`L4134-4543`, `2026-12-18`) appends the Embedded AI / 6 Transformer families / `BM-TCA` layer covered separately in `[[fas-fnd-07-embedded-ai-four-speed-brain-and-bmtca-272w]]`.
4. **Hot Inner Channel Stride:** In `C`-contiguous dense cubes (`§7.1 D004`), place hot inner reduction channels last to prevent cache-line thrashing across multi-megabyte sweeps.

## 5. Cross-Domain & Cross-System Structural Isomorphisms

| Bible Primitive | Software / Distributed Systems | Aerospace GNC / Robotics | Quantitative / Plutus FCP | Fractal Stack Realization |
| :--- | :--- | :--- | :--- | :--- |
| **`§6.1` Tensor** | `4D` Observability Metric Cube + SLA broadcast | LiDAR + IMU + Torque fused state | `T_Context_5D[5,4,24,501,60]` | `FAC` `StratifiedTensor` + `4×6` planes |
| **`§6.2` Decision Matrix** | Hysteresis tiered load-shedding (`Tier-2` in `<0.1ms`) | Fault-mode protection matrix | Regime × News × Confluence veto | `FAC` `-Infinity` `DecisionMatrix` |
| **`§6.3` Factor Graph** | Distributed tracing / clock sync `iSAM2` | SLAM pose graph (`PMU` `k=5,000`) | Anchor-clamped `E2` weekly path | `FAC` `CauchyFactorGraph` IRLS |
| **`§6.4` Viterbi DP** | Packet/protocol sequence decoding | Optimal gait / waypoint switching | `8` macro shapes, dwell penalties | `FAC` `solveViterbi2Best` |
| **`§6.5/6.6` AST/DAG/FSM/Tree** | Build DAG + circuit-breaker FSM + range index | Control envelope + flight-mode FSM | `1D->4H->1H`, `ZoneFSM`, `22m` tree | `Ripwire`, `Kahn`, `LASME`, `IntervalTree` |

## 6. When To Apply, Mechanical Gates & Verification Surface
- **Mandatory Before Multi-Component Design:** Draft architecture specs using `MC-N4` (explicitly naming the exact primitives, complexity bounds, and `-inf` failure masks from `§6.1–§6.6`).
- **Verification Anchors:** `ADVANCED_SOFTWARE_ARCHITECTURE_FUNDAMENTALS_BIBLE.md:57-208,2791-2798,3308-3906,4055-4100,4126,4134-4543` (`4,543` lines total, verified on disk).
- **Direct Runtime Mirrors:** `[[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]]`, `[[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]]`, `[[fas-fnd-05-cauchy-factor-graph-viterbi-and-interval-tree]]`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Exemplars:** `MC-F1..MC-F5` (`L3557-3605`) plus live regression `[[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]]` (catching 1D flattening relapse via `MC-N3`).
- **Numbering Erratum:** Documented `§5` (`L108-203`) vs. `§7.1` (`L3813-3830`) `D003–D014` drift so future audits never mis-cite a decision ID.
- **Graph Links:** [[fas-fnd-01-tensor-discovery-and-plutus-pause-lineage]] · [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]] · [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]] · [[fas-fnd-05-cauchy-factor-graph-viterbi-and-interval-tree]] · [[fas-fnd-07-embedded-ai-four-speed-brain-and-bmtca-272w]] · [[fas-ax-02-split-remerge-acyclic-fcp-dag-law]] · [[fas-sys-01-fac-sdk-tri-parity-architecture]] · [[src-fas-01-advanced-swe-fundamentals-bible]]
