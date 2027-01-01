---
type: jesl-failure
id: 'F000-BORN-UNPROVEN'
symptom: 'Every sealed record reads verdict BORN_UNPROVEN with auditorInstanceId PENDING_AUDITOR even when the auditor suite passes.'
cause: 'cli/factory.ts seals (composeAndSeal at :470-476) BEFORE it audits (spawnAuditor at :478-486, session.verify at :487-492); seal.ts:238 defaults auditorInstanceId to PENDING_AUDITOR and nothing re-seals; the verdict lives only in TransitOutput.auditorVerdict (memory, not seal); journalRowCount is 0 so chainVerified:true is a vacuous verify of an empty chain.'
fix: 'Audit first, then seal with auditor id plus verdict plus real rows; or re-seal after verify and attic the prior record; pin record.auditorInstanceId !== PENDING_AUDITOR and record.journalRowCount > 0 as conditions of BORN (HW-19).'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/JESL-Kernel-Edition-v1.0/cli/factory.ts:470'
---

# F000 — BORN_UNPROVEN (the gen-2 seal defect)

Symptom: every sealed record reads `verdict: BORN_UNPROVEN`, `auditorInstanceId: PENDING_AUDITOR`, `journalRowCount: 0` — `casts/autoresearch.record.json`, `casts/testing-pipeline.record.json:305`, all three `casts/attic/` records — while `tests/st/runs.log` shows six `8/8` lines with `auditor=PASS`.

Root cause: the transit order seals before it blesses, the seal defaults the auditor id, nothing re-seals, and the empty row set verifies vacuously true.

Fix: reorder (audit above seal) or re-seal after verify with the attic mechanism; ST `st-seal` asserts non-pending auditor id plus positive row count.
