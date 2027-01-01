---
type: jesl-failure
id: 'F019'
symptom: 'A plan assigns work to the angel node, the pseudocode card, or the GM pin as if the machinery existed, and the assignee discovers no ABI, no implementation, and no compile target.'
cause: 'The promotion fault — reading a PROPOSED sentence without its fence and retelling it as EXISTING, compounded across handoffs until the qualifier drops.'
fix: 'Return the plan to the evidence ladder (ABI doc, node implementation, parity run, harness, naming) before scheduling dependent work.'
anchor: 'Bibles/Aether/JESL_BIBLE.md:898'
---

# F019 — Treating v2 doctrine as shipped (the promotion fault)

Symptom: dependent work scheduled on doctrine; implementation discovers no ABI, no node, no compile target.

Root cause: qualifiers drop by default in retelling — PROPOSED to likely to planned to shipped across three handoffs.

Fix: evidence ladder first (ABI, node, parity, harness, naming); handoffs quote fences, never summarize them (HW-18).
