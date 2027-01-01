# FAS-SYS-06 · `fractal-intel-mcp` Unified 16-Tool Surface (`W5` · Weight `99`)

- **ID:** `FAS-SYS-06`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fractal-intel-mcp` (`HEAD: 7cfbe31`, schema: `antigravity.fractal-intel-mcp.v1`)
- **Status:** `verified_with_caveats`
- **TLDR:** Single unified Effect-TS MCP server exposing all 16 `fi_*` Fractal Intelligence tools to Antigravity Desktop and CLI agents over strict path-confined validation, H2-ordered `runs.sqlite` WAL job persistence, detached PGID `BrainJobSupervisor` (`IdleHeartbeatWatchdog` + strict `NdjsonFrameDecoder`), 32 KiB zero-YAML `OutputFirewall`, and parallel `12/12` positive-control substrate health monitoring. Live Desktop reloaded cleanly on `7cfbe31` (capture-time volatile PIDs `576742/584336`, `12/12` healthy); honest seams remain around `1e-6` vs `1e-9` tolerance, `active.size` TOCTOU, `exitCode===2` `DONE` vs `REMEDIATION_REQUIRED`/`ok:true` asymmetry, Phase 5 `AR05`/`KEY2`, and Phase 6A `SIGKILL`.
anchor: $FRACTAL_HOME/packages/fractal-intel-mcp/src/mcp_server.ts

## 1. Architectural Purpose & Mental Model
Before `fractal-intel-mcp`, agents had to remember a sprawling patchwork of CLI binary paths, flags, output schemas, and SQLite tables to invoke `FASB`, `FISB`, `FAC`, `FIC`, `FTA`, `FIA`, `rg`, or `ripwire` — routinely passing unsafe relative paths, spawning zombie background jobs, blowing MCP inline response limits with raw dumps, or receiving fake-green empty health checks. `fractal-intel-mcp` centralizes all 16 operations behind one hardened, Effect-TS-managed control plane.

```text
  Antigravity Desktop / CLI MCP Client  (antigravity.fractal-intel-mcp.v1)
                                  |
                                  v
  +----------------------------------------------------------------------+
  | mcp_server.ts  ->  tool_validator.ts (assertSafePath + YAML ban)     |
  |                ->  runtime_layers.ts (FiRuntimeService)              |
  |                    fastSemaphore=8 | MAX_CONCURRENT_AUDITS=3         |
  |                    4 control tools bypass fastSemaphore              |
  +----------------------------------------------------------------------+
           |                           |                           |
           v                           v                           v
  +-------------------+   +-------------------------+   +----------------+
  | brain_job_        |   | In-Process Bridges      |   | substrate_     |
  | supervisor.ts     |   | fac_sdk_bridge.ts       |   | health.ts      |
  | detached PGID     |   | fta_fia_bridge.ts       |   | 12 substrates  |
  | NdjsonFrameDec.   |   | canon_reader.ts         |   | >0 pos-control |
  | IdleWatchdog      |   | rg_ripwire_bridge.ts    |   | 30s TTL cache  |
  | 262 KiB tail cap  |   +-------------------------+   +----------------+
  +-------------------+
           |
           v
  job_store.ts (runs.sqlite: busy_timeout=15000 -> WAL -> quick_check)
           |
           v
  output_firewall.ts (YAML_FORBIDDEN scan + 32 KiB atomic spill -> file://)
```

## 2. Complete 16-Tool Table, Module Contracts & Persistence DDL

### All 16 Registered `fi_*` MCP Tools (`src/contracts.ts`)
| Group | Tool Name | Underlying Target / Engine | Concurrency / Execution |
| :--- | :--- | :--- | :--- |
| Reactive Brain | `fi_fasb_audit` | `fasb-cli` `audit` | Detached PGID (`MAX_CONCURRENT_AUDITS=3`) |
| Reactive Brain | `fi_fasb_triage` | `fasb-cli` `triage` | Detached PGID (`MAX_CONCURRENT_AUDITS=3`) |
| Reactive Brain | `fi_fasb_blast` | `fasb-cli` `blast` | Fast bridge / `fastSemaphore=8` |
| Proactive Brain | `fi_fisb_audit` | `fisb-cli` `audit` | Detached PGID (`MAX_CONCURRENT_AUDITS=3`) |
| Proactive Brain | `fi_fisb_triage` | `fisb-cli` `triage` | Detached PGID (`MAX_CONCURRENT_AUDITS=3`) |
| Proactive Brain | `fi_fisb_drift` | `fisb-cli` `drift` | Fast bridge / `fastSemaphore=8` |
| Proactive Brain | `fi_fisb_seal_check` | `fisb-cli` `seal-check` | Fast bridge / `fastSemaphore=8` |
| Job Control | `fi_job_status` | `JobStore` (`runs.sqlite`) | Bypasses `fastSemaphore` (control tool) |
| SDK / Math | `fi_fac_query` | `fac_sdk_bridge.ts` (`@fac/core`) | Fast bridge / `fastSemaphore=8` |
| SDK / Math | `fi_fac_eval` | `fac_sdk_bridge.ts` (`BM-TCA`/matrix) | Fast bridge / `fastSemaphore=8` |
| Canon SSD | `fi_fic_query` | `canon_reader.ts` (`Ars Umbris` FIC) | Fast bridge / `fastSemaphore=8` |
| FTA / FIA | `fi_fta_eval` | `fta_fia_bridge.ts` (`fia-fta-core`) | Fast bridge / `fastSemaphore=8` |
| FTA / FIA | `fi_fia_solve` | `fta_fia_bridge.ts` (`fia-engine`) | Fast bridge / `fastSemaphore=8` |
| Code Search | `fi_rg_search` | `rg_ripwire_bridge.ts` (`rg`) | Fast bridge / `fastSemaphore=8` |
| Code Search | `fi_ripwire_blast` | `rg_ripwire_bridge.ts` (`ripwire`) | Fast bridge / `fastSemaphore=8` |
| Health | `fi_substrate_health` | `substrate_health.ts` (12 probes) | Bypasses `fastSemaphore`; `30s` TTL cache |

### Core Modules (`src/` — 12 TypeScript Files)
1. **`runtime_layers.ts` (`FiRuntimeService`):** Builds Effect-TS layers with `fastSemaphore = Effect.makeSemaphore(8)` (`MAX_CONCURRENT_FAST = 8`, `contracts.ts:23`, `runtime_layers.ts:298`). All **4** tools bypassing `fastSemaphore` (`runtime_layers.ts:326-330`) are `fi_job_status`, `fi_substrate_health`, `fi_fasb_audit`, and `fi_fisb_audit` — keeping control/health polling non-blocking even when 8 fast searches saturate the pool, while the two audit tools are gated instead by `auditCapacity = MAX_CONCURRENT_AUDITS` (`3`).
2. **`tool_validator.ts` (`assertSafePath`, `:21,47`):** Realpath-confines every caller-supplied path inside `FI_MCP_ALLOWED_ROOTS` (blocking symlink escapes and path traversal) and rejects YAML paths upfront.
3. **`job_store.ts` (`runs.sqlite`, H2 PRAGMA Law):** Executes `PRAGMA busy_timeout = 15000` **first** (`:86`), then `journal_mode = WAL`, then `PRAGMA quick_check` asserting `"ok"` (`:91-96`). Schema creates `fi_jobs` (`:43`) and `fi_job_events` (`:59`, FK `run_id`) with indexes on `status` and `(run_id, event_id)` (`:67-68`).
4. **`brain_job_supervisor.ts`:** Spawns `FASB`/`FISB` with `detached: true` (`:339`) recording `PGID = proc.pid`, wraps stdout in `@fac/brain-core`'s strict `NdjsonFrameDecoder` (killing the entire PGID on `NDJSON_PROTOCOL_CORRUPT`, `:208,380`), monitors liveness with `IdleHeartbeatWatchdog` (`:359`), and caps in-memory log tail retention at `MAX_SUPERVISOR_TAIL_CHARS = 262_144` (`262 KiB`, `:161`). Commit `7cfbe31` hardened `fta_fia_bridge.ts` `JSON.parse` fail-closed and aligned error token `MCP_SUPERVISOR_STREAM_ERROR`.
5. **`output_firewall.ts`:** Scans every outgoing JSON envelope recursively for YAML frontmatter or `.jesl.md` leaks (`FI_MCP_YAML_FORBIDDEN`, `:12,31,58,98`) and spills any response exceeding `INLINE_PAYLOAD_CAP_BYTES = 32768` (`32 KiB`, `:4,122-127`) atomically to `artifacts/spill-<tool>-<digest>/payload.json` with a clickable `file://` URI.
6. **`substrate_health.ts`:** Runs parallel positive-control (`> 0`) probes across all `12` substrates (`sopk`, `acp`, `fac`, `fic`, `fasb`, `fisb`, `fta`, `fia`, `rg`, `ripwire`, `afmc_v2`, `fia_engine`, `:189`), caches non-deep checks for `HEALTH_CACHE_TTL_MS = 30000` (`contracts.ts:25`, `:65`), and refuses to report empty `[]` as green.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)
- **Unbounded Subprocess Fan-Out:** Allowing callers to spawn 15 concurrent `fasb audit` jobs exhausts RAM, Go-pool quota, and SQLite lock retries simultaneously. Capping `MAX_CONCURRENT_AUDITS = 3` and `MAX_CONCURRENT_FAST = 8` with non-blocking control bypass keeps the host responsive.
- **Inline Dump Truncation:** Returning a `400 KB` audit payload straight through MCP causes client truncation and silent JSON breakage. Deterministic `32 KiB` disk spilling guarantees 100% lossless artifact delivery.
- **Shallow Health Greenwashing:** Checking `which fasb` proves a binary exists, not that `:8090`, `Ars Umbris`, `golden_24` parity, or `fia-engine` work. Positive-control (`> 0`) checks catch dead stores immediately.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects / Drifts
1. **`1e-6` vs `1e-9` Parity Tolerance Mismatch:** `contracts.ts:18` sets `FAC_PARITY_TOLERANCE = 1e-9` used by `substrate_health.ts:10`, whereas `fia-engine` parity checks tolerate `1e-6`. A borderline floating-point discrepancy (`1e-8`) can pass `fia-engine` yet fail `fi_substrate_health`.
2. **TOCTOU Race on `MAX_CONCURRENT_AUDITS = 3` (`brain_job_supervisor.ts:291,466`):** **REAL CONCURRENCY BUG:** Line `291` checks `if (this.active.size >= MAX_CONCURRENT_AUDITS)`, but `this.active.set(runId, handle)` does not execute until line `466` — *after* async SQLite `fi_jobs` inserts and `appendEventAsync` awaits! Four simultaneous `fi_fasb_audit` requests arriving in the same microtask burst can all pass line `291` while `active.size === 0`, spawning 4 concurrent audits instead of 3. Fix by reserving the slot synchronously before the first `await`.
3. **`exitCode === 2` Status Asymmetry — Two Distinct Paths (`brain_job_supervisor.ts`):**
   - **Detached audit path (`:398-424`):** When `exitCode === 2`, `meta.receiptPath !== null`, and `verdictStatus` is in `{"SHIP_BLOCKED", "COGNITIVE_VIOLATION", "REMEDIATION_REQUIRED"}`, `isCompletedBlockingVerdict` sets `fi_jobs.status = "DONE"`. However, `errorToken` (`:416-424`) explicitly maps `SHIP_BLOCKED` and `COGNITIVE_VIOLATION` to their own tokens but **omits `REMEDIATION_REQUIRED`**, which falls through to generic `FASB_EXIT_2` / `FISB_EXIT_2`.
   - **Sync `fasb` blast/triage path (`:652-661`):** When `res.exitCode === 2` and `typeof parsed.verdict.status === "string"`, `hasValidBlockedVerdict` is `true`, so the bridge returns **`ok: true` and `errorToken: null`** (NOT `ok: false`). Callers must inspect both `status` and `data.verdict.status` rather than equating `DONE` or `ok: true` with a clean PASS.
4. **Live Desktop & Dec 27 Gauntlet Status:** Live Antigravity Desktop reloaded cleanly on `7cfbe31` (capture-time volatile telemetry PIDs `576742/584336` — worker PIDs rotate across restarts; `12/12` substrates healthy). However, Phase 5 ARG retains `AR05` + `KEY2`, and Phase 6A suffered a `SIGKILL` during the Dec 27 adversarial pass — keeping status honestly at `verified_with_caveats`.
5. **Spill File Accumulation:** `output_firewall.ts` writes `spill-<tool>-<digest>/payload.json` deterministically under `artifacts/` with no automatic TTL eviction daemon; long-running hosts require periodic cleanup.

## 5. Cross-System Coupling & Integration Table
| Coupled System | Tool / Module Bridge | Coupling Contract |
| :--- | :--- | :--- |
| `fractal-architecture-core@0be1d62` (`FAS-SYS-01..03`) | `fac_sdk_bridge.ts`, `NdjsonFrameDecoder`, `IdleHeartbeatWatchdog`, `YAML_FORBIDDEN` | Live `1e-9` parity check + shared stream/watchdog/YAML primitives |
| `fasb-cli@fa9d16e` (`FAS-SYS-04`) | `fi_fasb_{audit,triage,blast}` via `BrainJobSupervisor` | Detached PGID + `fractal.stream.v1` + `exitCode=2` remediation handling |
| `fisb-cli@ecc56b5` (`FAS-SYS-05`) | `fi_fisb_{audit,triage,drift,seal_check}` via `BrainJobSupervisor` | Same detached PGID supervisor and `runs.sqlite` persistence |
| `fia-engine@f1a2d5b` & `fia-fta-core@5cac9f8` (`FAS-SYS-07`/`08`) | `fta_fia_bridge.ts` (`fi_fta_eval`, `fi_fia_solve`) | Fail-closed `JSON.parse` (`7cfbe31`) + `parity-check` probe |
| `rg` + `ripwire` (`FAS-SYS-17`) | `rg_ripwire_bridge.ts` (`fi_rg_search`, `fi_ripwire_blast`) | Path-confined literal & AST call-graph access |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Check live MCP server HEAD and verify recent fail-closed bridge hardening
git -C $FRACTAL_HOME/packages/fractal-intel-mcp log -3 --oneline

# Verify live Desktop MCP PIDs and runs.sqlite H2 integrity
pgrep -af "fractal-intel-mcp"
sqlite3 $FRACTAL_HOME/packages/fractal-intel-mcp/data/runs.sqlite \
  "PRAGMA busy_timeout=15000; PRAGMA quick_check; SELECT status, COUNT(*) FROM fi_jobs GROUP BY status;" 2>&1

# Check TOCTOU gap and parity tolerance constants directly on disk
rg -n "active\.size|active\.set|FAC_PARITY_TOLERANCE|MAX_CONCURRENT" \
  $FRACTAL_HOME/packages/fractal-intel-mcp/src/
```
Acceptance criteria: `fi_substrate_health(deep_parity=true)` returns `12/12` healthy with positive counts (`> 0`), path traversal outside `FI_MCP_ALLOWED_ROOTS` fails closed, malformed NDJSON kills the child PGID (`NDJSON_PROTOCOL_CORRUPT`), and `>32 KiB` responses spill losslessly to valid `file://` JSON.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Classic Failure:** Four concurrent `fi_fasb_audit` calls slip past `brain_job_supervisor.ts:291` before line `466` records `this.active.set(runId, handle)`, oversubscribing `MAX_CONCURRENT_AUDITS = 3`; or an automated caller polls `fi_job_status`, sees `status === "DONE"` (with `errorToken` falling through to `FASB_EXIT_2`/`FISB_EXIT_2` for `REMEDIATION_REQUIRED`), or calls sync `fasb` blast/triage and sees `ok: true` / `errorToken: null` (`:652-661`), and mistakenly reports PASS.
- **Provenance:** Dec 27 Round-2 GFY forensic extraction (`fractal-intel-mcp@7cfbe31`; capture-time volatile Desktop PIDs `576742/584336`, `12/12` healthy); exact line anchors verified in `contracts.ts`, `runtime_layers.ts`, `tool_validator.ts`, `job_store.ts`, `brain_job_supervisor.ts`, `output_firewall.ts`, and `substrate_health.ts`.
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]], [[fas-sys-07-fia-engine-stateful-effect-planner]], [[fas-sys-08-fia-fta-core-python-math-kernel]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[fas-ep-07-operator-scale-hardening-wal-batch-cot-cliffs]], [[src-fas-06-fractal-intel-mcp-fia-fta]].
