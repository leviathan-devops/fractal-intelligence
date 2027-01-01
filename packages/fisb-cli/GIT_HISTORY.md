# Git History — fisb-cli (v2.4.1)

- **Branch:** `main`
- **HEAD:** `cd105af9d9ad35d824fddddd7f73309f004aed4f` (`dirty=0`)
- **Refreshed At (UTC):** `2026-12-30T20:40:49Z`

## Recent Commits
```text
cd105af docs(skill): sync fisb SKILL.md to v2.4 5-veto spec guard and PBT-only verification law
a70f8d2 checkpoint(FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed): GFY v4.5 non-toy + PBT (168t,5/5mut) + S1..S3 live dogfood + anti-bypass sealed (fisb-cli@1b72b3b, tree=c0d4c8cbcd4d, pb1/pbt1/tg1/ar1 PASS, C1=PASS(31) C2=PASS(22), ZT ca3e3f8f verified)
1b72b3b fix(fisb-cli): avoid promoting isolated zero-edge nodes in DAG root fallback & update stale ALLOW_VERDICT_TOKENS assertion
46165be fix(fisb-cli): calibrate SPEC_MISSING_LIVE_DOGFOOD_CONTRACT clause to veto unit-only proof without false-positiving L0..L7 live-E2E blueprints
2061a92 refactor(fisb-cli): replace 6-word verdict alternation regex with exact-token Set lookup in stage3_fcp_engine
6841073 fix(fisb-cli): add TOY_TARGET_OR_EMPTY_PROBE_THEATER and DEFERRED_LIVE_CRASH_CLOSURE_THEATER to brittleOrTheaterAxes in cot_transcript_parser
eb9c9bc fix(cli): flush stdout/stderr before process.exit to prevent 8192-byte Bun pipe truncation
fd696bc fix(fisb-cli): select connected FcpDag roots (fixing false orphans), wire anti-bypass :8090 & PBT/dogfood spec judges + FISB-PBT-04
ce178d2 checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fisb-cli@1ca0583, tree=90bdbf335ced, pb1/pbt1/tg1/ar1 PASS, C1=PASS(28) C2=PASS(29), 6db850af verified)
1ca0583 fix(fisb-cli): wire --dogfood-proof-score Axis-5 masking, empty-transcript Plane-2 masking, and stage-2/3 EXIT 2 contract
6a084d4 fix(fisb-cli): normalize virtual file slices in ACP-cleared corroboration guard and validate CONV_ID with mktemp in run_all_layers l5
9e07d02 fix(fisb-cli): distinguish unary HTTP fetch timeouts from streaming IPC guillotines in Stage-2 prompt and use repo-relative L5 spec default
86a8dc8 refactor(fisb-cli): remove shadow external-host pb1/proof parser to enforce FISB/FASB separation while keeping honest Axis-5 dogfoodProofScore + null masking
0cfb553 fix(fisb-cli): cryptographically verify pb1 HMAC via fate_v42 and mechanically verify 5 live gates on fractal.e2e_dogfood_proof.v1
3077e23 fix(fisb-cli): fail closed on missing sqlite_audit/pbt/zombies/hmac in evaluateRuntimeProofArtifact
830d2d1 fix(fisb-cli): close C1-F1..F4 (hardcoded-model semantic/Stage-2 rubric, drift/seal-check --ndjson streaming, run_all_layers l5 stage, and --runtime-proof Axis-5 score)
0325060 fix(fisb-cli): remove Stage-2 15% clean-card cap (C1-F1), dedup split-jsonl sealed findings, and declare templates/*.schema.json immutable zones (C1-F3)
282390a fix(fisb-cli): downgrade ACP-cleared RED_FLAG cards to WARNING (0.50 positive risk + Layer-2B corroboration), propagate SEALED/PHANTOM named vetoes, enforce #high config pin, and isolate -t W2 tests
bf437f1 fix(fisb-cli): remove fail-open Stage-1 sealed-conflict sieve, require RED_FLAG+zero-finding corroboration for ACP clearance, and mask Axis-3 when semanticaDecisions omitted
c738fdd fix(fisb-cli): zero Stage-2 ACP-cleared RED_FLAG cards in buildCognitiveTensorAndMask to match derivedSemantic
d55918a fix(fisb-cli): exclude generated graphify-out from spec scan and use 2-stage factorized concurrent :8090 sealed-conflict screening
eb697a0 fix(fisb-cli): preserve SPEC_BRITTLE_OR_THEATER in survivingNamedVetoes, add 503 retries to :8090 helpers, restore transcript-only Axis-2 mask
72aa371 fix(fisb-cli): close C1 findings (zero-truncation block/fence chunking, consistent 6-axis tensor + measured Axis 5, SPEC_BRITTLE_OR_THEATER)
2b4b03a fix(fisb-cli): eliminate 600-char contextText truncation in sealed-conflict :8090 judge and align baseline_ref ecc56b5
1c87a55 fix(fisb-cli): route direct AcpShardSessionPool tests through withLiveCliSlot to prevent AR-05 360s ACP contention
```
