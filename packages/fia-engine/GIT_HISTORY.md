# Git History — fia-engine (v2.4.0)

- **Branch:** `main`
- **HEAD:** `8c826c275f73c187adf14b772c9e5fe60979a9de`
- **Sealed Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`dirty=0`)

## Recent Commits
```text
8c826c2 checkpoint(FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed): GFY v4.5 non-toy + PBT (226t,8/8mut) + S1..S3 live dogfood + anti-bypass sealed (fia-engine@a6421b4, tree=4df4b120c37e, pb1/pbt1/tg1/ar1 PASS, C1=PASS(20) C2=PASS(17), ZT ca3e3f8f verified)
a6421b4 fix(fia-engine): handle ripwire symbol-not-found exit-1 cleanly as 0 callers while staying fail-closed + FIA-PBT-08
c7b161a checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fia-engine@313b2b3, tree=e13c89b3d5d8, pb1/pbt1/tg1/ar1 PASS, C1=PASS(12) C2=PASS(19), 6db850af verified)
313b2b3 fix(fia-engine): JSON --help, non-saturating blastScore, strict card/pass2 validation, P4 masking, full anchor equality (C1 F-01..F-06)
5156209 test(fia-engine): tighten PBT-04 to 1e-6 and add Swe/Plutus connector PBT properties (C2-F4/F5)
18b0d3a fix(fia-engine): align FiaStepInput.proofClass required contract across types.ts and cli.ts
d99d368 fix(fia-engine): strict ProofClass validation, explicit Map tuple type for tsc, and PBT FIA-PBT-05 for C1-FIA-01
ad37e7c fix(fia-engine): replace blocking Bun.spawnSync ripwire call in swe.ts with async IdleHeartbeatWatchdog (C1-04)
0e25b85 fix(fia-engine): close C1 findings (TS2339 Either narrowing in planner.ts and fail-closed explicit proofClass)
0e28eb9 fix(fia-engine): default optional input.requiredSpreadAxes to tensor.axes in C1-FIA-01 guard
71e04a3 fix(fia-engine): enforce validCount<2 on requiredSpreadAxes (C1-FIA-01) and wrap ripwire spawn in Effect.try (C1-FIA-04)
e482069 fix(types): restore spec-pinned MAX_PARITY_ABS_DIFF=1e-6 above DEFAULT_CAUCHY_TOL=1e-7
638e1a3 build(pbt): wire scripts.pbt and include testing/**/*.ts in tsconfig
547127c fix(types): tighten MAX_PARITY_ABS_DIFF to 1e-9 matching FAC_PARITY_TOLERANCE
aefb588 fix(store): enforce H2 SQLite busy_timeout before WAL and startup quick_check
f1a2d5b fix(gfy-r2): throw FiaParityError on numeric parity drift & tampered parent_anchors, remove stale static theatricality receipt
19c84b1 fix(gfy-r1): enforce FIA_ENGINE_SPEC §3.2 HARD_VETO consistency on non-finite Viterbi trajectories
2780303 chore(fia-engine): update v2.2 contract & ignore generated testing/.*_receipt.json
481d08f chore(fia-engine): ignore local graphify-out/ artifact directory
e7bce0c fix(fia-engine): resolve fia-fta-core via FIA_FTA_CORE_BIN or install-home under isolated HOME
e51f80d feat(swe): replace XML <callers> regex with strict ripwire --json and symlink @fac/dataset + @fac/brain-core
42b4573 test(fia-engine): step real FiaPlannerService epochs in FIA-PBT-02 (closes C1 PBT_EPOCH_DECAY_VACUOUS)
f3cb600 test(fia-engine): assert exact FiaSchemaError messages, real cyclic DAG rejection, and positional Plutus confinement in bwrap tests
e69f097 test(fia-engine): add unfiltered bwrap connector tests and Stage 1.5 PBT invariant suite
4e42d18 fix(fia-engine): validate hard_vetoes/non-finite scores, confine Plutus dataRoot, verify hash pre-mutation, strict OHLCV numbers (FE-01, FE-02)
```

## Diff vs v2.3.0
```text
CHECKPOINT_MANIFEST.md                             |   1 +
 VISUAL_CHECKPOINTS_LOG.md                          |   1 +
 src/connectors/swe.ts                              |   6 ++
 testing/pbt/fia_engine_invariants.pbt.ts           |  66 +++++++++++++++++++++
 ...2.4.0-RealWorldDogfood-PBT-AntiBypassSealed.png | Bin 0 -> 65875 bytes
 visual/runtime-state.png                           | Bin 163995 -> 65875 bytes
 6 files changed, 74 insertions(+)
```
