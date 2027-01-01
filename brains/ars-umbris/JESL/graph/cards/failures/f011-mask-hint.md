---
type: jesl-failure
id: 'F011'
symptom: 'A trained policy posts winning costs while emitting breaker-violating retries that the report scores as actions.'
cause: 'The mask was logged rather than enforced — policy output trusted, mask advisory — so illegal actions entered the trace with legal labels; the post-gate re-check and ship illegal gate existed but were bypassed in the hint configuration.'
fix: 'Enforce the mask at serve with forced open_breaker on illegal, re-check post-argmax, refuse mask-empty and non-finite to heuristic, demand illegal==0 at ship (D-13, HW-12).'
anchor: 'Bibles/Aether/JESL_BIBLE.md:898'
---

# F011 — Mask-as-hint letting illegals ship

Symptom: cheating policies promote on cost wins.

Root cause: hint-mask (advisory) instead of enforced mask plus post-gate cage.

Fix: enforced mask, forced open_breaker, post-gate re-check, ship illegal-zero.
