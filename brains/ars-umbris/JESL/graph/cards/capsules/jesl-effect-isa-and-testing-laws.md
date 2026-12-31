---
type: jesl-capsule
id: 'jesl-effect-isa-and-testing-laws'
tldr: 'Effect-TS 3.22.1 is the sole kernel ISA (never the card authoring language): Effect<A,E,R>, single Effect.runPromise driver edge, ClockTag determinism, forkDaemon+catchAllCause scanners, and vitest-only runner.'
statement: 'Product workflows are authored in JSON (WorkflowDoc), NEVER Effect.gen; Effect-TS implements node kinds and capability Layers only. Illegal inside core/, nodes/, and scanners/: node:fs, node:child_process, global fetch, Date.now, Math.random, setTimeout, raw Promise, Effect.runPromise. All world I/O enters through Context.Tag Layers; Clock.currentTimeMillis enables deterministic TestClock tests; Cause preserves Fail vs Die vs Interrupt (defects map to INCONCLUSIVE, never PASS); EventBus observers isolate via forkDaemon + catchAllCause. Test runner is exclusively npx vitest run (@effect/vitest fails under bun test); Effect pin stays at ^3.22.1.'
members: 'law-effect-only-core, jesl-testing-doctrine, d09-effect-kernel, d21-effect-host, Bibles/JESL/Effect/EFFECT_TS_KERNEL_PROGRAMMING_LIBRARY.md'
anchor: 'Bibles/JESL/Effect/EFFECT_TS_KERNEL_PROGRAMMING_LIBRARY.md:18-149'
---

# Effect-TS 3.22 Kernel ISA & Purity Laws

- **3 Sentences:** (1) `Effect<A,E,R>` is a value — construction ≠ execution. (2) `A` = `NodeResult`, `E` = `JeslError` (`Schema.TaggedError`), `R` = `Context.Tag` capability table. (3) World I/O lives only behind `Context.Tag` Layers; `Effect.runPromise` lives ONLY at the CLI/proof edge.
- **Observer Isolation:** Scanners run under `forkDaemon` + `catchAllCause` so observer errors never crash hooks or kernel batches.
