---
type: jesl-kind
id: 'python-exec'
family: 'execution'
footprint: 'CONN-PY'
evidence: 'python-exec.exec'
caps: '["Shell"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/python-exec.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:68'
---

# `python-exec` (CONN-PY)

- **Family:** `execution` · **Required Caps:** `["Shell"]` · **Evidence Pattern:** `python-exec.exec`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/python-exec.ts`
- **Contract & Pinout:** Foreign Python execution socket via `Shell` cap (`{ stdout, stderr, exitCode, output }`). Law 4: python-exec is a foreign node, NEVER a second JESL kernel or proof runner.
