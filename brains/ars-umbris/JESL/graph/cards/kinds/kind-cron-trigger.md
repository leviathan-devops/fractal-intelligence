---
type: jesl-kind
id: 'cron-trigger'
family: 'deterministic'
footprint: 'CLK-OSC'
evidence: 'cron-trigger'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/cron-trigger.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:51'
---

# `cron-trigger` (CLK-OSC)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `cron-trigger`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/cron-trigger.ts`
- **Contract & Pinout:** Schedule/Clock-driven trigger emitting `{ firedAt, elapsed }` via Effect `Clock` (never raw `setTimeout`).
