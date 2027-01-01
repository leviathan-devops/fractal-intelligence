### micro/failure-log — failure-log

tags: failure-log,verbatim-rejections,f-01,f-04

## [2026-12-21 23:16] F-01..F-04 Verbatim Operator Rejections & Failure Records
tags: failure-log,verbatim-rejections,f-01,f-04

(AGY)

### F-01 — Early Report v1 Stubbed Pseudocode / Half-Complete Theater Rejection (2026-12-19)
- **What happened:** `"What the fuck is this why is this only half complete stubbed pseudocode and not FULLY PRODUCTION GRADE FUCKING TARGET LIKE I EXPLCITLY SAID TO BUILD ON THE EXACT PROCESS I OUTLONED"` / `"COMPLETE FAILURE PUNISH YOIRSELF OPERATE CORRECTTL SHAME ON YOI BUILD THIS CORRCETLY I ALREADY GAVE INSTRUCTIONS FUCKING EXECUTE THIS CORRVETLY YOU FUXKING DEGENERATE"`
- **Found:** Operator review of initial Report v1 & Wave 1/2 partial implementation.
- **Root cause:** Rushed to ship a report before completing full production Stage-0..Stage-3 wiring, real persistent `opencode acp` sessions, `:8090` live SOPK calls, and self/cross meta-audit convergence.
- **Impact:** Forced full re-execution of Waves 0..4, 4-way live self+cross audit convergence (`0` bugs across all 4 cells), and 6/6 anti-lobotomy canary verification.
- **Disposition:** FIXED+PROVEN (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `42/42` + `44/44` live suites green).

### F-02 — 1D Vector Flattening Regression During Design (BM-TCA vs 1D Vector) (2026-12-18)
- **What happened:** `"You've literally just committed the exact fucking theatrical defect that we're trying to fucking kill. We already covered this multiple compactions ago. Log this failure data immediately. Same fucking impulse again. It's exactly the fucking kind of bullshit the FISB and FIC needs to catch."`
- **Found:** Operator caught early 320-param 1D `R^16` vector proposal in FASB/FISB architecture design.
- **Root cause:** Defaulted to convenient flat `16`-dim vector instead of stratified 4-plane `FacPlaneTensor4x6` (`[N, P=4, D=6]`) with per-plane `ValidMask`.
- **Impact:** Directly triggered replacement with `272`-parameter 3D Bilinear Masked Tensor Cross-Attention (`BM-TCA`) inside frozen `FAC v1.0` (`ff4d21d2` / `1bd98cd`).
- **Disposition:** FIXED+PROVEN (`fractal-architecture-core@1bd98cd`, tri-parity `<1e-6` verified).

### F-03 — `opencode run` Ephemeral One-Liner Ban Violation (2026-12-18)
- **What happened:** `"'opencode run' NO. THIS IS FUCKING BANNED. NO 'RUN' OR 'PRINT' TYPE FUCKING BULLSHIT SPAWN A *REAL* FYCKING AGENT NOT A FUCKING SINGLE LINE EPHEMERAL SCRIPT"`
- **Found:** Operator caught ephemeral `opencode run` transport draft in early blueprint sketch.
- **Root cause:** Cargo-culted single-shot CLI invocation instead of persistent multi-turn JSON-RPC `opencode acp` sessions holding a 1M context window across 250k shards.
- **Impact:** Re-architected `aether_acp_harness.ts` cleanly onto persistent `opencode acp` JSON-RPC 2.0 sessions with flat `<=4` worker pool and banned `opencode run`/`--print` mechanically.
- **Disposition:** FIXED+PROVEN (`fasb-cli/src/aether_acp_harness.ts:1-886`, `fisb-cli/src/aether_acp_harness.ts:1-912`).

### F-04 — Report v2 Book-Report Omissions & Missing Real Consumer-Agent L5b Runtime Evidence (2026-12-21)
- **What happened:** `"ok this entire engineering report is still weak sauce just a list of 'what' and basically 0 'how' where the fuck is the actual data that shows me HOW EVERYTHIGN WORKS DIRECTLY DERIVED FROM THE /runtime-testing THAT WAS DONE. WHAT IS STILL FUCKED IN THE SKILL THAT IS CAUSING YOU TO OMIT ALL OF THE DATA I NEED IN ORDER TO MAKE DECISIONS. I STILL HAVE NO FUCKING DIEA HOW ANYTHING WORKS THIS IS STILL A FUCKING BOOK REPORT"`
- **Found:** Operator reviewed `FASB_FISB_FAC_Engineering_Report_v2.md`, saw lines 1–36 truncated `BUG-0001` card, missing `Aether Agent Notes`, and absence of a real consumer-agent container lifecycle test.
- **Root cause:** (1) `engineering-report` & `authoritative-container-testing-framework` lacked mandatory Lock 22 `L5b` live consumer-agent lifecycle, un-truncated artifact rule, and `show_me_completeness_audit.py` accepted vacuous empty `cards_expected` & truncated excerpts; (2) `fasb-cli`/`fisb-cli` had `D1–D5` & `D8` live defects unexposed by unit tests.
- **Impact:** Triggered full real `bwrap` container build (`fasb-fisb-live-e2e`), 6 live tool fixes (`D1–D5`, `D8`), universal `X`-placeholder overhaul of 7 skills + `show_me_completeness_audit.py v3.5` (`10/10` selftest PASS), and verified Report v3 (`d673abe47115...`, operator accepted: `"Okay, this is a proper engineering report, finally"`).
- **Disposition:** FIXED+PROVEN (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `show_me_completeness_audit.py v3.5`).

## [2026-12-22 01:25] F-05..F-09 High-Intensity Stress Failures & Resolutions
tags: failure-log,f-05,f-09,scale-hardening,swarm,wal,sopk

(AGY)

### F-05 — Live 244-File Polyglot Audit Aborted at 83s on `:8090` Timeout (`task-61006`, 2026-12-21)
- **What happened:** `FASB_SYSTEMONE_UNAVAILABLE: The operation was aborted.` aborted Wave S1-C live audit on the 244-file polyglot repo (`jesl-v3-kernel` + `plutus-vision-evolved`), followed by `HTTP 503` on 4-way batch bursts (`task-61092`).
- **Found:** Wave S1-C scale hammer against `v2.0.2` (`28f8316`).
- **Root cause:** 12-question `:8090` batches averaged `~9.7s`, exceeding hardcoded `4.5s` timeout + 4-way concurrency burst.
- **Impact:** Any operator-scale repo (`>= 12` Stage-0 cards) would fail closed in Stage 1.
- **Disposition:** FIXED+PROVEN — `2e14c91` / `b9f31c2` (`fasb-cli`) & `e28b079` / `266f463` (`fisb-cli`); S1-C passed `21` `:8090` batches with `0` errors (`10/10` recall).

### F-06 — 67% SQLite WAL Crash Rate Under Concurrent Swarm Load (`S1-A`, 2026-12-21)
- **What happened:** `4/6` parallel `recordAetherRun` workers crashed with `FASB_SCOPE_CORRUPT: database is locked`.
- **Found:** Wave S1-A concurrent WAL hammer against `28f8316`.
- **Root cause:** `PRAGMA journal_mode = WAL` / `quick_check` executed before `PRAGMA busy_timeout`.
- **Impact:** Would corrupt/crash concurrent Kraken worker audits sharing a ledger.
- **Disposition:** FIXED+PROVEN — `2e14c91` & `e28b079`; S1-A `N=10` `0/10` fail (`50/50` rows) + S3-B `N=6` live swarm `6/6` pass in `80s`.

### F-07 — `1.5MB` Real-Scale Transcript Crashed `FISB_SHARD_OVERFLOW` (`task-61009`, 2026-12-21)
- **What happened:** Live `fisb` crashed `EXIT=1 FISB_SHARD_OVERFLOW` on a real-scale `1.5MB` Antigravity session transcript.
- **Found:** Wave S1-D1 multi-MB transcript stress test against `d1e3e0b`.
- **Root cause:** Single-file shard sizing rejected `>250k`-token files without slicing across virtual line ranges.
- **Impact:** Blocked `fisb` from auditing long-running Antigravity sessions (`>1MB` transcripts).
- **Disposition:** FIXED+PROVEN — `e28b079` / `266f463`; S1-D1 passed in `243s` (`3` shards, `21/21` cards, exact line `1155` citation).

### F-08 — Concurrent Swarm Shared-`--out` Pass-2 Artifact Clobber (`task-61157`, 2026-12-21)
- **What happened:** `FASB_PASS2_VERIFY_FAIL` when concurrent `FASB_2` and `FISB_1` processes shared one `--out` directory.
- **Found:** Wave S3-B initial `N=6` live swarm launch.
- **Root cause:** Non-atomic in-place overwrites on shared `mpse_cards/` + missing `--db <sqlite>` separation between shared WAL DB and per-worker `--out`.
- **Impact:** Swarm workers sharing a ledger couldn't isolate per-run artifact trees cleanly.
- **Disposition:** FIXED+PROVEN — Added `--db <sqlite>` flag to both CLIs + atomic temp-file `renameSync` in `enrichMpseCardsPass2` (`2e14c91`, `e28b079`); `task-61201` passed `6/6` in `80s` (`0` stderr).

### F-09 — Post-Polish Full Unfiltered Suite Caught Stochastic Implicit-Spec FP (`task-61296`, 2026-12-22)
- **What happened:** `test_c1_adversarial_atk2b_indirect_headless_opencode_run:611` failed (`Expected: 0, Received: 2`) on clean 3-line `src/acp_ok.ts` with no `--spec`.
- **Found:** Zero-skip full 7-file `bun test` run after P1–P3 polish.
- **Root cause:** Stage-0 invented unrequested product/typing requirements when `--spec` was absent, causing occasional `SEMANTIC_SPEC_BETRAYAL` false positives.
- **Impact:** Clean helper modules audited without `--spec` suffered intermittent `EXIT=2` false positives.
- **Disposition:** FIXED+PROVEN — Tightened implicit-spec guards in `stage0_distiller.ts:213` & `stage2_thanatos_kernel.ts:1205` (`2e14c91`); final unfiltered suite `task-61319` passed **47/47 (`335 expect()`)**.

## [2026-12-22 12:56] F-10 — .jesl.md Fake-JESL Shortcut & 5 Cascading Schema Infections
tags: failure-log,f-10,jesl-md,schema-infection,forensic

(AGY)

### F-10 — `.jesl.md` Fake-JESL YAML/Markdown Hybrid Shortcut & 5 Cascading Schema Infections (`2026-12-22`)
- **What happened (VERBATIM operator callout):** `".jesl.md" why is this a .md and not a .json i don't understand the J in JESL literally stand for JSON and the JESL cards are literally structured JSON - is there a reason why this is .md and not .json eplain what is happening here the entire point is that a JESL card can be input into a JESL kernel w/ 0 LLM inference and work deterministically im confused why these are being anchored as markdowns` ... `yeah exactly. what the fuck. log this failure data immediately /update-semantica /update-thread and then clean this up and scan /forensic-analysis if theres any other infected bullshit in the codebase and schema full of lazy shortcuts that will break everything`
- **Found:** Operator inspection of live `fasb-cli v2.0.3` (`b9f31c2`) baseline audit output `BUG-0005-row-as-proof-theater.jesl.md` followed by hostile forensic scan (`654b2a84`).
- **Root cause:** Blueprint v2 (`FASB:170,270`, `FISB:174,275`) fused "JESL card at top + Markdown MPSE report underneath" into a single YAML-frontmatter `.jesl.md` file instead of emitting paired pure RFC 8259 `.jesl.json` (executable by `jesl-v3-kernel` with 0 LLM inference + mandatory `notes`) and rendered `.md` view. Forensic scan also exposed: stale `UNTRIAGED` Stage-0 `input_jesl_cards.json` + dead `input_jesl_card.schema.json`, FISB Pass-2 regex-patching leaving YAML `ripwire_blast_hops` stale + non-idempotent report appends, optional/missing `notes` across JSON/SQLite/inspect, unescaped YAML interpolation, non-atomic JSON writes, FASB vs FISB Pass-2 key drift, and `FAC-AX-12` `.jesl.md` + `fac_320w` bleed.
- **Impact:** Zero atomic bug cards emitted by `fasb`/`fisb` v2.0.3 can be executed directly by a `0`-LLM mechanical `jesl-v3-kernel`; any non-Aether downstream consumer breaks immediately on `JSON.parse()`.
- **Disposition:** OPEN — Logged to Semantica `fasb-fisb-system-brains-failures` + Threads; awaiting operator approval of overhauled Output-Gate Firewall design & Blast Report before executing `v2.0.4` clean overhaul.

## [2026-12-22 17:51] F-10 Closed (FIXED+PROVEN) & F-11 14-Defect Self-Audit Convergence Closure
tags: failure-log,f-10-closed,f-11,v2.1.0,convergence

(AGY)

### F-10 (STATUS UPDATE) — `.jesl.md` Fake-JESL YAML/Markdown Hybrid Shortcut & 5 Cascading Schema Infections (`2026-12-22`)
- **Disposition Updated (`OPEN -> FIXED+PROVEN`):** Closed across `fractal-architecture-core@ce58ebf` (`v1.0.2`), `fasb-cli@526c8a4` -> `8902228` (`v2.1.0`), and `fisb-cli@cea3fc5` -> `ac7fc87` (`v2.1.0`). YAML frontmatter & `.yaml`/`.yml`/`.jesl.md` writes permanently blocked (`YAML_FORBIDDEN` + 3-chokepoint `JeslOutputGateFirewall`), `FAC-AX-01..12` migrated to `24` pure `.json`+`.md` files (`12/12` valid, `24/24` parity), and live `BUG-0009-jesl-stub-capability-live.jesl.json` executed cleanly through `jesl-v3-kernel validate` (`EXIT=0 ok`) and `fta-eval` (`EXIT=1`, `0` LLM). Host-global `PreToolUse` `YAML_FORBIDDEN` hook handed off to plugin owner `AG SETUP` (`seq=#93`, `delivered: true, read: true`).

### F-11 — 14 Real Runtime, Security & Protocol Defects Surfaced During Track 2 `v2.1.0` Self/Cross Convergence (`2026-12-22`)
- **What happened:** Live 4-way self+cross meta-audits (`meta_audit_gate.py` Rounds 1–4) plus live `fasb audit jesl-v3-kernel` failed with real defects including `au-mailbox/approved` phantom-citation false positives, `Bun.spawnSync` crash on `\x00` NUL bytes, `fisb-cli` static import cycle, `"systemone-8090-judge"` inside Tier-1 allowlist, fail-open `pass2Annotated`, shared `TextDecoder` / JSON-RPC 2.0 ID collision, inline Pass-2 marker collision, silent canon `try/catch`, and AP-4 first-line-only multi-line quote bypass.
- **Found:** Live 4-way `meta_audit_gate.py` Rounds 1–4 + live `jesl-v3-kernel` audit after landing Track 2 `v2.1.0`.
- **Root cause:** Unit tests used clean single-line fixtures and mocked I/O streams that masked real multi-line, binary-NUL, approved-mailbox, and concurrent JSON-RPC edge cases (`EN-19..EN-21`).
- **Impact:** Required 4 iterative fix-and-re-audit rounds before achieving true zero-defect 4-way convergence.
- **Disposition:** **`FIXED+PROVEN`** — Committed cleanly in `fasb-cli@8902228` and `fisb-cli@ac7fc87`; Round 5 `meta_audit_gate.py` (`task-62357.log`) passed **`4/4` cells, `0` defects, `EXIT=0`**, Graphify `cycleDetected=false`, `FORBIDDEN_FILES=0`.

## [2026-12-23 01:34] F-12 (Static Hydrogen Pin Recurrence) & F-13 (jesl-v3-kernel 83->0 & Dead stubs.ts)
tags: failure-log,f-12,f-13,dynamic-light-tier,jesl-v3-kernel

(AGY)

### F-12 — Recurring Hardcoded `gemini-4-hydrogen` Light-Tier Pin & Effort-Suffix Tier Misclassification (`2026-12-22`)
- **What happened:** Operator verbatim: `"GetFlash, fix this. This is stupid. I thought we fixed this already. Why is this still hardcoded to hydrogen? ... Yesterday it was hydrogen, today it's helium, tomorrow it'll be something else, who knows, oxygen maybe. ... Fix it immediately properly and then fucking make sure that I don't see this bug again."` Followed by scope check: `"Why are you editing memo code memory core ? This seems like major scope drift. ... Explain what you are doing."`
- **Found:** Operator caught subagent launching on `gemini-4-hydrogen` despite `gemini-helium` being live, and flagged edits touching `mimocode-memory-core`.
- **Root cause:** Static `"gemini-4-hydrogen"` defaults survived in 8 host/plugin wrapper files (`antigravity-swe-core` x4, `epochseal-continuity` x4 incl. `host-shim/config.ts` & `epoch-memory-cli.ts`, `0/46` upstream files) + `temporal_ticket_fsm.classify_model_tier()` matched `"medium"` against `-medium` effort suffixes.
- **Impact:** Repeated manual debugging across 6+ incidents; eroded trust when wrapper edits were not explained preemptively.
- **Disposition:** `FIXED+PROVEN` — Live `~/.local/bin/agy-resolve-model` (4/4 live+synthetic Oxygen/Argon/Diamond pass), `TEMPORAL_TICKET_FSM_SUITE` `10/10 PASS`, `mimocode-memory-core` `bun test` `32/32 PASS` (3/3 consecutive runs, `46/46` provenance clean, `D5` green), live stdio MCP auto-upgrade `gemini-4-hydrogen-high -> gemini-helium-high`, mirrored once & frozen to `AG SETUP` (`seq=#101`).

### F-13 — `jesl-v3-kernel` Baseline `83` Live Defects & Obsolete `nodes/stubs.ts` Blocked Wave 1A (`2026-12-22 – 2026-12-23`)
- **What happened:** First live `FASB v2.1.0`/`v2.1.1` audits against `jesl-v3-kernel@e42c66b` returned `EXIT=2 SHIP_BLOCKED` (`83` bugs: `47 CRITICAL`, `32 HIGH`, `4 MEDIUM`, 8-edge `FAC_DAG_CYCLE`, 7 dummy `*Live` stubs), and even after closing all `83` -> `0` Stage-2 bugs, `final7` stayed `SHIP_BLOCKED` because `:8090` scored dead legacy `nodes/stubs.ts` at `p=0.71 >= 0.65`.
- **Found:** Live iterative `FASB v2.1.1` runs (`final5` -> `final9`) during Wave 1A coordinator verification.
- **Root cause:** Legacy pre-implementation stub file `nodes/stubs.ts` (all 24 kinds already shadowed by real nodes in `nodes/index.ts:113`), plus fail-open shortcuts across `core/caps.ts`, `core/executor.ts`, `core/bus.ts`, `wraps/{effect-lsp,artifact-gate}.ts`, `mpse/kernel-emit.ts`, `kernels/{bible-to-spec,verify}/activities.ts`.
- **Impact:** 9 convergence iterations (`83 -> 19 -> 5 -> 1 -> 0`) before `jesl-v3-kernel` cleared `FRACTAL_VERIFIED`.
- **Disposition:** `FIXED+PROVEN` — Commit `9c23544` (`JESL-v3-Wave1A-ZeroBugs-519Tests-Verified`): `519/519` `vitest`, `6/6` `testing-pipeline/proof.ts`, `FASB v2.1.1` `EXIT=0 FRACTAL_VERIFIED (matrix=0.7963, bugs=0, vetoes=[])`.
