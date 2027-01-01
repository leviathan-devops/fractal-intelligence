---
type: jesl-failure
id: 'F022'
symptom: 'A node with no registered kind (e.g. subagent-dispatch stub) returns PASS despite no real implementation, masking the gap.'
cause: 'Synthetic PASS for missing handles — the kind is admitted (registry row exists) but the live path is unbuilt, and the verdict claims success.'
fix: 'Verify every kind has a live implementation before runProgram fires; the isStubImpl sniff at core/registry.ts:94-102 flags stub-only kinds at authoring time.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/executor.ts:190-191'
---

# F022 — Synthetic PASS for missing handles

Symptom: an unbuilt kind casts green.

Root cause: the 38th-kind state — row admitted, live path BLUEPRINTED, verdict PASS anyway.

Fix: live-impl verification before runProgram; isStubImpl TODO-sniff at registry:94-102 (F026 discloses its fragility: minimally-reworded stubs evade the source sniff; augment with contract-level verification).
