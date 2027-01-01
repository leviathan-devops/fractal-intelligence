---
type: jesl-law
id: 'LAW-0A'
tldr: 'No-Unit-Only Law: tsc 0 + vitest green is the floor, never proof that a JESL kernel executes end-to-end.'
statement: 'ALWAYS prove a kernel with a script-test AND container scenarios. NEVER present tsc 0 + vitest green as proof that machinery works. MUST run the 5-gate ladder (tsc, battery, script-test table, fixtures cast, container artifact) before declaring any kernel done.'
tier: 'IMMUTABLE'
anchor: 'Bibles/JESL/KERNEL_TESTING_BIBLE.md:24-28'
---

# LAW-0A — The No-Unit-Only Law

> ALWAYS prove a kernel with a script-test AND container scenarios. Unit tests asserting expression return values are the FLOOR — they prove the evaluator computes, never that the system executes.

Anchor: `Bibles/JESL/KERNEL_TESTING_BIBLE.md:24-28`
