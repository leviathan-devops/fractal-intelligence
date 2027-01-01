### micro/task-queue — task-queue

tags: snapshot,task-queue,backlog,fasb,fisb

## [2026-12-21 23:20] Task Queue Snapshot — T-01..T-13 Status & Backlog
tags: snapshot,task-queue,backlog,fasb,fisb

(AGY)

## Task Queue Snapshot — Prioritized Backlog (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `FAC@1bd98cd`)

### DONE (Verified With Executed Receipts)
- [x] **T-01 — Frozen `FAC v1.0.1` Tri-Parity SDK (`fractal-architecture-core@1bd98cd`, tag `fac-v1.0.1-hardened`):** `@fac/core`, `@fac/effect`, `fac_core`, 4×6 `FacPlaneTensor4x6`, `ValidMask`, 272-param 3D `BM-TCA`, `CauchyFactorGraph`, `FcpDag`, `-Infinity` `DecisionMatrix`, `FAC-AX-01..12` MPSE cards, `fac-ctl`, tri-parity `<1e-6`.
- [x] **T-02 — `fasb-cli` v2.0 Full 4-Stage Pipeline (`fasb-cli/src/cli.ts:1-512`, `stage0_distiller.ts:1-757`, `stage1_sopk_filter.ts:47-90`, `stage2_thanatos_kernel.ts:1-2006`, `stage3_fcp_engine.ts:420-646`):** Built strictly on `@fac/core` + `@fac/effect`, persistent `opencode acp` `<=4` pool, `:8090` SOPK, `rg`+SHA-256 disk bracketing, SQLite WAL `scope_memory.ts:15-58`.
- [x] **T-03 — `fisb-cli` v2.0 Full 4-Stage Pipeline (`fisb-cli/src/cli.ts:1-801`, `stage0_claim_distiller.ts:600-635`, `stage2_thanatos_kernel.ts:1-1413`, `stage3_fcp_engine.ts:400-698`):** Built strictly on `@fac/core` + `@fac/effect`, `Ars Umbris` + `Semantica` `SEALED` + `rg` live verification, Layer-2B ACP escalation + non-clearable `highSopkFloor >= 0.65`.
- [x] **T-04 — 4-Way Self/Cross Meta-Audit + 6/6 Anti-Lobotomy Canary (`ablation_canary_probe.py`):** Converged to `0` bugs across all 4 cells (`fasb->fasb`, `fasb->fisb`, `fisb->fasb`, `fisb->fisb`); 6/6 planted defects caught.
- [x] **T-05 — Lock 22 `L5b` Real Consumer-Agent `bwrap` Container Build (`fasb-fisb-live-e2e`, `gemini-helium-high`):** Consumer built `fractal-telemetry-sentinel` (9 TS files, 26/26 tests, 32/32 red-team probes), `fasb` caught genuine SHA-pin security bug `BUG-0002` (`src/health.ts:123-126`), converged to `FRACTAL_VERIFIED` & `FIC_ALIGNED`, surfaced `D1–D8`.
- [x] **T-06 — Post-L5b Defect Closure (`D1–D5`, `D8`) & Unfiltered Full Suites (`fasb-cli@d5c5896`, `fisb-cli@8e4ab67`):** `42/42` (`fasb-cli`) & `44/44` (`476 expect()`, `fisb-cli`) green; live post-fix cards verified (`ripwire_callers`, `Aether Agent Notes`, `0` barrel/multiline FP, `0` false CoT, `0/20` inverted spans).
- [x] **T-07 — Universal `X`-Placeholder Skill Overhaul (7 skills + `golden-template.md v3.5` + `show_me_completeness_audit.py v3.5`):** `10/10` selftest PASS; Report v3 (`d673abe47115...`) Stage 7a+7b PASS; `agy-container-test` switched to `gemini-helium-medium` + native `.md` `session_transcript.md` (`7/7` pytest PASS); synced `AG SETUP` (`seq=#90`).
- [x] **T-08 — Visual Git Checkpoints + CodeGraph + 19-Micro Build Log:** Sealed `FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified` (`28f8316`) & `FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified` (`d1e3e0b`), verified `git archive` PNG restore (`43e68347...`), synced TencentDB `git-worktree-graph:*`, built `fasb-fisb-system-brains-build-log`.

### ACTIVE (Awaiting Operator Track Selection)
- [ ] **T-09 — Operator Decision: Execute High-Intensity Stress Gauntlet (`TP-02`) vs. Immediate Organic Adoption.**

### BACKLOG (Prioritized)
- [ ] **T-10 (P0 if Track A) — Wave S1 Multi-Shard & Polyglot Scale Stress:** Audit 150–250+ file TS+Python/Pine repo (`>250k` tokens, `2–4` parallel ACP shards, `25–50+` planted/real bugs, `h2/h3 > 0` multi-hop blast, `>90KB` Stage-1 sampling recall verification).
- [ ] **T-11 (P0 if Track A) — Wave S2 Adversarial Sloppy-Agent `L5b` Convergence Test:** Force a live Helium container agent to remediate a deliberately broken multi-defect polyglot repo (`15–30+` initial bugs -> `0`) strictly from `fasb`+`fisb` output cards.
- [ ] **T-12 (P1) — Wave S3 Swarm Concurrency (`N=6` parallel audits) & Minor Residual Cleanup:** SQLite WAL + `:4097` + `:8090` concurrent stress, eliminate `effect@3.22.6` vs `3.22.1` stderr warning, fix `agy-checkpoint` `tdai_client` import path, verify `bwrap` `theatricality-gate` `goal_closure_ledger.py` fix from `AG SETUP`.
- [ ] **T-13 (P2, Deferred) — Phase-2 Proactive Hook/Firewall Daemon Layer (`FASB-Guard` / `FISB-AUCS`):** Only after CLI tools prove zero false-positive storms at full operator repo complexity.

## [2026-12-22 01:28] SNAPSHOT v2.0.3 — operator Battle-Hardened Task Queue
tags: task-queue,snapshot,v2.0.3,b9f31c2,266f463,tp-02-done

(AGY)

# TASK_QUEUE — FASB v2.0.3 & FISB v2.0.3 Prioritized Execution Queue (2026-12-22)

## DONE (`100%` Verified & Sealed Through `v2.0.3`)
- [x] **W0–W5 Foundation & L5b Greenfield Convergence (`v2.0.2`):** Frozen `fractal-architecture-core @ 1bd98cd` (`fac-v1.0.1-hardened`), `fasb-cli @ 28f8316`, `fisb-cli @ d1e3e0b`, 4-way self+cross meta-audit (`0` defects), 6/6 anti-lobotomy canary, `fasb-fisb-live-e2e` live container build, 7 universal skills overhauled, `ER-1` & `VC-1` sealed.
- [x] **`TP-02` Wave S1 — High-Intensity Scale & Fault Hammer (`H1–H7`):**
  - `H1`: `:8090` `SOPK_BATCH_TIMEOUT_MS = 20_000` (single-card `4_500` preserved), `concurrency=2`, 5x `Retry-After` backoff + adaptive half-batch split (`fasb-cli/src/stage1_sopk_filter.ts:107`, `fisb-cli/src/stage1_sopk_filter.ts:171`).
  - `H2`: SQLite WAL `PRAGMA busy_timeout = 15000` FIRST + conditional WAL + 8x jittered retry + `writeTx.immediate()` + `--db <sqlite>` + atomic Pass-2 `renameSync` (`fasb-cli/src/scope_memory.ts:206`, `fisb-cli/src/scope_memory.ts:206`, `fasb-cli/src/stage0_distiller.ts:732`). Verified `0/10` WAL crashes (`50/50` rows).
  - `H3`: `800KB` `#lines=start-end` virtual transcript slicing (`fisb-cli/src/stage2_thanatos_kernel.ts:145`). Verified `1.5MB` real transcript (`243s`, `0` stderr, `3` shards, `21/21` cards citing exact line `1155`).
  - `H4`: Polyglot `.pine` parser + Detector 7 `PINE_LOOKAHEAD_REPAINT` (`FAC-AP-13`), un-skipped `scripts/`, ancestor-pkg Python blast (`fasb-cli/src/adapters/graphify.ts:58-488`), Python ternary/`nan_to_num` zero-infill. Verified live `244`-file / `6.7MB` repo (`448s`, `0` stderr, `10/10` recall, `0` FP, TS & Py `h1=1,h2=1,h3=1`).
  - `H5–H7`: Post-scan deterministic priority queueing + `--full` + 250-file Stage-0 cap (`fasb-cli/src/stage2_thanatos_kernel.ts:1672`).
- [x] **`TP-02` Wave S2 — Live Adversarial `bwrap` Helium Container (`fasb-fisb-stress-l5b`, KEPT ALIVE):**
  - Sabotaged 15-module polyglot repo + derailed blueprint converged end-to-end strictly from `fisb`/`fasb` output cards: `fisb_r1 7->0` (`0.9524`), `fasb_r1 25->0` (`0.6703`, `7/7` TS tests + `tsc` + Py green, `15/15` modules preserved), `fisb_postbuild FIC_ALIGNED (0.9595)`, native `session_transcript.md` + visual PNG `sha256:9b26fd79...`.
- [x] **`TP-02` Wave S3 — Concurrent Swarm + Polish (`P1–P3`) + Implicit-Spec FP Guard + Zero-Skip Full Suites + `v2.0.3` Checkpoints:**
  - `S3-B`: `N=6` simultaneous live `3 fasb + 3 fisb` `--db` swarm: `6/6` pass in `80s`, `0` stderr, `6/6` WAL rows.
  - `P1–P3` + Implicit-Spec FP Guard: `.pine` fence + `FAC-AP-13` (`fasb-cli/src/atomic_bug_emitter.ts:67-125`), `resolveEffectiveBlastSummary` (`fasb-cli/src/stage3_fcp_engine.ts:359-390`), `mergeOrEnrichRawBug` (`fasb-cli/src/stage2_thanatos_kernel.ts:1518-1560`), implicit-spec guard (`src/stage0_distiller.ts:213`, `src/stage2_thanatos_kernel.ts:1205`).
  - Zero-skip unfiltered suites: `fasb-cli` **47/47 (`335 expect()`, `task-61319.log`)** + `fisb-cli` **47/47 (`492 expect()`, `task-61210.log`)**.
  - Sealed dual checkpoints `b9f31c2` (`FASB-v2.0.3-LeviathanBattleHardened-244FilePolyglotSwarmVerified`) & `266f463` (`FISB-v2.0.3-LeviathanBattleHardened-MultiMbTxSwarmVerified`) + bit-exact `git archive` SHA proof + Plane-5 Graphify snapshots.

## ACTIVE (In Progress Right Now)
- [ ] Complete 5-Brain Multi-Brain flush (`Brain 3` 19-micro build-log + `ER-2` + durable facts + 5-graph bridge, `Brain 4` Semantica decisions, `Brain 2` Ars Umbris proposals, `Brain 1` reflexes + CSA + rolling checkpoint) and run `GATE B1..B8` for BOTH repos.

## BACKLOG (Operator-Prioritized Next Builds Using `fasb` & `fisb` v2.0.3)
- [ ] **P0:** Audit & resume pre-crash overhaul tracks (`EpochSeal v7.2` rebuild once peer `f88a9b52-a4f` clears `v6.3.2`/`v7.1`, `FIC/FIA/AFMC` textbook+blueprint+host-conduit promotion, `Plutus Vision Evolved` Sprint 4) strictly gated by `fisb` (`EXIT=0`) -> build -> `fasb --full` (`EXIT=0`).
- [ ] **P1 (Deferred):** Phase-2 proactive runtime hook firewall (`PreToolUse`/`Stop`) + Puffer Angels trained on accumulated real WAL audit telemetry.
- [ ] **P2 (Operator-Gated):** Approve Brain-2 AU mailbox proposals + authorize teardown of alive containers `fasb-fisb-live-e2e` and `fasb-fisb-stress-l5b`.

## [2026-12-22 17:54] SNAPSHOT — Task Queue (DONE / ACTIVE / BACKLOG as of v2.1.0)
tags: task-queue,snapshot,v2.1.0,ce58ebf,8902228,ac7fc87

(AGY)

# TASK QUEUE — FASB v2.1.0, FISB v2.1.0 & FAC v1.0.2 (2026-12-22)

## DONE (Sealed Clean on Committed `HEAD`s — `DIRTY=[]`)
- **[DONE · FAC v1.0.2 · `ce58ebf`]** Surgical YAML castration (`YAML_FORBIDDEN`) in `fac-ts/src/mpse_validator.ts:14-100` & `fac-py/src/fac_core/mpse_validator.py`; migrated `cards/FAC-AX-01..12` to `24` pure `.json`+`.md` files (`80..89`L each); fixed `FAC-AX-12` `.jesl.md`/`320w` drift; verified `7/7` TS + `5/5` Effect + `11/11` Py + `12/12` MPSE + `24/24` parity (`max_delta=7.1e-15`).
- **[DONE · Track 1 `v2.0.4` · `526c8a4` / `cea3fc5`]** Built 3-chokepoint `JeslOutputGateFirewall` (`src/jesl_output_gate.ts:1-914` in both CLIs): global `YAML_FORBIDDEN`, `.jesl.md` ban, 1:1 `BUG-NNNN-<slug>.jesl.json` (`24..1600`c `notes` + zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec` + unified `pass2_fcp_enrichment`) + dense Aether `.md` (bounded Pass-2 footer, zero `.replace()`), Stage-0 `J_in[]` post-SOPK reconciliation, closed `I-1..I-5`, deleted dead `.tmpl.md` files. Verified full unfiltered `50/50` (`380 expect()`) + `49/49` (`527 expect()`) + `ablation_canary_probe.py` `6/6`.
- **[DONE · Skills & Blueprints Sync]** Updated `~/.gemini/config/skills/mpse-card-writing/SKILL.md`, `fasb-cli/skill/SKILL.md`, `fisb-cli/skill/SKILL.md`, `FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md`, and `FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md` to `v2.1.0` pure JSON+MD contract.
- **[DONE · Intercom Handoff `seq=#93`]** Delivered binary `PreToolUse` `YAML_FORBIDDEN` hook specification to plugin owner `AG SETUP` (`6086367e`; `delivered: true, read: true`).
- **[DONE · Track 2 `v2.1.0` · `8902228` / `ac7fc87`]** Added strictly additive read-only `AU: JESL` (`102`) + `AU: MPSE` (`113`) positive controls (`fasb-cli/src/adapters/jesl_mpse_canon.ts:1-146`, `fisb-cli/src/adapters/arsumbris.ts:143-260`), `8` FASB reactive detectors (`fasb-cli/src/detectors/jesl_mpse_foundation_detectors.ts:1-1029`), `4` FISB proactive spec/CoT detectors (`fisb-cli/src/detectors/jesl_mpse_spec_detectors.ts:1-178`), NUL-safe `rg --text` (`fasb-cli/src/adapters/rg.ts:130-150`), and AP-4 multi-line `rg` (`fisb-cli/src/adapters/rg.ts:183-218`).
- **[DONE · 5-Round 4-Way Convergence (`EN-18..EN-21`)]** Fixed all 14 real bugs surfaced by live self+cross meta-audits (including `au-mailbox/approved`, `ShellLive` `exec:`, `\x00` `rg` crash, `FAC_DAG_CYCLE`, Tier-1 `"systemone-8090-judge"` leak, Chokepoint-3 companion JSON, fail-open `pass2Annotated`, single-shard `reviewedCleanCards`, unmasked CoT RCA, split `TextDecoder` / JSON-RPC ID ordering, line-anchored Pass-2 markers, fail-closed canon/law loader, AP-4 multi-line `rg`). Round 5 `meta_audit_gate.py` (`task-62357.log`): **`4/4` PASS, `0` defects, `EXIT=0`**.
- **[DONE · Live Zero-LLM & Smoke Proofs]** Verified `fasb audit jesl-v3-kernel` (`83` pairs, `0` YAML), `jesl-v3-kernel validate` (`EXIT=0 ok`) & `fta-eval` (`EXIT=1`, `0` LLM) on `BUG-0009`, and `fisb audit /tmp/fisb_v210_hist_bp.md` (`7` pairs, `0` YAML).
- **[DONE · Multi-Brain & Semantica]** Synced Brain 1 TDAI (`msg-8a185bb667c9`, `msg-7cf62ae4f47b`), Brain 4 Semantica (`fasb-fisb-system-brains-failures` 6/6 `SEALED`; `fasb-fisb-system-brains` `99e8f4e2` `PROVISIONAL`), and Brain 3 Build-Log 19 micro-threads + Report v4 (`ER-3`, Stage 7a `EXIT=0`).

## ACTIVE (In Flight Right Now)
- **[ACTIVE · Stage 7b Blind Audit + Build-Log Gate B1..B8]** Complete independent zero-context Stage 7b review (`60de8f85`) on `FASB_FISB_FAC_Engineering_Report_v4.md`, persist verbatim `ER-3` into `micro/engineering-reports`, mirror 19/19 micro-threads 1-way `Threads -> TDAI`, and pass `GATE B1..B8` (`EXIT=0`).

## BACKLOG (Prioritized)
1. **[P1 · Optional Re-Stamp]** Re-run full unfiltered `bun test` (`w2` included) + `ablation_canary_probe.py` (`6/6`) on `8902228`/`ac7fc87` (closes Residual #2).
2. **[P1 · Wave 1A]** Remediate `jesl-v3-kernel` from the 83 live atomic `.jesl.json` cards to `EXIT=0 FRACTAL_VERIFIED`.
3. **[P1 · Wave 1B]** Run `fisb`/`fasb` `v2.1.0` audits & rebuilds on `afmc-v2`, `fia-fta-core`, and `fic-runtime-v2`.
4. **[P2 · Optional Re-Stamp]** Run fresh `v2.1.0` `L5b` `bwrap` consumer-agent container session + `VC-3` checkpoint (closes Residual #3).
5. **[P2 · External Peer Dependency]** Verify `AG SETUP` lands host-global binary `PreToolUse` `YAML_FORBIDDEN` hook in `antigravity-swe-core` (`seq=#93`, Residual #1).
6. **[P3 · Deferred]** Phase-2 runtime hooks / Puffer Angels integration after Wave 1 mileage; container teardown of `fasb-fisb-live-e2e` / `fasb-fisb-stress-l5b` only on explicit operator sign-off.

## [2026-12-23 01:35] TASK_QUEUE — Phase 0 (A1..A3), Wave 1 (B1..B4) & Workstream A 100% DONE
tags: task-queue,v2.1.1,wave-1,workstream-a,done

(AGY)

## TASK QUEUE SNAPSHOT — Phase 0 + Wave 1 + Workstream A 100% DONE (`2026-12-23`)

### DONE (Verified & Sealed With Executed Receipts + Annotated Tags)
- **[DONE · A1]** Tighten `TRIAGE_RED_FLOOR` `0.75 -> 0.65` across `fasb-cli/src/stage1_sopk_filter.ts:14`, `fisb-cli/src/stage1_sopk_filter.ts:14`, `fisb-cli/src/stage3_fcp_engine.ts:491`, unit tests, skills, and Blueprints v2.
- **[DONE · A2]** Close Residual #4 (`validate` file-path hint) in `fasb-cli/src/atomic_bug_emitter.ts:217` & `fisb-cli/src/atomic_derail_emitter.ts:164`.
- **[DONE · A3]** Full unfiltered `fasb-cli` `bun test` (`53/53`, `447` expects), `fisb-cli` `bun test` (`52/52`), `ablation_canary_probe.py` (`6/6`), `meta_audit_gate.py` (`4/4`), `VC-3` PNG (`1560x960`, `SHA256=64cd8396…`, native `read_file` verified), and `agy-checkpoint commit` + `sync-graph --codegraph` + bit-exact `git archive` restore on `fractal-architecture-core@c7b8470`, `fasb-cli@e843bef`, `fisb-cli@b66c4f3` (all `ok=True, dirtyCount=0`).
- **[DONE · A3-SKILL]** Updated `$HOME/.gemini/config/skills/update-build-log/SKILL.md` with mandatory `GATE B9` `agy-checkpoint` annotated tag parity law (`CHECKPOINT_TAG_DEFERRED` required for WIP).
- **[DONE · B1]** Overhauled `jesl-v3-kernel` (`e42c66b -> 9c23544`, `JESL-v3-Wave1A-ZeroBugs-519Tests-Verified`): `83 -> 0` live `FASB v2.1.1` bugs (`FRACTAL_VERIFIED matrix=0.7963`, `129` nodes), 8-edge `FAC_DAG_CYCLE` broken, 7 dummy `*Live` stubs replaced, obsolete `nodes/stubs.ts` deleted (`24/24` real nodes in `nodes/index.ts`), `npx tsc --noEmit` `EXIT=0`, `519/519` `vitest` (`50/50` files), `6/6` `kernels/testing-pipeline/proof.ts`, CLI `validate <file>/-` `ok`, `fta-eval -` `ALLOW`/`HARD_DENY`, `VC-4` sealed (`ok=True, dirtyCount=0`).
- **[DONE · B2]** Overhauled `fia-fta-core` (`8e1766e -> 3bc328f`, `FIA-FTA-v2-Wave1B-FacSdk-ZeroBugs-Verified`): killed shadow `DecisionMatrix`/`CauchyFactorGraph` (`-1,496` LOC -> `fac_core`), added CLI (`src/fia_fta_core/cli.py`), fixed 6 phantom paths in `UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md`, `16/16` `pytest`, `FASB 0.9467`, `FISB 0.9109`, `VC-4` sealed (`ok=True, dirtyCount=0`).
- **[DONE · B3]** Overhauled `fic-runtime-v2` (`fc459b2 -> edc1d2f`, `FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified`): closed 4 exception swallows, fail-closed `boot_injector.py` SHA-256 verification, authored `docs/FIC_RUNTIME_V2_SPEC.md`, `7/7` `pytest`, `FASB 0.7651`, `FISB 0.9460`, `VC-4` sealed (`ok=True, dirtyCount=0`).
- **[DONE · B4]** Overhauled `afmc-v2` (`282caa6 -> 339e4cc`, `AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified`): canonical **Aether Fractal Machine Code**, closed 2 bench swallows (`tools/afmc_live_acp_bench.py`), hardened `verify_compiler.py`, authored `docs/AFMC_V2_SPEC.md`, `19/19` `pytest`, `FASB 0.7819`, `FISB 0.9366`, `VC-4` sealed (`ok=True, dirtyCount=0`).
- **[DONE · Workstream A]** Zero-hardcode dynamic light-tier auto-detection live across `~/.local/bin/agy-resolve-model` (`4/4` live + synthetic Oxygen/Argon/Diamond), 4 `antigravity-swe-core` files (`TEMPORAL_TICKET_FSM_SUITE 10/10`), 4 `epochseal-continuity` wrapper files (`0/46` upstream MiMo-Code touched, `mimocode-memory-core bun test 32/32` x3 runs), `~/.gemini/config/state/epochseal_config.json` (`"auto:light"`), synced once & frozen to `AG SETUP` (`seq=#101`).
- **[DONE · CLOSEOUT]** Wrote `walkthrough.md`, generated & Stage-7a audited `FASB_FISB_FAC_Engineering_Report_v5.md` (`ER-4`), flushed all 19 build-log micro-threads + durable facts + 1-way TDAI mirror + `GATE B1..B9`.

### ACTIVE
- None — awaiting operator's next Wave 2 directive (e.g., Plutus Vision Evolved live `FASB`/`FISB` Sprint 3 audit or Discord report push).

### BACKLOG (Prioritized)
1. **P1 (`Wave 2A`):** Run live `FASB`/`FISB v2.1.1` audit + Sprint 3 chart-polish convergence on `plutus-vision-evolved`.
2. **P2 (`Wave 2B` — Peer `AG SETUP` Owned):** Host-global `PreToolUse` `YAML_FORBIDDEN` hook in `antigravity-swe-core` (`seq=#93`, queued after `AG SETUP` promotes `epoch-seal-v632-hotfix`).
3. **P3 (`Wave 2C` — Deferred Until FATE Overhaul Complete):** Optional fresh `v2.1.1` `L5b` `bwrap` consumer-agent session.
4. **P3 (`Wave 2D`):** Wire `tdai_client` import path into `agy-checkpoint sync-graph` binary environment.
