### micro/post-compaction-prompt — post-compaction-prompt

tags: snapshot,post-compaction-prompt,boot-sequence,fasb,fisb

## [2026-12-21 23:20] Post-Compaction Boot Prompt — FASB/FISB v2.0.2 (28f8316 / d1e3e0b)
tags: snapshot,post-compaction-prompt,boot-sequence,fasb,fisb

(AGY)

## Post-Compaction Boot Prompt — FASB v2.0.2 & FISB v2.0.2 (`fasb-cli@28f8316`, `fisb-cli@d1e3e0b`, `FAC@1bd98cd`)

Execute this exact boot sequence immediately upon resuming FASB/FISB work after compaction:

1. **Recall RAM & Load Live State (Turn 1 Parallel):**
   - Call `tdai_recall` + `tdai_kb_lookup(query="git-worktree-graph:fasb-cli")` + `tdai_kb_lookup(query="git-worktree-graph:fisb-cli")`.
   - Read `#entry-latest` of `antigravity/fasb-fisb-system-brains-build-log` across `micro/current-state`, `micro/next-steps`, `micro/task-queue`, and `micro/evidence-state`.
   - Verify live repo HEADs and runtime ports in one `run_command`:
     ```bash
     git -C $FRACTAL_HOME/packages/fasb-cli rev-parse --short HEAD # expect 28f8316+
     git -C $FRACTAL_HOME/packages/fisb-cli rev-parse --short HEAD # expect d1e3e0b+
     git -C $FRACTAL_HOME/packages/fractal-architecture-core rev-parse --short HEAD # expect 1bd98cd (frozen)
     curl -sf http://127.0.0.1:8090/health && curl -sf http://127.0.0.1:4097/health || true
     ```
2. **Verify Inviolable Standing Laws Before Any Edit or Run:**
   - **Never mutate frozen `FAC v1.0.1` (`1bd98cd`)** without an explicit operator directive.
   - **Never introduce `opencode run`/`--print`** (`fasb-cli/src/aether_acp_harness.ts:1-886`, `fisb-cli/src/aether_acp_harness.ts:1-912` MUST remain persistent JSON-RPC 2.0 `opencode acp`, `<=4` shards).
   - **Never flatten 4×6 `FacPlaneTensor4x6` + `ValidMask` into 1D vectors** (`fasb-cli/src/stage3_fcp_engine.ts:420-646`, `fisb-cli/src/stage3_fcp_engine.ts:400-698`).
   - **Never drop `Aether Agent Notes`, `ripwire_callers` XML parsing (`fasb-cli/src/adapters/ripwire.ts:145-168`), barrel+multiline `@fac/core` resolution (`fasb-cli/src/stage2_thanatos_kernel.ts:219-245`), or `<=90KB` 100% file queueing (`fasb-cli/src/stage2_thanatos_kernel.ts:838-875`).**
   - **Never tear down `fasb-fisb-live-e2e`** (`$FRACTAL_HOME/state/agy-ct/fasb-fisb-live-e2e/`) without explicit operator approval.
   - **Never claim "100% full-scale stress proven" until High-Intensity Stress Gauntlet (`TP-02`: Waves S1–S3)** has been executed and verified live (`~55%` intensity proven as of `28f8316`/`d1e3e0b`).
   - **Never delegate PNG/image inspection to a subagent** — always inspect visuals natively via `read_file`.
   - **Default to `/show-me` `<=76`-col box-drawing ASCII diagrams + crisp numbered footnotes** in every architectural, status, or report reply.
3. **Execute Active Operator Track:**
   - If operator authorized **Track A (`TP-02` High-Intensity Stress Gauntlet)**: execute Wave S1 (200+ file multi-shard polyglot scale + 25–50+ bugs + `h2/h3 > 0`), Wave S2 (sloppy/degraded Helium `L5b` multi-round remediation loop), and Wave S3 (`N=6` concurrent swarm stress + residual Effect warning & `agy-checkpoint` `tdai_client` cleanup).
   - If operator chose **Track B (Live Adoption)**: invoke `/fasb` & `/fisb` on the active project build, capture every real friction defect into `micro/running-debug-log` + `micro/debug-log` (`EN-8+`) immediately, and fix forward cleanly.
   - Run full unfiltered `bun test` (`fasb-cli`: 6 files, `fisb-cli`: 5 files) + `tsc --noEmit` after ANY code edit before sealing the next semantic `agy-checkpoint` token (`FASB-v2.0.3-...` / `FISB-v2.0.3-...`).

## [2026-12-22 01:28] SNAPSHOT v2.0.3 — operator Post-Compaction Boot Sequence
tags: post-compaction-prompt,snapshot,v2.0.3,b9f31c2,266f463,boot-sequence

(AGY)

# POST-COMPACTION_PROMPT — Boot Sequence for Future Sessions Using FASB/FISB v2.0.3 (2026-12-22)

## 1. Exact Boot Verification Sequence (< 10 Seconds)
When waking post-compaction or booting a fresh session that builds on or invokes `fasb-cli` / `fisb-cli`:
1. **Verify Sealed Repo HEADs & Frozen `FAC` Parity (Read-Only):**
   - `git -C $FRACTAL_HOME/packages/fasb-cli log -1 --oneline --decorate` -> expect `b9f31c2` (`FASB-v2.0.3-LeviathanBattleHardened-244FilePolyglotSwarmVerified`, `0` dirty).
   - `git -C $FRACTAL_HOME/packages/fisb-cli log -1 --oneline --decorate` -> expect `266f463` (`FISB-v2.0.3-LeviathanBattleHardened-MultiMbTxSwarmVerified`, `0` dirty).
   - `git -C $FRACTAL_HOME/packages/fractal-architecture-core log -1 --oneline --decorate` -> expect `1bd98cd` (`fac-v1.0.1-hardened`, **FROZEN — NEVER EDIT**).
2. **Recall Multi-Brain Context Across All 5 Planes (Zero Re-Discovery):**
   - **Brain 1 (Hot RAM):** `tdai_kb_lookup(query="fasb-fisb")` + `tdai_recall` for active reflexes (`fasb-fisb:reflex:01..02`) & CSA (`csa:fasb-fisb-system-brains-usage`).
   - **Brain 4 (Semantica `WHY`):** `semantica_query_decisions(project="fasb-fisb-system-brains")` and `semantica_query_decisions(project="fractal-intelligence-core")` BEFORE modifying any stage, timeout, WAL pragma, or detector.
   - **Brain 3 (Build Log):** Read `#entry-latest` of `antigravity/fasb-fisb-system-brains-build-log#micro/current-state` and `micro/engineering-reports` (`ER-2`).
   - **Plane 5 (Codebase Graph):** Fresh `working-src` snapshots live under `$FRACTAL_HOME/brains/codebase-graphs/{fasb-cli,fisb-cli,fractal-architecture-core}/working-src`.

## 2. Exact Production CLI Invocation Patterns (Use Live on `Plutus Vision`, `EpochSeal`, `FIC/FIA/AFMC`)
1. **Pre-Build Spec/Blueprint/CoT Gate (`fisb-cli @ 266f463`, MUST exit `0` BEFORE coding):**
   ```bash
   $FRACTAL_HOME/packages/fisb-cli/bin/fisb audit <blueprint_or_spec.md> \
     --transcript <session_transcript.jsonl> --project <semantica_slug> \
     --out <unique_out_dir> --db <shared_swarm_wal.sqlite>
   ```
   *(Handles `>1MB` transcripts automatically via `800KB` `#lines=start-end` slicing in `fisb-cli/src/stage2_thanatos_kernel.ts:145`; add `--full` to bypass CLEAN sampling.)*
2. **Post-Build Codebase Gate (`fasb-cli @ b9f31c2`, MUST exit `0` BEFORE commit/ship):**
   ```bash
   $FRACTAL_HOME/packages/fasb-cli/bin/fasb audit <target_repo> \
     --spec <blueprint_or_spec.md> --transcript <session_transcript.jsonl> \
     --out <unique_out_dir> --db <shared_swarm_wal.sqlite> --full
   ```
   *(Covers TS, JS, Python, `scripts/`, and `.pine` including `PINE_LOOKAHEAD_REPAINT` in `fasb-cli/src/adapters/graphify.ts:58-488` and `fasb-cli/src/stage2_thanatos_kernel.ts:217`; concurrent Kraken workers share `--db` safely with isolated `--out` via `fasb-cli/src/scope_memory.ts:206`.)*

## 3. Hard Guardrails & Preserved Test Pins
- Never weaken `SOPK_TIMEOUT_MS = 4_500` (`fisb-cli/tests/w3_convergence_invariants.test.ts:93`), direct `FISB_SHARD_OVERFLOW` (`:909`), or `FASB_SHARD_OVERFLOW` / `FASB_FABRICATED_CITATION` (`fasb-cli/tests/w5_fix8_invariants.test.ts:300,341`).
- Any future modification to `fasb-cli` or `fisb-cli` MUST pass the FULL unfiltered zero-skip `bun run tsc --noEmit && bun test` suite (`47/47` each) — never subset-only runs.
- Keep `fasb-fisb-live-e2e` and `fasb-fisb-stress-l5b` containers alive and keep `epoch-seal` untouched while peer `f88a9b52-a4f` holds owner lock.

## [2026-12-22 17:54] SNAPSHOT — Post-Compaction Boot Prompt (FAC v1.0.2, FASB v2.1.0, FISB v2.1.0)
tags: post-compaction-prompt,snapshot,v2.1.0,ce58ebf,8902228,ac7fc87

(AGY)

# POST-COMPACTION BOOT PROMPT — FASB v2.1.0, FISB v2.1.0 & FAC v1.0.2 (2026-12-22)

## 1. Immediate Boot Sequence (Execute on Turn 1 After Compaction)
1. **Brain 1 Hot RAM First:** Call `tdai_recall` + `tdai_workspace_pulse` (`:8420`) to pull active `W2` loops, reflex `reflex:yaml-forbidden-and-json-md-split` (`msg-7cf62ae4f47b`), and latest rolling checkpoint (`msg-8a185bb667c9`).
2. **Brain 4 Semantica `WHY` Check:** Query `semantica_query_decisions(project="fasb-fisb-system-brains")` (decision `99e8f4e2`) and `semantica_query_decisions(project="fasb-fisb-system-brains-failures")` (6/6 `SEALED` failure chain `d1540b7c..ef981126`) before touching any emitter, firewall, or detector code.
3. **Verify Live Ground Truth on Disk (Zero Memory Trust):**
   - Confirm clean `HEAD`s: `fractal-architecture-core@ce58ebf` (`v1.0.2`), `fasb-cli@8902228` (`v2.1.0`), `fisb-cli@ac7fc87` (`v2.1.0`).
   - Confirm live `$PATH` symlinks `~/.local/bin/fasb` and `~/.local/bin/fisb`, `:8090/health` (`gemini-decision-2`), and `:8420/health`.
   - Read latest `#entry-latest` of `micro/current-state`, `micro/next-steps`, `micro/task-queue`, and `micro/engineering-reports` (`ER-3`) in `antigravity/fasb-fisb-system-brains-build-log`.

## 2. Frozen Architectural Contracts & Exact Code Anchors
- **YAML Permanently Banned (`YAML_FORBIDDEN`):** Never write `.yaml`/`.yml`, `.jesl.md`, or `---` YAML frontmatter (only Antigravity platform `SKILL.md`/`rules/*.md`/`agents/*.md` headers are exempt). Enforced in `fractal-architecture-core/fac-ts/src/mpse_validator.ts:14-100`, `fasb-cli/src/jesl_output_gate.ts:1-914`, and `fisb-cli/src/jesl_output_gate.ts:1-914`.
- **Lean `.jesl.json` + Dense Aether `.md` Pair:** Every bug card is 1:1 `BUG-NNNN-<slug>.jesl.json` (`24..1600`c `notes` + zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec` + `pass2_fcp_enrichment`) + `BUG-NNNN-<slug>.md` (full Aether prose + MPSE equations + line-anchored `<!-- PASS2_FCP_START/END -->` footer at `jesl_output_gate.ts:554-589`).
- **Self-Contained Multi-Canon (`v2.1.0`):** `FASB` reads `AU: JESL` (`102`) + `AU: MPSE` (`113`) (`fasb-cli/src/adapters/jesl_mpse_canon.ts:1-146`) + runs 8 reactive detectors (`fasb-cli/src/detectors/jesl_mpse_foundation_detectors.ts:1-1029`) + NUL-safe `rg --text` (`fasb-cli/src/adapters/rg.ts:130-150`). `FISB` reads `AU: FIC` (`12`) + `JESL` (`102`) + `MPSE` (`113`) + `au-mailbox/{pending,approved}` (`fisb-cli/src/adapters/arsumbris.ts:143-260`) + runs 4 proactive spec/CoT detectors (`fisb-cli/src/detectors/jesl_mpse_spec_detectors.ts:1-178`) + AP-4 multi-line `rg` (`fisb-cli/src/adapters/rg.ts:183-218`).
- **Fail-Closed Laws:** `!pass2Annotated` forces `SHIP_BLOCKED`/`exit=2` (`fasb-cli/src/stage3_fcp_engine.ts:628-647`); `--transcript` omitted sets `cotPlaneValid=false` and `cotImpulseRoot=null` (`fisb-cli/src/semantica_rca_builder.ts:109-140`); persistent `opencode acp` ONLY (`opencode run`/`--print` permanently banned; `aether_acp_harness.ts:307-340`).

## 3. Hard Scope Guardrails & Next Execution Queue
- **My Lane:** Fractal Infrastructure ONLY (`fractal-architecture-core`, `fasb-cli`, `fisb-cli`, `jesl-v3-kernel`, `afmc-v2` = `Aether Fractal Machine Code`, `fia-fta-core`, `fic-runtime-v2`).
- **DO NOT TOUCH:** `repos/epoch-seal` or `plugins/antigravity-swe-core` (owned by `AG SETUP` `6086367e`; Intercom `seq=#93` already delivered & read); DO NOT tear down live containers `fasb-fisb-live-e2e` or `fasb-fisb-stress-l5b`.
- **Honest Residuals to Track:** (1) `AG SETUP` host `PreToolUse` `YAML_FORBIDDEN` hook (`seq=#93`), (2) optional `v2.1.0` `w2` + `ablation_canary_probe.py` re-stamp on `8902228`/`ac7fc87`, (3) optional fresh `v2.1.0` `L5b` `bwrap` container re-stamp.
- **Immediate Ready Action:** Proceed into Wave 1 (`jesl-v3-kernel` 83-bug remediation -> `afmc-v2` / `fia-fta-core` / `fic-runtime-v2`) or run the optional `v2.1.0` `w2` + `L5b` re-stamp per operator direction.

## [2026-12-23 01:36] POST-COMPACTION_PROMPT — Post-Wave 1 Sealed 7-Repo & Dynamic Light-Tier Boot
tags: post-compaction-prompt,v2.1.1,wave-1,7-repos-sealed,boot

(AGY)

## POST-COMPACTION BOOT PROMPT — Post-Wave 1 Production Baseline (`2026-12-23`)

Execute this exact boot sequence immediately upon resuming after compaction or opening a fresh Wave 2 session:

### Step 1 — Multi-Brain RAM-First Boot & Ground-Truth Sanity Check
1. Call `tdai_recall` + `tdai_workspace_pulse` to pull active Brain-1 state (`f602c583` checkpoints & durable facts).
2. Read the latest entry (`#entry-latest`) of `antigravity/fasb-fisb-system-brains-build-log` micro-threads `micro/current-state`, `micro/next-steps`, `micro/build-state`, and `micro/engineering-reports` (`ER-4`) if re-orienting on the 7-repo Fractal stack.
3. Verify live host health & sealed repo integrity in one parallel shell check:
   ```bash
   curl -sf http://127.0.0.1:8090/health && echo ""
   $HOME/.local/bin/agy-resolve-model get light high
   for r in fractal-architecture-core fasb-cli fisb-cli jesl-v3-kernel fia-fta-core fic-runtime-v2 afmc-v2; do
     git -C "$FRACTAL_HOME/packages/$r" log -1 --oneline --decorate
   done
   ```
   Expected sealed `HEAD`s (`dirtyCount=0`, `0` YAML):
   - `fractal-architecture-core@c7b8470` (`FAC-v1.0.2-YamlForbidden-PureJsonMd-Verified`)
   - `fasb-cli@e843bef` (`FASB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified`, `$PATH: ~/.local/bin/fasb`)
   - `fisb-cli@b66c4f3` (`FISB-v2.1.1-RedFlag65-PureJsonMultiCanon-Verified`, `$PATH: ~/.local/bin/fisb`)
   - `jesl-v3-kernel@9c23544` (`JESL-v3-Wave1A-ZeroBugs-519Tests-Verified`)
   - `fia-fta-core@3bc328f` (`FIA-FTA-v2-Wave1B-FacSdk-ZeroBugs-Verified`)
   - `fic-runtime-v2@edc1d2f` (`FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified`)
   - `afmc-v2@339e4cc` (`AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified`)

### Step 2 — Enforce Immutable Guardrails & Hard Scope Boundaries
- **Pure JSON + Pure Markdown (`YAML_FORBIDDEN`):** Never write `.yaml`, `.yml`, YAML frontmatter, or `.jesl.md` hybrids anywhere (`fasb-cli/src/jesl_output_gate.ts:473-914`, `fisb-cli/src/jesl_output_gate.ts:473-914`).
- **Stage-1 `TRIAGE_RED_FLOOR = 0.65`:** Locked in `fasb-cli/src/stage1_sopk_filter.ts:14`, `fisb-cli/src/stage1_sopk_filter.ts:14`, and `fisb-cli/src/stage3_fcp_engine.ts:491` — aligned with `fractal-architecture-core/fac-ts/src/decision_matrix.ts:145` (`0.35 <= 0.35 -> HARD_DENY`).
- **Dynamic Light-Tier Routing (Zero Static Hydrogen Pins):** Always use `agy-resolve-model` / `"auto:light"` (`~/.gemini/config/state/epochseal_config.json`, `antigravity-swe-core/scripts/temporal_ticket_fsm.py`, `epochseal-continuity/mimocode-memory-core/host-shim/config.ts:58-100`). Never hardcode `gemini-4-hydrogen` or `gemini-helium`.
- **Hard Bans / Boundaries:**
  - **NO FATE (`agy-container-test` / `bwrap`)** until operator explicitly announces FATE overhaul is done.
  - **DO NOT touch `repos/epoch-seal-v632-hotfix/`** (frozen to peer `AG SETUP` `6086367e-6e17-4321-93c8-b4e7ab229b73`, Intercom `seq=#101`).
  - **DO NOT tear down** live containers `fasb-fisb-live-e2e` or `fasb-fisb-stress-l5b`.
  - **Native Vision Only:** Inspect all rendered PNGs directly via `read_file` in active session.
  - **Canonical Name:** `AFMC` = **Aether Fractal Machine Code**.

### Step 3 — Ready-to-Run Live Audit Commands for Wave 2 (`plutus-vision-evolved` or Any Target)
- Spec/Blueprint proactive audit (`FISB v2.1.1`):
  `fisb audit <blueprint.md> --ship <repo_dir> --out /tmp/fisb_wave2`
- Codebase reactive audit (`FASB v2.1.1`):
  `fasb audit <repo_dir> --out /tmp/fasb_wave2`
- Zero-LLM JESL verification on any emitted bug card:
  `jq .jesl_verify_card /tmp/fasb_wave2/bug_jesl_cards/BUG-*.jesl.json > /tmp/card.json && bun run $FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts validate /tmp/card.json`
- Canonical Reference Artifacts:
  - Walkthrough: `$HOME/.gemini/antigravity/brain/f602c583-b090-4af4-826b-89b229f83d83/walkthrough.md`
  - Full Runtime Audit (`ER-4` / v5): `$FRACTAL_HOME/reports/FASB_FISB_FAC_Engineering_Report_v5.md`
