---
type: jesl-failure
id: 'F-LLM-CALLMODEL'
symptom: 'TypeScript compile fails or driver Layer fails to bind Llm capability at runtime.'
cause: 'Driver implemented Llm.generate instead of core/caps.ts LlmService.callModel(req), or imported @effect/ai directly into kernel core.'
fix: 'Implement LlmService.callModel exclusively against core/caps.ts:20-22; keep kernel core free of @effect/ai (Law 8).'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/caps.ts:20-22'
---

# F-LLM-CALLMODEL — `Llm.generate` vs `LlmService.callModel` Pin Mismatch

Every generation node (`nodes/prompt.ts:176`) invokes `llm.callModel({ system, prompt, maxTokens, thinking })`. Drivers (`MockLlmLive`, `OpenCodeLive`, Aether backend) must bind `callModel` — never `generate`.
