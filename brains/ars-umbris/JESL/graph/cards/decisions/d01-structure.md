---
type: jesl-decision
id: 'D-01'
chosen: 'The machine owns the WorkflowDoc structure including NodeEnvelope plus EdgeDecl plus meta tier plus vars; the author fills nodes, edges, vars data only.'
rejected: 'Free-form prose cards where the author invents fields and the pipeline interprets them.'
why: 'Prose cannot become a kernel directory — the emitter reads nodes and edges, not paragraphs; free-form cards validate as prose and fail at emission.'
cost: 'High — every audit, every receipt, and the fab itself assume the fixed schema.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/schema.ts:42-55'
---

# D-01 — Structure is the machine's, data is the author's

Chosen: fixed WorkflowDoc schema, author fills data. Rejected: free-form prose cards.

Why rejected: the emitter reads structure, not paragraphs; prose orders validate as prose and die at emission.
