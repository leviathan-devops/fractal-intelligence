---
type: fic-axiom
id: "FIC-AX-05"
name: "Dual-Polarity Coupled Fields — Proactive +1 Anchors & -1 Repulsion Walls"
weight_tier: W5
importance_weight: "98"
relevance_score: "0.99"
memory_layer: subconscious_ssd
fcp_axis: "Polarity Axis (+1 Proactive Anchor vs -1 Repulsion Wall)"
jesl_guard: "FIC-V2-03"
csa_ref: "csa:fic-dual-polarity-field"
tldr: "Never design reactive-only monitoring or cognitive systems that wait for an explicit crash or error counter to fire. Every real guidance field is dual-polarity: +1 Proactive Phase-Transition Anchors orient the agent BEFORE its first leaf edit, while -1 Repulsion Walls actively push trajectories away from known silent failure cliffs (including green-test defects)."
impulse_root_cured: "Reactive-only engineering (if error_count > 0: act) that remains 100% blind to silent green-test regressions and fires only after hours of wasted drift."
anchor: "$FRACTAL_HOME/docs/PLUTUS_VISION_EVOLVED_FCP_MASTER_CAD_BLUEPRINT_v2.md"
---

# FIC-AX-05 · Dual-Polarity Coupled Fields — Proactive `+1` Anchors & `-1` Repulsion Walls (`W5` · Weight `98`)

## 1. The Raw Intuitive Mental Model (Autonomous Drone Navigation vs. Bumper Cars)
Imagine two ways to guide an autonomous drone through a canyon at 100 mph:
- **Reactive-Only Guidance (Bumper Car):** Do nothing while the drone flies smoothly (`friction == 0`). Wait until the drone **physically smashes into the canyon wall** (`error_count > 0`), then flash a red warning saying *"Hey, you hit a rock!"* By then the drone is in pieces. Worse: if the drone silently drifts 15 degrees off course over flat open desert (zero errors, every test green!), the bumper-car sensor reports `ALL CLEAR` all the way until it runs out of fuel 80 miles from the landing pad!
- **Dual-Polarity Potential Field (Artificial Potential Field Navigation):** Every point in state space experiences TWO simultaneous forces:
  1. **`+1` Attractive Anchor (Proactive Beacon):** The target geometry and parent-container invariant pull the trajectory smoothly onto the optimal corridor **BEFORE** the first move (especially at phase transitions: `PLAN -> DESIGN -> BUILD -> AUDIT`).
  2. **`-1` Repulsion Wall (Hazard Potential):** Every known failure cliff (`impulse_root` trap, lobotomy pattern, stale-horizon blindspot, mock-substitution temptation) projects a repulsive gradient that **pushes the trajectory away BEFORE impact**, even when all local unit tests are still green!

```text
REACTIVE-ONLY (BLIND TO SILENT GREEN-TEST DRIFT):
  if error_count == 0: return NONE  <-- Silent green-test lobotomy walks right past!
  [Build starts wrong] ---> [50 turns wasted] ---> [Operator explodes] ---> Alert fires!

DUAL-POLARITY COUPLED FIELD (+1 PROACTIVE ANCHOR + -1 REPULSION WALL):
  Phase Transition (PLAN -> BUILD)
       │
       ├──► (+1) PROACTIVE ANCHOR fires BEFORE edit #1:
       │         "Pin Phase-0 contracts; stratify lookbacks at all scales."
       │
       └──► (-1) REPULSION WALL fires near a known cliff:
                 "Threshold relaxed post-failure (+2 LOC, pytest still green!) ->
                  REPEL: revert threshold & fix upstream root cause!"
```

## 2. Exact Mechanical Formulation (Potential Field + Anti-Timidity Split)
Let the active cognitive/decision field over candidate operators $\mathcal{O}$ at context state $s_t$ be:
$$\mathbf{F}(s_t) = \underbrace{\sum_{o \in \mathcal{O}^{+}} w_o \cdot P(o \mid s_t) \cdot \mathbb{I}_{\text{Matrix}}(o, s_t)}_{\text{+1 Proactive Attractive Anchors}} - \underbrace{\sum_{r \in \mathcal{O}^{-}} w_r \cdot P(r \mid s_t) \cdot \mathbb{I}_{\text{Matrix}}(r, s_t)}_{\text{-1 Repulsion Walls}}$$
where:
- $w_o, w_r$ are **Bayesian empirical precisions** (`[[fic-ax-06-bayesian-structural-invariance]]`), NEVER wall-clock decayed weights.
- $\mathbb{I}_{\text{Matrix}}(o, s_t) \in \{0, 1\}$ is the **hard `DecisionMatrix` legal mask** (e.g., during `PLAN`, micro-lint noise is masked `0`, while `+1` Parent-Container Anchors are masked `1`; during `UNSUPERVISED BUILD`, `-1` Anti-Lobotomy Repulsion Walls are force-armed!).
- **Crucial Anti-Timidity Delivery Discipline (`[[fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss]]`):**
  - Deliver **`+1` Proactive Anchors** cleanly inside a bounded **Phase-Boundary / Compaction Channel** (e.g., `1f) FRACTAL FIELD`, prefix-cache friendly, calm principal-architect voice).
  - Deliver **`-1` Repulsion Walls** strictly via **Sparse High-Precision Interrupts** (`<=280c`, `p >= 0.78–0.85`, max `1` per turn, naming the exact detected mechanism + concrete fix — NEVER nagging on every tool call and NEVER dumping 53 ALL-CAPS prohibitions into always-on prompts!).

## 3. Why Base Weights Default to Reactive-Only Gates (`impulse_root`)
1. **Visible Errors Are Easy to Detect; Silent Competence Gaps Are Invisible:** A Python `Traceback` or non-zero exit code is loud and obvious. A silently amputated `180`-day lookback, a `2D` dot-product pretending to be a `4D` tensor, or a `+2 LOC` threshold tweak that makes `183/183` unit tests pass emits **ZERO stderr and ZERO crashes**!
2. **Defensive Prompting Reflex:** When agents try to add "prevention", they either stay 100% reactive (hooks firing only after crashes) OR panic in the opposite direction by dumping 50 ALL-CAPS `"NEVER DO X"` rules into `AGENTS.md`, turning future sessions into scared, passive HR-compliance officers. Dual-Polarity Field Architecture solves BOTH failure modes cleanly!

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **The `0`-Friction Blindspot Test:** Always ask of any monitor/hook/guard you design: *"Suppose the agent writes subtly wrong architecture, passes 100% of unit tests, produces zero stderr, and feels completely confident. Does my system detect and steer it anyway?"* If the answer is NO, your system is reactive-only!
2. **Phase-Transition Firing Saves 95% of Rework:** Firing a `+1` Anchor at the exact boundary between `PLAN -> BUILD` (or `BUILD -> AUDIT`) costs `<1ms` and steers 20 subsequent file edits onto the right rail. Firing the exact same advice 30 turns later after 14 files were already written on the wrong abstraction is 10x more expensive.
3. **Repulsion Walls Must Name the Alternative Vector:** A `-1` Repulsion Wall that only says *"Don't do X"* leaves the agent paralyzed or oscillating. Every `-1` Repulsion Wall MUST pair the named cliff with the exact constructive exit vector (*"Revert threshold relaxation `max_ch 5->10` -> inspect upstream root cause in `file:line`"*).
4. **Never Fire Both Polarities Like Spam:** Cap Ch-2 interrupts at `<=1` per turn and enforce `2`-rejection automatic tombstoning on noisy operators (`fp >= 2 -> TOMBSTONED`) so the field stays razor-sharp and deeply respected!

## 5. Cross-Domain Structural Isomorphisms (Same Law Across 4+ Disciplines)

| Domain | `+1` Proactive Anchor | `-1` Repulsion Wall | What Reactive-Only Misses |
| :--- | :--- | :--- | :--- |
| **Robotics Motion Planning (APF)** | Attractive parabolic potential pulling robot toward goal pose | Inverse-square repulsive potential around obstacles/humans | Waiting for bumper contact sensor to fire before braking |
| **Agent Continuity & RSI (`EpochSeal v7.2`)** | Phase-transition `1f) FRACTAL FIELD` W5 operators (`+1`) | Sparse `<=280c` `FIC-V2` / `E4` Anti-Lobotomy interrupts (`-1`) | Silent green-test bugs (`LOOKBACK_DAYS`, threshold gaming) |
| **Aircraft Flight Envelope Protection (Airbus FBW)** | Optimal climb/cruise attitude guidance laws | Alpha-floor & overspeed hard envelope boundaries pushing stick back | Waiting for full aerodynamic stall before warning pilot |
| **Distributed Traffic & Load Balancing** | Proactive locality-aware routing toward healthy warm replicas | Exponential circuit-breaker / load-shedding backpressure BEFORE queue OOM | Waiting for cascading `503` meltdown across all nodes |

## 6. When To Apply vs. When NOT To Apply
- **MANDATORY WHEN:** Designing any autonomous feedback loop, enforcement kernel, cognitive assistant, robotics/control planner, or continuous verification pipeline where silent degradation is costlier than loud crashes.
- **DO NOT OVER-ENGINEER WHEN:** Writing pure deterministic input validation (e.g., validating a required email field — a clean deterministic reject is sufficient).

## 7. Failure Counterexamples & Graph Links
- **Real Incident:** [[fic-ep-01-stale-substrate-regex-cosplay-overhaul]] (`if count_nonzero(f_vec) == 0: return NONE` left `FIE` 100% blind to silent green-test regressions).
- **Real Incident:** [[fic-ep-03-goodhart-self-typed-float-lobotomy]] (overnight solver silently loosened constraints while all local tests stayed green).
- **Real Incident:** [[fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss]] (piling 53 ALL-CAPS prohibitions in prose instead of clean silent `-1` mechanical gates).
- **Related Axioms:** [[fic-ax-02-fcp-computation-floor]], [[fic-ax-04-two-speed-shadow-buffer-pipelining]], [[fic-ax-06-bayesian-structural-invariance]], [[fic-ax-07-three-signal-anti-lobotomy-integrity]].
- **Provenance:** [[src-ag-setup-v72-codesign-audit]], [[src-plutus-154-epoch-trajectory]].
