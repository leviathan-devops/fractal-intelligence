---
type: jesl-capsule
id: 'jesl-jev-system-one-gate'
tldr: 'Deterministic zero-LLM admission gates fire exit 2 with zero model calls; JEV System One (:8090 imajev-4b) evaluates typed JESL Judge Cards (Warhead V2) in one batched pass and pure code decides via compose("weakest").'
statement: 'Admission codes (8 frozen [JESL ...] tokens and emit.ts BLUEPRINT_* codes) are 100% deterministic with zero LLM/model calls. Outside deterministic admission, JEV System One (POST http://127.0.0.1:8090/v1/systemone, imajev-4b, n_predict:1, temperature:0.0, 4,096-token limit) evaluates typed JESL Judge Cards (Warhead V2) carrying noul/choice/score predicates with positive/negative calibration controls in ONE batched request; pure code composes answers via weakest-clause min (never average) and applies calibrated policy ladders (ALLOW/DENY/ESCALATE or ACT/FLAG/NOOP).'
members: 'jesl-warhead-v2-judge-cards, jesl-fractal-card-architecture, d02-refuse-first, Bibles/Aether/JESL_BIBLE.md:975, Thanatos-wt/reports/JEV_JUDGE_SHOWME.md:16-75'
anchor: 'Thanatos-wt/reports/JEV_JUDGE_SHOWME.md:16-75'
---

# JEV System One Gate Integration

- **Zero-LLM Admission Rail**: `[JESL UNKNOWN-NODE]`, `[JESL CYCLE]`, `[JESL TIER-VIOLATION]`, `[JESL UNBRACKETED-GENERATION]`, `[JESL CAP-UNBOUND]`, `[JESL ORACLE-MISSING]` fire deterministically (exit `2`, zero files).
- **3-Layer JEV Machine**: **L1** disk-built state (`<= 12,000` chars, zero agent prose) → **L2** 1 batched POST `:8090/v1/systemone` returning calibrated probabilities → **L3** pure code `compose("weakest")` (minimum clause, never average) mapping to verdict.
