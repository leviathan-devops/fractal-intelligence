---
type: jesl-kind
id: 'mpse-discharge'
family: 'decision'
footprint: 'MPSE-QFN'
evidence: 'mpse-discharge.calibrate'
caps: '["mpse:calibrate"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/mpse-discharge.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:64'
---

# `mpse-discharge` (MPSE-QFN)

- **Family:** `decision` · **Required Caps:** `["mpse:calibrate"]` · **Evidence Pattern:** `mpse-discharge.calibrate`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/mpse-discharge.ts`
- **Contract & Pinout:** Runs full MPSE calibrate/discharge pipeline over `cards[]`; emits `{ cards, report: { pass, excluded, fail, contradict, total, rows } }`. Erratum E10: requires cap `mpse:calibrate` (unbound in `cli/handlers.ts` — bind programmatically via `toRunContext`). Assert `report.contradict == 0` (Erratum E4).
