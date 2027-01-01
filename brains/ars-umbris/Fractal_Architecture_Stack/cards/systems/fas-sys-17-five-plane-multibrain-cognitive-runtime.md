# FAS-SYS-17 · Five-Plane Multi-Brain Cognitive Runtime (`W5` · Weight `99`)

- **ID:** `FAS-SYS-17`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `multibrain-memory-storage` v3.0 (5 live non-overlapping cognitive substrates + volatile CPU cache)
- **Status:** `prod_verified`
- **TLDR:** The Fractal Stack treats base LLM weights strictly as **algebra** and executes durable cognition across **5 strictly non-overlapping memory/context planes** plus the volatile CPU Cache: Brain 1 `tencentdb-memory` (`:8420/:8421` Hot RAM/CSAs, `<=25L` reflexes + `deep_ref`) paired with standalone `epochseal-continuity` (`v6.3/v7.2` `SnapCompact` + `MiMo-Code` `46/46` ACP continuity, SQLite WAL `EpochSealCard`, standing `P-PINS` & `K-POINTERS`), Brain 2 `Ars Umbris` isolated read-only SSD (`au-engine`, `au_kg_gate.py`, 5/day mailbox), Brain 3 `Threads` + `jarvis-cortex` (`store.sqlite`, `THREADS_HARNESS_TAG=AGY`, 19-micro `<project>-build-log`), Brain 4 `Semantica` v0.8.0 `WHY` decision ontology (`PROVISIONAL -> SEALED -> OVERRIDDEN`, **`90` live Fractal decisions across `8` graphs** + `23` ancestors), and Plane 5 `Graphify` + `ripwire` + `opengrok` (`:18080`) + `rg` structural code triad.
anchor: $HOME/.gemini/config/skills/multibrain-memory-storage/SKILL.md

## 1. Architectural Purpose & Mental Model
Every vanilla agent falls into the same entropy trap: dumping raw command logs, architectural laws, chronological build histories, design rationales, and AST guesses into one giant flat `MEMORY.md` file until it rots into unsearchable, contradictory slop. Worse, copying canonical essays into RAM triggers duplicate divergence where two stores disagree on basic facts.

`multibrain-memory-storage` v3.0 solves this by enforcing **strict cognitive orthogonality** — each plane answers exactly **one** question with zero cloning (`CLONING_AU_TO_TDAI_FORBIDDEN`):
- **CPU Cache:** *Now (ephemeral)* — raw `W1` noise dies at compaction; `W2` active loops flush pre-compact to Brain 1.
- **Brain 1 (Hot RAM):** *WHAT is happening & HOW right now* (`<=25L` reflexes + `deep_ref`, CSAs, rolling checkpoints).
- **Brain 2 (Dense SSD):** *WHAT the domain/system IS* (immutable `W5–W3` canonical belief & verbatim episodes).
- **Brain 3 (Shared Cloud Ledger):** *WHAT happened chronologically + Project 5-Graph Hub* (`<project>-build-log`).
- **Brain 4 (Durable Context):** *WHY every decision was made* (`PROVISIONAL -> SEALED -> OVERRIDDEN` ontology).
- **Plane 5 (Structural Codebase):** *WHAT the code actually does at SHA X* (AST, callflow, multi-snapshot diffs).

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ FIVE-PLANE MULTI-BRAIN COGNITIVE RUNTIME (v3.0 — ZERO CLONING)           │
├──────────────────────────────────────────────────────────────────────────┤
│ [CPU CACHE] Volatile Context Window (W1 dies @ compact; W2 -> Brain 1)   │
│                │                                       │                 │
│                ▼                                       ▼                 │
│  ┌──────────────────────────────┐     ┌───────────────────────────────┐  │
│  │ BRAIN 1: HOT RAM             │     │ BRAIN 4: DURABLE CONTEXT      │  │
│  │ TDAI :8420/:8421 + EpochSeal │     │ Semantica v0.8.0 (WHY Oracle) │  │
│  │ Agent-write (W2 30d, <=25L)  │     │ PROVISIONAL->SEALED->OVERRIDE │  │
│  └──────────────┬───────────────┘     └────────────────┬──────────────┘  │
│      deep_ref   │ (0 cloning!)              Lock 21    │ (AST vs WHY)    │
│      escalation ▼                            cross-ref ▼                 │
│  ┌──────────────────────────────┐     ┌───────────────────────────────┐  │
│  │ BRAIN 2: DENSE SSD           │     │ PLANE 5: CODEBASE TRIAD       │  │
│  │ Ars Umbris (au-engine, ro)   │     │ Graphify + Ripwire + OpenGrok │  │
│  │ USER-GATED (5/day mailbox)   │     │ (:18080) + rg literal sweeps  │  │
│  └──────────────────────────────┘     └───────────────────────────────┘  │
│                               ▲                                          │
│      1-way Threads->TDAI      │ Pinned 5-Graph Bridge (`thread_objects`) │
│  ┌────────────────────────────┴───────────────────────────────────────┐  │
│  │ BRAIN 3: THREADS + JARVIS CORTEX (store.sqlite -> GDrive)          │  │
│  │ THREADS_HARNESS_TAG=AGY · 19-micro <project>-build-log (user-gate) │  │
│  └────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Architecture, Boundaries, Laws & Write Gates

### 2.1 Five-Plane Authority & Storage Matrix
| Plane | Runtime & Storage Root | Write Authority | Key Governance Law / Mechanism |
| :--- | :--- | :--- | :--- |
| **Brain 1 (Hot RAM)** | `tencentdb-memory` (`:8420/:8421`) + `epochseal-continuity` (`v6.3/v7.2` `SnapCompact` + `MiMo-Code` `46/46` ACP continuity, SQLite WAL `EpochSealCard`, standing `P-PINS` & `K-POINTERS`) | **Agent-writable** (subagents `<=3` facts, `<=1,800`c/session) | `W2` `30d TTL`; `<=25L` reflexes + `deep_ref`; `tdai_offload_store` for `>8,000`c payloads; live desktop rename sync; `VIRTUAL_PRE_COMPACT` seals `EpochSealCard.v1` + `P-PINS`/`K-POINTERS` (`TTL=inf`). |
| **Brain 2 (Dense SSD)** | `Ars Umbris` (`au-engine` Unix sockets, `Shared_Workspace/KNOWLEDGE_GRAPHS/<graph>/`) | **STRICTLY USER-GATED** (`au_propose_append` `5/day` pendulum-swing mailbox) | Zero YAML frontmatter, `au_kg_gate.py` admission physics; isolates `Fractal_Intelligence_Core` v1.2 (domain-stripped **genome**) vs `Fractal_Architecture_Stack` (concrete **canon**). |
| **Brain 3 (Cloud Ledger)** | `Threads` (`~/JARVIS_WORKSPACE/Antigravity/threads/store.sqlite` -> `THREADS/antigravity/`) + `jarvis-cortex` | **STRICTLY USER-GATED** (`THREADS_USER_GATE_REFUSED`) | `THREADS_HARNESS_TAG=AGY` stamps `(AGY)`; 19-micro-thread `<project>-build-log`; **1-way `Threads -> TDAI`** SHA-256 dedup; pinned `thread_objects` (`kind='graph-bridge'`). |
| **Brain 4 (WHY Ontology)** | `Semantica v0.8.0` (`Shared_Workspace/CONTEXT_GRAPHS/<project>/lifecycle_state.json`) | **Agent append** (`PROVISIONAL` `<=6h` grace) → `semantica_seal_decisions` → **`SEALED`** | `SEMANTICA_PROJECT_REQUIRED`; `SEMANTICA_PINNED_DECISION_LOCKED` (mutations require `override_decision()` + `OVERRIDES` edge + receipt); holds **`90` Fractal decisions across `8` graphs** (+ `23` ancestors). |
| **Plane 5 (Code Triad)** | `Graphify v0.9.51` (`CODEBASE_GRAPHS/<p>/`) + `ripwire` + `opengrok` (`:18080`) + `rg` | Snapshot-built (`graphify_snapshot_ctl.py`) | `opengrok` macro multi-repo; `rg` disk literals; `ripwire` per-repo AST/impact/edit_check; `NEVER_READ_ZERO_AS_ANSWER` positive control. |

### 2.2 W5–W1 Hierarchical Memory Tiers & 5-Step Retrieval Reflex
| Tier | Weight / Relevance | Target Brain(s) | Lifecycle |
| :--- | :--- | :--- | :--- |
| `W5` · Axiom | `96–100` / `0.98–1.00` | Brain 2 AU SSD + Brain 4 (`SEALED`) + Brain 1 (`<=25L` reflex) | `immutable_canon` |
| `W4` · Invariant | `85–95` / `0.90–0.97` | Brain 4 (`SEALED` `bound_symbols`) + Brain 2 AU + Brain 1 reflex | `hard_locked` (`OVERRIDES` only) |
| `W3` · Lesson / Milestone | `70–84` / `0.80–0.89` | Brain 4 + Brain 3 (`<project>-build-log`) + Brain 2 episodes | `sealed_evidence` |
| `W2` · Working Context | `45–69` / `0.65–0.79` | Brain 1 TDAI Hot RAM ONLY (flushed pre-compact) | `ttl_30d` / Heat-Score GC |
| `W1` · Disposable Noise | `10–44` / `< 0.65` | CPU Cache ONLY (never SSD or Semantica) | Flush @ compaction |

1. **RAM-first (`<200` tokens):** `tdai_recall` / `tdai_kb_lookup` / `tdai_workspace_pulse` for live `W2` loops and staged `[STAGED-BUILD-LOG:...]` deltas.
2. **Semantica `WHY` before editing:** `semantica_query_decisions(project=...)` surfaces every `SEALED` constraint, rejected alternative, and `bound_symbols` invariant *before* modifying code.
3. **SSD-on-design (`deep_ref` escalation):** `au_search` / `au_read_card` / `au_neighbors` loads full 100–150L cards directly from isolated Ars Umbris graphs (`Fractal_Intelligence_Core`, `Fractal_Architecture_Stack`, `Operator_Profile`) — never from truncated summaries.
4. **Chronological Hub:** `threads_get_durable_facts` / `threads_micro_read` on `<project>-build-log` + pinned 5-graph bridge bar in `jarvis-cortex`.
5. **Plane 5 Code Reality:** `ripwire` + fresh `graphify` snapshot diff against Semantica (`WHY`) and Ars Umbris (`CANON`).

### 2.3 The 3-Layer Anti-Timidity Split & Second-Order RSI Distillation
- **Layer 1 (L1 Boot Conduit):** `<1 KB` (`553 B` in `fic-runtime-v2`, `2.212%` Lock-18 overhead) carrying crisp active imperatives + `deep_ref` anchors — zero prose walls.
- **Layer 2 (Enforced Hooks/Gates):** Silent mechanical enforcement inside `paragon_enforcement_hook.py`, `theatricality-gate`, `anti-regression-gate`, and `au_kg_gate.py` so safety never relies on polite reminders.
- **Layer 3 (On-Demand Dense SSD + RSI):** Full 100–350L cards loaded strictly on design/escalation. Whenever a live incident produces a breakthrough, **second-order RSI distillation** extracts the domain-stripped invariant (`impulse_root` antidote) into Brain 2 (`Operator_Profile`/`Fractal_Intelligence_Core`) and a `<=25L` Brain 1 reflex so the lesson compounds across every future project.

## 3. Why Base Weights / Naive Systems Fail Here (`impulse_root`)
Without hard plane boundaries, agents commit four classic errors: (1) **Cloning canon into RAM** (saturating context and creating silent drift); (2) **Writing unverified `W1` guesses into SSD/Semantica** (poisoning future sessions permanently); (3) **Trusting empty `0` search hits** without verifying scope/freshness/positive control (`GRAPHIFY_SUBSTRATE_STALE`); and (4) **Back-mirroring RAM into Threads** (destroying Brain 3's provenance watermark).

## 4. Micro-Nuances, Edge Traps & Brutally Honest Live Reality / Caveats
- **Genome vs. Concrete Canon Separation:** `Fractal_Intelligence_Core` v1.2 (`FIC-AX-01..15` / `FIC-EP-01..07`) holds domain-stripped transferable reasoning physics; `Fractal_Architecture_Stack` (`FAS-FND/AX/SYS/EP/DEC`) holds concrete repo/SHA/protocol architecture. Mixing them degrades transferability.
- **Lineage Cross-Link (`EpochSeal` & `Aether-Circuit-Board-Edition-v1.0`):** `epochseal-continuity` pairs Silo A (`delta_staging_ring`, `:8090` pre-filter, `SnapCompact` up to `22,528 B`, SQLite WAL `EpochSealCard.v1`, standing `P-PINS` & `K-POINTERS`) with Silo B (MiMo-Code `46/46` ACP continuity + FTS5 + `:8420`). Deterministic workflow cards descend from `Aether-Circuit-Board-Edition-v1.0` — see [[fas-sys-12-jesl-v3-kernel-effect-runtime]].
- **SCS Plugin Disambiguation:** The benched/unmounted `semantica-common-sense` (SCS) firewall plugin is **NOT** Brain 4 (`semantica-context` MCP + `CONTEXT_GRAPHS/`). Confusing them creates false "Brain 4 offline" diagnoses.
- **Honest Live Reality:** Brain 3 (`Threads`) and Brain 2 (`Ars Umbris`) remain strictly user-gated, so mid-wave updates stage as `[STAGED-BUILD-LOG:...]` in Brain 1 or `au_propose_append` (`5/day` cap) until operator authorization. Note also compaction history lessons in [[fas-ep-12-anti-laundering-stage7b-and-compaction-l3-amputation]] where un-anchored L3 state suffered compaction loss prior to EpochSeal v6.3 hardening.

## 5. Cross-System Integration Table
| Coupled System | Integration Seam | Contract |
| :--- | :--- | :--- |
| [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]] | `553 B` L1 boot conduit | Points RAM boot directly to Brain-2 `deep_ref` anchors |
| [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]] | `FISB_AU_SUBSTRATE_ZERO` | Positive control over Brain 2 AU + Brain 4 Semantica |
| [[fas-sys-15-theatricality-and-anti-regression-gates]] | Lock 21 `FrozenContextPacket` | Read-only B1–B4 + P5 snapshot fed to Macro Black-Hat ACP |
| [[fas-sys-12-jesl-v3-kernel-effect-runtime]] | `Aether-Circuit-Board-Edition-v1.0` | Effect-TS 38-kind baseline feeding deterministic workflow cards |
| [[fas-dec-05-semantica-90-decision-constitutional-registry]] | Brain 4 `CONTEXT_GRAPHS/` | Complete `90`-decision Fractal registry (+ `23` ancestors = `113`) |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Brain 1 RAM health & recall (run at session start / post-compaction)
curl -sf http://127.0.0.1:8420/health
# Plane 5 OpenGrok + Graphify positive controls (never trust 0 without >0 control)
curl -sf http://127.0.0.1:18080/ >/dev/null && echo "OPENGROK_UP"
# Verify Ars Umbris card integrity (zero YAML, live anchors, valid wikilinks)
grep -rn '^---$' $FRACTAL_HOME/brains/ars-umbris/Fractal_Architecture_Stack/cards/ || echo "ZERO_YAML_OK"
```
- **Hard Pass Bar:** `0` cloned AU essays in TDAI, `0` un-namespaced Semantica calls, `0` unauthorized Brain 2/3 writes, positive control `> 0` before any empty-result claim, all 5 `thread_objects` graph bridges live.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Counterexample 1 (AU-to-TDAI Cloning):** Pasting a 200-line `FIC-AX` card verbatim into `tdai_store_fact` breaches `<=1,800`c subagent budget and violates `CLONING_AU_TO_TDAI_FORBIDDEN`.
- **Counterexample 2 (Silent `0`-Hit Lie):** Querying a stale or wrong-project Graphify snapshot returning `0` callers and declaring a live function "dead code" → blocked by `NEVER_READ_ZERO_AS_ANSWER`.
- **Counterexample 3 (Un-Overridden `SEALED` Edit):** Mutating a `SEALED` Semantica law in place → refused with `SEMANTICA_PINNED_DECISION_LOCKED` (must emit `OVERRIDES` edge + receipt).
- **Related Cards:** [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-dec-05-semantica-90-decision-constitutional-registry]], [[fas-dec-06-non-cloning-five-plane-memory-boundaries]], [[fas-ep-12-anti-laundering-stage7b-and-compaction-l3-amputation]], [[fas-ax-13-zero-yaml-pure-json-md-dual-card-law]].
- **Provenance:** [[src-fas-02-plutus-evolved-fcp-and-fic-v1]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]].
