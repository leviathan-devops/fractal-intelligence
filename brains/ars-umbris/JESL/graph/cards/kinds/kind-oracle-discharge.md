---
type: jesl-kind
id: 'oracle-discharge'
family: 'decision'
footprint: 'DCHG-SOT'
evidence: 'oracle-discharge.discharge'
caps: '["oracle:read"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/oracle-discharge.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:60'
---

# `oracle-discharge` (DCHG-SOT)

- **Family:** `decision` · **Required Caps:** `["oracle:read"]` · **Evidence Pattern:** `oracle-discharge.discharge`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/oracle-discharge.ts`
- **Contract & Pinout:** Executes full MPSE oracle discharge matrix (`mpse/oracle.ts`); returns `{ ruleId, expected, actual, dischargeResult }` with `CONTRADICTED` on NaN/mismatch. Requires `oracle:read` cap.
