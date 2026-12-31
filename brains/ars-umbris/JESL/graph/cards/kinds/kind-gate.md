---
type: jesl-kind
id: 'gate'
family: 'deterministic'
footprint: 'GATE-SOT23'
evidence: 'gate.assert'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/gate.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:38'
---

# `gate` (GATE-SOT23)

- **Family:** `deterministic` · **Required Caps:** `[]` · **Evidence Pattern:** `gate.assert`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/gate.ts`
- **Contract & Pinout:** Comparator/fuse: merges `{ ...ctx.vars, ...inp.inbound }`, evaluates `asserts[]` (`eq|ne|ge|le|contains|matches`). Empty asserts = seed switch (PASS, Erratum E2). Non-empty check MUST use `matches ".+"` (never `ne ""`). Emits `{ gate: true, ["gate." + id]: true }`.
