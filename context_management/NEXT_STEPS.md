### micro/next-steps — next-steps

tags: snapshot,next-steps,stress-gauntlet,phase-2

## [2026-12-21 23:20] Next Steps Snapshot — High-Intensity Stress Gauntlet (TP-02) & Phase-2 Roadmap
tags: snapshot,next-steps,stress-gauntlet,phase-2

(AGY)

## Next Steps Snapshot — Post-Checkpoint Roadmap (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `FAC@1bd98cd`)

### 1. Immediate Decision Gate With Operator (Two Valid Forward Tracks)
- **Track A — Execute High-Intensity operator-Scale Stress Gauntlet (`TP-02`, Pushes Intensity `~55% -> ~95%`):**
  1. **Wave S1 — Multi-Shard & High-Defect Scale Stress (`200+` files, `>250k` tokens, `25–50+` real planted/messy defects):**
     - Run `fasb audit` & `fisb audit` against a real large messy repo (e.g., `_quarantine_2026-12-17/` + a real 150–250 file polyglot TS+Python codebase such as `Plutus Vision` / `antigravity-swe-core`), verifying: (a) `2–4` parallel ACP shards complete cleanly without context exhaustion or `:4097` 429 deadlocks, (b) `h2`/`h3 > 0` multi-hop Ripwire/Graphify blast graphs populate accurately (`fasb-cli/src/adapters/ripwire.ts:145-168`, `fasb-cli/src/stage3_fcp_engine.ts:420-646`), (c) Stage-1 `>90KB` sampling does not miss critical planted defects (`fasb-cli/src/stage2_thanatos_kernel.ts:838-875`), and (d) `25–50+` atomic `BUG-*.jesl.md` cards emit with zero deduplication loss or phantom disk quotes (`fasb-cli/src/disk_quote_bracket.ts:1-146`).
     - *Done-When:* `0` crashes, `0` phantom quotes, `>=95%` recall on planted multi-language + semantic bugs, live multi-hop `h2/h3 > 0` verified, latency & token cost measured verbatim.
  2. **Wave S2 — Adversarial Sloppy-Agent `L5b` Remediation Loop (`bwrap` `gemini-helium-medium`):**
     - Launch a fresh isolated Helium `bwrap` container containing a deliberately broken/sloppy polyglot codebase (combining 1D tensor cosplay, silent `catch {}`, unpinned SHA hashes, cyclic `FcpDag`, phantom blueprint citations, and `SEALED` Semantica contradictions) and require the consumer agent to converge from `15–30+` initial `fasb`+`fisb` bugs down to `EXIT=0 FRACTAL_VERIFIED` + `EXIT=0 FIC_ALIGNED` strictly by following `BUG-*.jesl.md` + `## Aether Agent Notes`.
     - *Done-When:* Clean multi-round convergence (`R1 >= 15 bugs -> R_final = 0 bugs`), native Markdown `session_transcript.md` exported, `0` false positives/negatives found in forensic diff.
  3. **Wave S3 — Swarm Concurrency & Residual Hygiene (`N=4..8` Parallel Runs + Minor Residuals):**
     - Fire `N=6` concurrent `fasb` + `fisb` audits simultaneously to prove zero `SQLITE_BUSY` corruption in `scope_memory.ts:15-58`, clean `:4097` retry/backoff, and bounded `:8090` latency.
     - Pin matching `effect` version across `fasb-cli`, `fisb-cli`, and `psychoscript-runtime` to kill the ~25-line `effect@3.22.6` vs `3.22.1` stderr warning.
     - Fix `agy-checkpoint`'s `tdai_client` import path (after checking plugin owner lock / syncing with `AG SETUP`) so `agy-checkpoint sync-graph` natively syncs TencentDB without manual fallback.
     - Verify `AG SETUP` Wave-1 fix staging `goal_closure_ledger.py` into `bwrap` sandbox `/sandbox/home/tools/`.
     - *Done-When:* `6/6` concurrent audits succeed cleanly, `0` Effect stderr warnings, `agy-checkpoint sync-graph` returns `tdai.ok: true`.

- **Track B — Immediate Live Production Adoption & Organic Hardening (If Operator Prefers Real Work Now):**
  - Use `bin/fasb` and `bin/fisb` immediately via `/fasb` and `/fisb` skills on the next real build (e.g., `EpochSeal v7.1/v7.2`, `Plutus Vision`, or `AFMC` overhaul), logging every live friction item directly into `micro/running-debug-log` and `micro/debug-log` (`EN-8+`) and sealing patch commits forward.

### 2. Deferred Phase-2 Architecture (Strictly AFTER CLI Tools Pass Full-Scale Stress)
- **Phase-2 Global Proactive Hook / Firewall Layer (`FASB-Guard` / `FISB-AUCS`):**
  - Design & blueprint the hook-level interception plane (`PreToolUse`/`Stop` async shadow-buffer + fail-closed `:8090` chokepoints calling `fasb`/`fisb` kernels automatically on blueprints, edits, and ship gates) ONLY after `Track A` or live adoption proves zero false-positive storms at full repo complexity.
  - Keep `fasb-fisb-live-e2e` container alive until operator explicitly authorizes teardown.

## [2026-12-22 01:27] SNAPSHOT v2.0.3 — Post-Hardening Next Steps & Pre-Crash Resumption
tags: next-steps,snapshot,v2.0.3,b9f31c2,266f463,pre-crash-resume

(AGY)

# NEXT_STEPS — Post-v2.0.3 Live Deployment & Pre-Crash Mission Resumption (2026-12-22)

## 1. Completed Wave Gate (`TP-02` CLOSED)
- `v2.0.3` operator Battle-Hardening (`fasb-cli @ b9f31c2`, `fisb-cli @ 266f463`, frozen `fractal-architecture-core @ 1bd98cd`) is **100% SEALED & VERIFIED** across:
  - Wave S1: `N=10` SQLite WAL hammer (`0/10` errors), `244`-file / `6.7MB` polyglot repo (`10/10` recall, `0` FP, live TS & Py `h1/h2/h3`), `1.5MB` real transcript (`21/21` cards, exact line `1155`).
  - Wave S2: Live `bwrap` `Gemini Helium` container (`fasb-fisb-stress-l5b`: `7->0` blueprint derailments, `25->0` bugs, `15/15` polyglot modules preserved, `session_transcript.md` + visual PNG `9b26fd79...`).
  - Wave S3: `N=6` concurrent live `3 fasb + 3 fisb` `--db` swarm (`6/6` pass in `80s`, `0` stderr) + zero-skip full unfiltered suites (**47/47 `fasb-cli` + 47/47 `fisb-cli` = 94/94 pass, 827 `expect()`**).

## 2. Immediate Operational Next Steps (Using `fasb` & `fisb` v2.0.3 Live on Waiting Builds)
1. **Wave N1 — Apply `fisb` + `fasb` v2.0.3 to the Pre-Crash Core Overhaul Queue (Why System Brains Were Created):**
   - **Track A · `EpochSeal` (`epoch-seal` — currently owner-locked by peer `f88a9b52-a4f`):** Once peer finishes `v6.3.2` / `v7.1` dashboard & early-warning nuclear-disaster tab, run `fisb audit` on the `EpochSeal v7.2` (FCP-FIE + Kraken branching) blueprint and `fasb audit` on `plugins/epochseal-v72-fie/` + `scripts/` so the 7 quarantined `v7.2` defects (`D1` fake E4b infill, `D2` 0 compactions, `D3` 48% transcript spam, `D4` dead RSI/U7, `D5` wrong `v6.3.1` SQLite schema, `D6` K2 blind-audit leak, `D7` cosmetic FCP stickers) can NEVER ship again.
   - **Track B · `FIC + FIA + AFMC + JESL v3 + ACTF` Overhaul Promotion:** Audit staged `afmc-v2` (`282caa6`), `fic-runtime-v2` (`fc459b2`), `fia-fta-core` (`8e1766e`), and `jesl-v3-kernel` (`e42c66b`) with `fisb` + `fasb` v2.0.3, rewrite the quarantined CST2 `AFMC_DEFINITIVE_TEXTBOOK_v2.md` & `AFMC` / `FIC` blueprints (passing `fisb` `EXIT=0` BEFORE implementation), and wire verified `FIC v2` + `AFMC v2` conduits onto the live host only after `EpochSeal` sign-off.
   - **Track C · `Plutus Vision Evolved` (`plutus-vision-evolved @ a86fba2`, Sprint 3 -> Sprint 4):** Run `fasb audit --full` across Python (`src/`, `scripts/`) + all `103` `.pine` indicators (`PINE_LOOKAHEAD_REPAINT` / zero-infill / 4-hop blast) and `fisb audit` on Sprint 4 specs + session transcripts.
   - **Done-When Gate per Track:** `fisb audit <spec> --transcript <tx> --project <slug>` exits `0` (`FIC_ALIGNED`) BEFORE coding, and `fasb audit <repo> --spec <spec> --full --db <shared.sqlite>` exits `0` (`FRACTAL_VERIFIED`) BEFORE any commit/promotion.
2. **Wave N2 — Phase-2 Proactive Runtime Firewall Hooks & Puffer Angels (Deferred Until CLI Mileage):**
   - Only after `fasb-cli` (`b9f31c2`) and `fisb-cli` (`266f463`) accumulate verified live-build mileage across `Plutus Vision`, `EpochSeal`, and `FIC/AFMC/FIA`, promote Speed-1/2/3 proactive hooks (`PreToolUse`/`Stop` live firewall) and train Puffer Angels on the real accumulated SQLite WAL corpus (`aether_runs` + `scope_findings`).
3. **Wave N3 — Optional Housekeeping (Operator-Gated):**
   - Review & approve the pending Brain-2 Ars Umbris mailbox proposals (`au_mailbox_list`: `FIC-AX-13`, Async-Parallel Law, plus today's Dual System-Brain & Battle-Hardening Intensity proposals).
   - Authorize teardown of `fasb-fisb-live-e2e` and `fasb-fisb-stress-l5b` containers once visual/transcript review is no longer needed (`fasb-cli/src/stage3_fcp_engine.ts:359`, `fisb-cli/src/stage2_thanatos_kernel.ts:145`, `fasb-cli/src/adapters/graphify.ts:58`).

## [2026-12-22 17:54] SNAPSHOT — Next Steps (Optional v2.1.0 Re-Stamp + Wave 1 Fractal Infrastructure)
tags: next-steps,snapshot,v2.1.0,wave-1,ce58ebf,8902228,ac7fc87

(AGY)

# NEXT STEPS — Post-v2.1.0 Wave Roadmap & Done-When Gates (2026-12-22)

## 0. Current Baseline Anchors
- **Sealed Clean `HEAD`s:** `fractal-architecture-core@ce58ebf` (`v1.0.2`), `fasb-cli@8902228` (`v2.1.0`), `fisb-cli@ac7fc87` (`v2.1.0`); live `~/.local/bin/{fasb,fisb}` symlinks point directly to `v2.1.0` (`fasb-cli/src/cli.ts:530-545`, `fisb-cli/src/cli.ts:768-799`).
- **Ready Status:** CLI Wave 1 Fractal audits are **UNBLOCKED TODAY**, with an optional quick `v2.1.0` re-stamp track if the operator wants `w2` + `6/6` canary + fresh `v2.1.0` `L5b` container stamped before Wave 1 starts.

## 1. Optional Hygiene Track — `v2.1.0` Full Parity Re-Stamp (Closing Residuals #2 & #3)
- **Step H1 — Re-Run Full Unfiltered `bun test` + `ablation_canary_probe.py` on `8902228` / `ac7fc87`:**
  - Execute `cd repos/fasb-cli && bun test` (including `w2` live suite) + `cd repos/fisb-cli && bun test` + `python3 tools/ablation_canary_probe.py`.
  - **Done-When:** `0` skips, `0` failures across every test file in both repos, and `CANARY_RECALL=1.0 (6/6)` stamped against `8902228`/`ac7fc87`.
- **Step H2 — Fresh `v2.1.0` `L5b` Consumer-Agent `bwrap` Container Stamp + Visual Checkpoint `VC-3`:**
  - Run one fresh `bwrap` Helium consumer-agent build verifying `v2.1.0`'s `.jesl.json` + `.md` pair format, `0`-LLM `jesl-v3-kernel validate` consumption, and `AU: JESL/MPSE` detectors end-to-end.
  - **Done-When:** Verbatim `full_tui_scrollback.txt` + SQLite WAL rows + `VC-3` PNG (`sha256` verified via `git archive`) + `agy-checkpoint commit` on `fasb-cli`/`fisb-cli` `v2.1.0`.
- **Step H3 — Track `AG SETUP` Host `PreToolUse` `YAML_FORBIDDEN` Hook (`seq=#93`, Residual #1):**
  - Do NOT edit `antigravity-swe-core` directly (owned by `AG SETUP` `6086367e`). Verify via Intercom once `AG SETUP` lands the binary `YAML_FORBIDDEN` hook and container-tests it cleanly.

## 2. Primary Forward Wave — Wave 1 Fractal Infrastructure Overhaul (Using Live `FASB v2.1.0` + `FISB v2.1.0`)
1. **Wave 1A — `jesl-v3-kernel` Live Production Remediation (Already Audited: `83` Atomic `.jesl.json` Cards in `/tmp/fasb_v210_live_jesl_smoke`):**
   - Triage and fix all real defects surfaced by `fasb-cli@8902228`: circular imports (`core/caps.ts <-> core/errors.ts`), stub `*Live` layers (`ShellLive = Layer.succeed(Shell, dummyShell)` at `core/caps.ts:108`), swallowed channel writes + `{ok:1}` synthetic infill (`core/executor.ts:215,219`), unhashed journal timestamp bypass (`core/journal.ts:44`), `\x00` NUL byte (`kernels/plan-weaver/activities.ts:270`), invalid workflow fixtures, and YAML configs.
   - **Done-When:** `fasb audit repos/jesl-v3-kernel` exits **`0 FRACTAL_VERIFIED`** (`0` atomic bugs, `0` `-Infinity` vetoes, `0` Graphify cycles) AND every `BUG-*.jesl.json` `jesl_verify_card` validates & clears with `0` LLM inference.
2. **Wave 1B — `afmc-v2` (`Aether Fractal Machine Code`), `fia-fta-core` & `fic-runtime-v2` Baseline Audits & Rebuilds:**
   - Run `fisb audit` across every blueprint/spec/transcript BEFORE coding (`fisb-cli/src/detectors/jesl_mpse_spec_detectors.ts:60-177`) to block any YAML, prose-as-math, 1D-vector, or CoT-shortcut derailment proactively.
   - Run `fasb audit` on quarantined baseline repos (`_quarantine_2026-12-17/`) and new FAC-native implementations (`fasb-cli/src/stage3_fcp_engine.ts:580-665`) until all repos converge to `EXIT=0 FRACTAL_VERIFIED` with `0` stubs and `0` YAML.
   - **Done-When:** Every spec exits `0 FIC_ALIGNED` on `fisb`, every implementation exits `0 FRACTAL_VERIFIED` on `fasb`, and full E2E/L5/Lock-20 suites pass.
3. **Wave 2 (Deferred Until Wave 1 Mileage Accumulates):**
   - Evaluate live CLI audit logs across `jesl-v3-kernel`, `afmc-v2`, `fia-fta-core`, `fic-runtime-v2`, and `plutus-vision-evolved` before designing Phase-2 runtime hooks or Puffer Angels integration (zero premature hook expansion).
4. **Live Container Hygiene (Operator-Gated):**
   - Keep `fasb-fisb-live-e2e` and `fasb-fisb-stress-l5b` alive until operator explicitly requests teardown.

## [2026-12-23 01:35] NEXT_STEPS — Post-Wave 1 Production State & Wave 2 Backlog
tags: next-steps,wave-2,plutus-vision-evolved,v2.1.1,post-wave-1

(AGY)

## NEXT STEPS SNAPSHOT — Post-Wave 1 Production Readiness & Wave 2 Targets (`2026-12-23`)

### Immediate Status After Sealing All 7/7 Repos (`e843bef`, `b66c4f3`, `c7b8470`, `9c23544`, `3bc328f`, `edc1d2f`, `339e4cc`)
All Phase 0 (`A1..A3`) and Wave 1 (`B1..B4`) gates from `$HOME/.gemini/antigravity/brain/f602c583-b090-4af4-826b-89b229f83d83/implementation_plan.md` are **100% CLOSED AND SEALED**. Both `fasb` (`~/.local/bin/fasb` -> `fasb-cli@e843bef`) and `fisb` (`~/.local/bin/fisb` -> `fisb-cli@b66c4f3`) are live production tools on `$PATH` with `TRIAGE_RED_FLOOR = 0.65`, 3-chokepoint pure-JSON/MD `JeslOutputGateFirewall` (`fasb-cli/src/jesl_output_gate.ts:473-914`), and `AU: FIC+JESL+MPSE` multi-canon positive controls.

### Ordered Wave 2 Candidate Backlog (Operator-Directed Priority)
1. **Wave 2A — Live `FASB`/`FISB v2.1.1` Combat Audit on `plutus-vision-evolved` (`Sprint 3` Unblock):**
   - Run `fisb audit` on Plutus Vision Evolved Sprint 3 blueprint/specs (`plutus-vision-evolved/docs/`) and `fasb audit` on `$FRACTAL_HOME/packages/plutus-vision-evolved` (leveraging `v2.0.3+` `.pine` + Python polyglot blast support at `fasb-cli/src/adapters/graphify.ts` & `PINE_LOOKAHEAD_REPAINT` detection).
   - Remediate the open E1+E2 (`Z->A`) chart-polish queue (`SS` net-drift cap, `PBS` `prior BS + RED_1A` gate, `DXY 12-07` Tue–Wed FOMC split, `USD RED_1A > ORANGE` ranking, 10-char tag truncations) with `fasb`/`fisb` gating every commit.
   - **Done-When Gate:** `fasb audit` `EXIT=0 FRACTAL_VERIFIED` + `fisb audit` `EXIT=0 FIC_ALIGNED` + `Pinebox1` visual chart sign-off via native `read_file` + `agy-checkpoint commit`.
2. **Wave 2B — Coordinate Host-Global `PreToolUse` `YAML_FORBIDDEN` Hook with `AG SETUP` (`6086367e`):**
   - Confirm `AG SETUP` (`6086367e-6e17-4321-93c8-b4e7ab229b73`) completes its frozen FATE v2.1 + `deploy.sh --release-gate` promotion of `repos/epoch-seal-v632-hotfix` (carrying our 8 synced Workstream A dynamic light-tier files).
   - Once `AG SETUP` finishes v6.3.2 promotion, verify `seq=#93` host-global `PreToolUse` `YAML_FORBIDDEN` write-denial hook lands cleanly inside `antigravity-swe-core/scripts/paragon_enforcement_hook.py` (reads allowed, `.yaml`/`.yml`/YAML frontmatter writes rejected with the 1-line operator mandate).
   - **Done-When Gate:** Positive control (`.json`/`.md` writes allowed) + negative control (`.yaml`/`.yml`/frontmatter writes denied with `YAML_FORBIDDEN`) verified live.
3. **Wave 2C — Optional Post-FATE-Overhaul `v2.1.1` `L5b` Consumer-Agent Re-Stamp (Deferred Per Operator Ban):**
   - Once the operator signals FATE (`agy-container-test` / `bwrap`) overhaul is complete, run one fresh `v2.1.1` consumer-agent `L5b` session verifying a cold Helium agent organically consuming paired `.jesl.json` + `.md` cards and zero-LLM `jesl-v3-kernel validate -` / `fta-eval -` inside an isolated sandbox.
   - **Done-When Gate:** `full_tui_scrollback.txt` + `aether_runs.sqlite` WAL rows + `0` host leaks + `0` YAML writes.
4. **Wave 2D — `agy-checkpoint sync-graph` `tdai_client` Packaging Fix (Minor Ops Hygiene):**
   - Note that `agy-checkpoint sync-graph --write-doc --codegraph` wrote valid local `docs/git_worktree_graph.json` and `.codegraph/` SQLite graphs across all 7 repos (`7/7` `hasTdaiGraph: true`), while printing `tdai_client_import_failed: No module named 'tdai_client'` for direct HTTP TDAI push. Adding `tdai_client` to `agy-checkpoint`'s Python path (in the `agy-checkpoint` tooling owner session) will enable automatic HTTP push alongside MCP `tdai_checkpoint`.
   - **Done-When Gate:** `agy-checkpoint sync-graph --codegraph` returns `"tdai": {"ok": true}` without fallback.
5. **Wave 2E — Push `FASB_FISB_FAC_Engineering_Report_v5.md` (Discord-Clean Copy) to `#engineering-reports` If Requested:**
   - Only if operator requests Discord upload: generate Discord-clean copy (`--discord-clean`, zero `carousel` fences, zero local PNG embeds), verify with `show_me_completeness_audit.py --discord-clean`, and attach `VC-3` & `VC-4` PNGs natively via `jarvis_dc_upload`.

## [2026-12-23 01:43] NEXT_STEPS — Post-Wave 1 Production State & Wave 2 Backlog (Anchor-Verified)
tags: next-steps,wave-2,plutus-vision-evolved,v2.1.1,post-wave-1

(AGY)

## NEXT STEPS SNAPSHOT — Post-Wave 1 Production Readiness & Wave 2 Targets (`2026-12-23`, Anchor-Complete)

### Immediate Status After Sealing All 7/7 Repos (`e843bef`, `b66c4f3`, `c7b8470`, `9c23544`, `3bc328f`, `edc1d2f`, `339e4cc`)
All Phase 0 (`A1..A3`) and Wave 1 (`B1..B4`) gates from `$HOME/.gemini/antigravity/brain/f602c583-b090-4af4-826b-89b229f83d83/implementation_plan.md` are **100% CLOSED AND SEALED**. Both `fasb` (`~/.local/bin/fasb` -> `fasb-cli@e843bef`) and `fisb` (`~/.local/bin/fisb` -> `fisb-cli@b66c4f3`) are live production tools on `$PATH` with `TRIAGE_RED_FLOOR = 0.65` (`fasb-cli/src/stage1_sopk_filter.ts:14`, `fisb-cli/src/stage3_fcp_engine.ts:491`), 3-chokepoint pure-JSON/MD `JeslOutputGateFirewall` (`fasb-cli/src/jesl_output_gate.ts:473-914`), and `AU: FIC+JESL+MPSE` multi-canon positive controls.

### Ordered Wave 2 Candidate Backlog (Operator-Directed Priority)
1. **Wave 2A — Live `FASB`/`FISB v2.1.1` Combat Audit on `plutus-vision-evolved` (`Sprint 3` Unblock):**
   - Run `fisb audit` on Plutus Vision Evolved Sprint 3 blueprint/specs (`plutus-vision-evolved/docs/`) and `fasb audit` on `$FRACTAL_HOME/packages/plutus-vision-evolved` (leveraging `v2.0.3+` `.pine` + Python polyglot blast support at `fasb-cli/src/adapters/graphify.ts:1` & `PINE_LOOKAHEAD_REPAINT` detection).
   - Remediate the open E1+E2 (`Z->A`) chart-polish queue (`SS` net-drift cap, `PBS` `prior BS + RED_1A` gate, `DXY 12-07` Tue–Wed FOMC split, `USD RED_1A > ORANGE` ranking, 10-char tag truncations) with `fasb`/`fisb` gating every commit.
   - **Done-When Gate:** `fasb audit` `EXIT=0 FRACTAL_VERIFIED` + `fisb audit` `EXIT=0 FIC_ALIGNED` + `Pinebox1` visual chart sign-off via native `read_file` + `agy-checkpoint commit`.
2. **Wave 2B — Coordinate Host-Global `PreToolUse` `YAML_FORBIDDEN` Hook with `AG SETUP` (`6086367e`):**
   - Confirm `AG SETUP` (`6086367e-6e17-4321-93c8-b4e7ab229b73`) completes its frozen FATE v2.1 + `deploy.sh --release-gate` promotion of `repos/epoch-seal-v632-hotfix` (carrying our 8 synced Workstream A dynamic light-tier files).
   - Once `AG SETUP` finishes v6.3.2 promotion, verify `seq=#93` host-global `PreToolUse` `YAML_FORBIDDEN` write-denial hook lands cleanly inside `antigravity-swe-core/scripts/paragon_enforcement_hook.py:1568` (reads allowed, `.yaml`/`.yml`/YAML frontmatter writes rejected with the 1-line operator mandate).
   - **Done-When Gate:** Positive control (`.json`/`.md` writes allowed) + negative control (`.yaml`/`.yml`/frontmatter writes denied with `YAML_FORBIDDEN`) verified live.
3. **Wave 2C — Optional Post-FATE-Overhaul `v2.1.1` `L5b` Consumer-Agent Re-Stamp (Deferred Per Operator Ban):**
   - Once the operator signals FATE (`agy-container-test` / `bwrap`) overhaul is complete, run one fresh `v2.1.1` consumer-agent `L5b` session verifying a cold Helium agent organically consuming paired `.jesl.json` + `.md` cards and zero-LLM `jesl-v3-kernel/cli/handlers.ts:112-147` (`validate -` / `fta-eval -`) inside an isolated sandbox.
   - **Done-When Gate:** `full_tui_scrollback.txt` + `aether_runs.sqlite` WAL rows + `0` host leaks + `0` YAML writes.
4. **Wave 2D — `agy-checkpoint sync-graph` `tdai_client` Packaging Fix (Minor Ops Hygiene):**
   - Note that `agy-checkpoint sync-graph --write-doc --codegraph` wrote valid local `docs/git_worktree_graph.json` and `.codegraph/` SQLite graphs across all 7 repos (`7/7` `hasTdaiGraph: true`), while printing `tdai_client_import_failed: No module named 'tdai_client'` for direct HTTP TDAI push. Adding `tdai_client` to `agy-checkpoint`'s Python path will enable automatic HTTP push alongside MCP `tdai_checkpoint`.
   - **Done-When Gate:** `agy-checkpoint sync-graph --codegraph` returns `"tdai": {"ok": true}` without fallback.
5. **Wave 2E — Push `FASB_FISB_FAC_Engineering_Report_v5.md` (Discord-Clean Copy) to `#engineering-reports` If Requested:**
   - Only if operator requests Discord upload: verify `--discord-clean` via `show_me_completeness_audit.py --discord-clean`, and attach `VC-3` & `VC-4` PNGs natively via `jarvis_dc_upload`.

## [2026-12-23 15:39] Next Steps — Unified Fractal MCP, FIC Host Wiring & FIA Agent Runtime
tags: roadmap,mcp,fic-runtime,fia,next-steps

(AGY)

## [2026-12-23T15:36:00+03:00] — Next Steps (Post-Ship-Package Roadmap)
1. **Build Unified Fractal Intelligence MCP (`fractal-intel-mcp`):** Implement Phases 0..3 of validated `$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md` (16 `fi_*` tools, Bun Effect-TS stdio, `runs.sqlite` WAL async jobs, direct `@fac/core`, RO `AU:FIC+JESL+MPSE`, `jesl-v3-kernel`, `fia-fta-core`, `rg` + `ripwire`), self-audit with `FASB`+`FISB`, register in `mcp_config.json`.
2. **Finish `FIC Runtime v2` Host Promotion:** Expand `fic_l1_boot_conduit.afmc` (or L1/L2 tiering) beyond `6/12` cards, replace hardcoded `DEFAULT_HYDROGEN_MODEL` in `ab_harness.py:38` with `agy-resolve-model`, wire `boot_injector.py` into host hooks, and symlink `afmc-v2-compiler` + `fia-tensor-kernel` skills to `~/.gemini/config/skills/`.
3. **Elevate `FIA` from Mathematical Solver Kernel to Full Multi-Turn Agent Runtime:** Install `fia-fta-core` bin to `~/.local/bin/`, add TS/Effect-TS parity layer over `fia-fta-core`, and build stateful anchor-first Cauchy+Viterbi planner loops for live Plutus Vision & SWE tracks.
