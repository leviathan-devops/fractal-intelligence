---
type: jesl-decision
id: 'D-07'
chosen: 'A node fires only when all inbound channels are ready, on bounded concurrency (15) with allSettled semantics, with per-node failure captured into its own journal row.'
rejected: 'Sequential topological order with fail-fast abort.'
why: 'Fail-fast aborts discard the evidence from healthy siblings and hide partial progress; readiness plus settled preserves every row.'
cost: 'Medium — throughput drops to N-times-T and partial failures become invisible.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/executor.ts:143-229'
---

# D-07 — Dataflow readiness is the only firing rule

Chosen: readiness-only firing, 15-wide, settled, per-row capture. Rejected: sequential fail-fast.

Why rejected: fail-fast discards sibling evidence; readiness firing preserves every row for the verdict rollup.
