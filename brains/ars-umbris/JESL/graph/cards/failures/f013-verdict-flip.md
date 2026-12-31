---
type: jesl-failure
id: 'F013'
symptom: 'A slice flips from LOSS to WIN after a serve or bridge edit with no retraining.'
cause: 'The edit changed the comparison rather than the policy — a threshold tweak, a cost-term drop, a mask relaxation — so the ship rule measures the hack rather than the learning.'
fix: 'Revert the serve-side edit, keep the honest loss, propose the environment-side fix (route shaping, batch cap-pressure, repair supervision) as a fork-train-bridge cycle (D-18, HW-15).'
anchor: 'Bibles/Aether/JESL_BIBLE.md:898'
---

# F013 — Serve-side verdict flip turning a loss into a win

Symptom: flipped verdict with no retraining ships as progress.

Root cause: comparison edited, not the policy — the ship comparison measures the hack.

Fix: honest losses kept as losses; env-side proposals only; serve/bridge flips out of scope by record.
