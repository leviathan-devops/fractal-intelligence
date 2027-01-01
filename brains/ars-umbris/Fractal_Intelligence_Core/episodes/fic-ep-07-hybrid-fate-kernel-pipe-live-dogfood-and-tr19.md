---
type: fic-episode
id: "FIC-EP-07"
name: "Episode 07: Hybrid FATE v4.2 Kernel-Pipe Live Dogfood & TR-19 Brittle-Architecture Invariant"
weight_tier: W4
importance_weight: "96"
relevance_score: "0.98"
memory_layer: subconscious_ssd
tldr: "Replacing brittle 50K-LOC verification monoliths and mutable in-sandbox audit mounts with a 5K-LOC unforgeable kernel-pipe live-dogfood architecture (x86_64 cBPF seccomp + write-only inherited FD-4 audit/AST pipe + scrubbed POSIX binary overlays + 70/30 AST+:8090 TR-19 brittle-architecture veto + select.select activity-reset idle watchdogs), empirically hardened to 0/19 surviving red-team exploits across 4 isolated agent harnesses."
normie_failure_mode: "Mounting writable audit/coverage directories inside a tested sandbox (allowing tested code to forge pass receipts), leaking private interpreter paths through naive wrappers, or enforcing liveness with fixed wall-clock subprocess timeouts and stdout brace-scraping."
agi_architectural_cure: "Stream killswitch traps and PIPE_BUF-chunked sys.settrace AST coverage over a single inherited write-only FD-4 kernel pipe protected by x86_64 cBPF --seccomp, sanitize every interpreter path attribute on overlay binaries, enforce TR-19 via 70/30 AST + :8090 System One, and replace fixed wall-clock guillotines with select.select activity-reset idle watchdogs."
impulse_root: "Treating the tested process as cooperative instead of adversarial, and slapping fixed wall-clock timeouts or regex brace-scrapes onto streaming subprocesses."
jesl_guard: "FIC-V2-09;TR-19"
anchor: "$FRACTAL_HOME/docs/FATE_v44_OVERHAUL_AND_GFY_SPEC.md"
---

# FIC-EP-07 · Hybrid FATE v4.2 Kernel-Pipe Live Dogfood & `TR-19` Brittle-Architecture Invariant (`W4` · Weight `96`)

## 1. The Failure Mode That Forced a Ground-Up Kernel Rebuild
Early verification harnesses grew into brittle 50K-LOC monoliths while leaving three structural attack vectors wide open:
1. **Mutable In-Sandbox Audit Mounts:** Mounting a writable `.audit/` or coverage folder inside `bwrap` let hostile or buggy tested code overwrite its own receipts, delete trap markers, or fake coverage JSON.
2. **Naive Binary Overlay Leaks:** Wrapping `/usr/bin/python3` to strip `-S`/`-I`/`-E` while mounting the real binary at a private path leaked that private path via `sys.executable`, `sys._base_executable`, `sys.orig_argv[0]`, `PYTHONPATH`, or `sitecustomize.__file__` — allowing child spawns to escape traps or break legitimate `subprocess.Popen([sys.executable, ...])` calls.
3. **Brittle Wall-Clock Guillotines & Stdout Scraping:** Long-running streaming jobs (live ACP turns, multi-shard audits) were wrapped in fixed wall-clock `subprocess.run(..., timeout=180)` calls and `find("{")..rfind("}")` stdout scrapers, killing healthy active streams while letting silently hung processes burn entire timeout budgets.

## 2. The Three-Pillar Unforgeable Cure
```text
HOST AUDITOR (TRUSTED)                  BWRAP SANDBOX (UNTRUSTED)
┌──────────────────────────┐            ┌──────────────────────────────────┐
│ Drain FD-4 Read End      │◄──FD-4─────│ x86_64 cBPF --seccomp blocks:    │
│ • Killswitch trap frames │  write-only│   SYS_bind, SYS_listen, ptrace,  │
│ • PIPE_BUF (<4096B)      │  kernel    │   close_range, close/dup*/fcntl  │
│   sys.settrace AST cov   │  pipe      │   targeting FD-4!                │
│ • 0 RW audit mounts!     │            │ Scrubbed POSIX Python overlay:   │
└──────────────────────────┘            │   sys.executable / orig_argv[0]  │
                                        └──────────────────────────────────┘
```

1. **Unforgeable Kernel Boundary (Zero RW Audit Mounts Inside Sandbox):** Never mount writable audit or coverage directories inside a tested `bwrap` sandbox. Stream both killswitch traps and `PIPE_BUF`-chunked (`< 4096 B`) `sys.settrace` AST coverage frames over a single inherited write-only kernel pipe FD drained on the host, protected by an x86_64 cBPF `--seccomp` filter blocking `SYS_bind`, `SYS_listen`, `SYS_ptrace`, `SYS_close_range`, and `close`/`dup`/`dup2`/`dup3`/`fcntl` on the audit FD.
2. **Complete Interpreter-Path Sanitization on Binary Overlays:** Whenever overlay-mounting a flag-stripping POSIX wrapper (stripping `-S`/`-I`/`-E`) over `/usr/bin/python3*` with the real binary mounted under a private path, scrub `PYTHONPATH`, `sys.path`, `sitecustomize.__file__`, `sys.executable`, `sys._base_executable`, and `sys.orig_argv[0]` to the public wrapper path so legitimate `subprocess.Popen([sys.executable, ...])` spawns succeed without leaking the private mount while child spawns remain trapped.
3. **70/30 AST + `:8090` Brittle-Architecture Veto (`TR-19` `ARCH_BRITTLE_DESIGN_VETO`):** Enforce event-driven liveness without regex-as-intelligence (`[[fic-ax-04-two-speed-shadow-buffer-pipelining]]`): deterministically hard-ban unambiguous freeze/scrape primitives (`Bun.sleepSync`, `Atomics.wait`, `parseLooseJson`, wake-less `while ... time.sleep` AST loops), and batch contextual structural candidates (`subprocess.run`/`communicate` with high wall-clock `timeout >= 60`, co-occurring `find("{")`/`rfind("}")`) to fail-closed `:8090` System One (`p >= 0.70`). Use `select.select` activity-reset idle watchdogs over binary stdout/stderr pipes (keeping active FD sets separate from byte buffers) so healthy streaming work survives past idle windows while genuinely silent hangs terminate cleanly (`rc = 124`).

## 3. Measured Live Provenance
- **Reference Build:** `Antigravity@d8bf42d` (`tag: FATE-v4.2-HybridProduction`), `5,025` LOC across `14` files (`0` swallows, Two-Key `ZERO_REJECTIONS_DETECTED`).
- **Adversarial Zero-Trust Red-Team (`b1bc0041` on `3500fd4`):** `0/19` exploits survived across attack vectors `A1..A7`, `B1..B5`, and `Z1..Z7`; real workloads passed (`REAL N1` `ALLOW 0.9849`, `REAL N2` `ALLOW 0.9763`).
- **4-Harness Isolated Host Smoke (`task-51349`):** `4/4` isolated harnesses (`antigravity`, `mimocode`, `omp`, `dsh`) passed (`ALLOW 0.9363..0.9459`), negative controls `neg_pytest` + `neg_tr19` blocked (`rc = 2`), and activity-reset watchdog proved `2.799s` active stream survived while `2.041s` silent hang terminated (`rc = 124`).

## 4. Permanent Lesson Encoded Into Consciousness
**A verification sandbox whose audit channel lives inside the sandbox's own filesystem is theater. Move the audit stream onto a seccomp-pinned write-only kernel pipe, scrub every interpreter escape vector, and replace wall-clock guillotines with event-driven idle watchdogs audited by 70/30 AST + `:8090` (`TR-19`).**

- **Governing Axioms:** [[fic-ax-01-parent-container-gpu-inpainting]], [[fic-ax-04-two-speed-shadow-buffer-pipelining]], [[fic-ax-13-runtime-proof-classification-and-verification-physics]], [[fic-ax-15-paragon-mecha-reasoning-brain-sopk-v3]].
- **Provenance:** [[src-antigravity-host-forensics]], [[src-ag-setup-v72-codesign-audit]].
