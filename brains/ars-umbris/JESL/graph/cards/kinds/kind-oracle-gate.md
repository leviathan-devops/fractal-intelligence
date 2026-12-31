---
type: jesl-kind
id: 'oracle-gate'
family: 'deterministic'
footprint: 'ORCL-DIP'
evidence: 'oracle-gate.discharge'
caps: '["oracle:read"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/oracle-gate.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:39'
---

# `oracle-gate` (ORCL-DIP)

- **Family:** `deterministic` · **Required Caps:** `["oracle:read"]` · **Evidence Pattern:** `oracle-gate.discharge`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/oracle-gate.ts`
- **Contract & Pinout:** MPSE pre-registered oracle discharge gate: compares `actual` against oracle `expected` (exact integer / explicit epsilon / NaN->CONTRADICTED). Requires `oracle:read` cap. Note runtime vs token boundary: `[JESL ORACLE-MISSING]` is the frozen compile/LSP refusal token (`core/errors.ts:48`), whereas in live `nodes/oracle-gate.ts:40-48` missing `ruleId`/`expected` at invoke returns `verdict: "INCONCLUSIVE"` (`state: "MISSING_CONFIG"`). Fold note: assert `report.contradict == 0` (Erratum E4).
