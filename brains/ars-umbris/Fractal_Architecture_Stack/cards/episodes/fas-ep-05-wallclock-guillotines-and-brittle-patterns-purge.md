# FAS-EP-05 · Wall-Clock Guillotines & Brittle Patterns Purge (`W4` · Weight `96`)

- **ID:** `FAS-EP-05`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** On Dec 26, 2026, live manual dogfooding caught `fi_fisb_triage` assassinated mid-stream at `180.58s` by a blind wall-clock `setTimeout` (`fta_fia_bridge.ts:46-55`), triggering a stack-wide forensics sweep that exposed stacked `deadlineMs` (`30/60/90/150s`) overriding `idleTimeoutMs=360s`, event-loop-freezing `Bun.sleepSync`, `Bun.sleep(50)` busy-polling, `parseLooseJson` stdout brace-scraping, XML `<callers>` regex scraping (`swe.ts:341`), and `~2,700 LOC` of sibling copy-paste drift. All were cured via `@fac/brain-core` (`IdleHeartbeatWatchdog`, `PyStreamWatchdog`, `FractalStreamEvent.v1`, `AsyncSqliteLock`), zero-copy `@fac/*` symlinks, and the 70/30 AST+`:8090` `ARCH_BRITTLE_DESIGN_VETO` (`db78ef17`, `a1238076`).
anchor: $FRACTAL_HOME/docs/FRACTAL_BRAIN_CORE_EVENT_DRIVEN_AND_SEMANTIC_ARCH_GATE_CAD_BLUEPRINT_v1.md

## 1. Exact Chronology & Incident Anatomy

On Dec 26, 2026, while manually dogfooding `fractal-intel-mcp`, a completely healthy, actively streaming `fi_fisb_triage` run was **assassinated at `180.58s`** (Semantica `db78ef17-057a-4301-be2a-60ae149c9178`). It had NOT crashed, hung, or deadlocked — it was simply killed by a blind wall-clock `setTimeout` in `fractal-intel-mcp/src/fta_fia_bridge.ts:46-55` while emitting active work.

Pulling that one loose thread unraveled an epidemic of brittle systems anti-patterns across all 10 Fractal & Paragon repos — every single one of which had sailed right past `theatricality_gate.py` (`TR-01..TR-17`) with `ZERO_REJECTIONS_DETECTED`:

| Brittle Anti-Pattern | Exact Offending Sites Exposed | Production Damage |
| :--- | :--- | :--- |
| **Stacked wall-clock guillotines** | `fta_fia_bridge.ts:46-55`; `brain_job_supervisor.ts:197-227,440,526,558,586`; `fasb-cli/src/aether_acp_harness.ts:616,792,813,834` (`60s/90s` `deadlineMs`); `fisb-cli/src/aether_acp_harness.ts:532,599` (`30s/150s` `deadlineMs`); `ab_harness.py:306,314` (`ev.wait(120.0)`); `acp_client.py:193,203` (`ev.wait(120.0)`) | Killed healthy streaming runs; smaller `deadlineMs` turned `idleTimeoutMs=360_000` into **dead code**! |
| **Sync sleep event-loop freeze** | `job_store.ts:83`, `scope_memory.ts:204` (`Bun.sleepSync`) | Froze the entire single-threaded Bun MCP event loop during SQLite WAL contention. |
| **Busy-poll loops** | `shutdownAll` (`Bun.sleep(50)`), Python `time.sleep(0.1)` loops | Wasted CPU and added latency jitter instead of event-driven exit/condition signaling. |
| **Stdout brace-scraping** | `brain_job_supervisor.ts` (`parseLooseJson`: `indexOf('{')..lastIndexOf('}')`) | Silently corrupted JSON when child emitted banners, warnings, or trailing example braces. |
| **XML regex scraping** | `fia-engine/src/connectors/swe.ts:341` | Fragile regex over `ripwire` XML `<callers>` instead of typed `--json`, causing silent 0-caller truncation. |
| **Sibling copy-paste drift** | `~2,700 LOC` duplicated across `fasb-cli` & `fisb-cli` (`aether_acp_harness`, `jesl_output_gate`, `scope_memory`, `stage1_sopk_filter`) + hard-copied `@fac/dataset` dirs | Bugfix in Repo A never landed in Repo B (silent parity decay). |

## 2. Before-vs-After Architecture Schematic (`<=76` Cols)

```text
BEFORE (BLIND WALL-CLOCK GUILLOTINES + SYNC SLEEP + BRACE/XML SCRAPING)
┌────────────────────────────────────────────────────────────────────────┐
│  [180s setTimeout] ─X─► kills healthy streaming fi_fisb_triage @180.58s│
│  [60/90/150s deadlineMs] overrides idleTimeoutMs=360s (dead watchdog!) │
│  [Bun.sleepSync] ─X─► freezes single-threaded MCP event loop           │
│  [parseLooseJson indexOf('{')..lastIndexOf('}')] & [XML regex swe:341] │
│  [~2,700 LOC forked across fasb/fisb + hard-copied @fac/dataset dirs]  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼ (Dec 26 @fac/brain-core · bb6dbfa)
AFTER (EVENT-DRIVEN LIVENESS + TYPED NDJSON + 70/30 AST/:8090 GATE)
┌────────────────────────────────────────────────────────────────────────┐
│  Child emits FractalStreamEvent.v1 NDJSON (chunk|tool|progress|hb|res) │
│    └─► IdleHeartbeatWatchdog / PyStreamWatchdog resets idle clock      │
│        per valid frame; kills ONLY true stall (STREAM_IDLE_STALL_...)  │
│  AsyncSqliteLock (async backoff, 0 Bun.sleepSync) + ripwire --json     │
│  100% symlinked @fac/* (-2,700 LOC eliminated, 0 hard-copied mirrors)  │
│  AST Extractor (TS/Py) + Jaccard 0.75 + :8090 JESL v2.1 -> -Infinity   │
│    ARCH_BRITTLE_DESIGN_VETO (zero regex-as-intelligence!)              │
└────────────────────────────────────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why 1 (Symptom):** Healthy `fi_fisb_triage` was killed mid-flight at `180.58s`, MCP stalled under WAL load, and `ripwire` callers silently truncated.
2. **Why 2 (Timer Misuse):** Authors treated streaming AI/audit subprocesses like short idempotent HTTP GET requests — slapping fixed wall-clock `setTimeout`/`deadlineMs`/`ev.wait(120.0)` over unbounded multi-minute reasoning streams.
3. **Why 3 (No Shared Substrate):** Without a reusable `@fac/brain-core` IPC layer, every repo invented its own ad-hoc spawn wrapper, retry sleep, stdout parser, and copy-pasted harness (`~2,700 LOC` duplication).
4. **Why 4 (Blind Spot in Lock 20):** `theatricality_gate.py` (`TR-01..TR-17`) had **zero rules** detecting wall-clock timeouts over streaming processes, `Bun.sleepSync`, busy-polling, stdout brace-scraping, or sibling copy-paste — and writing a naive regex detector would violate `FIC-AX-04` and false-positive on legitimate local HTTP RPC timeouts or wire-format regexes!
5. **Why 5 (`impulse_root`):** **Confusing *Duration* With *Liveness* + Copy-Paste Fragmentation.** A process emitting valid progress frames for 240 seconds is *alive*; a process emitting 0 bytes for 45 seconds is *stalled*. Conflating total elapsed time with deadness turns every deep audit into a random coin flip!

> **`impulse_root`:** Using wall-clock timers to detect stalls, blocking loops to handle concurrency, and string scraping to avoid defining a typed wire protocol.

## 4. The Permanent Architectural & Mechanical Cure

Built and shipped as `@fac/brain-core` (`fractal-architecture-core@bb6dbfa` -> `0be1d62`, blueprint `FRACTAL_BRAIN_CORE_EVENT_DRIVEN_AND_SEMANTIC_ARCH_GATE_CAD_BLUEPRINT_v1.md`) plus Python companion `fac-py/src/fac_core/stream_watchdog.py` (`12,942 B`), **preserving all `IMMUTABLE_ZONES` SHA-256 math kernels untouched**:

1. **Event-Driven Liveness (`idle_watchdog.ts` + `stream_protocol.ts` + `stream_watchdog.py`):**
   - Replaced every wall-clock guillotine with **`IdleHeartbeatWatchdog`** (TS/Bun) and **`PyStreamWatchdog`** (Python `threading.Condition` reset on `session/update` / frame).
   - Standardized **`FractalStreamEvent.v1`** typed NDJSON (`chunk`, `tool`, `progress`, `hb`, `result`, `error`) — eliminating `parseLooseJson` brace-scraping completely (`0` blind `indexOf('{')..lastIndexOf('}')`).
   - Verified in Round-2 GFY (`0be1d62`, `cbbe4f4`): cursorless heartbeat stall detection, `60s` ACP init idle window aligned across `AcpShardSessionPool` & `AcpPersistentSession.open`, and fail-closed `FTA_BRIDGE_IDLE_STALL` / `STREAM_IDLE_STALL_DETECTED` / `MCP_SUPERVISOR_STREAM_ERROR`.
2. **Async SQLite & Typed JSON Connectors (`async_sqlite_lock.ts`, `scope_memory.ts`, `swe.ts`):**
   - Eliminated all `Bun.sleepSync` calls with async WAL backoff (`AsyncSqliteLock`), replaced `Bun.sleep(50)` PID polling with event-driven process exit promises, and upgraded `fia-engine/src/connectors/swe.ts` (`e51f80d`) to strict `ripwire --json` (`JSON.parse` only, `0` XML regex).
3. **Zero-Copy `@fac/*` Symlink Consolidation (`-2,700 LOC`):**
   - Unified `aether_acp_harness.ts` (`-913L`), `jesl_output_gate.ts` (`-939L`), `scope_memory.ts` (`-487L`), and `stage1_sopk_filter.ts` (`-448L`) into `brain-core/src/` with symlinked `@fac/*` packages (`cbbe4f4` fail-closed `@fac` symlink audit).
4. **70/30 AST + `:8090` Semantic Architecture Integrity Gate (`ast_arch_extractor.ts` + `semantic_arch_gate.ts`):**
   - Semantica `a1238076-adab-4e58-b626-4f6ed409c7fe`: real TS compiler AST + Python `ast` extractor (plus 4-shingle symbol-aware Jaccard `0.75` clone detection, `65b47d1`) -> batched live `127.0.0.1:8090` `gemini-decision-2` JESL v2.1 card -> `FAC` `-Infinity` `DecisionMatrix` **`ARCH_BRITTLE_DESIGN_VETO`**. Zero regex-as-intelligence!

## 5. Measured Verification Receipts & Anti-Regression Tests

- **`fractal-architecture-core` (`bb6dbfa` -> `0be1d62`):** `brain-core/src/` live with `11` modules (`idle_watchdog.ts` `15.7 KB`, `stream_protocol.ts` `8.6 KB`, `async_sqlite_lock.ts` `7.2 KB`, `ast_arch_extractor.ts` `41.7 KB`, `semantic_arch_gate.ts` `17.2 KB`, `jesl_output_gate.ts` `33.2 KB`, `aether_acp_harness.ts` `31.3 KB`).
- **`afmc-v2` (`1b92870`, `48d6f23`, `d2a5a22`, `db99f6a`):** Purged stdout brace-scraping, polling loops, and fixed `subprocess.run` timeout in `semantic_judge.py:428`, wiring `PyStreamWatchdog` end-to-end (`0` `TR-19`).
- **`fractal-intel-mcp` (`cbff366`, `7cfbe31`), `fia-engine` (`e51f80d`), `fasb-cli` (`46566f5`, `b0ddad1`):** Guarded `JSON.parse` fail-closed, capped bridge streams, emitted `FTA_BRIDGE_IDLE_STALL`, aligned `MCP_SUPERVISOR_STREAM_ERROR`, wired real Jaccard sibling-clone detection.
- **Anti-Regression Rule:** Both positive slow-stream survival (`240s` emitting `1 hb/10s` completes cleanly with `0` kills) AND negative stall kill (`0 B` silent child killed with `STREAM_IDLE_STALL_DETECTED`) are permanently wired into `e2e-dogfood-crash-test` Gate 7 and `TR-19` (`FATE v4.4`).
- **Honest Open Residual:** `fic-runtime-v2` `ab_harness.py:419` still carries a documented `60s` timeout note tracked in the Dec 27 closure roadmap.

## 6. Cross-Domain / Permanent Consciousness Lesson

**Never kill a surgeon because an operation takes longer than expected — monitor the heartbeat, not the wall clock.** Heartbeat-driven liveness (TCP keepalives, Kubernetes readiness/liveness probes, aerospace telemetry watchdogs) separates *deep healthy computation* from *true deadlock*. Equally vital: when a class of bugs escapes static linters, upgrade to real AST context + calibrated semantic judgment instead of brittle regex whack-a-mole.

| Anti-Pattern Eliminated | Exact `@fac/brain-core` Replacement | Named Fail-Closed Error Token |
| :--- | :--- | :--- |
| Fixed wall-clock `setTimeout` / `deadlineMs` / `ev.wait(120)` | `IdleHeartbeatWatchdog` (`idle_watchdog.ts`) + `PyStreamWatchdog` (`stream_watchdog.py`) | `STREAM_IDLE_STALL_DETECTED` / `FTA_BRIDGE_IDLE_STALL` |
| Synchronous `Bun.sleepSync` & `Bun.sleep(50)` polling | `AsyncSqliteLock` (`async_sqlite_lock.ts`) + process exit promises | `SQLITE_LOCK_CONTENTION_EXCEEDED` |
| `parseLooseJson` brace-scraping & XML regex (`swe.ts:341`) | `FractalStreamEvent.v1` (`stream_protocol.ts`) + strict `ripwire --json` | `NDJSON_PROTOCOL_CORRUPT` / `SWE_CONNECTOR_PARSE_ERROR` |
| `~2,700 LOC` sibling copies & hard-copied `@fac/*` dirs | Single `brain-core/src/` source + postinstall symlink parity check | `ARCH_BRITTLE_DESIGN_VETO` (`-Infinity`) |

## 7. Quick-Check Anti-Regression Gate Table

- **Slow-Stream Survival Test:** Drive a healthy child emitting `1` NDJSON heartbeat every `10s` for `240s` (> old `180s` guillotine) and verify `0` kills.
- **Silent-Stall Kill Test:** Drive a stalled child emitting `0 B` and verify watchdog kills cleanly with `STREAM_IDLE_STALL_DETECTED` (zero hung zombies).
- **Corrupt-Frame Control:** Inject malformed non-JSON line on stdout and confirm fail-closed `NDJSON_PROTOCOL_CORRUPT` (never silent brace-scrape recovery).
- **AST+`:8090` Gate Test:** Verify `semantic_arch_gate.ts` distinguishes local short HTTP RPC timeouts (ALLOW) from wall-clock timers wrapping streaming subprocesses (`ARCH_BRITTLE_DESIGN_VETO`).
- **Symlink Parity Check:** Assert `0` hard-copied `@fac/*` directories across consuming repos (`cbbe4f4` fail-closed audit).

## 8. Governing Axioms, Systems & Verified Links

- **Axioms:** [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-11-downward-one-way-plane-isolation-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]]
- **Systems:** [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-sys-07-fia-engine-stateful-effect-planner]], [[fas-sys-15-theatricality-and-anti-regression-gates]]
- **Related Decisions:** [[fas-dec-02-frozen-fac-immutable-zones-and-symlink-law]], [[fas-dec-08-honest-spec-vs-code-drift-and-closure-roadmap]]
- **Provenance:** [[src-fas-04-fac-brain-core-event-driven]], [[src-fas-06-fractal-intel-mcp-fia-fta]]
