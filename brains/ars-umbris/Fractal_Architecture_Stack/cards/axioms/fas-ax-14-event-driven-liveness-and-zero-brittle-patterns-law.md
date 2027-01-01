# FAS-AX-14 · Event-Driven Liveness & Zero-Brittle-Patterns Law (`W5` · Weight `100`)

- **ID:** `FAS-AX-14`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Constitutional Law replacing fixed wall-clock stream guillotines with activity-reset `IdleHeartbeatWatchdog` (`STREAM_IDLE_TIMEOUT_MS=60_000`, `HEARTBEAT_INTERVAL_MS=5_000`, cursorless `STREAM_PROGRESS_STALL` on beat `#13`, PGID `SIGTERM -> 3s -> SIGKILL`) and Python `PyStreamWatchdog`, carried over strict `FractalStreamEvent.v1` NDJSON (`NDJSON_PROTOCOL_CORRUPT`). Hard-bans streaming wall-clock deadlines, `Bun.sleepSync`/`Atomics.wait`, busy-poll `sleep` loops, `parseLooseJson` brace-scraping, XML regex scraping, and `>= 0.75` Jaccard sibling clones — enforced via 70/30 AST + `:8090` `ARCH_BRITTLE_DESIGN_VETO` and `TR-19`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/idle_watchdog.ts

## 1. Raw Intuitive Mental Model (A Pulse Monitor vs. a Kitchen Egg Timer)
An **egg timer** set to `180s` kills a healthy marathon runner who is sprinting strong at mile 20 — and meanwhile sits completely blind if the runner collapsed dead at second `1`!
- **Brittle Polling / Guillotine Stack (Banned):** Fixed `deadlineMs` timeouts kill healthy long ACP/LLM turns mid-sentence (`180.58s` kill postmortem!), `Bun.sleepSync` freezes the entire Bun event loop so heartbeats cannot even fire, `parseLooseJson` scrapes stray `{...}` braces out of stdout prose, and copy-pasted sibling files drift silently apart.
- **Event-Driven Liveness (`IdleHeartbeatWatchdog` + `PyStreamWatchdog`):** Every advancing NDJSON frame resets the `60s` idle timer so healthy slow runs survive **indefinitely**. If the stream goes dead silent, it fires `STREAM_IDLE_STALL_DETECTED`. If a hung child emits bogus heartbeats stuck on the exact same `(stage, cursor)`, beat `#13` (`> 12` consecutive repeats!) trips `STREAM_PROGRESS_STALL` — and tears down the entire detached process group cleanly (`SIGTERM -> 3s -> SIGKILL`) with `0` zombies!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ EGG-TIMER GUILLOTINE + SYNC BLOCK + BRACE SCRAPING (BANNED · TR-19)     │
├─────────────────────────────────────────────────────────────────────────┤
│  deadlineMs=180s ─► kills healthy active stream at 180.58s!             │
│  Bun.sleepSync / Atomics.wait / parseLooseJson / XML regex / 0.75 clone │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-14 ACTIVITY-RESET WATCHDOG + STRICT NDJSON + PGID TEARDOWN       │
├─────────────────────────────────────────────────────────────────────────┤
│  [Child PGID] ── FractalStreamEvent.v1 NDJSON ──► bump(stage, cursor)   │
│    • Advancing frame       ─► resets 60s idle timer (survives forever!) │
│    • 60s dead silence      ─► STREAM_IDLE_STALL_DETECTED                │
│    • Same cursor beat #13  ─► STREAM_PROGRESS_STALL (> 12 repeats)      │
│    • Corrupt non-JSON line ─► NDJSON_PROTOCOL_CORRUPT (zero scraping!)  │
│    • Teardown              ─► PGID SIGTERM ─► 3s grace ─► SIGKILL (0 Z) │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
Let a streaming subprocess emit frames $e_1, e_2, \dots$ with arrival times $t_k$, stage labels $s_k$, and monotonic progress cursors $c_k$ over strict `fractal.stream.v1` NDJSON (`stream_watchdog.py:29-32`). The `IdleHeartbeatWatchdog` (`brain-core/src/idle_watchdog.ts:17-178`) and Python `PyStreamWatchdog` (`fac-py/src/fac_core/stream_watchdog.py:25-119`) enforce **four simultaneous state invariants**:
$$\text{IdleTrip}(t) \iff t - \max_{k} t_k > T_{\text{idle}} = 60{,}000\text{ ms} \implies \texttt{STREAM\_IDLE\_STALL\_DETECTED}$$
$$\text{ProgressStall}(k) \iff \exists\, m > 12:\; \forall\, j \in [k-m+1, k]:\; (s_j, c_j) \equiv (s_k, c_k) \implies \texttt{STREAM\_PROGRESS\_STALL}$$
$$\text{WireValid}(e_k) \iff \text{StrictJsonObject}(e_k) \;\land\; e_k.\text{type} \in \{\texttt{heartbeat}, \texttt{progress}, \texttt{chunk}, \texttt{result}, \texttt{error}\} \quad (\text{else }\texttt{NDJSON\_PROTOCOL\_CORRUPT})$$
$$\text{TotalWallClock}(T) \text{ UNBOUNDED while } \neg\text{IdleTrip}(t) \land \neg\text{ProgressStall}(k)$$

| Constant / Mechanism | Value / Contract | Exact Anchor (`file:line`) |
| :--- | :--- | :--- |
| `STREAM_IDLE_TIMEOUT_MS` | `60_000` ms (activity-reset, NO wall-clock cap) | `idle_watchdog.ts:17`, `stream_watchdog.py:25` |
| `HEARTBEAT_INTERVAL_MS` | `5_000` ms emitter cadence | `idle_watchdog.ts:18`, `stream_watchdog.py:26` |
| `MAX_STALLED_CURSOR_REPEATS` | `12` (`repeat #13` trips `STREAM_PROGRESS_STALL`) | `idle_watchdog.ts:19,161-171`, `stream_watchdog.py:27,93-106` |
| `DEFAULT_TERM_GRACE_MS` | `3_000` ms (`SIGTERM -> 3s -> SIGKILL` PGID) | `idle_watchdog.ts:20`, `stream_watchdog.py:28` |
| `FRACTAL_STREAM_TYPES` | `heartbeat, progress, chunk, result, error` | `stream_watchdog.py:29-32`, `stream_protocol.ts` |
| `ARCH_BRITTLE_DESIGN_VETO` | `P(brittle) >= 0.65` -> `-Infinity HARD_DENY` | `semantic_arch_gate.ts:30-34,1-180` |

**Six Hard-Banned Brittle Patterns (`TR-19` / `ARCH_BRITTLE_DESIGN_VETO`):**
1. Wall-clock timeout guillotines (`deadlineMs` / `timeout=` over live streaming pipes).
2. Event-loop blockers (`Bun.sleepSync`, `Atomics.wait`, sync spin-loops).
3. Busy-poll `while` + `sleep` loops where event-driven sockets/`threading.Condition`/streams apply.
4. `parseLooseJson` / regex brace-scraping across unstructured stdout prose.
5. XML/tag regex scraping instead of typed JSON-RPC 2.0 / NDJSON wire protocols.
6. Sibling file copy-paste clones (`Jaccard >= 0.75` detected by `ast_arch_extractor.ts`).

## 3. Why Base Weights Collapse (`impulse_root`)
1. **Timeout Band-Aid Reflex:** When an LLM call stalls once, base weights reflexively wrap the stream in `Promise.race([work, timeout(180_000)])`, murdering every legitimate slow deep-reasoning run that crosses 3 minutes!
2. **Synchronous Sleep Convenience:** Calling `Bun.sleepSync(200)` or `time.sleep()` inside polling loops avoids writing proper `AbortController`, `setTimeout`, or `threading.Condition` wakeup graphs — freezing timers and heartbeats along the way.
3. **Forgiving Parser Fallacy:** Writing `parseLooseJson` to fish `{...}` out of chatty stdout hides protocol breakage until a log line happens to contain curly braces and silently corrupts downstream state.
4. **Copy-Paste Sibling Drift:** Copying a 400-line helper between `fasb-cli` and `fisb-cli` feels faster than exporting from `@fac/brain-core`, guaranteeing divergent bug fixes a week later.

## 4. Micro-Nuances & Edge Traps
1. **Beat #12 Passes, Beat #13 Trips (`>` not `>=`):** Both TS (`idle_watchdog.ts:161`) and Python (`stream_watchdog.py:93`) check `repeatedCursorCount > maxRepeatedCursor (12)` so exactly 12 identical beats tolerate brief stalls while beat `#13` deterministically raises `STREAM_PROGRESS_STALL`.
2. **Process-Group (`PGID`) Kill, Not Single-PID Kill:** Subprocesses spawn grandchildren (e.g., `opencode acp` -> tool shell). Spawning `detached: true` and signaling `-pid` (`SIGTERM`, wait `3_000 ms`, `SIGKILL`) ensures `0` orphaned grandchildren hold stdout open or linger as zombies!
3. **Dual-Language Parity (TS + Python):** TS uses `IdleHeartbeatWatchdog` (`setTimeout` reset) and Python uses `PyStreamWatchdog` (`threading.Condition` + `time.monotonic()` — immune to NTP wall-clock jumps!).
4. **Zero-Regex Semantic Enforcement:** `semantic_arch_gate.ts` extracts structural candidates via real **TS Compiler API / Python `ast`** (Stage A) and batches them into a single POST to `:8090` `gemini-decision-2` (Stage B), routing `P(brittle) >= 0.65` straight into `@fac/core` `DecisionMatrix` (`-Infinity HARD_DENY`, Stage C).
5. **Cursorless Heartbeat TS-vs-Python Parity Gap:** In TypeScript `idle_watchdog.ts:155-157`, a `type: "heartbeat"` missing a `cursor` normalizes to `"__NO_CURSOR__"` so cursorless heartbeat spam still trips `STREAM_PROGRESS_STALL` on beat `#13`. By contrast, Python `fac-py/src/fac_core/stream_watchdog.py:90` checks `if cursor is not None:` and currently **skips cursorless heartbeats** — logged explicitly as an open cross-runtime parity gap!
6. **Fail-Closed `:8090` Outage:** If `:8090` is unreachable during `semantic_arch_gate`, it returns `SYSTEMONE_GATE_UNAVAILABLE` (`exitCode: 2`) with ZERO regex fallback.

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Healthy Liveness Signal | Silent / Hung Fault Caught | Teardown / Anti-Brittle Equivalent |
| :--- | :--- | :--- | :--- |
| **`@fac/brain-core` TS** | `session/update` NDJSON frames | `STREAM_IDLE_STALL_DETECTED` / `PROGRESS_STALL` | Detached PGID `SIGTERM -> 3s -> SIGKILL` |
| **`fac-py` Python** | `PyStreamWatchdog.bump(stage, cursor)` | `PY_STREAM_IDLE_STALL_DETECTED` / beat `#13` | `threading.Condition` + monotonic clock |
| **Linux Watchdog (`/dev/watchdog`)** | Kernel service petting timer | Hung kernel panic despite power on | Hardware reset on missed pet |
| **TCP Keepalive + Flow Control** | Advancing SEQ/ACK window | Half-open dead peer / zero-window freeze | `RST` teardown freeing kernel socket |
| **FATE v4.4 `TR-19` Gate** | TS/Py AST + `:8090` `ARCH_BRITTLE` | Wall-clock guillotine / `sleepSync` / clone | `-Infinity HARD_DENY` pre-ship block |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Supervising ANY streaming subprocess, ACP session, MCP stdio bridge, long-running daemon, or cross-repo code gate in TS/JS or Python.
- **DO NOT OVER-ENGINEER WHEN:** Issuing a bounded single-shot stateless HTTP health probe (`GET /health`) with no streaming frames (standard short request timeout is appropriate).
- **Mechanical Gates:**
  1. Live active-stream test: child emitting advancing frames past `1.5x idleMs` MUST finish `exit 0` (`st1_watchdog_stream.ts`).
  2. Silent-stall negative control: dead-silent child trips `STREAM_IDLE_STALL_DETECTED` with `0` leaked grandchildren.
  3. Cursor-flood negative control: `13` consecutive identical `(stage, cursor)` beats trip `STREAM_PROGRESS_STALL`.
  4. Corrupt-wire negative control: plain prose line trips `NDJSON_PROTOCOL_CORRUPT` (`0` brace scraping).
  5. `semantic_arch_gate` / `TR-19`: `0` `ARCH_BRITTLE_DESIGN_VETO` (`P(brittle) < 0.65`) and `0` `Jaccard >= 0.75` sibling clones.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`guillotine_and_scrape.ts`) vs. Canonical Activity-Reset Watchdog:**

```ts
// VIOLATION: Fixed wall-clock deadline + event-loop freeze + stdout brace-scraping
await Promise.race([streamAcpTurn(), sleep(180_000)]); // kills healthy 181s run!
Bun.sleepSync(500);                                    // freezes timers & heartbeats!
const parsed = parseLooseJson(noisyStdoutText);        // TR-19 ARCH_BRITTLE_DESIGN_VETO!

// CANONICAL: Activity-reset IdleHeartbeatWatchdog (no fixed wall-clock ceiling)
const watchdog = new IdleHeartbeatWatchdog({
  idleMs: STREAM_IDLE_TIMEOUT_MS,          // 60_000 ms, reset on every advancing frame
  maxRepeatedCursor: MAX_STALLED_CURSOR_REPEATS, // 12 -> beat #13 trips PROGRESS_STALL
  onIdleStall: () => terminateProcessGroupCleanly(proc.pid),     // SIGTERM -> 3s -> SIGKILL
  onProgressStall: () => terminateProcessGroupCleanly(proc.pid), // 0 zombie grandchildren
});
watchdog.start();
// On each strict FractalStreamEvent.v1 frame: watchdog.bump({ type, stage, cursor })
// Non-JSON line throws NDJSON_PROTOCOL_CORRUPT immediately (zero brace scraping)
```

- **Exact Verification Command:** Run `testing/st/st1_watchdog_stream.ts` — verifies active slow stream survives past `1.5x idleMs` (`exit 0`), silent-stalled child raises `STREAM_IDLE_STALL_DETECTED`, beat `#13` raises `STREAM_PROGRESS_STALL`, and Python `PyStreamWatchdog` preserves exact parity (`0` leaked PIDs).
- **Live Verification Anchor:** `fractal-architecture-core/brain-core/src/idle_watchdog.ts:1-180`, `fac-py/src/fac_core/stream_watchdog.py:1-120`, `brain-core/src/semantic_arch_gate.ts:1-180`, `testing/st/st1_watchdog_stream.ts:9-10,193-218`.
- **Provenance:** [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[src-fas-04-fac-brain-core-event-driven]], [[fas-sys-02-fac-brain-core-event-driven-substrate]].
- **Graph Links:** [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-11-downward-one-way-plane-isolation-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-15-theatricality-and-anti-regression-gates]].
