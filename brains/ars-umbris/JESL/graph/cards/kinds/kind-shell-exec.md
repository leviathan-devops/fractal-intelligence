---
type: jesl-kind
id: 'shell-exec'
family: 'execution'
footprint: 'CONN-BENCH'
evidence: 'shell-exec.exec'
caps: '["Shell"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/shell-exec.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:67'
---

# `shell-exec` (CONN-BENCH)

- **Family:** `execution` · **Required Caps:** `["Shell"]` · **Evidence Pattern:** `shell-exec.exec`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/shell-exec.ts`
- **Contract & Pinout:** Executes host shell command via `Shell` Context.Tag with timeout and output cap; emits `{ stdout, stderr, exitCode, output }`.
