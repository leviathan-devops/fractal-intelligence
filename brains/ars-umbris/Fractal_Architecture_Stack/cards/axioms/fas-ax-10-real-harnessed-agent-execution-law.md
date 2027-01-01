# FAS-AX-10 · Real Harnessed Agent Execution Law (`W5` · Weight `100`)

- **ID:** `FAS-AX-10`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Every autonomous code audit, research, memory, or review worker MUST execute inside a persistent multi-turn harnessed ACP session (`opencode acp` pool capped at `<= 4` sessions, or `agy acp --stdio --agent <name>` with `AGY_DISABLE_HOOKS=1`) equipped with workspace tools and slimmed MCP config (`SLIM_ACP_MCP_CONFIG` disabling 15 noisy MCPs). Single-shot `agy --print` or headless `opencode run` subprocesses are banned (`HEADLESS_OPENCODE_RUN`), server permission requests are auto-rejected fail-closed, and every cited `file:line` passes `±3`-line quote snapping plus byte-exact SHA-256 disk verification (`FASB_FABRICATED_CITATION`).
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-10-real-harnessed-agent-execution-law.md

## 1. Raw Intuitive Mental Model (A Surgeon With Live Instruments vs. a Blindfolded Phone Call)
Compare two ways to dispatch an autonomous engineer to audit a repository:
- **Single-Shot `--print` / `opencode run` Crutch:** Spawns a blind subprocess inside `/tmp` with zero file-read tools, zero AST graph access, zero multi-turn recovery, and 15 bloated MCP servers eating startup latency. Stripped of live instruments, the model hallucinates plausible `file:line` claims from truncated prompt snippets and dies on the first `429`.
- **Persistent Harnessed ACP Pool (`@fac/brain-core`):** Launches `1..4` long-lived JSON-RPC 2.0 `opencode acp` (or `agy acp --stdio`) sessions scoped to the real repo with `SLIM_ACP_MCP_CONFIG` silencing 15 noisy MCP servers, auto-rejecting interactive `session/request_permission` prompts so background audits never hang, keeping prefix caches hot across shard turns, and verifying every single claimed defect byte-for-byte on live disk (`±3`-line snap + SHA-256)!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ HEADLESS --PRINT / OPENCODE RUN CRUTCH (BANNED — BLIND & HANG-PRONE)    │
├─────────────────────────────────────────────────────────────────────────┤
│  [CLI/Hook] ─► opencode run / agy --print in /tmp ─► 0 tools, 15 MCPs   │
│             ─► hangs on permission prompt ─► fabricated file:line!      │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-10 PERSISTENT HARNESSED ACP POOL (<=4 SESSIONS · SLIM MCP)       │
├─────────────────────────────────────────────────────────────────────────┤
│  [AcpShardSessionPool (MAX_PERSISTENT_ACP_AGENTS = 4)]                  │
│     ├── Env   : SLIM_ACP_MCP_CONFIG (15 noisy MCPs enabled:false)       │
│     ├── Safety: auto-reject `session/request_permission` (fail-closed)  │
│     ├── Watch : IdleHeartbeatWatchdog (0 wall-clock stream guillotines) │
│     └── Gate  : ±3-line snap + SHA-256 disk quote check                 │
│                 (mismatch ─► FASB_FABRICATED_CITATION, exit 2!)         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
Let $\alpha$ be any autonomous LLM worker invoked by a hook, audit CLI (`fasb`/`fisb`), or orchestrator. $\alpha$ satisfies `FAS-AX-10` if and only if:
$$\text{Harnessed}(\alpha) \iff \neg\text{HeadlessPrint}(\alpha) \;\land\; 1 \le |\text{Pool}| \le 4 \;\land\; \text{SlimMcp}(\alpha) \;\land\; \text{AutoRejectPerm}(\alpha) \;\land\; \text{IdleWatchdog}(\alpha)$$
$$\forall\, q = (\text{path}, l_s, l_e, \text{quote}, h) \in \text{Claims}(\alpha):\quad \exists\,\delta \in [-3,+3]:\; \text{Bytes}(q.\text{path},\, l_s+\delta, l_e+\delta) \equiv q.\text{quote} \;\land\; \text{SHA256}(\text{slice}) \equiv h$$
Failure of the first predicate raises `HEADLESS_OPENCODE_RUN` (`fasb-cli/src/stage2_thanatos_kernel.ts:421-460,875-876`, `stage3_fcp_engine.ts:337`); failure of the disk-quote predicate rejects the phantom claim with `FASB_FABRICATED_CITATION`.

| Control Surface | Canonical Mechanism | Exact Anchor (`file:line`) |
| :--- | :--- | :--- |
| Persistent Pool Cap | `MAX_PERSISTENT_ACP_AGENTS = 4`, shards `<= 250_000` tok | `brain-core/src/aether_acp_harness.ts:31-32,170,778` |
| Slim MCP Isolation | `SLIM_ACP_MCP_CONFIG` sets 15 noisy MCPs `enabled: false` | `brain-core/src/aether_acp_harness.ts:207-227,255` |
| Permission Auto-Reject | Handles `session/request_permission` without blocking | `brain-core/src/aether_acp_harness.ts:395` |
| Headless Run Detector | Flags `opencode run` / `--print` as `HEADLESS_OPENCODE_RUN` | `fasb-cli/src/stage2_thanatos_kernel.ts:421-460` |
| `±3`-Line Quote Snap | Searches `[ln-3..ln+3]` for exact verbatim substring | `fasb-cli/src/stage2_thanatos_kernel.ts:1412-1455` |
| Hook Recursion Guard | `AGY_DISABLE_HOOKS=1` on child `agy acp --stdio` | `cards/FAC-AX-10-real-harnessed-agent-execution-law.md` |

The 15 MCP servers explicitly disabled by `SLIM_ACP_MCP_CONFIG` (`aether_acp_harness.ts:209-225`) are: `orca`, `jevgrep`, `agent-computer`, `pinebox`, `agent-browser`, `opengrok`, `jarvis-agent-manager`, `agy-container-test`, `psychoscript`, `tdai-memory`, `threads-manager`, `ripwire`, `graphify`, `arsumbris`, and `semantica-context`. This slashes cold-start RAM/IPC overhead and prevents rogue audit workers from mutating memory planes or taking over desktop GUIs.

## 3. Why Base Weights Collapse (`impulse_root`)
1. **3-Line Subprocess Shortcut:** Calling `subprocess.run(["agy", "--print", prompt])` or `opencode run` is syntactically easier than writing a streaming JSON-RPC 2.0 ACP client with `IdleHeartbeatWatchdog` and process-group teardown.
2. **Interactive Deadlock Assumption:** Authors forget that headless daemonized ACP children can emit `session/request_permission` over JSON-RPC; without auto-rejection, the pool deadlocks forever until an operator kills it manually.
3. **Off-by-One/Two Line Drift Panic vs. Unverified Hallucination:** Either pipelines reject valid real bugs over a 1-line comment shift, or they turn off quote verification completely and ship fabricated citations. `±3`-line snap + exact byte SHA-256 preserves zero hallucinations while tolerating harmless LLM line-counter jitter.
4. **MCP Inherited Bloat:** Spawning 4 concurrent ACP sessions without `SLIM_ACP_MCP_CONFIG` multiplies 15 MCP sidecars by 4 = **60 redundant background processes** per audit!

## 4. Micro-Nuances & Edge Traps
1. **Safe CWD Guard (`resolveSafeAcpCwd`):** `aether_acp_harness.ts:22-28` refuses to spawn ACP directly in `$HOME` or `/` (falling back to `Os.tmpdir()`), preventing runaway repo-wide walks over personal dotfiles.
2. **Detached Process-Group Teardown:** Always spawn ACP children with `detached: true` (`aether_acp_harness.ts:252`) so cleanup kills the entire PGID (`SIGTERM -> 3s -> SIGKILL`) leaving `0` orphan children.
3. **Exact SHA-256 Stored on Every Card:** `quote_sha256` is persisted in every `AtomicJeslBugCard.v2` (`jesl_output_gate.ts:154`) and mirrored in `scope_memory.ts:47,96`, making forged or stale post-edit citations mathematically detectable.
4. **Fast Sync Hook vs. Async Harnessed Ring:** Never spawn a multi-turn ACP session inside an `8s` synchronous `PreToolUse` hook. Keep `< 180 ms` structural checks synchronous and dispatch persistent ACP workers only in async `Stop` / CLI Stage-2 rings.
5. **Recursive Hook Storm Prevention:** Any lifecycle hook spawning `agy acp --stdio --agent <name>` MUST pass `AGY_DISABLE_HOOKS=1`; omitting it triggers exponential fork-bombing of nested hooks.
6. **Pool Consolidation Rule (`> 4` Shards):** `partitionInto250kShards` (`aether_acp_harness.ts:124-170`) packs community files into `<= 250_000`-token shards and merges the smallest pairs until `shards.length <= MAX_PERSISTENT_ACP_AGENTS (4)` so concurrent memory stays bounded.

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Banned Blind Crutch | Real Harnessed Substrate | Grounding / Isolation Control |
| :--- | :--- | :--- | :--- |
| **FASB / FISB Stage-2** | `opencode run "..."` in `/tmp` | `opencode acp` pool (`<=4`, `250K` shards) | `SLIM_ACP_MCP_CONFIG` + `±3` snap + SHA-256 |
| **Antigravity Hook Agents** | `agy --print "..."` | `agy acp --stdio --agent <name>` | `AGY_DISABLE_HOOKS=1` + prefix cache |
| **Headed Factory (AO/OMP)** | Detached blind stdio subshell | Headed attachable Orca/OMP terminal | Live PID + single-command attach |
| **CI Security Scanner** | Regex-only grep over diffs | Sandboxed runner with AST + SARIF | Read-only mount + denied egress |
| **Surgical Teleoperation** | Open-loop blind motor pulse | Closed-loop sensor-armed controller | Force-limit auto-abort + encoder feedback |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Invoking ANY autonomous LLM auditor, reviewer, distiller, or memory worker from CLIs, hooks, or orchestrators.
- **DO NOT OVER-ENGINEER WHEN:** Issuing a single stateless binary/choice HTTP POST to `:8090/v1/systemone` (`gemini-decision-2`) where no tool loop is required.
- **Mechanical Gates:**
  1. Static check: `0` matches of `agy --print` or `opencode run` in production source (`HEADLESS_OPENCODE_RUN`).
  2. Pool telemetry: `acpSessionsOpened <= 4`, `closeErrors.length == 0`, `0` orphan child PIDs post-teardown.
  3. Permission check: synthetic `session/request_permission` prompt MUST auto-reject deterministically without stalling.
  4. Citation check: every emitted bug carries valid `quote_sha256` matching `extractDiskSlice(path, snappedStart, snappedEnd)` within `±3` lines (`FASB_FABRICATED_CITATION` on forged text).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`blind_run_audit.ts`) vs. Canonical Persistent ACP Pool:**

```ts
// VIOLATION: Blind one-shot subprocess, 15 noisy MCPs loaded, no quote check!
const out = Bun.spawnSync(["opencode", "run", prompt], { cwd: "/tmp" });
// Triggers HEADLESS_OPENCODE_RUN; hangs on permission prompt; fabricates lines.

// CANONICAL: Persistent opencode acp pool (<=4), SLIM_ACP_MCP_CONFIG, auto-reject
const proc = Bun.spawn(["opencode", "acp"], {
  cwd: resolveSafeAcpCwd(repoRoot),   // refuses $HOME and "/"
  detached: true,                     // enables PGID SIGTERM -> 3s -> SIGKILL
  env: {
    ...process.env,
    OPENCODE_CONFIG_CONTENT: SLIM_ACP_MCP_CONFIG, // 15 noisy MCPs disabled
  },
});
// In JSON-RPC loop: auto-reject msg.method === "session/request_permission"
// On every emitted bug claim: snap +-3 lines, verify exact bytes + quote_sha256
// If bytes diverge -> reject with FASB_FABRICATED_CITATION (exit 2)
```

- **Secondary Native Hook Form:** For Antigravity lifecycle hooks spawning specialized personas, invoke `agy acp --stdio --agent <name> --add-dir <repo>` with `AGY_DISABLE_HOOKS=1` (`0` recursive hook storms, persistent multi-turn prefix caching).
- **Exact Verification Command:** `rg -n "agy --print|opencode run" src/` MUST return `0` production hits; Stage-2 `fasb` run verifies `acpSessionsOpened <= 4`, `closeErrors == []`, `0` orphan child PIDs, and `100%` disk `quote_sha256` match.
- **Live Verification Anchor:** `fractal-architecture-core/brain-core/src/aether_acp_harness.ts:22-395,778`, `fasb-cli/src/stage2_thanatos_kernel.ts:421-460,1412-1455`, `cards/FAC-AX-10-real-harnessed-agent-execution-law.md`.
- **Provenance:** [[src-fas-04-fac-brain-core-event-driven]], [[src-fas-05-fasb-fisb-v22-system-brains]], [[fas-dec-07-persistent-acp-harness-and-go-key-pool-governance]].
- **Graph Links:** [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-12-two-pass-five-artifact-conservation-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-ep-10-hydrogen-cliff-and-weight-computer-empirical-discovery]].
