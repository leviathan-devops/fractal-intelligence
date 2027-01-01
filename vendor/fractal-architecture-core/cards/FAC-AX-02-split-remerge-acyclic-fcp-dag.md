> **MPSE Metadata JSON:** `FAC-AX-02-split-remerge-acyclic-fcp-dag.json` · **ID:** `FAC-AX-02` · **Tier:** `W5` · **Guard:** `DAG_CYCLE_VIOLATION`
> **FCP Axis:** Topological Split-Branch / Re-Merge Execution Graph · **CSA Ref:** `fac_core.fcp_dag.FcpDag | @fac/core:fcp_dag`
> **TL;DR:** Orthogonal evidence planes with incompatible cadences or failure modes MUST split into disjoint parallel DAG branches with zero shared mutable state, execute strictly in Kahn topological order with 0 cycles, and re-merge cleanly at a dedicated synthesis node.
> **Impulse Root Cured:** Entangling deterministic local geometry with flaky external feeds in one monolithic pipeline loop or creating hidden feedback imports between branches.
> **Anchor:** `SPRINT_1_E1_TENSOR_DAG_CAD_BLUEPRINT.md §0; FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §7`
# FAC-AX-02 · Split-Merge Acyclic FCP DAG & Orthogonal Branch Isolation (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (Dual Hydraulic Manifolds, Not Tangled Pipes)
Consider a spacecraft propulsion feed mixing cryogenic liquid oxygen and hypergolic ignition lines:
- A **tangled monolithic pipe** routes both flows through shared valves and backflow bypasses. When one sensor stalls or pressures oscillate, contamination ripples backward across every subsystem, making fault isolation impossible.
- A **split-merge acyclic DAG** splits at the causal intake into completely isolated parallel branches (**Branch A**: deterministic local structure; **Branch B**: external heterogeneous feeds), enforces one-way check valves (`0` back-edges), and converges strictly at a dedicated **Merge Node** where joint synthesis runs cleanly.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ MONOLITHIC ENTANGLED PIPELINE (CYCLES & CASCADING BLAME)               │
├────────────────────────────────────────────────────────────────────────┤
│  [Raw Input] ─► [Branch A + B Mixed Loop] ◄──(feedback import!)──┐     │
│                        │                                         │     │
│                        └─► Flaky HTTP stalls deterministic core ─┘     │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-02 SPLIT-MERGE ACYCLIC FCP DAG (DISJOINT BRANCHES -> MERGE)     │
├────────────────────────────────────────────────────────────────────────┤
│                 ┌─► [Branch A: Pure Local]  (0 external I/O) ─┐        │
│  [Causal Root] ─┤                                             ├─► [M]  │
│                 └─► [Branch B: External] (ValidMask gated)  ─┘ (0 cyc) │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Let a computation graph be $\mathcal{G} = (V, \mathcal{E})$ partitioned into causal root $r$, disjoint execution branches $\{\mathcal{B}_1, \dots, \mathcal{B}_m\}$, and merge sink $s$. Acyclicity and branch isolation require:
$$\mathcal{G} \text{ is valid} \iff |\text{KahnSort}(V, \mathcal{E})| = |V| \;\land\; \forall i \neq j:\; \mathcal{B}_i \cap \mathcal{B}_j = \emptyset \;\land\; \text{Reach}(u \leadsto v) \implies \neg\text{Reach}(v \leadsto u)$$
Furthermore, topological execution order $\pi: V \to \{1, \dots, |V|\}$ and hop-bounded blast propagation $H_k(u)$ ($k \in \{1, 2, 3\}$) satisfy:
$$\forall\, (u, v) \in \mathcal{E}:\quad \pi(u) < \pi(v), \qquad H_k(u) = \big\{v \in V : \text{dist}_{\mathcal{G}}(u, v) = k\big\}$$
$$\text{State}(\mathcal{B}_i) \cap_{\text{mut}} \text{State}(\mathcal{B}_j) = \emptyset \quad \forall i \neq j$$
Any node remaining unvisited after Kahn in-degree peeling ($|\text{KahnSort}(\mathcal{G})| < |V|$) proves a cycle and raises `DAG_CYCLE_VIOLATION` before any branch runs.

| Symbol | Domain / Type | SDK Binding (`fac-py` / `fac-ts`) | Hard Enforcement Invariant |
| :--- | :--- | :--- | :--- |
| $\text{KahnSort}(\mathcal{G})$ | Ordered `list[NodeId]` | `FcpDag.kahn_sort()` / `kahnSort()` | Length MUST equal `|V|`; else `DAG_CYCLE_VIOLATION` |
| $\mathcal{B}_i \cap \mathcal{B}_j$ | Disjoint module sets | Swarm `workspace="share"` slices | Zero shared mutable state or cross-branch imports |
| $H_k(u)$ | 1/2/3-hop impact shells | `FcpDag.blast_radius(u, hops=3)` | Exact BFS shortest-path shells (`h1, h2, h3`) |

## 3. Why Base Weights Collapse Into Cyclic Monoliths (`impulse_root`)
1. **Shared-Helper Shortcuts:** When Branch A and Branch B both touch similar domain nouns, autoregressive code imports a quick utility from Branch B directly inside Branch A, silently coupling their failure domains.
2. **Patch-on-Patch Sequencing:** Fixing an integration mismatch by having the merge stage write back into an upstream cache creates an undocumented feedback cycle (`u -> v -> u`) that breaks deterministic replay.
3. **Unchecked Adjacency Lists:** Developers store edges in dicts without ever running Kahn's topological sort, assuming *"it looks like a tree"* until a recursive or cyclic edge hangs production.

## 4. Micro-Nuances & Edge Traps
1. **Self-Loops (`u -> u`) Are Cycles Too:** Kahn initialization MUST reject self-edges immediately rather than skipping `u == v`, because self-referential modules violate strict topological progression.
2. **Shared Read-Only `L0` Contracts Are Legal; Cross-Branch Imports Are Illegal:** Both Branch A (`e1_smc_branch`) and Branch B (`e1_ip_branch`) read immutable `L0` contracts (`fcp_contracts.py` / `bar_store_22m.py`), but `e1_smc_branch` MUST NEVER import `e1_ip_branch` or vice versa.
3. **Deterministic Tie-Breaking in Kahn Queue:** When multiple zero-in-degree nodes become ready simultaneously, pop in sorted deterministic node-ID order so `fac-py` and `fac-ts` emit identical topological orderings and blast-hop sets (`|TS - Py| == 0`).
4. **Separate Orthogonal Failure Domains:** If Branch B's live HTTP endpoint fails, Branch B sets `ValidMask = 0` on its missing channels while Branch A still completes 100% deterministically before merge synthesis.

## 5. Cross-Domain Structural Isomorphisms

| Domain | Causal Root (`L0`) | Disjoint Parallel Branches | Re-Merge Synthesis Node |
| :--- | :--- | :--- | :--- |
| **Plutus E1 Tensor (`Sprint 1`)** | Causal OHLCV + feeds `<= Mon 08:00` | `e1_smc_branch` (pure candles) vs `e1_ip_branch` (P1..P12) | `e1_merge_fcp` (Zone Pressure + ZFP `24ch`) |
| **FAC SDK (`FcpDag`)** | Audited repo AST + 5 artifacts | AST structural plane vs semantic CoT plane | `DecisionMatrix` + 3-hop blast summary |
| **Compiler IR Pipelines** | Parsed AST + symbol table | Control-flow analysis vs type-constraint inference | SSA lowering & register allocation |
| **Build Systems (Bazel / Nix)** | Pinned input derivation hashes | Independent hermetic target sandboxes | Deterministic artifact link & hash bundle |

## 6. Scope Boundary
- **MANDATORY WHEN:** Orchestrating multi-stage pipelines, parallel worker swarms (`workspace="share"`), multi-modal feature extraction, or dependency-aware blast propagation (`h1..h3`).
- **DO NOT OVER-ENGINEER WHEN:** Executing a linear 3-step pure function inside a single module with zero parallel branches or cross-module edges.

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`cyclic_dag.py`) vs. Canonical Split-Merge:**

```python
# VIOLATION: Branch A reaches into Merge/Branch B creating cycle & state leak
from fac_core.fcp_dag import FcpDag
bad = FcpDag(nodes=["root", "smc", "ip", "merge"],
             edges=[("root", "smc"), ("smc", "merge"), ("merge", "ip"), ("ip", "smc")])
bad.kahn_sort()  # Visits only {"root"}; len < 4 -> MUST raise DAG_CYCLE_VIOLATION!

# CANONICAL SPLIT-MERGE: zero cycles, disjoint branches, 1 synthesis node
good = FcpDag(nodes=["root", "smc", "ip", "merge"],
              edges=[("root", "smc"), ("root", "ip"), ("smc", "merge"), ("ip", "merge")])
order, blast = good.kahn_sort(), good.blast_radius("root", hops=3)
```

- **Exact Verification Gate:**
  `pytest fac-py/tests/test_fcp_dag.py && bun test fac-ts/tests/fcp_dag.test.ts` — acyclic split-merge graph MUST emit deterministic Kahn order and `h1/h2/h3` blast counts, while injected cycles MUST raise `DAG_CYCLE_VIOLATION` (`exit 0`).
- **Graph Links:** [[FAC-AX-01-stratified-tensor-and-validmask]], [[FAC-AX-11-downward-one-way-plane-isolation]], [[fic-ax-02-fcp-computation-floor]].
- **Provenance:** `SPRINT_1_E1_TENSOR_DAG_CAD_BLUEPRINT.md §0-§1`, `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §1, §7`.
