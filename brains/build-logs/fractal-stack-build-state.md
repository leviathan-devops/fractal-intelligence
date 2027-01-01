### micro/build-state — build-state

tags: build-state,snapshot,sha-chain,inventory,fic-v1.0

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

## [2027-01-01 05:16] Build State & SHA Chain Snapshot — Fractal Stack v2.5.0 Sealed
tags: v2.5.0,snapshot,build-state,sha-chain

(AGY)

## BUILD STATE & SHA CHAIN SNAPSHOT — Fractal Stack v2.5.0 Sealed (2027-01-01T02:16Z)

### 1. Sealed 9-Repo Local Inventory (`FractalStack-v2.5.0-Sealed`, `dirty=0`, `sync-graph --codegraph` Refreshed)

| Repository | Branch | Sealed HEAD | Milestone Tag | Primary v2.5.0 Files (`file:line`) | PBT (`pbt run`) | `theatricality-gate` |
| :--- | :---: | :---: | :---: | :--- | :---: | :---: |
| `fractal-architecture-core` | `master` | `b8c0f3e` | `FractalStack-v2.5.0-Sealed` | `brain-core/src/acp_agent_registry.ts:40,374`, `acp_warm_broker.ts:235`, `acp_warm_broker_daemon.ts:41`, `stage0_merkle_cache.ts:37`, `aether_acp_harness.ts:42` | `PASS` (`215t`, `5/5mut`) | `ZERO_REJECTIONS` + `k2=0` |
| `fasb-cli` | `main` | `434a2af` | `FractalStack-v2.5.0-Sealed` | `src/cli.ts:670,760,1026`, `src/stage0_distiller.ts`, `src/stage2_thanatos_kernel.ts`, `src/stage3_fcp_engine.ts` | `PASS` (`258t`, `7/7mut`) | `ZERO_REJECTIONS` + `k2=0` |
| `fisb-cli` | `main` | `ed341ab` | `FractalStack-v2.5.0-Sealed` | `src/cli.ts:428,1060,1185`, `src/stage0_claim_distiller.ts`, `src/stage2_thanatos_kernel.ts`, `src/stage3_fcp_engine.ts` | `PASS` (`168t`, `5/5mut`) | `ZERO_REJECTIONS` + `k2=0` |
| `fractal-intel-mcp` | `main` | `fbdc567` | `FractalStack-v2.5.0-Sealed` | `src/contracts.ts:243`, `src/job_store.ts:89`, `src/event_push_dispatcher.ts:456`, `src/brain_job_supervisor.ts`, `src/runtime_layers.ts`, `src/substrate_health.ts` | `PASS` (`206t`, `5/5mut`) | `ZERO_REJECTIONS` + `k2=0` |
| `afmc-v2` | `main` | `5308360` | `FractalStack-v2.5.0-Sealed` | `src/afmc_v2/__main__.py:1`, `src/afmc_v2/verify_compiler.py:28`, `tools/afmc_live_acp_bench.py`, `pyproject.toml:12` | `PASS` (`132t`, `4/4mut`) | `ZERO_REJECTIONS` + `k2=0` |
| `fic-runtime-v2` | `main` | `ad3fb99` | `FractalStack-v2.5.0-Sealed` | `src/fic_v2/__main__.py:1`, `src/fic_v2/conduit_compiler.py:24`, `src/fic_v2/ab_harness.py:32`, `src/fic_v2/boot_injector.py`, `pyproject.toml:12` | `PASS` (`132t`, `4/4mut`) | `ZERO_REJECTIONS` + `k2=0` |
| `jesl-v3-kernel` | `main` | `2c19208` | `FractalStack-v2.5.0-Sealed` | `drivers/opencode-live.ts:417` | `PASS` (`179t`, `5/5mut`) | `ZERO_REJECTIONS` + `k2=0` |
| `fia-engine` | `main` | `8c826c2` | `FractalStack-v2.5.0-Sealed` | Unchanged from v2.4.2; co-tagged & bundled | `v2.4.0` (`226t`, `8/8mut`) | `v2.4.0` `ZERO_REJECTIONS` |
| `fia-fta-core` | `master` | `c6c0c29` | `FractalStack-v2.5.0-Sealed` | Unchanged from v2.4.2; co-tagged & bundled | `v2.4.0` `PASS` | `v2.4.0` `ZERO_REJECTIONS` |

### 2. Public 10-Branch GitHub DR Mirror (`https://github.com/leviathan-devops/fractal-intelligence`, `local == origin`, `0` Leaks)
- Annotated Remote Tag `FractalStack-v2.5.0-Sealed` = `578296b14c7cfadcd674fba3f265fa9c1c641c6d`
- `main` = `f776fefa75ee` (`67L` hub README, `MANIFEST.json`, `AGENT_BOOT.md`, `bootstrap.sh`, `17` skills, scrubbed Multi-Brain datasets)
- `fractal-architecture-core` = `645b0d8c8de4` (`304L` Operator Manual preserved)
- `fia-fta-core` = `77c9ce5de084` (`264L` Operator Manual preserved)
- `jesl-v3-kernel` = `6a0e94f4e789` (`256L` Operator Manual preserved)
- `afmc-v2` = `060dec6b7cd8` (`262L` Operator Manual preserved)
- `fic-runtime-v2` = `45fc054d9390` (`259L` Operator Manual preserved)
- `fasb-cli` = `4ba76ccab253` (`254L` Operator Manual preserved)
- `fisb-cli` = `ec85b2fb4acd` (`254L` Operator Manual preserved)
- `fia-engine` = `5ebc9178ce0b` (`268L` Operator Manual preserved)
- `fractal-intel-mcp` = `d7a802297a38` (`273L` Operator Manual preserved)

### 3. Immutable Core Pins (`3/3` SHA-256 Intact)
- `fractal-architecture-core/fac-ts/src/cauchy.ts` = `255165ed5c673a10`
- `fractal-architecture-core/fac-ts/src/decision_matrix.ts` = `99e22f8e2110ac8c`
- `fractal-architecture-core/fac-ts/src/tensor.ts` = `171b2646d98c698c`

### 4. Commit Progression Chain (v2.4.2 -> v2.5.0)
- `fractal-architecture-core`: `3c639b5` -> `41567b5` (W1 core) -> `ee781da` (TG empty catches + parkAgent) -> `17f02c9` (`REJECTED_CWD_MISMATCH`) -> **`b8c0f3e`** (daemon RPC shutdown exit)
- `fasb-cli`: `0e95054` -> `7ab6768` (W2A persistent/merkle/tiering/sessions) -> **`434a2af`** (post-release `cmdTriage` telemetry)
- `fisb-cli`: `8084325` (W2A persistent/merkle/tiering/sessions) -> **`ed341ab`** (post-release `handleTriage` telemetry)
- `fractal-intel-mcp`: `277716a` -> **`fbdc567`** (W2B coalesced event-push + `fi_job_pushes` + session modes)
- `afmc-v2`: `0fcce1a` (W2C `__main__` + persistent resume) -> `eb8674f` (`pyproject.toml` `__main__:main`) -> **`5308360`** (portable `_resolve_repos_root()`)
- `fic-runtime-v2`: `d8cd02a` (W2C `__main__` + `$FRACTAL_HOME` + persistent resume) -> `bfec446` (`pyproject.toml` `__main__:main`) -> **`ad3fb99`** (portable `_resolve_repos_root()`)
- `jesl-v3-kernel`: `52442cb` (W2C persistent SQLite + `session/resume`) -> **`2c19208`** (fail-closed `PERSISTENT_AGENT_CWD_MISMATCH`)
