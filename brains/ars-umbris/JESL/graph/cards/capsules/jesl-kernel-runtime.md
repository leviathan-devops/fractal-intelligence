---
type: jesl-capsule
id: 'jesl-kernel-runtime'
tldr: 'JESL is an Effect-TS 3.22 dataflow kernel: core/ compiles WorkflowDoc cards via compileCard, schedules ready batches on Effect fibers (cap 15, allSettled), enforces Context.Tag cap rails, and hash-chains every invoke+verdict row to the journal.'
statement: 'core/ comprises 11 modules (schema, compiler, executor, registry, errors, journal, caps, channels, graph, bus, evidence). compileCard(raw, opts) produces a pure CompiledProgram value (nothing runs). runProgram(doc, ctx) builds inbound/outbound maps from edges, seeds written channels from vars, loops over ready topological batches (Effect.forEach concurrency 15, Effect.exit sibling isolation), pre-flights requiredCaps against boundCaps ([JESL CAP-UNBOUND] fails whole run with zero invoke rows), journals pre-invoke and verdict rows (self = hash(canonical(row-minus-self,ts) + "\0" + prev) from "genesis"), and writes outbound channels (outputs[via] ?? outputs.default ?? {ok:1}). Effect.runPromise lives only at the driver edge (cli/main.ts or proof.ts).'
members: 'jesl-effect-compiler-and-ir, jesl-channel-physics-kcl, d09-effect-kernel, law-effect-only-core, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/executor.ts, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/compiler.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/executor.ts:82-234'
---

# JESL Kernel Runtime (`@jesl/kernel`, Effect `^3.22.1`)

- **Authoring surface**: `$schema: "trident-workflow-v1"`, `meta.tier` (`1` forbids generation; `2` requires `bracket`), `nodes`, `edges`, `vars`.
- **Execution model**: topological dataflow ready-set clock (`maxNodesFiring: 15`, `deadlineMs: 600_000`), NOT a sequential list walker.
- **Exit codes**: `0` PASS, `1` FAIL/INCONCLUSIVE, `2` REFUSAL (one of the 8 frozen `[JESL ...]` tokens).
- **Constants**: concurrency cap `15`, `MathExpr` depth `256`, domain `10000`, `workflow-machine` `MAX_DEPTH` `3`, `repair.max` `2`, `confidenceFloor` `0.55`.
