---
type: jesl-kind
id: 'prompt'
family: 'generation'
footprint: 'IC-GEN-QFN'
evidence: 'prompt.call-model'
caps: '["Llm"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/prompt.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:71'
---

# `prompt` (IC-GEN-QFN)

- **Family:** `generation` · **Required Caps:** `["Llm"]` · **Evidence Pattern:** `prompt.call-model`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/prompt.ts`
- **Contract & Pinout:** Bracketed generation IC (`tier 2` mandatory; `tier 1` fires `[JESL TIER-VIOLATION]`). Mode `llm` calls `LlmService.callModel` (never `generate`), enforces `bracket.contract` with `repair.max = 2` and `confidenceFloor` (default `0.55` -> `INCONCLUSIVE`), and emits aliased `{ output, text, result, synth, confidence, model }` (Delta D-1). Mode `template` interpolates `${var}` without `Llm`.
