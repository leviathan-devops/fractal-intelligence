# fasb-cli — Checkpoint Manifest

## Checkpoints
- **2026-12-21T20:14:08Z** · `FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified` — FASB v2.0.2 hardened post-L5b live container audit (D1-D4 & D8 fixed, 42/42 live+adversarial tests green, live Aether Notes & ripwire XML callers verified) (files=18193, visual=`visual/FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified.png` sha=`43e68347f746b3e4`)
- **2026-12-21T22:12:30Z** · `FASB-v2.0.3-LeviathanBattleHardened-244FilePolyglotSwarmVerified` — operator battle-hardening: H1 20s :8090 batch timeout + 5x Retry-After backoff + half-batch split, H2 busy_timeout=15000 FIRST + WAL retry (0/10 SQLITE_BUSY), H4 Pine Script (.pine) + scripts/ + ancestor-pkg Python blast + PINE_LOOKAHEAD_REPAINT, H5-H7 --full/--db shared WAL + deterministic priority queueing + atomic Pass-2, P1-P3 .pine fence/FAC-AP-13/Pass-2 bug-blast/same-line ACP dedup + implicit-spec FP guard, S1-C 244-file 10/10 recall, S2 Helium L5b 25->0 bugs, S3 N=6 swarm 6/6 in 80s, full unfiltered 47/47 bun test (335 expect) (files=18195, visual=`visual/FASB-v2.0.3-LeviathanBattleHardened-244FilePolyglotSwarmVerified.png` sha=`9b26fd79cc9b9081`)
- **2026-12-22T21:40:38Z** · `FASB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified` — FASB v2.1.1 sealed: RED_FLAG=0.65, Residual #4 fixed, 53/53 unfiltered bun test PASS (447 expects), 6/6 canary, 4/4 meta-audit, Lock-20 clean. (files=18201, visual=`visual/FASB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified.png` sha=`64cd8396d1a18e36`)
- **2026-12-23T12:36:05Z** · `FASB-v2.1.2-RedTeamConverged-ShipReady-Verified` — FASB v2.1.2 red-team converged & ship-ready: fixed TR-12_FAKE_TEST_SCHEMA_DRIFT (w5_fix8_invariants.test.ts:208) + Chokepoint-3 parseJsonOrFirewallError; Lock-20 --strict-swallows --state-dir ZERO_REJECTIONS_DETECTED (tree 933be0c1, hmac tg1:3019349b); 6/6 live canary; 4/4 meta-audit 0 bugs; 0 YAML. (files=18203, visual=`visual/FASB-v2.1.2-RedTeamConverged-ShipReady-Verified.png` sha=`fd8eda6c57c02508`)
- **2026-12-29T16:46:32Z** · `FractalStack-v2.3.0-GFY-FullReleaseUnlock` — GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fasb-cli@d1e35bf, tree=96a62874e26c, pb1/pbt1/tg1/ar1 PASS, C1=PASS(18) C2=PASS(14), 6db850af verified) (files=18229, visual=`visual/FractalStack-v2.3.0-GFY-FullReleaseUnlock.png` sha=`36b49254583fe652`)
- **2026-12-30T02:26:55Z** · `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` — GFY v4.5 non-toy + PBT (258t,7/7mut) + S1..S3 live dogfood + anti-bypass sealed (fasb-cli@f7963a8, tree=e9248686b2d8, pb1/pbt1/tg1/ar1 PASS, C1=PASS(20) C2=PASS(53), ZT ca3e3f8f verified) (files=18230, visual=`visual/FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed.png` sha=`6f29d80e95baad38`)

## Unified Stack Seal (`FractalStack-v2.4.1-Sealed`)
- **HEAD:** `a55d5b5ff898dd3d22d453394a08a5fb23772b0a`
- **Tags at HEAD:** `FractalStack-v2.4.1-Sealed`
- **CodeGraph Synced:** `2027-01-01` (`agy-checkpoint sync-graph --codegraph`, `dirty=0`)
- **Remote DR Branch:** `leviathan-devops/fractal-intelligence` branch `fasb-cli`

## Unified Stack Seal (`FractalStack-v2.4.2-Sealed`)
- **HEAD:** `0e950549c245e320c68afbf34113e1eb10679617`
- **Includes:** AG SETUP `seq=#447` live FATE v5/v5.1 fixes
