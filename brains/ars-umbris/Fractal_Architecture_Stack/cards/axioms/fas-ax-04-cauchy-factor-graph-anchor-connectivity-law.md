# FAS-AX-04 · `CauchyFactorGraph` IRLS & Connected-Component Anchor Invariant (`W5` · Weight `100`)

- **ID:** `FAS-AX-04` (`FAC-AX-04`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Solve coupled spatial or structural variables jointly as a Cauchy IRLS M-estimator factor graph with deterministic 5-start initialization (including 3-stage Graduated Non-Convexity continuation `mult=(1000, 50, 4)`) instead of greedy sequential guessing. Before iterating, BFS MUST prove that every connected component contains at least one positive-weight anchor (`∀C_k ∃a∈C_k: w_a > 0`), failing closed with `UNANCHORED_FACTOR_GRAPH` on floating islands — while reserving redescending Cauchy kernels for competing magnets, never continuity bridges.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-04-cauchy-factor-graph-anchor-connectivity.md

## 1. Raw Intuitive Mental Model (Surveyed Benchmarks vs. Floating Rope)

Imagine locating 20 fence posts across hilly terrain using relative tape-measure offsets (`post[j] - post[i] ≈ delta`):
- If a connected island of 5 posts has **zero surveyed GPS benchmark anchors**, that entire 5-post cluster floats freely anywhere on Earth without altering a single relative offset! A naive solver initializes `x = [0.0, ...]` and fabricates coordinates anchored to nothing.
- If one relative tape reading was mis-recorded by 50 meters (an outlier magnet), standard `L2` least squares acts like a stiff steel spring and drags every honest post halfway toward the bad measurement. **Cauchy M-estimation** automatically drops extreme outlier weights via $w(r) = w_0 / (1 + r^2 / c^2)$ while staying rigidly bolted to true surveyed anchors.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ UNANCHORED / L2-CORRUPTED GRAPH (FLOATS OR DRAGS TO OUTLIER)           │
├────────────────────────────────────────────────────────────────────────┤
│  [Node 3] ──(Δ=1.0)── [Node 4]   (0 anchors -> island floats at 0.0!)  │
│  [Anchor=10] ═══ [Node 1] ───(L2 outlier=99!)───► Node 1 dragged 54.5! │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-04 CAUCHY FACTOR GRAPH + BFS ANCHOR LAW + 5-START GNC           │
├────────────────────────────────────────────────────────────────────────┤
│  1. BFS check ∀ C_k ─► C_k ∩ Anchors(w>0) ≠ ∅ (else UNANCHORED!)       │
│  2. 5-start IRLS: (fwd, rev, maxWt+med, fwd+med, GNC[1000,50,4])       │
│  3. Pick exact argmin J(x); outlier r=89 ─► w≈0.0001, anchor holds!    │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

Given $N$ latent nodes, anchor factors $\mathcal{A} = \{(v_a, t_a, w_a)\}$, pairwise relative factors $\mathcal{E} = \{(i, j, \delta_{ij}, w_{ij})\}$, and scale parameter $c > 0$, the solver minimizes the non-convex Cauchy objective:
$$J(\mathbf{x}) = \sum_{(v_a, t_a, w_a) \in \mathcal{A}} \frac{w_a c^2}{2}\ln\!\left(1 + \frac{(x_{v_a} - t_a)^2}{c^2}\right) + \sum_{(i, j, \delta_{ij}, w_{ij}) \in \mathcal{E}} \frac{w_{ij} c^2}{2}\ln\!\left(1 + \frac{(x_j - x_i - \delta_{ij})^2}{c^2}\right)$$
via IRLS weights $w(r) = \frac{w_0}{1 + r^2 / c_2}$ with scale-squared floor $c_2 = \max(10^{-12}, c^2)$ (`solvers.py:262`), subject to the pre-solve **Connected-Component Anchor Invariant** (`solvers.py:60-88`):
$$\forall\, C_k \subseteq (V, \mathcal{E}) \text{ connected component}:\quad \exists\, (v_a, t_a, w_a) \in \mathcal{A}:\; v_a \in C_k \;\land\; w_a > 0$$
Non-finite or negative-weight inputs raise `FAC_CAUCHY_NON_FINITE_INPUT` (`solvers.py:250-259`), and any unanchored component raises `UnanchoredFactorGraphError("UNANCHORED_FACTOR_GRAPH")`.

To escape single-edge outlier local minima, **both** `fac-py` (`solvers.py:264-285`) and `fac-ts` (`cauchy.ts:256-269`) execute **5 deterministic starts** and select the exact lowest $J(\mathbf{x})$ (tie tolerance `1e-15`):
1. `x_fwd`: forward-order BFS initialization from anchors.
2. `x_rev`: reversed anchors & edges BFS initialization.
3. `x_wt`: max-weight-first edge BFS + 4 passes of Jacobi weighted-median relaxation (50% breakdown point, `solvers.py:91-110`).
4. `x_med`: forward BFS + 4 passes of Jacobi weighted-median relaxation.
5. `gnc_x`: **Graduated Non-Convexity (GNC)** coarse-to-fine Cauchy continuation starting from `x_wt` across multipliers `(1000.0, 50.0, 4.0)` with `max(12, max_iter // 4)` iterations and `tol * 10.0`.

| Runtime Layer | Verified `file:line` Anchor | Key Symbol & Hard Contract |
| :--- | :--- | :--- |
| Python SDK (`fac-py`) | `fac-py/src/fac_core/solvers.py:18-27, 60-88, 236-305` | `UnanchoredFactorGraphError`, `_check_connected_anchors`, `solve_cauchy_factor_graph` |
| TypeScript SDK (`fac-ts`) | `fac-ts/src/cauchy.ts:8-9, 256-269` | `UnanchoredFactorGraphError`, 5-start + 3-stage GNC parity solver |
| Effect-TS (`fac-effect`) | `fac-effect/src/services.ts:51`, `layers.ts:90-95` | `FacTensorServiceLive.solveCauchy` (`scaleC=1.0, maxIter=80, tol=1e-7`) |
| Parity Tests | `fac-py/tests/test_fac_py.py:117, 125` | Outlier rejection `< 1e-6` + `UNANCHORED_FACTOR_GRAPH` negative control |

*(Precision Note: Prose in `FAC-AX-04` cites floor `1e-6`; live `fac-py/src/fac_core/solvers.py:262` actually enforces the tighter `c2 = max(1e-12, scale_c * scale_c)` floor matching `cauchy.ts:250`.)*

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Missing-Anchor Silent Zeroing:** Initializing `x = [0.0] * n` and iterating IRLS without checking component reachability lets disconnected islands emit fake `0.0` answers instead of crashing loudly.
2. **Quadratic `L2` Reflex:** Standard weighted averages (`sum(w*x) / sum(w)`) lack redescending outlier suppression, allowing one corrupted upstream observation to drag every coupled variable.
3. **Zero-Weight Anchor Oversight:** Checking `len(anchors) > 0` without checking `a.weight > 0` lets disabled anchors pass validation while contributing zero boundary stiffness.
4. **Single-Start Local Minima:** Non-convex Cauchy objectives admit spurious local minima when a bad high-weight edge seeds BFS; without the 5-start + GNC continuation sweep, single-start IRLS gets permanently trapped near the outlier.

## 4. Micro-Nuances & Edge Traps

1. **Redescending Cauchy Magnets vs. Non-Redescending Continuity Bridges:** Cauchy influence $\psi(r) = \frac{w_0 r}{1 + r^2/c^2} \to 0$ as $|r| \to \infty$ is ideal for competing spatial/semantic magnets where outliers should be dropped. On **temporal continuity bridges** ($x_t \leftrightarrow x_{t+1}$), however, small $c$ lets a genuine structural jump snap the spring cleanly to zero! Use quadratic/Huber or sufficiently wide scale $c$ on continuity edges.
2. **Zero-Iteration GNC Floor:** `max(12, max_iter // 4)` ensures coarse-to-fine continuation still executes at least 12 smoothing sweeps even if a caller passes a small `max_iter`.
3. **Out-of-Bounds Indices Checked Before BFS:** `solvers.py:63-64` validates `0 <= a.node < node_count` (and edge endpoints) upfront so malformed indices fail loudly instead of silently resizing or throwing cryptic key errors.
4. **Weighted-Median Tie Parity:** Both Python (`_weighted_median`, `solvers.py:91-110`) and TypeScript sort `(val, weight)` strictly by ascending `val` and average adjacent values when `acc == 0.5 * total_w`, eliminating platform drift.
5. **Exact `obj < best_obj - 1e-15` Tie Guard:** Prevents floating-point jitter across CPUs/runtimes from arbitrarily swapping tied multi-start solutions.

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | Latent Nodes ($x_u$) | Hard Anchors ($\mathcal{A}_{\text{hard}}$) | Redescending Cauchy Role |
| :--- | :--- | :--- | :--- |
| **FAC Code / Architecture** | Module risk & confidence estimates | Disk SHA-256, AST truths, live PID/ports | Down-weights noisy heuristic signals vs. hard AST facts |
| **Plutus LTV Discernment** | Defended edge & POI step prices | `reactionExtreme` wick, untouched D1/4H walls | Ignores distant stop-hunt outlier wicks cleanly |
| **Robotics SLAM Pose Graph** | Robot 6-DoF trajectory poses | GPS fix, loop-closure fiducials | Rejects multipath LiDAR outlier returns |
| **Distributed Clock Sync** | Node clock offset estimates | Stratum-0 atomic / PTP grandmaster | Suppresses asymmetric network-jitter spike packets |
| **Geodetic Surveying** | Triangulated benchmark elevations | Surveyed sea-level datum monuments | Isolates single misread rod measurement |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Fusing competing noisy measurements and relative pairwise constraints around verified hard anchors (spatial zones, pose graphs, multi-evidence confidence reconciliation, boundary-value structural solving).
- **DO NOT OVER-ENGINEER WHEN:** Evaluating a trivial closed-form single-anchor arithmetic offset (`y = anchor + delta`) with zero competing edges.
- **Mechanical Verification Gates:**
  - `pytest fac-py/tests/test_fac_py.py` (`test_fac_py.py:117` checks outlier stability `< 1e-6`; line `125` checks `UNANCHORED_FACTOR_GRAPH`).
  - `bun test fac-ts/tests/fac_ts.test.ts` and `bun test fac-effect/tests/fac_effect.test.ts`.
  - `cli/fac-ctl parity --fixtures fixtures/golden_24.json` (proves 5-start + GNC solutions match `< 1e-6` across Python, TS, and Effect).

## 7. Failure Counterexamples, Provenance & Graph Links

```python
# VIOLATION: Component {2, 3} has 0 positive-weight anchors; naive solver floats at 0.0!
from fac_core.solvers import AnchorFactor, PairwiseFactor, solve_cauchy_factor_graph
solve_cauchy_factor_graph(
    node_count=4,
    anchors=[AnchorFactor(node=0, target=10.0, weight=10.0)],
    edges=[PairwiseFactor(0, 1, 1.0, 1.0), PairwiseFactor(2, 3, 2.0, 1.0)],
)  # Raises UnanchoredFactorGraphError("UNANCHORED_FACTOR_GRAPH")!

# CANONICAL: Every connected component reaches >= 1 positive-weight anchor (5-start + GNC)
x = solve_cauchy_factor_graph(
    node_count=4,
    anchors=[AnchorFactor(0, 10.0, 10.0), AnchorFactor(2, 20.0, 10.0)],
    edges=[PairwiseFactor(0, 1, 1.0, 1.0), PairwiseFactor(2, 3, 2.0, 1.0)],
)
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-04-cauchy-factor-graph-anchor-connectivity.md` & `.json`, `fac-py/src/fac_core/solvers.py:18-305`, `fac-ts/src/cauchy.ts:8-270`, `fac-effect/src/layers.ts:90-95`, `fia-fta-core/src/fia_fta_core/solvers.py:1-38` (thin shim wrapping `fac-py/src/fac_core/solvers.py`).
- **Verified Graph Links:** [[fas-fnd-05-cauchy-factor-graph-viterbi-and-interval-tree]], [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-05-dual-polarity-anchor-repulsion-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-08-fia-fta-core-python-math-kernel]], [[src-fas-03-fractal-architecture-core-sdk]].
