---
type: 'mpse-failure'
id: 'F001'
symptom: '20/24 tags compute undefined + expected-fallback PASS.'
cause: 'computeExprLocal folds 4 tags (oracle.ts:55-75); ?? expected (line 80).'
fix: 'Wave-A +6 folder branches or UNCOMPUTED refusal.'
prevention: 'Branch-coverage gate over _tag union.'
---
# F001

Symptom: 20/24 tags compute undefined + expected-fallback PASS.

Cause: computeExprLocal folds 4 tags (oracle.ts:55-75); ?? expected (line 80).

Fix: Wave-A +6 folder branches or UNCOMPUTED refusal.

Prevention: Branch-coverage gate over _tag union.

Links: [[two-dialect-doctrine]] [[wave-a-spec]]
