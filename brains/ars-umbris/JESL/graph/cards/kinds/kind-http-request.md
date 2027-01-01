---
type: jesl-kind
id: 'http-request'
family: 'execution'
footprint: 'CONN-ETH'
evidence: 'http-request.fetch'
caps: '["Http"]'
impl: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/http-request.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/registry.ts:69'
---

# `http-request` (CONN-ETH)

- **Family:** `execution` · **Required Caps:** `["Http"]` · **Evidence Pattern:** `http-request.fetch`
- **Implementation:** `Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/http-request.ts`
- **Contract & Pinout:** Performs HTTP request via `Http` Context.Tag (e.g., batched `POST :8090/v1/systemone` JEV calls); emits `{ status, body }`.
