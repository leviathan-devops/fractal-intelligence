---
type: jesl-kind
id: 'circuit-breaker'
family: 'deterministic'
footprint: 'BRK-DIN'
evidence: 'circuit-breaker'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/circuit-breaker.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:40'
---

# `circuit-breaker` (BRK-DIN)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `circuit-breaker`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/circuit-breaker.ts`
- **Contract & Pinout:** Tracks consecutive failures; trips `CLOSED -> OPEN` after threshold (default 3) until cooldown timeout. Emits `{ state, failures }`.
