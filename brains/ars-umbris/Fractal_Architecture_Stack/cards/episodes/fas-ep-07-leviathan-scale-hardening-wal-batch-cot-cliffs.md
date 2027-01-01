# FAS-EP-07 · operator Multi-Repo Scale Hardening: WAL Pragma Order, `:8090` Batch Cliffs & `800 KB` CoT Slicing (`W4` · Weight `96`)

- **ID:** `FAS-EP-07`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** Dec 21 2026 production-scale stress testing across `244` polyglot files (`6.7 MB`), `1.5 MB` CoT transcripts, and `N=6` concurrent swarm writers (`3-fasb + 3-fisb`) proved that greenfield 2-bug demos exercise only ~50% of system readiness. The run exposed four universal scale cliffs—H1 `:8090` 12-question batch latency aborting under a `4.5s` timeout, H2 SQLite WAL pragma ordering triggering a `67%` crash rate, H3–H7 polyglot `.pine`/`scripts/` blind spots and `800 KB` CoT virtual `#lines=` slicing needs, plus same-line in-place dedup and implicit-spec FP suppression—all permanently hardened into `@fac/brain-core`, `fasb-cli`, and `fisb-cli`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/async_sqlite_lock.ts

## 1. Exact Chronology & Incident Anatomy

On **2026-12-21**, both system brains (`fasb-cli` reactive codebase brain and `fisb-cli` proactive spec/CoT brain) had already passed small synthetic greenfield benchmarks featuring 2–3 planted bugs on tidy TypeScript/Python micro-fixtures. Rather than declaring ship readiness from toy scale, the operator launched a **operator real-world stress battery** mirroring actual multi-repo host workloads:
- **Repository Corpus:** `244` polyglot source/script/Pine files totaling `6.7 MB` (mixing TypeScript, Python, shell scripts under `scripts/`, and TradingView `.pine` indicators).
- **Cognitive Trace Load:** `1.5 MB` raw Chain-of-Thought (`CoT`) reasoning transcripts exceeding single-pass context limits.
- **Swarm Concurrency:** `N=6` concurrent writers (`3` `fasb-cli` instances + `3` `fisb-cli` instances) contending simultaneously on a shared SQLite WAL ledger and live `127.0.0.1:8090/v1/systemone` (`gemini-decision-2`) judge endpoint.

Under operator load, **every greenfield assumption shattered simultaneously**, proving the empirical law that *greenfield 2-bug demos verify roughly 50% of production readiness* (`[[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]`):
- **Cliff H1 (`:8090` Batch Latency Guillotine):** Batched `12`-question judge payloads to `:8090` averaged `~9.7s` end-to-end under concurrent swarm load. Client callers configured with a hard `4.5s` wall-clock timeout aborted mid-flight before the API returned, producing false fail-closed outages and dropped findings.
- **Cliff H2 (SQLite WAL Pragma Ordering Race):** Concurrent `N=6` writers (`3-fasb + 3-fisb`) opened the SQLite DB and executed `PRAGMA journal_mode = WAL;` and `PRAGMA quick_check;` *before* setting `PRAGMA busy_timeout`. Because SQLite defaults to `busy_timeout = 0ms`, four of six overlapping opens threw `SQLITE_BUSY` / `database is locked` immediately — a **`67%` crash rate**.
- **Cliff H3–H7 (Polyglot, Transcript Scale, Dedup & Implicit-Spec FP Gaps):**
  - `.pine` files and `scripts/` automation directories slipped outside default AST extension/path filters, leaving real defects invisible.
  - Raw `1.5 MB` CoT transcripts exceeded single-prompt budgets or truncated tail conclusions where the decisive bug existed (`L1155` in the test trace).
  - Re-scans on the same line either dropped enriched Pass-2 evidence or duplicated card entries instead of merging in place.
  - Implicit-spec heuristics fired false positives on clean utility modules that lacked explicit standalone spec docs.
- **Tracked Closure References:** Semantica/commit hardening trail `02ac5345`, `4f37d8a5`, and `7a2424b5` anchored the permanent fixes into shared `@fac/brain-core` (`async_sqlite_lock.ts`) and both reactive/proactive CLIs.

## 2. Before-vs-After Architectural Schematic (`<=76` cols)

```text
BEFORE (TOY-SCALE ASSUMPTIONS -> 67% SWARM CRASH + :8090 ABORTS)
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ N=6 Swarm (3 fasb+3 fisb) │──►│ DB Open -> journal_mode=WAL -> quick_chk │
│  (4/6 crash: SQLITE_BUSY) │   │  busy_timeout=0ms default (67% FAIL!)    │
└───────────────────────────┘   └──────────────────────────────────────────┘
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ 12-Q Batch -> :8090       │──►│ Hard 4.5s timeout << ~9.7s batch latency │
│ 1.5 MB CoT / .pine file   │   │ Tail truncated -> L1155 bug missed!      │
└───────────────────────────┘   └──────────────────────────────────────────┘

AFTER (operator SCALE-HARDENED SUBSTRATE -> 0% CRASH, 21/21 PASS)
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ AsyncSqliteLock FIFO      │──►│ 1. PRAGMA busy_timeout = 15000 FIRST     │
│ + setTimeout exp backoff  │   │ 2. journal_mode=WAL (if not wal)         │
│ (12 retries, 25..400ms)   │   │ 3. PRAGMA quick_check -> 0% crash rate   │
└───────────────────────────┘   └──────────────────────────────────────────┘
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ :8090 Batch Client        │──►│ 20s timeout | conc=2 | 5x retry          │
│ (adaptive half-split!)    │   │ 12Q->6Q+6Q on transient stall (21/21!)   │
├───────────────────────────┤   ├──────────────────────────────────────────┤
│ Polyglot + 800 KB Slicer  │──►│ .pine/scripts/ + virtual #lines= slices  │
│ Same-line in-place dedup  │   │ Full L1155 cited | implicit-spec FP guard│
└───────────────────────────┘   └──────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why did `N=6` concurrent swarm runs crash `67%` of the time even though WAL mode was enabled?** Because SQLite does not persist `busy_timeout` inside the database file—it is a per-connection runtime pragma initialized to `0ms`. Calling `PRAGMA journal_mode = WAL;` or `PRAGMA quick_check;` first attempts to acquire a lock with zero patience, crashing instantly whenever another writer holds a transient transaction.
2. **Why did `:8090` judge calls fail under real load despite passing in single-file demos?** Because single-file demos sent small sequential payloads with minimal queueing. Under 244-file / `N=6` swarm throughput, 12-question batched calls hit `~9.7s` latency, colliding straight into an arbitrary `4.5s` timeout tuned for single-question health pings.
3. **Why did `1.5 MB` CoT transcripts lose late-session defects like `L1155`?** Because naive string slicing truncated from the tail or dropped line coordinates, destroying both semantic context and exact line traceability.
4. **Why did `.pine` and `scripts/` defects evade detection?** Because file discovery carried narrow TS/Py defaults instead of reflecting the real polyglot workspace topology (`244` files).
5. **Why did greenfield tests fail to catch any of H1–H7?** Because toy 2-bug fixtures operate in the *zero-contention, tiny-payload, homogeneous-language* corner of the state space where concurrency locks, batch queues, transcript pagination, and dedup reconciliation are never stressed.

**`impulse_root`:** Extrapolating single-threaded, 2-file, sub-second demo greens directly to multi-agent production workloads—treating timeouts as magic constants (`4.5s`) and database pragmas as declarative config rather than ordered connection state transitions.

## 4. The Permanent Architectural & Mechanical Cure

The fixes were promoted into shared infrastructure rather than patched locally inside one script:

1. **`@fac/brain-core` Async SQLite Lock ([async_sqlite_lock.ts:13-147](file://$FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/async_sqlite_lock.ts#L13-L147)):**
   - Defines `SQLITE_BUSY_TIMEOUT_MS = 15_000`, `SQLITE_ASYNC_MAX_RETRIES = 12`, `SQLITE_BASE_BACKOFF_MS = 25`, `SQLITE_MAX_BACKOFF_MS = 400`.
   - **`openAsyncWalDatabase`** enforces the strict invariant: execute `PRAGMA busy_timeout = 15000;` **FIRST** immediately after `new Database(dbPath)`—before inspecting `PRAGMA journal_mode;`, switching to `WAL`, or running `PRAGMA quick_check;`.
   - **`AsyncSqliteLock`** pairs an in-process FIFO promise queue (`Map<string, Promise<unknown>>`) with non-blocking `setTimeout` exponential backoff (`Math.pow(1.6, attempt)` + jitter) across cross-process `SQLITE_BUSY`/`SQLITE_LOCKED` faults—**zero `Bun.sleepSync` blocking** (`[[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]]`). Exhausting retries fails closed with `SqliteLockContentionError` (`SQLITE_LOCK_CONTENTION_EXCEEDED`).
2. **`:8090` Adaptive Batch Transport (`H1`):**
   - Raised batch request timeout from `4.5s` to `20s` (above `2×` observed `~9.7s` p95 batch duration).
   - Bounded concurrent `:8090` fan-out to `concurrency=2` to prevent thundering-herd queueing against `gemini-decision-2`.
   - Added `5×` retry with adaptive half-batch splitting (`12` Qs → `6 + 6` → `3 + 3` if a batch times out or returns transient congestion), ensuring partial progress never collapses the whole scan.
3. **Polyglot Indexing & `800 KB` Virtual `#lines=` Slicing (`H3–H7`):**
   - Expanded scanner scope to cover `.pine` indicators and `scripts/` operational tooling alongside TS/Py sources.
   - Partitioned `1.5 MB` CoT transcripts into `800 KB` virtual windows preserving exact original `#lines=<start>-<end>` offsets so downstream cards cite original file line coordinates verbatim (e.g., `L1155`).
   - Enforced same-line in-place deduplication/enrichment (`[[fas-ax-12-two-pass-five-artifact-conservation-law]]`) so Pass-2 evidence upgrades existing cards rather than cloning duplicates or overwriting richer fields.
   - Added implicit-spec false-positive guarding so modules without standalone formal specs are judged by structural contract health rather than spurious missing-doc vetoes.

## 5. Measured Verification Receipts & Anti-Regression Tests

| Axis / Cliff | Pre-Hardening Baseline | Post-Hardening Measured Result |
| :--- | :--- | :--- |
| `H1` `:8090` 12-Q batch (`~9.7s` p95) | Aborted at `4.5s` wall timeout | **`21/21` pass, `10/10` recall** (`20s` timeout, `conc=2`, `5×` retry + half-split) |
| `H2` `N=6` concurrent SQLite WAL writers | **`67%` crash rate** (`SQLITE_BUSY`) | **`0%` crash rate** (`PRAGMA busy_timeout=15000` FIRST + `AsyncSqliteLock`) |
| `H3` Polyglot `.pine` / `scripts/` coverage | Blind spots outside TS/Py defaults | Included across `244`-file / `6.7 MB` operator corpus |
| `H4` `1.5 MB` CoT transcript windowing | Tail truncation / lost line coords | `800 KB` virtual `#lines=` slicing; **`21/21` citing exact `L1155`** |
| `H5–H7` Dedup & implicit-spec FP guard | Duplicate cards / noisy doc-less FPs | Same-line in-place merge + FP suppression (`02ac5345`, `4f37d8a5`, `7a2424b5`) |

- **Anti-Regression Rule Baked Into Stack:** Never certify a CLI, database store, or judge client until it executes against (a) multi-language real-repo byte mass (`>5 MB`), (b) concurrent writer contention (`N>=6`), and (c) oversized transcripts exceeding a single window.

## 6. Cross-Domain / Permanent Consciousness Lesson

**A 2-bug greenfield demo measures only whether the happy path compiles—never whether the physics hold at scale.** Concurrency, queueing latency, serialization order, and memory pagination are *phase-transition phenomena*: below the threshold (`N=1`, `2` files, `10 KB`), broken ordering (`journal_mode` before `busy_timeout`) and suicidal timeouts (`4.5s` on a `9.7s` batch) appear completely green. Every production system must be deliberately driven across its **real contention, real size, and real heterogeneity thresholds**—and every fix (`AsyncSqliteLock`, adaptive half-batch splitting, virtual `#lines=` slicing) belongs in the shared substrate so child tools inherit scale immunity automatically.

## 7. Governing Axioms, Systems & Verified Links

- **Governing Axioms:** [[fas-ax-12-two-pass-five-artifact-conservation-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]]
- **Systems & Substrates:** [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]]
- **Related Episodes & Provenance:** [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[src-fas-04-fac-brain-core-event-driven]], [[src-fas-05-fasb-fisb-v22-system-brains]]
