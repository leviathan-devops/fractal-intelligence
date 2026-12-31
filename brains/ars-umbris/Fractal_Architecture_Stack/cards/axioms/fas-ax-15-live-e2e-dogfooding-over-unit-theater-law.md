# FAS-AX-15 · Live E2E Dogfooding Over Unit Theater Law (`W5` · Weight `100`)

- **ID:** `FAS-AX-15`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Constitutional Law banning unit tests, mocks, and `--dry-run`-only checks as production or ship proof (`FATE_UNIT_TEST_SUBSTITUTION_REFUSED`, `-Infinity` non-compensatory veto). Every shipped mechanism MUST pass the **7 Mandatory Live Crash-Test Gates** (`/e2e-dogfood-crash-test`): (1) Real Consumer Entrypoint, (2) Live Process Reload & `lstart >= mtime`, (3) Adversarial Negative Controls & Restart Survival, (4) Out-of-Band Persistence & Native Vision (`read_file`, zero image-subagent delegation), (5) Host Footprint & `0` Zombies, (6) Zero-Gap Signoff, and (7) Event-Driven Liveness & Anti-Brittle Architecture.
anchor: $HOME/.gemini/config/skills/e2e-dogfood-crash-test/SKILL.md

## 1. Raw Intuitive Mental Model (Flying the Real Rocket vs. Testing a Bolt in a Drawer)
A week of green mocked unit tests routinely hides a completely broken production system: an unlinked CLI wrapper, a stale daemon running last Tuesday's memory image, a model that never calls the new MCP tool, or a zombie storm eating 8 GB of RAM. Six hours of live Discord E2E crash testing uncovered more real failures in one afternoon than a week of synthetic mocks ever could (`[[fas-ep-06-unit-test-theater-to-discord-live-dogfood-revolution]]`)!
- **Unit-Test Theater (Banned as Proof — `-Infinity`):** Calls an internal helper directly with fake dicts, mocks HTTP `:8090` to always return `200`, never restarts the live daemon, and prints *"42/42 PASSED."*
- **2-Minute Live Dogfood Rhythm (`FAS-AX-15`):** Edit -> drive the **actual operator consumer surface** -> verify running PID `lstart >= mtime` -> fire adversarial reject/restart crash probes -> inspect out-of-band SQLite/pixel proof natively via `read_file` -> check RSS/VRAM & `0` zombies -> fix defects live -> repeat!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ UNIT-TEST & MOCK THEATER (FORBIDDEN AS SHIP PROOF · -INFINITY)          │
├─────────────────────────────────────────────────────────────────────────┤
│  mock(:8090) + bypass CLI + stale PID ─► "42/42 PASS" ─► Broken live!   │
│  Verdict: FATE_UNIT_TEST_SUBSTITUTION_REFUSED (-Infinity HARD_DENY)     │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-15 SEVEN MANDATORY LIVE E2E CRASH-TEST GATES                     │
├─────────────────────────────────────────────────────────────────────────┤
│  [1] Real Consumer Entrypoint (Discord/ACP/CLI env -i/isolated model)   │
│  [2] PID Reload & mtime Parity (ps lstart >= stat mtime on disk)        │
│  [3] Adversarial Negative Controls + Daemon Restart Survival            │
│  [4] Out-of-Band SQLite/File Proof + Native read_file Vision (0 subagt) │
│  [5] Host Footprint (VmRSS/VmSwap/VRAM) + 0 Leaked Zombies              │
│  [6] Zero-Gap Signoff (no untested halves; exact blocker if blocked)    │
│  [7] Event-Driven Watchdog Liveness & Zero Brittle Patterns (TR-19)     │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
Let $E(S)$ be the verification evidence packet submitted for system $S$ at exact live tree digest $h = \text{tree\_sha256}(S)$, and let $g_1, \dots, g_7 \in \{0, 1\}$ denote pass status of the 7 `/e2e-dogfood-crash-test` gates (`SKILL.md:1-38`). Under the non-compensatory `-Infinity` `DecisionMatrix` (`FAS-AX-06`):
$$\text{ProofValid}(E, S) \iff \neg\text{MockOrUnitOnly}(E) \;\land\; \bigwedge_{i=1}^{7} (g_i = 1) \;\land\; E.\text{tree\_sha256} \equiv h$$
$$\text{MockOrUnitOnly}(E) \implies \text{Score}(E) = -\infty \quad \big(\texttt{FATE\_UNIT\_TEST\_SUBSTITUTION\_REFUSED}\big)$$
$$\forall\, p \in \text{LivePids}(S):\quad \text{lstart}(p) \ge \max_{f \in \text{LoadedFiles}(p)} \text{mtime}(f) \quad (\text{Gate 2 stale-PID law})$$

| Gate | Mandatory Live Verification Contract (`e2e-dogfood-crash-test/SKILL.md`) | Failure Condition |
| :--- | :--- | :--- |
| **G1** | Real consumer surface: Discord `#testing`, `omp --mode acp` / `agy acp --stdio`, real CLI (`env -i`), isolated `--no-session` model turn if profile edited | Bypassing caller or testing MCP only |
| **G2** | `ps -eo pid,lstart,args` vs `stat` mtime; idle-wait & recycle stale PIDs | Running memory predates edited disk file |
| **G3** | Forbidden inputs rejected fail-closed with exact token; restart survival (`KillMode=process`, WAL SQLite, `bootBackfill`, `is-active == active`) | Fail-open, silent drop, or stale replay |
| **G4** | Independent out-of-band DB (`resolved_at NOT NULL`, FTS5 `> 0`), TDAI `accepted_ids`, Threads mirror, Discord `message_id`, native `read_file` PNG pixels | Trusting HTTP `200` alone or delegating vision |
| **G5** | Live `MainPID` `VmRSS`/`VmSwap` (`/proc/<pid>/status`), GPU VRAM (`nvidia-smi`), `0` zombies/temp fixtures | Leaked PIDs, runaway RAM/VRAM |
| **G6** | Zero-gap signoff — zero untested halves (*"tested MCP, not model"* banned) | Partial claim presented as done |
| **G7** | Activity-reset idle watchdogs (`STREAM_IDLE_STALL_DETECTED` on silent stall), `0` `sleepSync`/busy-poll/brace-scrape/`FIC-AX-04` regex/hard copies (`TR-19`) | Brittle guillotine or `ARCH_BRITTLE_DESIGN_VETO` |

**Property-Based Testing Pairing (`mpse-pbt-kernel` Stage 1.5):** Pure mathematical invariants complement live E2E dogfooding via randomized PBT + mutant-kill proofs (`FAS-SYS-13`), never as a substitute for driving the real consumer surface!

## 3. Why Base Weights Collapse (`impulse_root`)
1. **Mock-First Academic Training:** Standard SWE corpora train models to write `pytest` mocks whenever finishing a function, reinforcing an instinct to stop at green synthetic fixtures rather than booting and breaking the real app.
2. **Disk-Equals-Runtime Fallacy:** Editing `config.yml`, `SYSTEM.md`, or a hook and assuming the running daemon instantly reflects the new file ignores stale in-memory PIDs (`lstart < mtime`).
3. **Subagent Vision Delegation Trap:** Delegating PNG/screenshot verification to a text-only subagent introduces hallucinated visual signoffs; native multimodal vision models MUST call `read_file` directly (`PARAGON_IMAGE_SUBAGENT_DELEGATION_REFUSED`).
4. **Partial-Half Signoff Bias:** Saying *"done — I verified the MCP tool directly (not an actual model turn)"* ships broken agent prompts straight to the operator.

## 4. Micro-Nuances & Edge Traps
1. **Always Test Agent Profile Edits With an Isolated Real Model Turn:** After modifying `SYSTEM.md`, `mcp.json`, or `config.yml`, Gate 1 requires a `--no-session` real model turn proving the live model itself chooses and executes the new tool/contract.
2. **Respect Active Slots Before Recycling (`G2`):** Before restarting a shared inference daemon, check slot idleness (e.g., `:18081/slots` `is_processing == false`) so you do not guillotine an operator's live request.
3. **Omitted-Media Anti-Hallucination Law (`G4`):** Confirm loaded pixels on every `read_file` image response before describing anything. If `omitted: unavailable` appears, treat the media as **unseen** — never infer content from filenames or assumptions!
4. **Exact Rejection Token Verification (`G3`):** A negative control passes ONLY if it fails closed with the *expected exact error token* (not a random `KeyError` or `SyntaxError` that accidentally exited `!= 0`).
5. **Cleanup Must Happen *After* Measurement (`G5`):** Inspect `VmRSS`/`VmSwap`, `nvidia-smi`, and `ps` for leaked zombies *before* claiming clean shutdown, then confirm temp scratch fixtures are removed.
6. **Exact `NOT RUN` Honesty Rule (`G6`):** If a hard external boundary genuinely blocks a gate, report that exact gate as `NOT RUN` with the blocker and unblock condition — never round `6/7` up to *"verified."*

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Forbidden Mock Theater | Real Live Dogfood Equivalent | Out-of-Band Proof |
| :--- | :--- | :--- | :--- |
| **Antigravity / FASB / FISB** | `pytest` mocking `:8090` & ACP | Real CLI (`env -i`), real ACP, Discord `#testing` | SQLite rows + `read_file` PNG + `0` zombies |
| **FATE v4.4 (`bwrap`)** | `--dry-run` self-graded summary | Sandboxed `bwrap --seccomp` + FD-4 kernel pipe | Disjoint C1/C2 + `tree_sha256` receipt |
| **SpaceX Flight Software** | Software-only stub harness | Hardware-in-the-loop (HIL) + hot-fire static test | Real sensor telemetry & post-fire inspection |
| **Database Engine Dev** | In-memory SQLite mock | Power-cut crash test over real WAL file on disk | `PRAGMA quick_check` + committed row audit |
| **UI / Visualization App** | DOM snapshot Jest test | Headed live render at working zoom | Native multimodal pixel check (`read_file`) |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Before claiming **any** build, bugfix, config change, daemon restart, prompt edit, skill update, or architectural migration is `"done"`, `"fixed"`, or `"ready"`.
- **DO NOT SUBSTITUTE:** Never substitute unit tests, `tsc --noEmit`, `py_compile`, `node --check`, or `--dry-run` for live E2E execution — those are merely `L0` sanity checks, zero ship proof!
- **Mechanical Gates:**
  1. `FATE_UNIT_TEST_SUBSTITUTION_REFUSED`: blocks unit-only / mock-only proof packets (`-Infinity`).
  2. All 7 `/e2e-dogfood-crash-test` gates recorded with verbatim commands, live PID `lstart >= mtime`, exit codes, out-of-band DB/file rows, and native `read_file` pixel confirmation when visual.
  3. Lock 20 (`theatricality-gate`) + Lock 21 (`anti-regression-gate`) + `fate --harness <h> run` (`PHASE_Z2` live smoke).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`mocked_ship_claim.md`) vs. Canonical 7-Gate Live Proof Bundle:**

```bash
# VIOLATION: Unit tests + mocked HTTP :8090 + stale running PID -> -Infinity VETO!
bun test --only mocked_stage1.test.ts    # FATE_UNIT_TEST_SUBSTITUTION_REFUSED!

# CANONICAL: 2-minute live E2E dogfood crash-test sequence (Gates G1..G7)
# G1: Real consumer entrypoint (env -i clean shell + isolated --no-session turn)
env -i PATH="$PATH" HOME="$HOME" bin/fasb audit "$TARGET_REPO" --out "$OUT"
# G2: Verify live PID started AFTER latest edited file mtime
ps -eo pid,lstart,args | grep -E "fractal-intel-mcp|opencode"
stat -c "%Y %n" "$EDITED_FILE"
# G3: Adversarial negative control must fail closed with exact error token
# G4: Independently query SQLite (PRAGMA quick_check; resolved_at NOT NULL)
#     and inspect any PNG/chart pixels natively via read_file (0 subagent!)
# G5: Measure VmRSS/VmSwap + nvidia-smi + confirm 0 zombie processes
ps -eo pid,stat,args | awk '$2 ~ /Z/'
```

- **Honest Failure Rule:** If even one of `G1..G7` cannot execute due to a real host/external boundary, report that gate explicitly as `NOT RUN` with exact `file:line`, 3 routes tested, and the unblock condition — zero rounded-up pass claims.
- **Live Verification Anchor:** `$HOME/.gemini/config/skills/e2e-dogfood-crash-test/SKILL.md:1-38`, `$HOME/.gemini/config/skills/go-fuck-yourself/SKILL.md:10,40`, `$HOME/.gemini/config/skills/fate/SKILL.md:3`.
- **Provenance:** [[fas-ep-06-unit-test-theater-to-discord-live-dogfood-revolution]], [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]], [[src-fas-10-fate-v44-tg-arg-and-gfy-gauntlet]].
- **Graph Links:** [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-sys-13-mpse-pbt-kernel-stage15-engine]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]].
