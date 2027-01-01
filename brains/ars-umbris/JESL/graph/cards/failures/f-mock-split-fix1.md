---
type: jesl-failure
id: 'F-MOCK-SPLIT-FIX1'
symptom: 'Child workflows inside workflow-machine or CLI casts return synthetic PASS with pattern executor.invoke while real node implementations exist.'
cause: 'A CLI or nested-machine handler forked its own local kind map or inherited parent handles instead of resolving through getRegisteredImplSync after importing nodes/index.ts (Erratum E8).'
fix: 'Always import "../nodes/index" before compileCard/runProgram and resolve every kind exclusively through getRegisteredImplSync (FIX-1, D27). Proofs assert zero executor.invoke rows.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/workflow-machine.ts:69-86'
---

# F-MOCK-SPLIT-FIX1 — Registry Fork / Synthetic `executor.invoke` Lie

Symptom: `workflow-machine` or CLI runs print PASS with `pattern: "executor.invoke"` even for real or nonexistent kinds.
Cause: local kind map or missing `handle` falling through to `core/executor.ts:190-191`.
Fix: FIX-1 — single-source `getRegisteredImplSync` after `import "../nodes/index"`; proofs explicitly assert `no-invoke-lie`.
