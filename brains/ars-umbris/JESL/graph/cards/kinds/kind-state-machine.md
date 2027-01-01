---
type: jesl-kind
id: 'state-machine'
family: 'deterministic'
footprint: 'PAL-16V8'
evidence: 'state-machine'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/state-machine.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:41'
---

# `state-machine` (PAL-16V8)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `state-machine`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/state-machine.ts`
- **Contract & Pinout:** LASME pure state-machine node `(state, event) -> (next, permit)` with zero I/O; emits `{ state: next, prev: cur }`.
