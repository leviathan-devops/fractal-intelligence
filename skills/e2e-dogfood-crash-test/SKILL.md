---
name: e2e-dogfood-crash-test
description: Mandatory default E2E dogfood crash-testing modus across Antigravity, OMP, DeepSeek, and self-hosted agents. Replaces unit tests and synthetic mocks with live runtime, real consumer surface, adversarial fault, process-mtime reload, and out-of-band persistence verification before any completion claim.
---

# E2E Dogfood Crash-Testing — Default Verification Modus

> **Operator Law (HARD BAN ON UNIT TESTING — PBT + DOGFOOD + RUNTIME CRASH-TESTING ONLY):** Unit tests (`bun test`, `pytest` unit mocks, static example fixtures, `--dry-run`) are **PERMANENTLY BANNED** everywhere (`FATE_UNIT_TEST_SUBSTITUTION_REFUSED`, `-Infinity`). NEVER write or cite unit tests as verification. **PBT (`mpse-pbt-kernel` / `~/.local/bin/pbt`) + LIVE E2E DOGFOODING + RUNTIME CRASH-TESTING INSIDE `bwrap` CONTAINERS** is the ONLY legal verification pipeline.

## The Mandatory PBT + 7 Crash-Test Gates (Run All Applicable — Leave ZERO Open Gaps)

> **Live PBT + Dogfood Rhythm:** Edit -> declare/update universal mathematical invariants + fault-injected mutation probes in `testing/pbt/*.pbt.ts` -> run `~/.local/bin/pbt run` + `pbt verify-receipt` (`0` counterexamples, `100%` mutants killed, FTA `Var > 0` anti-generator-cosplay) -> immediately drive the real consumer entrypoint inside `bwrap` (`fate run`) on real multi-file / real-data workloads (zero 1-file toy fixtures, zero `seedCount=0` blasts) -> verify PID `lstart >= mtime` -> fire negative/restart crash probes -> read out-of-band DB/pixel proof -> fix live defect -> repeat.

0. **Property-Based Testing Kernel Gate (`mpse-pbt-kernel` / `~/.local/bin/pbt` — Replaces ALL Unit Tests):**
   - Express every invariant as a universal property (`∀ x`: round-trip, idempotence, hard bounds/`-Infinity` veto dominance, differential oracle equivalence, stateful command sequence) inside `<repo>/testing/pbt/*.pbt.ts` (or Hypothesis in Python) with **scale-stratified generators (`L0..L3`)**, **automatic counterexample shrinking**, **replay-first `fixtures/regressions/` witness lock**, **FTA `StratifiedTensor` `Var > 0` anti-generator-cosplay**, and **mandatory fault-injected `mutationProbes` (`mutantsCaught == 100%`)**.
   - Execute `~/.local/bin/pbt run --spec <SPEC> --suite <SUITE> --out <RECEIPT>` and out-of-band `pbt verify-receipt --receipt <RECEIPT>` (`chainValid == true`, `overallVerdict == PASS`, `totalCounterexamples == 0`, `totalContradictions == 0`). Zero static unit tests.

1. **Real Consumer Entrypoint (Never Bypass the Caller):**
   - Drive the **actual surface the operator uses**: real Discord `#testing` (`1585370614649196685`) post, real `omp --mode acp` / `agy acp --stdio` session, real HTTP/Unix socket bridge, real CLI wrapper (`env -i` clean shell test), real systemd daemon.
   - If you modified an agent profile (`SYSTEM.md`, `mcp.json`, `config.yml`), run an **isolated `--no-session` real model turn** against the live model endpoint proving the model itself natively calls the new tool/contract — never stop at probing the MCP server directly.

2. **Live Process Reload & Mtime Parity Check:**
   - Whenever you edit a prompt, config, hook, or service unit, check `ps -eo pid,lstart,args` on the running process against the edited file's mtime (`stat`).
   - If the live PID booted **before** your edit, wait for active slot idle (e.g. `:18081/slots` `is_processing == false`) and recycle cleanly (`--resume` / `systemctl --user restart`) so the running memory actually matches disk.

3. **Adversarial & Negative Control Crash Probes:**
   - **Failure / Rejection control:** Inject an explicitly forbidden input (`acp.run` in self-contained mode, unauth `--tier medium`, injected `sk-ant-...` secret string, Hop-2/Hop-3 cross-bot reply) and verify the guard **rejects/scrubs fail-closed** with the exact named token.
   - **Restart survival:** Restart the daemon while work/state exists (`KillMode=process`, WAL SQLite, `bootBackfill` watermark) and verify zero mid-flight kills, zero stale message resurrections, and `systemctl --user is-active == active`.

4. **Out-of-Band Persistence & Side-Effect Proof:**
   - Never trust an API `200` alone. Independently verify the real downstream state: SQLite `resolved_at NOT NULL` / FTS5 hits `> 0`, Brain-1 TDAI `accepted_ids`, Brain-3 Threads mirror file, or actual Discord `message_id`.
   - For ANY visual artifact (PNG, chart, video keyframe, UI screenshot), inspect the rendered pixels **natively via `read_file`** in the active session.

5. **Host Footprint & Cleanliness Check:**
   - Verify live `MainPID` `VmRSS` / `VmSwap` (`/proc/<pid>/status`), GPU VRAM (`nvidia-smi`), and `0` leaked zombie processes/temp fixtures after the test.

6. **Zero-Gap Signoff Rule:**
   - Never reply "done" while leaving an untested half ("I tested the MCP, not the model" or "staged on disk, not loaded in live PID"). Either execute the live E2E test right now or explicitly report the exact blocker preventing execution.

7. **Event-Driven Liveness & Anti-Brittle Architecture Check:**
   - Verify active streaming work (ACP/MCP/CLI NDJSON pipes) is governed by **activity-reset idle watchdogs** (`IdleHeartbeatWatchdog` / `PyStreamWatchdog`) rather than fixed wall-clock timeouts that kill healthy slow runs; verify a silent-stalled child trips the idle watchdog cleanly (`STREAM_IDLE_STALL_DETECTED`).
   - Confirm `0` event-loop-blocking `Bun.sleepSync` / busy-poll loops, `0` stdout brace-scraping (`parseLooseJson`) or XML regex scraping, `0` regex-as-intelligence classifiers (`FIC-AX-04`), and `0` stale hard-copied sibling packages (`ARCH_BRITTLE_DESIGN_VETO`).

## Companion Skills & Anti-Bypass Vetoes

- **Live Meta-Observation:** Pair with `/runtime-grade` (`M0–M7` Mode S simulated-host & Mode H live-host observation) to separate mechanical hook firings from prose mentions verbatim.
- **3-Bucket Proof Classification:** Pair with `/runtime-proof-classification` (`RUNTIME-PROVEN` / `EXERCISED-EMPTY` / `TEST-PROVEN-ONLY` = `NON_EVIDENCE`) backed by `pbt1:` (`mpse-pbt-kernel`) and live SQLite row counts.
- **Active Anti-Bypass Vetoes (Hard Fail in `fate run` v4.5, `30/30 F01..F30`, `TR-01..TR-20`):**
  - `FATE_TOY_TARGET_SUBSTITUTION`: Rejects 1-file toy fixtures or synthetic scratch targets instead of real multi-file `--real-data` workloads.
  - `FATE_EMPTY_SEED_BLAST_THEATER`: Rejects `seedCount=0` / empty-seed blast or audit runs.
  - `FATE_SILO_ONLY_NO_CROSS_STACK_HANDOFF`: Rejects isolated single-module checks that skip the cross-stack consumer handoff.
  - `FATE_UNIT_TEST_SUBSTITUTION_REFUSED`: Rejects unit tests, mocks, and `--dry-run` everywhere.
