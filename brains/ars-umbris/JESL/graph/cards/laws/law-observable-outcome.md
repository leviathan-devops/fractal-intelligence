---
type: jesl-law
id: 'LAW-0D'
tldr: 'Observable-Outcome Law: assert on disk journal rows, verifyChain === true, and artifact content — never spied internals or mocks.'
statement: 'ALWAYS assert on state readable outside the process: journal rows read back from disk, verifyChain returning true, written artifacts read back for content, and verdict fields in the run document. NEVER assert on spied internals, mocked returns, or call counts. MUST verify the journal chain in every script-test.'
tier: 'IMMUTABLE'
anchor: 'Bibles/JESL/KERNEL_TESTING_BIBLE.md:39-43'
---

# LAW-0D — The Observable-Outcome Law

> ALWAYS assert on state you can read from outside the process: journal rows read back from disk, verifyChain returning true, written artifacts read back for CONTENT.

Anchor: `Bibles/JESL/KERNEL_TESTING_BIBLE.md:39-43`
