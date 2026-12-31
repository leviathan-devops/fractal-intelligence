# fisb-cli — Checkpoint Manifest

## Checkpoints
- **2026-12-21T20:14:09Z** · `FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified` — FISB v2.0.2 hardened post-L5b live container audit (D3 & D5 fixed, 44/44 live+adversarial tests green, 0/20 inverted spans & live Layer-2B ALLOW verified) (files=18176, visual=`visual/FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified.png` sha=`43e68347f746b3e4`)
- **2026-12-21T21:30:26Z** · `FISB-v2.0.3-LeviathanBattleHardened-MultiMbTxSwarmVerified` — operator battle-hardening: H1 20s :8090 batch timeout + 5x Retry-After backoff + half-batch split, H2 busy_timeout=15000 FIRST + WAL retry (0/10 SQLITE_BUSY), H3 800KB virtual #lines slicing (1.5MB tx -> 21/21 cards), H5 --full/--db shared WAL swarm (6/6 pass in 80s), Wave S2 bwrap Helium L5b (7->0 blueprint derailments), full unfiltered 47/47 bun test (492 expect) (files=18178, visual=`visual/FISB-v2.0.3-LeviathanBattleHardened-MultiMbTxSwarmVerified.png` sha=`9b26fd79cc9b9081`)
- **2026-12-22T21:40:39Z** · `FISB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified` — FISB v2.1.1 sealed: RED_FLAG=0.65 unified, Residual #4 fixed, 52/52 unfiltered bun test PASS, 4/4 meta-audit, Lock-20 clean. (files=18183, visual=`visual/FISB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified.png` sha=`64cd8396d1a18e36`)
- **2026-12-23T12:36:06Z** · `FISB-v2.1.2-RedTeamConverged-ShipReady-Verified` — FISB v2.1.2 red-team converged & ship-ready: closed all 5 live FASB-caught defects (ROW_AS_PROOF inflected verbs, stale claimSource FabricatedCitationError, :8090 4xx fail-closed, Chokepoint-3 parseJsonOrFirewallError, Stage-0 [80,350] line alignment); Lock-20 --strict-swallows --state-dir ZERO_REJECTIONS_DETECTED (tree 5c355bfb, hmac tg1:25f0780e); 53/53 unfiltered bun test (576 expects); 4/4 meta-audit 0 bugs; 0 YAML. (files=18185, visual=`visual/FISB-v2.1.2-RedTeamConverged-ShipReady-Verified.png` sha=`fd8eda6c57c02508`)
- **2026-12-23T12:45:12Z** · `FISB-v2.1.2b-AsyncRb06-ShipReady-Verified` — Hardened w7_redteam_hardening.test.ts RB-06 & RB-08 with async Promise.all + 15s timeout (0 flake under load) and re-verified Lock-20 --state-dir ZERO_REJECTIONS_DETECTED. (files=18186, visual=`visual/FISB-v2.1.2b-AsyncRb06-ShipReady-Verified.png` sha=`fd8eda6c57c02508`)
- **2026-12-29T16:46:21Z** · `FractalStack-v2.3.0-GFY-FullReleaseUnlock` — GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fisb-cli@1ca0583, tree=90bdbf335ced, pb1/pbt1/tg1/ar1 PASS, C1=PASS(28) C2=PASS(29), 6db850af verified) (files=18202, visual=`visual/FractalStack-v2.3.0-GFY-FullReleaseUnlock.png` sha=`ddf16520d55ca583`)
- **2026-12-30T02:26:59Z** · `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` — GFY v4.5 non-toy + PBT (168t,5/5mut) + S1..S3 live dogfood + anti-bypass sealed (fisb-cli@1b72b3b, tree=c0d4c8cbcd4d, pb1/pbt1/tg1/ar1 PASS, C1=PASS(31) C2=PASS(22), ZT ca3e3f8f verified) (files=18204, visual=`visual/FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed.png` sha=`120524bd82bd0333`)

## Unified Stack Seal (`FractalStack-v2.4.1-Sealed`)
- **HEAD:** `cd105af9d9ad35d824fddddd7f73309f004aed4f`
- **Tags at HEAD:** `FractalStack-v2.4.1-Sealed`
- **CodeGraph Synced:** `2027-01-01` (`agy-checkpoint sync-graph --codegraph`, `dirty=0`)
- **Remote DR Branch:** `leviathan-devops/fractal-intelligence` branch `fisb-cli`

## Unified Stack Seal (`FractalStack-v2.4.2-Sealed`)
- **HEAD:** `cd105af9d9ad35d824fddddd7f73309f004aed4f`
- **Includes:** AG SETUP `seq=#447` live FATE v5/v5.1 fixes
