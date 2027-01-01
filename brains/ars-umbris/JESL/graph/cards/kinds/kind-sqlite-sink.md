---
type: jesl-kind
id: 'sqlite-sink'
family: 'deterministic'
footprint: 'NVRAM-SOIC'
evidence: 'sqlite-sink'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/sqlite-sink.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:44'
---

# `sqlite-sink` (NVRAM-SOIC)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `sqlite-sink`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/sqlite-sink.ts`
- **Contract & Pinout:** Persists structured rows to SQLite WAL (`IMMEDIATE` transaction); fails loudly on missing db path.
