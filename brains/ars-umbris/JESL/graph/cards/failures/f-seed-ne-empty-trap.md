---
type: jesl-failure
id: 'F-SEED-NE-EMPTY'
symptom: 'An empty or missing seed variable passes a gate configured with op "ne" and value "".'
cause: 'JavaScript inequality evaluates undefined !== "" as true, turning an unset variable into a silent PASS; and without merging ctx.vars into gate inbound, $.question resolves undefined.'
fix: 'Merge inbound = { ...ctx.vars, ...inp.inbound } in gate.ts and ALWAYS use op "matches" with ".+" for non-empty assertions — never ne "".'
anchor: 'Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/RUNTIME_ENGINEERING.md:57-70'
---

# F-SEED-NE-EMPTY — Seed Fuse `ne ""` False-PASS Trap

Symptom: empty/missing `vars.question` passes the seed gate.
Cause: `undefined !== ""` is `true` in JS.
Fix: `matches ".+"` fails cleanly on `""` and fires `[JESL CHANNEL-UNSET]` on `undefined`.
