---
type: jesl-capsule
id: 'jesl-sdk-circuit-board-and-errata'
tldr: '@jesl/sdk provides fluent WorkflowDoc/KERNEL-SPEC builders, LSP diagnose/complete/hover, IR compile, and jesl-netlist-v1 ERC; Aether-Circuit-Board-Edition v1.0 ships the 13/13 AETHER-CB-REF board and records measured runtime Errata E1-E10.'
statement: 'jesl/sdk/{card,spec,compile,lsp,circuit,kinds}.ts is the EDA breadboard: spec()/gate()/pipeline()/prompt()/triplet()/sink()/trace() build valid cards; diagnose() runs in-process LSP diagnostics; compile() emits the 11-opcode IR and Effect source; netlist() builds jesl-netlist-v1 with ERC checks (openPins, cycles, unpowered). Aether-Circuit-Board-Edition-v1.0 (2026-11-04, 493/493 vitest, 13/13 bringup) proves AETHER-CB-REF (XK1 scope-check -> U7 mpse-discharge -> XK2 event-bus -> U8 gate -> U9 journal-sink) and codifies 10 measured runtime Errata E1-E10 as binding board-design rules until factory-patched.'
members: 'jesl-effect-compiler-and-ir, jesl-channel-physics-kcl, mpse-gate-and-wire, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/README.md:88-131, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/sdk/circuit.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/README.md:88-131'
---

# `@jesl/sdk`, Reference Board & Measured Errata E1–E10

| Erratum | Measured Runtime Behavior | Mandatory Design Rule |
|---|---|---|
| **E1** | Missing output key falls back to `{ok:1}` (`executor.ts:215`); FAIL still writes | Alias outputs on producers; never route from unemitted keys |
| **E2** | `gate` with empty asserts PASSes (`gate.ts:58`) | Always declare `>= 1` assert on check gates |
| **E3** | Deadline/stall exits loop with no run verdict (`executor.ts:145,156,232`) | Check every node exists in `results`; missing != PASS |
| **E4** | Bus carries 4 verdict states; MPSE returns 5 (`executor.ts:6`) | Explicitly assert `report.contradict == 0` downstream |
| **E5** | Flat global `via` namespace; last writer wins (`executor.ts:215`) | Every net MUST have a unique `via` name |
| **E6** | `journal-sink` returns PASS on any input (`journal-sink.ts`) | Never treat sink verdict as board verdict |
| **E7** | `workflow-machine` reads `cfg.vars` or net `vars` (`workflow-machine.ts:31-35`) | Feed nested kernels via `cfg.vars`; order with an edge |
| **E8** | Missing handle returns synthetic PASS `executor.invoke` (`executor.ts:190-191`) | Always compile with `compileCard` + `import "../nodes/index"` |
| **E9** | Unbound `math-eval` fallback returns `42` on unknown tags (`math-eval.ts:131-205`) | Bind `MathExprService` or restrict to fallback-supported tags |
| **E10** | `mpse-discharge` requires cap `"mpse:calibrate"`, unbound in `cli/handlers.ts` | Run MPSE boards programmatically with `"mpse:calibrate"` bound |

- **Footprint Mapping Note (`sdk/circuit.ts:4-14` vs `emit.ts:405-409` vs `01_JESL_LANGUAGE.md:63-102`):** `sdk/circuit.ts` explicitly maps 5 footprints (`gate`, `pipeline`, `prompt`, `triplet-writer`, `journal-sink`) and falls back to `FP-<KIND>` for the other 33; `emit.ts:405-409` maps 9; `01_JESL_LANGUAGE.md:63-102` (mirrored in `Bibles/Aether/JESL_BIBLE.md:731-770`) defines the canonical silicon footprint for all 38 kinds.
