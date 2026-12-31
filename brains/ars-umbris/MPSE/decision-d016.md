---
type: 'mpse-decision'
id: 'D016'
chosen: 'Strict booleans: and/or evaluate both sides always.'
rejected: 'JS-style short-circuit.'
why: 'Short-circuit hides right-side errors as UNVERIFIED-hiding.'
cost: 'MEDIUM — tests pin strictness.'
---
# D016

Chosen: Strict booleans: and/or evaluate both sides always.

Rejected: JS-style short-circuit.

Why: Short-circuit hides right-side errors as UNVERIFIED-hiding.

Cost of reversal: MEDIUM — tests pin strictness.

Links: [[two-dialect-doctrine]] [[wave-a-spec]]
