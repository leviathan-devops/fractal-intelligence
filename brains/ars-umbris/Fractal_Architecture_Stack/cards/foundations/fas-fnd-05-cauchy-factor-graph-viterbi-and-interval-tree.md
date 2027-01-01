# FAS-FND-05 · Cauchy Factor Graph, 2-Best Viterbi & `IntervalTree` (`W5` · Weight `99`)

- **ID:** `FAS-FND-05`
- **Category:** `Foundation`
- **Weight Tier:** `W5`
- **TLDR:** Documents the three joint GPU boundary-value solvers in `fac-ts/src/cauchy.ts:1-545` and `fac-py/src/fac_core/solvers.py:1-630`: (1) `CauchyFactorGraph` IRLS with connected-component anchor enforcement (`UNANCHORED_FACTOR_GRAPH`) and 5 deterministic multi-starts including GNC continuation `(1000, 50, 4)`; (2) log-space `solveViterbi2Best` with `-Infinity` barriers and conviction margin; and (3) AVL `O(log N + k)` `IntervalTree` (`[low, high)`, `1e-12` quantization, `0.584 µs/q` in Plutus).
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/fac-ts/src/cauchy.ts

## 1. The Raw Intuitive Mental Model (Why Vanilla Agents Fail Here)
Solving coupled constraints greedily from left to right (`t=0 -> t=1 -> t=2`) causes micro-errors to snowball exponentially — and using naive quadratic least squares ($L_2$) lets ONE wild outlier magnet yank the entire solution into empty dead air (mean-regression mush!). In real physical systems, you pin **hard anchors across the entire canvas simultaneously**, let competing magnets fight robustly via a **redescending Cauchy kernel** (so distant contradicting outliers automatically drop their vote toward zero instead of dragging the bridge), choose discrete macro sequences via **log-space 2-Best Viterbi** (exposing whether Top-1 barely beat Top-2!), and index immortal `[low, high)` walls inside a self-balancing **AVL `IntervalTree`**.

```text
SOLVER 1 · CAUCHY FACTOR GRAPH (cauchy.ts:27-269)
  [Anchor A0] ===(delta)=== (x1) ===(delta)=== (x2) === [Anchor A3]
                               │ (outlier magnet: huge residual r >> c!)
                               ▼ w_eff = w / (1 + r^2 / c^2) -> ~0!
  • Pre-check: EVERY connected component MUST contain >= 1 hard anchor
    (weight > 0), else throw UNANCHORED_FACTOR_GRAPH!
  • 5 deterministic starts: [xFwd, xRev, xWt, xMed, gncX(1000,50,4)]
  • Picks lowest global Cauchy objective J(x)!

SOLVER 2 · LOG-SPACE 2-BEST LIST VITERBI (cauchy.ts:436-499)
  Step 0      Step 1 (-Inf barrier!)     Step 2        OUTPUT
  (S0) ──────► (S1: score=-Inf! DEAD)                  • primary path
    └────────► (S2: finite) ────────────► (S3) ──────► • runnerUp path
                                                       • margin = s1 - s2

SOLVER 3 · AVL AUGMENTED INTERVAL TREE (cauchy.ts:271-434)
  Half-open [low, high), quantized to 1e-12; node stores maxHigh
  Prunes dead subtrees in O(log N + k) — 0.584 us/q on immortal walls!
```

## 2. Exact Mathematical & Mechanical Specification

### 2.1 `CauchyFactorGraph` IRLS Objective & 5-Start GNC Continuation (`cauchy.ts:91-265`)
Given $N$ nodes, anchor set $\mathcal{A}$, and pairwise edge set $\mathcal{E}$ with scale parameter $c = \max(\text{scaleC}, \dots)$ ($c^2 = \max(10^{-12}, \text{scaleC}^2)$), the solver minimizes the non-convex redescending Cauchy objective:

$$J(\mathbf{x}) = \sum_{a \in \mathcal{A}} \frac{1}{2} w_a c^2 \ln\!\left(1 + \frac{(x_a - t_a)^2}{c^2}\right) + \sum_{(i,j) \in \mathcal{E}} \frac{1}{2} w_{ij} c^2 \ln\!\left(1 + \frac{(x_j - x_i - \Delta_{ij})^2}{c^2}\right)$$

At each Iteratively Reweighted Least Squares (IRLS) Gauss-Seidel sweep, every factor's effective weight decays redescendingly with residual $r$:

$$w_{\text{eff}}(r) = \frac{w}{1 + r^2 / c^2}, \qquad x_u \leftarrow \frac{\sum w_{\text{eff}} \cdot \text{target}_u}{\sum w_{\text{eff}}}$$

Stopping cleanly when `maxDelta < tol` (default `tol = 1e-7`, `maxIter = 80`, denominator guard `den > 1e-12`). Before iteration begins:
1. All anchor/edge inputs are checked finite with `weight >= 0` (`FAC_CAUCHY_NON_FINITE_INPUT`).
2. `checkConnectedAnchors` (`cauchy.ts:27-71`) runs DFS over every connected component — any component with `0` nodes holding an anchor (`weight > 0`) throws `UnanchoredFactorGraphError("UNANCHORED_FACTOR_GRAPH")`.
3. Because Cauchy is non-convex (multiple local basins under competing magnets!), the solver launches **5 deterministic multi-starts** (`cauchy.ts:250-270`, loop at `:264-269`):
   - `xFwd`: forward BFS propagation from anchors along edge order
   - `xRev`: reverse BFS propagation from reversed anchors and edges
   - `xWt`: weight-sorted BFS followed by `4` passes of Jacobi weighted-median relaxation
   - `xMed`: `4` passes of Jacobi weighted-median relaxation over `xFwd`
   - `gncX`: Graduated Non-Convexity (GNC) continuation initialized from `xWt`, annealing scale multipliers **`(1000.0, 50.0, 4.0)`** (`gncIters = max(12, floor(maxIter / 4))`, `tol * 10.0`) from convex-like wide bowls down to sharp redescending `c`!
4. Final candidate picks strict global minimum (`obj < bestObj - 1e-15`, `cauchy.ts:267`).

### 2.2 Log-Space `2-Best List Viterbi` (`cauchy.ts:436-499`)
Operates purely in **additive log-score space** (eliminating float64 underflow on long sequences). Any state with non-finite emission or transition (`-Infinity`) is skipped identically (`if (!Number.isFinite(em)) continue`). Each state retains the top `2` partial paths (`cands.slice(0, 2)`), yielding:

$$\text{margin} = S(\text{primary}) - S(\text{runnerUp})$$

where a razor-thin `margin` exposes low-conviction ambiguity instead of pretending winner-take-all certainty (`runnerUp = null, margin = +Infinity` if only 1 legal path exists; `score = -Infinity, margin = 0` if all paths hit barriers).

### 2.3 AVL `IntervalTree` (`cauchy.ts:271-434`)
Stores **half-open** intervals `[low, high)` (rejecting `qLow >= qHigh` with `FAC_INTERVAL_INVALID`) with `1e-12` fixed-point rounding (`Math.round(num * 1e12) / 1e12`) for exact cross-runtime TS/Python boundary parity. Nodes keyed by `low` store descending-`high` bucket lists and maintain subtree `maxHigh`, guaranteeing:
- Worst-case balanced height via standard AVL LL/LR/RR/RL rotations
- `query(low, high)` overlap condition: `node.maxHigh > qLow` AND `iv.low < qHigh` AND `iv.high > qLow` (breaks early once sorted `iv.high <= qLow`)
- Exact complexity $O(\log N + k)$ (`0.584 µs/q` measured in Plutus Evolved on immortal `22m` walls, replacing `O(N^2)` linear scans).

### 2.4 Worked Tri-Parity Solver Guarantees (`cauchy.ts` ↔ `solvers.py`)
| Solver Component | TS Anchor (`cauchy.ts`) | Python Mirror (`solvers.py`) | Hard Error / Edge Guard |
| :--- | :--- | :--- | :--- |
| **Connected Anchor DFS** | `:27-71` | `check_connected_anchors` | `UNANCHORED_FACTOR_GRAPH` if `0` anchors in component |
| **Weighted Median Relax** | `:73-89, 144-174` | `jacobi_weighted_median_relax` | `4` passes over anchor+edge neighbor candidates |
| **GNC Continuation** | `:248-252` | GNC `(1000.0, 50.0, 4.0)` | `gncIters = max(12, floor(maxIter / 4))`, `tol * 10` |
| **Cauchy Objective** | `:91-108` | `cauchy_objective` | `Math.log1p(r^2 / c^2)` stability for tiny residuals |
| **AVL `IntervalTree`** | `:271-434` | `IntervalTree` | `1e-12` quantization; `FAC_INTERVAL_INVALID` if `lo>=hi` |
| **2-Best List Viterbi** | `:436-499` | `solve_viterbi_2best` | Skips non-finite `-Infinity`; keeps top `2` per state |

**Numeric Intuition — Why Redescending Cauchy Beats Quadratic $L_2$:**
Suppose node $x$ connects to two identical consensus anchors at `100.0` (`w=1`) plus ONE corrupted outlier anchor at `140.0` (`w=1`), with `c = 4.0`:
- **Quadratic $L_2$:** pulls $x$ straight to the empty average `(100 + 100 + 140) / 3 = 113.3` — wrong by `13.3`!
- **Cauchy IRLS (`w_eff = 1 / (1 + r^2 / 16)`):** at $x = 100.0$, the outlier's residual is `r = 40.0`, so its effective weight collapses to `1 / (1 + 1600/16) = 1/101 ≈ 0.0099`! 1 IRLS step from `100.0` yields `100.197`; 50-step IRLS converges to **`100.199`** (`100.199487`) — cleanly ignoring the `40`-unit outlier while preserving exact consensus.

## 3. Why Base Weights Collapse Without This (`impulse_root`)
Default optimization instincts reach for mean/L2 regression (`(x - t)^2`) which compromises **between** two incompatible magnets — landing squarely in dead empty space where neither magnet exists! On discrete sequences, LLMs pick greedy local argmax step-by-step or multiply raw probabilities (`0.6^100 -> 0.0`), discarding both global optimality and runner-up margin awareness.

## 4. Micro-Nuances & Edge Traps That Bite Even Smart Engineers
1. **Cauchy Belongs ONLY on Competing Magnets, NOT Continuity Bridges:** Using a redescending Cauchy kernel on a mandatory structural continuity edge allows the solver to "snap" the bridge cleanly and detach a subgraph into nonsense! Keep continuity bridges on non-redescending quadratic/convex springs; put Cauchy strictly on competing outlier targets (`[[fas-ax-04-cauchy-factor-graph-anchor-connectivity-law]]`).
2. **Half-Open `[low, high)` Touching Boundaries:** Under `[1.0, 2.0)` and `[2.0, 3.0)`, `query(1.0, 2.0)` does NOT intersect `[2.0, 3.0)` because `2.0` is excluded on the right (`node.maxHigh <= qLow` prunes strictly). Quantizing bounds to `1e-12` prevents IEEE-754 drift (`0.1 + 0.2 = 0.30000000000000004`) from flipping boundary hits between TS and Python.
3. **Why 5 Multi-Starts Including GNC `(1000, 50, 4)` Matter:** Single-start IRLS on Cauchy gets trapped in whichever local mode lies closest to `x = 0` or the first BFS edge. GNC smoothly transitions from near-L2 convex (`1000c`) through `50c` and `4c` into the true robust basin, while Jacobi weighted-median starts jump directly into the modal cluster.
4. **Disconnected Float Component:** Even if node `0..4` hold 50 anchors, one isolated edge `(5, 6)` with zero anchors fails `checkConnectedAnchors` with `UNANCHORED_FACTOR_GRAPH` — preventing singular rank-deficient drift!

## 5. Cross-Domain & Cross-System Structural Isomorphisms

| Solver Primitive | `FAC` / `FASB` / `FISB` | Plutus Evolved `FCP` | Robotics / SLAM / Vision |
| :--- | :--- | :--- | :--- |
| **`CauchyFactorGraph`** | Multi-hop 3-hop defect score propagation over `Graphify` | Anchored `E2` weekly trajectory (`c=8p` on LTF) | Pose-graph loop closure rejecting false GPS jumps |
| **`2-Best List Viterbi`** | Transition legality + conviction margin (`ESCALATE` trigger) | `8` macro compound shapes + dwell penalties | Speech/gesture HMM decoding + ambiguity fallback |
| **AVL `IntervalTree`** | Span overlap checks (line ranges, byte offsets, AST scopes) | Immortal `22m` `1D/4H` BoM OBs (`0.584 µs/q`) | Broad-phase collision / timeline segment indexing |

## 6. When To Apply, Mechanical Gates & Verification Surface
- **Mandatory Whenever:** Solving coupled constraints under outlier contention (`Cauchy`), decoding optimal sequences with hard bans and runner-up margin (`Viterbi2Best`), or querying overlapping spans over long horizons (`IntervalTree`).
- **Verification Surface:** `fac-ts/src/cauchy.ts:1-545`, `fac-py/src/fac_core/solvers.py:1-630`, `golden_24.json` tri-parity suite (`<= 1e-6` delta across TS/Effect/Py), and `FAC-AX-04` archetype inside `BM-TCA`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Unanchored Drift & Single-Start Basin Trap:** Solved deterministically by `checkConnectedAnchors` + 5-start GNC `(1000, 50, 4)`.
- **Uniform Horizon Scan Replacement:** Replaces `O(N)` full-list scans (`288,000` checks/week in SWE Bible `L3278`) with `O(log N + k)` AVL pruning (`~5,400` pointer hops).
- **Graph Links:** [[fas-fnd-02-advanced-swe-fundamentals-bible-primitives]] · [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]] · [[fas-fnd-06-dual-polarity-fields-and-bayesian-invariance]] · [[fas-ax-04-cauchy-factor-graph-anchor-connectivity-law]] · [[fas-ax-08-cross-runtime-tri-parity-wire-law]] · [[fas-sys-01-fac-sdk-tri-parity-architecture]] · [[fas-sys-07-fia-engine-stateful-effect-planner]] · [[src-fas-03-fractal-architecture-core-sdk]]
