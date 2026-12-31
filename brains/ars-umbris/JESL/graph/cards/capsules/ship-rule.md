---
type: jesl-capsule
id: 'ship-rule'
tldr: 'WOULD_SHIP iff illegal==0 AND policy cost strictly below heuristic cost; one win, three honest losses.'
statement: 'Ship iff illegal==0 AND cost<heuristic, else no-ship, with the SEED corpus tied by construction so only a trained policy flips the verdict. Measured: retry WOULD_SHIP at 11.44 below 11.68 with zero illegals; route tie at 13.8 equals 13.8 NO_SHIP; batch and repair honest losses kept with environment-side proposals.'
members: 'circuit/eval.mjs, research/as-v2-jesl-angel/REPORT.md, kernels/factory/auditor.ts:22-27'
anchor: 'research/as-v2-jesl-angel/REPORT.md:10'
---

# Ship rule: illegal-zero plus cost win

Win counts without the illegal gate promote cheaters; averages without the heuristic comparison promote nothing-beaters. The ternary discriminates: the retry win and the route tie prove it.
