---
type: 'mpse-mechanism'
slug: 'batch-trace'
kind: 'mechanism'
quote: 'runProgram batches B1..Bn; idempotency docHash:hashSeed; rows replayable.'
source: 'corpus/hik/workflow/jesl-run.ts:19-64'
mechanics: 'The executor already holds batch results; Wave A only EXPOSES them as priorBatches (+20) for prev/temporal.'
links: '[[hik-jesl-run]] [[prev-temporal]]'
---
# batch-trace

runProgram batches B1..Bn; idempotency docHash:hashSeed; rows replayable.

The executor already holds batch results; Wave A only EXPOSES them as priorBatches (+20) for prev/temporal.

Links: [[hik-jesl-run]] [[prev-temporal]]
