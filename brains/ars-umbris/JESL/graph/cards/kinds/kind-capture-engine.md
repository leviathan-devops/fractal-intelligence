---
type: jesl-kind
id: 'capture-engine'
family: 'deterministic'
footprint: 'ADC-TSSOP'
evidence: 'capture-engine'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/capture-engine.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:36'
---

# `capture-engine` (ADC-TSSOP)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `capture-engine`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/capture-engine.ts`
- **Contract & Pinout:** Captures inbound payload into configured target key (`config.into`); emits `{ [into]: payload, count }`.
