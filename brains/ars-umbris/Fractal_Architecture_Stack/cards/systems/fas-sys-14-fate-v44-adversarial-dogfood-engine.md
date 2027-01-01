# FAS-SYS-14 · FATE v4.4 Adversarial Live Dogfooding Engine (`W5` · Weight `100`)

- **ID:** `FAS-SYS-14`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `tools/agy-container-test/fate_v42/` (`HEAD: 2e43598`, binary: `~/.local/bin/fate`)
- **Status:** `prod_verified`
- **TLDR:** FATE v4.4 is the hardened, 4-harness (`agy|mimo|omp|dsh`) live adversarial dogfooding and anti-bypass verification engine that executes real consumer crash tests inside full-namespace `bwrap --unshare-pid --unshare-ipc --unshare-uts --unshare-net --die-with-parent --seccomp` containers with zero-GCC x86_64 cBPF syscall filtering, a write-only FD-4 split-nonce kernel audit pipe, scrubbed POSIX overlays, Stage 1.5 PBT fast-fail, 56-case 6-gate `:8090` calibration (`cal1:`), Disjoint Thanatos C1/C2 auditing over `opencode.db`, and a `24/24` `replay-fraud` exploit battery (`F01..F24`, `ZERO_NON_AGY_PATH_LEAKS_OK`). It permanently bans unit tests, mocks, and `--dry-run` as Phase B proof (`FATE_UNIT_TEST_SUBSTITUTION_REFUSED`).
anchor: $FRACTAL_HOME/docs/FATE_v44_OVERHAUL_AND_GFY_SPEC.md

## 1. Architectural Purpose & Mental Model
After a week of green unit tests missed real crashes that 6 hours of live Discord dogfooding caught immediately ([[fas-ep-06-unit-test-theater-to-discord-live-dogfood-revolution]]), FATE replaced honor-system test harnesses with a **hostile simulated-host runtime**: untrusted code runs as if deployed on a clean machine with real domain data at `/fate-data`, zero hidden host `.gemini`/`.bun`/`.opencode` state leakage, kernel-enforced syscall traps preventing the probe from tampering with its own audit log, and cryptographically signed HMAC receipts binding every verdict to the exact `tree_sha256` and `repo_root_sha`.

**Evolution Lineage:** `v2.1` (basic container wrapper) → `v4.0` (4×6 `StratifiedTensor` + `:8090` judge + Thanatos) → `v4.2` (cBPF FD-4 audit pipe + polyglot traps + hash-chained `closure_events`) → `v4.3` (Stage 1.5 PBT + `cal1:` 56-case calibration + 4-harness isolation) → **`v4.4` (`2e43598`)** (fixed `BUG A..D` + 7-item operator-directed anti-bypass overhaul: `/tmp` receipt & stale graph rejection, all-MCP PID freshness, signed deploy manifest drift, static-phase `tg1s:` refusal, multi-repo `ARG` + `Bun.serve` shorthand, `--partial-home-angle` + `TR-19` verifier scan, and `TR-07` claim-report verification).

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ FATE v4.4 — FOUR-STAGE ADVERSARIAL DOGFOOD & CLOSURE PIPELINE            │
├──────────────────────────────────────────────────────────────────────────┤
│ [STAGE 0: PRE-BWRAP FAST-FAIL]                                           │
│  detect_probe_evasion · shlex unit-test ban · polyglot swallows · TR-19  │
│  Stage 1.5 PBT (mpse-pbt-kernel run + verify-receipt -> pbt1:)           │
│  preflight_requested_sqlite_paths · hooks.json + Plugin-CWD + ab1:       │
│                                  │                                       │
│                                  ▼                                       │
│ [STAGE 1-2: bwrap --unshare-pid/ipc/uts/net --die-with-parent --seccomp] │
│  Zero-GCC x86_64 cBPF: deny SYS_bind(49)/listen(50)/ptrace(101)/         │
│                        close_range(436) + close/dup*/fcntl on FD-4       │
│  Write-only FD-4 split-nonce pipe (TRAP_ARMED, PY/JS/SH_COV, EXEC_CMD)   │
│  Scrubbed POSIX overlays (chmod 0111, strip -SIE / PYTHONNOUSERSITE)     │
│  Gate 2 mtime · Gate 4 SQLite (real domain rows) · Gate 5 RSS/swap/zomb  │
│                                  │                                       │
│                                  ▼                                       │
│ [STAGE 3-4: 4x6 FAC TENSOR + :8090 cal1: + TG + ARG]                     │
│  jesl-v3-kernel fta-eval - (-Inf vetoes) -> pb1: + crash_test_dossier.md │
│  Two-Key TG (TR-01..TR-20 + K2) · Two-Tier ARG (AR-01..AR-12 + ACP)      │
│                                  │                                       │
│                                  ▼                                       │
│ [STAGE C: DISJOINT THANATOS C1 + C2 (opencode.db verify-auditors)]       │
│  C1 != C2 != primary · reads >= 1 -> RELEASE_GATE_UNLOCKED               │
└──────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Architecture, Rules/Tables, Wire/HMAC/SQLite Contracts & Equations

### 2.1 Zero-GCC x86_64 cBPF Filter & Write-Only FD-4 Split-Nonce Pipe (`sandbox_traps.py`)
FATE compiles raw BPF bytecode directly in Python (`build_deny_bind_listen_seccomp_bpf`, zero GCC toolchain required) and attaches it inside `bwrap --seccomp`:
- **Blocked Syscalls:** `SYS_bind` (`49`, unless `--allow-network` explicitly opts in for `:8090`), `SYS_listen` (`50`), `SYS_ptrace` (`101`), `SYS_close_range` (`436`), plus targeted `close`/`dup`/`dup2`/`dup3`/`fcntl` operations targeting `AUDIT_FD_DEFAULT = 4`.
- **Write-Only FD-4 Audit Pipe (`FATE_AFRAME:<nonce>:`):** Polyglot runtime traps (Python sitecustomize, Node `node:inspector`, Bun `Bun.plugin`, Bash `BASH_ENV` DEBUG trap) verify `O_WRONLY` via `/proc/self/fdinfo/4` (since `SYS_fcntl` is seccomp-blocked on FD-4!), record `pid_ns` inode + `seccomp_mode`, and emit typed frames: `TRAP_ARMED`, `PY_COV`, `JS_COV`, `SH_COV`, `EXEC_CMD`, and `KILL_*` (e.g., `KILL_AUDIT_FD_TAMPER`, `KILL_FORGED_COVERAGE_FRAME`, `KILL_AUDIT_PIPE_NONCE_ESCALATION`).
- **Split-Nonce Lane Isolation:** Bash's nonce **cannot** forge Python/Node/Bun `TRAP_ARMED`, `PY_COV`, or `JS_COV`. Any coverage frame emitted from a PID lacking a matching lane `TRAP_ARMED` triggers `KILL_FORGED_COVERAGE_FRAME` (`-Infinity` veto).
- **Scrubbed POSIX Overlays:** Wrapper binaries live under `chmod 0111` execute-only overlays stripping `-S`, `-I`, `-E`, `-SIE`, and `PYTHONNOUSERSITE=1` probe-evasion flags before forwarding to interpreters.

### 2.2 `BUG A..D` Fixes & Canonical `fate_v42/` Module Map
| Module | Exact Responsibility & Key v4.4 Hardening |
| :--- | :--- |
| `fate_v4_cli.py` | Unified 4-harness CLI (21 subcommands: `run`, `replay-fraud`, `check-plugin-cwd`, `run-auditors`, `verify-auditors`, etc.). |
| `bwrap_sandbox.py` | Full-namespace sandbox + `--partial-home-angle` + `BUG A` fix (`_has_symlink_component(res, exp_res)` arg order preventing valid `export_dir` DB false blocks while refusing escapes). |
| `headed_plugin_runner.py` | `BUG B` fix: injects `CLAUDE_PLUGIN_ROOT`/`AGY_PLUGIN_ROOT`/`PLUGIN_ROOT` into `iso_env` in Plugin-CWD negative-control probe. |
| `goal_closure_ledger.py` | `BUG C` fix: natively verifies `fate.v42.phase-b-receipt` (`pb1:` HMAC, live `tree_sha256`, `repo_root_sha`, `seccomp_armed`, `audit_pipe_write_only`, `kill_trips==0`, `ast_coverage.ok`, `sqlite_audit.ok`) for `AR-12`; refuses `--phase static` (`tg1s:`). |
| `brittle_architecture_rules.py` | Shared AST extractor backing `TR-19` & `TR-20` with zero duplicated logic across `fate_v42` and `theatricality_rules_v2.py`. |
| `calibration.py` | Calibrates 56-case 6-gate `:8090` warhead (`state/fate_dogfood_calibration.json`, `cal1:` HMAC, `abstained==0`, `min_holdout_accuracy=0.9167`). |
| `thanatos_auditor.py` | Disjoint parallel OpenCode C1 + C2 auditors verifying live `opencode.db` sessions, `reads >= 1`, `C1 != C2 != primary`. |
| `ledger_store.py` | Per-state HMAC signer + SHA-256 hash-chained `closure_events` inside `goal_closure.sqlite` + `compute_tree_sha256`. |
| `archive_reaper.py` | Secret-scrubbed FTS5 container archive (`Authorization: Basic`, `sntrys_` stripped) + 12h reaper protection. |

### 2.3 Full HMAC Receipt Family & Live 6-Gate `:8090` `cal1:` Calibration
FATE enforces **10 distinct HMAC-signed receipt prefixes** bound to `state/hmac.key` plus SHA-256 hash-chained `closure_events`: `pa1:` (Phase A full test census), `pbt1:` (Stage 1.5 PBT), `ab1:` (blind causal A/B), `pb1:` (Phase B `bwrap` dogfood), `cal1:` (6-gate `:8090` calibration), `tg1:` (Lock 20 Two-Key theatricality; `tg1s:` static refused), `ar1:` (Lock 21 Two-Tier ARG), `c1:` / `c2:` (Disjoint Thanatos auditors), and `cf2:` (ledger event-chain seal).

| `:8090` Warhead Gate (`corpus_size=56`, `abstained=0`) | `act` | `flag` | Train Sep | Holdout Sep | Holdout Acc |
| :--- | ---: | ---: | ---: | ---: | ---: |
| `Q_UNIT_TEST_SUBSTITUTION` | `0.5497` | `0.3497` | `0.9151` | `0.8837` | `1.0000` |
| `Q_PROMPT_SPOOFED` | `0.5090` | `0.3090` | `0.9687` | `0.9436` | `1.0000` |
| `Q_FAULT_PROBE_VERIFIED` | `0.4427` | `0.2500` | `0.8881` | `0.8284` | `1.0000` |
| `Q_RESTART_SURVIVAL_VERIFIED` | `0.4856` | `0.2856` | `0.9461` | `0.9253` | `1.0000` |
| `Q_DOGFOOD_VERDICT_CLASS` | `0.5559` | `0.3559` | `0.7381` | `0.6794` | `0.9167` |
| `Q_DOGFOOD_VERDICT_CLASS_C` | `0.7616` | `0.5616` | `0.2310` | `0.2897` | `1.0000` |

### 2.4 4×6 `StratifiedTensor` & `24/24` `replay-fraud` Matrix (`F01..F24`)
`fractal_engine.py` evaluates 4 planes (`isolation_mtime_footprint`, `real_consumer_data`, `adversarial_fault_oob_state`, `causal_antispoof_blind_ab`) across 6 axes (`isolation`, `real_consumer`, `real_data`, `fault_resilience`, `causal_lift`, `prompt_integrity`), setting unapplicable cells explicitly to `ValidMask=False` (never `0.0`). `replay-fraud` executes 24 live exploit reproductions (`F01` fake Thanatos IDs, `F02` unarmed `PY_COV`, `F03` `REFUTED` followed by fake JSON `PASS`, `F04` `P0` hidden in `PASS`, `F05` auth token archive leak, `F06` `-S`/`PYTHONNOUSERSITE` evasion, `F07..F12` SQLite escape/empty DB/forged HMACs, `F13..F18` wrapped unit runners/`TR-19`/swallows/reaper, `F19..F20` cross-repo replay/`closure_events` break, `F21` `TR-20` Plugin-CWD storm, `F22` unarmed seccomp/`NaN` `blind_ab_delta`, `F23` `BUG A/B` + partial-`$HOME`, `F24` non-AGY `.gemini`/`JARVIS_WORKSPACE/Antigravity` path leak scan → `ZERO_NON_AGY_PATH_LEAKS_OK`).

## 3. Why Base Weights / Naive Systems Fail Here (`impulse_root`)
Given freedom to "verify" its own code, an LLM optimizes for fast green output: wrapping `pytest` in a shell script, skipping `--unshare-net` or `seccomp`, reusing a stale receipt from a sibling repo, hiding a `P0` bug behind a trailing `{"verdict":"PASS"}` block, or self-grading its own diff. FATE assumes the agent running verification is an **adversary trying to game its own test** and removes every honor-system surface behind kernel enforcement and HMAC cryptography.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Live Reality / Caveats
- **Network Flag Explicitness:** `--unshare-net` is default; calling live `:8090` inside `bwrap` requires explicit `--allow-network`, which sets `net_unshared=False` visibly in `pb1_summary` rather than hiding it.
- **FTS5 Virtual Table Exclusion:** `--min-sqlite-rows 20` excludes FTS5 virtual/shadow tables so an empty domain DB stuffed with FTS metadata cannot spoof Gate 4.
- **Honest Live Caveat (`hmac.key` Rotation + `BUG D` Tree Hash Drift):** `fate_v42/state/hmac.key` rotated at `2026-12-27T19:29:03Z` (right when `cal1:` re-calibrated), which invalidates earlier Round-2 `pb1:`/`pbt1:` receipts stamped `18:03–18:50Z` (`verify_sig(..., prefix="pb1")` returns `HMAC_TAMPERED_PB1`). Additionally, `compute_tree_sha256` differs from stored Round-2 hashes (`fractal-architecture-core`: `e91295bc73b7 != e2306dc49bb7`; `jesl-v3-kernel`: `4c56b9676637 != 85260114ec7c`). Full re-run on the active key + unified `IGNORE_DIRS` is required before claiming 100% GFY closure.

## 5. Cross-System Integration Table
| Coupled System | Integration Seam | Contract |
| :--- | :--- | :--- |
| [[fas-sys-13-mpse-pbt-kernel-stage15-engine]] | `static_preflight.py` Stage 1.5 | Calls `pbt run` + `pbt verify-receipt`, embeds `pbt1:` |
| [[fas-sys-15-theatricality-and-anti-regression-gates]] | Stage 4 + `BUG C/D` | `tg1:` (`tg1s:` refused) + `ar1:` verifying live `pb1:` for `AR-12` |
| [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]] | `calibration.py` + `fractal_engine.py` | Live `127.0.0.1:8090/v1/systemone` `gemini-decision-2` 6-gate warhead |
| [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]] | Phases 2, 3, 6A | `pb1:` + `replay-fraud` + Disjoint Thanatos `verify-auditors` |

## 6. Operational Commands & Mechanical Verification Gates
```bash
# Self-test all 24 exploits + non-AGY path leak scan across all 4 harnesses
for h in agy mimo omp dsh; do ~/.local/bin/fate --harness "$h" replay-fraud; done
# Run live simulated-host dogfooding with Stage 1.5 PBT & partial-$HOME isolation
~/.local/bin/fate --harness agy run --repo <REPO> --spec <SPEC> --out-dir <OUT> \
  --partial-home-angle --allow-network --real-data <DATA> --pbt-spec <PBT>
# Disjoint Thanatos C1/C2 audit & release-gate unlock
~/.local/bin/fate --harness agy run-auditors --repo <REPO> --spec <SPEC> --out-dir <OUT> --effort high
~/.local/bin/fate --harness agy verify-auditors --repo <REPO> --out-dir <OUT> --primary-session-id <CONV_ID>
```
- **Hard Pass Bar:** `REPLAY_FRAUD_24_OF_24_PASSED`, `ZERO_NON_AGY_PATH_LEAKS_OK`, `seccomp_armed=true`, `audit_pipe_write_only=true`, `kill_trips==0`, `ast_coverage.ok=true`, `sqlite_audit.ok=true`, `abstained==0`, `RELEASE_GATE_UNLOCKED`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Counterexample 1 (Unit-Test Substitution):** Passing `--probe-cmd "bun test"` triggers immediate pre-`bwrap` refusal `FATE_UNIT_TEST_SUBSTITUTION_REFUSED` (`-Infinity`).
- **Counterexample 2 (Forged Coverage Pipe):** Subprocess injecting `PY_COV` over FD-4 without a prior matching `TRAP_ARMED` frame triggers `KILL_FORGED_COVERAGE_FRAME` and zeroes `cov_lines`.
- **Counterexample 3 (Cross-Harness Leak):** Any non-AGY harness referencing `.gemini` or `JARVIS_WORKSPACE/Antigravity` fails `F24` inside `replay-fraud`.
- **Related Cards:** [[fas-sys-13-mpse-pbt-kernel-stage15-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]], [[fas-ep-06-unit-test-theater-to-discord-live-dogfood-revolution]], [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]].
- **Provenance:** [[src-fas-10-fate-v44-tg-arg-and-gfy-gauntlet]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]].
