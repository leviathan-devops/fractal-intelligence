---
type: 'mpse-decision'
id: 'D014'
chosen: 'Closed kind-union + tsc-exhaustive firewall in Paragon.'
rejected: 'Open stringly-typed operators.'
why: 'Open operators admit arbitrary-eval breach; exhaustiveness makes omission compile error.'
cost: 'HIGH — MNI-1 class returns if opened.'
---
# D014

Chosen: Closed kind-union + tsc-exhaustive firewall in Paragon.

Rejected: Open stringly-typed operators.

Why: Open operators admit arbitrary-eval breach; exhaustiveness makes omission compile error.

Cost of reversal: HIGH — MNI-1 class returns if opened.

Links: [[two-dialect-doctrine]] [[wave-a-spec]]
