---
type: jesl-capsule
id: 'jesl-lifecycle-packager-scanners'
tldr: 'Lifecycle kernels (idea-to-bible through ship), 3 packager emitters (tool/chain/skill with decodeDoc re-validation), and 5 EventBus scanners (PBA/PTA/LSP/audit/trace) run on the single Effect runtime.'
statement: 'Born lifecycle kernels under jesl/kernels/ (idea-to-bible, bible-to-spec, spec-to-kernels, kernels-to-code, verify, ship) compose on the same runProgram engine. Packager emitters (emitTool, emitChain, emitSkill) re-validate via decodeDoc before writing. EventBus scanners (pba, pta, lsp, audit, trace under jesl/scanners/) subscribe via forkDaemon + catchAllCause isolation so a scanner fault never aborts kernel execution.'
members: 'jesl-kernel-runtime, jesl-effect-isa-and-testing-laws, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/scanners/, Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/ARCHITECTURE.md:218-235'
anchor: 'Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/ARCHITECTURE.md:218-235'
---

# Lifecycle Kernels, Packager & EventBus Scanners

- **14 born kernels** in `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/kernels/` including `kernel-builder`, `autoresearch`, `scope-check`, `event-bus`, and lifecycle kernels (`idea-to-bible` → `ship`).
- **5 scanners** (`pba`, `pta`, `lsp`, `audit`, `trace`) isolated on one `EventBus` via `forkDaemon + catchAllCause`.
