---
type: 'mpse-failure'
id: 'F002'
symptom: 'Merged temporal never evaluates.'
cause: 'Single temporal tag, no per-op eval, no batch history.'
fix: 'Wave-A split + priorBatches + lookupPrior/batchTrace.'
prevention: 'Temporal battery (empty-trace, first-batch, until-vacuity).'
---
# F002

Symptom: Merged temporal never evaluates.

Cause: Single temporal tag, no per-op eval, no batch history.

Fix: Wave-A split + priorBatches + lookupPrior/batchTrace.

Prevention: Temporal battery (empty-trace, first-batch, until-vacuity).

Links: [[two-dialect-doctrine]] [[wave-a-spec]]
