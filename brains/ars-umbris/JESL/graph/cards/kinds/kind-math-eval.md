---
type: jesl-kind
id: 'math-eval'
family: 'decision'
footprint: 'ALU-DIP'
evidence: 'math-eval'
caps: '[]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/math-eval.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:59'
---

# `math-eval` (ALU-DIP)

- **Family:** `decision` · **Required Caps:** `[]` · **Evidence Pattern:** `math-eval`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/math-eval.ts`
- **Contract & Pinout:** MPSE ALU evaluating typed `MathExpr` ASTs (`24+6` ops incl. `card, subset, member, sum-aggr, prev, temporal`; depth 256, domain 10000). Loud fail on type mismatch. Erratum E9: bind `MathExprService` or stick to fallback-handled tags (unhandled tags return `42`).
