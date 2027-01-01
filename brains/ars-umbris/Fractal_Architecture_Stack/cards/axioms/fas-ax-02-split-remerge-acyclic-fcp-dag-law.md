# FAS-AX-02 · Split-Merge Acyclic `FcpDag` & Orthogonal Branch Isolation (`W5` · Weight `100`)

- **ID:** `FAS-AX-02` (`FAC-AX-02`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Orthogonal evidence planes with incompatible cadences or failure modes MUST split into disjoint parallel DAG branches with zero shared mutable state, execute strictly in deterministic Kahn topological order (`|KahnSort(V, E)| == |V|`) failing closed with `FAC_DAG_CYCLE` on any cycle or self-loop, and re-merge cleanly at a dedicated synthesis node. `propagateBlast` computes exact disjoint 1/2/3-hop BFS shells (`h1..h3`) and audits unreachable `orphanNodes` against declared entrypoints.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-02-split-remerge-acyclic-fcp-dag.md

## 1. Raw Intuitive Mental Model (Dual Hydraulic Manifolds, Not Tangled Pipes)

Consider a spacecraft propulsion feed combining cryogenic liquid oxygen and hypergolic ignition lines:
- A **tangled monolithic pipe** routes both flows through shared valves and undocumented backflow bypasses. When one sensor stalls or pressures oscillate, contamination ripples backward across every subsystem, making root-cause isolation impossible and locking deterministic playback.
- A **split-merge acyclic `FcpDag`** forks at the causal intake into strictly isolated parallel branches (**Branch A**: pure deterministic local geometry; **Branch B**: external heterogeneous I/O feeds), installs one-way check valves (`0` back-edges, `0` self-loops), and converges cleanly at a single dedicated **Merge Node** where joint synthesis executes.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ MONOLITHIC ENTANGLED PIPELINE (CYCLES & CASCADING BLAME)               │
├────────────────────────────────────────────────────────────────────────┤
│  [Raw Input] ─► [Branch A + B Mixed Loop] ◄──(feedback import!)──┐     │
│                        │                                         │     │
│                        └─► Flaky HTTP stalls deterministic core ─┘     │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-02 SPLIT-MERGE ACYCLIC FCP DAG (DISJOINT BRANCHES -> MERGE)     │
├────────────────────────────────────────────────────────────────────────┤
│                 ┌─► [Branch A: Pure Local]  (0 external I/O) ─┐        │
│  [Causal Root] ─┤                                             ├─► [M]  │
│                 └─► [Branch B: External] (ValidMask gated)  ─┘ (0 cyc) │
│  KahnSort: |order| == |V| (else FAC_DAG_CYCLE) | BFS h1..h3 + orphans  │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

Let a computation graph be $\mathcal{G} = (V, \mathcal{E})$ with declared entrypoint roots $R \subseteq V$, disjoint parallel branches $\{\mathcal{B}_1, \dots, \mathcal{B}_m\}$, and synthesis sink $s$. Acyclicity, isolation, hop-bounded blast propagation, and reachability audit require:
$$\big|\text{KahnSort}(V, \mathcal{E})\big| = |V| \;\land\; \forall i \neq j:\; \mathcal{B}_i \cap \mathcal{B}_j = \emptyset \;\land\; \text{Reach}(u \leadsto v) \implies \neg\text{Reach}(v \leadsto u)$$
$$\text{State}(\mathcal{B}_i) \cap_{\text{mut}} \text{State}(\mathcal{B}_j) = \emptyset, \qquad \forall (u, v) \in \mathcal{E}:\; \pi(u) < \pi(v)$$
For any seed set $S \subseteq V$ and hop cap $k_{\max} \in \{1, 2, 3\}$, disjoint shortest-path blast shells $H_k(S)$ and dead-code `orphanNodes` satisfy:
$$H_k(S) = \big\{v \in V : \min_{s \in S} \text{dist}_{\mathcal{G}}(s, v) = k\big\}, \qquad \text{orphanNodes} = \big\{v \in V : \nexists\, r \in R,\; r \leadsto v\big\}$$
Whenever $|\text{KahnSort}(V, \mathcal{E})| < |V|$, the remaining unpeeled node set $\{v \in V : v \notin \text{order}\}$ is sorted deterministically and raised inside `FcpDagCycleError` with `code="FAC_DAG_CYCLE"`.

| Runtime Layer | Verified `file:line` Anchor | Key Symbol & Hard Contract |
| :--- | :--- | :--- |
| Python SDK (`fac-py`) | `fac-py/src/fac_core/fcp_dag.py:12-160` | `FcpDagCycleError("FAC_DAG_CYCLE")`, `topological_sort()` (min-heap), `propagate_blast(seeds, max_hops=3)`, `orphan_nodes` |
| TypeScript SDK (`fac-ts`) | `fac-ts/src/fcp_dag.ts:7-173` | `FcpDagCycleError("FAC_DAG_CYCLE")`, `topologicalSort()`, `propagateBlast(seeds, maxHops=3)`, `orphanNodes` |
| Effect-TS (`fac-effect`) | `fac-effect/src/services.ts:91`, `layers.ts:166-195` | `FacDagServiceLive` typing `FAC_DAG_CYCLE` in Effect's error channel |
| Tri-Parity CLI | `cli/fac-ctl:116, 141, 187, 206, 259, 278, 510` | Compares `topological_order`, `h1..h3`, and `orphanNodes` across all 3 runtimes |
| Wire Schema | `fac-effect/src/schemas.ts:57, 101` | `DagEdgeSchema`, `code: Schema.Literal("FAC_DAG_CYCLE")` |

*Spec-vs-Code Nomenclature Note:* Older prose in `FAC-AX-02` card metadata references `DAG_CYCLE_VIOLATION`; live runtime code across **all three** SDK implementations (`fcp_dag.py:18`, `fcp_dag.ts:13`, `layers.ts:173,188`) and `fac_effect/src/schemas.ts:101` strictly emits **`FAC_DAG_CYCLE`**.

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Shared-Helper Shortcuts:** When Branch A and Branch B reference similar domain nouns, autoregressive code imports a quick utility from Branch B directly inside Branch A, silently fusing two orthogonal failure domains into one blast radius.
2. **Patch-on-Patch Feedback Loops:** Fixing a late-stage integration mismatch by letting the merge stage write back into an upstream cache introduces a hidden cycle (`u -> v -> u`) that breaks deterministic replay and topological ordering.
3. **Unchecked Adjacency Lists:** Storing graph edges in plain dicts or arrays without executing Kahn in-degree peeling lets teams assume *"it looks like a tree"* until a cycle stalls production or triggers infinite recursion.
4. **Silent Dead Nodes:** Without `reachableFromEntrypoints()` / `orphanNodes`, refactored modules remain on disk as orphaned code claiming coverage without any path from a registered root (`[[fas-ax-11-downward-one-way-plane-isolation-law]]`).

## 4. Micro-Nuances & Edge Traps

1. **Self-Loops (`u -> u`) Are Immediate Cycles:** A node with an edge to itself keeps `indegree[u] >= 1` permanently, so Kahn's ready heap never picks `u`. Never strip self-loops silently before sorting.
2. **Shared Read-Only `L0` Contracts Are Legal; Cross-Branch Imports Are Illegal:** Both Branch A (`e1_smc_branch`) and Branch B (`e1_ip_branch`) may read immutable `L0` contracts, but Branch A MUST never import Branch B or vice versa.
3. **Deterministic Tie-Breaking Across Runtimes:** `fac-py` pops ready nodes from a lexicographic min-heap (`heapq.heappop`, `fcp_dag.py:101`) and `fac-ts` sorts `ready` before `shift()` (`fcp_dag.ts:95,101`). Arbitrary `Set` insertion order would break tri-parity (`[[fas-ax-08-cross-runtime-tri-parity-wire-law]]`).
4. **Strict `max_hops` Bounds (`[1, 3]`):** `propagate_blast` / `propagateBlast` rejects `max_hops < 1` or `> 3` and unknown seed IDs with `SCHEMA_MISMATCH` (`fcp_dag.py:135-140`, `fcp_dag.ts:130-137`), preventing silent empty blast reports on typos.
5. **Empty `entrypoints` Default Behavior:** If `entrypoints` is omitted (`()`), `reachable_from_entrypoints()` returns all nodes (`orphanNodes == ()`). Supplying registered roots (`hooks.json`, `mcp_config.json`, CLI router) is mandatory to catch real orphans!
6. **Orthogonal Fault Containment:** If Branch B's live HTTP endpoint fails, Branch B sets `ValidMask = 0` on its missing cells (`[[fas-ax-01-stratified-tensor-validmask-law]]`) while Branch A still completes 100% deterministically into the Merge node.

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | Causal Root (`L0`) | Disjoint Parallel Branches | Re-Merge Synthesis Node |
| :--- | :--- | :--- | :--- |
| **FAC SDK (`FcpDag`)** | Audited repo root / wire spec | AST structure vs. graph topology vs. proof vs. CoT | `DecisionMatrix` + `h1..h3` blast + `orphanNodes` |
| **Plutus E1 Tensor (`Sprint 1`)** | Causal OHLCV + feeds `<= Mon 08:00` | `e1_smc_branch` (pure candles) vs. `e1_ip_branch` (`P1..P12`) | `e1_merge_fcp` (Zone Pressure + ZFP `24ch`) |
| **Swarm Build Waves** | Frozen Phase-0 schemas & contracts | Disjoint `workspace="share"` worker slices | Coordinator integration + Lock 20/21 gates |
| **Compiler IR Pipelines** | Parsed AST + symbol table | Control-flow analysis vs. type-constraint inference | SSA lowering & register allocation |
| **Hermetic Build Systems (Bazel/Nix)** | Pinned input derivation hashes | Independent sandboxed build actions | Deterministic link & SHA-256 bundle |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Orchestrating multi-stage pipelines, parallel worker swarms, multi-modal feature extraction, dependency blast audits (`h1..h3`), or entrypoint-to-artifact orphan verification.
- **DO NOT OVER-ENGINEER WHEN:** Executing a strictly linear 3-line pure helper inside a single module with zero branches or cross-module edges.
- **Mechanical Verification Gates:**
  - `pytest fac-py/tests/test_fac_py.py` (`test_fac_py.py:232-242` checks `propagate_blast`, `orphan_nodes == ("ORPHAN_dead",)`, and `FAC_DAG_CYCLE`).
  - `bun test fac-ts/tests/fac_ts.test.ts` and `bun test fac-effect/tests/fac_effect.test.ts`.
  - `cli/fac-ctl parity --fixtures fixtures/golden_24.json` (proves identical `topological_order`, `h1`, `h2`, `h3`, and `orphanNodes` across Python, TS, and Effect).

## 7. Failure Counterexamples, Provenance & Graph Links

```python
# VIOLATION: Branch A reaches through Merge back into Branch B (cycle + dead orphan)
from fac_core.fcp_dag import FcpDag
bad = FcpDag(
    nodes=["root", "smc", "ip", "merge", "ORPHAN_dead"],
    edges=[("root", "smc"), ("smc", "merge"), ("merge", "ip"), ("ip", "smc")],
    entrypoints=["root"],
)
bad.topological_sort()  # Visits only ("root",); raises FcpDagCycleError("FAC_DAG_CYCLE")!

# CANONICAL SPLIT-MERGE: zero cycles, disjoint parallel branches, explicit entrypoint audit
good = FcpDag(
    nodes=["root", "smc", "ip", "merge", "ORPHAN_dead"],
    edges=[("root", "smc"), ("root", "ip"), ("smc", "merge"), ("ip", "merge")],
    entrypoints=["root"],
)
blast = good.propagate_blast(["root"], max_hops=3)
assert blast.h1 == ("ip", "smc") and blast.h2 == ("merge",) and blast.orphan_nodes == ("ORPHAN_dead",)
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-02-split-remerge-acyclic-fcp-dag.md` & `.json`, `fac-py/src/fac_core/fcp_dag.py:1-172`, `fac-ts/src/fcp_dag.ts:1-173`, `fac-effect/src/layers.ts:166-195`, `cli/fac-ctl:116-280`.
- **Verified Graph Links:** [[fas-fnd-02-advanced-swe-fundamentals-bible-primitives]], [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-ax-11-downward-one-way-plane-isolation-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-dec-01-dual-proactive-reactive-brain-split]], [[src-fas-03-fractal-architecture-core-sdk]].
