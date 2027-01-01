---
type: jesl-decision
id: 'D-09'
chosen: 'Effect-TS is the only execution kernel: NodeImpl.invoke returns Effect<NodeResult, JeslError, Caps>, caps are Context.Tags/Layers, durable nodes use Workflow + Activity, and [JESL ...] error tokens remain string-stable via Schema.TaggedError.'
rejected: 'Promise/allSettled runner alongside Effect, or rewriting PBA regex banks and R0-R17 AST engine in Effect.gen.'
why: 'A second async executor creates theatrical T0 authorization, split journals between PBA/PTA and JESL, and replay that re-pays LLM/Docker calls.'
cost: 'High — requires S1E-S8L slices and @effect/language-service diagnostics gate.'
anchor: 'Bibles/JESL/Effect/EFFECT_TS_KERNEL_PROGRAMMING_LIBRARY.md:11-52'
---

# D-09 — Effect-TS as the Single Execution Kernel

Chosen: `Effect<NodeResult, JeslError, Caps>` with `Context.Tag` Layers and `Workflow.make` for durable runs (`pause`, `ask-launcher`, `prompt`). Rejected: parallel Promise runner or rewriting PBA/AST engines in `Effect.gen`.
