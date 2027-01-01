### micro/decision-chain — decision-chain

tags: decision-chain,dc-01,dc-05,operator-rulings

## [2026-12-21 23:18] DC-01..DC-05 Verbatim Operator Rulings & Architecture Decisions
tags: decision-chain,dc-01,dc-05,operator-rulings

(AGY)

## DC-01 — Dual Standalone Ripgrep-Shaped System Brains (`FASB` + `FISB`) Built on `FAC v1.0` SDK (2026-12-18)
- **Verbatim Operator Ruling:** `"Both of these system brains need to be built on top of an FCP + JESL core architecture. Let's build the tool versions first so that we can immediately package these as skills + tools... Both of these system brains need to be built as Ripgrep-shaped tools... FASB is reactive, curing the disease after the build has finished... FISB is proactive, preventing the solution before the build even occurs... You are forbidden from building them without the SDK."`
- **Rationale:** Clean separation of reactive codebase architecture enforcement (`fasb`, Ripwire-primary + Graphify + `rg`) vs proactive pre-build cognitive/spec enforcement (`fisb`, `rg`-primary + Ars Umbris + Semantica), both forced to eat their own `@fac/core` + `@fac/effect` dogfood.

## DC-02 — 272-Param 3D `BM-TCA` (`FacPlaneTensor4x6` + `ValidMask`), Zero 1D Vector Flattening (2026-12-18)
- **Verbatim Operator Ruling:** `"You've literally just committed the exact fucking theatrical defect that we're trying to fucking kill... you've set a vector array when it should have been a fucking tensor."`
- **Rationale:** Replace flat `R^16` vector with 4-plane `FacPlaneTensor4x6` (`[N, P=4, D=6]`) + per-plane `ValidMask` so omitted telemetry planes (`Plane 2` when `--transcript` omitted) are masked out mathematically rather than silently infilled with `0.0`.

## DC-03 — Persistent `opencode acp` (`250k` Shards, Flat `<=4` Pool), Permanent Ban on `opencode run`/`--print` (2026-12-18)
- **Verbatim Operator Ruling:** `"'opencode run' NO. THIS IS FUCKING BANNED. NO 'RUN' OR 'PRINT' TYPE FUCKING BULLSHIT SPAWN A *REAL* FYCKING AGENT... Primary: opencode acp Yes, this is what it should be... We don't want 856 agents, this is retarded."`
- **Rationale:** Persistent multi-turn JSON-RPC `opencode acp` sessions (`deepseek-v4.1-flash#high` on OpenCode Go `:4097`) hold 1M context across `250k` community shards (emitting 856 atomic output files from 1–4 persistent agents, never 856 spawned processes).

## DC-04 — Two-Layer Stage-3 FCP: Deterministic Layer 2A + Conditional `ESCALATE` Layer 2B + Pass-2 In-Place Mutation (2026-12-18)
- **Verbatim Operator Ruling:** `"Yes, this is exactly what I had in mind... Thanatos output should be updated, enhanced, annotated versions of the initial outputs that were fed into the FCP pipeline... Then we get back the same five outputs and they go through a single pass for derailments on the project and then a second pass for derailments from fractal architecture core."`
- **Rationale:** Keep Stage-3 Layer 2A `<0.1ms` pure deterministic CPU math; invoke bounded Layer-2B ACP escalation ONLY when `0.35 < score < 0.75` (`ESCALATE`) and preserve non-clearable `highSopkFloor >= 0.65` vetoes; enrich all 5 Pass-1 artifacts in place with Part-3 FCP annotations.

## DC-05 — Lock 22 `L5b` Universal Consumer-Agent Container Proof, Plain-English `Aether Agent Notes` & Helium/Markdown Container Defaults (2026-12-21)
- **Verbatim Operator Rulings:**
  - `"why is there not a 'notes' field where it is a clear natural language description of the bug written by the aether agent?"`
  - `"YOU ARE REQUIRED TO: 1) LOAD AN AGY CLI CONTAINER AND GIVE IT A REAL FUCKING TASK... WHY ARE THE SKILLS NOT CALIRBATED TO EXACTLY WHAT IVE SAID ABOVE IN A UNIVERSAL LENS? (REPLACE FAC/FIC/ETC WITH X PLACEHODLER VARIABLE)"`
  - `"update the container testing tool so that the model inside of the container is helium and not hydrogen."`
  - `"if it's natively markdown, then include markdown, don't convert it to text."`
- **Rationale:** Unit/mock tests mask real consumer friction (`D1–D5`, `D8`); real `bwrap` consumer builds + un-truncated artifacts + plain-English Aether diagnosis + native `.md` transcripts (`session_transcript.md`) + `gemini-helium-medium` default are now universal across all Antigravity builds.

## [2026-12-22 01:26] Wave S1-S3 operator Hardening & 5-Brain Storage Decisions
tags: decision-chain,v2.0.3,h1-h7,p1-p3,multibrain

(AGY)

## [2026-12-22] — Wave S1–S3 operator Hardening Architectural Rulings & Decisions
1. **Operator Mandate (Verbatim):** `"Okay, yeah, battle-harden the fuck out of this. I need this production-grade tangibly ready so that I can use it on the live builds that are currently waiting for this like Plutus vision and the Epoch Seal builds. So, battle-harden the shit out of this. As well as all of the other future builds at the same or higher complexity level that will be dependent on these system drains."`
   - **Decision:** Execute full `TP-02` 3-wave high-intensity gauntlet (`S1` scale/WAL/multi-MB hammer, `S2` live `bwrap` Helium sabotaged polyglot remediation, `S3` `N=6` concurrent live `--db` swarm + zero-skip unfiltered test suites) while freezing `fractal-architecture-core` at `1bd98cd`.
2. **`H1` Dual `:8090` Timeout Contract (`SOPK_TIMEOUT_MS=4_500` vs `SOPK_BATCH_TIMEOUT_MS=20_000`):**
   - **Rationale:** Preserve existing single-card `4.5s` invariant (`w3_convergence_invariants.test.ts:93`) while absorbing measured `~9.7s` live 12-question `:8090` latency via `20s` batch timeout, `concurrency=2`, 5x `Retry-After` jittered backoff, and adaptive half-batch splitting.
3. **`H2` SQLite WAL Concurrency & `--db <sqlite>` Swarm Ledger Isolation:**
   - **Rationale:** `PRAGMA busy_timeout = 15000` FIRST before `journal_mode`/`quick_check` eliminates instant `SQLITE_BUSY`; pairing `--db <shared.sqlite>` with per-worker `--out` + atomic `renameSync` in `enrichMpseCardsPass2` allows `N=6..10` simultaneous Kraken swarm audits with `0` lock/file collisions.
4. **`H3` Virtual `#lines=start-end` Slicing (`800KB`) Over Truncation:**
   - **Rationale:** Long Antigravity transcripts (`>1MB`) must audit 100% of lines with exact 1-based original citations without loosening direct `partitionInto250kShards` fail-closed `FISB_SHARD_OVERFLOW` invariants.
5. **`H4` Polyglot First-Class `.pine` + `scripts/` + Ancestor-Pkg Python Resolution:**
   - **Rationale:** `Plutus Vision` (103 `.pine` + Python) and `EpochSeal` (`scripts/` hooks) cannot have blind spots; added Detector 7 `PINE_LOOKAHEAD_REPAINT` (`FAC-AP-13`) and multi-hop Python blast.
6. **`P2/P3` + Implicit-Spec FP Guard:**
   - **Rationale:** `resolveEffectiveBlastSummary` aligns Pass-2 report blast with per-bug blast on cyclic repos; `mergeOrEnrichRawBug` eliminates duplicate Stage-2 ACP `SEMANTIC_SPEC_BETRAYAL` cards on exact deterministic lines by enriching `aetherNotes` + axioms in place; scoping no-`--spec` prompts strictly to real FAC structural invariants stops stochastic wish-list FPs while preserving 100% `--spec` strictness (`C7` green).
7. **Operator Flush Mandate (Verbatim):** `"/update-build-log /multibrain-memory-storage Very good, slash all data for everything that was accomplished in this entire build for all of the operator brains and all of their relevant scenarios."`
   - **Decision:** Flush all 5 non-overlapping operator brains (`Brain 1 TDAI`, `Brain 2 AU proposals`, `Brain 3 19-micro build-log + durable facts + 5-graph bridge`, `Brain 4 Semantica`, `Plane 5 Graphify snapshots`).

## [2026-12-22 17:53] D-10..D-14 YAML_FORBIDDEN, Lean JSON+Dense MD Split, Two-Track & FAC Surgical Unlock
tags: decision-chain,d-10,d-14,yaml-forbidden,jesl-json,semantica

(AGY)

## [2026-12-22] Operator Rulings & Architectural Decisions (`D-10..D-14` — Track 1 & Track 2)
- **D-10 (`YAML_FORBIDDEN` Global Write Ban — Operator Verbatim):** `"hard ban this and force everything to either be json or md ... CASTRATE YAML HARD JSON OR MD ONLY ... boolean.write YAML = true? REJECT ... inject a 1 line string 'YAML is BANNED. Write the output in either JSON or MD format - whichever is better suited for this task'"` -> Implemented in `FAC v1.0.2` (`ce58ebf`), `FASB v2.0.4/v2.1.0` (`8902228`), `FISB v2.0.4/v2.1.0` (`ac7fc87`); narrow platform-loader allowlist ONLY for Antigravity binary `SKILL.md` / `rules/*.md` / `agents/*.md`; read-only YAML reads allowed; host `PreToolUse` hook handed off to `AG SETUP` (`seq=#93`). Logged in Brain-4 Semantica (`fasb-fisb-system-brains-failures` `8470f841`, `ef981126`).
- **D-11 (Strict Lean JSON + Dense Aether MD Split — Operator Verbatim):** `"the notes field in the json is just a light 'notes' section ... NOT the entire full markdown card. The markdown card itself is the FULL DENSE notes and data not in the json ... an aether agent is needed to generate the markdown context"` -> `BUG-NNNN-<slug>.jesl.json` holds light `24..1600`c `notes` + zero-LLM `tier: 1` `jesl_verify_card` + `fta_eval_spec` + `pass2_fcp_enrichment`; companion `BUG-NNNN-<slug>.md` holds full Aether prose + MPSE equations/remediation + standalone line-anchored `<!-- PASS2_FCP_START/END -->` footer updated without `.replace()` regex splicing.
- **D-12 (Two-Track Separation: Track 1 Hotfix Before Track 2 Forward Iteration — Operator Verbatim):** `"DO NOT REGRESS ANYTHING. THIS IS ADDING IN MISSING CORE LAYERS NOT CHANGING ANYTHING THAT ALREADY WORKS. SEPARATE FORWARD VERSION ITERATION FROM THIS HOTFIX WE ARE DOING RIGHT NOW"` -> Executed strictly sequentially: Track 1 (`ce58ebf` / `526c8a4` / `cea3fc5`) sealed & verified (`50/50` + `49/49` + `6/6` canary) before Track 2 (`8902228` / `ac7fc87`) began.
- **D-13 (Authorized Surgical Unlock of Frozen `FAC v1.0` -> `FAC v1.0.2` — Operator Verbatim):** `"yes you can unlock FAC for these specific edits we've discussed. dont break or regress anything. surgical edits only."` -> Only touched MPSE validator + `FAC-AX-01..12` JSON+MD migration (`ce58ebf`), preserving `24/24` cross-runtime parity (`max_delta=7.1e-15`).
- **D-14 (Semantica Decision Anchor):** Recorded `W5 PROVISIONAL` decision `99e8f4e2-6c08-4798-b177-a539d40d5d0a` in Brain-4 project `fasb-fisb-system-brains` capturing `ce58ebf` / `8902228` / `ac7fc87` and `4/4` convergence alongside the 6/6 `SEALED` causal failure chain in `fasb-fisb-system-brains-failures`.

## [2026-12-23 01:36] D-15..D-19 — RED_FLAG=0.65, GATE B9, No-FATE Wave 1, Dynamic Light-Tier & Dead-Stub Deletion
tags: decision-chain,d-15,d-16,d-17,d-18,d-19,wave-1,workstream-a

(AGY)

## [2026-12-22 – 2026-12-23] Operator Rulings & Architectural Decisions (`D-15..D-19`)

- **D-15 — Tighten `TRIAGE_RED_FLOOR` `0.75 -> 0.65` (Empirical + Mathematical Alignment):**
  - *Operator Ruling (Turn 70):* `"i would make the red flag score 70 instead of 75 tbh or even 65 - make a decision on either or. 75 is too lenient"`
  - *Decision & Rationale:* Selected **`0.65`** over `0.70` after measuring `N=317` live `:8090` cards (`0.70` promoted only `+1` card; `0.65` promoted `+5` real violations = `+31%` capture) AND matching `fisb-cli/src/stage3_fcp_engine.ts:491` (`>= 0.65`) and `FAC` `DecisionMatrix` (`1 - 0.65 = 0.35 <= 0.35 -> HARD_DENY`). Proven immediately in Wave 1A when `p = 0.71` caught dead legacy `nodes/stubs.ts` in `jesl-v3-kernel`!
- **D-16 — Mandatory `agy-checkpoint` Tag Parity in `/update-build-log` (`GATE B9`):**
  - *Operator Ruling (Turn 72):* `"ok so do this and update the /update-build-log skill to make this part of the task list"`
  - *Decision & Rationale:* Added `GATE B9` to `$HOME/.gemini/config/skills/update-build-log/SKILL.md` requiring annotated `agy-checkpoint` tags at `HEAD` on every milestone seal (or explicit `CHECKPOINT_TAG_DEFERRED` for WIP), and excluded post-commit local `sync-graph` caches (`.codegraph/`, `docs/git_worktree_graph.json`) in `.git/info/exclude` so all `7/7` repos maintain `ok=True dirtyCount=0`.
- **D-17 — Ban FATE (`agy-container-test` / `bwrap`) During Wave 1 Overhaul:**
  - *Operator Ruling (Turn 73):* `"if you are running FATE anywhere or plan to - dont. just use FASB/FISB and what we're building here as FATE is currently beign overhauled for efficiency"`
  - *Decision & Rationale:* Executed 100% of Wave 1 verification using live `FASB`/`FISB v2.1.1`, full unit/type/proof suites, and coordinator out-of-band re-derivation with zero FATE invocations.
- **D-18 — Zero-Hardcode Dynamic Light-Tier Auto-Detection (Workstream A):**
  - *Operator Ruling (Turns 78–80):* `"Yesterday it was hydrogen, today it's helium, tomorrow it'll be something else, who knows, oxygen maybe. ... Fix this yourself, don't delegate it. ... Why are you editing memo code memory core ? ... Explain what you are doing."`
  - *Decision & Rationale:* Replaced all static `"gemini-4-hydrogen"` light-tier pins across `~/.local/bin/agy-resolve-model`, 4 `antigravity-swe-core` files, and 4 `epochseal-continuity` wrapper files (`0/46` upstream MiMo-Code files touched) with dynamic `agy-resolve-model` + `"auto:light"` + cold-boot fallback (`host-shim/config.ts:78-80`), synced once into `repos/epoch-seal-v632-hotfix/plugins/` and confirmed frozen to `AG SETUP` (`seq=#101`).
- **D-19 — Delete Obsolete `jesl-v3-kernel/nodes/stubs.ts` Outright:**
  - *Decision & Rationale:* Every one of the 24 stub kinds in `nodes/stubs.ts` was already backed by a real full implementation in `nodes/index.ts:113` (`stubNodes.filter(...) == []`). Deleting dead code outright obeyed `AGENTS.md` §1 and cleared the final Stage-1 `RED_FLAG` (`p=0.71`) to achieve `0` bugs / `FRACTAL_VERIFIED`.
