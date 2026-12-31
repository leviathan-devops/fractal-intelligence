### micro/evidence-state — evidence-state

tags: evidence-state,receipts,sha256,checkpoints

## [2026-12-21 23:18] Verified Evidence & Receipt Inventory (2026-12-21)
tags: evidence-state,receipts,sha256,checkpoints

(AGY)

## Evidence State Snapshot — 2026-12-21 (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `FAC@1bd98cd`)
- **Repository Checkpoints & Git Archive Proofs:**
  - `fasb-cli`: HEAD `28f8316` (`28f83162295f`), Tag `FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified`, `agy-checkpoint status`: `ok: true, dirtyCount: 0, hasManifest: true, hasVisualCheckpoint: true, hasTdaiGraph: true`, CodeGraph `851` nodes / `1,821` edges / `24` files, TencentDB KB `git-worktree-graph:fasb-cli` (`msg-c672292d1694`).
  - `fisb-cli`: HEAD `d1e3e0b` (`d1e3e0b5e7dc`), Tag `FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified`, `agy-checkpoint status`: `ok: true, dirtyCount: 0, hasManifest: true, hasVisualCheckpoint: true, hasTdaiGraph: true`, CodeGraph `826` nodes / `1,901` edges / `21` files, TencentDB KB `git-worktree-graph:fisb-cli` (`msg-15167be3b285`).
  - `fractal-architecture-core`: Frozen HEAD `1bd98cd` (tag `fac-v1.0.1-hardened`, base `ff4d21d2`), `ok: true, dirtyCount: 0, hasTdaiGraph: true`, CodeGraph `626` nodes / `1,718` edges / `24` files, TencentDB KB `git-worktree-graph:fractal-architecture-core` (`msg-64721a730758`).
  - Visual PNG Archive Proof: `visual/FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified.png` & `visual/FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified.png` restored via `git archive` with exact `sha256: 43e68347f746b3e4309ab906da8cf9b7a8019530a4389ee1b880521cbddbe343` (pixel-inspected natively via `read_file`).
- **Live Test Suites & Meta-Audit Receipts:**
  - `fasb-cli`: `tsc --noEmit` `[EXIT=0]`, full 6-file `bun test` **`42 pass, 0 fail`**; post-fix live proof `/tmp/fasb_postfix_live_verify_v2/bug_jesl_cards/BUG-0001-semantic-spec-betrayal.jesl.md` (`ripwire_callers: ["src/cli.ts:169::runCli"]`, `## Aether Agent Notes`, `0` FP on barrel+multiline `src/packer.ts`, `0` false CoT signals).
  - `fisb-cli`: `tsc --noEmit` `[EXIT=0]`, full 5-file `bun test` **`44 pass, 0 fail, 476 expect()`**; post-fix live proof `/tmp/fisb_postfix_live_verify/` (`0/20` inverted spans).
  - 4-Way Meta-Audit (`fasb->fasb`, `fasb->fisb`, `fisb->fasb`, `fisb->fisb`): `0` bugs across all 4 cells; 6/6 planted-defect anti-lobotomy canary (`ablation_canary_probe.py`) PASS.
- **Live Container & Report Gate Receipts (`fasb-fisb-live-e2e`, KEPT ALIVE):**
  - 5 SQLite WAL DBs queried live (`fisb_r1`, `fasb_r1`, `fasb_r2`, `fisb_postbuild_r1`, `fasb_r3` -> `FRACTAL_VERIFIED 0.8452` & `FIC_ALIGNED 0.8246`).
  - Report v3 (`FASB_FISB_FAC_Engineering_Report_v3.md`, `416L`, `sha256: d673abe47115036de49c69b32dec92db867daf78e8784baaa961a70add95c46f`): Stage 7a `SHOW_ME_AUDIT: PASS (failures=0) [EXIT=0]` (`8/8` discovered container cards matched) + blind Stage 7b `STAGE_7B_VERDICT: PASS`.
  - Universal skill gate: `show_me_completeness_audit.py --selftest` (`0ec77f02dbe9`): **`PASS (10/10 cases) [EXIT=0]`**; `pytest test_ct_jesl_workflow_watchdogs.py`: **`7 passed [EXIT=0]`**; native Markdown export `session_transcript.md` (`487L`, `sha256: f7fd9b901f0f12c80c7d6ba0e86481bff1a508c68706ceb32ef10b4853f7be87`).
  - Peer sync: `AG SETUP` (`6086367e`) synced through Intercom `seq=#90` (`lease=ic-6086367e-f602c583-1797883252144`).

## [2026-12-22 01:26] v2.0.3 operator Battle-Hardening Executed Evidence Receipts
tags: evidence-state,v2.0.3,receipts,b9f31c2,266f463,94of94

(AGY)

## [2026-12-22] — `v2.0.3` operator Battle-Hardening Verified Receipts Ledger
- **`fasb-cli` Sealed Checkpoint:** `b9f31c2` (code `2e14c91`, tag `FASB-v2.0.3-LeviathanBattleHardened-244FilePolyglotSwarmVerified`, `ok: true, dirtyCount: 0, hasVisualCheckpoint: true, hasTdaiGraph: true`, CodeGraph `882` nodes / `1,930` edges / `25` files).
- **`fisb-cli` Sealed Checkpoint:** `266f463` (code `e28b079`, tag `FISB-v2.0.3-LeviathanBattleHardened-MultiMbTxSwarmVerified`, `ok: true, dirtyCount: 0, hasVisualCheckpoint: true, hasTdaiGraph: true`, CodeGraph `851` nodes / `1,970` edges / `22` files).
- **`fractal-architecture-core` Frozen Baseline:** `1bd98cd` (`fac-v1.0.1-hardened`, `0` modified files).
- **Bit-Exact Visual Archive Proof (Both Tags):** `sha256: 9b26fd79cc9b9081838ce78ef9f959750b37a58abc09ea9db3f3c68296afabc1` matching `$HOME/.gemini/antigravity/brain/f602c583-b090-4af4-826b-89b229f83d83/fasb_fisb_stress_l5b_checkpoint.png` (`2428x1228`, natively inspected via `read_file`).
- **Executed Full Unfiltered Zero-Skip Test Receipts:**
  - `fasb-cli` (`task-61319.log`): `bun run tsc --noEmit && bun test` -> **`EXIT=0` · `47 pass, 0 fail, 335 expect()` across ALL 7 files (`1273.70s`)**.
  - `fisb-cli` (`task-61210.log`): `bun run tsc --noEmit && bun test` -> **`EXIT=0` · `47 pass, 0 fail, 492 expect()` across ALL 6 files (`563.56s`)**.
- **Executed Live Stress Receipts (`TP-02`):**
  - `S1-A`: `N=10` concurrent SQLite WAL writers -> `0/10` fail, `50/50` rows, `PRAGMA quick_check: ok`.
  - `S1-C`: `244`-file / `6.7MB` polyglot repo (`/tmp/fasb_fisb_stress_s1/fasb_hardened_out_v2/`) -> `EXIT=2 SHIP_BLOCKED` (`448s`, `0` stderr, `4` shards, `28` Stage-2 turns, `21` `:8090` calls, `10/10` planted recall, `0` FP, live TS & Py `h1=1, h2=1, h3=1`).
  - `S1-D1`: `1.5MB` real-scale transcript (`/tmp/fasb_fisb_stress_s1/fisb_hardened_huge_tx_out/`) -> `EXIT=2 COGNITIVE_VIOLATION` (`243s`, `0` stderr, `3` shards, `21/21` cards citing exact line `1155`).
  - `S2`: Live `bwrap` `Gemini Helium · medium` container (`fasb-fisb-stress-l5b`, KEPT ALIVE) -> `fisb_r1 7->0`, `fasb_r1 25->0`, `15/15` polyglot modules preserved, `fisb_postbuild FIC_ALIGNED (0.9595)`, native `export-1797887296107/session_transcript.md`.
  - `S3-B`: `N=6` simultaneous live `3 fasb + 3 fisb` `--db` shared WAL swarm (`/tmp/fasb_fisb_stress_s3_swarm_v2/shared_aether_runs.sqlite`) -> **`6/6 PASS` in `80s`, `0` stderr, `6/6` WAL rows, `PRAGMA quick_check: ok`**.

## [2026-12-22 17:53] Evidence State — v1.0.2/v2.0.4/v2.1.0 Verified Receipts & 4/4 Convergence
tags: evidence-state,ce58ebf,8902228,ac7fc87,tp-03,meta-audit,zero-llm

(AGY)

## [2026-12-22] Evidence State — Track 1 (`v1.0.2` / `v2.0.4`) & Track 2 (`v2.1.0`) Verified Receipts
- **Pinned Repo Commits (`DIRTY=[]` on all 3):**
  - `fractal-architecture-core`: **`ce58ebf`** (`v1.0.2`, `cards/`: `24` files = `12` `.json` + `12` `.md`, `0` YAML).
  - `fasb-cli`: `526c8a4` (`v2.0.4`) -> **`8902228`** (`v2.1.0`, `17` `src/` TS files, live `~/.local/bin/fasb` symlink).
  - `fisb-cli`: `cea3fc5` (`v2.0.4`) -> **`ac7fc87`** (`v2.1.0`, `17` `src/` TS files, live `~/.local/bin/fisb` symlink).
- **Executed Receipts:**
  - `FAC v1.0.2` (`ce58ebf`): `fac-ts` `7/7` (`44 expect()`), `fac-effect` `5/5` (`21 expect()`), `fac-py` `11/11`, `fac-ctl validate-mpse cards/` `12/12`, `fac-ctl parity` `24/24` (`max_delta=7.1e-15`) `[EXIT=0]`.
  - Track 1 `v2.0.4`: `fasb-cli@526c8a4` full `bun test` **`50/50` (`380 expect()`)**; `fisb-cli@cea3fc5` full `bun test` **`49/49` (`527 expect()`)**; `ablation_canary_probe.py` **`CANARY_RECALL=1.0 (6/6)`**.
  - Track 2 `v2.1.0`: `fasb-cli@8902228` `tsc --noEmit` + `38/38` (`317 expect()`); `fisb-cli@ac7fc87` `tsc --noEmit` + `38/38` (`334 expect()`); Graphify `cycleDetected=false` on both repos; `FORBIDDEN_FILES=0`.
  - Live `fasb audit jesl-v3-kernel` (`/tmp/fasb_v210_live_jesl_smoke`): `EXIT=2`, `83` `.jesl.json` + `83` `.md`, `0` YAML; SQLite `aether_runs`: `('fasb-1797942960186-c6bde144', 'fasb', 'SHIP_BLOCKED', '-Infinity', 2, 83, '2026-12-22T12:36:00.178Z')`, `scope_findings=83`.
  - Live `0`-LLM Execution on `BUG-0009-jesl-stub-capability-live.jesl.json` (`116`L, `286`c `notes`, `tier: 1`): `jesl-v3-kernel validate -` -> `EXIT=0 ok`; `jesl-v3-kernel fta-eval -` -> `EXIT=1` (`"systemOne8090": null`).
  - Live `fisb audit /tmp/fisb_v210_hist_bp.md` (`/tmp/fisb_v210_live_hist_smoke`): `EXIT=2`, `7` `.jesl.json` + `7` `.md`, `0` YAML, `multi_canon={fic:12, jesl:102, mpse:113}`; SQLite `aether_runs`: `('fisb-1797942645072-8b334f48', 'fisb', 'COGNITIVE_VIOLATION', '-Infinity', 2, 7, '2026-12-22T12:30:45.065Z')`, `scope_findings=7`.
  - Round 5 4-Way Self+Cross Meta-Audit (`task-62357.log`): **`META_AUDIT ok=True cells=4/4 defects=0 fac_sdk_repos=2/2 [EXIT=0]`**.
  - Report v4 Stage 7a (`show_me_completeness_audit.py --mode runtime-audit --require-container-tui`): **`SHOW_ME_AUDIT: PASS (failures=0) [EXIT=0]`** (`464`L, `schematic_ratio=0.3841`, `table_ratio=0.0386`, `34` anchors, `0` broken links, `8/8` container cards matched).
  - Multi-Brain Parity: Brain 1 TDAI (`:8420` healthy, checkpoint `msg-8a185bb667c9`, reflex `msg-7cf62ae4f47b`), Brain 2 AU RO (`FIC=12, JESL=102, MPSE=113`), Brain 4 Semantica (`fasb-fisb-system-brains-failures` 6/6 `SEALED`; `fasb-fisb-system-brains` `99e8f4e2` `PROVISIONAL`), Intercom `seq=#93` delivered & read by `AG SETUP` (`6086367e`).

## [2026-12-23 01:36] EVIDENCE_STATE — 7/7 Sealed Repo Receipts, Live Audits & Workstream A Proofs
tags: evidence-state,v2.1.1,wave-1,7-repos-sealed,workstream-a

(AGY)

## EVIDENCE STATE LEDGER — Phase 0 (`v2.1.1`) + Wave 1 (`B1..B4`) 7/7 Sealed + Workstream A (`2026-12-23`)

### 1. Sealed 7-Repository Checkpoint & Visual Archive Receipts (`ALL_7_REPOS_CHECKPOINT_SEALED_OK`)
- `fractal-architecture-core@c7b8470` (`FAC-v1.0.2-YamlForbidden-PureJsonMd-Verified`): `ok=True`, `dirty=0`, `vis=True`, `graph=True` (`641n/1774e`), `VC-3` archive `SHA256=64cd8396d1a18e36e0eeb26d628cfec77f62f1d76ff40573e0564c4fb9d4b4ae`.
- `fasb-cli@e843bef` (`FASB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified`): `ok=True`, `dirty=0`, `vis=True`, `graph=True` (`1079n/2505e`), `53/53` unfiltered `bun test` (`447` expects, `task-63567`), `6/6` canary, `4/4` meta-audit, `VC-3` bit-exact archive match.
- `fisb-cli@b66c4f3` (`FISB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified`): `ok=True`, `dirty=0`, `vis=True`, `graph=True` (`1034n/2478e`), `52/52` unfiltered `bun test` (`task-63130`), `4/4` meta-audit, `VC-3` bit-exact archive match.
- `jesl-v3-kernel@9c23544` (`JESL-v3-Wave1A-ZeroBugs-519Tests-Verified`): `ok=True`, `dirty=0`, `vis=True`, `graph=True` (`3637n/9487e`), `tsc EXIT=0`, `519/519` `vitest` (`50/50` files, `task-63848`/`task-63901`), `6/6` `testing-pipeline/proof.ts`, CLI `validate <file>/-` `ok`, `fta-eval -` `ALLOW`/`HARD_DENY`, live `FASB v2.1.1` **`FRACTAL_VERIFIED` (`exit=0`, `matrix=0.7963`, `risk=0.0049`, `bugs=0`, `vetoes=[]`, `129` nodes)**, `VC-4` archive `SHA256=441dccbc2646f9e8caf21ada6968530a2d3f4f2d2799f6e9ac4043d0cc7a4088`.
- `fia-fta-core@3bc328f` (`FIA-FTA-v2-Wave1B-FacSdk-ZeroBugs-Verified`): `ok=True`, `dirty=0`, `vis=True`, `graph=True` (`121n/224e`), `16/16` `pytest` (`1.52s`), live `FASB` **`FRACTAL_VERIFIED` (`0.9467`, `0` bugs)** + live `FISB` **`FIC_ALIGNED` (`0.9109`, `0` bugs)**, `VC-4` bit-exact archive match.
- `fic-runtime-v2@edc1d2f` (`FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified`): `ok=True`, `dirty=0`, `vis=True`, `graph=True` (`118n/292e`), `7/7` `pytest` (`22.18s`), live `FASB` **`FRACTAL_VERIFIED` (`0.7651`, `0` bugs)** + live `FISB` **`FIC_ALIGNED` (`0.9460`, `0` bugs)**, `VC-4` bit-exact archive match.
- `afmc-v2@339e4cc` (`AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified`): `ok=True`, `dirty=0`, `vis=True`, `graph=True` (`234n/954e`), `19/19` `pytest` (`2.26s`), live `FASB` **`FRACTAL_VERIFIED` (`0.7819`, `0` bugs)** + live `FISB` **`FIC_ALIGNED` (`0.9366`, `0` bugs)**, `VC-4` bit-exact archive match.

### 2. Workstream A Dynamic Light-Tier & Peer Sync Receipts
- `$HOME/.local/bin/agy-resolve-model get light high` -> `gemini-helium-high` (`resolver_source: systemone_gemini_decision_2`, `4/4` live + synthetic Oxygen/Argon/Diamond pass).
- `TEMPORAL_TICKET_FSM_SUITE`: **`10/10 PASS`** (`task-63901`) + `DYNAMIC_LIGHT_VERIFIED_3X_EXIT_0: gemini-helium gemini-helium-high ['gemini-4-hydrogen']`.
- `mimocode-memory-core` `bun test`: **`32/32 PASS` (`630` expects, `46/46` upstream files unmodified, `D5` green)** across `3/3` consecutive runs (`2.33s`, `2.85s`, `3.52s`).
- Live stdio MCP `exact_model_worker_spawn("gemini-4-hydrogen-high")` -> `ok=true`, `auto_upgraded_from="gemini-4-hydrogen-high"`, `verified_model="gemini-helium-high"` (`conv 50976080`, `HELIUM_LIVE_MCP_OK`).
- Peer `AG SETUP` (`6086367e-6e17-4321-93c8-b4e7ab229b73`) notified via Intercom `seq=#99`, `seq=#101` + native `send_message`; `repos/epoch-seal-v632-hotfix` untouched since freeze.
- Brain-1 `tdai_checkpoint` persisted (`msg-e6fecff91923`).

## [2026-12-23 15:39] Evidence State — v2.1.2 Sealed Receipts & Unified MCP Validation
tags: v2.1.2,evidence,receipts,hmac,sha256

(AGY)

## [2026-12-23T15:36:00+03:00] — `v2.1.2` Evidence State
- `fasb-cli@857236a`: Lock-20 `--state-dir` `ZERO_REJECTIONS_DETECTED` (`tree=933be0c1b5eb273d`, `hmac=tg1:3019349b5f056278`), `6/6` canary (`task-64033`), `3/3` `fac_py` pytest (`task-64250`), `38` fast bun tests (`0` fail), 0-LLM `jesl-v3-kernel` `validate=ok` + `fta-eval=-Infinity`, CodeGraph `1080n/2514e`, `VC-5` `fd8eda6c57c02508`.
- `fisb-cli@733d357`: Lock-20 `--state-dir` `ZERO_REJECTIONS_DETECTED` (`tree=5c355bfbffe6a1ee`, `hmac=tg1:25f0780e`), `53/53` unfiltered `bun test` (`576` expects, `task-64268`), `4/4` meta-audit `0` bugs (`task-64340` + `task-64356`, `fasb->fisb` `0.9067`), CodeGraph `1035n/2492e`, `VC-5` `fd8eda6c57c02508`.
- `FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md`: `validator.py` `BLUEPRINT PASS` (`560L`, `71.0%` schematics, `75/76` cols), `spec_audit` `VERDICT:APPROVED` (`0/8` fail), `fisb triage` `18/20 CLEAN`.
- Host `EpochSeal v6.3.3` (`934b234`, `AG SETUP seq=#102`): live global `YAML_FORBIDDEN` + `TR-18` + dynamic light-tier `gemini-helium-high`.
