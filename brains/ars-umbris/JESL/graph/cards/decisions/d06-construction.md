---
type: jesl-decision
id: 'D-06'
chosen: 'The compiler produces a CompiledProgram value (doc plus handles plus caps plus budget plus reachability), and nothing runs until runProgram consumes it.'
rejected: 'Compiling with side effects, where validation writes files, fires tools, or mutates state.'
why: 'Side-effecting validation cannot be re-run safely, cannot be audited, and cannot be refused cleanly.'
cost: 'High — every audit and every replay assumes pure construction.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/compiler.ts:1-133'
---

# D-06 — Construction is not execution

Chosen: CompiledProgram value boundary; runProgram alone executes. Rejected: side-effecting validation.

Why rejected: audits and replays assume purity; the one-call MK-1 form exists so seven stages read as one pure function.
