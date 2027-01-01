---
type: 'mpse-mechanism'
slug: 'totality'
kind: 'mechanism'
quote: 'evalExpr switch lines 48-211: every input returns Checked ok/err.'
source: 'corpus/paragon/math/eval.ts:48-211'
mechanics: 'Depth guard returns DEPTH_EXCEEDED (not throw); temporal returns TEMPORAL_NOT_EVALUABLE; evalExprStrict throws only for escalation routing.'
links: '[[paragon-eval]] [[six-error-codes]] [[temporal-escalation]]'
---
# totality

evalExpr switch lines 48-211: every input returns Checked ok/err.

Depth guard returns DEPTH_EXCEEDED (not throw); temporal returns TEMPORAL_NOT_EVALUABLE; evalExprStrict throws only for escalation routing.

Links: [[paragon-eval]] [[six-error-codes]] [[temporal-escalation]]
