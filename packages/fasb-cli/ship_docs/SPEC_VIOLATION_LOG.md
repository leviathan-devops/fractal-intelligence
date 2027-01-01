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
