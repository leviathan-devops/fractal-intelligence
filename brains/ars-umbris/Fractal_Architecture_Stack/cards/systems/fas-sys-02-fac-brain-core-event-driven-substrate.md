# FAS-SYS-02 · `@fac/brain-core` Event-Driven Substrate & ACP Harness (`W5` · Weight `99`)

- **ID:** `FAS-SYS-02`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fractal-architecture-core` (`HEAD: 0be1d62`, path: `brain-core/src/`)
- **Status:** `prod_verified`
- **TLDR:** Shared runtime substrate (`@fac/brain-core@1.0.0`) powering `FASB`, `FISB`, and `fractal-intel-mcp` with zero wall-clock stream guillotines, zero `Bun.sleepSync`, zero stdout brace-scraping, and zero SQLite lock storms. Composes typed `fractal.stream.v1` NDJSON framing, activity-reset `IdleHeartbeatWatchdog` (cursorless stall fix `cbbe4f4`), 4-slot persistent `AcpShardSessionPool` (`initIdleMs=60s` aligned in `0be1d62`), H2-ordered `AsyncSqliteLock`, and additive `scope_memory.ts` persistence.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/idle_watchdog.ts

## 1. Architectural Purpose & Mental Model
Before `@fac/brain-core`, every Fractal brain CLI invented its own subprocess timeout (`180s` hard guillotine killing healthy reasoning streams!), its own `JSON.parse` brace-scraper (silently eating truncated model output), its own synchronous `Bun.sleepSync` SQLite retry (freezing the entire event loop under `N=6` concurrent writes), and its own ephemeral `--print` LLM launcher (wasting seconds spawning cold MCP servers per shard).

```text
+-------------------------------------------------------------------------+
|            @fac/brain-core@1.0.0  (EVENT-DRIVEN SUBSTRATE)              |
+-------------------------------------------------------------------------+
  Child Process / ACP Shard (4 persistent slots, SLIM_ACP_MCP_CONFIG)
         |
         | stdout (typed NDJSON only — ZERO brace-scraping!)
         v
  +-----------------------+     +----------------------------------------+
  | stream_protocol.ts    |     | idle_watchdog.ts                       |
  | (303 L)               |---->| (534 L) STREAM_IDLE_TIMEOUT_MS = 60s   |
  | fractal.stream.v1     |     | HEARTBEAT_INTERVAL_MS = 5s             |
  | NdjsonFrameDecoder    |     | MAX_STALLED_CURSOR_REPEATS = 12        |
  | 5 types; corrupt->ERR |     | __NO_CURSOR__ -> beat #13 stall kill!  |
  +-----------------------+     +----------------------------------------+
         |                                  | (stall/idle)
         |                                  v
         |                      terminateProcessGroupCleanly()
         |                        SIGTERM -> 3s grace -> SIGKILL
         v
  +-----------------------+     +----------------------------------------+
  | async_sqlite_lock.ts  |<----| scope_memory.ts (471 L)                |
  | (218 L) H2 PRAGMA:    |     | aether_runs (15 cols)                  |
  |  1. busy_timeout=15s  |     | scope_findings (20 cols)               |
  |  2. journal_mode=WAL  |     | additive migrate + RESOLVED carry-fwd  |
  |  3. quick_check == ok |     +----------------------------------------+
  |  12x async backoff    |
  +-----------------------+
```

The core mental model is **activity-driven liveness, not wall-clock impatience**: a live stream running for 8 minutes while emitting advancing `(stage, cursor)` heartbeats every 5 seconds is healthy and MUST survive; a hung stream emitting nothing for `60s` or repeating the exact same cursor (or missing cursor) for `13` consecutive heartbeats (`> 12`) is provably wedged and MUST die cleanly via process-group `SIGTERM -> 3s -> SIGKILL`.

## 2. Exact Module Map, Wire Contracts & Runtime Constants

### Verified Module Inventory (`brain-core/src/` — 11 Files, 5,824 L Total Across `FAS-SYS-02` + `FAS-SYS-03`)
| Module | Lines | Key Exports & Contracts |
| :--- | :--- | :--- |
| `index.ts` | `18 L` | Public barrel re-exporting all 10 runtime/firewall modules (`contracts` through `semantic_arch_gate`) |
| `contracts.ts` | `212 L` | Frozen shared interfaces, error token types, and runtime telemetry contracts across `FASB`/`FISB`/`MCP` |
| `stream_protocol.ts` | `303 L` | `FRACTAL_STREAM_SCHEMA = "fractal.stream.v1"` (`:9`), `FRACTAL_STREAM_TYPES = ["heartbeat", "progress", "chunk", "result", "error"]` (`:11-17`), `NdjsonFrameDecoder`, `NDJSON_PROTOCOL_CORRUPT` (`:33`) |
| `idle_watchdog.ts` | `534 L` | `STREAM_IDLE_TIMEOUT_MS = 60_000` (`:18`), `HEARTBEAT_INTERVAL_MS = 5_000` (`:19`), `MAX_STALLED_CURSOR_REPEATS = 12` (`:20`), `IdleHeartbeatWatchdog`, `STREAM_PROGRESS_STALL` (`:35`), `terminateProcessGroupCleanly` (`:274`) |
| `aether_acp_harness.ts` | `995 L` | `MAX_SHARD_TOKENS = 250_000` (`:31`), `MAX_PERSISTENT_ACP_AGENTS = 4` (`:32`), `DEFAULT_AETHER_MODEL` (`:33`), `SLIM_ACP_MCP_CONFIG` (`:207`), `AcpPersistentSession`, `AcpShardSessionPool` (`:778`) |
| `async_sqlite_lock.ts` | `218 L` | Non-blocking `setTimeout` backoff (`:37`), H2-ordered `openWalDb`, FIFO `Map` per-path async mutex, zero `Bun.sleepSync` |
| `scope_memory.ts` | `471 L` | `aether_runs` (`15` cols, `:17`), `scope_findings` (`20` cols, `:37`), additive schema verification (`:194-195`), idempotent `RESOLVED` carry-forward (`:286,339`) |

### Detailed Substrate Mechanics
1. **Strict NDJSON Framing (`stream_protocol.ts`):** Every child process emitting streamed events uses `fractal.stream.v1` envelopes. `NdjsonFrameDecoder` buffers partial TCP/pipe chunks across reads and validates every complete newline-delimited frame strictly. Malformed JSON, unknown `type`, or wrong `schema` throws `NDJSON_PROTOCOL_CORRUPT` — zero regex/brace-depth scraping is ever attempted to "rescue" corrupt stdout.
2. **Cursorless Heartbeat Stall Fix (`idle_watchdog.ts:156-169`, commit `cbbe4f4`):** Previously, a hung worker emitting `{ type: "heartbeat", stage: "scan" }` without a `cursor` field could bypass repeated-cursor stall detection forever. Line `156` normalizes missing cursors to `"__NO_CURSOR__"`. Once `(stage, cursorToken)` repeats `> MAX_STALLED_CURSOR_REPEATS` (`12`) times — i.e., on heartbeat `#13` (`65s` of zero forward progress) — the watchdog fires `STREAM_PROGRESS_STALL` and calls `terminateProcessGroupCleanly(pid)` (`SIGTERM`, `3s` grace window, then `SIGKILL` against the entire negative PGID).
3. **Persistent ACP Session Pool (`aether_acp_harness.ts`):**
   - Shards source inputs up to `MAX_SHARD_TOKENS = 250_000` (`:31`) and caps concurrency at `MAX_PERSISTENT_ACP_AGENTS = 4` (`:32`). When raw shards exceed 4, lines `170+` merge shards back into at most 4 balanced groups to match live pool capacity.
   - `SLIM_ACP_MCP_CONFIG` (`:207,255`) strips 15 heavy desktop MCP servers from worker environments, slashing cold-start latency and RAM footprint.
   - Explicit JSON-RPC control IDs `98` and `99` pin model and reasoning effort per session; unexpected server permission prompts are auto-rejected fail-closed so unattended workers never hang waiting for stdin approval.
   - Commit `0be1d62` fixed a subtle boot discrepancy: `AcpShardSessionPool` default `initIdleMs` (`:812`) now aligns with `STREAM_IDLE_TIMEOUT_MS` (`60_000 ms`), matching `AcpPersistentSession.open` (`:630`).
4. **H2 SQLite Lock Law (`async_sqlite_lock.ts:117-128`):** Under concurrent multi-brain writes, calling `PRAGMA journal_mode = WAL` *before* `busy_timeout` throws immediate `SQLITE_BUSY`. `async_sqlite_lock.ts` enforces strict order:
   1. `PRAGMA busy_timeout = 15000;` (FIRST — line `118`)
   2. `PRAGMA journal_mode = WAL;` (line `122`)
   3. `PRAGMA quick_check;` asserting `ok` (lines `125-128`)
   Transient lock contention retries up to `12x` with non-blocking async `setTimeout` exponential backoff (`25ms..400ms`), serialized per DB path by an in-process FIFO `Map` mutex.
5. **Cross-Run Findings Memory (`scope_memory.ts`):** Persists every audit in `aether_runs` (`15` cols) and every bug in `scope_findings` (`20` cols) under `AsyncSqliteLock`. Additive schema verification checks required columns on open without destroying legacy rows. When a new run re-emits a previously `RESOLVED` finding fingerprint, lines `278-286,339` carry `RESOLVED` status forward idempotently instead of reopening zombie tickets.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)
- **Fixed Wall-Clock Guillotine (`timeout: 180_000`):** Kills legitimately progressing large-repo reasoning passes at `180.58s` while happily letting a deadlocked silent process waste 3 full minutes. Activity-reset idle + cursor-stall watchdogs decouple *duration* from *health*.
- **Synchronous `sleepSync` Retry:** Blocks Bun's single JS thread, preventing timer callbacks, heartbeats, and peer HTTP handlers from progressing — turning a transient `SQLITE_BUSY` into a cascading watchdog kill.
- **Per-Shard Ephemeral CLI Spawning (`--print`):** Reloading 15 MCP servers per file shard burns `10–20s` overhead per call and defeats KV-cache warmth. Persistent slim-MCP ACP pools amortize startup to once per run.
- **Missing Cursor Stall Blind Spot:** Treating `cursor === undefined` as "skip equality check" lets an infinite keep-alive heartbeat loop defeat `MAX_STALLED_CURSOR_REPEATS` indefinitely.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects / Drifts
1. **Hardcoded Fallback Model (`aether_acp_harness.ts:33,57`):** **HONEST CATCH:** `DEFAULT_AETHER_MODEL = "opencode-go/deepseek-v4.1-flash#high"` is hardcoded as the fallback when no model override is provided. This violates the stack's dynamic tier-resolution policy (`FAS-AX-16` / `agy-resolve-model`) if an environment fails to inject an explicit model selector — silently routing unattended shards to a frozen model ID.
2. **Process-Group Cleanup Requirement:** `terminateProcessGroupCleanly` only kills child subprocess trees cleanly if callers spawn with `detached: true` so the child owns its own PGID. Forgetting `detached: true` leaks orphan language servers / python helpers under PID 1.
3. **In-Memory Mutex Scope:** The FIFO `Map` mutex inside `async_sqlite_lock.ts` coordinates coroutines *within one process*. Cross-process contention (`FASB` + `FISB` + `fractal-intel-mcp` hitting `runs.sqlite` simultaneously) relies entirely on the H2 `busy_timeout = 15000` + WAL + async backoff retry ladder.
4. **Effort-Tier Calibration:** Default bulk shard turns must pin `#high`, not `#max`. Live telemetry proved `#max` sequential turns inflated CoT latency `31x–68x` (`903.4s` vs `6.6s`) for identical `CLEAN` replies.
5. **Blueprint Naming Drift:** Early design diagrams occasionally refer to `@fractal/brain-core`, whereas the actual package published and symlinked across repos is `@fac/brain-core@1.0.0`.

## 5. Cross-System Coupling & Integration Table
| Consumer System | Consumed `@fac/brain-core` Primitive | Contract / Guarantee |
| :--- | :--- | :--- |
| `fasb-cli@fa9d16e` (`FAS-SYS-04`) | `AcpShardSessionPool`, `IdleHeartbeatWatchdog`, `stream_protocol.ts`, `scope_memory.ts` | Persistent 4-slot Stage-2 pool + `--ndjson` streaming + findings memory |
| `fisb-cli@ecc56b5` (`FAS-SYS-05`) | `AcpShardSessionPool`, `IdleHeartbeatWatchdog`, `stream_protocol.ts`, `scope_memory.ts` | Same shared runtime; zero duplicate ACP or SQLite wrapper logic |
| `fractal-intel-mcp@7cfbe31` (`FAS-SYS-06`) | `NdjsonFrameDecoder`, `IdleHeartbeatWatchdog`, `terminateProcessGroupCleanly` | Kills detached PGID on `NDJSON_PROTOCOL_CORRUPT` or beat `#13` stall |
| `fac-py` (`FAS-SYS-01`) | Mirror: `stream_watchdog.py` (`PyStreamWatchdog`, `350 L`) | Python parity for activity-reset idle watchdog semantics |
| `@fac/brain-core` Firewalls (`FAS-SYS-03`) | `contracts.ts` + `AsyncSqliteLock` | Shared error tokens and non-blocking persistence for gate verdicts |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Inspect live @fac/brain-core module line counts and HEAD
git -C $FRACTAL_HOME/packages/fractal-architecture-core log -3 --oneline
wc -l $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/*.ts

# Verify zero synchronous sleeps or wall-clock stream guillotines inside brain-core
rg -n "sleepSync|setTimeout\(.*kill" $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/

# Verify H2 PRAGMA order (busy_timeout strictly precedes journal_mode=WAL)
rg -n -C 2 "busy_timeout|journal_mode|quick_check" \
  $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/async_sqlite_lock.ts
```
Expected live invariants: `initIdleMs` equals `STREAM_IDLE_TIMEOUT_MS` (`60_000`), missing cursor normalizes to `"__NO_CURSOR__"`, `busy_timeout = 15000` precedes `WAL`, zero `Bun.sleepSync` calls, and `SLIM_ACP_MCP_CONFIG` disables all 15 heavy MCPs.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Classic Failure:** A long-running `FASB` run hits a fixed `180s` `AbortController` wall-clock timeout mid-reasoning even though heartbeats were advancing every `5s` — OR conversely, a wedged worker emits cursorless `{type:"heartbeat"}` frames forever and hangs a slot permanently until `cbbe4f4` introduced `"__NO_CURSOR__"` stall termination on beat `#13`.
- **Provenance:** Dec 27 Round-2 GFY forensic extraction (`fractal-architecture-core@0be1d62`, commits `cbbe4f4` cursorless heartbeat fix and `0be1d62` `initIdleMs=60_000` alignment). Line counts and constants live-verified against disk source.
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[fas-ep-07-operator-scale-hardening-wal-batch-cot-cliffs]], [[src-fas-04-fac-brain-core-event-driven]].
