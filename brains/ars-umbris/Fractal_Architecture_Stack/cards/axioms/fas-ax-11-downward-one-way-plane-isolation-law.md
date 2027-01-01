# FAS-AX-11 · Downward One-Way Plane Isolation Law (`W5` · Weight `100`)

- **ID:** `FAS-AX-11`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Every Fractal codebase MUST enforce strict downward one-way import topology (`L4 -> L3 -> L2 -> L1 -> L0`), acyclic dependency graphs verified by Kahn topological sort (`|KahnSort| = |M_prod|`, `DAG_CYCLE_VIOLATION`), and zero orphan unwired production modules reachable from live registered entrypoints (`OBJECT_UNWIRED == 0`, `TR-01`). Shared `@fac/*` workspace packages MUST be linked strictly via symlinks — `auditHardCopiedFacPackages` fails closed on any non-symlink hard copy or missing declared `@fac/*` dependency.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-11-downward-one-way-plane-isolation.md

## 1. Raw Intuitive Mental Model (Gravity-Fed Plumbing + Live Mains + Single Source of Truth)
A high-reliability multi-layer system obeys three physical laws:
- **Gravity-Fed Strata (`L4 -> L3 -> L2 -> L1 -> L0`):** Dependencies flow strictly downhill from CLI/API surfaces (`L4`) through orchestration (`L3`), policy/decision (`L2`), solvers (`L1`), down to immutable schemas/cards (`L0`). If `L1` imports `L3`, sewage flows uphill and locks the repo into circular import spaghetti.
- **No Unconnected Chrome Valves (`OBJECT_UNWIRED == 0`):** A gleaming valve sitting unbolted in the basement passing 20 workbench tests is dead theater — every production module MUST trace from a live registered root (`cli/`, `bin/`, `hooks.json`, `index.ts`).
- **One Pipe, Never Cloned Pipes (`@fac/*` Symlink Parity):** Hard-copying `@fac/brain-core` into `node_modules/@fac/brain-core` creates silent split-brain drift where bugfixes land in the canonical SDK while downstream repos run stale frozen copies!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ ILLEGAL UPWARD EDGE + ORPHAN FILE + HARD-COPIED @fac/* DRIFT            │
├─────────────────────────────────────────────────────────────────────────┤
│  L1 (tensor.py) ──(upward!)──► L3 (bmtca_matcher.py)  [DAG_CYCLE!]      │
│  L2 (orphan.ts) ──► unit tests pass, 0 L4 callers!    [TR-01 UNWIRED!]  │
│  node_modules/@fac/core/ (regular dir, NOT symlink!)  [HARD COPY DRIFT] │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-11 STRICT DOWNWARD TOPOLOGY & SYMLINK PARITY                     │
├─────────────────────────────────────────────────────────────────────────┤
│  [L4 CLI/Root] ─► [L3 Match/DAG] ─► [L2 Matrix/Gate] ─► [L1] ─► [L0]    │
│  • |KahnSort| = |M_prod| (0 cycles)   • OBJECT_UNWIRED == 0             │
│  • Every node_modules/@fac/* isSymbolicLink() == true (0 hard copies)   │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
Assign every production module $m \in M_{\text{prod}}$ an explicit stratum $\ell(m) \in \{0,1,2,3,4\}$, let $\mathcal{R}_{\text{entry}} \subseteq L_4$ be the live registered entrypoints (excluding `tests/`), and let $\mathcal{G}_{\text{imp}} = (M_{\text{prod}}, \mathcal{E}_{\text{imp}})$ be the static AST import DAG. Three coupled invariants MUST hold simultaneously:
$$\forall\,(u \to v) \in \mathcal{E}_{\text{imp}}:\; \ell(u) \ge \ell(v) \qquad \land \qquad |\text{KahnSort}(\mathcal{G}_{\text{imp}})| = |M_{\text{prod}}|$$
$$\forall\, m \in M_{\text{prod}}:\; \exists\, r \in \mathcal{R}_{\text{entry}}:\; r \rightsquigarrow_{\mathcal{G}_{\text{imp}}} m \iff \text{COUNT}(\texttt{OBJECT\_UNWIRED}) = 0$$
$$\forall\, r \in \text{Repos},\; \forall\, p \in \text{DeclaredFac}(r) \cup \text{PresentFac}(r):\; \text{lstat}(r/\text{node\_modules}/p).\text{isSymbolicLink}() = \text{true}$$
Violation of the first invariant raises `DAG_CYCLE_VIOLATION`; violation of the second fails `TR-01` (`OBJECT_UNWIRED`); violation of the third is emitted by `auditHardCopiedFacPackages` (`brain-core/src/ast_arch_extractor.ts:864-935,1027`), which checks both (a) missing `node_modules/@fac/<name>` directories for every `@fac/*` declared in `package.json` (`dependencies`, `devDependencies`, `optionalDependencies`), and (b) any entry inside `node_modules/@fac/` whose `fs.lstatSync(full).isSymbolicLink()` returns `false`.

| Stratum | `FAC` / `@fac/brain-core` Modules | Legal Targets | Forbidden Targets |
| :--- | :--- | :--- | :--- |
| `L4` | `cli/fac-ctl`, `bin/fasb`, `index.ts`, `__init__.py` | `L4..L0` | Cyclic back-edges from `L0..L3` |
| `L3` | `bmtca_matcher`, `fcp_dag`, `aether_acp_harness` | `L3..L0` | `L4` CLI adapters |
| `L2` | `decision_matrix`, `semantic_arch_gate`, `jesl_output_gate` | `L2..L0` | `L3` / `L4` orchestrators |
| `L1` | `tensor`, `idle_watchdog`, `ast_arch_extractor` | `L1, L0` | Any `L2..L4` policy module |
| `L0` | `schemas`, `contracts`, `stream_protocol`, `cards/` | `L0` only | Any `L1..L4` module |

## 3. Why Base Weights Collapse (`impulse_root`)
1. **Convenience Upward Imports:** When an `L1` helper needs one utility currently sitting in `L3`, left-to-right coding reaches straight up into `L3` instead of extracting the shared contract downward to `L0`.
2. **Test-Only Completion Illusion:** Writing a clean module plus `tests/test_module.py` feels "done," leaving `0` live callers from `bin/`, `cli/`, or `hooks.json` (`OBJECT_UNWIRED`).
3. **Copy-Paste Vendor Shortcuts:** When Bun/Node workspace linking hiccups inside a new repo, rushing agents copy `brain-core/` straight into `node_modules/@fac/brain-core/` — creating silent permanent version skew on the very next SDK commit.
4. **Lock-1 Cross-Plugin Coupling:** Importing Python files across independent plugin folders (`tencentdb-memory` -> `epochseal-continuity`) breaks standalone container isolation (`validate_standalone_plugin.py`).

## 4. Micro-Nuances & Edge Traps
1. **Exclude `tests/` From Reachability BFS:** A file imported *only* by unit tests is still `OBJECT_UNWIRED` in production. Reachability starts exclusively at real registered entrypoints (`bin/`, `cli/`, `hooks.json`, `mcp_config.json`, barrel `index.ts`).
2. **Use `lstatSync`, NEVER `statSync`:** `fs.statSync()` follows symlinks and cannot tell a real directory from a symlink! `auditHardCopiedFacPackages` (`ast_arch_extractor.ts:922-923`) uses `fs.lstatSync(full).isSymbolicLink()` specifically to detect hard copies accurately.
3. **Check Declared `@fac/*` When `node_modules/@fac` Is Absent:** Lines `893-903` explicitly flag every declared `@fac/*` dependency if the `node_modules/@fac` directory does not even exist, preventing silent missing-link bypasses.
4. **Watch `if TYPE_CHECKING:` Leaks:** Even type-only upward imports couple architectural layers; relocate shared DTO interfaces down into `L0` `contracts.ts` / `schemas.ts`.
5. **Positive Control Before Trusting `0` Orphans:** Always confirm `Ripwire` / `Graphify` snapshot freshness against `HEAD` and verify a known-positive caller `> 0` before treating an empty orphan report as clean.
6. **Lock-1 Plugin IPC Law:** Standalone Antigravity plugins enforce `0` cross-plugin imports — exchange state strictly via documented SQLite, filesystem, or Unix socket contracts.

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Stratum Stack (`L4 -> L0`) | Prohibited Violation | Symlink / Parity Equivalent |
| :--- | :--- | :--- | :--- |
| **FAC SDK (`v1.0`)** | `CLI -> 272w/DAG -> Matrix -> Tensor -> Schemas` | `tensor.py` importing `bmtca_matcher.py` | `@fac/core`, `@fac/effect`, `@fac/brain-core` symlinks |
| **FASB/FISB (`v2.2`)** | `bin -> Stage3 -> Stage2 -> Stage0/1 -> Graph/rg` | `adapters/` importing `stage3_fcp_engine` | `auditHardCopiedFacPackages` in `semantic_arch_gate` |
| **Antigravity Plugins** | `hooks.json -> plugin script -> local lib` | Cross-plugin `import` statements | `validate_standalone_plugin.py` Lock-1 |
| **OS Kernel Stack** | `Syscall -> VFS -> Block -> Driver -> HW` | Disk driver calling user-space VFS wrapper | Unregistered `.ko` module never probed |
| **PCB Multi-Layer Stack** | `Top I/O -> Logic -> Bus -> Power -> GND` | Signal loop cutting across GND split | Duplicated divergent Gerber footprints |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Structuring any multi-module repo, SDK, plugin ecosystem, CLI pipeline, or parallel swarm file partition.
- **DO NOT OVER-ENGINEER WHEN:** Authoring a standalone `< 100`-line single-file script with no internal module imports.
- **Mechanical Gates:**
  1. Static AST import check: `0` upward edges (`l(u) < l(v)`), `|KahnSort(G_imp)| == |M_prod|` (`DAG_CYCLE_VIOLATION`).
  2. `TR-01` / `OBJECT_UNWIRED` check via `Ripwire` (`find_referencing_symbols`) + `Graphify`: `0` unreachable production files from `R_entry`.
  3. `auditHardCopiedFacPackages(repoRoots)`: `0` non-symlink `@fac/*` directories and `0` missing declared `@fac/*` links.
  4. Lock-1 plugin check (`validate_standalone_plugin.py`): `0` cross-plugin imports.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`hard_copy_and_upward.ts`) vs. Canonical Symlink + Downward Import:**

```ts
// VIOLATION 1: L1 imports L3 (upward edge -> DAG_CYCLE_VIOLATION)
// inside L1 fac-py/src/fac_core/tensor.py:
//   from .bmtca_matcher import match_archetypes   // l(L1)=1 < l(L3)=3!

// VIOLATION 2: Hard-copied node_modules/@fac/brain-core (non-symlink drift!)
//   fs.lstatSync(pkgPath).isSymbolicLink() === false  -> HardCopyHit flagged!

// CANONICAL: Strict downward import + lstatSync symlink verification
export function checkFacSymlink(facDir: string, name: string): boolean {
  const full = path.join(facDir, name);
  const lst = fs.lstatSync(full); // NEVER statSync() — must inspect the link!
  if (!lst.isSymbolicLink()) {
    throw new Error(`HARD_COPY_DETECTED: @fac/${name} at ${full} is not a symlink`);
  }
  return true;
}
```

- **Reachability Discipline:** Verify `OBJECT_UNWIRED == 0` strictly by BFS from registered production roots (`cli/`, `bin/`, `hooks.json`, `mcp_config.json`, barrel `index.ts`) — excluding `tests/` and standalone scratch scripts.
- **Exact Verification Command:** `auditHardCopiedFacPackages(repoRoots)` returns `[]`; `pytest tests/test_plane_isolation.py` + `Ripwire`/`Graphify` census assert `0` upward edges, `|KahnSort| == |M_prod|`, and `OBJECT_UNWIRED == 0` (`TR-01`).
- **Live Verification Anchor:** `fractal-architecture-core/brain-core/src/ast_arch_extractor.ts:864-935,1027`, `cards/FAC-AX-11-downward-one-way-plane-isolation.md`.
- **Provenance:** [[src-fas-03-fractal-architecture-core-sdk]], [[src-fas-04-fac-brain-core-event-driven]], [[fas-dec-02-frozen-fac-immutable-zones-and-symlink-law]].
- **Graph Links:** [[fas-ax-02-split-remerge-acyclic-fcp-dag-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]].
