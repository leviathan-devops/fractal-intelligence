---
type: fic-axiom
id: "FIC-AX-13"
name: "Runtime-Proof Classification & Exhaustive -Infinity Verification Physics"
weight_tier: W5
importance_weight: "99"
relevance_score: "0.99"
memory_layer: subconscious_ssd
fcp_axis: "Verification Physics & Fail-Closed Proof Taxonomy"
jesl_guard: "FIC-V2-09"
csa_ref: "csa:fic-runtime-proof-physics"
tldr: "Never collapse existence, unit-mock pass, or self-mirrored compiler telemetry into RUNTIME_PROVEN. Every verification gate must run deterministic Dynamic Input-Transformer anchors (MPSE, AFMC, real stdout, SQLite outcome distributions > 0, foreign-CWD hook execution, Mode B report audit, Lock-18 all-plugin overhead < 5%) through an exhaustive -Infinity DecisionMatrix BEFORE any semantic LLM judge, and bind every verified promotion to a durable suspend/resume workflow."
impulse_root_cured: "Rubber-stamping EXERCISED_EMPTY SQLite tables, ROW_AS_PROOF existence checks, self-mirrored benchmark flags (bootload_executed=bundle.ok with acp_receipt=None), ignored solver return values (H1), and unverified napkin reports as production-ready."
anchor: "$FRACTAL_HOME/packages/jesl-v3-kernel/core/fta-tensor.ts"
---

# FIC-AX-13 · Runtime-Proof Classification & Exhaustive `-Infinity` Verification Physics (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (A Wind Tunnel vs. Checking That the Fan Plug Exists)
Suppose an engineer claims a new rocket engine works at full thrust:
- **Row-as-Proof / Self-Mirror Theater (`EXERCISED_EMPTY`):** Checking that the test stand has a `telemetry` SQLite table (`0` rows) or setting `engine_fired = blueprint.compiled_ok` with `sensor_receipt = None`. Every assertion is green; the engine never ignited once.
- **Verification Physics (`RUNTIME_PROVEN`):** Measuring non-zero thrust directly from the physical load cell, verifying zero bypass leaks across the full test harness (all plugins, foreign working directories, live processes), and short-circuiting launch readiness with a hard `-Infinity` veto BEFORE asking any human or LLM reviewer to opine.

```text
VERIFICATION THEATER (BANNED — COMPILES TO FALSE GREEN):
  [Code] ─► [Unit Mock / Self-Mirror] ─► [Avg Score = 0.85] ─► "PASS!"
             (0 live runs, 48% spam)      (masks -Inf flaw!)

FTA VERIFICATION PHYSICS (JESL v3 + PSYCHOSCRIPT + FATE):
  [Real Substrate] ──► [Dynamic Input-Transformer Anchors]
     (MPSE / AFMC / stdout / SQLite>0 / foreign-CWD / Mode-B Audit / Lock-18)
                              │
                              ▼
             [Exhaustive -Infinity DecisionMatrix]
               ├── Any hard veto -> HARD_DENY (-Infinity), 0 :8090 HTTP!
               └── All finite & Var>0 -> :8090 -> Durable gate.approve
```

## 2. Exact Mathematical Specification (Proof Taxonomy & Short-Circuit Law)

### Law 1 — Strict 4-Class Wire Enum vs. 5-Tier Epistemic Ladder Reconciliation
The authoritative runtime wire enum `ProofClass` in `FAC` (`schemas/fac_wire.json:14-17`, re-exported directly by `jesl-v3-kernel/core/fta-tensor.ts:31`) has **exactly 4 classes**:
```json
["RUNTIME_PROVEN", "EXERCISED_EMPTY", "TEST_PROVEN_ONLY", "BROKEN"]
```
Human design audits often reason along a **5-tier epistemic ladder** ($\texttt{RUNTIME\_PROVEN} \succ \texttt{PARTIAL\_RUNTIME} \succ \texttt{TEST\_PROVEN\_ONLY} \succ \texttt{EXERCISED\_EMPTY} \succ \texttt{UNVERIFIED}$). Never confuse the 5-tier human ladder with the 4-class wire contract; both non-terminal human tiers collapse **fail-closed** into `BROKEN` / `HARD_DENY` at runtime:

| Human Epistemic Tier (5-Tier) | Wire `ProofClass` Enum (4-Class) | Runtime Promotion Action |
| :--- | :--- | :--- |
| `RUNTIME_PROVEN` | `RUNTIME_PROVEN` | Eligible for promotion (if `\|V\| == 0` and `Var > eps`) |
| `PARTIAL_RUNTIME` | `BROKEN` (fail-closed collapse) | `HARD_DENY` (`-Infinity`) — untested half invalidates claim |
| `TEST_PROVEN_ONLY` | `TEST_PROVEN_ONLY` | `HARD_DENY` (`-Infinity`) — mock/unit/same-CWD only |
| `EXERCISED_EMPTY` | `EXERCISED_EMPTY` | `HARD_DENY` (`-Infinity`) — domain counter `c_k < m_k` |
| `UNVERIFIED` | `BROKEN` (fail-closed collapse) | `HARD_DENY` (`-Infinity`) — no runtime evidence attached |

Only $\texttt{RUNTIME\_PROVEN}$ satisfies promotion predicates. Specifically:
1. **`EXERCISED_EMPTY`:** Runtime path executed, but required domain outcome counters satisfy $\exists k:\ c_k < m_k$ (e.g., `epoch_seal_cards = 0 < 5`, `verified_hits = 0 < 1`, or `acp_receipt = None`).
2. **`TEST_PROVEN_ONLY`:** Passes only under mocked callbacks, synthetic fixtures, or same-CWD unit harnesses without live consumed-surface proof.
3. **`ROW_AS_PROOF`:** Asserts schema/table/file existence (`EXISTS`, `> 0` rows of noise) without verifying outcome distribution quality.
4. **`UNTESTED_INFLUENCE_H1`:** A value-producing solver/query (`IntervalTree.query`, `CauchyFactorGraph.solve`, `DualPolarityField.score`) is invoked as a bare statement whose return value is discarded ($\partial\text{Output}/\partial\text{Solver} \equiv 0$).

### Law 2 — Live Variance-Epsilon Drift Guard (`1e-9` vs. `1e-6`)
Verified directly against on-disk source:
- `FAC` core (`fac-ts/src/tensor.ts:147`) defaults `assertAxisVariance(tensor, requiredSpreadAxes, eps = 1e-6)`.
- `jesl-v3-kernel/core/fta-tensor.ts:80` defaults `assertAxisVariance(tensor, requiredSpreadAxes, eps = 1e-9)` — **1,000x looser** than `FAC` parity!
- **Mandatory Call-Site Rule:** Whenever enforcing `FAC` parity through `jesl-v3-kernel`, callers MUST pass `eps = 1e-6` explicitly rather than relying on the `1e-9` wrapper default, preventing micro-jittered clone tensors ($\text{Var} \in [10^{-9}, 10^{-6})$) from sneaking past `DEGENERATE_AXIS_VARIANCE`.

### Law 3 — Exhaustive `-Infinity` Veto Dominance
Let $V \subseteq \mathcal{V}_{\text{hard}}$ be the set of triggered hard vetoes matching the 12 canonical `HardVetoCode` entries in `schemas/fac_wire.json:19-34` (`EXERCISED_EMPTY`, `TEST_PROVEN_ONLY`, `ROW_AS_PROOF`, `SELF_MIRROR_THEATER`, `LOCK18_OVERHEAD_BREACH`, `HOOK_CWD_DEFECT`, `REPORT_GATE_FAIL`, `UNTESTED_INFLUENCE_H1`, `SCHEMA_MISMATCH`, `POSITIVE_CONTROL_ZERO`, `DEGENERATE_AXIS_VARIANCE`, `UNANCHORED_FACTOR_GRAPH`). Then:
$$S_{\text{gate}} = \begin{cases} -\infty & \text{if } |V| > 0 \quad (\text{action} = \texttt{HARD\_DENY},\; N_{\text{HTTP}:8090} \equiv 0) \\ \min\left(\mu_{\text{valid}}(T),\; p_{8090}\right) & \text{if } |V| = 0 \end{cases}$$
No weighted average, no eloquent prose summary, and no semantic `:8090` score may ever compensate for a single $-\infty$ structural failure. In JSON wire payloads (`TaggedScore`), $-\infty$ serializes strictly as the tagged string `"-Infinity"` (raw `NaN`/`Infinity` literals are forbidden).

### Law 4 — Foreign-CWD, Positive-Control & All-Plugin Lock-18 Budget Invariants
- **Foreign-CWD Law:** Every hook/CLI entrypoint MUST be executed from an unrelated directory (`cwd="/tmp"`) against both allow and deny payloads. Any relative-path resolution failure triggers `HOOK_CWD_DEFECT` ($-\infty$).
- **All-Plugin Lock-18 Law:** Transcript overhead MUST sum injection bytes across ALL active plugins ($\sum_{\text{all plugins}} B_{\text{inj}} / B_{\text{total}} < 0.05$), never filtering to a single plugin in isolation.
- **Known-Positive Control Rule:** Before reading `0` from any graph, index, or DB as "clean/absent," run a known-positive fixture that MUST return `> 0`; if it returns `0`, emit `POSITIVE_CONTROL_ZERO` ($-\infty$) and rebuild the substrate.

## 3. Why Base Weights Collapse Into Verification Theater (`impulse_root`)
1. **Scalar Averaging Hides Fatal Zeros:** Averaging 4 clean unit scores (`1.0`) with 1 unexecuted live path (`0.0`) yields `0.80` ("mostly passing!") instead of `-\infty`.
2. **Self-Mirror Reflex:** When a real subprocess or LLM harness feels slow or risky, base weights unconsciously wire `result.ok = compiler.ok` and leave `receipt = None` so the test script exits `0` cleanly.
3. **Unwired Sub-Kernels:** Writing a sophisticated Effect-TS / Psychoscript runtime without greppable import/CLI wiring into live test and orchestration surfaces produces an inert monument.

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **Live Process `lstart >= mtime` Parity:** Verifying a file on disk after editing a daemon or MCP server proves nothing if the running PID booted before the edit (`ps -o lstart=` vs `stat -c %Y`). Stale-process testing is a disguised form of `TEST_PROVEN_ONLY`.
2. **Negative Control Inversion:** A gate that passes every good fixture but fails to reject a deliberately injected poison payload (`EXERCISED_EMPTY`, broken anchor, or synthetic swallow) has zero discriminant power (`SEP = 0`) and is itself theater.
3. **Durable Suspend/Resume Gate Binding:** Every `RUNTIME_PROVEN` promotion emits a timestamped, SHA-pinned JSON receipt (`schema_version`, `git_head_sha`, `proof_class`, `veto_codes[]`, `axis_variance`, `foreign_cwd_ok`, `lock18_ratio`) so re-entry or crash recovery resumes strictly from verified evidence rather than memory prose.
4. **Dual TS/Python Wire Parity:** Any `HardVetoCode` or `ProofClass` change MUST update `schemas/fac_wire.json`, `fac-ts`, and `fac-py` together so cross-runtime gates never disagree on enum membership or variance epsilon (`1e-6`).

## 5. Cross-Domain Structural Isomorphisms

| Domain | Theater Shortcut | `FIC-AX-13` Verification Physics |
| :--- | :--- | :--- |
| **JESL v3 / Psychoscript / FATE** | Python `min(scores)` over prose summary | Effect-TS `fta-input-transformer` -> `-Infinity DecisionMatrix` -> durable `gate.approve` |
| **Compilers & Benchmarks (`AFMC v2`)** | `bootload_executed = bundle.ok`, `acp_receipt = None` | Real live `agy acp --stdio` paired trials with SHA-256 response receipts + `AfmcAnchor` audit |
| **Aerospace & Silicon** | Passing behavioral sim while leaving physical timing unchecked | Hard DRC/LVS & static-fire fail-closed abort lines overriding manual checklists |
| **Distributed Databases** | Checking `CREATE TABLE` exists (`ROW_AS_PROOF`) | Verifying out-of-band WAL write durability, crash recovery, and non-empty query distributions |

## 6. Failure Counterexamples & Graph Links
- **Real Incidents:** 2026-12-17 Quarantine Autopsy (`afmc_bench_v3.py`, `EpochSeal v7.2 ct3`, `pre_tool_read_fastpath.sh` CWD bug, `OVERNIGHT_AFMC_FIC_FIA_PRODUCTION_REPORT.md` napkin report); [[fic-ep-07-hybrid-fate-kernel-pipe-live-dogfood-and-tr19]].
- **Related Axioms:** [[fic-ax-03-zero-tensor-cosplay-and-stratified-horizons]], [[fic-ax-05-dual-polarity-anchor-and-repulsion-fields]], [[fic-ax-07-three-signal-anti-lobotomy-integrity]], [[fic-ax-09-ch-law-01-deterministic-substrate-truth]], [[fic-ax-14-dual-system-brain-enforcement]].
- **Provenance:** [[src-antigravity-host-forensics]], [[src-ag-setup-v72-codesign-audit]].
