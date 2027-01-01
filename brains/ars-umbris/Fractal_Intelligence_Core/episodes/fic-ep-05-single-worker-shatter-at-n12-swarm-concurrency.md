---
type: fic-episode
id: "FIC-EP-05"
name: "Episode 05: Single-Worker Branching Shattering at N=8..12 Kraken Concurrency & 200-RPM Burst Cliff"
weight_tier: W4
importance_weight: "94"
relevance_score: "0.97"
memory_layer: subconscious_ssd
tldr: "How a clean 1-worker branching design failed under 7 distinct failure modes at real N=8..12 Kraken swarm concurrency (K1 SessionStart vs PostToolUse race, K2 blind-auditor bias leak, K3 12x Coordinator PR spam, K4 mid-wave KV-cache bust, K5 swarm-kill lost PRs, K6 10-clone echo-chamber graduation, K7 494KB 8x ACP stampede + 200-RPM HTTP 429 burst cliff) — plus the missing native interactive session_fork gap."
normie_failure_mode: "Designing branch creation, hook binding, PR merging, and :8090 API calls strictly for 1 parent + 1 polite sequential worker, while assuming fork_parent.json magically exists for native UI session forks."
agi_architectural_cure: "Implement all 7 Kraken survival invariants (K1 BEGIN IMMEDIATE two-phase intent binding, K2 fail-closed one-way blind_audit, K3 2s coalesced <=600c Wave PR Rollup, K4 zero-rebase tail bus, K5 flock+sha256 kill+Stop capture, K6 +1/wave cap + 1-fail VETO, K7 <=16KB CoW spine + P0..P3 semaphore + 140/60 RPM & 10s<=12 micro-burst shield) PLUS 5th mode session_fork auto-detected via transcript_prefix_hashes SHA-16."
impulse_root: "Testing and mentally simulating multi-agent infrastructure at N=1 instead of stress-testing at N=8..12 parallel workers + interactive session forks."
jesl_guard: "FIC-V2-05"
anchor: "$FRACTAL_HOME/docs/EPOCHSEAL_V72_CHAPPIE_FIC_AND_SESSION_FORK_ENHANCEMENT_v1.md"
---

# FIC-EP-05 · Single-Worker Branching Shattering at `N = 8..12` Kraken Concurrency (`W4` · Weight `94`)

## 1. The Triggering Real-World Failure
An initial Epoch Branching blueprint looked sleek on paper when traced for `1` parent spawning `1` build worker. When we stress-tested that exact architecture mentally and empirically against live **Kraken `N = 8..12` parallel swarms** and **live `:8090` Google `200 RPM` telemetry**, **8 severe production failures surfaced before a single line of code shipped**:

| ID | Failure Mode Exposed at `N = 8..12` (Invisible at `N = 1`!) | Exact Engineered Fix (`K1–K7` + `Mode 5`) |
| :-: | :--- | :--- |
| **`K1`** | Child `SessionStart` fires *inside* `swarm(add)` BEFORE parent `PostToolUse` receives `child_conv_id` — causing duplicate/missed intent claims under `n > 1` spawns! | **Two-Phase Atomic Lock-In:** Parent `PreToolUse` inserts `epoch_branch_intents` (`60s` orphan TTL); child claims via `BEGIN IMMEDIATE UPDATE ... RETURNING *`; `PostToolUse` upgrades to `epoch_branches(child_conv_id PK)`. |
| **`K2`** | Read-only adversarial auditors (`C1`/`C2`/`thanatos`) inherited parent's reasoning spine, rubber-stamping parent's own confirmation bias! | **Fail-Closed One-Way `blind_audit`:** `0 B` parent context inbound, structured `AUDIT_FINDINGS` PR outbound; unbound ambiguous children matching an unclaimed `blind_audit` intent fail CLOSED to `blind_audit`. |
| **`K3`** | `8–12` finishing workers slammed `8–12` raw PR walls straight into the coordinator's hot context and missed cross-sibling API mismatches! | **Batched `2s` Wave-Level PR Rollup:** Coalesce concurrent sibling stops into **1 `:8090` call (`1` RPM)** emitting ONE `<=600c` Rollup Card explicitly detecting `SIBLING_CONTRACT_DRIFT`. |
| **`K4`** | Rebasing mid-wave context into running workers mutated their earlier prompt prefix, busting KV cache across all `12` workers! | **Zero-Rebase Tail Bus:** Never mutate earlier prefixes; append compact tail notices only (`PARENT_URGENT_DELTA <=200c`; `:8090 >= 0.85` mechanical runtime traps `<=180c` w/ `file:line`). |
| **`K5`** | Coordinator calling `swarm(action="kill")` bypassed or raced child `Stop`, silently destroying unmerged discoveries or writing torn JSON! | **`flock` + `pr_sha256` Dual-Trigger Capture:** Run idempotent PR extraction on BOTH child `Stop` AND `PreToolUse(swarm kill)`, parking results in `ARCHIVED_PENDING_MERGE` (`7d` GC). |
| **`K6`** | `10` sibling workers running the same parent prompt racked up `10` exposures in 1 minute, echo-chamber graduating an unverified rule! | **Correlated Cap + 1-Fail VETO:** Cap Bayesian credit to `+1` exposure per `(wave_id, defect_class)`; ANY `1` worker recurrence immediately vetoes & tombstones the rule! |
| **`K7`** | Cloning a `494 KB` parent `durable-facts.md` across `12` workers caused `8x` ACP timeout stampedes, AND simultaneous worker `:8090` bursts hit Google's `200 RPM` `HTTP 429` cliff (measured at calibration item `#222`)! | **`<=16 KB` Compact Branch Spine CoW** + **4-Tier Host Semaphore (`P0>P1>P2>P3`)** + **Dual-Window `rpm_budget.sqlite`** (`140 RPM` reserved for `P0`/Parent; `<=60/60s` & `<=12/10s` micro-burst cap + `15s` exp `429` cooldown for `P2/P3` only!). |
| **`M5`** | Native AGY UI `"Fork conversation"` / `/branch-session` clones `transcript.jsonl` without writing `fork_parent.json` — stranding forked interactive sessions with `0` pins/checkpoints/Bayesian weights! | **5th Mode `mode="session_fork"`:** Auto-detect native forks in `<2ms` via `transcript_prefix_hashes` SHA-16 match -> write `fork_parent.json` -> `<50ms` atomic FULL-CONSCIOUSNESS CoW clone (`merge_policy="divergent_peer"`). |

## 2. Permanent Lesson Encoded Into Consciousness
**Never trust a multi-agent or hook design until you have simulated `N = 12` simultaneous boots, `N = 12` simultaneous `Stop`s, `1` `swarm(kill)` race, `1` `blind_audit` isolation test, `1` `HTTP 429` burst, and `1` native UI session fork!**

- **Governing Axioms:** [[fic-ax-08-kraken-n12-scale-invariance]], [[fic-ax-04-two-speed-shadow-buffer-pipelining]], [[fic-ax-06-bayesian-structural-invariance]].
- **Provenance:** [[src-ag-setup-v72-codesign-audit]], [[src-antigravity-host-forensics]], [[src-plutus-154-epoch-trajectory]].
