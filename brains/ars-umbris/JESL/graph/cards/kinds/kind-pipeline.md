---
type: jesl-kind
id: 'pipeline'
family: 'deterministic'
footprint: 'R-0805'
evidence: 'pipeline'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/pipeline.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:46'
---

# `pipeline` (R-0805)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `pipeline`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/pipeline.ts`
- **Contract & Pinout:** Series deterministic transform stage; aliases outbound value across `{ output, result, context, evidence, architecture, seed }` so downstream `via` pins always hit (Erratum E1).
