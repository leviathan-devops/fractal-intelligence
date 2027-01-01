---
type: jesl-capsule
id: 'packets-two-languages'
tldr: 'Two real JESL packet languages exist — WorkflowDoc cards and KERNEL-SPECs — plus Warhead V2 Judge Cards for System One; legacy OpenCode-V1 wave-spec rosters are a separate wave-manager trap, NEVER a JESL card.'
statement: 'Workflow card { $schema: "trident-workflow-v1", meta, nodes, edges, vars } is compiled by compileCard (core/compiler.ts) and executed by runProgram (core/executor.ts). KERNEL-SPEC { expectedCount, kernels:[{name,kind,tier,caps,driver,description,blueprint}] } is validated and emitted by kernels/kernel-builder/emit.ts (AUDIT 1-3, plain exit-2 codes, zero files on fail) to manufacture a born kernel directory. Warhead V2 Judge Cards ({id, name, state_template, questions, thresholds, enforcement, few_shot}) target System One (:8090 imajev-4b). TRAP: OpenCode-V1 wave-spec rosters ({ expectedCount, agents:[{mission,knownContext,doctrine,...}] } validated by validateCard/PLACEHOLDER_RE/CTX_FLOORS2) belong to legacy trident wave-manager — NEVER to the JESL kernel.'
members: 'jesl-effect-compiler-and-ir, jesl-master-kernel-fab-mk3, jesl-warhead-v2-judge-cards, Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/ARCHITECTURE.md:10-30, Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/docs/JESL_AUTHORITATIVE_RUNTIME_BIBLE.md:28-36'
anchor: 'Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/ARCHITECTURE.md:10-30'
---

# Packet Languages — Never Fuse With Wave-Manager Rosters

| Packet | Shape | Interpreter |
|---|---|---|
| **Workflow Card** | `{ $schema: "trident-workflow-v1", meta, nodes, edges, vars }` | `compileCard` → `runProgram` |
| **KERNEL-SPEC** | `{ expectedCount, kernels: [{ name, kind, tier, caps, driver, blueprint }] }` | `emit.ts` → writes born `kernels/<name>/` |
| **Warhead V2 Judge Card** | `{ id, name, state_template, questions, thresholds, enforcement, few_shot }` | System One (`:8090/v1/systemone`) |
| **TRAP: Wave-Spec Roster** | `{ expectedCount, agents: [{ mission, doctrine, ... }] }` | Legacy OpenCode-V1 `wave-manager` (**NOT JESL**) |

## Verbatim `WorkflowDoc` vs `KERNEL-SPEC` Field Names (`core/schema.ts:7-55`)
- **`WorkflowDoc` (`trident-workflow-v1`) uses `type` and `config` (NEVER `kind`/`cfg`):**
  - `nodes[]`: `{ id: string, type: string, config?: unknown, class?: "event"|"decision"|"generation"|"orchestration"|"evidence"|"execution", bracket?: { contract: string, repair?: { target: string, max: 2 }, confidenceFloor?: number }, oracle?: string }`
  - `edges[]`: `{ from: string, to: string, via: string }`
  - `vars?`: `Record<string, string>` (JSON strings on disk; runtime `compileCard({ vars })` overlay accepts `unknown`).
- **`KERNEL-SPEC` (`emit.ts`) uses `kind` inside `blueprint.nodes[]`:** `{ expectedCount, kernels: [{ name, kind, tier, caps, driver, description, blueprint: { nodes: [{ id, kind, config?, bracket? }], edges, vars, fixtures, skill } }] }`.
