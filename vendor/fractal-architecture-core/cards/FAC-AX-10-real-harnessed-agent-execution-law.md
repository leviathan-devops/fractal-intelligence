> **MPSE Metadata JSON:** `FAC-AX-10-real-harnessed-agent-execution-law.json` · **ID:** `FAC-AX-10` · **Tier:** `W5` · **Guard:** `FASB_FABRICATED_CITATION`
> **FCP Axis:** Persistent Multi-Turn Agent Runtime & Grounded Tool Verification · **CSA Ref:** `aether_agent_backend_v3 | fasb-cli:stage2_thanatos_kernel`
> **TL;DR:** Autonomous coding, auditing, and memory workers MUST run inside persistent multi-turn harnessed agent sessions (agy acp --stdio --agent or Effect-TS + PsychoScript aether_agent_backend_v3 with WAL state and real disk/graph tools) — single-shot agy --print or stateless opencode run CLI hacks in empty directories are permanently banned.
> **Impulse Root Cured:** Shelling out single-line agy --print or blind opencode run subprocesses with zero tools, zero context, and zero disk verification, forcing models to hallucinate file:line claims.
> **Anchor:** `FASB_FRACTAL_ARCHITECTURE_SYSTEM_BRAIN_CAD_BLUEPRINT_v1.md §0, §1; FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md §0, §6`
# FAC-AX-10 · Real Harnessed Agent Execution Law (`Zero --print Hacks`) (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (A Surgeon With Live Instruments vs. a Blindfolded Phone Call)
Compare two ways to dispatch an autonomous engineer to audit or fix a repository:
- **Single-Shot `--print` Hack:** Spawns `agy --print "audit repo"` or bare `opencode run` inside an empty `/tmp` folder with **zero file tools**, **zero AST graph access**, **zero multi-turn recovery**, and **zero SQLite WAL checkpointing**. Stripped of instruments, the model guesses plausible-sounding `file:line` bugs from prompt snippets and drops dead on the first rate limit.
- **Persistent Harnessed Agent (`ACP` / `Aether v3`):** Boots inside a real workspace scope with registered outbound tools (`Graphify`, `Ripwire`, `rg`), persistent multi-turn `session/new -> session/prompt` turns (or durable Effect-TS + PsychoScript `agent()` workers backed by `go-key-pool.ts` and `aether_runs` SQLite WAL), and byte-exact `DiskQuoteBracket` verification on every cited line!

```text
┌────────────────────────────────────────────────────────────────────────┐
│ SINGLE-SHOT --PRINT CRUTCH (BANNED — BLIND & AMNESIC)                  │
├────────────────────────────────────────────────────────────────────────┤
│  [Hook/CLI] ─► agy --print "..." in /tmp ─► 0 tools, 0 WAL ─► Fakes!   │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-10 REAL HARNESSED EXECUTION (PERSISTENT TURNS + TOOLS + WAL)    │
├────────────────────────────────────────────────────────────────────────┤
│  [agy acp --stdio --agent X]  OR  [Effect-TS + PsychoScript Aether v3] │
│     ├── Scope & Tools : --add-dir <repo> + [Graphify, Ripwire, rg]     │
│     ├── Durability    : aether_runs SQLite-WAL + go-key-pool breaker   │
│     └── Output Gate   : DiskQuoteBracket byte-matches every file:line! │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Let $\alpha$ be any autonomous sub-execution invoked by a hook, CLI audit kernel, or orchestrator. $\alpha$ is legally harnessed if and only if:
$$\text{Harnessed}(\alpha) \iff \neg\text{SingleShotPrint}(\alpha) \;\land\; \text{Turns}(\alpha) \ge 1 \;\land\; |\text{Tools}(\alpha) \cap \{\texttt{rg}, \texttt{ripwire}, \texttt{graphify}\}| \ge 1 \;\land\; \text{WAL}(\alpha) \neq \emptyset$$
and every emitted source-location claim $q = (\text{path}, \text{lines}, \text{bytes})$ MUST satisfy byte-exact live-disk verification (`DiskQuoteBracket`):
$$\forall\, q \in \text{Claims}(\alpha):\quad \text{ReadBytes}(q.\text{path},\, q.\text{lines}) \equiv q.\text{bytes} \quad (\text{else reject } \texttt{FASB\_FABRICATED\_CITATION})$$
Single-shot `--print` invocations inside hook/audit source code trigger a static build veto (`0` tolerance).

| Execution Plane | Required Runtime | Wallclock Ring | Mandatory Grounding |
| :--- | :--- | :--- | :--- |
| Native Hook Agent | `agy acp --stdio --agent <name>` | Async (`Stop`, `AGY_DISABLE_HOOKS=1`) | Prefix-cached `session/prompt` + `--add-dir` |
| FASB/FISB Worker | Effect-TS + PsychoScript `Aether v3` | Stage-2 parallel `agent()` (`8` conc) | `aether_runs` WAL + `DiskQuoteBracket` |
| Fast Hot Path | Deterministic LASME + AST (`< 180 ms`) | Sync `PreToolUse` (`<= 8s` cap) | Zero LLM subprocesses inside hot hook |

## 3. Why Base Weights Reach for `--print` Crutches (`impulse_root`)
1. **Minimal-Subprocess Shortcut:** Writing `subprocess.run(["agy", "--print", prompt])` takes 3 lines of Python compared to wiring a real JSON-RPC `agy acp --stdio` session or Effect-TS PsychoScript `agent()` worker.
2. **Mocked-Prompt Illusion:** Sending a 400-line prompt blob into a blind one-shot model feels like "using an LLM", hiding the fact that the worker cannot inspect adjacent files, run `rg`, or verify disk bytes!
3. **Timeout Panic Inside Hot Hooks:** Instead of decoupling fast synchronous rings (`< 180 ms`) from async harnessed workers at `Stop` / CLI boundaries (`FASB v1.0 §0`), rushed code jams blocking `--print` shells everywhere.

## 4. Micro-Nuances & Edge Traps
1. **Recursion Guard (`AGY_DISABLE_HOOKS=1`):** When a lifecycle hook spawns an async native plugin agent via `agy acp --stdio --agent <name>`, MUST pass `AGY_DISABLE_HOOKS=1` and `mcpServers: []` to prevent recursive hook storms while preserving scoped tool turns.
2. **Fast Synchronous Ring vs. Async Agent Ring:** Never run multi-turn harnessed agents synchronously inside an `8s` `PreToolUse` hot path (`8–22s` ACP / Aether wallclock!). Keep `< 180 ms` LASME + AST checks synchronous; dispatch harnessed agents asynchronously at `Stop` / CLI stages.
3. **Key-Pool Resilience (`go-key-pool.ts`):** Parallel `agent()` fan-out (`concurrency = 8`) on OpenCode Go MUST inherit `go-key-pool.ts` + PsychoScript WAL checkpoints so 429 bursts resume deterministically instead of dropping workers.
4. **Disk-Quote Retry Budget (`x2` then Fail Closed):** If a harnessed worker misquotes a line number, `DiskQuoteBracket` strips the phantom bug and allows at most 2 bounded re-reads before failing closed (`FASB_FABRICATED_CITATION`, `exit 2`).

## 5. Cross-Domain Structural Isomorphisms

| Domain | Banned One-Shot Hack | Real Harnessed Execution Substrate | Grounding Gate |
| :--- | :--- | :--- | :--- |
| **Antigravity Hooks (`EpochSeal`)** | `agy --print` in empty `/tmp` | `agy acp --stdio --agent <name>` (`AGY_DISABLE_HOOKS=1`) | Prefix-cached multi-turn `session/prompt` |
| **FASB / FISB Stage-2 (`v2.0`)** | Blind one-shot `opencode run` | Effect-TS + PsychoScript `aether_agent_backend_v3` + WAL | `DiskQuoteBracket` + `Graphify`/`Ripwire`/`rg` |
| **Headed Factory (`Jarvis AO`)** | Invisible detached headless stdio | Live headed attachable Orca/OMP terminal session | Single-command attach + live pane PID |
| **Surgical Robotics / Teleop** | Open-loop blind motor pulse | Closed-loop sensor-armed actuator controller | Live encoder/force telemetry feedback |

## 6. Scope Boundary
- **MANDATORY WHEN:** Spawning ANY LLM worker, auditor, distiller, memory writer, or code-review subagent from hooks, CLIs, or orchestrators.
- **DO NOT OVER-ENGINEER WHEN:** Making a single deterministic `:8090` `gemini-decision-2` batched binary judge classification (`Stage-1` pre-filter, `<= 4.5s` HTTP POST, `0` tool loop needed).

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`print_hack.py`) vs. Harnessed ACP:**

```python
# VIOLATION: Blind one-shot --print in /tmp with 0 tools, 0 WAL, 0 disk quote check
def bad_audit(repo_summary: str) -> str:
    return subprocess.check_output(["agy", "--print", repo_summary], cwd="/tmp", text=True)

# CANONICAL: Persistent ACP session scoped to repo with hooks disabled inside child
proc = subprocess.Popen(
    ["agy", "acp", "--stdio", "--agent", "arch-auditor", "--add-dir", repo_root],
    env={**os.environ, "AGY_DISABLE_HOOKS": "1"},
)
```

- **Exact Verification Gate:**
  `rg -n "agy --print|opencode run" src/` MUST return `0` matches (`exit 1` from `rg`), AND `fasb audit` Stage-2 WAL (`aether_runs`) + `DiskQuoteBracket` MUST verify `tools_called > 0` and 100% disk byte parity (`exit 0` on clean repo, `exit 2` on fabricated quotes).
- **Graph Links:** [[FAC-AX-07-anti-lobotomy-and-non-circular-proof]], [[FAC-AX-12-two-pass-in-place-artifact-enrichment]], [[fic-ax-09-ch-law-01-deterministic-substrate-truth]].
- **Provenance:** `FASB_FRACTAL_ARCHITECTURE_SYSTEM_BRAIN_CAD_BLUEPRINT_v1.md §0-§1`, `FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md §0, §6, §8`.
