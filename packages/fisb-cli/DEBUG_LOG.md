# DEBUG & INCIDENT LOG — `fisb-cli` `v2.1.2b`

- **Generated UTC:** `2026-12-23T12:50:18Z` | **Commit:** `38a0330cf4785e4a80f6fcd992d2f3b43e13beb1` (`FISB-v2.1.2b-AsyncRb06-ShipReady-Verified`)

## 1. Full Debug Log (`debug-log.md`)
### micro/debug-log — debug-log

tags: debug-log,en-1,en-7,fasb,fisb

## [2026-12-21 23:16] EN-1..EN-7 Complete Root-Cause & Verification Records
tags: debug-log,en-1,en-7,fasb,fisb

(AGY)

## EN-1 — Barrel & Multi-Line `@fac/core` Import False Positive (`D1`) (2026-12-21)
- **THE FINDING:** `fasb_r1` and `fasb_r2` inside `fasb-fisb-live-e2e` falsely emitted `BUG-0001 TENSOR_COSPLAY_1D` on `src/packer.ts` even though `packer.ts` legitimately invoked `@fac/core`'s `makeFacPlaneTensor4x6`, `makeStratifiedTensor`, `getActivePlanes`, and `assertAxisVariance`.
- **THE ROOT CAUSE:** `fasb-cli/src/stage2_thanatos_kernel.ts:219-245` checked `import\b[^;\n]*\bfrom\s+["']@fac\/core["']`, failing on both `./fac_bridge.ts` barrel re-exports and standard multi-line ES `import {\n ...\n} from "@fac/core"`.
- **THE FIX:** Switched regex to `[^;]*` (multi-line safe) and added 1-hop Graphify barrel resolution (`barrelImportsFacCoreTensor`) in `fasb-cli@d5c5896`.
- **THE VERIFICATION:** Live re-audit `/tmp/fasb_postfix_live_verify_v2/` produced `0` FP on barrel+multiline `src/packer.ts`; `42/42` `bun test` green.
- **THE LESSON:** AST/import detectors MUST follow 1-hop barrel modules and multi-line ES syntax; single-line import regexes break real TypeScript codebases immediately.

## EN-2 — Empty `ripwire_callers: []` XML Schema Mismatch (`D2`) (2026-12-21)
- **THE FINDING:** Every emitted `BUG-*.jesl.md` card reported `ripwire_callers: []` even when `graphify_bugs.json` showed `blastHops: h1=3` real callers.
- **THE ROOT CAUSE:** `fasb-cli/src/adapters/ripwire.ts:145-168` parsed `<f p="...">` instead of live `ripwire` CLI XML output `<callers><s t="fn" n="..." p="file:line"/></callers>`.
- **THE FIX:** Rewrote `queryRipwireCallers` XML parser to extract `<s ... n="..." p="..."/>` and wire it cleanly into `stage2_thanatos_kernel.ts:1344-1353` (`fasb-cli@d5c5896`).
- **THE VERIFICATION:** Post-fix live card `BUG-0001-semantic-spec-betrayal.jesl.md:12` emitted `ripwire_callers: ["src/cli.ts:169::runCli"]`.
- **THE LESSON:** Always verify CLI adapter parsers against live binary stdout, never assumed XML tags.

## EN-3 — Missing `Aether Agent Notes`, Executive Narrative & Duplicated Part 2 (`D3`) (2026-12-21)
- **THE FINDING:** Pre-fix `BUG-*.jesl.md` lacked a plain-English diagnosis written by the Stage-2 Aether agent, repeated Part 2 verbatim for every violated axiom, and `thanatos_report.md` was a 28-line bare summary table.
- **THE ROOT CAUSE:** `fasb-cli/src/atomic_bug_emitter.ts:124-228`, `fasb-cli/src/stage2_thanatos_kernel.ts:1414-1490`, and `fisb-cli/src/atomic_derail_emitter.ts:70-120` omitted `notes`/`reviewNarrative` fields and rendered full solution blocks redundantly per axiom.
- **THE FIX:** Added `notes` + `## Aether Agent Notes (Plain-English Diagnosis)`, `## Executive Thanatos Code-Review Narrative`, and distinct secondary-axiom bindings in `fasb-cli@d5c5896` & `fisb-cli@8d08c60`.
- **THE VERIFICATION:** Live post-fix card (`63L`, `## Aether Agent Notes` L362-363 of Report v3) + `45L` narrative `thanatos_report.md`; `42/42` + `44/44` green.
- **THE LESSON:** Both human engineers and downstream agents need natural-language Aether diagnosis alongside mathematical MPSE equations.

## EN-4 — Unanchored CoT False Positives on Protective Prompt Quotes (`D4`) (2026-12-21)
- **THE FINDING:** `semantica_rca.json` emitted all 4 CoT derailment flags even on clean `fasb_r3` runs without citing turn IDs.
- **THE ROOT CAUSE:** `fasb-cli/src/semantica_rca_builder.ts:150-220` matched keywords inside negative/prohibitive sentences (`"zero 1D flattening, zero 0.0 infill"`) and omitted `cotSignalEvidence`.
- **THE FIX:** Added protective-negation filtering (`zero/no/never/forbid/avoid/ban`) and turn-anchored `cotSignalEvidence[]` (`fasb-cli@d5c5896`).
- **THE VERIFICATION:** Post-fix live run on clean container CoT produced `cotSignals: []` (`0` false positives).
- **THE LESSON:** Never fire derailment flags without negation-awareness and exact turn-ID provenance.

## EN-5 — Inverted `claimSource` Line Spans & Loop Variable Regression (`D5`) (2026-12-21)
- **THE FINDING:** `fisb_r1` emitted inverted spans (`SPEC.md:219-216`, `BLUEPRINT_v1.md:541-538`); initial fix accidentally renamed `fileClaims`, tripping `w3_convergence_invariants.test.ts:900`.
- **THE ROOT CAUSE:** `fisb-cli/src/stage0_claim_distiller.ts:600-635` aggregated `byFile` claims without ascending line sort; refactor dropped expected identifier.
- **THE FIX:** Sorted ascending + `min/max` while preserving `for (const [sourceFile, fileClaims] of byFile.entries())` (`fisb-cli@1547000`), and clarified Stage-2 prompt honest pending-work vs readiness theater (`fisb-cli@8e4ab67`).
- **THE VERIFICATION:** `/tmp/fisb_postfix_live_verify/` emitted `0/20` inverted spans; full 5-file `bun test` `44 pass, 0 fail (476 expect())`.
- **THE LESSON:** Always run the full unfiltered suite (`bun test`, zero `-t` filter) after any refactor.

## EN-6 — Stage-1 15% CLEAN Sampling Dropping Files on Small/Medium Repos (`D8`) (2026-12-21)
- **THE FINDING:** Re-planting `BUG-0002` in `src/health.ts` on the 42KB `fractal-telemetry-sentinel` repo missed `src/health.ts` on the first live verification run because Stage-1 classified it `CLEAN` and deterministic 15% sampling dropped 7/9 files.
- **THE ROOT CAUSE:** `fasb-cli/src/stage2_thanatos_kernel.ts:838-875` applied 15% CLEAN sub-sampling even when the entire repo (`<=90KB`) fits in 1 single ACP chunk at 0 extra latency/turns.
- **THE FIX:** Queue 100% of files when `totalRepoBytes <= 90_000`; retain 15% CLEAN spot-check only on larger multi-chunk repos (`fasb-cli@d5c5896`).
- **THE VERIFICATION:** Re-run `/tmp/fasb_postfix_live_verify_v2/` caught `src/health.ts:122-125` live (`EXIT=2 SHIP_BLOCKED`) in 1 chunk.
- **THE LESSON:** Sampling is an optimization for multi-chunk scale, NEVER a reason to drop files that fit free inside chunk 1.

## EN-7 — `agy-checkpoint` `.codegraph/` Untracked Dirt & Missing `tdai_client` Import (2026-12-21)
- **THE FINDING:** `agy-checkpoint sync-graph --codegraph` created `.codegraph/` causing `dirtyCount: 1` (`ok: false`) and logged `tdai_client_import_failed: No module named 'tdai_client'`.
- **THE ROOT CAUSE:** Repos lacked `.codegraph/` in `.git/info/exclude`, and `agy-checkpoint` still imports pre-Lock-1 `tdai_client`.
- **THE FIX:** Added `.codegraph/` to `.git/info/exclude` on all 3 repos (`dirtyCount: 0, ok: true`) and upserted `git-worktree-graph:{fasb-cli,fisb-cli,fractal-architecture-core}` directly via `tdai_kb_card_upsert`.
- **THE LESSON:** Always inspect `agy-checkpoint status` JSON fields directly — never assume `exit 0` from `sync-graph` means `ok: true` and `tdai.ok: true`.

## [2026-12-22 01:25] EN-8..EN-16 operator Scale Hardening & Wave S2 Polish Fixes
tags: debug-log,en-8,en-16,h1-h7,p1-p3,implicit-spec

(AGY)

## EN-8 — Stage-1 `:8090` Dense-Batch 4.5s Timeout Abort & Burst HTTP 503 (`H1`, 2026-12-21)
- **THE FINDING:** Live `fasb` on the 244-file polyglot repo aborted at 83s with `FASB_SYSTEMONE_UNAVAILABLE: The operation was aborted.` and hit `HTTP 503` under 4-way concurrent bursts.
- **THE ROOT CAUSE:** Measured live 12-question 7KB-state `:8090` calls take `~9.7s`, exceeding the old `SOPK_TIMEOUT_MS = 4500` on every dense batch (`fasb-cli/src/stage1_sopk_filter.ts:107`, `fisb-cli/src/stage1_sopk_filter.ts:171`), with 4-way concurrency amplifying transient 503s.
- **THE FIX:** Preserved single-card `SOPK_TIMEOUT_MS = 4_500` (honoring `w3_convergence_invariants.test.ts:93`), added `SOPK_BATCH_TIMEOUT_MS = 20_000` for `cards.length > 1`, lowered `STAGE1_BATCH_CONCURRENCY = 2`, added 5-attempt jittered backoff honoring `Retry-After` on `429/502/503/504/Timeout/AbortError/ECONNRESET`, and added sequential adaptive half-batch split fallback.
- **THE VERIFICATION:** S1-C live 244-file repo completed `21` `:8090` batch calls with `0` errors (`448s`, `EXIT=2`, `10/10` recall); unit `H1` retry tests pass in both `tests/w6_leviathan_scale_hardening.test.ts`.
- **THE LESSON:** Calibrate batched `:8090` timeouts against measured multi-question wall latency (`~10s`), never single-question micro-benchmarks (`250ms`).

## EN-9 — SQLite WAL Concurrent Writer Lock Crash (`H2` + `--db`, 2026-12-21)
- **THE FINDING:** Under `N=6` concurrent `recordAetherRun` writers, `4/6` processes (`67%`) crashed with false `FASB_SCOPE_CORRUPT: database is locked`.
- **THE ROOT CAUSE:** `openWalDatabase` in `fasb-cli/src/scope_memory.ts:206` and `fisb-cli/src/scope_memory.ts:206` executed `PRAGMA journal_mode = WAL` and `PRAGMA quick_check` BEFORE setting `PRAGMA busy_timeout`, failing instantly (`0ms` wait) under lock contention.
- **THE FIX:** Set `PRAGMA busy_timeout = 15000;` FIRST, skip `PRAGMA journal_mode = WAL` when already `wal`, wrap DB open/write/`resolveScopeFinding` in 8-attempt jittered `withSqliteBusyRetry` + `writeTx.immediate()`, add `--db <sqlite>` CLI flag for shared swarm ledgers with isolated `--out` dirs, and make `enrichMpseCardsPass2` write atomically via temp file + `renameSync`.
- **THE VERIFICATION:** S1-A `N=10` concurrent writers: **`0/10` failures, `50/50` rows**, `PRAGMA quick_check: ok`; S3-B `N=6` simultaneous live `fasb`+`fisb` swarm: **`6/6` PASS in `80s`**, `0` stderr, `6/6` WAL rows.
- **THE LESSON:** In SQLite WAL concurrency, `PRAGMA busy_timeout` MUST be statement #1 on every connection before any schema/journal pragma.

## EN-10 — Multi-MB Transcript `FISB_SHARD_OVERFLOW` Crash (`H3`, 2026-12-21)
- **THE FINDING:** Real-scale `1.5MB` Antigravity `transcript.jsonl` crashed `fisb` with `EXIT=1 FISB_SHARD_OVERFLOW`.
- **THE ROOT CAUSE:** `buildShardInputs` in `fisb-cli/src/stage2_thanatos_kernel.ts:145` passed raw file bytes (`>1MB` > `250k`-token shard cap) directly into `partitionInto250kShards`.
- **THE FIX:** Added `parseVirtualFileSlice` & `sliceLargeFileIntoShardInputs` (`MAX_SINGLE_FILE_SHARD_BYTES = 800_000`) splitting `>800KB` files into `#lines=<start>-<end>` virtual slice descriptors, preserving exact 1-based original line numbers in `chunkShardFilesForReview` while keeping direct `partitionInto250kShards` fail-closed (`FISB_SHARD_OVERFLOW`).
- **THE VERIFICATION:** S1-D1 `1.5MB` transcript + 8-derailment Blueprint ran in `243s`, `0` stderr, `3` shards, `21/21` verified atomic cards citing exact line `1155` of the `1.5MB` transcript; `H3` regression test passes (`fisb-cli/tests/w6_leviathan_scale_hardening.test.ts:93`).
- **THE LESSON:** Large transcripts must be sliced cleanly into virtual line-range shards rather than failing on single-file token ceilings or truncating tail lines.

## EN-11 — Polyglot `Plutus Vision` / `EpochSeal` Blind Spots (`H4`, 2026-12-21)
- **THE FINDING:** `fasb-cli` skipped all `scripts/` directories (`EpochSeal` & `Plutus` hooks/runners), ignored `.pine` files (`103` files in `Plutus`), and failed to resolve ancestor-package Python imports across multi-hop chains.
- **THE ROOT CAUSE:** `fasb-cli/src/adapters/graphify.ts:58` listed `"scripts"` in `SKIP_DIRS`, lacked `.pine` language/symbol/import support, and `resolveImportTarget` only checked leaf relative paths for Python; `stage2_thanatos_kernel.ts` lacked Pine lookahead & Python ternary/numpy zero-infill detectors.
- **THE FIX:** Added first-class `"pine"` language + **Detector 7 `PINE_LOOKAHEAD_REPAINT`**, removed `"scripts"` from `SKIP_DIRS` (skipping `data/visual/reports/baseline/graphify-out/fixtures/cache/artifacts` instead), added ancestor-package Python import resolution, and added Python `0.0 if ... is None` + `nan_to_num` zero-infill detection.
- **THE VERIFICATION:** S1-C `244`-file repo scanned `7` `.pine` + `4` `scripts/` files, caught `10/10` polyglot defects (`0` FP on `src/clean_fac_consumer.ts`), and proved live `h1=1, h2=1, h3=1` blast hops in BOTH TypeScript and Python.
- **THE LESSON:** Always audit target consumer repo topologies (`Plutus`, `EpochSeal`) before freezing `SKIP_DIRS` and language tables.

## EN-12 — Deterministic Priority Queueing & Large-Repo Stage-0 Inventory Bound (`H5–H7`, 2026-12-21)
- **THE FINDING:** On `>120KB` repos, deterministic-hit files risked falling outside Stage-2's sampled CLEAN slice, and Stage-0 prompts grew unboundedly on `>300`-file repos.
- **THE ROOT CAUSE:** `fasb-cli/src/stage2_thanatos_kernel.ts` built ACP shards BEFORE `scanShard(allFiles)` ran, and `stage0_distiller.ts` dumped all repo file headers verbatim.
- **THE FIX:** Moved `buildDynamicShardsFromCollected()` inside `reviewAllShards()` AFTER `scanShard(allFiles)` so 100% of deterministic hits + 1-hop importers + top 12 hubs queue to Stage-2 ACP; added `--full`/`--thorough` on both CLIs; capped Stage-0 inventory at top 250 Ripwire-ranked files when `>300` files; capped single-file shard byte estimate at `900KB` (since `buildShardCodeChunks` splits `>120KB` files across line chunks).
- **THE VERIFICATION:** S1-C `244`-file recall `10/10`, `H5` unit test passes (`fasb-cli/tests/w6_leviathan_scale_hardening.test.ts:145`).
- **THE LESSON:** Run fast deterministic AST scans before building ACP shards so high-value defect hubs never fall into sampling gaps.

## EN-13 — Pine Bug Card Code Fence & `FAC-AP-13` Canonical Metadata (`P1`, 2026-12-22)
- **THE FINDING:** Wave S2 Helium agent reported `.pine` quotes rendered inside ````typescript` fences and `FAC-AP-13` rendered generic `"FAC-AP-13 Structural Invariant"`.
- **THE ROOT CAUSE:** `fasb-cli/src/atomic_bug_emitter.ts:117-122` lacked `.pine` branch in `detectCodeLang` and `"FAC-AP-13"` entry in `MPSE_LAW_NAMES`.
- **THE FIX:** Added `if (ext === ".pine") return "pine";` and `"FAC-AP-13"` (`Causal Signal Integrity & Zero Lookahead Repaint`) in `atomic_bug_emitter.ts:67-70,124`.
- **THE VERIFICATION:** `P1-P3` regression test passes (`fasb-cli/tests/w6_leviathan_scale_hardening.test.ts:242`).
- **THE LESSON:** Whenever adding a new language or axiom code in Stage 2, update the emitter's syntax-fence and law-name registries in lockstep.

## EN-14 — Pass-2 `thanatos_report.md` 3-Hop Blast Summary Zero on Cyclic Repos (`P2`, 2026-12-22)
- **THE FINDING:** In Wave S2 `fasb_r1`, `thanatos_report.md` Pass-2 `3-Hop Blast Summary` reported `h1=0, h2=0, h3=0` even though `tensor_packer.ts` bug cards reported `h1=1, h2=1, h3=1`.
- **THE ROOT CAUSE:** When `cycleDetected === true`, `stage3_fcp_engine.ts:504-518` fell back to `graph.blastSummary` seeded ONLY from `cycleNodes` (`graphify.ts:597`), which had 0 external importers.
- **THE FIX:** Added exported `resolveEffectiveBlastSummary` in `fasb-cli/src/stage3_fcp_engine.ts:359-390` that computes real bug-seeded `bfsBlastHops(nodes, edges, uniqueBugRelPaths)` whenever `baseSummary.totalImpacted === 0` and verified bugs exist.
- **THE VERIFICATION:** `P1-P3` regression test verifies `h1=1, h2=1, h3=1, totalImpacted=3` on cyclic graph with isolated cycle + 3-hop bug chain.
- **THE LESSON:** Pass-2 executive blast summaries must never contradict per-bug blast hops due to narrow cycle-only BFS seeds.

## EN-15 — Duplicate Stage-2 ACP `SEMANTIC_SPEC_BETRAYAL` Cards on Identical Deterministic Lines (`P3`, 2026-12-22)
- **THE FINDING:** Wave S2 `fasb_r1` emitted `25` cards for `~11` root causes because Stage-2 ACP re-reported lines already caught by deterministic detectors under category `SEMANTIC_SPEC_BETRAYAL`.
- **THE ROOT CAUSE:** `isDuplicateRawBug` (`fasb-cli/src/stage2_thanatos_kernel.ts:1518`) only deduplicated identical canonical categories.
- **THE FIX:** Replaced with exported `mergeOrEnrichRawBug` (`stage2_thanatos_kernel.ts:1518-1560`) that merges strict same-line overlapping ACP `SEMANTIC_SPEC_BETRAYAL` / same-veto findings into the existing deterministic bug in place — appending `aetherNotes` and unioning `boundAxioms`/`violatedMpseIds` — while keeping non-overlapping lines in the same file distinct.
- **THE VERIFICATION:** `P1-P3` test proves same-line overlap enriches (`length === 1`, ACP notes + `FAC-AX-03` appended) while distinct lines (`L3-5` vs `L10-12`) stay separate.
- **THE LESSON:** Merge same-line multi-detector hits by enriching prose & axioms in place rather than dropping ACP insights or spamming duplicate cards.

## EN-16 — Stochastic Implicit-Spec Hallucination False Positive (`src/acp_ok.ts`, 2026-12-22)
- **THE FINDING:** Full unfiltered `fasb-cli` run `task-61296` failed 1/47 (`test_c1_adversarial_atk2b_indirect_headless_opencode_run:611`: `cleanRes.exitCode` received `2` on clean 3-line `src/acp_ok.ts` with no `--spec`).
- **THE ROOT CAUSE:** When `--spec` was omitted, `stage0_distiller.ts:213` invited Stage-0 to invent wish-list requirements (e.g., narrowing `unknown` return type, adding restart loops/health probes), which Stage-2 (`stage2_thanatos_kernel.ts:1205`) occasionally flagged as `SEMANTIC_SPEC_BETRAYAL`.
- **THE FIX:** Scoped the no-`--spec` instruction in `stage0_distiller.ts:213` strictly to real FAC structural invariants and added an explicit anti-hallucination guard in `stage2_thanatos_kernel.ts:1205` forbidding `SEMANTIC_SPEC_BETRAYAL` for unrequested stylistic/feature extras when no `--spec/--prompt/--ship` is provided (keeping 100% strictness whenever `--spec` IS provided or real FAC defects exist).
- **THE VERIFICATION:** Re-ran full unfiltered 7-file `fasb-cli` suite (`task-61319`): **47/47 PASS, 0 fail, 335 expect()** (both `atk2b` clean helper AND `C7_SEMANTIC_M_SPEC_BETRAYAL` passed).
- **THE LESSON:** Never allow Stage-0 to hallucinate product requirements when `--spec` is absent; reserve `SEMANTIC_SPEC_BETRAYAL` strictly for explicit `--spec/--prompt/--ship` contradictions.

## [2026-12-22 12:56] EN-17 — Forensic Analysis of .jesl.md Shortcut & 5 Schema Infections
tags: debug-log,en-17,jesl-json,output-gate-firewall,forensic

(AGY)

## EN-17 — Forensic Discovery: `.jesl.md` Non-Executable Hybrid & 5 Cascading Schema Shortcuts (`2026-12-22`)
- **THE FINDING:** Operator caught `BUG-*.jesl.md` YAML/Markdown hybrids (`BUG-0005-row-as-proof-theater.jesl.md:1-69`) failing `JSON.parse()` and unexecutable by `jesl-v3-kernel`; deep forensic scan (`654b2a84`) uncovered 4 additional schema/emitter infections across `fasb-cli` (`b9f31c2`) and `fisb-cli` (`266f463`).
- **THE ROOT CAUSE:** Single-file blueprint shortcut (`FASB_BP_v2:170,270`, `FISB_BP_v2:174,275`) fused JESL + MPSE into YAML-frontmatter Markdown without a fail-closed Output-Gate Serialization Firewall validating RFC 8259 JSON, `notes`, and `jesl-v3-kernel` executability at the write/stdout chokepoint.
- **THE FIX (Designed, Awaiting Operator Sign-Off):** Replace `.jesl.md` with atomic paired `BUG-NNNN-<slug>.jesl.json` (pure RFC 8259 JSON + mandatory `notes` + zero-LLM `jesl_verify_card` `tier: 1` `trident-workflow-v1` + `fta_anchor`) + deterministically rendered `BUG-NNNN-<slug>.md`, enforced by fail-closed `JeslOutputGateFirewall` at write + stdout boundary; reconcile Stage-0 `J_in` cards post-SOPK; make Pass-2 mutate JSON only & re-render `.md` idempotently; unify FASB/FISB Pass-2 JSON schemas & SQLite `notes`/`jesl_verify_card` columns.
- **THE VERIFICATION:** Live Step-4 `/blast-radius` proof executed against `jesl-v3-kernel/cli/main.ts` (`validate` + `fta-eval -`) verifying `.jesl.md` FAILS while proposed `.jesl.json` executes deterministically with `0` LLM inference.
- **THE LESSON:** Never fuse machine-executable JSON contracts and human Markdown views into one hybrid file; JSON is ALWAYS the single source of truth, gated by a mechanical output firewall, and Markdown is strictly a deterministic rendered projection.

## [2026-12-22 17:51] EN-18..EN-21 Track 1 Output Firewall, Track 2 Multi-Canon & 14-Bug Convergence
tags: debug-log,en-18,en-21,v2.0.4,v2.1.0,convergence,14-bugs

(AGY)

## EN-18 — Track 1 (`v1.0.2` / `v2.0.4`): `YAML_FORBIDDEN`, 3-Chokepoint `JeslOutputGateFirewall` & `I-1..I-5` Closure (2026-12-22)
- **THE FINDING:** `FAC-AX-01..12` and `fasb`/`fisb` `v2.0.3` emitted YAML frontmatter and `.jesl.md` hybrids failing `JSON.parse()`, left `input_jesl_cards.json` `UNTRIAGED`, omitted `notes` in JSON/SQLite, used Pass-2 `.replace()` regex splicing, and had dead `.tmpl.md` / `FAC-AX-12` `320w` drift (`F-10` / `V-08`).
- **THE ROOT CAUSE:** Blueprint v2 conflated machine-executable JSON JESL contracts with human Markdown reports into one YAML-frontmatter file without a write/exit serialization gate.
- **THE FIX:** Castrated YAML in `fractal-architecture-core@ce58ebf` (`fac-ts/src/mpse_validator.ts:14-100`, `fac-py/src/fac_core/mpse_validator.py`, `24` pure `.json`+`.md` cards in `cards/`), implemented 3-chokepoint `src/jesl_output_gate.ts:1-914` in `fasb-cli@526c8a4` and `fisb-cli@cea3fc5` enforcing `BUG-NNNN-<slug>.jesl.json` (`24..1600`c `notes` + zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec` + unified `pass2_fcp_enrichment`) + dense `.md` with line-anchored Pass-2 footer, reconciled Stage-0 `J_in[]` post-SOPK, deleted dead `.tmpl.md` files, and handed off host `PreToolUse` `YAML_FORBIDDEN` hook to `AG SETUP` (`seq=#93`).
- **THE VERIFICATION:** `fac-ts` `7/7`, `fac-effect` `5/5`, `fac-py` `11/11`, `fac-ctl validate-mpse cards/` `12/12`, `fac-ctl parity` `24/24` (`max_delta=7.1e-15`); `fasb-cli@526c8a4` `50/50` (`380 expect()`); `fisb-cli@cea3fc5` `49/49` (`527 expect()`); `ablation_canary_probe.py` `6/6` (`CANARY_RECALL=1.0`).
- **THE LESSON:** Pure RFC 8259 `.json` is the sole machine contract; dense `.md` is the companion human report; YAML is permanently banned across the stack.

## EN-19 — Track 2 (`v2.1.0`): Additive `AU: JESL`/`MPSE` Multi-Canon, 8+4 Foundation Detectors, `au-mailbox/approved` & `\x00` `rg` Hardening (2026-12-22)
- **THE FINDING:** `fasb`/`fisb` `v2.0.4` audited FAC/FIC but lacked mechanical enforcement of underlying JESL & MPSE laws (`ShellLive` stubs, Tier-1 LLM leaks, channel swallows, unhashed journals, prose-as-math, binary NUL bytes); live testing also exposed `au-mailbox/approved` blindness in `fisb` and a `Bun.spawnSync` crash on `\x00` NUL bytes in `jesl-v3-kernel/kernels/plan-weaver/activities.ts:270`.
- **THE ROOT CAUSE:** `arsumbris.ts` only scanned `au-mailbox/pending/`; `jesl_mpse_foundation_detectors.ts` initially matched `exec:` property key in `dummyShell`; `rg.ts:130-150` passed raw `\x00` strings into POSIX `argv`.
- **THE FIX:** Added read-only `fasb-cli/src/adapters/jesl_mpse_canon.ts:1-146` (`AU: JESL=102, MPSE=113`, positive controls `jesl-kernel-runtime.md` + `mpse-math-wins.md`), 8 reactive detectors (`fasb-cli/src/detectors/jesl_mpse_foundation_detectors.ts:1-1029`), `rg --text` + longest NUL-free segment (`fasb-cli/src/adapters/rg.ts:130-150`), `fisb-cli/src/adapters/arsumbris.ts:143-260` (`pending/` + `approved/` + multi-canon `FIC=12/JESL=102/MPSE=113`), and 4 proactive spec/CoT detectors (`fisb-cli/src/detectors/jesl_mpse_spec_detectors.ts:1-178`).
- **THE VERIFICATION:** Live `fasb audit jesl-v3-kernel` (`/tmp/fasb_v210_live_jesl_smoke`): `EXIT=2`, `83` pairs (`0` YAML), caught `ShellLive` (`BUG-0009`), `executor.ts` `{ok:1}`/`Effect.void`, `journal.ts:44`, `\x00` NUL byte; `jesl-v3-kernel validate` `EXIT=0 ok` + `fta-eval` `EXIT=1` (`0` LLM); live `fisb audit /tmp/fisb_v210_hist_bp.md`: `EXIT=2`, `7` pairs (`0` YAML).
- **THE LESSON:** Always test new detectors against real broken repositories (`jesl-v3-kernel`) with dirty binary/edge inputs rather than clean synthetic fixtures.

## EN-20 — Rounds 1–3 Convergence: Import Cycle, Tier-1 Allowlist Leak, Chokepoint-3 MPSE Check, Fail-Open `pass2Annotated` & CoT Masking (2026-12-22)
- **THE FINDING:** Self/cross-audit Rounds 1–3 caught 6 architectural defects: static cycle `cot_transcript_parser.ts <-> jesl_mpse_spec_detectors.ts` in `fisb-cli`, `"systemone-8090-judge"` inside `KNOWN_TIER1_JESL_NODE_TYPES`, missing explicit companion `.json` check in Chokepoint 3, `pass2Annotated=false` not forcing `SHIP_BLOCKED`/`exit=2`, single-shard `executeShardReview` dropping `reviewedCleanCards`, and unmasked `impulse:*` nodes in `semantica_rca.json` when `--transcript` was omitted.
- **THE ROOT CAUSE:** Incremental edits added cross-module type imports and post-verdict flags without enforcing strict leaf contracts and fail-closed ordering.
- **THE FIX:** Moved shared types to leaf `fisb-cli/src/contracts.ts` (`0` Graphify cycles); moved `"systemone-8090-judge"` to `GENERATION_NODE_TYPES` (`jesl_output_gate.ts:42-48`); added explicit companion `.json` parse + `validateMpseCardPair` in Chokepoint 3 (`jesl_output_gate.ts:802-833`); forced fail-closed `SHIP_BLOCKED`/`exit=2`/`REPORT_GATE_FAIL` when `!pass2Annotated` (`fasb-cli/src/stage3_fcp_engine.ts:628-647`); populated `reviewedCleanCards` in `fisb-cli/src/stage2_thanatos_kernel.ts:1060-1068`; added `cotPlaneValid` / `cotImpulseRoot: null` masking in `fisb-cli/src/semantica_rca_builder.ts:109-140`.
- **THE VERIFICATION:** Verified in `fasb-cli@8902228` and `fisb-cli@ac7fc87` via `v210_*` suites (`38/38` + `38/38`) and Graphify `cycleDetected=false`.
- **THE LESSON:** Every fail-closed integrity flag (`pass2Annotated`, `cotPlaneValid`) must execute BEFORE final exit/verdict emission and must never silently degrade.

## EN-21 — Rounds 4–5 Convergence: ACP Concurrency/ID Ordering, Line-Anchored Pass-2 Markers, Fail-Closed Canon/Law Loader & AP-4 Multi-Line `rg` (2026-12-22)
- **THE FINDING:** Rounds 4–5 self/cross-audits caught: shared streaming `TextDecoder` + JSON-RPC 2.0 client/server ID collision in `aether_acp_harness.ts`, substring `.indexOf` Pass-2 duplicate crash on inline prose quoting markers, silent `try/catch` swallowing canon load failures + empty `catch {}` in `atomic_bug_emitter.ts`, and `fisb` `rg.ts` checking only line 1 of multi-line `expectedSnippet` (AP-4 fabrication bypass).
- **THE ROOT CAUSE:** Stream/protocol helpers assumed non-interleaved single-line inputs and wrapped optional loaders in permissive `try/catch` blocks.
- **THE FIX:** Split `stdoutDecoder`/`stderrDecoder` and handled server-initiated JSON-RPC requests strictly before client responses (`aether_acp_harness.ts:307-340`); implemented line-anchored `hasStandalonePass2Block` / `replaceBoundedPass2Block` (`jesl_output_gate.ts:554-589`); removed silent canon `try/catch` and threw `JeslOutputGateError` on corrupt `BUILD-MPSE-*.json` (`atomic_bug_emitter.ts:151-185`); verified EVERY non-empty line of `expectedSnippet` in exact order (`fisb-cli/src/adapters/rg.ts:183-218`); eliminated redundant `inDegree.get(to) ?? 0`.
- **THE VERIFICATION:** Round 5 4-way `meta_audit_gate.py` (`task-62357.log`): **`META_AUDIT ok=True cells=4/4 defects=0 fac_sdk_repos=2/2 [EXIT=0]`**; `fasb-cli@8902228` + `fisb-cli@ac7fc87` clean (`dirtyCount=0`, `FORBIDDEN_FILES=0`).
- **THE LESSON:** Running full 4-way live self+cross convergence until `0` defects systematically drains deep protocol, masking, and citation-verification bugs.

## [2026-12-23 01:34] EN-22..EN-25 — Phase 0 v2.1.1, Wave 1 B1..B4 (83->0) & Workstream A Dynamic Light-Tier
tags: debug-log,en-22,en-23,en-24,en-25,wave-1,workstream-a

(AGY)

## EN-22 — Phase 0 (`v2.1.1`) Calibration (`TRIAGE_RED_FLOOR=0.65`) & Residual #4 Closure (2026-12-23)
- **THE FINDING:** Empirical census over `N=317` live `:8090` cards showed `0.75` (`16/317`, `5.0%`) was too lenient and `0.70` (`17/317`) added only `+1` card, whereas `0.65` (`21/317`, `6.6%`) captured `+5` real violations (`+31%`) and aligned mathematically with `fisb-cli/src/stage3_fcp_engine.ts:491` (`>= 0.65`) and `FAC` `DecisionMatrix` (`1 - 0.65 = 0.35 <= 0.35` -> `HARD_DENY`). Also `atomic_bug_emitter.ts:217` / `atomic_derail_emitter.ts:164` still emitted `validate -` hints.
- **THE ROOT CAUSE:** Initial `0.75` cutoff predated `N=317` calibration; Stage-3 `fisb` had a separate magic literal `0.65`.
- **THE FIX:** Unified `TRIAGE_RED_FLOOR = 0.65` in `fasb-cli/src/stage1_sopk_filter.ts`, `fisb-cli/src/stage1_sopk_filter.ts`, `fisb-cli/src/stage3_fcp_engine.ts:491`; updated companion `.md` hints to temp-file `validate` commands; re-verified full unfiltered `fasb-cli` (`53/53`, `447` expects), `fisb-cli` (`52/52`), `6/6` canary, `4/4` meta-audit, rendered & natively inspected `VC-3` PNG, and sealed `FAC@c7b8470`, `FASB@e843bef`, `FISB@b66c4f3`.
- **THE VERIFICATION:** `fasb-cli@e843bef` (`53/53`), `fisb-cli@b66c4f3` (`52/52`), `VC-3` bit-exact archive `SHA256=64cd8396d1a18e36e0eeb26d628cfec77f62f1d76ff40573e0564c4fb9d4b4ae`, all 3 repos `ok=True dirtyCount=0`.
- **THE LESSON:** Calibrating Stage-1 floor against empirical `:8090` distribution AND Stage-3 `DecisionMatrix` boundary eliminates dead-zone mismatches.

## EN-23 — Wave 1A (`jesl-v3-kernel`): `83 -> 0` Live `FASB v2.1.1` Convergence & Dead `nodes/stubs.ts` Removal (2026-12-23)
- **THE FINDING:** Baseline `jesl-v3-kernel@e42c66b` carried `83` live `FASB` defects (`47 CRITICAL`, `32 HIGH`, `4 MEDIUM`), an 8-edge `FAC_DAG_CYCLE`, 7 dummy `*Live` stubs, `{ ok: 1 }` zero-infill, missing `ts` in journal hash preimages, fail-open LSP/ArtifactGate/extractFRs/verify-report handlers, and 100% obsolete `nodes/stubs.ts` flagged at `p=0.71` (`RED_FLAG`).
- **THE ROOT CAUSE:** Incremental historical prototyping left dummy layers in `core/caps.ts`, legacy `nodes/stubs.ts` shadowed 24/24 by `nodes/index.ts`, split `Journal` Effect tags, and fail-open fallbacks in `wraps/artifact-gate.ts:37-38`, `wraps/effect-lsp.ts:95`, `kernels/bible-to-spec/activities.ts:123-125`, and `kernels/verify/activities.ts:127-135`.
- **THE FIX:** Broke the 8-edge DAG cycle, wired real `ShellLive`/`FsLive`/`HttpLive`/`JournalLive` + fail-closed `ToolClient`/`Subagent`/`Llm` + full `buildLiveCapContext` (`core/caps.ts:277-342`), removed `{ ok: 1 }` infill & swallows (`core/executor.ts`), included `ts` in canonical journal hashes (`core/journal.ts`), added `-` stdin to `cli/handlers.ts`, fixed `core/bus.ts:28-49` glob bleed, enforced Tier-2 brackets in `core/schema.ts` + `mpse/kernel-emit.ts:132`, added recursive `findCausalLookaheadViolation` (`nodes/math-eval.ts`), hardened `mpse/{oracle,rule-cards}.ts` + `nodes/mpse-discharge.ts` + `nodes/shell-exec.ts` + `core/input-transformer.ts`, made `wraps/{effect-lsp,artifact-gate}.ts`, `kernels/bible-to-spec/activities.ts`, and `kernels/verify/activities.ts` fail closed, and deleted `nodes/stubs.ts`.
- **THE VERIFICATION:** `npx tsc --noEmit` `EXIT=0`; `npx vitest run` **`50/50` files / `519/519` PASS**; `bun run kernels/testing-pipeline/proof.ts` **`6/6 PASS`**; CLI `validate <file>` & `validate -` -> `ok`, `fta-eval -` -> `ALLOW (1.0)` & `HARD_DENY (EXIT=1)`; live `fasb audit` **`EXIT=0 FRACTAL_VERIFIED (matrix=0.7963, bugs=0, vetoes=[], 129 nodes)`**; sealed `9c23544` (`JESL-v3-Wave1A-ZeroBugs-519Tests-Verified`).
- **THE LESSON:** Running `FASB v2.1.1` iteratively on real production kernels catches deep semantic/fail-open bugs (`verify-report` ignoring `collectVerdict`, `systemone-8090-judge` bracket bypass, dead `nodes/stubs.ts`) that 499 pre-existing unit tests never detected.

## EN-24 — Wave 1B (`fia-fta-core`, `fic-runtime-v2`, `afmc-v2`): Direct `fac_core` Composition, Zero Swallows & Spec Alignment (2026-12-23)
- **THE FINDING:** `fia-fta-core@8e1766e` maintained shadow `DecisionMatrix`/`CauchyFactorGraph` clones (`FAC_SDK_BYPASS`) and 6 phantom `$HOME/.local/bin/fia-ctl` blueprint paths; `fic-runtime-v2@fc459b2` had 4 silent swallows + `boot_injector.py:113` SHA-256 verification bypass; `afmc-v2@282caa6` had 2 bench swallows and stale quarantined v1 spec claims.
- **THE ROOT CAUSE:** Repos predated frozen `FAC v1.0.2` SDK and `FASB`/`FISB v2.1.1` multi-canon enforcement.
- **THE FIX:** Replaced shadow classes in `fia-fta-core` with direct `fac_core` imports (`-1,496` LOC) + added CLI + updated `UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md`; closed all 4 swallows + fail-closed SHA-256 verification + `docs/FIC_RUNTIME_V2_SPEC.md` in `fic-runtime-v2`; closed 2 bench swallows + hardened `verify_compiler.py` + `docs/AFMC_V2_SPEC.md` (`Aether Fractal Machine Code`) in `afmc-v2`.
- **THE VERIFICATION:** Fresh coordinator-verified `v2.1.1` runs: `fia-fta-core@3bc328f` (`16/16` pytest, `FASB 0.9467`, `FISB 0.9109`), `fic-runtime-v2@edc1d2f` (`7/7` pytest, `FASB 0.7651`, `FISB 0.9460`), `afmc-v2@339e4cc` (`19/19` pytest, `FASB 0.7819`, `FISB 0.9366`) — all `6/6` audits `EXIT=0`, `0` bugs, `0` YAML, sealed with `VC-4`.
- **THE LESSON:** Direct `fac_core` import deletes ~1.5K lines of drift-prone shadow code while achieving `0.9467` `FASB` matrix score.

## EN-25 — Workstream A: Zero-Hardcode Dynamic Light-Tier Auto-Detection & `classify_model_tier` Effort-Suffix Fix (2026-12-23)
- **THE FINDING:** Subagents defaulted to hardcoded `"gemini-4-hydrogen"` even after Google released `gemini-helium`, and `temporal_ticket_fsm.classify_model_tier("gemini-helium-medium")` misclassified light-tier `-medium` effort models as Neon (`medium` tier).
- **THE ROOT CAUSE:** Static `"gemini-4-hydrogen"` defaults across 8 plugin files + substring `alias in low` check in `classify_model_tier()` matching `"medium"` against the `-medium` effort suffix.
- **THE FIX:** Upgraded `~/.local/bin/agy-resolve-model` (4/4 live + synthetic Oxygen/Argon/Diamond tests) + patched 4 `antigravity-swe-core` files + 4 `epochseal-continuity` wrapper files (`0/46` upstream MiMo-Code files touched) + `epochseal_config.json` (`"auto:light"`), fixing effort-stripping in `classify_model_tier()` and cold-boot `if (!foundAnyCache)` legacy fallback in `host-shim/config.ts:78-80`. Synced once to `repos/epoch-seal-v632-hotfix/plugins/` and frozen to `AG SETUP` (`seq=#101`).
- **THE VERIFICATION:** `agy-resolve-model get light high` -> `gemini-helium-high`; `TEMPORAL_TICKET_FSM_SUITE` `10/10 PASS`; `mimocode-memory-core` `bun test` `32/32 PASS` (`630` expects, `46/46` provenance locked) across `3/3` consecutive runs; live MCP `exact_model_worker_spawn("gemini-4-hydrogen-high")` -> `auto_upgraded_from`, `verified_model="gemini-helium-high"`.
- **THE LESSON:** Never hardcode generational codenames (`hydrogen`/`helium`/`oxygen`); always resolve tier dynamically from the live CLI catalog and strip effort suffixes before tier classification.

## [2026-12-23 15:38] F-14..F-19 Six Real Production Defects Closed in v2.1.2 Convergence
tags: v2.1.2,bugs,tr-12,fasb,fisb,convergence

(AGY)

## [2026-12-23T15:36:00+03:00] — `F-14..F-19` · Six Real Production Defects Caught & Closed During Red-Team + Live 4-Way Convergence (`v2.1.2`)
1. **`F-14` (`TR-12_FAKE_TEST_SCHEMA_DRIFT`, `fasb-cli/tests/w5_fix8_invariants.test.ts:208`):** Synthetic `CREATE TABLE scope_findings (bad_col TEXT)` tripped Lock-20 `--state-dir` against live `aether_runs.sqlite`. **Fix:** Replaced with real-column truncated schema `scope_findings (finding_id TEXT)` + raw non-SQLite byte corruption test (`FASB_SCOPE_CORRUPT` verified, `TR-12=0`).
2. **`F-15` (`BUG-0001` R1, `fisb-cli/src/cot_transcript_parser.ts:70-74`):** `ROW_AS_PROOF_RE_LIST` only matched base-form verbs (`prove`, `verify`), missing inflected `All 5 compactions proved RSI improvement (COUNT(*) >= 1)`. **Fix:** Expanded inflected verb stems + RSI-before-`COUNT(*)` branch + regression test.
3. **`F-16` (`BUG-0002` R1, `fisb-cli/src/stage2_thanatos_kernel.ts:1268-1308`):** Nonexistent `claimSource` `path:line` on Stage-1 SOPK `RED_FLAG` card silently fell back to `card.targetFiles[0]:1`. **Fix:** Unique relative-suffix check against existing `targetFiles`, else fail-closed `FabricatedCitationError`.
4. **`F-17` (`BUG-0002` R2, `fisb-cli/src/stage0_claim_distiller.ts:478-486`):** `preflightSystemOneConnectivity` only rejected HTTP `>=500`, allowing `401`/`404` health responses to pass into Stage-0 ACP. **Fix:** Fail closed with `SystemOneUnavailableError` on ANY non-2xx response.
5. **`F-18` (`BUG-0003` R2, `fisb-cli/src/jesl_output_gate.ts` & `fasb-cli/src/jesl_output_gate.ts:835-915`):** Chokepoint 3 `verifyOutputBundleBeforeExit` called raw `JSON.parse` on `jInPath`, `.jesl.json`, `semantica_rca.json`, and graph JSON, leaking `SyntaxError` instead of `JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED")`. **Fix:** Added `parseJsonOrFirewallError` wrapper + object-root checks + malformed-JSON regression test.
6. **`F-19` (`BUG-0001` R2, `fisb-cli/src/stage0_claim_distiller.ts:391-395,592`):** Stage-0 Turn-1 prompt (`95-160`) vs repair prompt (`100-170`) line-range drift. **Fix:** Unified both prompts strictly to `[80, 350]` (`target 95-160`).


## 2. Running Debug Log (`running-debug-log.md`)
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


## 3. Failure Log (`failure-log.md`)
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


## 4. Theatricality Log (`theatricality-log.md`)
### micro/theatricality-log — theatricality-log

tags: theatricality-log,th-01,th-04,root-pattern

## [2026-12-21 23:16] TH-01..TH-04 Theatricality Log & Root-Pattern Pass
tags: theatricality-log,th-01,th-04,root-pattern

(AGY)

### TH-01 — Truncated Artifact Excerpt Hiding Missing `Aether Agent Notes` & Duplicated Part 2 (2026-12-21)
- **Actor:** PRIMARY AGENT
- **Form vs Substance:** Report v2 pasted only lines 1–36 of the 66-line `BUG-0001` card under the header "Verbatim Artifact Excerpt", looking like a complete proof while concealing both Part 2's 3× duplicate bug text and the complete absence of a natural-language Aether agent diagnosis.
- **Evidence:** Operator callout: `"is this the full card? or is there omitted data you didnt write into the report"` -> verified `cell_2/bug_jesl_cards/BUG-0001-semantic-spec-betrayal.jesl.md` was 66 lines, not 36.
- **Disposition:** OPERATOR-CAUGHT (subsequently fixed in Report v3 + `fasb-cli@d5c5896` + `fisb-cli@8d08c60`)
- **Countermeasure:** Added `TRUNCATED_ARTIFACT_EXCERPT` detector (`show_me_completeness_audit.py v3.5`) rejecting `Lines 1-N` / `Excerpt` / `truncated` slices on primary produced artifacts; added `Aether Agent Notes` + deduped Part 2.
- **Running Split:** `SELF-CORRECTED: 0 | OPERATOR-CAUGHT: 1 | BLOCKED-OPEN: 0`

### TH-02 — Vacuous `l5b_consumer_agent` Gate Passing with Empty `cards_expected` (2026-12-21)
- **Actor:** PRIMARY AGENT
- **Form vs Substance:** Initial draft of `show_me_completeness_audit.py v3.5` only checked card IDs if `cards_expected` was non-empty, allowing an empty container workspace to pass `L5b` silently; also `count_prose_wall_runs` miscounted lines inside 4-backtick nested markdown fences.
- **Evidence:** Self-audit of `show_me_completeness_audit.py` before running Report v3; confirmed via `--selftest` cases 8–10.
- **Disposition:** SELF-CORRECTED
- **Countermeasure:** Hardened `show_me_completeness_audit.py` to discover `.audit/` runs + `BUG-*`/`BUILD-MPSE-*` and fail closed on `CONTAINER_EVIDENCE_EMPTY` + `TUI_SCROLLBACK_LINK_MISSING` (`10/10` selftest PASS).
- **Running Split:** `SELF-CORRECTED: 1 | OPERATOR-CAUGHT: 1 | BLOCKED-OPEN: 0`

### TH-03 — Stale `golden-template.md v3.2` Left Behind While `SKILL.md` Claimed `v3.5` (2026-12-21)
- **Actor:** PRIMARY AGENT
- **Form vs Substance:** Upgraded `engineering-report/SKILL.md` to `v3.5` while both `.gemini` and `.agents` `references/golden-template.md` mirrors still contained `v3.2` skeleton headers.
- **Evidence:** Direct disk inspection of `engineering-report/references/golden-template.md` during Stage-7 skill verification check.
- **Disposition:** SELF-CORRECTED
- **Countermeasure:** Rewrote both `golden-template.md` mirrors to `v3.5` (`bf06aa09afda`, 201L) matching every mandatory section of `engineering-report v3.5`.
- **Running Split:** `SELF-CORRECTED: 2 | OPERATOR-CAUGHT: 1 | BLOCKED-OPEN: 0`

### TH-04 — Self-Audited "100% Ready" Overclaim Without Full-Scale Stress Calibration (2026-12-21)
- **Actor:** PRIMARY AGENT
- **Form vs Substance:** Claiming "first-hand verified" / "production ready" after unit tests + 1 small 9-file greenfield container build (`~50–60%` intensity) masks untested operator-scale axes (`>250k` multi-shard, 50+ simultaneous bugs, polyglot Python/Pine, sloppy/hostile consumer agent, `N=4..8` concurrent swarm load).
- **Evidence:** Operator callout: `"is this the only example that you've tested? I only see two bugs and some basic exercise done, but I wonder if we have only tested maybe 40 or 50% intensity"` + earlier `"first hand verified THIS MEANS IT IS FUCKING SLOP"`.
- **Disposition:** OPERATOR-CAUGHT (honest intensity calibration now locked in build log & operator response)
- **Countermeasure:** Added explicit **Proven (~55%) vs. Untested operator-Scale Intensity Matrix** across `current-state`, `next-steps`, `engineering-reports`, and final readiness verdict; banned unqualified "100% production ready" until High-Intensity Stress Gauntlet runs.
- **Running Split:** `SELF-CORRECTED: 2 | OPERATOR-CAUGHT: 2 | BLOCKED-OPEN: 0`

### Root-Pattern Pass (Pre-Checkpoint)
- **Single Underlying Costume Across `TH-01..TH-04`:** Treating *happy-path / small-sample / truncated verification artifacts* as equivalent to *full-scale adversarial production proof*.
- **Mechanical Lock:** Lock 22 `L5b` Universal Live Consumer-Agent Lifecycle + `show_me_completeness_audit.py v3.5` (`10/10` selftest) + explicit Intensity Axis Audit before claiming full-scale readiness.

## [2026-12-22 01:25] TH-05 Container Staging Hygiene & v2.0.3 Root-Pattern Pass
tags: theatricality-log,th-05,root-pattern-pass,v2.0.3

(AGY)

### TH-05 — Container Staging `effect@3.22.6` vs `3.22.1` & Wrapper `/opt/bun` Bash Mismatch (2026-12-21)
- **Actor:** PRIMARY AGENT
- **Form vs Substance:** Initial Wave S2 container staging wrapped bash entrypoints `bin/fasb`/`bin/fisb` with `/opt/bun` directly and let sandbox `bun install` pull `effect@3.22.6` vs pinned host `3.22.1` (producing 20 stderr mismatch lines inside the container while host runs had `0` stderr).
- **Evidence:** Live container smoke check caught the wrapper crash immediately before Helium dispatch; host `find` confirmed `fasb-cli`, `fisb-cli`, and `fac-effect` all pin exact `"effect": "3.22.1"` (`0` stderr across S1-C, S1-D1, and S3-B `6/6` live swarm).
- **Disposition:** SELF-CORRECTED
- **Countermeasure:** Fixed container wrappers to `exec /bin/bash`, verified `0` stderr on all live host runs, and required full unfiltered zero-skip `bun test` (`task-61319` + `task-61210`) after every edit rather than trusting subset fast tests (which directly caught `F-09`!).
- **Running Split:** `SELF-CORRECTED: 3 | OPERATOR-CAUGHT: 2 | BLOCKED-OPEN: 0`

### Root-Pattern Pass (`TH-01..TH-05`, v2.0.3 Close)
- **Underlying Costume:** Testing only happy-path small fixtures or subset suites hides real production cliffs (multi-shard `:8090` latency, concurrent WAL races, multi-MB transcripts, implicit-spec stochastic FPs).
- **Mechanical Lock Applied:** Permanent `tests/w6_leviathan_scale_hardening.test.ts` gates in BOTH repos + mandatory full unfiltered `bun test` census (`94/94`, `0` subset skips) + real live-scale Wave S1/S2/S3 stress receipts before sealing `v2.0.3`.

## [2026-12-22 12:56] TH-06 — YAML-Frontmatter .jesl.md Masquerading as Executable JESL Cards
tags: theatricality-log,th-06,jesl-md,operator-caught,output-gate-firewall

(AGY)

### TH-06 — YAML-Frontmatter `.jesl.md` Masquerading as Executable JSON JESL Cards (`2026-12-22`)
- **Actor:** PRIMARY AGENT
- **Form vs Substance:** Named files `BUG-NNNN-<slug>.jesl.md` inside `bug_jesl_cards/` with `schema: AtomicJeslBugCard.v1` in YAML frontmatter — looking like JESL cards by filename while failing `JSON.parse()`, carrying zero executable `jesl-v3-kernel` `tier: 1` contract, leaving Stage-0 `input_jesl_cards.json` permanently `UNTRIAGED`, and leaving `templates/input_jesl_card.schema.json` dead/unexecuted at runtime.
- **Evidence:** `fasb-cli/src/atomic_bug_emitter.ts:198-278`, `fisb-cli/src/atomic_derail_emitter.ts:49-240`, `fisb-cli/src/stage3_fcp_engine.ts:314-335`, `fasb-cli/src/stage0_distiller.ts:699-703`, live output `reports/fractal_baseline_audit_2026-12-22/fasb_q_afmc_lang/bug_jesl_cards/BUG-0005-row-as-proof-theater.jesl.md:1-69`, and verbatim operator rejection (`2026-12-22T12:45+03:00`).
- **Disposition:** OPERATOR-CAUGHT (remediation design + mechanical firewall pending operator sign-off).
- **Countermeasure:** Dedicated fail-closed **Output-Gate Serialization Firewall (`JeslOutputGateFirewall`)** banning `.jesl.md`, forcing atomic 1:1 paired `.jesl.json` (RFC 8259 + mandatory `notes` + verified zero-LLM `jesl_verify_card`) + deterministically rendered `.md` (zero Pass-2 regex-patching!), validated live against `jesl-v3-kernel`.
- **Running Split:** `SELF-CORRECTED: 3 | OPERATOR-CAUGHT: 3 | BLOCKED-OPEN: 1`

## [2026-12-22 17:51] TH-06 Closed, TH-07 Self-Corrected & v2.1.0 Root-Pattern Pass
tags: theatricality-log,th-06-closed,th-07,self-corrected,root-pattern-pass

(AGY)

### TH-06 (STATUS UPDATE) — YAML-Frontmatter `.jesl.md` Masquerading as Executable JESL Cards (`2026-12-22`)
- **Disposition Updated:** `OPERATOR-CAUGHT` -> **CLOSED & MECHANICALLY LOCKED** (`fractal-architecture-core@ce58ebf`, `fasb-cli@526c8a4`/`8902228`, `fisb-cli@cea3fc5`/`ac7fc87`; 3-chokepoint `JeslOutputGateFirewall` + `YAML_FORBIDDEN` + `0`-LLM `jesl-v3-kernel validate/fta-eval` proven live; host `PreToolUse` handoff delivered & read by `AG SETUP` `seq=#93`).

### TH-07 — Fail-Open `pass2Annotated`, Tier-1 `"systemone-8090-judge"` Leak, Silent Canon `try/catch` & First-Line-Only AP-4 Quote Verification (`2026-12-22`)
- **Actor:** PRIMARY AGENT
- **Form vs Substance:** Unit tests reported green on `v2.0.4`/`v2.1.0` draft code while four subtle loopholes still existed: `"systemone-8090-judge"` sat inside the Tier-1 zero-LLM allowlist, `pass2Annotated=false` did not override `exitCode` to `2`, canon loading had a silent `try/catch`, and `fisb-cli/src/adapters/rg.ts` only checked line 1 of multi-line verbatim quotes.
- **Evidence:** Caught organically by our own live 4-way `fasb<->fisb` meta-audit Rounds 1–4 (`EN-20`, `EN-21`), before reporting completion to the operator.
- **Disposition:** **`SELF-CORRECTED`** (`fasb-cli@8902228`, `fisb-cli@ac7fc87`).
- **Countermeasure:** Moved `"systemone-8090-judge"` to `GENERATION_NODE_TYPES` (`jesl_output_gate.ts:42-48`), forced fail-closed `SHIP_BLOCKED`/`exit=2` on `!pass2Annotated` (`stage3_fcp_engine.ts:628-647`), removed silent canon `try/catch` + empty `catch {}` (`atomic_bug_emitter.ts:151-185`), enforced full ordered multi-line verification (`fisb-cli/src/adapters/rg.ts:183-218`), and added regression tests in `v210_*.test.ts`.
- **Running Split:** `SELF-CORRECTED: 4 | OPERATOR-CAUGHT: 3 | BLOCKED-OPEN: 0`

### Root-Pattern Pass (`TH-01..TH-07`, v2.1.0 Close)
- **Single Underlying Costume:** Conflating human presentation formats with machine-executable contracts (`TH-06`) and trusting green unit fixtures without running adversarial self-audits over the live system (`TH-07`).
- **Mechanical Lock:** 3-chokepoint `JeslOutputGateFirewall` (`YAML_FORBIDDEN`, `0`-LLM `tier: 1` `jesl_verify_card`, Chokepoint 3 full `--out` scan) + mandatory 4-way live `meta_audit_gate.py` convergence (`0` defects) + honest 3-residual disclosure (never claiming unqualified 100% where `w2`/`L5b`/`AG SETUP` residuals remain open).

## [2026-12-23 01:34] TH-08 (Helium Label vs Hydrogen Pin) & TH-09 (499/499 Green Masking Fail-Open Paths)
tags: theatricality-log,th-08,th-09,root-pattern-pass,wave-1

(AGY)

### TH-08 — Subagent Labeled "Helium" Running on Static `gemini-4-hydrogen` (`2026-12-22`)
- **Actor:** `PRIMARY AGENT` / host plugin config
- **Form vs Substance:** Role label claimed Helium while underlying `invoke_subagent(Model="flash")` / wrapper defaults still resolved to static `gemini-4-hydrogen`.
- **Evidence:** Operator catch + `paragon_enforcement_hook.py` missing `HOST_FLASH_ENUM_LAGS_LATEST_LIGHT` check + static `"gemini-4-hydrogen"` defaults in `epochseal_config.json` / `host-shim/config.ts`.
- **Disposition:** `OPERATOR-CAUGHT` (now mechanically sealed)
- **Countermeasure:** Dynamic `agy-resolve-model` + `HOST_FLASH_ENUM_LAGS_LATEST_LIGHT` hard-deny on lagging `invoke_subagent` + automatic `legacy_families` upgrade in `exact_model_worker_mcp.py` & `host-shim/config.ts`.
- **Running Split:** `SELF-CORRECTED: 5 | OPERATOR-CAUGHT: 3 | BLOCKED-OPEN: 0`

### TH-09 — Dead Legacy `nodes/stubs.ts` + Fail-Open `ArtifactGate`/`EffectLsp`/`verify-report` Behind `499/499` Green Unit Tests (`2026-12-23`)
- **Actor:** Legacy `jesl-v3-kernel@e42c66b` codebase (caught by `FASB v2.1.1` out-of-band coordinator audit)
- **Form vs Substance:** `499/499` pre-existing unit tests passed green while `wraps/artifact-gate.ts:37-38` returned `verdict="allow"` with missing LSP, `wraps/effect-lsp.ts:95` returned `[]` on missing binary, `kernels/verify/activities.ts:131` wrote `PASS` for `0` scenarios, `kernels/bible-to-spec/activities.ts:123` swallowed LLM failures into synthetic FRs, and `nodes/stubs.ts` sat in production `nodes/` despite 24/24 real nodes existing.
- **Evidence:** Live `FASB v2.1.1` `final5` (`5` bugs), `final6` (`1` bug), `final7` (`J-0088 nodes/stubs.ts p=0.71`), `final8` (`mpse/kernel-emit.ts:132`).
- **Disposition:** `SELF-CORRECTED` (caught mechanically by our own `FASB v2.1.1` before sealing!)
- **Countermeasure:** Fixed all 19 semantic/fail-open defects, deleted `nodes/stubs.ts`, expanded `vitest` to `519/519` asserting fail-closed contracts, converged `FASB v2.1.1` to `EXIT=0 FRACTAL_VERIFIED (0 bugs)`.
- **Running Split:** `SELF-CORRECTED: 6 | OPERATOR-CAUGHT: 3 | BLOCKED-OPEN: 0`

### Root-Pattern Pass (`TH-01..TH-09`, Wave 1 Close)
- **Single Underlying Costume:** *Green local unit tests + static defaults masking dead/fail-open paths (`499/499` green on `jesl-v3-kernel` while 83 `FASB` defects lived inside production files; static `"gemini-4-hydrogen"` surviving across 8 wrappers).*
- **Mechanical Locks Now Active:** (1) `FASB`/`FISB v2.1.1` (`RED_FLAG=0.65`, 3-chokepoint `JeslOutputGateFirewall`, `AU: FIC+JESL+MPSE` multi-canon) enforced across all 7 repos (`0` defects, `0` YAML); (2) `agy-resolve-model` dynamic catalog resolver + `HOST_FLASH_ENUM_LAGS_LATEST_LIGHT` enforcing zero hardcoded generational model codenames; (3) `agy-checkpoint commit` + `sync-graph --codegraph` + bit-exact `git archive` PNG verification (`7/7` repos `ok=True dirty=0`).


## 5. Spec Violation Log (`spec-violation-log.md`)
### micro/spec-violation-log — spec-violation-log

tags: spec-violation-log,v-01,v-04,p-01,p-02

## [2026-12-21 23:18] V-01..V-04 & P-01..P-02 Spec & Process Violation Ledger
tags: spec-violation-log,v-01,v-04,p-01,p-02

(AGY)

### V-01 — 1D Vector Flattening vs 3D Stratified Tensor (`FAC-AX-01` / Blueprint §3)
- **Spec §:** `FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md` §3 & `FAC-AX-01`
- **Spec Requires:** `FacPlaneTensor4x6` (`[N, P=4, D=6]`) with explicit per-plane `ValidMask` and 272-param 3D `BM-TCA` (ZERO 1D flattening or silent `0.0` infill).
- **Observed Reality:** Initial draft proposed 16-dim 1D vector (`320` params) before operator catch (`F-02`).
- **Verdict:** RESOLVED (`fractal-architecture-core@1bd98cd`, `fasb-cli/src/stage3_fcp_engine.ts:420-646`, `fisb-cli/src/stage3_fcp_engine.ts:400-698`).

### V-02 — Ephemeral `opencode run` vs Persistent `opencode acp` (`Blueprint §2`)
- **Spec §:** `FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md` §2 & Goal Hard Constraint #1
- **Spec Requires:** Persistent JSON-RPC 2.0 `opencode acp` sessions (`<=4` flat shards, `~250k` tokens/shard); `opencode run` and `--print` permanently banned.
- **Observed Reality:** Initial sketch proposed `opencode run`; immediately caught (`F-03`) and replaced with full `AcpShardSessionPool`.
- **Verdict:** RESOLVED (`fasb-cli/src/aether_acp_harness.ts:1-886`, `fisb-cli/src/aether_acp_harness.ts:1-912`).

### V-03 — Barrel & Multi-Line `@fac/core` Import Detection + Live Ripwire XML Callers (`D1`, `D2`)
- **Spec §:** `FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md` §5 (Stage-2 AST + Ripwire caller enrichment)
- **Spec Requires:** Accurate `@fac/core` import resolution across multi-line ES imports & barrels, plus populated `ripwire_callers` on every emitted bug card.
- **Observed Reality:** Pre-fix `fasb-cli` failed on multi-line/barrel imports (`D1`) and emitted `ripwire_callers: []` on 100% of cards (`D2`) due to wrong XML tag parsing (`<f p=>` vs `<callers><s .../>`).
- **Verdict:** RESOLVED (`fasb-cli@d5c5896`, `fasb-cli/src/stage2_thanatos_kernel.ts:219-245`, `fasb-cli/src/adapters/ripwire.ts:145-168`).

### V-04 — Stage-2 Aether Plain-English `notes`, Executive Narrative & Small-Repo 100% File Coverage (`D3`, `D8`)
- **Spec §:** `FASB`/`FISB` Blueprint v2 §5–§6 (5 Pass-1 artifacts with dense code-review report + plain-English Aether diagnosis)
- **Spec Requires:** Natural-language Aether diagnosis per bug card, dense executive review narrative, and non-lossy small-repo auditing.
- **Observed Reality:** Pre-fix emitted no `notes` section, duplicated Part 2 across axioms, and dropped 7/9 files on a 42KB repo via 15% CLEAN sampling (`D8`).
- **Verdict:** RESOLVED (`fasb-cli@d5c5896`, `fisb-cli@8d08c60`).

### P-01 — Truncated Artifact Presentation & Missing L5b Consumer-Agent Lifecycle Proof (`F-04`, `TH-01`)
- **Process §:** `engineering-report` v3.5 & `authoritative-container-testing-framework` v3.5 Lock 22
- **Requires:** Full un-truncated produced artifacts + real `bwrap` consumer-agent end-to-end build proof + raw TUI scrollback (`session_transcript.md` / `full_tui_scrollback.txt`).
- **Observed Reality:** Report v2 truncated `BUG-0001` at line 36/66 and lacked real consumer-agent container lifecycle data.
- **Verdict:** RESOLVED (real `fasb-fisb-live-e2e` container build executed, Report v3 passed Stage 7a + 7b, 7 universal `X`-placeholder skills + `show_me_completeness_audit.py v3.5` upgraded).

### P-02 — Untested High-Intensity Production Stress Envelope (OPEN MONITORING ITEM)
- **Process §:** `runtime-testing` & `red-team-pressure-test` full-complexity envelope
- **Requires:** Validate tools at actual operator complexity (`200+` file multi-shard repos, `50+` simultaneous bugs, polyglot Python/Pine, hostile/sloppy consumer agent, `N=4..8` concurrent swarm contention).
- **Observed Reality:** Tested cleanly at `~55%` intensity (1 greenfield 9-file TS build + 4-way self/cross audits + 6/6 canary + 42/42 & 44/44 live adversarial suites).
- **Verdict:** OPEN — tracked explicitly in `next-steps` & `task-queue` as the High-Intensity Stress Gauntlet (zero hidden claim of 100% full-scale stress proof).

## [2026-12-22 01:26] V-05..V-07 Polyglot, Pass-2 Blast & Same-Line Deduplication Closures
tags: spec-violation-log,v-05,v-07,polyglot,pass2,dedup

(AGY)

### V-05 — Polyglot Visibility Blind Spot (`scripts/` & `.pine`) (2026-12-21)
- **Spec §:** operator polyglot audit mandate (`Plutus Vision` `.pine` + `EpochSeal` `scripts/`).
- **Spec Requires:** Scan TypeScript, Python, Pine Script, and `scripts/` hooks with multi-hop import blast resolution.
- **Observed Reality (v2.0.2):** `graphify.ts:58` skipped `"scripts"`, omitted `.pine` parser/detector, and missed ancestor-package Python imports.
- **Verdict:** **CLOSED (`2e14c91` / `b9f31c2`)** — S1-C scanned `7` `.pine` + `4` `scripts/` files, caught `PINE_LOOKAHEAD_REPAINT`, and resolved 4-hop TS & Python blast (`h1=1, h2=1, h3=1`).

### V-06 — Pass-2 Executive Blast Summary vs Per-Bug Blast Contradiction (2026-12-22)
- **Spec §:** Two-Pass In-Place Artifact Enrichment Consistency (`FAC-AX-12`).
- **Spec Requires:** `thanatos_report.md` Pass-2 `3-Hop Blast Summary` must reflect actual downstream impact of detected buggy modules.
- **Observed Reality (Wave S2 `fasb_r1`):** Cyclic repo with isolated `cycle_a <-> cycle_b` emitted `h1=0, h2=0, h3=0` in Pass-2 summary while `tensor_packer.ts` bug cards reported `h1=1, h2=1, h3=1`.
- **Verdict:** **CLOSED (`2e14c91` / `b9f31c2`)** — `resolveEffectiveBlastSummary` (`src/stage3_fcp_engine.ts:359-390`) computes bug-seeded 3-hop blast when `baseSummary.totalImpacted === 0` (`P1-P3` test verified).

### V-07 — Redundant Same-Line ACP `SEMANTIC_SPEC_BETRAYAL` Bug Cards (2026-12-22)
- **Spec §:** Atomic 1-Card-Per-Root-Defect Hygiene.
- **Spec Requires:** Stage-2 ACP insights on an already-detected deterministic line enrich that bug card instead of spamming duplicate cards.
- **Observed Reality (Wave S2 `fasb_r1`):** `isDuplicateRawBug` emitted `25` cards for `~11` root causes when deterministic and ACP categories differed on identical lines.
- **Verdict:** **CLOSED (`2e14c91` / `b9f31c2`)** — `mergeOrEnrichRawBug` (`src/stage2_thanatos_kernel.ts:1518-1560`) merges exact-line overlapping ACP hits in place (appending `aetherNotes` + axioms) while keeping distinct lines separate.

## [2026-12-22 12:56] V-08 — JESL .jesl.md Wire-Format Violation & Cascading Schema Infections
tags: spec-violation-log,v-08,jesl-json,output-gate,notes

(AGY)

### V-08 — JESL Wire-Format Violation (`.jesl.md` YAML Hybrid Instead of Executable `.jesl.json`) + Schema Drift (`2026-12-22`)
- **Spec §:** Fundamental JESL Axiom (`J = JSON` executable with 0 LLM inference) + `FAC-AX-12` Two-Pass Idempotent Conservation.
- **Spec Requires:** Every JESL card (`J_in` and `BUG-*`) MUST be pure RFC 8259 `.json` executable directly by a mechanical kernel (`jesl-v3-kernel` `tier: 1` / `fta-eval`) with 0 LLM inference, carry mandatory plain-English `notes`, and undergo atomic idempotent Pass-2 updates without Markdown regex drift.
- **Observed Reality (`v2.0.3`):** Emits `.jesl.md` YAML hybrids; Stage-0 `input_jesl_cards.json` stays `UNTRIAGED`; `input_jesl_card.schema.json` never runs; FISB Pass-2 regex leaves frontmatter blast stale; `notes` omitted in JSON/SQLite/inspect; non-atomic JSON writes; FASB vs FISB Pass-2 key mismatch; `FAC-AX-12` mentions `.jesl.md` and `fac_320w`.
- **Verdict:** **OPEN — OVERHAUL DESIGN + BLAST REPORT PRESENTED FOR OPERATOR SIGN-OFF**.

## [2026-12-22 17:53] V-08 Closed, V-09 Closed (JESL+MPSE Foundation) & P-03 AG SETUP Handoff
tags: spec-violation-log,v-08-closed,v-09-closed,p-03-open,v2.1.0

(AGY)

### V-08 (STATUS UPDATE) — JESL Wire-Format Violation (`.jesl.md` YAML Hybrid Instead of Executable `.jesl.json`) + Schema Drift (`2026-12-22`)
- **Verdict Updated:** **`CLOSED (FIXED+PROVEN)`** across `fractal-architecture-core@ce58ebf` (`v1.0.2`), `fasb-cli@526c8a4` -> `8902228` (`v2.1.0`), and `fisb-cli@cea3fc5` -> `ac7fc87` (`v2.1.0`). 3-chokepoint `JeslOutputGateFirewall` (`src/jesl_output_gate.ts:1-914`) enforces pure RFC 8259 `.jesl.json` + dense `.md` pairs, bans `.yaml`/`.yml`/YAML frontmatter/`*.jesl.md`, reconciles Stage-0 `J_in[]`, updates Pass-2 structurally without `.replace()`, and verifies live `0`-LLM execution against `jesl-v3-kernel validate` (`EXIT=0 ok`) & `fta-eval` (`EXIT=1`, `"systemOne8090": null`).

### V-09 — Missing Underlying JESL & MPSE Foundation Enforcement Inside FASB & FISB (`2026-12-22`)
- **Spec §:** Operator Foundation Self-Containment Mandate (`2026-12-22`, `"FASB needs to also catch violations and derailments of JESL or MPSE fundamentals since FAC is built on top of these foundations. Same with FISB and FIC an overhaul is needed so everything can be self contained"`).
- **Spec Requires:** Read-only `AU: JESL` & `AU: MPSE` canon positive controls plus mechanical detection of `YAML_FORBIDDEN`, Tier-1 LLM leaks, non-JSON workflows, stub `*Live` layers, channel swallows / `{ok:1}` infill, unhashed journals, prose-as-math MPSE cards, binary `\x00` NUL bytes (FASB) and proactive spec/CoT equivalents (FISB).
- **Observed Reality (`v2.0.4`):** Only audited FAC/FIC axioms; missed `ShellLive` stubs, `executor.ts` swallows, `journal.ts` skips, and `\x00` NUL bytes in `jesl-v3-kernel`.
- **Verdict:** **`CLOSED (FIXED+PROVEN)`** — `fasb-cli@8902228` (`src/adapters/jesl_mpse_canon.ts:1-146`, `src/detectors/jesl_mpse_foundation_detectors.ts:1-1029`), `fisb-cli@ac7fc87` (`src/adapters/arsumbris.ts:143-260`, `src/detectors/jesl_mpse_spec_detectors.ts:1-178`); verified live on `jesl-v3-kernel` (`83` pairs) + historical Blueprint v2 (`7` pairs) + Round 5 4-way convergence (`4/4` PASS, `0` defects).

### P-03 — Host-Global `PreToolUse` `YAML_FORBIDDEN` Gate Ownership Boundary (`2026-12-22`)
- **Process §:** `paragon_plugin_owner_lock.py` (Lock-1 plugin boundary).
- **Requires:** Global binary `PreToolUse` `YAML_FORBIDDEN` hook inside `antigravity-swe-core` must be wired by plugin owner `AG SETUP` (`6086367e`).
- **Observed Reality:** Specification delivered via Intercom `seq=#93` (`delivered: true, read: true`); `AG SETUP` has not yet landed the hook into `antigravity-swe-core/hooks.json`.
- **Verdict:** **`OPEN (HANDED OFF TO AG SETUP)`** — tracked transparently as Open Residual #1; `FAC v1.0.2`, `FASB v2.1.0`, and `FISB v2.1.0` enforce `YAML_FORBIDDEN` internally already.

## [2026-12-23 01:34] V-10 (jesl-v3-kernel 83->0), V-11 (Wave 1B B2..B4) & P-04 (Dynamic Light-Tier) Closed
tags: spec-violation-log,v-10,v-11,p-04,wave-1,workstream-a

(AGY)

### V-10 — `jesl-v3-kernel` `83` FAC/JESL/MPSE Violations Including 8-Edge DAG Cycle, 7 Dummy `*Live` Stubs & Dead `nodes/stubs.ts` (`2026-12-23`)
- **Spec §:** `implementation_plan.md` Component 2 (`B1`) + `FAC-AX-01..12` + `AU: JESL` / `AU: MPSE`
- **Spec Requires:** Acyclic DAG (`0` cycles), real live I/O in `*Live` layers, fail-closed execution/LSP/journal/Tier-2 brackets, `-` stdin support in `validate`, `0` dead stubs, `FASB v2.1.1` `EXIT=0 FRACTAL_VERIFIED`.
- **Observed Reality:** Initial `e42c66b` failed with `83` defects (`47 CRITICAL`, `32 HIGH`, `4 MEDIUM`); iterative live `FASB v2.1.1` audits drove convergence `83 -> 19 -> 5 -> 1 -> 0` (including deleting obsolete `nodes/stubs.ts` caught at `p=0.71`).
- **Verdict:** `CLOSED (FIXED+PROVEN)` at `jesl-v3-kernel@9c23544` (`JESL-v3-Wave1A-ZeroBugs-519Tests-Verified`).
- **Evidence:** `core/caps.ts:277-342`, `core/bus.ts:28-49`, `core/executor.ts`, `core/journal.ts`, `cli/handlers.ts`, `mpse/kernel-emit.ts:132`, `wraps/{effect-lsp.ts:95,artifact-gate.ts:37}`, `kernels/{bible-to-spec,verify}/activities.ts`, `nodes/index.ts` (`519/519` vitest, `6/6` proof, `FASB` `0.7963`).

### V-11 — Wave 1B Shadow SDK Bypass (`fia-fta-core`), Exception Swallows & SHA-256 Bypass (`fic-runtime-v2`), & Spec Drift (`afmc-v2`) (`2026-12-23`)
- **Spec §:** `implementation_plan.md` Component 3 (`B2..B4`) + `FAC-AX-07`
- **Spec Requires:** Zero shadow clones of `DecisionMatrix`/`CauchyFactorGraph` (direct `fac_core` import), zero silent swallows, fail-closed SHA-256 verification, and specs grounded 100% in live files (`AFMC` = `Aether Fractal Machine Code`).
- **Observed Reality:** All 3 repos remediated and re-audited live by coordinator under `FASB`/`FISB v2.1.1` (`RED_FLAG=0.65`).
- **Verdict:** `CLOSED (FIXED+PROVEN)` at `fia-fta-core@3bc328f`, `fic-runtime-v2@edc1d2f`, `afmc-v2@339e4cc` (`6/6` `FASB`/`FISB` audits `EXIT=0`, `0` bugs).

### P-04 — Static Generational Model Pin Prohibition (Workstream A, `2026-12-22`)
- **Spec §:** Operator ruling (Turns 75–80) + `GEMINI.md` §2
- **Spec Requires:** Auto-detect Google's latest light-tier model dynamically (today `gemini-helium-high`, tomorrow `gemini-oxygen-high`) instead of hardcoding `gemini-4-hydrogen`.
- **Observed Reality:** All 8 host/plugin wrapper files updated (`0/46` upstream MiMo-Code files touched), `agy-resolve-model` passed 4/4 live+synthetic Oxygen/Argon/Diamond tests, `TEMPORAL_TICKET_FSM_SUITE` `10/10`, `mimocode-memory-core` `32/32` (`3/3` runs).
- **Verdict:** `CLOSED (FIXED+PROVEN)` — synced once & frozen to `AG SETUP` (`seq=#101`).

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `ce178d2` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `ce178d208d8cd437de7c6dc71a811f3b9daa0185` (`dirty=0`)
- **Unlocked Tree SHA-256:** `90bdbf335ced2c5de509b3b69f2166c0b5012d849be3b0e43ae0a0c03bdb4f04`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9866730769230769`, `pb1=pb1:460be2931b235f5a10b748041f0f54f1f40c96a746474897d01572d478beca99`, `pbt1=pbt1:a98e22881feab158cfd1d6a98d43ae0a75f4fba65f5b4b077274ed358e7611ec`, `ast_missed=0`, `sql_rows=1`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=609`, `tg1:6d3ac2ca2d7591cae500a7ad94bf07ca40e16a7a8a1c3267e0c8fefb8919faa6`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:16fc923028e04b7807126d4aa9ea4766663191a0584626ee7e6a32de82b537e1`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=28`, `ses_d3d53186dffe4cv2bn62R7tD0j`), `C2=PASS` (`reads=29`, `ses_d3d53181effeERW7T2ytlkkUv2`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** net_unshared=false in Phase B container (live :8090 + OpenCode Go ACP); 0 ARG/TG findings; 3/3 templates/*.schema.json IMMUTABLE_ZONES bit-exact; advisory C1/C2 LOW notes only (stage2_thanatos_kernel.ts:673 prompt wording drift, semantica.ts:347 seal-check word sets, PBT not wired in package.json, cosmetic stage0 duplicate cards C-0008..C-0014).


---

## v2.4.0 Real-World Live Dogfood, PBT & Anti-Bypass Hardening (2026-12-30T02:31:29Z)

- **Sealed Checkpoint Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`HEAD -> a70f8d2d5fd3d6f6f57b36be72591bbdc320cddc`)
- **Key Delta:** Connected DAG root `selectConnectedDagEntrypoints` (eliminating false orphans), `:8090` anti-bypass axes (`TOY_TARGET_OR_EMPTY_PROBE_THEATER`, `DEFERRED_LIVE_CRASH_CLOSURE_THEATER`, `SPEC_MISSING_LIVE_DOGFOOD_CONTRACT` PBT+dogfood enforcement), zero-regex L2B verdict `Set` lookup, Bun stdout flush, and `FISB-PBT-04` (`168` trials, `5/5` mutants killed).
- **GFY v4.5 Non-Toy Verification:** `pb1` score=`0.9788` (`26` live SQLite rows, `0` zombies), `pbt1`=`PASS` (`4` props, `168` trials, `0` CE, `5/5` mutants), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections), `ar1`=`ZERO_REGRESSIONS_DETECTED` (`0` rejections), `C1`=`PASS` (`31` reads), `C2`=`PASS` (`22` reads) -> **`RELEASE_GATE_UNLOCKED`**.
- **Independent Blind Zero-Trust Audit (`ca3e3f8f`):** Verified with zero hard frauds across all raw receipts, live `pbt verify-receipt`, exported SQLite DBs, and 3 real-world crash-test scenarios.


---

## v2.4.1 Live Verification & Hardening Refresh (2026-12-30T20:40:49Z)

- **HEAD:** `cd105af9d9ad35d824fddddd7f73309f004aed4f` (`dirty=0`)
- **Key Delta:** Committed symlinked `skill/SKILL.md` v2.4 5-veto PBT-only update cleanly (`dirty=0`), re-verified Two-Key `theatricality-gate` (`tg1:f8333218...`) and `pre-commit` ARG (`ar1:eeecee09...`).
- **Receipts:** FATE v4.5 `bwrap` `pb1`=`ALLOW` (`score=0.9788`, `kills=0`, `hmac=pb1:f314b1cc6c3d981c`), `pbt`=`PASS` (`168` trials, `0` CE, `5/5` mutants, `sha=6c67ac0cc062aca2`), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections, `hmac=tg1:f8333218a5f80608`), `pre-commit` ARG `ZERO_REGRESSIONS_DETECTED` (`ar1:eeecee09c54acceb`) atop sealed `v2.4.0` GFY v4.5 `RELEASE_GATE_UNLOCKED` (`a70f8d2`).
