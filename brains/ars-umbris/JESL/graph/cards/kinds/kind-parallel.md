---
type: jesl-kind
id: 'parallel'
family: 'deterministic'
footprint: 'MIRROR-SOIC'
evidence: 'parallel'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/parallel.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:47'
---

# `parallel` (MIRROR-SOIC)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `parallel`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/parallel.ts`
- **Contract & Pinout:** Explicit fan-out/splitter component (`{ results }`). Note: real concurrency comes from the ready-set batch scheduler (`<= 15` fibers), not from inserting `parallel` in series.
