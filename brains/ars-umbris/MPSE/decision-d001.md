---
type: 'mpse-decision'
id: 'D001'
chosen: 'Strict parse boundary via Effect (empty/trailing refuse, 256/10000).'
rejected: 'Lenient parse with partial AST + warnings.'
why: 'Lenient ASTs flow into the partial folder and become expected-fallbacks.'
cost: 'HIGH — every card author depends on parse errors.'
---
# D001

Chosen: Strict parse boundary via Effect (empty/trailing refuse, 256/10000).

Rejected: Lenient parse with partial AST + warnings.

Why: Lenient ASTs flow into the partial folder and become expected-fallbacks.

Cost of reversal: HIGH — every card author depends on parse errors.

Links: [[two-dialect-doctrine]] [[wave-a-spec]]
