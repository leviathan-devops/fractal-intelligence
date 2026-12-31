---
type: jesl-kind
id: 'event-reactivate'
family: 'deterministic'
footprint: 'REARM-DIP'
evidence: 'event-reactivate'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/event-reactivate.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:52'
---

# `event-reactivate` (REARM-DIP)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `event-reactivate`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/event-reactivate.ts`
- **Contract & Pinout:** Legal re-arm mechanism replacing forbidden graph back-edges (`[JESL CYCLE]`); emits `{ channel, signal, count }`.
