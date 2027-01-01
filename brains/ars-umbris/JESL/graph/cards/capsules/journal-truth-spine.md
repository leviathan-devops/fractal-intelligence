---
type: jesl-capsule
id: 'journal-truth-spine'
tldr: 'Canonical rows, self hash, genesis-or-prior link, timestamp excluded, verifyChain recomputes every self and link.'
statement: 'JournalRow {seq, ts, run, node, kind, verdict, evidence{pattern,state,anchor}, source, prev, self}. canonicalSerialize sorts keys and skips self (and ts); computeSelf hashes canonical-plus-NUL-plus-prev. verifyChain returns true only when every self and every link recomputes. ts excluded so replays at different wall times still verify.'
members: 'core/journal.ts:35-48, core/journal.ts:101-138, core/journal.ts:205-230'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/journal.ts:35'
---

# Journal: the truth spine

Rows exist only where nodes fired; prose exists wherever text was generated. The chain is the proof; prose is the rumor.
