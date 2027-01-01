---
type: jesl-decision
id: 'D-16'
chosen: 'Gate plus shell-exec plus journal-sink only, at tier one, with no generation and no new kind, piping serve or parse-serve through a shell cap into an exit-code gate into the sink.'
rejected: 'A custom slice kind with bespoke semantics.'
why: 'A novel kind assumes a kernel feature that does not exist and forks the registry for one consumer; the wrap meta states no new kind precisely to prove slices deploy on the shipped kernel.'
cost: 'Medium — every slice wrap would need a kernel change to deploy.'
anchor: 'Bibles/Aether/JESL_BIBLE.md:285-288'
---

# D-16 — Existing kinds only for the slice wrap

Chosen: gate+shell-exec+sink at tier 1, schema trident-workflow-v1, no new kind. Rejected: custom slice kinds.

Why rejected: novel kinds fork the registry for one consumer; FIX-1 exists to kill exactly this fork.
