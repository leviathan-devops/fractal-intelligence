---
type: jesl-law
id: 'LAW-E1'
tldr: 'Zero host imports and zero raw Promises in core/ and nodes/; Effect.runPromise lives only at cli/main.ts.'
statement: 'core/ and nodes/ never import node:fs, fetch, Date.now, Math.random, or setTimeout, and never use async/await or Promise.allSettled. Every function returns Effect<A, E, R>. The driver Layer is the only boundary where host I/O lives, and cli/main.ts is the only Effect.runPromise edge.'
tier: 'IMMUTABLE'
anchor: 'Bibles/JESL/Effect/EFFECT_TS_KERNEL_PROGRAMMING_LIBRARY.md:102-128'
---

# LAW-E1 — Effect-Only Core & Zero Host Imports

> ZERO HOST IMPORTS IN CORE. `core/` and `nodes/` never import `node:fs`, `fetch`, `Date.now`, `Math.random`, or `setTimeout`. The driver Layer is the ONLY boundary where host I/O lives.

Anchor: `Bibles/JESL/Effect/EFFECT_TS_KERNEL_PROGRAMMING_LIBRARY.md:102-128`
