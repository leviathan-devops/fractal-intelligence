### micro/compaction-survival — compaction-survival

tags: snapshot,compaction-survival,fasb,fisb,fac

## [2026-12-21 23:20] Compaction Survival Snapshot — FASB/FISB v2.0.2 (28f8316 / d1e3e0b)
tags: snapshot,compaction-survival,fasb,fisb,fac

(AGY)

## Compaction Survival Doctrine — FASB v2.0.2 & FISB v2.0.2 System Brains (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `FAC@1bd98cd`)

### 1. Mission & Immutable Non-Negotiable Architecture Laws
- **What Exists:** Two standalone, Ripgrep-shaped System Brain CLI tools built strictly on top of frozen Tri-Parity `FAC v1.0.1` (`@fac/core` + `@fac/effect` + `fac_core`, `$FRACTAL_HOME/packages/fractal-architecture-core` @ `1bd98cd`, tag `fac-v1.0.1-hardened`):
  1. **`fasb-cli` (`bin/fasb`, HEAD `28f8316`, tag `FASB-v2.0.2-L5bLiveContainerHardened-42of42Verified`):** Reactive Fractal Architecture System Brain auditing codebases against project blueprints/specs + `FAC-AX-01..12` via Ripwire (primary) + Graphify + `rg`.
  2. **`fisb-cli` (`bin/fisb`, HEAD `d1e3e0b`, tag `FISB-v2.0.2-L5bLiveContainerHardened-44of44Verified`):** Proactive Fractal Intelligence System Brain auditing specs, blueprints, reports, CoT transcripts, and Semantica `PROVISIONAL` decisions against `Ars Umbris` `FIC-AX-01..12` + `Semantica` `SEALED` WHY laws via `rg` (primary) + `Ars Umbris` + `Semantica`.
- **Immutable Hard Constraints (Operator-Locked `DC-01..DC-05`):**
  - **Zero 1D Vector Flattening (`FAC-AX-01`):** Every audited artifact uses 4-plane `FacPlaneTensor4x6` (`[N, P=4, D=6]`) + explicit per-plane `ValidMask` (`false` when plane absent — NEVER silent `0.0` infill) fed into the `272`-parameter 3D Bilinear Masked Tensor Cross-Attention (`BM-TCA`) matcher (`fasb-cli/src/stage3_fcp_engine.ts:420-646`, `fisb-cli/src/stage3_fcp_engine.ts:400-698`).
  - **Zero Ephemeral `opencode run`/`--print` (`DC-03`):** All Stage-0/Stage-2/Layer-2B LLM work MUST execute inside persistent multi-turn JSON-RPC 2.0 `opencode acp` sessions (`fasb-cli/src/aether_acp_harness.ts:1-886`, `fisb-cli/src/aether_acp_harness.ts:1-912`), flat `<=4` shard worker pool (`~250k` tokens/shard, `deepseek-v4.1-flash#high` via OpenCode Go `:4097`). NEVER spawn 1 agent per bug (`856` bugs = `856` atomic `.jesl.md` files emitted from `1–4` persistent shard sessions).
  - **Zero Regex as Semantic Intelligence (`FIC-AX-04`):** Semantic triage runs on `:8090/v1/systemone` (`gemini-decision-2`, `stage1_sopk_filter.ts:47-90`, `<=16KB` batches, `4.5s` fail-closed); every emitted bug/derailment MUST pass live `rg` + SHA-256 disk-quote bracketing (`fasb-cli/src/disk_quote_bracket.ts:1-146`, `fisb-cli/src/canon_and_disk_bracket.ts:1-101`).
  - **Pass-1 Creation -> Pass-2 In-Place Mutation (`DC-04`):** Stage 2 writes all 5 Pass-1 artifacts (`mpse_cards/BUILD-MPSE-01.md`, `bug_jesl_cards/BUG-*.jesl.md` with `## Aether Agent Notes`, `thanatos_report.md` with executive narrative, `semantica_rca.json`, `graphify_bugs.json`/`claim_graph.json`); Stage 3 runs `<0.1ms` deterministic Layer-2A FCP (`BM-TCA` + `FcpDag` + `-Infinity` `DecisionMatrix`), invokes Layer-2B ACP escalation ONLY when `action == "ESCALATE"` (`0.35 < score < 0.75`, preserving non-clearable `highSopkFloor >= 0.65`), and mutates all 5 artifacts in place with Part-3 Pass-2 annotations + writes SQLite WAL (`scope_memory.ts:15-58`).
  - **Universal Lock-22 `L5b` Proof & Honest Intensity Calibration (`DC-05`):** Unit mocks NEVER prove real-world readiness. Live container `fasb-fisb-live-e2e` (`agy 1.6.1`, `gemini-helium-high`, KEPT ALIVE) proved `~55%` real-world intensity and exposed `D1–D8` (all 6 actionable tool bugs closed in `d5c5896`/`8e4ab67`). NEVER claim "100% operator-scale stress proven" until High-Intensity Stress Gauntlet (`TP-02`) runs.

### 2. Live Anchors & Key File Paths
- Blueprints: `$FRACTAL_HOME/docs/FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md`, `$FRACTAL_HOME/docs/FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md`
- Goal Pin: `$FRACTAL_HOME/pins/FASB_FISB_SYSTEM_BRAINS_GOAL_v1.md`
- Verified Report v3: `$FRACTAL_HOME/reports/FASB_FISB_FAC_Engineering_Report_v3.md` (`d673abe47115...`, 416L, Stage 7a+7b PASS)
- Live Container: `$FRACTAL_HOME/state/agy-ct/fasb-fisb-live-e2e/` (`session_transcript.md`, `full_tui_scrollback.txt`, 5 SQLite WAL DBs)
- Visual Checkpoint PNG: `$HOME/.gemini/antigravity/brain/f602c583-b090-4af4-826b-89b229f83d83/fasb_fisb_l5b_checkpoint.png` (`sha256: 43e68347f746b3e4309ab906da8cf9b7a8019530a4389ee1b880521cbddbe343`)
- Peer Session: `AG SETUP` (`6086367e-6e17-4321-93c8-b4e7ab229b73`) synced through Intercom `seq=#90`.

## [2026-12-22 01:27] SNAPSHOT v2.0.3 — operator Battle-Hardened Compaction Survival
tags: compaction-survival,snapshot,v2.0.3,b9f31c2,266f463,1bd98cd

(AGY)

# COMPACTION_SURVIVAL — FASB v2.0.3 & FISB v2.0.3 operator System Brains (2026-12-22)

## 1. Non-Negotiable Ground Truth & Active Commits
- **`fasb-cli` (Reactive Codebase System Brain):** `$FRACTAL_HOME/packages/fasb-cli`
  - **HEAD:** `b9f31c2` (code commit `2e14c91`, tag `FASB-v2.0.3-LeviathanBattleHardened-244FilePolyglotSwarmVerified`, `dirtyCount: 0`, `hasVisualCheckpoint: true`, `hasTdaiGraph: true`).
  - **Unfiltered Zero-Skip Test Proof (`task-61319.log`):** `bun run tsc --noEmit && bun test` -> **`47 pass, 0 fail, 335 expect()` across ALL 7 files**.
  - **Plane-5 Graphify Snapshot:** `$FRACTAL_HOME/brains/codebase-graphs/fasb-cli/working-src` (`243` nodes, `569` edges, `9` communities, `control_hits(runStage3FcpEngine)=1`).
- **`fisb-cli` (Proactive Cognitive/Spec/CoT System Brain):** `$FRACTAL_HOME/packages/fisb-cli`
  - **HEAD:** `266f463` (code commit `e28b079`, tag `FISB-v2.0.3-LeviathanBattleHardened-MultiMbTxSwarmVerified`, `dirtyCount: 0`, `hasVisualCheckpoint: true`, `hasTdaiGraph: true`).
  - **Unfiltered Zero-Skip Test Proof (`task-61210.log`):** `bun run tsc --noEmit && bun test` -> **`47 pass, 0 fail, 492 expect()` across ALL 6 files**.
  - **Plane-5 Graphify Snapshot:** `$FRACTAL_HOME/brains/codebase-graphs/fisb-cli/working-src` (`232` nodes, `551` edges, `10` communities, `control_hits(runStage3FcpEngineEffect)=1`).
- **`fractal-architecture-core` (FROZEN SDK Substrate):** `$FRACTAL_HOME/packages/fractal-architecture-core`
  - **HEAD:** `1bd98cd` (`fac-v1.0.1-hardened`, **FROZEN — 0 modifications**; Plane-5 snapshot `847` nodes / `1,521` edges / `control_hits(BmtcaMatcher)=12`).
- **Bit-Exact Visual Checkpoint SHA-256 (`VC-2`):** `9b26fd79cc9b9081838ce78ef9f959750b37a58abc09ea9db3f3c68296afabc1` (`fasb_fisb_stress_l5b_checkpoint.png`, `2428x1228`, natively verified via `read_file` and `git archive` restore on BOTH tags).

## 2. Frozen Architectural Doctrine (Never Regress)
1. **Both System Brains Run on Frozen `FAC v1.0` (`@fac/core` + `@fac/effect` + `fac_core`):** Zero local shadow reimplementations (`FacPlaneTensor4x6`, 272-param 3D `BmtcaMatcher`, Kahn `FcpDag`, `-Infinity` `DecisionMatrix`, `FacCoreLayerLive`).
2. **Real Persistent Harnessed Agents ONLY (`opencode acp`, NEVER `opencode run` / `--print`):** `MAX_PERSISTENT_ACP_AGENTS = 4`, pinned to `opencode-go/deepseek-v4.1-flash#high`, reusing persistent sessions across Stage-0 distillation, Stage-2 shard reviews, and Stage-3 Layer-2B escalations.
3. **Hardened operator Scale Invariants (`H1–H7`, `P1–P3`, Implicit-Spec FP Guard):**
   - `H1`: Single-card `SOPK_TIMEOUT_MS = 4_500` preserved (`fisb-cli/tests/w3_convergence_invariants.test.ts:93`); multi-card `SOPK_BATCH_TIMEOUT_MS = 20_000` (`fasb-cli/src/stage1_sopk_filter.ts:107`, `fisb-cli/src/stage1_sopk_filter.ts:171`), `STAGE1_BATCH_CONCURRENCY = 2`, 5x `Retry-After` jittered backoff, sequential adaptive half-batch split fallback.
   - `H2`: `PRAGMA busy_timeout = 15000` FIRST before `journal_mode`/`quick_check` (`fasb-cli/src/scope_memory.ts:206`, `fisb-cli/src/scope_memory.ts:206`), conditional WAL, 8x jittered retry, `writeTx.immediate()`, `--db <sqlite>` shared swarm ledger + atomic temp-file `renameSync` in `fasb-cli/src/stage0_distiller.ts:732`.
   - `H3`: `>800KB` `#lines=start-end` virtual transcript slicing (`fisb-cli/src/stage2_thanatos_kernel.ts:145`) preserving 1-based original lines + keeping direct `partitionInto250kShards` fail-closed (`FISB_SHARD_OVERFLOW`).
   - `H4`: First-class `.pine` parser + Detector 7 `PINE_LOOKAHEAD_REPAINT` (`FAC-AP-13`), un-skipped `scripts/` directory, ancestor-package Python import blast (`fasb-cli/src/adapters/graphify.ts:58-488`), Python ternary/numpy zero-infill detection.
   - `H5–H7`: Post-scan deterministic priority queueing + `--full` + 250-file Stage-0 cap (`fasb-cli/src/stage2_thanatos_kernel.ts:1672`).
   - `P1–P3` & Implicit-Spec Guard: `.pine` fence + `FAC-AP-13` name (`fasb-cli/src/atomic_bug_emitter.ts:67-125`), `resolveEffectiveBlastSummary` (`fasb-cli/src/stage3_fcp_engine.ts:359-390`), `mergeOrEnrichRawBug` (`fasb-cli/src/stage2_thanatos_kernel.ts:1518-1560`), and implicit-spec anti-hallucination guard (`fasb-cli/src/stage0_distiller.ts:213`, `fasb-cli/src/stage2_thanatos_kernel.ts:1205`).
4. **Hard Safety Boundaries:** Never modify `fractal-architecture-core` (`1bd98cd`), never modify `epoch-seal` while peer `f88a9b52-a4f` holds owner lock, never tear down alive containers `fasb-fisb-live-e2e` or `fasb-fisb-stress-l5b` without operator approval, and never delegate image inspection to subagents.

## [2026-12-22 17:54] SNAPSHOT — Compaction Survival (FAC v1.0.2, FASB v2.1.0, FISB v2.1.0)
tags: compaction-survival,snapshot,v2.1.0,ce58ebf,8902228,ac7fc87

(AGY)

# COMPACTION SURVIVAL — FASB v2.1.0, FISB v2.1.0 & FAC v1.0.2 (2026-12-22)

## 1. Non-Negotiable Architecture Doctrine & Verbatim Operator Laws
1. **Global Binary YAML Write Ban (`YAML_FORBIDDEN` — Operator Verbatim D-10):**
   - `"I just looked up what is YAML - hard ban this and force everything to either be json or md ... CASTRATE YAML HARD JSON OR MD ONLY ... boolean.write YAML = true? REJECT ... inject a 1 line string 'YAML is BANNED. Write the output in either JSON or MD format - whichever is better suited for this task'"`
   - Enforced mechanically across `fractal-architecture-core/fac-ts/src/mpse_validator.ts:14-100`, `fractal-architecture-core/fac-py/src/fac_core/mpse_validator.py`, `fasb-cli/src/jesl_output_gate.ts:1-914`, and `fisb-cli/src/jesl_output_gate.ts:1-914`. Narrow platform-loader allowlist applies ONLY to Antigravity binary `SKILL.md` / `rules/*.md` / `agents/*.md` headers. Read-only YAML reads remain permitted. Host-global `PreToolUse` hook in `antigravity-swe-core` handed off to plugin owner `AG SETUP` (`6086367e`, Intercom `seq=#93`, `delivered: true, read: true`).
2. **Pure RFC 8259 `.jesl.json` + Dense Aether `.md` Split (D-11):**
   - Never emit `.jesl.md` hybrids or stuff full Markdown inside JSON. Every atomic bug is a 1:1 pair:
     - `BUG-NNNN-<slug>.jesl.json`: lean RFC 8259 JSON with concise 1-paragraph `notes` (`24..1600` chars), zero-LLM `tier: 1` `jesl_verify_card` (`trident-workflow-v1` with zero prompt/agent/8090 nodes), `fta_eval_spec`, and unified `pass2_fcp_enrichment`. Executable directly by `jesl-v3-kernel validate` (`EXIT=0 ok`) and `fta-eval` (`"systemOne8090": null`, 0 LLM).
     - `BUG-NNNN-<slug>.md`: full dense Aether-authored diagnosis, MPSE violated equations + remediation, and standalone line-anchored `<!-- PASS2_FCP_START -->..<!-- PASS2_FCP_END -->` footer updated structurally (`jesl_output_gate.ts:554-589`, zero `.replace()` regex splicing).
3. **Real Harnessed Agents Only (`FAC-AX-10`) & 3D Stratified Tensor (`FAC-AX-01` / `FAC-AX-09`):**
   - `opencode run` and `--print` are permanently banned (`fasb-cli/src/aether_acp_harness.ts:307-340`). All Stage-0/Stage-2/Layer-2B reasoning runs over persistent JSON-RPC 2.0 `opencode acp` sessions (`1..4` shards, `~250k` tokens/shard) with split `stdoutDecoder`/`stderrDecoder` and server-request-before-client-response ordering.
   - `FacPlaneTensor4x6` (`[N, 4, 6]`) + explicit boolean `ValidMask` (never 1D vector flattening or `0.0` infill) + 272-param 3D `BmtcaMatcher` + `FcpDag` Kahn topological sort + `-Infinity` `DecisionMatrix` imported directly from `@fac/core` and `@fac/effect`.
4. **Self-Contained Multi-Canon Foundation (`v2.1.0`):**
   - `FASB` loads read-only `AU: JESL` (`102` cards) + `AU: MPSE` (`113` cards) (`fasb-cli/src/adapters/jesl_mpse_canon.ts:1-146`, failing closed `FASB_JESL_MPSE_CANON_ZERO`) and runs 8 reactive JESL/MPSE/YAML/NUL detectors (`fasb-cli/src/detectors/jesl_mpse_foundation_detectors.ts:1-1029`) + NUL-safe `rg --text` (`fasb-cli/src/adapters/rg.ts:130-150`).
   - `FISB` loads read-only `AU: FIC` (`12` cards) + `AU: JESL` (`102`) + `AU: MPSE` (`113`) + `au-mailbox/{pending,approved}` (`fisb-cli/src/adapters/arsumbris.ts:143-260`) + Brain-4 `Semantica` RO, and runs 4 proactive spec/CoT detectors (`fisb-cli/src/detectors/jesl_mpse_spec_detectors.ts:1-178`) + AP-4 ordered multi-line `rg` verification (`fisb-cli/src/adapters/rg.ts:183-218`).

## 2. Clean Sealed Repository Commits & Ownership Boundaries
- **My Lane (Fractal Infrastructure):**
  - `fractal-architecture-core`: **`ce58ebf`** (`v1.0.2`, `cards/`: `24` pure `.json`+`.md` files, `DIRTY=[]`).
  - `fasb-cli`: **`8902228`** (`v2.1.0`, `17` `src/` files, `~/.local/bin/fasb` live symlink, `DIRTY=[]`).
  - `fisb-cli`: **`ac7fc87`** (`v2.1.0`, `17` `src/` files, `~/.local/bin/fisb` live symlink, `DIRTY=[]`).
  - Next Wave 1 Fractal targets: `jesl-v3-kernel`, `afmc-v2` (`AFMC` = `Aether Fractal Machine Code`, NEVER "Agent Firmware Compiler"), `fia-fta-core`, `fic-runtime-v2`.
- **Forbidden Boundaries:** NEVER touch `repos/epoch-seal` or `plugins/antigravity-swe-core` (owned by peer `AG SETUP` `6086367e`); NEVER tear down live containers `fasb-fisb-live-e2e` or `fasb-fisb-stress-l5b` without explicit operator approval; NEVER clone Ars Umbris into TencentDB; NEVER write Threads without explicit operator authorization.

## 3. Verified Live Status & Three Honest Residuals
- **Proven Ready for Wave 1 CLI Audits:** Round 5 4-way `meta_audit_gate.py` (`task-62357.log`): `4/4` PASS, `0` defects, `FORBIDDEN_FILES=0`, Graphify `cycleDetected=false`; `fasb-cli` `38/38` (`317 expect()`), `fisb-cli` `38/38` (`334 expect()`); Track 1 sealed suites `50/50` + `49/49` + `6/6` canary; live `jesl-v3-kernel` smoke (`83` pairs) + `0`-LLM `validate` (`EXIT=0`) / `fta-eval` (`EXIT=1`).
- **3 Open Residuals:** (1) `AG SETUP` host `PreToolUse` `YAML_FORBIDDEN` hook (`seq=#93`); (2) optional `v2.1.0` `w2` + `ablation_canary_probe.py` re-stamp on `8902228`/`ac7fc87`; (3) optional fresh `v2.1.0` `L5b` `bwrap` container re-stamp (existing live containers verified `v2.0.1`–`v2.0.3`).

## [2026-12-23 01:35] COMPACTION_SURVIVAL — Phase 0 v2.1.1 + Wave 1 B1..B4 (7/7 Sealed) + Workstream A
tags: compaction-survival,v2.1.1,wave-1,7-repos-sealed,workstream-a

(AGY)

## COMPACTION SURVIVAL SNAPSHOT — Phase 0 (`v2.1.1`) + Wave 1 (`B1..B4`) 7/7 Sealed & Workstream A Live (`2026-12-23`)

### 1. Immutable Operating Doctrine & Non-Negotiables
1. **Pure JSON + Pure Markdown Law (`YAML_FORBIDDEN` — IMMUTABLE):** `.yaml`, `.yml`, YAML frontmatter (`---`), and `.jesl.md` hybrids are permanently banned across `FAC`, `FASB`, `FISB`, and all 4 Wave 1 Fractal repos (`0` YAML files across all 7 repos). Every bug card is emitted as a paired lean machine-executable `BUG-NNNN-<slug>.jesl.json` (`24..1600`c `notes`, `tier: 1` zero-LLM `jesl_verify_card`, `fta_eval_spec`) plus companion dense Aether `.md` with standalone line-anchored `<!-- PASS2_FCP_START/END -->` footer (`fasb-cli/src/jesl_output_gate.ts:473-914`, `fisb-cli/src/jesl_output_gate.ts:473-914`).
2. **Stage-1 Calibration (`TRIAGE_RED_FLOOR = 0.65`):** Empirically calibrated over `N=317` live `:8090` `gemini-decision-2` cards (`+31%` `RED_FLAG` capture vs `0.75`) and aligned mathematically with `fisb-cli/src/stage3_fcp_engine.ts:491` (`>= TRIAGE_RED_FLOOR`) and `fractal-architecture-core/fac-ts/src/decision_matrix.ts:145` (`1 - 0.65 = 0.35 <= 0.35 -> HARD_DENY`). Zero modifications required to frozen `FAC v1.0.2`.
3. **Zero Static Generational Model Hardcodes (Workstream A):** `~/.local/bin/agy-resolve-model` dynamically resolves Google's latest light-tier model (`gemini-helium-high` today, `gemini-oxygen-high` tomorrow) from the live `agy` catalog via `:8090` `gemini-decision-2`. All 4 `antigravity-swe-core` routing files (`temporal_ticket_fsm.py`, `exact_model_worker_mcp.py`, `paragon_enforcement_hook.py`, `hooks.json`) and 4 `epochseal-continuity` wrapper files (`epochseal_continuity_core.py:42`, `epochseal_checkpoint_runner.py:565`, `mimocode-memory-core/host-shim/config.ts:58-100`, `epoch-memory-cli.ts:1257` — `0/46` upstream MiMo-Code files touched) + `~/.gemini/config/state/epochseal_config.json` (`"auto:light"`) enforce zero static Hydrogen pins.
4. **Canonical Acronyms & Hard Boundaries:**
   - `AFMC` = **Aether Fractal Machine Code** (NEVER "Agent Firmware Compiler").
   - **DO NOT touch `repos/epoch-seal-v632-hotfix/`** — owned by peer session `AG SETUP` (`6086367e-6e17-4321-93c8-b4e7ab229b73`); dynamic light-tier sync handed off frozen at Intercom `seq=#101`.
   - **NO FATE (`agy-container-test` / `bwrap`)** until operator announces FATE overhaul is complete.
   - **Native Vision Only:** Inspect all rendered PNGs directly via `read_file` in active session (`PARAGON_IMAGE_SUBAGENT_DELEGATION_REFUSED`).
   - **DO NOT tear down** live containers `fasb-fisb-live-e2e` or `fasb-fisb-stress-l5b`.

### 2. Authoritative 7-Repository Sealed Baseline (`ALL 7/7 ok=True, dirtyCount=0, vis=True, graph=True`)
| Repo | HEAD | Annotated Tag | Visual Proof |
| :--- | :---: | :--- | :--- |
| `fractal-architecture-core` | `c7b8470` | `FAC-v1.0.2-YamlForbidden-PureJsonMd-Verified` | `VC-3` (`64cd8396…`) |
| `fasb-cli` | `e843bef` | `FASB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified` | `VC-3` (`64cd8396…`) |
| `fisb-cli` | `b66c4f3` | `FISB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified` | `VC-3` (`64cd8396…`) |
| `jesl-v3-kernel` | `9c23544` | `JESL-v3-Wave1A-ZeroBugs-519Tests-Verified` | `VC-4` (`441dccbc…`) |
| `fia-fta-core` | `3bc328f` | `FIA-FTA-v2-Wave1B-FacSdk-ZeroBugs-Verified` | `VC-4` (`441dccbc…`) |
| `fic-runtime-v2` | `edc1d2f` | `FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified` | `VC-4` (`441dccbc…`) |
| `afmc-v2` | `339e4cc` | `AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified` | `VC-4` (`441dccbc…`) |

### 3. Critical File Anchors Across All Active Subsystems
- `fasb-cli/src/stage1_sopk_filter.ts:14`, `fisb-cli/src/stage1_sopk_filter.ts:14`, `fisb-cli/src/stage3_fcp_engine.ts:491` (`TRIAGE_RED_FLOOR = 0.65`)
- `fasb-cli/src/atomic_bug_emitter.ts:217`, `fisb-cli/src/atomic_derail_emitter.ts:164` (Residual #4 temp-file `validate` command hint)
- `jesl-v3-kernel/core/caps.ts:277-342`, `jesl-v3-kernel/core/bus.ts:28-49`, `jesl-v3-kernel/mpse/kernel-emit.ts:132`, `jesl-v3-kernel/wraps/artifact-gate.ts:37-41`, `jesl-v3-kernel/wraps/effect-lsp.ts:95`, `jesl-v3-kernel/kernels/verify/activities.ts:127-135`
- `fia-fta-core/src/fia_fta_core/decision_matrix.py`, `fic-runtime-v2/src/fic_v2/boot_injector.py`, `afmc-v2/src/afmc_v2/verify_compiler.py`
- Canonical Walkthrough: `$HOME/.gemini/antigravity/brain/f602c583-b090-4af4-826b-89b229f83d83/walkthrough.md`
- Canonical Report (`ER-4`): `$FRACTAL_HOME/reports/FASB_FISB_FAC_Engineering_Report_v5.md`
