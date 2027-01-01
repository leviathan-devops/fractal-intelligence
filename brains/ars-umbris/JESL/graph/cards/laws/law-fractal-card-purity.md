---
type: jesl-law
id: 'LAW-FRACTAL-CARD-PURITY'
tldr: 'Fractal floppy-disk-in-computer isolation across MPSE, JESL, JEV, and Aether layers'
statement: 'MPSE cards embed as typed math/oracle gates inside JESL WorkflowDoc cards; JESL cards feed the Effect-TS JESL Kernel (70-80% static runtime shell + 20-30% dynamic dataflow + embedded Aether nodes); JESL kernels emit typed artifacts and JEV/Warhead-V2 Judge Cards for System One (:8090 imajev-4b); LASME layers (Lexicon, Actor, State Machine, Engine) stay discrete and communicate strictly via typed JSON packets.'
tier: 'IMMUTABLE'
anchor: 'Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/ARCHITECTURE.md:34-64'
---

# LAW-FRACTAL-CARD-PURITY — Fractal Card Isolation

- **MPSE Card -> JESL Card**: backward-effect `MathExpr` / oracle gates plug into JESL cards (`math-eval`, `oracle-gate`, `mpse-discharge`).
- **JESL Card -> JESL Kernel**: structured JSON `WorkflowDoc` + `vars` event triggers the Effect-TS `runProgram` engine.
- **JESL Kernel -> JEV / System One Judge**: typed Warhead V2 Judge Cards (`noul`/`choice`/`score`, `<= 12,000` chars) enter `:8090 imajev-4b` for calibrated probabilities (`compose("weakest")`).
- **LASME Separation**: Lexicon flags (`no I/O`), State Machine permits (`no I/O`), Adapter fills `vars`, JESL Engine executes `runProgram`, Actor holds live `Scope`. Never merge layers.

Anchor: `Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/ARCHITECTURE.md:34-64`
