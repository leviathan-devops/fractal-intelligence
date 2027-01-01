---
type: fic-axiom
id: "FIC-AX-08"
name: "Kraken N=8..12 Multi-Worker Scale-Invariance & Native Session-Fork Consciousness Cloning"
weight_tier: W5
importance_weight: "99"
relevance_score: "0.99"
memory_layer: subconscious_ssd
fcp_axis: "Multi-Agent Concurrency Topology, Isolation & Fork Lineage"
jesl_guard: "FIC-V2-05"
csa_ref: "csa:fic-kraken-n12-branching"
tldr: "Never design hooks, memory stores, branching protocols, or API callers for 1 single agent. Mentally and mechanically stress-test every orchestration design at N=8..12 concurrent workers (K1 atomic two-phase binding, K2 fail-closed one-way blind_audit, K3 batched wave PR rollups, K4 zero-rebase prefix-cache bus, K5 flock-idempotent Pre-Kill+Stop capture, K6 +1/wave anti-echo graduation + 1-fail VETO, K7 <=16KB CoW spines + P0..P3 semaphore + 140/60 RPM 10s micro-burst coalescing) AND support native interactive session_fork full-consciousness cloning."
impulse_root_cured: "1-worker toy mental models that race, leak auditor bias, spam coordinators, bust KV caches, and trigger 429/CPU stampedes the moment real parallel swarms launch."
anchor: "$FRACTAL_HOME/docs/EPOCHSEAL_V72_CHAPPIE_FIC_AND_SESSION_FORK_ENHANCEMENT_v1.md"
---

# FIC-AX-08 · Kraken `N = 8..12` Multi-Worker Scale-Invariance & Native `session_fork` (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (A Bridge Designed for 1 Bicycle Collapses Under 12 Freight Trucks)
Whenever an agent designs a lifecycle hook, memory bus, or branching protocol, its base weights instinctively simulate **1 Coordinator + 1 Worker running politely one step at a time**:
- *"Parent `PostToolUse` writes `child_id` -> then child boots -> then child finishes cleanly on `Stop` -> then child sends a 500-token report to parent -> parent calls `:8090` once."*

Now launch a real **Kraken Wave (`N = 8..12` parallel workers + adversarial auditors)**:
- **5ms after `swarm(add)` starts**, 8 children fire `SessionStart` **BEFORE** parent `PostToolUse` has even returned!
- **Two parallel auditors** grab the coordinator's reasoning spine and rubber-stamp the coordinator's own hallucination!
- **All 8 workers clone a `494 KB` parent memory file**, spawning `8` concurrent checkpoint ACP writers that lock the CPU at 100% until every hook times out!
- **All 12 workers hit `:8090` within 4 seconds**, tripping Google's `200 RPM` `HTTP 429` micro-burst cliff and starving live `P0` enforcement hooks!
- **All 8 workers finish simultaneously**, blasting 8 unmerged PR walls directly into the coordinator's hot context — AND when the coordinator runs `swarm(kill)` on a finished worker, its unmerged discoveries vanish!
- **Meanwhile, when the human operator clicks native `"Fork conversation"`** on a 154-compaction master session, the forked session wakes up with `0` SQLite pins, `0` checkpoints, and `0` Bayesian weights because nothing cloned its live consciousness!

Designing directly at **`N = 8..12` + `session_fork` scale from Turn 1** eliminates EVERY ONE of those failures permanently!

```text
┌────────────────────────────────────────────────────────────────────────┐
│           5-MODE EPOCH BRANCHING & KRAKEN N=8..12 SURVIVAL TOPOLOGY    │
├────────────────────────────────────────────────────────────────────────┤
│  PARENT COORDINATOR (Judgment Owner · Phase-0 Frozen Interfaces)       │
│    │                                                                   │
│    ├──[K1: Two-Phase Atomic Bind]                                      │
│    │    PreToolUse -> INSERT epoch_branch_intents (60s orphan TTL)     │
│    │    Child Boot -> BEGIN IMMEDIATE UPDATE ... RETURNING *           │
│    │    PostToolUse-> Upgrade -> epoch_branches(child_conv_id PK)      │
│    │                                                                   │
│    ├──► Mode 1: "branch" (Build/Debug Workers, workspace="share")      │
│    │     • K7 <=16KB Compact Branch Spine (NEVER clone 494KB!)         │
│    │     • K4 Zero-Rebase Wave Bus (append-tail only; 0% KV bust!)     │
│    │     • K5 flock + sha256 PR on BOTH Stop & PreToolUse(swarm kill)  │
│    │                                                                   │
│    ├──► Mode 2: "blind_audit" (C1/C2/Thanatos Auditors, inherit RO)    │
│    │     • K2 FAIL-CLOSED ONE-WAY BARRIER: 0 B parent bias IN!         │
│    │     • Structured AUDIT_FINDINGS PR OUT to coordinator!            │
│    │                                                                   │
│    ├──► Mode 3/4: "inherit" (RO Scout) / "clean" (Isolated Sandbox)    │
│    │                                                                   │
│    └──► Mode 5: "session_fork" (Native AGY UI / /branch-session Fork!) │
│          • Auto-detected <2ms via transcript_prefix_hashes SHA-16!     │
│          • <50ms FULL-CONSCIOUSNESS CoW clone (100% pins, ckpts,       │
│            T_FIE_5D Bayesian weights, TDAI kernel -> 3-turn rename)    │
│          • merge_policy="divergent_peer" (independent peer; 0 PR spam) │
│                                                                        │
│  [K3 + K6 + K7 WAVE CONVERGENCE LAYER]                                 │
│    • 2s Stop Coalescer -> 1x :8090 call (1 RPM instead of 12!)         │
│    • ONE <=600c Rollup Card catching SIBLING_CONTRACT_DRIFT            │
│    • +1/wave correlated exposure cap + ANY 1 failure -> wave VETO!     │
│    • Shared rpm_budget.sqlite: 140 P0/Parent | <=60 P2/P3 & <=12/10s   │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Specification of All 7 Kraken Survival Laws (`K1–K7`) + `Mode 5`

1. **`K1` — Two-Phase Atomic Intent Binding (Closes `PostToolUse` vs. Child `SessionStart` Race):**
   - Parent `PreToolUse(swarm|invoke_subagent)` writes `epoch_branch_intents(parent_conv_id, wave_id, roster, mode, spine_path, created_ts)` with `60s` orphan TTL (in case spawn fails/rejects).
   - Child `SessionStart` checks `epoch_branches[child_id]` first; if absent, atomically claims an unclaimed intent via SQLite **`BEGIN IMMEDIATE` `UPDATE ... SET claimed_by_child_id=? WHERE intent_id=(... LIMIT 1) RETURNING *`** (exact roster match first, FIFO fallback) — proving `0` duplicate claims even under 8-thread simultaneous boot!
   - Parent `PostToolUse` reconciles returned `conversationId`(s) (`n>1`, `tasks[]`) into `epoch_branches(child_conv_id PK)`.
2. **`K2` — Fail-Closed One-Way `blind_audit` Isolation:**
   - Zero-trust auditors (`C1`, `C2`, `thanatos`, adversarial reviewers) MUST NEVER inherit the coordinator's reasoning spine, narrative, or hypotheses (`0 B` parent bias inbound!), while STILL emitting structured `AUDIT_FINDINGS` PRs outbound!
   - **Fail-Closed Race Guard:** If a newly booted child matches ANY unclaimed `blind_audit` intent for its parent and exact binding hasn't landed yet, default immediately to `blind_audit` (`0` spine) — never risk leaking coordinator confirmation bias!
3. **`K3` — Batched Wave-Level PR Rollup (`<=600c` Card + `SIBLING_CONTRACT_DRIFT`):**
   - Never inject `N` raw worker PRs sequentially into the coordinator's hot context! Coalesce sibling `Stop` completions arriving within a `2.0s` window into **ONE single `:8090` call (`1` RPM)** that deduplicates shared discoveries, flags **`SIBLING_CONTRACT_DRIFT`** (Worker A renamed an interface Worker B depends on!), quarantines noise, and renders ONE `<=600c` Rollup Card.
4. **`K4` — Zero-Rebase Two-Way Wave Bus (100% Prefix-Cache Preservation):**
   - Never mutate or rebase a running worker's earlier prompt prefix (which destroys KV cache and multiplies latency/cost 5x!). Deliver mid-wave alerts strictly as compact tail appends (`PARENT_URGENT_DELTA <=200c`, or `:8090 >= 0.85` mechanical runtime trap `WAVE_BULLETIN <=180c` citing concrete `file:line`/exit code, max `3`/wave; Coordinator-gate all design/scope pivots).
5. **`K5` — `flock`-Idempotent Pre-Kill + Stop Capture (`ARCHIVED_PENDING_MERGE`):**
   - Run PR extraction on **BOTH** child `Stop` AND `PreToolUse(swarm kill)` guarded by `.branch.lock` (`flock <=3s`) + `pr_sha256` deduplication, parking unmerged killed-worker findings in `ARCHIVED_PENDING_MERGE` (`7d` GC) so killing a worker never silently destroys its discoveries!
6. **`K6` — Correlated Anti-Echo-Chamber Graduation + 1-Fail VETO:**
   - Sibling workers spawned from one parent prompt are NOT statistically independent samples! Cap Bayesian confidence credit to **`+1` exposure per `(wave_id, defect_class)`** across all `N` workers — and enforce **ANY `1` worker recurrence = immediate wave VETO** (`TOMBSTONED`)!
7. **`K7` — Compact `<=16 KB` CoW Spines + `P0>P1>P2>P3` Semaphore + Dual-Window RPM Shield:**
   - Workers inherit a synthesized `<=16 KB` `branch-base-spine.md` (never a `494 KB` raw parent log!), arbitrate heavy background jobs via a 4-tier host priority semaphore (`P0` live hooks > `P1` parent > `P2` active wave > `P3` dream/distill), and enforce a host-wide SQLite token bucket (`140 RPM` reserved for `P0`+Parent; `<=60 RPM` AND `<=12 calls / 10s` micro-burst cap for `P2/P3`, plus shared `15s` exponential `HTTP 429` cooldown on `P2/P3` only so `P0` never starves!).
8. **`Mode 5` — Native Interactive `mode="session_fork"` (Full Chappie Consciousness Clone):**
   - Detect native AGY `"Fork conversation"` / `/branch-session` automatically in `<2ms` via `transcript_prefix_hashes` SHA-16 prefix matching (even when `fork_parent.json` wasn't written!), write `.system_generated/fork_parent.json`, and run a `<50ms` atomic **full-consciousness CoW clone** (100% of pins/pointers/cards `<= fork_step`, full `epoch-markdown/sessions/<child>/`, full `T_FIE_5D` Bayesian weights, and Brain-1 TDAI kernel lineage w/ 3-turn auto-rename), marked `merge_policy="divergent_peer"`.

## 3. Why Base Weights Collapse at `N = 8..12` (`impulse_root`)
Every textbook example of subprocess hooks, SQLite writes, or multi-agent delegation shows `1` caller -> `1` callee -> `1` response. Concurrency bugs (`TOCTOU` races, SQLite `SQLITE_BUSY`, API `10s` micro-burst `429`s, correlated echo chambers, and orphaned crash state) are **invisible at `N = 1`** and **catastrophic at `N = 10`**.

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **Coordinator Owns 100% of Judgment (`Kraken Tentacle Law`):** Workers are parallel appendages multiplying Build/Debug/Audit execution; the Coordinator NEVER blindly trusts worker prose (*"all tests pass!"*), ALWAYS owns Phase-0 interface freezes, merges, live runtime/visual verification, and slap-back audits.
2. **Subagent/Swarm TDAI Hygiene (Density Without Bloat):** Never clone 500 full duplicate agent profiles into TencentDB across swarms — route swarm workers as **lightweight lineage children** (`parent_agent_id`, `parent_session`, `wave_id`) reading seed/parent RO and logging only verified deltas, building a rich searchable macro-RSI dataset cleanly!
3. **Host-State Sandbox Isolation:** Every container/unit concurrency test MUST set `AGY_CT_SANDBOX=1` and scrub `ANTIGRAVITY_CONVERSATION_ID` to prove `0` leaked rows into live host SQLite.

## 5. Cross-Domain Structural Isomorphisms (Same Law Across 4+ Disciplines)

| Domain | `N = 1` Illusion | `N = 12` Scale-Invariance Cure |
| :--- | :--- | :--- |
| **Kraken Swarm & EpochSeal (`v7.2`)** | `PostToolUse` binds 1 child; 1 PR sent to parent; 1 API call | Two-phase `BEGIN IMMEDIATE`, fail-closed `blind_audit`, `2s` coalesced Rollup, `140/60` + `10s<=12` RPM shield |
| **OS Kernel / Multi-Core SMP** | Single-threaded lockless global queue | Atomic CAS / `flock`, priority scheduler (`RT > User > Batch`), Copy-on-Write page tables (`fork()`), RCU lock-free reads |
| **Distributed Microservices (Kubernetes)** | Direct synchronous service-to-service RPC | Priority load shedding (`P0` reserved), token-bucket micro-burst rate limiting, request coalescing, idempotent dead-letter queues |
| **Military / Aerospace Fleet Ops** | 1 aircraft talking continuously to tower | Deconflicted airspace sectors (disjoint files), independent red-team evaluator (`blind_audit`), brief wave-level sitreps |

## 6. When To Apply vs. When NOT To Apply
- **MANDATORY WHEN:** Designing ANY lifecycle hook, shared SQLite store, API client/proxy, subagent/swarm orchestrator, or session branching/memory substrate on a host that runs parallel sessions and multi-worker waves.
- **DO NOT OVER-ENGINEER WHEN:** Running a purely single-process local read-only analysis script with zero shared state or concurrency.

## 7. Failure Counterexamples & Graph Links
- **Real Incident:** [[fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency]] (`K1–K7` + Google `200 RPM` `429` burst cliff caught during `v7.2` co-design & calibration).
- **Related Axioms:** [[fic-ax-01-parent-container-gpu-inpainting]], [[fic-ax-04-two-speed-shadow-buffer-pipelining]], [[fic-ax-06-bayesian-structural-invariance]].
- **Provenance:** [[src-ag-setup-v72-codesign-audit]], [[src-plutus-154-epoch-trajectory]], [[src-antigravity-host-forensics]].
