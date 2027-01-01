---
type: jesl-decision
id: 'D-10'
chosen: 'Caps as Context Tags bound to driver Layers, so the same graph runs under CliLive, TestLive, OpenCodeLive, or SessionLive with identical semantics and different effects.'
rejected: 'Environment globals with per-call-site branching on NODE_ENV or equivalent.'
why: 'Globals leak across tests, hide unbound effects until runtime, and make headless testing a rewrite rather than a rebinding.'
cost: 'High — every driver plus the test clock plus pause-resume assumes the layer bind.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/caps.ts:31-133'
---

# D-10 — Capability tags bound to driver layers

Chosen: caps-as-Tags, drivers-as-Layers, per-cast binding. Rejected: env globals with call-site branching.

Why rejected: ambient authority is untestable and unportable; the CAP-UNBOUND path with zero artifacts proves the bound path fails loud.
