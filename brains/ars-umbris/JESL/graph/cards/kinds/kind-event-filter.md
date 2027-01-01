---
type: jesl-kind
id: 'event-filter'
family: 'deterministic'
footprint: 'HPF-LC'
evidence: 'event-filter'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/event-filter.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:35'
---

# `event-filter` (HPF-LC)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `event-filter`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/event-filter.ts`
- **Contract & Pinout:** Filters inbound event payloads against pattern/predicate; emits `{ matched }` on hit or FAIL/suppress on miss.
