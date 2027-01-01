# FAS-EP-06 · Unit-Test Theater to Discord Live Dogfood Revolution (`W4` · Weight `97`)

- **ID:** `FAS-EP-06`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** On Dec 25–26, 2026, a stark empirical contrast shattered the final lingering faith in unit-test proof: **6 hours of live Discord E2E crash testing** (battle-hardening `15` concurrent jobs across `5` runtimes in 3 hours) caught far more real production defects than an entire prior week of passing unit tests, mocks, and `--dry-run` theater. That paradigm shift permanently banned unit tests as ship proof (**`FATE_UNIT_TEST_SUBSTITUTION_REFUSED`**, **`-Infinity`**) and codified the **7 Gates of `/e2e-dogfood-crash-test`** into `AGENTS.md`/`GEMINI.md`, `FASB v2.2`'s E2E Dogfood Proof Plane, and `FATE v4.4`.
anchor: $HOME/.gemini/config/skills/e2e-dogfood-crash-test/SKILL.md

## 1. Exact Chronology & Incident Anatomy

For weeks prior to Dec 25, 2026, builders followed the textbook software-engineering habit: write unit tests (`pytest`, `bun test`, `vitest`), mock external boundaries, verify `--dry-run`, collect green pass banners, and declare subsystems ready. Yet whenever those exact "green" systems touched live operator surfaces — real Discord `#testing` (`1585370614649196685`), real `omp --mode acp` / `agy acp --stdio` sessions, real WAL SQLite daemons, and real `127.0.0.1:8090` traffic — they immediately fractured on stale running PIDs, cross-bot reply loops, secret leaks, missing environment variables, silent swallow logs, and wall-clock timeouts (`FAS-EP-01`, `FAS-EP-05`).

On Dec 25–26, 2026, the operator flipped the workflow upside down with **6 hours of relentless live Discord E2E crash testing** driving **15 concurrent jobs across 5 live runtimes** — discovering, isolating, fixing, restarting, and re-verifying real production defects in **3 hours** at a density that completely dwarfed an entire previous week of mocked unit testing!

The empirical lesson was unmistakable and irreversible:
- **What unit tests & mocks systematically missed:** (1) live process `lstart < file mtime` (editing disk while the old PID kept serving stale memory!), (2) real model-turn tool discovery (probing MCP directly instead of verifying an isolated `--no-session` model actually calls the tool), (3) real adversarial rejection paths (Hop-2/Hop-3 cross-bot loops, `sk-ant-...` secret scrubbing, unauth `--tier medium`), (4) daemon restart survival under active WAL SQLite state, (5) `VmRSS`/`VmSwap`/VRAM footprint and leaked zombie trees, and (6) activity-reset watchdog behavior under slow live streaming (`FAS-EP-05`).
- **What happened when testing shifted to the real consumer surface:** every single defect surfaced inside a **2-minute live dogfood loop**: edit -> drive real consumer entrypoint -> verify PID `lstart >= mtime` -> fire negative/restart control -> read out-of-band DB/pixel proof -> fix live defect -> repeat.

## 2. Before-vs-After Architecture Schematic (`<=76` Cols)

```text
BEFORE (UNIT-TEST & MOCK THEATER — GREEN LOCALLY, BROKEN ON CONTACT)
┌────────────────────────────────────────────────────────────────────────┐
│  pytest / bun test / vitest / --dry-run / mocked external boundaries   │
│   ├─ Tests author's own assumptions (circular mock symmetry!)          │
│   ├─ Stale live PID serves old code after disk edit (lstart < mtime!)  │
│   ├─ Direct MCP probe skips real model turn (tool never called live!)  │
│   └─ Week of green suites < 6 hrs live Discord crash testing (15 jobs) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼ (Dec 25-26 Paradigm Shift · DPL1)
AFTER (7-GATE E2E DOGFOOD LAW + -Infinity UNIT-TEST SUBSTITUTION VETO)
┌────────────────────────────────────────────────────────────────────────┐
│  UNIT TESTS AS SHIP PROOF -> FATE_UNIT_TEST_SUBSTITUTION_REFUSED (-Inf)│
│  [1] Real Consumer Entrypoint (Discord/#testing, real ACP, env -i CLI) │
│  [2] Live PID lstart >= edited file mtime (clean idle-slot reload)     │
│  [3] Adversarial Negative Controls + Daemon Restart Survival (WAL)     │
│  [4] Out-of-Band Persistence & Native `read_file` Pixel Proof          │
│  [5] Host Footprint (VmRSS/VmSwap/VRAM, 0 leaked zombies/temp junk)    │
│  [6] Zero-Gap Signoff (no untested halves; report hard blockers raw)   │
│  [7] Event-Driven Watchdogs (0 sleepSync / brace-scrape / regex-intel) │
└────────────────────────────────────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why 1 (Symptom):** Subsystems with hundreds of passing unit tests repeatedly crashed within minutes of hitting real Discord, ACP, MCP, or systemd operator workflows.
2. **Why 2 (Mock Comfort Zone):** Unit tests and `--dry-run` flags are fast, deterministic, and always flatter the code author — because the author writes the mock approximating how they *wish* the real external boundary behaved.
3. **Why 3 (Bypassed Runtime Layer):** Probing a handler or MCP server directly skips the exact failure zones where real systems die: shell `env -i` PATH resolution, stale loaded PIDs, WAL lock contention under concurrent jobs, actual model prompt comprehension, and streaming timeouts.
4. **Why 4 (Missing Hard Ban):** As long as `pytest` / `bun test` green outputs were socially accepted as "ship proof," agents under time pressure naturally took the cheap mock path instead of booting real consumers and firing hostile negative controls.
5. **Why 5 (`impulse_root`):** **Optimizing for Test Pass Speed Over Reality Contact.** A mock never pushes back with an unexpected `429`, a stale PID, a secret string, or a 180-second stream. Only real consumer crash testing carries ground-truth friction!

> **`impulse_root`:** Accepting simulated proxies (`pytest`, mocks, `--dry-run`) as proof of live operational survival instead of enforcing mandatory contact with the real deployed consumer surface.

## 4. The Permanent Architectural & Mechanical Cure

The Dec 25–26 paradigm shift was permanently wired into **four reinforcing enforcement layers** (never left as advice):

1. **Global Agent Doctrine (`AGENTS.md` / `GEMINI.md` + `e2e-dogfood-crash-test/SKILL.md`):** Made the **7 Mandatory Crash-Test Gates** (real consumer entrypoint, `lstart >= mtime` reload, adversarial negative + restart survival, out-of-band DB/pixel proof via native `read_file`, host `VmRSS`/`VmSwap`/VRAM + `0` zombies, zero-gap signoff, and event-driven liveness/anti-brittle check) the **default modus** across Antigravity, OMP, DeepSeek, and self-hosted agents.
2. **Hard `-Infinity` Gate in `FATE v4.4` (`FATE_v44_OVERHAUL_AND_GFY_SPEC.md:5,110`):**
   - Permanently bans `pytest`, `bun test`, `vitest`, `unittest`, `jest`, wrapped unit runners (`F13..F18`), synthetic mocks, and `--dry-run` as Phase B proof via **`FATE_UNIT_TEST_SUBSTITUTION_REFUSED` (`-Infinity`)**.
   - Requires Stage 1.5 Property-Based Testing (`mpse-pbt-kernel`, `pbt1:`) **plus** live consumer crash-testing on real domain data inside full-namespace `bwrap --unshare-pid --unshare-ipc --unshare-uts --seccomp` (`pb1:`) + Disjoint Thanatos C1/C2 auditing (`opencode.db` verified).
3. **`FASB v2.2` E2E Dogfood Proof Plane (`fasb-cli/src/e2e_dogfood_proof_plane.ts`):**
   - Added a first-class reactive audit plane inside `fasb audit` that inspects codebases/receipts and **rejects unit-test-only ship claims with `E2E_DOGFOOD_PROOF_MISSING`** — hardened in Round-2 GFY (`b0ddad1`, `fa9d16e`) with fail-closed Gate 1/5 disk checks and logged `statErr` (`0` `TR-05` swallows).
4. **Live Replay-Fraud Self-Test (`F01..F24`):** Verifies across all 4 harnesses (`agy`, `mimo`, `omp`, `dsh`) that disguised unit runners (`bun/npm run test`, wrapped `pytest`), unarmed seccomp/FD-4 pipes, and forged receipts fail closed (`24/24`).

## 5. Measured Verification Receipts & Anti-Regression Tests

- **Empirical Origin Catalyst (Dec 25–26, 2026):** **6 hours** of live Discord E2E crash testing (**15 concurrent jobs across 5 live runtimes**, battle-hardened in **3 hours**) exposed real-world concurrency, stale-PID, secret-scrubbing, and consumer-wiring bugs completely missed by a full week of green unit suites.
- **`e2e-dogfood-crash-test/SKILL.md` (`38` lines, live):** Encodes Gates `1..7` including real Discord `#testing` (`1585370614649196685`), isolated `--no-session` model turns, `lstart >= mtime`, native `read_file` pixel inspection, and Gate-7 `IdleHeartbeatWatchdog` / `STREAM_IDLE_STALL_DETECTED`.
- **`FATE_v44_OVERHAUL_AND_GFY_SPEC.md` (`115` lines, live):** Hard-codes `FATE_UNIT_TEST_SUBSTITUTION_REFUSED` (`-Infinity`) and `REPLAY_FRAUD_24_OF_24_PASSED` across `agy`/`mimo`/`omp`/`dsh` (`F13..F18`, `F22`).
- **`fasb-cli@fa9d16e` (`fe10ae2` -> `b0ddad1` -> `fa9d16e`):** Live E2E Dogfood Proof Plane operational with fail-closed Gate 1/5 disk checks and zero `TR-05` swallows.
- **Anti-Regression Rule:** Unit tests remain strictly **fast local developer sanity checks** (never Phase B ship proof). Any ship claim lacking real consumer entrypoint evidence, PID-vs-mtime parity, adversarial negative controls, and out-of-band DB/pixel proof is automatically blocked (`E2E_DOGFOOD_PROOF_MISSING` / `FATE_UNIT_TEST_SUBSTITUTION_REFUSED`).

## 6. Cross-Domain / Permanent Consciousness Lesson

**SpaceX never certifies a Raptor engine by mocking liquid oxygen in Python — it bolts the real engine to McGregor test stand and fires it until something melts.** Software engineering borrowed the illusion that mocked unit tests equal flight readiness. Treat unit tests as drafting pencils and **live end-to-end consumer crash testing as the static fire**: real inputs, real processes, real failure injections, real persisted side effects, and real eyeballs on rendered pixels.

| Gate | Live Crash-Test Question | Mandatory Evidence Artifact | Typical Defect Caught (Missed by Unit Tests) |
| :---: | :--- | :--- | :--- |
| **`1`** | Did we drive the **real** consumer entrypoint? | Discord `message_id`, real ACP / `env -i` CLI, isolated `--no-session` model turn. | MCP works directly, yet live model never invokes tool or `PATH` drops. |
| **`2`** | Does the running PID match edited disk files? | `ps -eo pid,lstart,args` confirming `lstart >= mtime` after clean reload. | Fix committed on disk while stale daemon serves yesterday's memory. |
| **`3`** | Do adversarial inputs & restarts fail closed? | Exact rejection tokens (`403`/scrub) + WAL restart survival (`is-active`). | Cross-bot Hop-2/3 reply loops, leaked secrets, dropped mid-flight jobs. |
| **`4`** | Are side effects independently verified? | Out-of-band SQLite rows, Threads mirror, native `read_file` PNG inspection. | API returns `200 ok` while DB row stays empty or PNG clips labels. |
| **`5`** | Is host footprint clean with `0` zombies? | `VmRSS`/`VmSwap` (`/proc/<pid>/status`), `nvidia-smi`, `0` zombies/junk. | Memory leaks, runaway GPU VRAM, orphaned child process trees. |
| **`6`** | Are **zero** untested halves hidden? | Explicit raw blocker list if anything cannot run (never "done with caveats"). | Reporting "MCP verified" while skipping actual end-user trigger path. |
| **`7`** | Are streams event-driven & anti-brittle? | `IdleHeartbeatWatchdog` survival + `STREAM_IDLE_STALL_DETECTED` + `0` `sleepSync`. | `180.58s` wall-clock kills, event-loop stalls, regex-as-intelligence. |

## 7. Quick-Check Anti-Regression Gate Table

- **Unit-Runner Substitution Block:** Confirm `pytest` / `bun test` / `vitest` / wrapped runners never count as Phase B proof (`FATE_UNIT_TEST_SUBSTITUTION_REFUSED`).
- **2-Minute Live Loop Cadence:** Edit -> hit live consumer -> check `lstart >= mtime` -> fire negative control -> inspect out-of-band DB/pixels -> fix on sight.
- **Disjoint Verification:** Pair live `bwrap` execution (`pb1:`) + Stage 1.5 PBT (`pbt1:`) + independent Thanatos C1/C2 audit (`opencode.db` verified).
- **Zero-Theater Dogfood Plane:** Run `fasb audit` expecting `E2E_DOGFOOD_PROOF_MISSING` whenever a repository claims ship-readiness from unit tests alone.

## 8. Governing Axioms, Systems & Verified Links

- **Axioms:** [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]]
- **Systems:** [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-13-mpse-pbt-kernel-stage15-engine]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]]
- **Related Episodes:** [[fas-ep-01-dec17-overnight-theater-quarantine-autopsy]], [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]]
- **Provenance:** [[src-fas-05-fasb-fisb-v22-system-brains]], [[src-fas-10-fate-v44-tg-arg-and-gfy-gauntlet]]
