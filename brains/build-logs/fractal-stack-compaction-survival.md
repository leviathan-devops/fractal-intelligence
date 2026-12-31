### micro/compaction-survival — compaction-survival

tags: compaction-survival,snapshot,fic,fia,mpse,doctrine

## [2026-12-30 15:51] COMPACTION_SURVIVAL Snapshot — Fractal Stack v2.4.0 Sealed + Pre-Housekeeping State (2026-12-30)
tags: compaction-survival,v2.4.0,pbt,reporting-housekeeping,sealed-9-repos

(AGY)

# COMPACTION SURVIVAL — FRACTAL STACK v2.4.0 SEALED + PRE-HOUSEKEEPING REPORTING-GATE OVERHAUL (`2026-12-30`)

## 1. IMMUTABLE CORE DOCTRINE & VERBATIM OPERATOR MANDATES
1. **HARD BAN ON UNIT TESTING EVERYWHERE (`F-18`, `TH-16`):** Unit tests (`bun test`, `pytest` unit assertions, synthetic mocks, `--dry-run`, 1-file toy fixtures) are **EXPLICITLY FORBIDDEN** as proof across all Fractal Stack repos, skills, and global doctrine. Mandatory 3-pillar verification triad ONLY:
   - **Pillar 1 — Property-Based Testing (`mpse-pbt-kernel`):** Randomized generator invariants (`fast-check` / `hypothesis`), deterministic shrinking to minimal counterexamples, and 100% mutant kill verification (`0` surviving mutants).
   - **Pillar 2 — Live Multi-File Dogfood Crash Testing (`e2e-dogfood-crash-test`):** Run real deployed CLI/MCP/ACP/daemon entrypoints on real multi-file repos (`>=100` files), real multi-turn messy transcripts, and real OHLC market data with adversarial fault injection, positive + negative controls, PID `lstart >= stat mtime`, out-of-band SQLite verification, and `fractal_zombies == 0`.
   - **Pillar 3 — Containerized Adversarial Gauntlet (`go-fuck-yourself` v4.5 `bwrap --seccomp`):** Full 5-gate release unlock (`pb1:`, `pbt1:`, `theatricality-gate --strict-swallows`, `anti-regression-gate full` v3.13 `ARG-PBT-08`, disjoint `C1`/`C2` judges) + Blind Zero-Trust Audit + Live Host Clean-Shell Consumer Smoke (`HOST_LIVE_CONSUMER_DOGFOOD_ALL_PASS`).
2. **ZERO BOOK-REPORT / CHECKLIST / EMPTY-DAG REPORTING SLOP (`F-20`, `TH-17` — FORCING HOUSEKEEPING):**
   - Verbatim operator callout on rejected `Fractal_Stack_v24_RealWorld_PBT_Dogfood_Engineering_Report_v9.md`: *"this is just a dag chart bro i need real fucking data... WHAT THE FUCK AM I MEANT TO DO WITH THIS GIVES ME LITERALLY 0 FUCKING VISIBILITY INTO ANYTHING I AM NOT LOOKING FOR A FUCKING BOOK REPORT I NEED REAL FUCKINGD ATA VISIBILITY... UPGRADE PARAGON TRUTH GATE TO AUTO REJECT THIS FUCKING BOOK REPORT CHAT SUMAMRY SLOP FROM ANY ENGINEERING REPROTS OR LEARNING PROPOSALS... WITH SOPK IN THE LOOP WHAT IS THE ARCHITECTURE FOR THIS /design-blueprint SHOW ME RIGHT NOW... explicitly note the shitty reporting that is now forcing housekeeping."*
   - NEVER emit unexplained verb name-dumps, empty cartoon `STAGE 0 -> STAGE 1` boxes, checklist-only counts, or cryptic `{a,b}` bash shorthand in `AGENTS.md`/`GEMINI.md`/`learning_proposal*.md`. Every report and proposal MUST show real live inputs, exact internal mechanics, verbatim outputs, emitted `BUG-*.jesl.json`/`.md` cards, PBT shrink witnesses, and concrete anti-bypass catches.
3. **IMMUTABLE ZONES & SYSTEM BOUNDARIES (ZERO EXCEPTIONS):**
   - Never mutate the 5 frozen `IMMUTABLE_ZONES` in `fractal-architecture-core` (`packages/core/src/cauchy.ts:1-200`, `packages/core/src/decision_matrix.ts:1-200`, `packages/core/src/tensor.ts:1-200`, etc.) or 3 `IMMUTABLE_ZONES` in `fisb-cli`.
   - Never edit `~/.gemini/config/plugins/` directly (`LIVE_PLUGIN_DIRECT_EDIT_FORBIDDEN`); all `antigravity-swe-core` hook changes are blueprinted first and built in `$FRACTAL_HOME/packages/epoch-seal-v632-hotfix/plugins/antigravity-swe-core/scripts/engineering_report_stop_gate.py:1-808` and `paragon_truth_claim_gate.py:1-400` (or coordinated with `AG SETUP` `6086367e-6e17-4321-93c8-b4e7ab229b73`).
   - Keep `~/.gemini/config/AGENTS.md` + `~/.gemini/config/GEMINI.md` strictly `<= 18,432 B` (`18 KB`) in plain English (`learning_proposal_pbt_dogfood_v2.md` §1 currently `18,382 B`, `50 B` headroom).

## 2. SEALED 9-REPO FRACTAL STACK GROUND TRUTH (ALL `dirty=0`, `9/9 RELEASE_GATE_UNLOCKED`)
- `fractal-architecture-core@af8701d` (`FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed`, `pb1=0.9829`, `5p/215t/5/5` muts, `tg1=0`, `ar1=0`)
- `fractal-intel-mcp@2249e4d` (`FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed`, `pb1=0.9883`, `5p/206t/5/5` muts, `tg1=0`, `ar1=0`, `16/16` tools)
- `fasb-cli@1fcaf27` (`FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed`, `pb1=0.9898`, `7p/258t/7/7` muts, `tg1=0`, `ar1=0`, `135/135` files)
- `fisb-cli@a70f8d2` (`FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed`, `pb1=0.9788`, `4p/168t/5/5` muts, `tg1=0`, `ar1=0`, `562L` CAD + `8t` CoT)
- `fia-engine@8c826c2` (`FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed`, `pb1=0.9855`, `8p/226t/8/8` muts, `tg1=0`, `ar1=0`, `FX_EURUSD` `maxAbsDiff=0`)
- `fia-fta-core@29fccd3`, `jesl-v3-kernel@8b6d835`, `afmc-v2@55ecbe5`, `fic-runtime-v2@0d541f3` (clean at `FractalStack-v2.3.0-GFY-FullReleaseUnlock`, `dirty=0`).
- Blind Zero-Trust Audit `ca3e3f8f`: `0` hard frauds. Live Host Smoke: `HOST_LIVE_CONSUMER_DOGFOOD_ALL_PASS` (`exit=0`, `0` zombies).

## 3. ACTIVE HOUSEKEEPING BLOCKER (EXPLICITLY LOGGED BEFORE EXECUTION)
- `engineering_report_stop_gate.py:345-363` skipped `16/18` (`88.9%`) runs via `SKIP_DISCUSSING_NOT_REQUESTED`, excluded `learning_proposal.md` at `engineering_report_stop_gate.py:69`, and `show_me_completeness_audit.py:760-795` accepted raw verb name-dumps (`verb in draft_text`). Immediate housekeeping queue: (1) Paragon Truth Gate v2.0 SOPK CAD Blueprint, (2) Updated Learning Proposal v3 (`RequestFeedback: true`), (3) Real-Data Engineering Report v10 answering Q1-Q4 with Stage 7a+7b verification.

## [2027-01-01 01:40] Compaction Survival Snapshot — FractalStack-v2.4.1-Sealed (2027-01-01)
tags: snapshot,v2.4.1,compaction-survival

(AGY)

# COMPACTION SURVIVAL — FRACTAL INTELLIGENCE STACK (`FractalStack-v2.4.1-Sealed` | `2027-01-01`)

## 1. Immutable Operating Doctrine (Preserved Verbatim)
- **Zero Unit Tests Law (Hard Ban):** Unit tests (`bun test`, `pytest`, `vitest`, mocks, `--dry-run`, 1-file synthetic toys) are permanently banned as production proof. All verification MUST use the 3-pillar triad: (1) `mpse-pbt-kernel` (`~/.local/bin/pbt run` with `Var>0` + `100%` mutant kills + signed `pbt1:` receipts), (2) live multi-file `/e2e-dogfood-crash-test` Gates 1-7 through real consumer entrypoints, and (3) isolated `bwrap` container crash-testing (`fate` / `agy-container-test`).
- **Zero Regex as Intelligence Law (`FIC-AX-04`):** Reserve regex strictly for deterministic wire syntax (JSON, SHAs, paths, dotfiles). Route ALL semantic/intent classification to JESL typed judge cards on System One (`127.0.0.1:8090/v1/systemone`, `gemini-decision-2`) + real AST (`ripwire`/`graphify`) structure.
- **Event-Driven Liveness Law:** Never place wall-clock timeouts over active streams (use activity-reset `StreamIdleWatchdog` / `PyStreamWatchdog`), never use `Bun.sleepSync` or busy-polling, never scrape JSON out of raw stdout with regex/brace-scanning.
- **Zero YAML Law:** Pure RFC 8259 JSON + pure Markdown only (`FI_MCP_YAML_FORBIDDEN`, `YAML_FORBIDDEN`). Never emit `.jesl.md` or YAML frontmatter on MPSE/JESL/AU canon cards.
- **5-Plane Multi-Brain Discipline:** Brain 1 (`tencentdb-memory` RAM + `epochseal-continuity`), Brain 2 (`arsumbris` read-only canon SSD: `Fractal_Architecture_Stack` v1.1 + `Fractal_Intelligence_Core` v1.2 + `JESL` + `MPSE`), Brain 3 (`threads-manager` 19-micro build logs, user-gated writes), Brain 4 (`semantica-context` `WHY` decision graph), Plane 5 (`graphify` + `ripwire` + `opengrok` `:18080`).

## 2. Ground-Truth 9-Repo Sealed Anchor Table (`FractalStack-v2.4.1-Sealed`, `dirty=0`)
- `fractal-architecture-core`: `af8701d4a1be` (`fac-ts/src/index.ts:1`, `brain-core/src/watchdog.ts:1`, `brain-core/src/arch_gate.ts:1`) — Frozen 3D BM-TCA `[N,4,6]` SDK + `@fac/brain-core` event-driven watchdog & semantic arch gate.
- `fia-fta-core`: `c6c0c29dfa14` (`src/fia_fta_core/cli.py:1`, `src/fia_fta_core/viterbi.py:1`) — Deterministic Python FTA/FIA math kernel (`tensor-check`, `matrix-eval`, `viterbi-solve`, `cauchy-solve`, `jesl-eval`, `anti-lobotomy`).
- `jesl-v3-kernel`: `3cb0ebe5bb30` (`cli/src/main.ts:1`, `kernels/fta_eval.ts:1`) — Effect-TS JESL v3 0-LLM schema validator & `-Infinity` FTA evaluator (`validate`, `fta-eval`, `diagnose`, `replay`).
- `afmc-v2`: `55ecbe5b6105` (`src/afmc/compiler.py:1`, `src/afmc/cli.py:1`) — `<1 KB` AFMC v2 cognitive boot conduit compiler & validator (`~/.local/bin/afmc`).
- `fic-runtime-v2`: `0d541f3f0326` (`src/fic_runtime/boot_injector.py:1`, `src/fic_runtime/ab_harness.py:1`) — Live FIC L1 boot conduit plugin (`~/.gemini/config/plugins/fic-boot-conduit`) anchoring 12 axioms + 4 episodes (`<1 KB`).
- `fasb-cli`: `a55d5b5ff898` (`src/cli.ts:1`, `src/stage3_fcp_engine.ts:1`) — Fractal Architecture System Brain v2.4 (`~/.local/bin/fasb`), live-validated by operator on production build.
- `fisb-cli`: `cd105af9d9ad` (`src/cli.ts:1`, `src/stage3_fcp_engine.ts:1`) — Fractal Implementation System Brain v2.4 (`~/.local/bin/fisb`), spec-vs-code drift & seal gate.
- `fia-engine`: `8c826c275f73` (`src/cli.ts:1`, `src/planner.ts:1`, `src/connectors/swe.ts:1`) — Stateful Effect-TS multi-turn FIA planner & domain connectors (`~/.local/bin/fia-engine`).
- `fractal-intel-mcp`: `2249e4d1cfb6` (`src/mcp_server.ts:1`, `skill/SKILL.md:1`) — Unified 16-tool `fi_*` stdio JSON-RPC MCP server wired across Antigravity, OMP, OpenCode, MiMoCode, and DSH (`fi_substrate_health(deep_parity=true)` `12/12 ok=true`).

## 3. Multi-Brain & Remote Publication Continuity
- **Brain 2 (AU):** `Fractal_Architecture_Stack` v1.1 (`78` files, `0` diag) + `Fractal_Intelligence_Core` v1.2 (`30` files, `0` diag) audited via dual blind examinees.
- **Brain 4 (Semantica):** `19/19` empirically verified fractal decisions `SEALED` (`fasb-fisb-system-brains:6`, `fractal-intelligence-core:11`, `fractal-intelligence-architecture:1`, `afmc:1`); 3 future unbuilt AFMC v3 roadmap items (`3943176c`, `5b9fb743`, `39d0c866`) kept `PROVISIONAL`.
- **Public Disaster-Recovery Repo Target:** `leviathan-devops/fractal-intelligence` (`main` full self-contained bundle + 9 standalone self-contained architecture branches synced with `SHIP_PACKAGES/<repo>/`, `0` PII / `0` secrets / `0` `$HOME` leaks, portable across Antigravity, OpenCode, OMP, DSH, MiMoCode).
- **Separate Peer Track:** `swe-core-paragon-truth-v2@d1def28` earned final `GO` from `AG SETUP` (`seq=#445`); `~/.gemini/config/plugins/antigravity-swe-core` host deploy stays untouched pending explicit operator approval.
