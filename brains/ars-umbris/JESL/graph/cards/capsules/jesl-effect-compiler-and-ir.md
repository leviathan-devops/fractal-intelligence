---
type: jesl-capsule
id: 'jesl-effect-compiler-and-ir'
tldr: 'The real JESL Compiler is core/compiler.ts compileCard (construction != execution -> CompiledProgram) plus @jesl/sdk/compile (11-opcode IR listing + emitEffectSource calling compileCard + runProgram).'
statement: 'core/compiler.ts compileCard(raw, opts) runs 5 pure stages — decodeDoc (Effect Schema WorkflowDoc), validateDoc (unique ids, registry isKnownKind, valid edge endpoints, Kahn acyclic check, tier-1 generation ban), checkUnbracketed (tier-2 generation requires bracket.contract), buildHandles (single-source getRegisteredImplSync FIX-1), and budget/vars assembly — returning a CompiledProgram value {doc, handles, capsRequirements, r, budget, runId, vars} with zero execution. toRunContext(program, boundCaps) lifts it without running. sdk/compile.ts produces an 11-opcode IR listing (Decode, Validate, BindHandle, RequireCap, WriteVar, Schedule, Invoke, WriteNet, Journal, BracketCheck, Halt) and emitEffectSource() emits Effect TypeScript that imports compileCard + runProgram (never a second trampoline).'
members: 'jesl-kernel-runtime, d06-construction, f-mock-split-fix1, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/compiler.ts, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/sdk/compile.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/compiler.ts:88-133'
---

# Real Effect-TS JESL Compiler (`compileCard`) & 11-Opcode IR

- **Construction ≠ Execution (Law 2):** `compileCard` and `toRunContext` execute zero nodes and write zero files. Only `runProgram` powers the `FiberRuntime`.
- **11 IR Opcodes (`sdk/compile.ts:13-24`):** `Decode`, `Validate`, `BindHandle`, `RequireCap`, `WriteVar`, `Schedule`, `Invoke`, `WriteNet`, `Journal`, `BracketCheck`, `Halt`.
- **Anti-Trampoline Rule:** `emitEffectSource` (`sdk/compile.ts:90-115`) prints TypeScript importing `compileCard` + `toRunContext` + `runProgram` + `import "../nodes/index"`.
