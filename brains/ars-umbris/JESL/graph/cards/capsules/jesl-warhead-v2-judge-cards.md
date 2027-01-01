---
type: jesl-capsule
id: 'jesl-warhead-v2-judge-cards'
tldr: 'Warhead V2 expresses laws as executable JESL Judge Cards (JSON state_template + noul/choice/score questions + calibrated thresholds + enforcement + few_shot) dispatched in 3-batch pyramids to System One (:8090 imajev-4b).'
statement: 'A V2 Warhead is a self-contained JESL Judge Card JSON object {id, name, state_template (<=12,000 chars / ~3,000 tokens within imajev-4b 4,096-token cap), questions: {key: {type: "noul"|"choice"|"score", instructions, criteria?}}, thresholds: {key: {act, flag, derivation}}, enforcement: {key: {act, flag}}, few_shot: {violation, benign}}. Questions obey the Question-Sharpness and Self-Containment laws (concrete single-claim predicates answerable from state alone, default to noul). Cards run in a 3-Batch Pyramid (Batch 1 broad gate -> Batch 2 targeted confirm only if flagged -> Batch 3 rare deep check) via POST /v1/systemone (:8090 imajev-4b); pure code enforces calibrated thresholds derived from labeled control corpora (stored in GEK/jesl-cards/ rolodex).'
members: 'jesl-jev-system-one-gate, jesl-fractal-card-architecture, $HOME/.gemini/config/skills/warhead-writing-v2/SKILL.md, Thanatos-wt/reports/JEV_JUDGE_SHOWME.md'
anchor: 'Thanatos-wt/reports/JEV_JUDGE_SHOWME.md:48-215'
---

# Warhead V2 — Executable JESL Judge Cards on System One (`:8090`)

- **V1 vs V2:** V1 prose warheads are requests in the system prompt; V2 JESL judge cards are mechanical gates returning calibrated probabilities (`noul` binary default, `choice` `<=255` options, `score` calibrated levels).
- **State Budget Law:** `<= 12,000` chars (`4,096` token model cap). Assembly priority: (1) verbatim law extract, (2) marked diff `>>> <<<`, (3) commit/turn text, (4) disk evidence rows, (5) few-shot violation/benign (`<= 200` chars each). Overflow → `GEK_CARD_OVERSIZE`.
- **Composition Law (`reason.ts:66`):** `compose("weakest")` takes `min` of failed clauses (never average) → `ALLOW | DENY | ESCALATE`.
- **Exact `:8090/v1/systemone` Wire Protocol (`JEV_JUDGE_SHOWME.md:62-69`):**
  - Request: `{ "state": "<=12,000 chars>", "questions": { "<id>": { "type": "noul"|"choice"|"score", "instructions": "...", "criteria": ... } } }`
  - Response: `{ "answers": { "<id>": { "noul"|"choice"|"score": ..., "probabilities"?: {...} } }, "usage": {...} }` (1 forward pass, `n_predict: 1`, `temperature: 0.0`).
