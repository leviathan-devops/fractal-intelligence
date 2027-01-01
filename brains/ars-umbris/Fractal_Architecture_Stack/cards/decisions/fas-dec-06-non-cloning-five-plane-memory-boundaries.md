# FAS-DEC-06 · Non-Cloning Five-Plane Memory Boundaries (`W5` · Weight `100`)

- **ID:** `FAS-DEC-06`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `SEALED` (`a3ed8d4f` — `FIC-DEC-12`)
- **TLDR:** Enforces strict non-overlapping ownership across the 5-Plane Multi-Brain Runtime (`TDAI` Hot RAM reflexes vs `Ars Umbris` dense SSD canon vs `Threads` 1-way 19-micro build-logs vs `Semantica` `WHY` decision graph vs `Graphify`/`Ripwire`/`OpenGrok` AST code plane). Permanently bans cloning AU cards into TDAI RAM (`CLONING_AU_TO_TDAI_FORBIDDEN`), caps AU mailbox proposals at 5/day, enforces `au_kg_gate.py` admission physics (`100%` disk anchors, `0` orphans, `own_diagnostics==0`), and isolates the reusable Genome (`Fractal_Intelligence_Core`) from Concrete Stack Canon (`Fractal_Architecture_Stack`).
anchor: $HOME/.gemini/config/plugins/ars-umbris-studio/mcp/au_kg_gate.py

## 1. Constitutional Context & Decision Thesis

As the Fractal Stack grew across 10 repos, `90` live Fractal Semantica decisions (+ `23` ancestors = `113`), dozens of blueprints, and multi-harness sessions (Antigravity Desktop, AGY CLI, OMP, MiMoCode), the fastest way to degrade agent IQ was **memory cloning**: copying whole canon cards into Brain-1 hot RAM, duplicating `THREADS` logs inside `MEMORY.md`, stuffing `WHY` rationales inside code comments, or mixing generic thinking axioms with repo-specific commit hashes. Duplicated memory planes inevitably go stale at different speeds, inflate boot tokens past `Lock-18` overhead ceilings, and cause agents to argue with contradictory versions of the same "truth."

`FAS-DEC-06` locks the 5 cognitive substrates into **orthogonal, pointer-coupled, non-cloning planes**:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  PLANE 1 · HOT RAM (TDAI :8420/:8421 + EpochSeal)                    │
│  Owns: WHAT is happening & HOW right now (<=25L reflexes + deep_ref) │
│  Rule: CLONING_AU_TO_TDAI_FORBIDDEN | Agent-writable (strict caps)   │
├──────────────────────────────────────────────────────────────────────┤
│  PLANE 2 · DENSE SSD CANON (Ars Umbris · au_kg_gate.py)              │
│  Owns: WHAT the domain/system IS (95-150L pure MD, 0 YAML, W5-W3)    │
│  Split: Fractal_Intelligence_Core (Genome) != Fractal_Arch_Stack     │
│  Write: Read-only! Updates via 5/day mailbox (au_propose_append)     │
├──────────────────────────────────────────────────────────────────────┤
│  PLANE 3 · SHARED CLOUD LEDGER (Threads · 1-way Threads -> TDAI)     │
│  Owns: 19-micro <project>-build-log + chronological ship history     │
│  Write: User-gated (stage [STAGED-BUILD-LOG:...] in Brain 1)         │
├──────────────────────────────────────────────────────────────────────┤
│  PLANE 4 · DURABLE CONTEXT GRAPH (Semantica · context_graph.json)    │
│  Owns: WHY decisions hold (PROVISIONAL->SEALED->OVERRIDDEN + receipt)│
├──────────────────────────────────────────────────────────────────────┤
│  PLANE 5 · STRUCTURAL CODE PLANE (Graphify + Ripwire + OpenGrok + rg)│
│  Owns: Live AST, callers, blast radius, SHA-256 disk ground truth    │
└──────────────────────────────────────────────────────────────────────┘
```

**Thesis:** Base model weights are algebra; the 5 non-overlapping brains are the calculus layer. Store every fact in **exactly one canonical plane**, and link across planes strictly by **lightweight anchors/pointers** (`deep_ref`, `anchor:`, Semantica UUIDs, `file:line`) — never by copying payloads.

## 2. Exact Binding Invariants, Semantica Decision IDs & Rejected Alternatives

| Semantica ID | Graph | State | Bound Constitutional Invariant |
| :--- | :--- | :--- | :--- |
| `a3ed8d4f` | `fractal-intelligence-core` | `SEALED` | `FIC-DEC-12`: Governs breakthrough persistence, fresh session seeding, and strict 5-Plane Multi-Brain RSI lifecycle boundaries with zero cloning. |

**Binding Mechanical Invariants:**
1. `CLONING_AU_TO_TDAI_FORBIDDEN`: Brain-1 `tdai_store_fact` entries hold `<= 25` lines of crisp routing reflexes, verified file paths, fingerprints, and `deep_ref` pointers — NEVER verbatim copies of 100-line Ars Umbris canon cards.
2. `ONE_WAY_THREADS_TO_TDAI`: Sync flows strictly `Threads -> Brain 1`. Brain-1 noise/scratch facts never auto-pollute canonical user-gated Threads ledgers.
3. `AU_READ_ONLY_AND_MAILBOX_CAP`: Live Ars Umbris SSD graphs are read-only during ordinary sessions; proposed additions go through `au_propose_append` into `~/JARVIS_WORKSPACE/Antigravity/au-mailbox/` capped at **`5/day`** to force high-signal distillation.
4. `AU_KG_GATE_ADMISSION_PHYSICS` (`au_kg_gate.py`, `732L`): No card enters an Ars Umbris graph unless:
   - `100%` of `anchor:` paths resolve to real existing files on disk within `tier_a_roots` (`charters.json`),
   - `0` orphaned cards unreachable from `MAP.md` / wikilink topology,
   - `own_diagnostics == 0` (zero broken wikilinks, zero unquarantined banned legacy tokens, zero YAML frontmatter on new graphs).
   - **3-Step Certification Protocol (`CERTIFIED_3STEP` for `core_canonical` graphs):** (1) **Step 1 Mechanical Pass** (`au_kg_gate.py check <graph> --start-daemon` -> `own=0`, `100%` anchors, `0` orphans, `0` banned tokens); (2) **Step 2 Distinct Independent Auditor** (`conversation_id != builder`, live disk verification -> `SIGNED_OFF`); (3) **Step 3 Distinct Read-Only Blind Exam** (`conversation_id != builder && != auditor`, `read_only_graph_only: true`, transcript-audited `0` external reads -> `PASS`). Stamped via `au_kg_gate.py certify <graph> --builder <cid> --auditor <cid> --blind <cid>` into `Antigravity/au-kg-gate/receipts/<graph>.receipt.json` (fails `distinct_agent_separation_failed` if any 2 IDs match). Because the receipt binds live `tree_sha256` over all `.md`/`.yaml`/`.yml` files, **any subsequent file mutation changes `tree_sha256` and immediately revokes `CERTIFIED_3STEP` to `INVALID` (`tree_sha256_mismatch`)** until re-certified.
5. `GENOME_VS_CANON_SEPARATION`:
   - `Fractal_Intelligence_Core` = **domain-stripped Genome** (abstract cognitive axioms `FIC-AX-01..15` & `FIC-EP-01..07` in v1.2, valid across Plutus, SWE, hardware, aerospace).
   - `Fractal_Architecture_Stack` = **Concrete Architecture Canon** (actual 9 repos, commit SHAs, ports, Semantica UUIDs, live `file:line` drift, GFY receipts).
   Never contaminate the Genome with transient repo SHAs or bug line numbers!

**Rejected Alternatives:**
- **Single Giant Vector-RAG Dump Merging All 5 Planes:** Rejected because semantic similarity blurs `SEALED` laws with superseded chat musings, `OVERRIDDEN` v1 claims, and dead scratch notes.
- **Auto-Syncing AU Cards Into TDAI Hot RAM for "Faster Access":** Rejected because duplicating 10–15 KB cards explodes `SessionStart` boot budgets past Lock-18 limits and breaks single-source-of-truth editing.
- **Letting Autonomous Workers Edit Ars Umbris Directly:** Rejected because unreviewed worker edits inject thin stubs, dead anchors, and cargo-cult YAML into permanent `W5` SSD truth (`FAS-EP-02`).

## 3. Why Rejected Paths Fail (`impulse_root`)

When an agent hits a compaction boundary or discovers a hard-won fact, its impulse is **hoard-everything-locally** ("copy the whole canon card into `tdai_store_fact` and `MEMORY.md` so I never forget it!"). That hoarding creates three silent pathologies:
1. **Stale Mirror Split-Brain:** When `FAS-DEC-08` updates after a commit closes a bug, the cloned TDAI RAM copy stays frozen on yesterday's line numbers and actively misleads future sessions.
2. **Lock-18 Context Obesity:** Bloating `SessionStart` boot prompts with duplicated canon burns context before turn 1, reducing reasoning headroom on lightweight tiers (`Helium`) and triggering premature compaction.
3. **Genome Pollution:** Mixing repo-specific commit hashes (`fa9d16e`, `902fabe`) into `Fractal_Intelligence_Core` turns reusable first-principles laws into brittle documentation that expires weekly.

## 4. Micro-Nuances, Enforcement Hooks & Override/Supersession Protocol

- **Worker Write Quotas:** Native subagents and swarm workers may emit up to `3` verified `tdai_store_fact` entries (`<= 1,800` chars) per session (paths/fingerprints only). Both `Threads` writes (`update-build-log`) and `Ars Umbris` SSD updates stay **user-gated** (or explicit operator-dispatched graph-build waves).
- **Zero-YAML Pure Markdown Law (`FAS-AX-13`):** Concrete Ars Umbris cards in `Fractal_Architecture_Stack` use ZERO YAML frontmatter — bare `anchor: /abs/path` metadata lines only — ensuring clean parsing by `au_kg_gate.py` without Obsidian cargo-cult artifacts.
- **Positive Control Before Trusting Empty `0`:** Before accepting `0` results from any Brain (`au_search`, `semantica_query_decisions`, `graphify`), confirm exact graph scope, freshness against `HEAD`, and a known-positive query `> 0`.
- **Override / Supersession Protocol:** Changing any plane boundary, raising the `5/day` mailbox cap, or allowing bidirectional `TDAI -> Threads` auto-writes requires a `W5` Semantica `OVERRIDES` decision superseding `a3ed8d4f` plus verified `au_kg_gate.py` & Lock-18 overhead telemetry (`< 5%`).

## 5. Cross-System Impact Table

| Brain Plane | Primary Store / Engine | Allowed Payload | Forbidden Payload |
| :--- | :--- | :--- | :--- |
| Brain 1 (`TDAI` + `EpochSeal`) | `:8420/:8421` + `epoch-mimo-data/` | `<=25L` reflexes, `deep_ref`, staged deltas | Full AU cards, YAML dumps, unverified prose |
| Brain 2 (`Ars Umbris`) | `Shared_Workspace/KNOWLEDGE_GRAPHS/` | `95–150L` `W5–W3` canon, bare `anchor:` | Unanchored claims, orphan nodes, YAML |
| Brain 3 (`Threads`) | `threads/store.sqlite` | 19-micro `<project>-build-log`, `(AGY)` tag | Unapproved autonomous writes, raw logs |
| Brain 4 (`Semantica`) | `Shared_Workspace/CONTEXT_GRAPHS/` | `WHY` decisions, `OVERRIDES`, receipts | Raw code dumps, silently deleted history |
| Plane 5 (`Graphify`/`Ripwire`/`OpenGrok`) | `CODEBASE_GRAPHS/` + `:18080` | AST symbols, callflows, blast deltas | Subjective rationale, semantic intent regex |

## 6. Verification & Audit Commands

```bash
# 1. Run au_kg_gate.py against Fractal_Architecture_Stack (when complete)
python3 $HOME/.gemini/config/plugins/ars-umbris-studio/mcp/au_kg_gate.py \
  $FRACTAL_HOME/brains/ars-umbris/Fractal_Architecture_Stack

# 2. Verify every Genome vs Canon separation directory exists on SSD
ls -d $FRACTAL_HOME/brains/ars-umbris/{Fractal_Intelligence_Core,Fractal_Architecture_Stack}

# 3. Check live AU mailbox cap directory
ls -la $FRACTAL_HOME/au-mailbox/ 2>/dev/null || echo "mailbox empty/uninitialized"
```

## 7. Provenance & Graph Links

- **Live Gate Anchor:** `$HOME/.gemini/config/plugins/ars-umbris-studio/mcp/au_kg_gate.py` (`732L`)
- **Related Axioms:** [[fas-ax-11-downward-one-way-plane-isolation-law]], [[fas-ax-12-two-pass-five-artifact-conservation-law]], [[fas-ax-13-zero-yaml-pure-json-md-dual-card-law]]
- **Related Systems:** [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]], [[fas-sys-17-five-plane-multibrain-cognitive-runtime]]
- **Related Episodes & Decisions:** [[fas-ep-02-yaml-cancer-and-jesl-md-mashup-purge]], [[fas-ep-12-anti-laundering-stage7b-and-compaction-l3-amputation]], [[fas-dec-05-semantica-90-decision-constitutional-registry]], [[src-fas-02-plutus-evolved-fcp-and-fic-v1]]
