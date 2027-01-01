---
type: jesl-kind
id: 'journal-sink'
family: 'deterministic'
footprint: 'PAD-GND'
evidence: 'journal-sink'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/journal-sink.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:42'
---

# `journal-sink` (PAD-GND)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `journal-sink`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/journal-sink.ts`
- **Contract & Pinout:** Ground pad terminating every legal circuit: writes final payload to journal and seals chain (`{ written, row }`). Always PASSes (Erratum E6) — never treat sink verdict as board verdict.
