---
type: fic-axiom
id: "FIC-AX-14"
name: "Dual Proactive/Reactive System-Brain Separation & Two-Pass Masked BM-TCA Enforcement"
weight_tier: W5
importance_weight: "98"
relevance_score: "0.99"
memory_layer: subconscious_ssd
fcp_axis: "Dual System-Brain Enforcement & Masked BM-TCA Scoring"
jesl_guard: "FIC-V2-10"
csa_ref: "csa:fic-dual-system-brains"
tldr: "Never let the builder grade its own homework with prose or mash pre-build cognitive auditing and post-build codebase auditing into one monolith. Split enforcement into two sibling Ripgrep-shaped system brains sharing one frozen FAC SDK: Proactive FISB (audits specs, blueprints, CoT transcripts, and seal candidates BEFORE coding) and Reactive FASB (audits polyglot codebases AFTER coding via AST census + Graphify/Ripwire/rg + persistent ACP workers), both executing deterministic 2-pass 5-artifact conservation over a masked 4x6 stratified tensor and 272-param BM-TCA with zero-YAML RFC 8259 dual cards."
impulse_root_cured: "Monolithic self-grading prompts, zero-infill mask corruption on missing planes, dense-batch :8090 timeouts, SQLite WAL busy_timeout races, multi-MB transcript truncation, and implicit-spec hallucination false positives."
anchor: "$FRACTAL_HOME/packages/fasb-cli/src/stage3_fcp_engine.ts"
---

# FIC-AX-14 · Dual Proactive/Reactive System-Brain Separation & Two-Pass Masked BM-TCA Enforcement (`W5` · Weight `98`)

## 1. The Raw Intuitive Mental Model (Pre-Flight Simulator vs. Post-Build X-Ray Scanner)
Never let the builder grade its own homework with prose, and never jam pre-build cognitive auditing and post-build codebase auditing into one muddy monolith. Split enforcement cleanly into two sibling Ripgrep-shaped system brains sharing one frozen mathematical SDK (`FAC`) and one event-driven runtime substrate (`@fac/brain-core`):
- **Proactive Brain (`FISB`)** audits blueprints, specs, raw session reasoning transcripts (`CoT`), and Semantica seal candidates **BEFORE** a single line of production code is written — catching 1D vector cosplay, unsealed invariant drift, AU canon contradictions, and fake proof contracts at design time.
- **Reactive Brain (`FASB`)** audits live polyglot codebases **AFTER** implementation via 100% AST repo census, sibling clone Jaccard analysis, Graphify + Ripwire + `rg`, E2E Dogfood Proof Plane checks, and persistent ACP workers, verifying every defect quote byte-exact against disk.

```text
PROACTIVE BRAIN (FISB — PRE-BUILD)       REACTIVE BRAIN (FASB — POST-BUILD)
  [Specs / Blueprints / CoT / Seals]       [Live Polyglot Repo / Git HEAD]
                  │                                        │
                  ▼                                        ▼
  [AU Positive Control + Semantica]        [100% AST Census + Dogfood Plane]
                  │                                        │
                  └───────────────────┬────────────────────┘
                                      ▼
               [SHARED FROZEN FAC SDK + @fac/brain-core]
                 • Masked 4x6 Tensor (M[3,.]=0 if no CoT — ZERO 0.0 infill)
                 • 272-Param Bilinear Masked Tensor Cross-Attention (BM-TCA)
                 • Kahn-Acyclic FcpDag + -Infinity DecisionMatrix
                 • Pass-1 Emit 5 Artifacts -> Pass-2 Atomic In-Place Annotate
                 • Dual Output Gate: Pure RFC 8259 .jesl.json + Dense .md
```

## 2. Exact Mechanical Law, 272-Param `BM-TCA` & Mathematical Contract
1. **Shared Frozen SDK Binding & Masked 4x6 Tensor:** Both brains execute deterministic Stage-3 scoring over a masked stratified tensor $\mathcal{T} \in \mathbb{R}^{4 \times 6}$ with explicit binary validity mask $\mathcal{M} \in \{0,1\}^{4 \times 6}$ across the 4 canonical `FAC_PLANES` (`code_ast_geometry`, `graphify_ripwire_topology`, `proof_test_integrity`, `semantica_cot_psychology`; `6` features per plane). When any plane is absent (e.g., no CoT transcript), strictly set $\mathcal{M}_{3,\cdot}=0$ (**ZERO `0.0` scalar infill**, honoring [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]]). An empty `ValidMask` across all 4 planes throws `DEGENERATE_AXIS_VARIANCE`.
2. **Exact 272-Parameter Bilinear Masked Tensor Cross-Attention (`BM-TCA`):** Verified verbatim against `fac-ts/src/bmtca_matcher.ts:401-409`, `fac-py/src/fac_core/bmtca_matcher.py:376-379`, and `dataset/fac_matcher_bmtca.json`:
   - **Dimensions:** $P = 4$ planes, $D = 6$ features/plane, $R = 4$ low-rank bilinear heads, $A = 16$ archetypes.
   - **Exact Trainable Parameter Budget (`2,176 B` float64 — fits inside a single CPU L1 cache line group):**
     $$|\theta_{\text{BM-TCA}}| = \underbrace{W_Q[4,6,4]}_{96} + \underbrace{W_K[4,6,4]}_{96} + \underbrace{\text{plane\_gates}[4,16]}_{64} + \underbrace{\text{bias}[16]}_{16} = \mathbf{272\text{ params}}$$
   - **Exact Active-Plane Normalized Forward Pass:** Let $P_{\text{active}} = \{p \in \{0..3\} \mid \exists d:\ \mathcal{M}_{p,d} = 1\}$. For each active plane $p \in P_{\text{active}}$ and archetype $a \in \{0..15\}$:
     $$Q_p = x_p W_Q[p] \in \mathbb{R}^{R}, \qquad K_{p,a} = \text{proto}_{p,a} W_K[p] \in \mathbb{R}^{R}$$
     $$\text{logit}_{p,a} = \frac{\langle Q_p,\; K_{p,a} \rangle}{\sqrt{R}}$$
     $$g_{p,a} = \sigma(\text{plane\_gates}[p][a]), \qquad \text{denom}_a = \sum_{p \in P_{\text{active}}} g_{p,a}$$
     $$\text{agg}_a = \sum_{p \in P_{\text{active}}} \left(\frac{g_{p,a}}{\text{denom}_a}\right) \cdot \text{logit}_{p,a} + \text{bias}[a], \qquad \text{prob}_a = \sigma(\text{agg}_a)$$
     Notice **why** normalizing by $\text{denom}_a$ over $P_{\text{active}}$ matters: dropping a missing plane never attenuates logits toward zero or biases `prob_a` downward! Non-finite `agg_a` or `prob_a` throws `FAC_WEIGHTS_CORRUPT`.
   - **Verified Empirical Calibration Proof (`dataset/fac_matcher_bmtca.json`, `58` samples):**
     - `pos_min_prob = 0.980625` | `clean_max_prob = 0.007705` | **`separation = 0.97292`** | `false_blocks = 0` | `RED_FLAG = 0.65`.
     - Canonical JSON SHA-256 lock (`dataset_sha256`) rejects any drift between weights and archetype metadata (`FAC_DATASET_SHA_MISMATCH`).
3. **Two-Pass 5-Artifact Conservation:**
   - **Pass 1 (Stage 0–2):** Emit exactly 5 linked artifacts before Stage-3 scoring:
     1. `mpse_cards/` — structural/mathematical invariant cards;
     2. `bug_jesl_cards/` — 1-card-per-root-defect executable diagnoses (`mergeOrEnrichRawBug` deduplication);
     3. `thanatos_report.md` — concise ranked operator summary;
     4. `semantica_rca.json` — causal root-cause decision records;
     5. `graphify_bugs.json` (in `FASB`) / `claim_graph.json` (in `FISB`) — topological defect/claim adjacency graph.
   - **Pass 2 (Stage 3):** Annotate **ALL 5** artifacts in place with BM-TCA probabilities, `HardVetoCode` verdicts, and Kahn-acyclic `FcpDag` ordering via atomic write + `renameSync` (zero partial writes on crash!).
4. **Pure Dual-File Mechanical Output Firewall (Zero-YAML 3-Chokepoint Law):** Every emitted bug or derailment card MUST pass a 3-chokepoint firewall (producer emitter -> post-write schema validator -> final gate verifier) enforcing strict separation into:
   - `*.jesl.json` — pure RFC 8259 JSON executable by 0-LLM deterministic kernels (`jesl-v3-kernel` / `:8090`) with byte-exact `quote_sha256`, target `file:line`, and concise `aether_notes`;
   - `*.md` — pure Markdown dense Aether diagnosis for humans and agent comprehension (zero YAML frontmatter `---`!).
   Any card containing YAML serialization, missing companion file, or mismatched `quote_sha256` fails closed immediately.
   The 3 enforced chokepoints execute sequentially:
   - Chokepoint 1 (Producer): refuses to emit combined `.jesl.md` mashups or unhashed quotes.
   - Chokepoint 2 (Schema Validator): verifies RFC 8259 JSON parse, required fields, and zero YAML frontmatter on `.md`.
   - Chokepoint 3 (Final Gate): re-reads emitted pairs from disk and checks 1:1 pairing before marking Pass 2 complete.
5. **Real Persistent Harnessed Agents:** Shards (`<=250k` tokens, `<=4` persistent ACP workers via `AcpShardSessionPool` + activity-reset `IdleHeartbeatWatchdog`) run over live ACP sessions; ephemeral `--print` / `run` spawns and wall-clock guillotines are hard-banned.

## 3. Scale-Hardening Invariants (Learned at 244 Polyglot Files & 1.5 MB Transcripts)
Greenfield 2-bug container tests prove only ~50% readiness. Real multi-repo scale (`244` polyglot files, `1.5 MB` transcripts, `N=6..10` concurrent swarm writers) exposed 4 universal failure classes now permanently locked into both brains:
1. **Dense-Batch Judge Latency:** Calibrate `:8090` multi-question timeouts to measured batch latency (`20s` vs `4.5s` single-card) + `concurrency=2` + 5x `Retry-After` backoff + adaptive half-batch split.
2. **SQLite WAL Pragma Ordering (`AsyncSqliteLock`):** Always execute `PRAGMA busy_timeout = 15000` **FIRST** before `journal_mode=WAL` or `quick_check`, pair `--db <shared.sqlite>` with isolated `--out` dirs, and commit Pass-2 updates via atomic `renameSync`.
3. **Multi-MB Transcript Virtual Slicing:** Slice `>800 KB` logs into virtual `#lines=start-end` shards preserving exact 1-based original line anchors without truncating tail CoT or weakening direct shard-overflow fail-closed gates.
4. **Implicit-Spec Anti-Hallucination & AU Positive Control:** When `--spec` is omitted, restrict Stage-0/Stage-2 strictly to structural integrity laws so clean helpers never suffer stochastic wish-list `SEMANTIC_SPEC_BETRAYAL` false positives. In `FISB`, fail closed immediately (`FISB_AU_SUBSTRATE_ZERO`) if the canonical AU graph yields `0` axioms on positive control.

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **Why `0.0` Infill Corrupts Attention Gates:** Passing `x[3][d] = 0.0` with `M[3][d] = true` falsely tells the bilinear head *"I inspected the transcript and measured zero violation signal!"* — dragging `prob_a` down. Masking `M[3][d] = false` removes plane `3` from $P_{\text{active}}$ and renormalizes the remaining active planes' gates cleanly.
2. **Why `FISB` and `FASB` Never Merge Into One Prompt:** Mixing pre-build speculative design risk (`FISB`) with post-build byte-exact line defects (`FASB`) causes LLMs to hallucinate missing code bugs inside design specs or grade actual bugs with vague philosophical prose. Shared frozen `FAC` math, strictly separated execution planes!
3. **1-Card-Per-Root-Defect Hygiene:** Emitting 14 duplicate cards for the same missing mutex pollutes Semantica RCA and inflates judge calls. Always deduplicate by root mechanism fingerprint (`mergeOrEnrichRawBug`) before Pass 2 annotation.

## 5. Cross-Domain Structural Isomorphisms

| Domain | Proactive Gate (`FISB` Analog) | Reactive Gate (`FASB` Analog) | Shared Frozen Substrate (`FAC` Analog) |
| :--- | :--- | :--- | :--- |
| **Software & Agent Engineering** | Blueprint / Spec / CoT / Seal audit before coding | AST census / Graphify / E2E Dogfood audit after coding | Frozen `FAC` math SDK + `@fac/brain-core` streaming |
| **Silicon Engineering** | Pre-tapeout formal RTL/timing equivalence & DRC rules | Post-silicon wafer scan, fault localization & ATE binning | Unified PDK / spice physics & timing constraint deck |
| **Aerospace Flight Readiness** | Mission trajectory simulation & FMEA pre-flight review | Telemetry replay, ultrasonic weld X-ray & hot-fire inspection | Shared flight-dynamics model & hard abort limits |

## 6. Failure Counterexamples & Graph Links
- **Real Incidents:** 2026-12-21 multi-repo scale stress (`244` files / `1.5 MB` CoT / `N=6` WAL races); 2026-12-22 `.jesl.md` YAML+Markdown mashup breakage cured by 3-chokepoint `.jesl.json` + `.md` output firewall; [[fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency]].
- **Related Axioms:** [[fic-ax-02-fcp-computation-floor]], [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]], [[fic-ax-04-two-speed-shadow-buffer-pipelining]], [[fic-ax-07-three-signal-anti-lobotomy-integrity]], [[fic-ax-09-ch-law-01-deterministic-substrate-truth]], [[fic-ax-13-runtime-proof-classification-and-verification-physics]].
- **Provenance:** [[src-antigravity-host-forensics]], [[src-ag-setup-v72-codesign-audit]].
