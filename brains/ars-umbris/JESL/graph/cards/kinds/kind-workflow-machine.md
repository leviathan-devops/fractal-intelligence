---
type: jesl-kind
id: 'workflow-machine'
family: 'decision'
footprint: 'IC-NEST'
evidence: 'workflow-machine'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/workflow-machine.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:63'
---

# `workflow-machine` (IC-NEST)

- **Family:** `decision` · **Required Caps:** `[]` · **Evidence Pattern:** `workflow-machine`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/workflow-machine.ts`
- **Contract & Pinout:** Nested-board IC socket (`MAX_DEPTH = 3`): decodes & validates child `WorkflowDoc` (`config.workflow`, `config.doc`, or inbound `config.workflowKey`), resolves child kinds via global `getRegisteredImplSync` (FIX-1), inherits parent caps, runs `runProgram`, emits `{ summary, verdict, depth }`. Feed via `config.vars` (Erratum E7).
