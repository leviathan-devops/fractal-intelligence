---
type: jesl-capsule
id: 'jesl-testing-doctrine'
tldr: 'KERNEL_TESTING_BIBLE v1.0 mandates Laws 0A-0H, the 5-gate verification ladder, 6-part proof.ts script-tests, vitest-only battery, two-sided adjudication (P1-5), and container receipts.'
statement: 'Every JESL kernel must pass 5 gates: (1) bunx tsc --noEmit exit 0, (2) npx vitest run (never bun test, which fails @effect/vitest onTestFinished), (3) 6-part proof.ts (SANDBOX -> real IMPORT -> EXERCISE runProgram -> OBSERVE disk journal + verifyChain + zero .stub/executor.invoke -> ADVERSARIAL golden+negatives -> CLEANUP), (4) all fixtures cast with expected verdict/at-node, and (5) container scenarios with tool-result-bound tokens. On failure, apply P1-5 two-sided adjudication (Side A test/fixture vs Side B code) before editing.'
members: 'law-no-unit-only, law-observable-outcome, f-theatrical-unit-only, Bibles/JESL/KERNEL_TESTING_BIBLE.md'
anchor: 'Bibles/JESL/KERNEL_TESTING_BIBLE.md:24-198'
---

# JESL Kernel Testing Doctrine

- **GREEN = `tsc --noEmit` + Effect `proof.ts` / `vitest` + `verifyChain(rows) === true`** (`Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/OPERATORS_MANUAL.md:290-300`).
- **Banned**: `pytest` as GREEN, mocking `runProgram`, hand-typed expectations duplicating fixture math (`P1-4`), `executor.invoke` synthetic PASS rows.
