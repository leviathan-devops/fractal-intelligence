---
type: jesl-capsule
id: 'mpse-gate-and-wire'
tldr: 'MPSE is backward-effect mathematical pseudocode embedded into JESL cards via math-eval (ALU-DIP), oracle-gate (ORCL-DIP), and mpse-discharge (MPSE-QFN) using a 24+6 MathExpr IR (card, subset, member, sum-aggr, prev, temporal).'
statement: 'MPSE embeds natively inside JESL cards as three node kinds (math-eval, oracle-gate, mpse-discharge) enforcing D1-D9 anti-derailment invariants over typed MathExpr ASTs (depth limit 256, domain 10000) plus the 6 Wave-A IR extensions (card, subset, member, sum-aggr, prev, temporal eventually/globally/until). mpse/oracle.ts dischargeInternal enforces exact integer equality, explicit epsilon for floats, and loud CONTRADICTED on NaN/Inf/type errors (never coerced to false). Because the executor bus carries 4 verdict states while MPSE discharge returns 5 states (Erratum E4), downstream check gates must assert report.contradict == 0 explicitly. Node-level and reference-board embedding (XK1 -> U7 mpse-discharge -> XK2 -> U8) are BUILT; automated cross-kernel oracle streaming without hand-carrying remains BLUEPRINTED.'
members: 'jesl-fractal-card-architecture, d22-mpse-first, Bibles/JESL/MPSE_IR_EXTENSION_MATH_SPEC.md, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/mpse/oracle.ts, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/board/reference-board.json'
anchor: 'Bibles/JESL/MPSE_IR_EXTENSION_MATH_SPEC.md:10-220'
---

# MPSE Backward-Effect Gates & IR Wiring

- **Backward-effect programming**: while `if/for/while` express forward effect control, MPSE cards express backward-looking mathematical logic gates (`card`, `subset`, `member`, `sum-aggr`, `prev`, `eventually`/`globally`/`until`) that mechanically reject illegal states or noise before downstream effects fire.
- **3 Registry Sockets**: `math-eval` (ALU-DIP, `nodes/math-eval.ts`), `oracle-gate` (ORCL-DIP, `caps: ["oracle:read"]`), `mpse-discharge` (MPSE-QFN, `caps: ["mpse:calibrate"]`, Erratum E10).
- **Errata E4 & E9**: assert `report.contradict == 0` on downstream `gate` (`board/reference-board.json:180-200`); bind `MathExprService` or use supported fallback tags (`math-eval.ts:131-205`).
- **Verbatim `math-eval` `MathExpr` AST (`_tag` discriminated union, `board/reference-board.json:27-53`):**
  ```json
  { "id": "scope", "type": "math-eval", "config": { "env": { "outputs": ["a.ts"], "authorized": ["a.ts","b.ts"] }, "expr": { "_tag": "subset", "left": { "_tag": "var", "name": "outputs" }, "right": { "_tag": "var", "name": "authorized" } } } }
  ```
- **Verbatim `mpse-discharge` `config.cards[]` (`board/reference-board.json:110-120`):**
  ```json
  { "id": "U7", "type": "mpse-discharge", "config": { "cards": [{ "id": "OR-K1", "expected": "PASS" }] } }
  ```
