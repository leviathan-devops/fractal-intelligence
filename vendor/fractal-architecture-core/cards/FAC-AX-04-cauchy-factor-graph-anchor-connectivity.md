> **MPSE Metadata JSON:** `FAC-AX-04-cauchy-factor-graph-anchor-connectivity.json` · **ID:** `FAC-AX-04` · **Tier:** `W5` · **Guard:** `UNANCHORED_FACTOR_GRAPH`
> **FCP Axis:** Simultaneous Boundary-Value Factor Solver & Anchor Reachability · **CSA Ref:** `fac_core.solvers.CauchyFactorGraph | @fac/core:cauchy`
> **TL;DR:** Solve coupled spatial/structural variables jointly as a Cauchy IRLS factor graph instead of greedy step-by-step guessing, enforcing the hard topological invariant that every connected component reaches >= 1 positive-weight anchor before iteration begins.
> **Impulse Root Cured:** Solving floating subgraphs with zero ground-truth anchors (silently drifting to 0.0) or using quadratic L2 averaging where one outlier pulls every variable off-axis.
> **Anchor:** `fia-fta-core/solvers.py:13-185; FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §5`
# FAC-AX-04 · Cauchy Factor Graph IRLS & Connected-Component Anchor Invariant (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (Surveyed Benchmarks vs. Floating Rope)
Imagine locating 20 fence posts across uneven terrain using relative tape-measure offsets (`post[j] - post[i] ≈ delta`):
- If a connected cluster of 5 posts has **zero surveyed GPS benchmark anchors**, you can slide that entire 5-post island anywhere on Earth without changing a single relative offset! An unanchored IRLS solver silently initializes `x = [0.0, ...]` and returns fabricated coordinates.
- If one relative tape measurement was misread by 50 meters (an outlier magnet), standard `L2` least-squares acts like a stiff rubber band and drags every honest post halfway to the bad reading. **Cauchy M-estimation** down-weights extreme residuals automatically ($w \propto 1/(1 + (r/c)^2)$) while staying locked to every hard surveyed anchor.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ UNANCHORED / L2-CORRUPTED GRAPH (FLOATS OR DRAGS TO OUTLIER)           │
├────────────────────────────────────────────────────────────────────────┤
│  [Node 3] ──(Δ=1.0)── [Node 4]   (0 anchors -> island floats at 0.0!)  │
│  [Anchor=10] ═══ [Node 1] ───(L2 outlier=99!)───► Node 1 dragged 54.5! │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-04 CAUCHY FACTOR GRAPH + BFS ANCHOR REACHABILITY                │
├────────────────────────────────────────────────────────────────────────┤
│  Step 1: BFS check ∀ component C_k ─► C_k ∩ Anchors(w>0) != ∅ (FAIL!)  │
│  Step 2: BFS seed x from anchors   ─► IRLS Cauchy w/(1 + (r/c)^2)      │
│          Outlier r=89 ─► w ~ 0.0001 ─► Node 1 holds true anchor ~10.0! │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Given $N$ latent nodes, anchor factors $\mathcal{A} = \{(v_a, t_a, w_a)\}$, pairwise relative factors $\mathcal{E} = \{(i, j, \delta_{ij}, w_{ij})\}$, and scale parameter $c > 0$, the Cauchy factor objective is:
$$\mathbf{x}^* = \arg\min_{\mathbf{x} \in \mathbb{R}^N} \left[ \sum_{(v_a, t_a, w_a) \in \mathcal{A}} \frac{w_a c^2}{2}\ln\!\left(1 + \left(\frac{x_{v_a} - t_a}{c}\right)^2\right) + \sum_{(i, j, \delta_{ij}, w_{ij}) \in \mathcal{E}} \frac{w_{ij} c^2}{2}\ln\!\left(1 + \left(\frac{x_j - x_i - \delta_{ij}}{c}\right)^2\right) \right]$$
solved via IRLS fixed-point updates $w(r) = \frac{w_0}{1 + r^2 / \max(10^{-6}, c^2)}$, subject to the strict pre-solve **Connected-Component Anchor Law**:
$$\forall\, \text{connected component } C_k \subseteq (V, \mathcal{E}):\quad \exists\, (v_a, t_a, w_a) \in \mathcal{A}:\; v_a \in C_k \;\land\; w_a > 0$$
If any component $C_k$ fails this predicate, the solver MUST fail closed immediately with `UnanchoredFactorGraphError` (`UNANCHORED_FACTOR_GRAPH`).

| Symbol | Domain / Type | SDK Binding (`fac-py` / `fac-ts`) | Hard Enforcement Invariant |
| :--- | :--- | :--- | :--- |
| $\mathcal{A}$ | `(node, target, weight)[]` | `AnchorFactor` | Every component $C_k$ needs $\ge 1$ anchor with $w_a > 0$ |
| $c^2$ | $\max(10^{-6}, c^2)$ | `scale_c` floor guard | Prevents division-by-zero / `NaN` IRLS blowup |
| `max_iter, tol` | `80`, `1e-7` | `solve_cauchy_factor_graph()` | Converges deterministically matching `fac-ts` `< 1e-6` |

## 3. Why Base Weights Break Factor Solvers (`impulse_root`)
1. **Missing-Anchor Silent Initialization:** Initializing `x = [0.0] * n` and skipping unanchored nodes lets floating components silently emit `0.0` instead of raising an error.
2. **Quadratic `L2` Reflex:** Standard weighted averages (`sum(w*x)/sum(w)`) lack redescending outlier suppression, allowing a single noisy upstream reading to corrupt the fused state.
3. **Zero-Weight Anchor Oversight:** Checking `len(anchors) > 0` without checking `a.weight > 0` lets disabled anchors pass validation while exerting zero boundary force.

## 4. Micro-Nuances & Edge Traps
1. **Cauchy Belongs on Competing Spatial/Semantic Magnets — NEVER Continuity Bridges:** Redescending influence $\psi(r) \to 0$ cleanly ignores outlier magnets, but on temporal continuity bridges ($x_t \leftrightarrow x_{t+1}$) a small scale $c$ lets a jump snap the spring to zero (`[[fic-ax-02-fcp-computation-floor]]`). Keep continuity edges quadratic/Huber or sufficiently large $c$.
2. **BFS Anchor Seeding Before IRLS:** Initializing `x` via BFS propagation along edges from positive-weight anchors (`x[j] = x[i] + delta`) prevents IRLS from getting trapped in a bad local basin far from the anchor.
3. **Scale Floor Guard (`max(1e-6, c*c)`):** Never divide by bare `c*c` without a floor; `c = 0.0` causes immediate `ZeroDivisionError` / `NaN` explosion across both Python and TypeScript.
4. **Index Bounds Before BFS:** Validate `0 <= i, j < node_count` and `0 <= a.node < node_count` upfront so malformed edge indices fail deterministically rather than indexing out of bounds mid-solve.

## 5. Cross-Domain Structural Isomorphisms

| Domain | Latent Nodes ($x_u$) | Hard Anchors ($\mathcal{A}_{\text{hard}}$) | Redescending Cauchy Role |
| :--- | :--- | :--- | :--- |
| **FAC Code / Architecture** | Module risk & state scores | Disk SHA, AST truths, live PID ports | Down-weights noisy heuristic signal vs hard AST facts |
| **Plutus LTV Discernment** | Defended edge & POI step price | `reactionExtreme` wick, D1/4H untouched walls | Rejects distant outlier wicks without dragging shelf |
| **Robotics SLAM / Pose Graph** | Robot 6-DoF trajectory poses | GPS fix, loop-closure fiducial markers | Suppresses multipath LiDAR outlier returns |
| **Distributed Clock Sync** | Local node clock offsets | Stratum-0 atomic / PTP grandmaster | Ignores asymmetric network-jitter spike packets |

## 6. Scope Boundary
- **MANDATORY WHEN:** Fusing competing noisy observations with relative constraints around verified anchors (spatial zones, pose graphs, multi-evidence confidence reconciliation).
- **DO NOT OVER-ENGINEER WHEN:** Solving a pure closed-form single-anchor arithmetic offset (`y = anchor + offset`) with zero competing edges.

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`unanchored_graph.py`) vs. Canonical Anchor:**

```python
# VIOLATION: Component {2, 3} has 0 anchors; naive solver returns [10.0, 11.0, 0.0, 0.0]!
from fac_core.solvers import AnchorFactor, PairwiseFactor, solve_cauchy_factor_graph
solve_cauchy_factor_graph(
    node_count=4,
    anchors=[AnchorFactor(node=0, target=10.0, weight=10.0)],
    edges=[PairwiseFactor(0, 1, 1.0, 1.0), PairwiseFactor(2, 3, 2.0, 1.0)],
)  # MUST raise UnanchoredFactorGraphError("UNANCHORED_FACTOR_GRAPH")!

# CANONICAL: Every connected component reaches >= 1 positive-weight anchor
x = solve_cauchy_factor_graph(
    node_count=4,
    anchors=[AnchorFactor(0, 10.0, 10.0), AnchorFactor(2, 20.0, 10.0)],
    edges=[PairwiseFactor(0, 1, 1.0, 1.0), PairwiseFactor(2, 3, 2.0, 1.0)],
)
```

- **Exact Verification Gate:**
  `pytest fac-py/tests/test_solvers.py -k cauchy && bun test fac-ts/tests/cauchy.test.ts` — unanchored islands MUST raise `UNANCHORED_FACTOR_GRAPH`, and outlier edges MUST match TS↔Py within `< 1e-6` (`exit 0`).
- **Graph Links:** [[FAC-AX-01-stratified-tensor-and-validmask]], [[FAC-AX-05-dual-polarity-anchor-repulsion-fields]], [[fic-ax-01-parent-container-gpu-inpainting]].
- **Provenance:** `fia-fta-core/src/fia_fta_core/solvers.py:13-185`, `jesl-v3-kernel/core/fta-tensor.ts`, `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §5`.
