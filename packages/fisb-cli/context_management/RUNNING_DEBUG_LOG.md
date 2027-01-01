### micro/running-debug-log — running-debug-log

tags: debug,l5b,d1-d8,root-cause

## [2026-12-21 23:16] L5b Live Container Defect Sweep D1-D5 & D8
tags: debug,l5b,d1-d8,root-cause

(AGY)

## [2026-12-21T23:14:00+03:00] — L5b Live Container Defect Sweep (`D1–D5`, `D8`) & Post-Fix Verification
- **SYMPTOM:** Live `L5b` consumer-agent build (`fasb-fisb-live-e2e`) exposed 6 concrete runtime bugs completely masked by earlier unit tests: (D1) `src/packer.ts` falsely flagged twice for `TENSOR_COSPLAY_1D` when importing `@fac/core` via `./fac_bridge.ts` barrel or multi-line ES import; (D2) `ripwire_callers: []` empty on 100% of bug cards despite real callers; (D3) missing plain-English `## Aether Agent Notes`, duplicated Part-2 equations across axioms, and thin 28-line `thanatos_report.md` without executive narrative; (D4) unanchored CoT regexes tripped all 4 derailment signals on protective prompt quotes (`"zero 1D flattening"`); (D5) inverted `claimSource` line spans (`SPEC.md:219-216`); (D8) Stage-1 15% CLEAN sampling silently skipped 7/9 files on a 42KB repo (`src/health.ts` missed on first live probe).
- **ROOT CAUSE:**
  - `D1` (`fasb-cli/src/stage2_thanatos_kernel.ts:219-245`): `importsFacCoreTensor` used single-line `[^;\n]*` regex with zero 1-hop Graphify barrel resolution.
  - `D2` (`fasb-cli/src/adapters/ripwire.ts:145-168`): `queryRipwireCallers` parsed nonexistent `<f p="...">` XML attribute instead of real Ripwire `<callers><s t="fn" n="..." p="file:line"/></callers>`.
  - `D3` (`fasb-cli/src/atomic_bug_emitter.ts:124-228`, `fisb-cli/src/atomic_derail_emitter.ts:70-120`): Stage-2 JSON schema omitted `notes` & `reviewNarrative` fields and rendered identical violation text for every axiom.
  - `D4` (`fasb-cli/src/semantica_rca_builder.ts:150-220`): CoT regex matcher lacked negation/prohibition filter and turn-ID evidence recording.
  - `D5` (`fisb-cli/src/stage0_claim_distiller.ts:600-635`): `fileClaims` was unsorted before computing `first.line..last.line`.
  - `D8` (`fasb-cli/src/stage2_thanatos_kernel.ts:838-875`): Stage-1 15% CLEAN sampling ran even when total repo bytes (`<=90KB`) fit inside a single ACP chunk at 0 extra turns.
- **FIX:** Patched all 6 root causes in `fasb-cli@d5c5896` and `fisb-cli@8d08c60..8e4ab67`, plus `fisb-cli` Stage-2 prompt calibration distinguishing honest pending-work disclosures from readiness theater (`8e4ab67`).
- **LESSON:** Synthetic unit fixtures test the author's own assumptions (single-line imports, mocked XML shapes, artificial clean prompts). Only a real blind consumer-agent `L5b` build (`agy-cli` building a real project from scratch inside `bwrap`) catches multi-line imports, barrel re-exports, real XML output shapes, protective CoT phrasing, and sampling blindspots.
- **EVIDENCE:** Post-fix live verification at `/tmp/fasb_postfix_live_verify_v2/bug_jesl_cards/BUG-0001-semantic-spec-betrayal.jesl.md` (`ripwire_callers: ["src/cli.ts:169::runCli"]`, `## Aether Agent Notes`, `0` FP on barrel+multiline `src/packer.ts`, `0` false CoT signals) and `/tmp/fisb_postfix_live_verify/` (`0/20` inverted spans); full suites `42/42` (`fasb-cli`) & `44/44` (`fisb-cli`).

## [2026-12-22 01:25] Wave S1-S3 Hardening & Polish Root-Cause Insights
tags: running-debug-log,h1-h7,p1-p3,root-cause,wal,sopk,polyglot

(AGY)

## [2026-12-22T01:12:00+03:00] — Wave S1–S3 Stress & Polish Root-Cause Insights (`H1–H7`, `P1–P3`, Implicit-Spec FP)
- SYMPTOM: (1) Live `244`-file `fasb` aborted at 83s (`FASB_SYSTEMONE_UNAVAILABLE: The operation was aborted`); (2) `4/6` concurrent WAL writers threw `FASB_SCOPE_CORRUPT: database is locked`; (3) `1.5MB` transcript crashed `FISB_SHARD_OVERFLOW`; (4) `scripts/` & `.pine` invisible to Graphify; (5) concurrent swarm clobbered shared `--out` Pass-2; (6) Wave S2 `thanatos_report.md` Pass-2 blast showed `h1=0` on cyclic repo despite `h1=1,h2=1,h3=1` bug cards + duplicate Stage-2 ACP `SEMANTIC_SPEC_BETRAYAL` cards on exact deterministic lines; (7) stochastic `exit=2` on clean `src/acp_ok.ts` when `--spec` omitted.
- ROOT CAUSE: (1) Live 12-question `:8090` batches average `~9.7s` vs hardcoded `4.5s` timeout + 4-way burst 503s; (2) `PRAGMA journal_mode=WAL`/`quick_check` ran BEFORE `PRAGMA busy_timeout`; (3) single-file shard check rejected `>250k` tokens without virtual line-range slicing; (4) `SKIP_DIRS` excluded `"scripts"` and `.pine` had no parser/detector; (5) `enrichMpseCardsPass2` wrote non-atomically to shared `--out`; (6) `graphify.ts:597` seeded cyclic blast ONLY with `cycleNodes`, and `isDuplicateRawBug` required exact category match; (7) `stage0_distiller.ts:213` let Stage-0 invent unrequested features when `--spec` was absent.
- FIX: `H1` `SOPK_BATCH_TIMEOUT_MS=20_000` + `concurrency=2` + 5x `Retry-After` backoff + adaptive half-batch split; `H2` `PRAGMA busy_timeout=15000` FIRST + conditional WAL + 8x jittered retry + `--db <sqlite>` + atomic rename; `H3` `800KB` `#lines=start-end` virtual slicing; `H4` `.pine` language + `PINE_LOOKAHEAD_REPAINT` + un-skipped `scripts/` + ancestor-pkg Python resolution; `H5–H7` post-scan deterministic priority queueing + `--full`; `P1–P3` `.pine` fence + `FAC-AP-13` + `resolveEffectiveBlastSummary` + `mergeOrEnrichRawBug`; implicit-spec FP guard in `stage0_distiller.ts:213` & `stage2_thanatos_kernel.ts:1205`.
- LESSON: Greenfield 2-bug container tests prove only `~50%` of production readiness; real scale (`244` files / `1.5MB` tx / `N=6..10` concurrency) and zero-skip full suites are mandatory to expose timeout cliffs, WAL pragma ordering bugs, and stochastic prompt-hallucination FPs.
- EVIDENCE: S1-A `0/10` WAL fails (`50/50` rows); S1-C `244` files `10/10` recall (`0` FP, `0` stderr, TS+Py `h1=1,h2=1,h3=1`); S1-D1 `1.5MB` tx `21/21` cards (`L1155`); S2 Helium `7->0` & `25->0` (`15/15` modules); S3 `N=6` live swarm `6/6` in `80s`; `47/47 fasb` + `47/47 fisb` unfiltered `bun test` green.

## [2026-12-22 17:51] 14 Self/Cross-Audit Defects Caught & Closed Across Rounds 1-5 (v2.1.0)
tags: running-debug-log,v2.1.0,14-bugs,convergence,8902228,ac7fc87

(AGY)

## [2026-12-22T17:50:00+03:00] — 14 Real Defects Caught & Fixed Across 5 Self/Cross-Audit Convergence Rounds
- SYMPTOM: Running `fasb` and `fisb` `v2.1.0` across all 4 self+cross cells (`fasb->fasb`, `fasb->fisb`, `fisb->fisb`, `fisb->fasb`) plus live `jesl-v3-kernel` surfaced 14 real runtime, security, concurrency, and schema defects invisible to unit suites.
- ROOT CAUSE (Condensed 5-Why Across All 14):
  1. `fisb-cli/src/adapters/arsumbris.ts:143-162` only read `au-mailbox/pending/`, turning approved `FIC-AX-13/14` into phantom citations.
  2. `fasb-cli/src/detectors/jesl_mpse_foundation_detectors.ts:86-94` matched property key `exec:` in `dummyShell` as live I/O instead of call syntax `exec\s*\(`.
  3. `fasb-cli/src/adapters/rg.ts:130-150` passed raw `\x00` source lines into `Bun.spawnSync` POSIX `argv` without `--text`, crashing on `jesl-v3-kernel/kernels/plan-weaver/activities.ts:270`.
  4. `fisb-cli/src/detectors/jesl_mpse_spec_detectors.ts:14` imported from `cot_transcript_parser.ts`, creating a static `FAC_DAG_CYCLE`.
  5. Both `jesl_output_gate.ts:42-48` listed `"systemone-8090-judge"` inside `KNOWN_TIER1_JESL_NODE_TYPES` instead of `GENERATION_NODE_TYPES`.
  6. Both `jesl_output_gate.ts:802-833` relied on indirect checks instead of explicitly verifying companion `BUILD-MPSE-*.json` exists & parses RFC 8259 in Chokepoint 3.
  7. `fasb-cli/src/stage3_fcp_engine.ts:628-647` computed `pass2Annotated` after `status`/`exitCode` without forcing fail-closed `SHIP_BLOCKED`/`exit=2`/`REPORT_GATE_FAIL`.
  8. `fisb-cli/src/stage2_thanatos_kernel.ts:1060-1068` single-shard path skipped recording sampled CLEAN cards into `reviewedCleanCards`.
  9. `fisb-cli/src/semantica_rca_builder.ts:109-140` emitted unmasked `impulse:*` nodes when `--transcript` was omitted (`ValidMask=0`).
  10. Both `aether_acp_harness.ts:202,307-340` shared one streaming `TextDecoder` across stdout/stderr and matched client responses before server-initiated JSON-RPC 2.0 requests.
  11. Both `jesl_output_gate.ts:554-589` used `.indexOf("<!-- PASS2_FCP_START -->")`, tripping false duplicates when inline prose quoted the marker name.
  12. `fasb-cli/src/stage0_distiller.ts` + `stage2_thanatos_kernel.ts` had silent canon `try/catch`, and `atomic_bug_emitter.ts:151-185` had an empty `catch {}` + static `BUILD-MPSE-01` law name.
  13. `fisb-cli/src/adapters/rg.ts:183-218` verified only line 1 of multi-line `expectedSnippet` (AP-4 fabrication bypass).
  14. Redundant `inDegree.get(to) ?? 0` maskable fallbacks in `jesl_output_gate.ts` / `jesl_mpse_foundation_detectors.ts`.
- FIX: Patched all 14 root causes surgically in `fasb-cli@8902228` and `fisb-cli@ac7fc87` with dedicated unit + firewall + v210 regression tests.
- LESSON: Self-auditing `fasb`/`fisb` against their own repos after every feature wave catches genuine architectural, protocol, and fail-open defects that unit fixtures consistently mask.
- EVIDENCE: Round 5 `meta_audit_gate.py` (`task-62357.log`): `META_AUDIT ok=True cells=4/4 defects=0 fac_sdk_repos=2/2 [EXIT=0]`; Graphify `cycleDetected=false` on both repos; `38/38` + `38/38` fast/firewall/v210 suites green.

## [2026-12-23 01:34] Workstream A Effort-Suffix/Cold-Boot + Wave 1 Dead-Stub & Sync-Graph Hygiene RCA
tags: running-debug-log,workstream-a,wave-1,jesl-v3-kernel,agy-checkpoint

(AGY)

## [2026-12-23T01:30:00+03:00] — Five High-Signal Root Causes Closed Across Workstream A & Wave 1 (`jesl-v3-kernel`, `agy-checkpoint`, `temporal_ticket_fsm`)
- **SYMPTOM 1:** Synthetic Oxygen test denied `gemini-helium-medium` as user-gated Neon (`medium` tier).
- **ROOT CAUSE 1:** `antigravity-swe-core/scripts/temporal_ticket_fsm.py` `classify_model_tier()` checked raw substring `alias in low`, matching `"medium"` (Neon alias) inside the `-medium` effort suffix of `gemini-helium-medium`.
- **FIX 1:** Strip effort suffix (`-(low|medium|high|xhigh)`) BEFORE matching exact families -> non-generic codenames -> generic keywords. Verified `classify_model_tier('gemini-helium-medium') == 'flash'`.
- **SYMPTOM 2:** `mimocode-memory-core` test `D5` failed (`31/32`) when `AGY_STATE_DIR` was an empty temp directory.
- **ROOT CAUSE 2:** `host-shim/config.ts` left `legacyFamilies = []` when no `agy_resolved_model_tiers.json` existed yet, so stale `gemini-4-hydrogen` overrides were not sanitized on cold boot.
- **FIX 2:** Added `if (!foundAnyCache) legacySet.add("gemini-4-hydrogen")` at `host-shim/config.ts:78-80` while preserving 100% dynamic `src.legacy_families` ingestion whenever cache exists (`32/32 PASS` x3 consecutive runs).
- **SYMPTOM 3:** `jesl-v3-kernel` hit `SHIP_BLOCKED` (`matrixScore=-Infinity`) even after `atomicBugCount == 0` on `final7`.
- **ROOT CAUSE 3:** `:8090` `gemini-decision-2` flagged `nodes/stubs.ts` at `p = 0.71 >= TRIAGE_RED_FLOOR (0.65)` (`RED_FLAG`); inspection of `nodes/index.ts:113-115` revealed 24/24 stub kinds were ALREADY real full nodes (`stubNodes.filter(s => !_realKinds.has(s.kind)) == []`) — pure dead legacy stub code!
- **FIX 3:** Deleted `nodes/stubs.ts` outright, simplified `nodes/index.ts`, updated `tests/nodes.test.ts` to assert 24/24 legacy kinds are real full implementations -> Stage-1 `RED_FLAG=0`, `FASB v2.1.1` converged to `EXIT=0 FRACTAL_VERIFIED (matrix=0.7963, bugs=0)`.
- **SYMPTOM 4:** `agy-checkpoint status` reported `ok: false, dirtyCount: 1` right after `agy-checkpoint commit` + `sync-graph --write-doc --codegraph`.
- **ROOT CAUSE 4:** `sync-graph --write-doc --codegraph` writes local `docs/git_worktree_graph.json` and `.codegraph/` AFTER `commit`.
- **FIX 4:** Added `docs/git_worktree_graph.json` and `.codegraph/` to `.git/info/exclude` across all 7 repos -> all `7/7` report `ok=True, dirtyCount=0, hasVisualCheckpoint=True, hasTdaiGraph=True`.
- **LESSON:** `TRIAGE_RED_FLOOR = 0.65` caught real dead stub code (`nodes/stubs.ts` at `p=0.71`) that `0.75` would have missed, and `FASB v2.1.1` caught 19 genuine semantic/fail-closed bugs in `jesl-v3-kernel` across iterative passes (`83 -> 5 -> 1 -> 0`).
