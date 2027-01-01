---
type: fic-axiom
id: "FIC-AX-15"
name: "Paragon-Mecha-Reasoning-Brain (SOPK v3) — Universal 5-Plane Algorithmic Reasoning & System One Engine Law"
weight_tier: W5
importance_weight: "100"
relevance_score: "1.00"
memory_layer: subconscious_ssd
fcp_axis: "Universal 5-Plane Mechanical + Calibrated System One Architecture"
jesl_guard: "FIC-V2-11"
csa_ref: "paragon-mecha-reasoning-brain"
tldr: "Every non-trivial decision, routing, enforcement, verification, or supervisory brain MUST be built on the 5-Plane Paragon-Mecha-Reasoning-Brain (SOPK v3) CSA: L0 Isolation/F-JGCAST-1 Escape Hatches -> L1 70% Deterministic Mechanical Floor (-inf DecisionMatrix + FCP Tensor + 4-Bank LASME PatternFamily, zero semantic regex) -> L2 30% Calibrated System One Sensor (1 batched POST to gemini-decision-2 [262K/1000Q], Two-Speed Shadow Buffer for <10ms hot paths OR Sync Fail-Closed Cloud HTTPS Chokepoint, exact simplex sum |pt+pf+pu-1|<=1e-4, C_min>=0.45, fail-closed abstention) -> L3 Pure Algorithmic Reasoning Core (compose_weakest min() NEVER mean(), pure FSM LEGAL_EDGES + Synapse + EvidenceTriad + Anti-Mimicry + mecha-brain-core ladder) -> L4 Split Train/Holdout Corpus Calibration (corpus_sha256) + Python AST Conformance Audit."
impulse_root_cured: "Mixing semantic regexes into enforcement hooks, averaging safety clauses with mean() instead of weakest-clause min(), hand-picking uncalibrated thresholds, bypassing FSM legal edges, or resetting enforcement state on agent prose instead of verified side-effects."
anchor: "$FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/stage1_sopk_filter.ts"
---

# FIC-AX-15 · Paragon-Mecha-Reasoning-Brain (`SOPK v3` Universal 5-Plane Engine Law) (`W5` · Weight `100`)

## 1. The Architectural Evolution (`Gen-1 -> Gen-2 -> Gen-3`)
Every intelligent enforcement, routing, verification, and supervisory subsystem evolved through three distinct generations into one universal Canonical Software Architecture (`CSA`):
- **Gen-1 (`PARAGON/LASME v1`):** Pure deterministic lexicons, actors, and monotonic FSMs — fast and auditable, but blind to subtle semantic drift or adversarial phrasing.
- **Gen-2 (`SOPK v2` / `systemone-paragon-kernels`):** Hook-scoped 70/30 LASME + `:8090` hybrid enforcement adding `RoleGate`, `BehaviorWatchdogFSM`, Causal Temporal Ticket FSM, and `SEP > 0` separation calibration.
- **Gen-3 (`Paragon-Mecha-Reasoning-Brain` / `SOPK v3`):** Universal domain-independent 5-Plane CSA governing local hooks, daemons, MCP tools, supervisors, multi-force planners, and cloud CI/Edge gates alike.

```text
┌────────────────────────────────────────────────────────────────────────┐
│         PARAGON-MECHA-REASONING-BRAIN (SOPK v3 — 5 PLANES)             │
├────────────────────────────────────────────────────────────────────────┤
│ L0 · Isolation & Escape Hatches (F-JGCAST-1, session/sandbox scope)    │
│      ▼                                                                 │
│ L1 · 70% Deterministic Mechanical Floor                                │
│      -inf DecisionMatrix + FCP Tensor + 4-Bank LASME PatternFlag[]     │
│      (WIRE_* regex ONLY; detector emits flags, NEVER final verdicts!)  │
│      ▼                                                                 │
│ L2 · 30% Calibrated System One Sensor (0 Output Tokens)                │
│      1 batched POST -> gemini-decision-2 (262K ctx / 1000 Qs / ~250ms) │
│      • <10ms hot paths: Two-Speed Async Shadow Buffer (os.replace)     │
│      • Irreversible gates: Sync Fail-Closed Chokepoint                 │
│      • Simplex: |p_t + p_f + p_u - 1.0| <= 1e-4, C_min >= 0.45         │
│      ▼                                                                 │
│ L3 · Pure Algorithmic Reasoning Core                                   │
│      compose_weakest = min() (mean() BANNED!) + Pure FSM LEGAL_EDGES   │
│      + SynapseEngine + EvidenceTriad + Anti-Mimicry + Supervisor Ladder│
│      ▼                                                                 │
│ L4 · Split Train/Holdout Calibration (corpus_sha256) + AST Audit       │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. The 10 Non-Negotiable Mechanical Laws & Complete Inline Specifications
1. **L0 Escape Hatches (`F-JGCAST-1`) — Zero Self-Lockout:** Unconditional read/inspection escape hatches (read-only file reads, `rg`/`grep`, `ripwire` AST queries, `pytest` diagnostics, and health probes) are evaluated **FIRST** inside `L0` before any refusal or veto check executes. An agent must NEVER be locked out of inspecting the very error or file it needs to repair a blocked state.
2. **Zero Regex as Semantic Intelligence (`[[fic-ax-04-two-speed-shadow-buffer-pipelining]]`):** Regex is restricted strictly to deterministic `WIRE_*` syntax (JSON envelopes, git SHAs, exact dotfiles, file paths).
3. **Detector/Decision Split (`LAW-4`) & 4-Bank LASME Lexicon:** `L1` lexicons register all 4 opposed banks (`suggestive` +2/+1, `substitute` +2 vs. `descriptive` -1, `use` -5, `DELIBERATION_FRAMES` -7, local negation within `+-24` chars -2), compute `conf = pos / (pos + neg + 1)`, and emit verdict-free `PatternFlag[]` only (`BARE_REGEX_REJECTED` rejects raw regex strings). Only `L3` reasoning code makes final verdicts.
4. **Hard `-inf` Mask Before Scoring (`[[fic-ax-02-fcp-computation-floor]]`):** `DecisionMatrix` eliminates illegal phase/regime actions BEFORE continuous scoring or neural calls execute.
5. **Single-Batch Calibrated System One (`0` Output Tokens):** Pack all active `score`, `noul` (with explicit `true_description` and `false_description`), and `choice` probes into **ONE** batched call (`gemini-decision-2`, `262K` ctx, `1,000` Qs/call). Use Two-Speed Async Shadow Buffer (`os.replace`, `turn_delta <= 2`) on `<10ms` hot paths and Sync Fail-Closed Chokepoints (`:8090` locally; Cloud HTTPS `/v1beta/decisions` or Edge OIDC in cloud) on irreversible writes/commits/stops.
6. **`NOUL` Simplex Closure & Abstention Math:** Every `noul` probe MUST satisfy strict finite simplex validation before entering any branch:
   $$p_t, p_f, p_u \in [0,1], \qquad \left|p_{\text{true}} + p_{\text{false}} + p_{\text{unknown}} - 1.0\right| \le 10^{-4}$$
   $$\text{noul} = p_{\text{true}} + 0.5 \cdot p_{\text{unknown}}, \qquad c_{\min} \ge 0.45$$
   $$\text{abstained} = \left(p_{\text{unknown}} > \max(p_{\text{true}}, p_{\text{false}})\right) \lor \left(p_{\text{unknown}} \ge 0.45\right) \lor \text{raw.abstained}$$
   Reject `NaN`/`Inf` (`NAN_REJECTED`), and force fail-closed abstention (`abstained` -> `REJECT`/`ESCALATE`, never silent `PASS`).
7. **Weakest-Clause Verdict Composition (`JESL` `compose("weakest")`):** For mandatory `required_true` ($Q^+$) and inverted `required_false` ($Q^-$) clauses where $s(q) = p_{\text{true}}(q)$ for $q \in Q^+$ and $s(q) = 1 - p_{\text{true}}(q)$ for $q \in Q^-$:
   $$S_{\text{weakest}} = \min_{q \in Q^+ \cup Q^-} s(q)$$
   Averaging (`mean` / `sum/len`) across mandatory safety clauses is mechanically banned so strong passes can never wash out a fatal `0.02` breach.
8. **Pure FSM (`LEGAL_EDGES`), `SynapseEngine`, `EvidenceTriad` & Anti-Mimicry Reset:**
   - **Pure Reducer:** `step_fsm(record, event) -> (new_record, triad_or_none)` — zero disk I/O, zero network, zero `time.time()`.
   - **Directed `LEGAL_EDGES`:**
     - `IDLE -> {MONITORING, INCONCLUSIVE, EXPIRED}` (cannot skip straight to `INTERVENING`; `reachable("IDLE", "INTERVENING", 1) == False` raises `ILLEGAL_STATE_SKIP`).
     - `MONITORING -> {MONITORING, PRIMED, INCONCLUSIVE, SUPERSEDED, EXPIRED}`.
     - `PRIMED -> {MONITORING, PRIMED, INTERVENING, INCONCLUSIVE, SUPERSEDED, EXPIRED}`.
     - `INTERVENING -> {INTERVENING, MONITORING, INCONCLUSIVE, SUPERSEDED, EXPIRED}`.
   - **`SynapseEngine` Decay & Refractory Gate:**
     $$\lambda_t = \lambda_{t-1} \cdot e^{-0.05 \cdot \max(0,\, \text{seq}_t - \text{seq}_{t-1})} + w_t$$
     Fires **iff** $\lambda_t \ge 1.15$ **AND** $(\text{seq}_t - \text{last\_fire\_seq}) \ge 25$.
   - **`LAW-23` Fusion Guard:** Advances only when `(>= 2 distinct families AND conf >= 0.70)` OR `severity == CRITICAL` OR `System One policy == act`.
   - **`EvidenceTriad` (`I2_TRIAD_REQUIRED`):** Every firing transition MUST persist a non-empty `{pattern, state, evidence}` triple inside SQLite-WAL `BEGIN IMMEDIATE` (corrupt rows reset safely to `IDLE`).
   - **Anti-Mimicry Reset:** Agent apology or promise prose NEVER clears `INTERVENING`; ONLY verified tool execution or observable delivery-by-effect (`COMPLIANCE_VERIFIED`) resets `INTERVENING -> MONITORING (tier 0)`.
9. **`mecha-brain-core` Exact Supervisor Evaluation Order:** Every durable unit supervisor evaluates strictly in this exact precedence order:
   `done -> paused -> deadline -> progress -> stall/nudge -> loud exhaustion`
   - **Exact Supervisor Transition Guarantees:**
     - `done` is evaluated before `deadline`, so a legitimately finished task never gets stamped timed-out.
     - `paused` skips both stall detection and deadline checks while still honoring `done`.
     - `deadline` is hoisted above `progress`, so a progress-spinning loop cannot bypass total wall-budget exhaustion.
     - Exhaustion emits a loud named failure (`SUPERVISOR_EXHAUSTED`) with full unit state and retry ledger.
   `quota`/`rejected` errors rotate slots while `contract`/`other` errors retry the same slot cleanly.
10. **Zero Hand-Picked Thresholds & AST Conformance:** Every `t_act`, `t_flag`, and `c_min` MUST be stamped by split `train`/`holdout` JSONL grid sweep pinned by `corpus_sha256` and active `model` ID (`train_false_pass_rate == 0.0`, `holdout_false_positive_rate < 0.05`, else `CALIBRATION_INFEASIBLE`). Zero YAML artifacts; every brain passes deterministic batteries + `validate_brain.py` AST conformance.

## 3. Micro-Nuances That Bite Even Smart Engineers
1. **Sequence Index vs. Wall-Clock Decay (`SynapseEngine`):** Decay uses monotonic event sequence delta $\text{seq}_t - \text{seq}_{t-1}$ (NOT wall-clock seconds), so a paused session or slow network call never silently drains accumulated evidence (`[[fic-ax-06-bayesian-structural-invariance]]`).
2. **Cauchy Robustness vs. Continuity Bridges:** Inside `FCP` factor-graph extensions of `SOPK v3`, use redescending Cauchy M-estimation ONLY on noisy competing external observations; keep temporal/state continuity bridges quadratic or Huber so trajectories cannot teleport across gaps.
3. **Model-Switch Recalibration Mandate:** Switching System One models (e.g., `imajev-4b` -> `gemini-decision-2`) invalidates old `t_act`/`t_flag` calibrations — stamp the active `model` ID inside `calibration_manifest.json` and fail closed on mismatch.

## 4. Canonical Tooling & Cross-Graph Bridges
- **Skill & CLI Scaffolder/Auditor:** `~/.gemini/config/skills/paragon-mecha-reasoning-brain/{SKILL.md,references/architecture-and-math.md,scripts/scaffold_brain.py,scripts/validate_brain.py}`.
- **Standard CSA:** `paragon-mecha-reasoning-brain` (`tdai_csa_lookup`).
- **Cross-Graph Bridges:** `JESL::jesl-jev-system-one-gate`, `Jarvis_Kraken::jk-sub-02-paragon-mecha-cns`.
- **Related Axioms:** [[fic-ax-02-fcp-computation-floor]], [[fic-ax-04-two-speed-shadow-buffer-pipelining]], [[fic-ax-05-dual-polarity-anchor-and-repulsion-fields]], [[fic-ax-06-bayesian-structural-invariance]], [[fic-ax-07-three-signal-anti-lobotomy-integrity]], [[fic-ax-13-runtime-proof-classification-and-verification-physics]].
- **Provenance:** [[src-antigravity-host-forensics]], [[src-ag-setup-v72-codesign-audit]].
