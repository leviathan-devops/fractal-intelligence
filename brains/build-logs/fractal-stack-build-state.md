### micro/build-state — build-state

tags: build-state,snapshot,sha-chain,inventory,fic-v1.0

## [2026-12-30 15:52] BUILD_STATE & SHA Chain — 9/9 Fractal Stack Repos Sealed at v2.4.0/v2.3.0 (2026-12-30)
tags: build-state,sha-chain,v2.4.0,9-repos,checkpoint-verified

(AGY)

# BUILD STATE & SHA CHAIN — FRACTAL STACK 9-REPO INVENTORY (`2026-12-30`)

## 1. Master 9-Repo Inventory, Commit SHA Chain & Checkpoint Tag Parity
All 9 repositories verified `dirty=0`, `hasVisualCheckpoint=true`, `hasTdaiGraph=true`, and annotated-tag pinned at `HEAD` (`GATE B9 PASSED` — zero untagged milestones):

| # | Repository | Prev v2.3.0 HEAD | Current Sealed HEAD | Annotated `agy-checkpoint` Tag at HEAD | Visual Checkpoint `sha256` (Bit-Exact `git show`) | Ship Package |
|---|---|---|---|---|---|---|
| 1 | `fractal-architecture-core` | `5f1bb3a` | **`af8701d`** (`af8701d4a1be`) | `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` | `d05f7c594e06637767ad73b8665d900c02f4ffcff481bf04db7e1f9164b26b4e` | `PACKAGE_AUDIT: PASS` |
| 2 | `fractal-intel-mcp` | `7f1fc31` | **`2249e4d`** (`2249e4d1cfb6`) | `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` | `f4cb849f8e9712b69b111331665a5ba6f9f99bdbcf1bf3243ba64b7e6bbe5754` | `PACKAGE_AUDIT: PASS` |
| 3 | `fasb-cli` | `f7963a8` | **`1fcaf27`** (`1fcaf27a92be`) | `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` | `6f29d80e95baad38b4e47c4f30ff0a74af93164e772f37c822057348dc549bf4` | `PACKAGE_AUDIT: PASS` |
| 4 | `fisb-cli` | `1b72b3b` | **`a70f8d2`** (`a70f8d2d5fd3`) | `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` | `120524bd82bd0333e4b9350ffc73cbf1044e9b5cab3f53dde21acf55c6d00827` | `PACKAGE_AUDIT: PASS` |
| 5 | `fia-engine` | `a6421b4` | **`8c826c2`** (`8c826c275f73`) | `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` | `d8a9b83862176397e731edb18e7efc293c79417a5979d84cd8428f0307a89b89` | `PACKAGE_AUDIT: PASS` |
| 6 | `fia-fta-core` | `29fccd3` | **`29fccd3`** (untouched) | `FractalStack-v2.3.0-GFY-FullReleaseUnlock` | Verified in `VC-4` (`dirty=0`, `hasVisualCheckpoint=true`) | `PACKAGE_AUDIT: PASS` |
| 7 | `jesl-v3-kernel` | `8b6d835` | **`8b6d835`** (untouched) | `FractalStack-v2.3.0-GFY-FullReleaseUnlock` | Verified in `VC-4` (`dirty=0`, `hasVisualCheckpoint=true`) | `PACKAGE_AUDIT: PASS` |
| 8 | `afmc-v2` | `55ecbe5` | **`55ecbe5`** (untouched) | `FractalStack-v2.3.0-GFY-FullReleaseUnlock` | Verified in `VC-4` (`dirty=0`, `hasVisualCheckpoint=true`) | `PACKAGE_AUDIT: PASS` |
| 9 | `fic-runtime-v2` | `0d541f3` | **`0d541f3`** (untouched) | `FractalStack-v2.3.0-GFY-FullReleaseUnlock` | Verified in `VC-4` (`dirty=0`, `hasVisualCheckpoint=true`) | `PACKAGE_AUDIT: PASS` |

## 2. Key Code Modules & Immutable Zone Verification
- **`fractal-architecture-core@af8701d`:** `packages/brain-core/src/dogfood_proof.ts:1-210` (anti-bypass `UNIT_TEST_SUBSTITUTION_BANNED` + `TOY_FIXTURE_DOGFOOD_SUBSTITUTION`), `packages/brain-core/src/pbt_invariants/fac_brain_core_invariants.pbt.ts:1-180` (`5` props, `215` trials, `5/5` muts). All 5 `IMMUTABLE_ZONES` (`cauchy.ts`, `decision_matrix.ts`, `tensor.ts`, `bmtca.ts`, `fcp_dag.ts`) verified `0` diff.
- **`fractal-intel-mcp@2249e4d`:** `src/contracts.ts:1-504` (`16` `fi_*` tool schemas + `FiMcpEnvelope`), `src/job_store.ts:1-240` (`fractal_jobs.sqlite` WAL, `FI_MCP_LEGACY_MIGRATION_QUARANTINED` vs canonical `EXIT 1`), `src/mcp_server.ts:1-220` (`5` PBT props, `206` trials, `5/5` muts).
- **`fasb-cli@1fcaf27`:** `src/blast.ts:1-140` (repaired `{seedCount:2, chainLen:2}` reverse-edge traversal + `FASB_BLAST_EMPTY_SEEDS`), `src/stage2_thanatos.ts:1-260`, `src/stage3_fcp_dag.ts:1-220` (`7` PBT props, `258` trials, `7/7` muts, `TZ=UTC`).
- **`fisb-cli@a70f8d2`:** `src/stage1_sopk.ts:1-180` (`:8090` 5-veto toy/deferred spec rejection), `src/stage3_tensor.ts:1-240` (`ValidMask` Plane-2 honesty), `src/drift.ts:1-160`, `src/seal_check.ts:1-150` (`4` PBT props, `168` trials, `5/5` muts). All 3 `IMMUTABLE_ZONES` verified `0` diff.
- **`fia-engine@8c826c2`:** `src/cli.ts:1-310`, `src/plutus_eval.ts:1-210` (`FX_EURUSD 2026-10` `42/131/177/54` bars), `src/parity_check.ts:1-120` (`maxAbsDiff=0`), `src/swe_planner.ts:1-190` (`8` PBT props, `226` trials, `8/8` muts).

## 3. Out-of-Repo Housekeeping Targets (Read-Only Audited; Pending Blueprint & Approval)
- `$FRACTAL_HOME/packages/epoch-seal-v632-hotfix/plugins/antigravity-swe-core/scripts/engineering_report_stop_gate.py:69,345-363,553-600` (proven `16/18` skip defect & `learning_proposal.md` exclusion forcing housekeeping).
- `$FRACTAL_HOME/packages/epoch-seal-v632-hotfix/plugins/antigravity-swe-core/scripts/paragon_truth_claim_gate.py:1-400` + `truth_gate_cards/claim_audit_card.jesl.json:1-118`.
- `$HOME/.gemini/config/skills/show-me/scripts/show_me_completeness_audit.py:394-410,473-482,760-795` (proven raw substring & single-excerpt blind spots).
- Master Visual Matrix PNG: `vc_gfy_v45_master_5of5_matrix.png` (`sha256: 3c3b200050186252c581823b5deafd6448452a7b542c19780d9e3fac06ff6b98`).

## [2027-01-01 01:40] Build State & SHA Chain Snapshot — FractalStack-v2.4.1-Sealed (2027-01-01)
tags: snapshot,build-state,sha-chain,v2.4.1

(AGY)

# BUILD STATE & SHA CHAIN — FRACTAL INTELLIGENCE STACK (`FractalStack-v2.4.1-Sealed` | `2027-01-01`)

## 1. Unified 9-Repo Sealed Commit & Tag Registry (`dirty=0` across 9/9)

| # | Repository | HEAD SHA (12) | Annotated Tag(s) at HEAD | Primary Entrypoint Anchor | Ship Package | CodeGraph Sync |
|---|---|---|---|---|---|---|
| 1 | `fractal-architecture-core` | `af8701d4a1be` | `FractalStack-v2.4.1-Sealed`, `v2.4.0` | `fac-ts/src/index.ts:1`, `brain-core/src/watchdog.ts:1` | `SHIP_PACKAGES/fractal-architecture-core` | `rc=0 dirty=0` |
| 2 | `fia-fta-core` | `c6c0c29dfa14` | `FractalStack-v2.4.1-Sealed` | `src/fia_fta_core/cli.py:1` | `SHIP_PACKAGES/fia-fta-core` | `rc=0 dirty=0` |
| 3 | `jesl-v3-kernel` | `3cb0ebe5bb30` | `FractalStack-v2.4.1-Sealed` | `cli/src/main.ts:1`, `kernels/fta_eval.ts:1` | `SHIP_PACKAGES/jesl-v3-kernel` | `rc=0 dirty=0` |
| 4 | `afmc-v2` | `55ecbe5b6105` | `FractalStack-v2.4.1-Sealed`, `v2.3.0` | `src/afmc/cli.py:1` | `SHIP_PACKAGES/afmc-v2` | `rc=0 dirty=0` |
| 5 | `fic-runtime-v2` | `0d541f3f0326` | `FractalStack-v2.4.1-Sealed`, `v2.3.0` | `src/fic_runtime/boot_injector.py:1` | `SHIP_PACKAGES/fic-runtime-v2` | `rc=0 dirty=0` |
| 6 | `fasb-cli` | `a55d5b5ff898` | `FractalStack-v2.4.1-Sealed` | `src/cli.ts:1`, `src/stage3_fcp_engine.ts:1` | `SHIP_PACKAGES/fasb-cli` | `rc=0 dirty=0` |
| 7 | `fisb-cli` | `cd105af9d9ad` | `FractalStack-v2.4.1-Sealed` | `src/cli.ts:1`, `src/stage3_fcp_engine.ts:1` | `SHIP_PACKAGES/fisb-cli` | `rc=0 dirty=0` |
| 8 | `fia-engine` | `8c826c275f73` | `FractalStack-v2.4.1-Sealed`, `v2.4.0` | `src/cli.ts:1`, `src/planner.ts:1` | `SHIP_PACKAGES/fia-engine` | `rc=0 dirty=0` |
| 9 | `fractal-intel-mcp` | `2249e4d1cfb6` | `FractalStack-v2.4.1-Sealed`, `v2.4.0` | `src/mcp_server.ts:1`, `skill/SKILL.md:1` | `SHIP_PACKAGES/fractal-intel-mcp` | `rc=0 dirty=0` |

## 2. Historical Milestone SHA Chain (Growing Ledger)
- `2026-12-21` — Frozen `FAC v1.0` (`1bd98cd`) + battle-hardened `FASB v2.0.3` (`b9f31c2`) & `FISB v2.0.3` (`266f463`).
- `2026-12-24` — Live host verification of `afmc-v2` (`d522c8f`) & `fic-runtime-v2` (`f99919e`); 4-key Go pool hardened.
- `2026-12-27` — Minted authoritative Brain-2 `Fractal_Architecture_Stack` v1.0/v1.1 (`78` cards, `0` diag) + `Fractal_Intelligence_Core` v1.2 (`30` cards, `0` diag).
- `2026-12-29/30` — Event-driven overhaul, MPSE PBT Kernel v2 + 3-scenario real-world live dogfood closure (`v2.4.0`), `SHIP_PACKAGES` 9/9 generated (`ER-7`), and Paragon Truth Gate v2.0 (`swe-core-paragon-truth-v2@d1def28`, `AG SETUP seq=#445 GO`).
- `2027-01-01` — **`FractalStack-v2.4.1-Sealed` (`ER-8`):** Closed all 6 local gaps (5-harness `fractal-intel` MCP wiring, 4-root `fractal-intel-mcp` skill symlinks, `GEMINI.md:31` pointer within `18,420 B / 18,432 B`, unified `FractalStack-v2.4.1-Sealed` tags + `9/9` `--codegraph` + `graph.json` `head_commit` parity, `19/19` verified Semantica seals, `9/9` `SHIP_PACKAGES` sync).

## 3. Multi-Harness Local Wiring Inventory
- Antigravity: `~/.gemini/config/mcp_config.json` + `~/.gemini/config/GEMINI.md:31` + `~/.gemini/config/skills/fractal-intel-mcp`
- OMP: `~/.omp/agent/mcp.json:166-176` + `~/.agents/skills/fractal-intel-mcp`
- OpenCode: `~/.config/opencode/mcp-hub-backends.json:128-139` + `~/.config/opencode/opencode.json:83-86`
- MiMoCode: `~/.config/mimocode/mimocode.jsonc:39` + `~/.config/mimocode/skills/fractal-intel-mcp`
- DSH: `~/.dsh/jarvis-runtime.patch.json:166-181` + `~/.dsh/skills/fractal-intel-mcp`

## 4. Checkpoint Parity Status
- `IS_MILESTONE_SEAL=True`: All 9 Fractal Stack repos carry annotated tag `FractalStack-v2.4.1-Sealed` directly on `HEAD` with `dirty=0` and freshly synced `.codegraph/codegraph.db` + `Shared_Workspace/CODEBASE_GRAPHS/<repo>/graph.json`.
