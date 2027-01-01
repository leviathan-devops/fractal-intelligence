---
type: jesl-kind
id: 'file-io'
family: 'execution'
footprint: 'CONN-FS'
evidence: 'file-io.write'
caps: '["Fs"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/file-io.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:70'
---

# `file-io` (CONN-FS)

- **Family:** `execution` · **Required Caps:** `["Fs"]` · **Evidence Pattern:** `file-io.write`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/file-io.ts`
- **Contract & Pinout:** Reads/writes files strictly through `Fs` Context.Tag (`{ path, bytesWritten, bytes }`); zero direct `node:fs` in core/nodes.
