# Git History — fractal-architecture-core (v2.4.0)

- **Branch:** `master`
- **HEAD:** `af8701d4a1bede4a33e027b297545a2d44ff41e9`
- **Sealed Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`dirty=0`)

## Recent Commits
```text
af8701d checkpoint(FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed): GFY v4.5 non-toy + PBT (215t,5/5mut) + S1..S3 live dogfood + anti-bypass sealed (fractal-architecture-core@5f1bb3a, tree=aa8f7feebbc5, pb1/pbt1/tg1/ar1 PASS, C1=PASS(72) C2=PASS(62), ZT ca3e3f8f verified)
5f1bb3a fix(brain-core): iterative regex wrapper peeling, ACP cold-boot retry, and FAC-PBT-05 anti-bypass invariant
1330472 checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fractal-architecture-core@8ad777a, tree=37b823b656c9, pb1/pbt1/tg1/ar1 PASS, C1=PASS(29) C2=PASS(55), 6db850af verified)
8ad777a fix(brain-core): ignore stderr chatter on idle watchdog by default and stat-validate model cache (C1 advisories)
c3640e9 fix(fac): close C1-03/05/07 (strict RFC-8259 Py tsMs, real-source 0-cand :8090 review, zero hard-banned warnings in ST-2)
a3753c3 fix(testing): pass --allow-network in testing/run_all_layers.sh l5 driver
3aa93ab fix(brain-core): ignore awaited async sleep outside loops and validate calibrated :8090 decision probe on 0-candidate path
1f86abd fix(brain-core): retry transient 502/503/504 in semantic_arch_gate :8090 batch helper while staying fail-closed
4b093ed fix(fac): restore bmtca_matcher.ts to baseline 0be1d62 and rename JeslOutputGateFirewall.checkNoYamlWrite to preserve AR-01 edges
76e1566 fix(fac-ts): resolve DEFAULT_DATASET_DIR portably across host, node_modules/@fac/dataset, and FAC_DATASET_DIR
f0e9ae6 fix(fac-brain-core): validate pass2 blast_hops/matrix_score, export JeslOutputGateFirewall, /health zero-candidate check
1914af8 fix(testing): resolve REPO_ROOT and DEFAULT_SPEC dynamically in run_all_layers.sh
40a0afd fix(brain-core,fac-py,testing): harden AtomicJeslBugCard.v2 schema, protect progress-stall streak from stderr bumps, prove >75s TS+Py in st1 and 6-repo L0-L1 + L5 bwrap
8d5132d fix(brain-core,fac-py): hash multi-repo AST candidate IDs, bump watchdogs on stderr activity, verify 0-candidate :8090 sanity prob
fd68cdd fix(brain-core,fac-py,st2): fail-closed missing T2 siblings and align TS/Py watchdog reset + cursor schema
d902298 fix(fac-py): reset cursorless heartbeat counter on advancing non-heartbeat frames
1393d54 fix(fac): match full-repo --src scope in run_all_layers.sh ledger commands to fate check-theatricality tree_sha256
1068fbe fix(fac): store FATE gate receipts out-of-tree under reports/gfy_fractal_stack_v44_r4 so repo tree_sha256 remains invariant
7b919cc fix(fac): audit brain-core/fac-py/fac-ts in run_all_layers.sh and hotseat_manifest.json, add l6-arg, log scope_memory git-ctx errors
a58e84c fix(fac): use fate static-preflight in run_all_layers.sh l0-l4 so PBT receipt generates cleanly
836a9bd fix(fac): wire st1_watchdog_stream and live T-1/T-3 proofs into run_all_layers.sh and hotseat_manifest.json
15e1ccb fix(fac): add cli/fac-ctl to allowed_edit_zones in forward-iteration contract
1e49251 fix(fac): narrow fac-py allowed_edit_zones to eliminate ArgZoneOverlapError with immutable fac_core kernels
b83b334 fix(fac): export resolveDefaultAetherModel and declare >=100L forward-iteration contract with 5 IMMUTABLE_ZONES + authorized_edge_replacements
c455315 fix(fac): avoid self-match in verify_fresh_pid /proc scan and guard kill -TERM under set -e
```

## Diff vs v2.3.0
```text
CHECKPOINT_MANIFEST.md                             |   1 +
 VISUAL_CHECKPOINTS_LOG.md                          |   1 +
 brain-core/src/aether_acp_harness.ts               | 106 ++++++++++++---------
 brain-core/src/ast_arch_extractor.ts               |  34 ++++---
 testing/pbt/fac_brain_core_invariants.pbt.ts       |  68 +++++++++++++
 ...2.4.0-RealWorldDogfood-PBT-AntiBypassSealed.png | Bin 0 -> 66273 bytes
 visual/runtime-state.png                           | Bin 166847 -> 66273 bytes
 7 files changed, 150 insertions(+), 60 deletions(-)
```
