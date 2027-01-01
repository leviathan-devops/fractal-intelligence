---
name: semantica-context
description: Use Brain-4 Semantica Context Graph (`semantica-context` MCP + `semantica-studio` + `Shared_Workspace/CONTEXT_GRAPHS/<project>/`): query `SEALED` WHY decisions before edits, record grounded `PROVISIONAL` decisions, formally supersede invariants via `OVERRIDES`, seal verified decisions via `semantica_seal_decisions`, run conflict/policy/temporal/DRIFT audits (MCP 28..31), and diagnose `SEMANTICA_*` hard-fail tokens.
---

# Semantica Context (Brain-4 Durable Decision Graph)

Brain 4 (`Shared_Workspace/CONTEXT_GRAPHS/<project>/`) is **Semantica** itself — operated through the `semantica-context` MCP server (`~/.gemini/config/plugins/semantica-studio/mcp/server.py`, configured in `~/.gemini/config/mcp_config.json`) and the `semantica-studio` sidecar UI. It stores persistent **WHY** decision-logic separately from Brain 1 (`TencentDB` Hot RAM), Brain 2 (`Ars Umbris` canonical SSD), Brain 3 (`Threads` durable facts), and Plane 5 (`Graphify`/`ripwire` AST graphs).

> **Note:** `semantica-common-sense` (`SCS`) is a separate benched/disabled firewall plugin built on top of Brain 4. It is **NOT** Brain 4 and is unmounted from `~/.gemini/config/plugins/`.

## 1. Mandatory Project Isolation
Every `semantica_*` MCP tool requires an explicit `project` slug (e.g., `project="plutus-vision"`, `project="fractal-intelligence-core"`). Missing or invalid slugs fail closed with `SEMANTICA_PROJECT_REQUIRED`.

## 2. Decision Lifecycle FSM (`PROVISIONAL -> SEALED -> OVERRIDDEN`)
1. **Before editing W5-bound code:** Call `semantica_query_decisions(project=..., query=...)` or `semantica_list_decisions(project=..., lifecycle="SEALED")` (always include `fractal-intelligence-core` + the active project).
2. **During build:** Record concrete root-cause fixes, threshold changes, and rejected alternatives as `PROVISIONAL` via `semantica_record_decision(project=..., bound_symbols=[...], invariant_expr=..., rejected_alternatives=[...], evidence_refs=[...])`.
3. **Refinement grace window (3–6h):** Same-session refinement of active `PROVISIONAL` decisions uses `semantica_refine_decision`. `SEALED` and foreign-session records are hard-locked (`SEMANTICA_PINNED_DECISION_LOCKED`).
4. **Formal override:** To supersede any `SEALED` invariant, NEVER edit disk JSON directly — call `semantica_override_decision(project=..., target_decision_id=..., reasoning=..., evidence_refs=[...])`.
5. **Sealing verified decisions:** Graduate verified `PROVISIONAL` decisions with executed receipts to `SEALED` via `semantica_seal_decisions(project=..., auditor_note=...)`.

## 3. Advanced Audit Verbs (MCP 28..31)
- `semantica_detect_conflicts(project=..., property_name=...)` — Upstream `ConflictDetector` across overlapping bound symbols & invariants.
- `semantica_check_policy(project=..., target_symbol=..., policy_rules=...)` — Policy compliance audit against `SEALED` W5 constraints and `PolicyEngine`.
- `semantica_state_at(project=..., timestamp=...)` — Temporal point-in-time graph snapshot via `ContextGraph.state_at(timestamp)`.
- `semantica_drift_search(project=..., query=..., top_k=...)` — Hybrid community + local entity-hop retrieval over `ContextGraph` decisions and entities.

## 4. Refusal Tokens & Remedies (Zero Silent Fallback)
| Token | Cause | Required Action |
|---|---|---|
| `SEMANTICA_PROJECT_REQUIRED` | Missing or invalid `project` slug on MCP call | Pass an explicit valid `project="<slug>"` |
| `SEMANTICA_PINNED_DECISION_LOCKED` | Attempt to mutate/refine a `SEALED` or foreign-session decision | Call `semantica_override_decision` with concrete `evidence_refs` |
| `SEMANTICA_STORE_CORRUPT` | Unparseable/corrupt `context_graph.json` or `lifecycle_state.json` | Repair or restore valid JSON; never treat zero as clean |
