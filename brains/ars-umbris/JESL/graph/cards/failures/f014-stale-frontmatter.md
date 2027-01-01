---
type: jesl-failure
id: 'F014'
symptom: 'A manifest or bible header states a line count that the file does not have, and downstream tooling sizes work from the stale number.'
cause: 'Front-matter is edited by hand while the file grows by generation — the header freezes at an old count (documented 989L stale against 1595L actual) while nobody re-runs the measure.'
fix: 'Run wc -l on the build host and record the measured output (HW-14: trust wc -l, never the header).'
anchor: 'Bibles/Aether/JESL_BIBLE.md:898'
---

# F014 — Stale front-matter trusted over wc -l

Symptom: tooling sizes work from a stale header count.

Root cause: hand-edited headers freeze while files grow by generation.

Fix: measure with wc -l on the build host; record measured output, never quote front-matter.
