---
type: jesl-capsule
id: 'jesl-channel-physics-kcl'
tldr: 'KCL channel physics govern firing readiness, outbound writes (outputs[via] ?? default ?? {ok:1}, even on FAIL), seed-fuse vars merge, output aliasing, flat-net uniqueness (E5), and ready-set batch concurrency.'
statement: 'A node fires iff every inbound edge via name is in written (KCL readiness, seeded initially from ctx.vars + doc.vars). Ready nodes execute concurrently in batches up to maxNodesFiring=15 via Effect.forEach with Effect.exit allSettled isolation (real concurrency is ready-set batching, not the parallel node). Outbound writes evaluate outputs[e.via] ?? outputs.default ?? {ok:1} and STILL WRITE ON FAIL so downstream fixtures (at: nodeId) observe blown fuses instead of false CHANNEL-UNSET. Gates merge inbound = {...ctx.vars, ...inp.inbound} and must assert non-empty with matches ".+" (never ne "", because undefined !== "" passes). pipeline aliases output/result/context/evidence/architecture/seed; prompt aliases output/text/result/synth/confidence/model. Channel namespace is flat (Erratum E5): every net must have a unique via name.'
members: 'jesl-kernel-runtime, f-seed-ne-empty-trap, f-missing-output-aliases, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/executor.ts:84-229, Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/RUNTIME_ENGINEERING.md:34-70'
anchor: 'Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/RUNTIME_ENGINEERING.md:34-70'
---

# KCL Channel Physics, Seed Fuses & Output Aliases

- **Ready-Set Law:** No floating pins (`inbound[node] ⊆ written`). Independent branches sharing written inputs execute concurrently in the same Effect batch (`<= 15`).
- **FAIL Writes Outbound:** `core/executor.ts:213-221` writes outbound nets even after a node `FAIL` so downstream inspection sees the failed verdict.
- **Unique Net Law (E5):** Flat global `channelData` map keyed by `via` alone — two drivers on the same `via` overwrite last-writer-wins. Always give each net a unique `via`.
