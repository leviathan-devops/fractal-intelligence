> **MPSE Metadata JSON:** `FAC-AX-11-downward-one-way-plane-isolation.json` · **ID:** `FAC-AX-11` · **Tier:** `W5` · **Guard:** `DAG_CYCLE_VIOLATION`
> **FCP Axis:** L4→L0 Strict Stratum Ordering & Root-to-Module Reachability · **CSA Ref:** `fac_core.fcp_dag | ripwire:impact+find_referencing_symbols`
> **TL;DR:** Every codebase MUST organize modules into strict downward dependency strata (L4 → L3 → L2 → L1 → L0) with zero upward or cross-plane import edges, zero circular dependencies, and zero unwired orphan production files (OBJECT_UNWIRED == 0 verified via Ripwire AST and Graphify).
> **Impulse Root Cured:** Adding quick upward imports from L1/L0 into L3/L4 helpers or writing clean unit-tested modules that are never wired to any live CLI, hook, or API entrypoint.
> **Anchor:** `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §1, §12; SPRINT_1_E1_TENSOR_DAG_CAD_BLUEPRINT.md §1`
# FAC-AX-11 · Downward One-Way Plane Isolation & Zero Orphan Modules (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (Gravity-Fed Plumbing + Live Mains Connection)
Every clean multi-layer engineering system obeys two physical laws:
- **Gravity-Fed Strata (`L4 → L3 → L2 → L1 → L0`):** Water flows strictly downhill from the delivery surface (`L4` CLI/API) through orchestration (`L3`), policy/decision (`L2`), solvers (`L1`), down to immutable schemas and data (`L0`). The moment `L1` (`tensor.py`) imports `L3` (`bmtca_matcher.py`), sewage flows uphill and locks the entire codebase into cyclic dependency spaghetti.
- **No Unconnected Pipes (`OBJECT_UNWIRED == 0`):** Building a pristine chrome valve in the basement that connects to **neither** the water main nor any faucet is dead theater — even if it passes 20 pressure tests on a workbench! Every production module MUST trace from a live registered entrypoint (`cli/fac-ctl`, `bin/fasb`, `hooks.json`, barrel export).

```text
┌────────────────────────────────────────────────────────────────────────┐
│ UPWARD IMPORTS & ORPHAN MODULES (CYCLIC + BUILT-NOT-WIRED)             │
├────────────────────────────────────────────────────────────────────────┤
│  L1 (tensor.py) ──(illegal upward import!)──► L3 (matcher.py) [CYCLE]  │
│  L2 (orphan.py) ─► 20/20 unit tests PASS, 0 live callers!    [UNWIRED] │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-11 STRICT DOWNWARD STRATA & 100% ROOT REACHABILITY              │
├────────────────────────────────────────────────────────────────────────┤
│  [L4 CLI] ─► [L3 Match] ─► [L2 Matrix] ─► [L1 Tensor] ─► [L0 Schema]   │
│  (Every edge obeys level(u) >= level(v); 0 cycles; 0 unwired modules!) │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Assign each module $m \in M_{\text{prod}}$ an explicit architecture stratum $\ell(m) \in \{0, 1, 2, 3, 4\}$ and let $\mathcal{R}_{\text{entry}} \subseteq L_4$ be the set of registered live runtime entrypoints. Static AST import graph $\mathcal{G}_{\text{imp}} = (M_{\text{prod}}, \mathcal{E}_{\text{imp}})$ MUST satisfy both **Downward Monotonicity** and **Zero-Orphan Reachability**:
$$\forall\, (u \to v) \in \mathcal{E}_{\text{imp}}:\; \ell(u) \ge \ell(v) \quad \land \quad |\text{KahnSort}(\mathcal{G}_{\text{imp}})| = |M_{\text{prod}}|$$
$$\forall\, m \in M_{\text{prod}}:\; \exists\, r \in \mathcal{R}_{\text{entry}}:\; r \rightsquigarrow_{\mathcal{G}_{\text{imp}}} m \qquad \Longleftrightarrow \qquad \text{COUNT}(\texttt{OBJECT\_UNWIRED}) = 0$$
Any upward edge ($\ell(u) < \ell(v)$), cycle, or zero-caller production file triggers a hard gate failure (`DAG_CYCLE_VIOLATION` / `OBJECT_UNWIRED`) verified jointly by `Ripwire` (`find_referencing_symbols`, `impact`) and `Graphify` (`god_nodes`, orphan census).

| Stratum | `FAC` SDK Modules | Legal Import Targets | Forbidden Targets |
| :--- | :--- | :--- | :--- |
| `L4` | `cli/fac-ctl`, `__init__.py`, `index.ts` | `L4, L3, L2, L1, L0` | Cyclic re-entry from `L0..L3` |
| `L3` | `bmtca_matcher`, `fcp_dag` | `L3, L2, L1, L0` | `L4` CLI adapters |
| `L2` | `decision_matrix`, `anti_lobotomy` | `L2, L1, L0` | `L3` / `L4` modules |
| `L1 / L0` | `tensor`, `solvers` / `schemas`, `cards` | `L1, L0` / `L0` only | Any `L2..L4` module |

## 3. Why Base Weights Violate Plane Isolation (`impulse_root`)
1. **Convenience Import Drift:** Need one helper function inside `L1`? Autoregressive completions reach for whichever module already defines it (`L3` or `L4`), silently inverting the dependency arrow instead of extracting a clean `L0` contract.
2. **File-Creation Completion Bias:** After writing a standalone module and its unit test file (`tests/test_new_thing.py`), the builder forgets to wire it into `cli/fac-ctl` or `__init__.py` — creating an `⚠ UNWIRED` ghost module!
3. **Cross-Plugin Coupling:** In standalone Antigravity hook ecosystems (`Lock-1`), importing Python modules across plugin directories silently breaks container isolation (`validate_standalone_plugin.py`).

## 4. Micro-Nuances & Edge Traps
1. **Exclude Test Files From Reachability Proofs:** A file imported *only* by `tests/` is still `OBJECT_UNWIRED` in production! Reachability BFS MUST start strictly from live production roots $\mathcal{R}_{\text{entry}}$ (`bin/`, `cli/`, `hooks.json`, `index.ts`, `__init__.py`), excluding `tests/` and `scripts/` unless explicitly registered as CLI tools.
2. **`TYPE_CHECKING` Imports Still Signal Coupling:** Hiding an upward import behind `if TYPE_CHECKING:` often masks leaky abstractions; move shared interfaces downward into `L0`/`L1` (`fcp_contracts.py` / `schemas/`) instead.
3. **Verify Live Substrate Before Trusting `0` Orphans:** Before trusting a clean `Graphify` / `Ripwire` census, run a known-positive reachability control (`POSITIVE_CONTROL_ZERO` check) against `git HEAD` so stale snapshots cannot hide newly added orphan files.
4. **Lock-1 Standalone Boundary:** Plugin boundaries (`tencentdb-memory`, `epochseal-continuity`, `antigravity-swe-core`, `semantica-common-sense`) enforce `0` cross-plugin Python imports — communicate strictly via filesystem/SQLite/socket contracts.

## 5. Cross-Domain Structural Isomorphisms

| Domain | Stratum Stack (`L4 → L0`) | Prohibited Upward Edge | Orphan / Unwired Failure |
| :--- | :--- | :--- | :--- |
| **FAC SDK (`v1.0`)** | `CLI/Barrel → 320w/DAG → Matrix/AST → Tensor/Cauchy → Schemas/Cards` | `tensor.py` importing `bmtca_matcher.py` | Solver written & tested, never exported in `@fac/core` |
| **FASB CLI (`v2.0`)** | `bin/fasb → Stage3 FCP → Stage2 Thanatos → Stage0/1 → Graph/rg` | `adapters/` importing `stage3_fcp_engine` | `disk_quote_bracket.ts` bypassed by CLI |
| **Plutus E1 (`Sprint 1`)** | `Delivery/Pine → Merge → Branches A/B → FCP Kernel → L0 Bars` | `e1_smc_branch` importing `e1_merge_fcp` | New `ltv_fcp.py` unused by `e1_delivery` |
| **OS Kernel Architecture** | `Syscall API → VFS → Block Layer → Driver → Hardware Regs` | Disk driver calling VFS user-space wrapper | Compiled `.ko` module never registered in probe table |

## 6. Scope Boundary
- **MANDATORY WHEN:** Structuring any multi-module package, SDK, CLI, plugin suite, or swarm ownership partition (`workspace="share"`).
- **DO NOT OVER-ENGINEER WHEN:** Writing a single-file `< 100`-line standalone utility script with zero internal module boundaries.

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`upward_import.py`) vs. Clean Downward Contract:**

```python
# VIOLATION inside L1 fac_core/tensor.py importing L3 fac_core/bmtca_matcher.py:
from .bmtca_matcher import match_archetypes  # l(L1)=1 < l(L3)=3 -> UPWARD + CYCLE!

# CANONICAL: L3 imports L1 downward; shared types live in L0 schemas/
# Inside L3 fac_core/bmtca_matcher.py:
from .tensor import StratifiedTensor        # l(L3)=3 >= l(L1)=1 -> strictly downward!
```

- **Exact Verification Gate:**
  `pytest tests/test_plane_isolation.py` + `ripwire:find_referencing_symbols` / `Graphify` orphan census — asserts `0` upward edges (`l(u) < l(v)`), `0` Kahn cycles, and `OBJECT_UNWIRED == 0` from live L4 entrypoints (`exit 0`).
- **Graph Links:** [[FAC-AX-02-split-remerge-acyclic-fcp-dag]], [[FAC-AX-07-anti-lobotomy-and-non-circular-proof]], [[fic-ax-09-ch-law-01-deterministic-substrate-truth]].
- **Provenance:** `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §1, §12, §14`, `SPRINT_1_E1_TENSOR_DAG_CAD_BLUEPRINT.md §1`.
