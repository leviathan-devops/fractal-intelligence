---
type: jesl-decision
id: 'D-21'
chosen: 'The JSON graph stays the authoring surface and Effect hosts it — core modules as services, nodes as activities, caps as layers, the loop as Effect.forEach with per-item Exit.'
rejected: 'Rewriting the kernel in Effect idioms and abandoning the JSON surface.'
why: 'Abandoning JSON abandons machine-checkable authoring, the registry contract, and portability; the bind makes the informal guarantees mechanical while authors keep writing graphs.'
cost: 'High — the library contract breaks.'
anchor: 'Bibles/JESL/Effect/EFFECT_TS_KERNEL_PROGRAMMING_LIBRARY.md:29-40'
---

# D-21 — Effect as the typed host, not a rewrite

Chosen: typed host, JSON surface kept. Rejected: idiomatic-Effect rewrite abandoning the graph.

Why rejected: the bind exists to make informal guarantees mechanical, not to change what the kernel does — same JSON, same readiness law, same journal.
