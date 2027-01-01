---
type: jesl-decision
id: 'D-02'
chosen: 'The compiler validates the full card before any emission, graph build, or file write, with fatal gates first and accumulated diagnostics second.'
rejected: 'Lenient admission with runtime repair, where thin cards enter the pipeline and the kernel patches them up mid-run.'
why: 'Runtime repair hides author error inside execution, produces misleading partial artifacts, and burns generation budget on jobs the compiler admission pipeline would have caught in milliseconds.'
cost: 'High — late repair would require inventing behavior the card never specified.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/compiler.ts:88-117'
---

# D-02 — Refuse before writing, never after

Chosen: fatal-then-accumulated validation, zero files on refusal. Rejected: lenient admission plus runtime repair.

Why rejected: repair invents behavior and leaves debris read as input; early refusal is cheaper and more informative.
