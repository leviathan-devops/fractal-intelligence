---
type: jesl-kind
id: 'claim-gate'
family: 'decision'
footprint: 'LOCK-DIP'
evidence: 'claim-gate'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/claim-gate.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:61'
---

# `claim-gate` (LOCK-DIP)

- **Family:** `decision` · **Required Caps:** `[]` · **Evidence Pattern:** `claim-gate`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/claim-gate.ts`
- **Contract & Pinout:** Requires a claim subject backed by a fresh `source_change` (`EVIDENCED` vs `UNEVIDENCED`); refuses unsupported claims.
