---
type: jesl-failure
id: 'F-THEATRICAL-UNIT-ONLY'
symptom: '424+ unit tests and tsc 0 pass green while production workflows silently return PASS without executing real node work.'
cause: 'The CLI handler stub else-branch returned ${kind}.stub PASS for 22 unimplemented kinds, and unit tests mocked the executor or asserted result.verdict === "PASS" without reading disk journal rows.'
fix: 'Enforce P1-1/P1-2: import real runProgram, read journal JSONL from disk, assert verifyChain(rows) === true, and assert .stub evidence count === 0.'
anchor: 'Bibles/JESL/KERNEL_TESTING_BIBLE.md:26,70-78'
---

# F-THEATRICAL-UNIT-ONLY — Theatrical Unit-Only Pass (Wave-A / Stub-Split)

Symptom: `vitest` green and `result.verdict === "PASS"` with zero real work executed.
Cause: Handler-stub else-branch returned `${kind}.stub` PASS and tests never read back journal rows.
Fix: Real `runProgram` cast + disk journal `verifyChain` + `.stub` count `=== 0`.
