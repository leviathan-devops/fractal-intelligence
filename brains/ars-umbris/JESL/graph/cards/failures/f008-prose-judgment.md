---
type: jesl-failure
id: 'F008'
symptom: 'A run with fluent prose output passes review while its journal fails verification.'
cause: 'Judging the rumor instead of the truth — prose instead of rows — so tampered or incomplete evidence passes human review that verifyChain would have failed mechanically.'
fix: 'Run verifyChain first and refuse the run on verified:false regardless of prose quality (HW-08: assert rows, never prose).'
anchor: 'Bibles/Aether/JESL_BIBLE.md:253-255'
---

# F008 — Corrupted journal accepted on prose

Symptom: beautiful prose, failed chain, passed review.

Root cause: prose judged instead of rows; tampered rows verify false regardless of prose quality.

Fix: verifyChain-first; rows exist only where nodes fired, prose exists wherever text was generated — bind assertions to the stronger truth condition.
