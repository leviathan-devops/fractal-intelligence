---
type: jesl-kind
id: 'config-lock'
family: 'decision'
footprint: 'JMP-HDR'
evidence: 'config-lock'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/config-lock.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:62'
---

# `config-lock` (JMP-HDR)

- **Family:** `decision` · **Required Caps:** `[]` · **Evidence Pattern:** `config-lock`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/config-lock.ts`
- **Contract & Pinout:** Freezes configuration key/value (`Object.freeze`, `{ key, value, locked: true }`) preventing mid-run drift.
