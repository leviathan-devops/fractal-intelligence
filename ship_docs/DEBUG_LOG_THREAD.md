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
