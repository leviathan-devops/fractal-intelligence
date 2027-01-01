---
type: jesl-kind
id: 'retry-chain'
family: 'deterministic'
footprint: 'L-0805'
evidence: 'retry-chain'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/retry-chain.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:48'
---

# `retry-chain` (L-0805)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `retry-chain`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/retry-chain.ts`
- **Contract & Pinout:** Bounded retry inductor wrapping an operation; emits `{ result, attempts }`. Pair with `fallback-chain` flyback diode.
