---
type: jesl-kind
id: 'replay-source'
family: 'deterministic'
footprint: 'SRC-OSC'
evidence: 'replay-source'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/replay-source.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:45'
---

# `replay-source` (SRC-OSC)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `replay-source`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/replay-source.ts`
- **Contract & Pinout:** Replays prior journal run by `runId` (`covers()` check -> resume or re-run); fails loudly on missing `runId`.
