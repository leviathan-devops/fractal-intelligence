---
type: jesl-capsule
id: 'jesl-master-kernel-fab-mk3'
tldr: 'Master Kernel MK-3 is an 8-node recursive JESL fab (seed -> emit -> tsc-gate -> validate -> prove -> assert-sub -> receipt -> sink) that compiles KERNEL-SPEC cards into proven born kernel directories on the same runProgram.'
statement: 'kernels/kernel-builder/emit.ts runs AUDIT 1-3 (validateBlueprint: 24 plain exit-2 codes BLUEPRINT_*/DRIVER_*/KIND_TIER_MISMATCH, NEVER a 9th [JESL ...] token, ZERO files written on hostile emit) and manufactures kernels/<name>/{workflow.json, schema.ts, driver.ts, proof.ts, SKILL.md, fixtures/*.vars.json, circuit.json, effect-program.ts, aether-machine.ts}, printing ONLY WorkflowDoc JSON to stdout. The MK-3 8-node fab workflow then runs AUDIT 4: 4a tsc-gate (bunx tsc --noEmit), 4b validate (workflow-machine workflowKey:"stdout" recursing in-process via FIX-1 registry handles), and 4c prove (generated proof.ts). Measured: 42/42 Master Kernel proof, 16/16 born Autoresearch proof, 4/4 scope-check & event-bus proofs. Note: gen-2 factory CLI (cli/factory.ts:470-492) still has defect F000 BORN_UNPROVEN (seals before auditor runs).'
members: 'packets-two-languages, f000-born-unproven, f-mock-split-fix1, Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/docs/JESL_AUTHORITATIVE_RUNTIME_BIBLE.md:56-168, Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/OPERATORS_MANUAL.md:202-288'
anchor: 'Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/docs/JESL_AUTHORITATIVE_RUNTIME_BIBLE.md:56-168'
---

# Master Kernel Fab (MK-3 — 8-Node Recursive Manufacturing)

- **Frozen 8-Node Roster:** `seed` (gate) → `emit` (shell-exec) → `tsc-gate` (shell-exec) → `validate` (workflow-machine, FIX-1) → `prove` (shell-exec) → `assert-sub` (gate: `verdict==PASS ∧ exitCode==0`) → `receipt` (triplet-writer `master-kernel.built`) → `sink` (journal-sink).
- **One Runtime (Law 3):** The fab is NOT a second interpreter; `validate` casts the born child on the exact same `runProgram` + `getRegisteredImplSync` registry.
