---
type: fic-axiom
id: "FIC-AX-03"
name: "Zero Tensor Cosplay, Scale-Stratified Horizons & Derived Coordinate Alignment"
weight_tier: W5
importance_weight: "99"
relevance_score: "0.99"
memory_layer: subconscious_ssd
fcp_axis: "Multi-Scale Tensor Integrity & Horizon Stratification"
jesl_guard: "FIC-V2-02"
csa_ref: "csa:fic-fcp-pipeline"
tldr: "Never name a 4D/5D tensor in architecture docs while coding a 2D dot-product that drops half the axes, and never apply one flat uniform lookback cutoff across different resolution scales. Every named tensor axis must be genuinely populated and queried, every scale must carry its own proportional memory horizon, and cross-scale shared coordinates must be explicitly derived rather than naively concatenated."
impulse_root_cured: "Tensor theater (impressive multi-D labels backed by flat 2D loops) and uniform-horizon blindness that amputates macro anchors while drowning in micro noise."
anchor: "$FRACTAL_HOME/docs/ADVANCED_SOFTWARE_ARCHITECTURE_FUNDAMENTALS_BIBLE.md"
---

# FIC-AX-03 · Zero Tensor Cosplay, Scale-Stratified Horizons & Derived Coordinate Alignment (`W5` · Weight `99`)

## 1. The Raw Intuitive Mental Model (Workbook Pages + Telescoping Lenses)
Understand a tensor physically — zero abstract ivory-tower fog:
- A **1D Vector** is a single row of numbers (e.g., temperature measured at 10 timestamps).
- A **2D Matrix** is a single spreadsheet sheet: `Rows x Columns` (e.g., `500 coordinate bins x 6 signal channels`).
- A **3D Tensor** is a **multi-tab workbook**: stacked 2D matrices organized by page/tab (e.g., Tab 1 = Macro Scale, Tab 2 = Meso Scale, Tab 3 = Micro Scale — OR Tab 1 = Supply/Constraint, Tab 2 = Demand/Support, Tab 3 = Liquidity/Fuel).
- A **4D Tensor** is a **cabinet of workbooks** (e.g., stacking separate 3D subsystem tensors across Time, Entity, or Pipeline Stage so an upper engine reads ALL lower engines as one coherent multi-dimensional field!).

Now catch the **TWO classic ways normie code breaks tensors**:
1. **"Tensor Cosplay":** Writing `T[op, shape, phase, polarity, scale]` in the design doc, then writing Python code that ONLY computes `dot(op, friction)` — literally never populating `shape`, never branching on `phase`, never checking `polarity`! That's a 2D lookup table wearing a 5D Halloween costume.
2. **"Uniform-Horizon Amputation":** Putting a single constant `LOOKBACK = 6 turns` (or `LOOKBACK = 180 days`) across EVERY scale! Look what happens:
   - At the **micro scale**, 180 days is an absurd flood of useless noise;
   - At the **macro scale**, 180 days **amputates a critical 9-month untouched wall** sitting 200 days back!
   Every resolution scale in nature and software has its own proportional memory horizon!

```text
UNIFORM CUTOFF (BLIND TO MACRO + DROWNED IN MICRO):
  Macro (1D / Cross-Epoch): [====== 180d CUTOFF! X <-- 9-month fortress amputated!]
  Meso  (4H / Epoch):       [====== 180d =========]
  Micro (30m / Turn):       [====== 180d =========] (99% dead noise!)

SCALE-STRATIFIED HORIZON TENSOR (ZERO BLINDSPOTS, ZERO NOISE):
  Scale L3 (Macro / Cross-Epoch): [================================ 5y / All Epochs]
  Scale L2 (Meso  / Epoch):       [==================== 2y / Active Epoch + P-Pins ]
  Scale L1 (Short / Session):     [========== 6-12m / Last 6 Turns                 ]
  Scale L0 (Micro / Active Tool): [==== 3-6m / Live Tool Call + Unified Git Diff   ]
```

## 2. Exact Mechanical Formulation (Three Non-Negotiable Tensor Invariants)

### Invariant 1 — Active Axis Non-Degeneracy Proof (Zero Cosplay)
For every declared axis $d \in \{1, \dots, K\}$ of tensor $\mathcal{T} \in \mathbb{R}^{N_1 \times \dots \times N_K}$:
- **Population Gate:** Variance across axis $d$ on real fixture data must be strictly non-zero ($\text{Var}_d(\mathcal{T}) > 0$ — proving the axis isn't constant-filled or cloned across all slices).
- **Ablation Sensitivity Gate:** Zeroing or permuting axis $d$ MUST produce a measurable output delta ($\Delta_{\text{ablate}}(d) > \epsilon$) on at least one real benchmark scenario. If zeroing Axis 2 changes nothing, Axis 2 is **dead theater** — either wire it properly or delete it!

### Invariant 2 — Scale-Stratified Lookback Horizon Law
Define horizon capacity $H(s)$ strictly as a monotonic function of scale $s$:
$$H(S_{\text{macro}}) \gg H(S_{\text{meso}}) \gg H(S_{\text{short}}) \gg H(S_{\text{micro}})$$
Store untouched macro landmarks in an **`O(log N)` Interval Tree** with **zero time-based eviction** (eviction happens ONLY via entity FSM state transition `DEPLETED / BROKEN / TOMBSTONED`, NEVER because a fixed calendar clock ticked past `180` days!).

### Invariant 3 — Micro-Nuance #1: Non-Shared vs. Derived Shared Coordinates
This is the subtle trap that trips 90% of engineers building multi-scale tensors:
- Raw entities at Scale A (e.g., a coarse 4-hour zone, a whole subsystem module, or a macro epoch milestone) and Scale B (a fine 30-minute refinement, a single function, or a single tool call) **DO NOT natively share identical raw coordinates**!
- **Wrong fix:** Naively concatenating mismatched lists into a ragged blob, OR forcing micro entities onto coarse bins that destroy their sub-unit precision.
- **Right fix (Dual-Resolution Coordinate Projection):**
  1. Keep **exact native coordinates** in the `O(log N)` Interval Tree (e.g., `0.1`-unit precision or exact `file:start_line..end_line`) so precision refinement NEVER blurs!
  2. Project every active entity onto a **canonical shared coordinate grid** (e.g., quantized `501`-bin field or `16`-bit structural shape lattice) ONLY for **cross-scale confluence alignment** (`overlap_count`, `parent_contains_child`, `multi_scale_resonance`)!
  3. Preserve explicit **refinement parent-child edges** (`child_refines_parent`) so downstream solvers know when a micro feature sits *inside* a macro fortress (multiplicative confluence!) vs. floating orphaned in open space (low-probability noise!).

## 3. Why Base Weights Default to Flat Loops & Uniform Cutoffs (`impulse_root`)
1. Writing a single global constant (`MAX_ITEMS = 50`, `LOOKBACK_TURNS = 6`, `LOOKBACK_DAYS = 180`) is easy to type and never throws a syntax error.
2. In unit tests using tiny 20-bar or 5-turn synthetic fixtures, uniform cutoffs **pass 100% of tests**! The amputation bug ONLY becomes visible at realistic production scale (`500` turns, `24+` months of history, `100+` epochs) — which is why live aged-scale stress testing is mandatory.

## 4. Micro-Nuances That Bite Even Smart Engineers
1. **Explicit `ValidMask` Tensor Channel for Missing/Sparse Feeds:** Never fill missing external feeds or unavailable sensors with `0.0` indistinguishable from a measured `0.0`! Always pair numeric channels with a binary `ValidMask` channel (or explicit `NaN`-aware aggregation) so absent data cleanly redistributes weight across valid channels instead of dragging scores toward zero.
2. **Per-Entity Async Computation (Zero Uniform Cloned Attributes):** Never compute one global summary scalar (e.g., one global pressure or failure probability) and broadcast-clone it onto every slice in the tensor! Each entity/slice computes its own local state from its own surrounding field.
3. **Storage & Latency Scaling:** Sparse higher-dimensional tensors (e.g., `T_FIE_5D[op, shape(16), phase(6), pol(2), scale(6)]`) should be stored as compact bitmasks + indexed WAL rows (not dense empty multi-gigabyte arrays!) while still executing exact multi-axis tensor contractions at query time.

## 5. Cross-Domain Structural Isomorphisms (Same Law Across 4+ Disciplines)

| Domain | Scale-Stratified Horizon Tensor | Derived Shared Coordinate Projection | What Uniform Cutoff Destroys |
| :--- | :--- | :--- | :--- |
| **Agent Continuity Radar (`EpochSeal v7.2`)** | `L0` active diff + `L1` last 6 turns + `L2` epoch ckpt/P-pins + `L3` fork lineage & W5 FIC | `16`-bit structural shape lattice aligning code diffs, hook events, and W5 laws | Flat `[6 turns]` cutoff forgets a pinned boundary from 40 turns ago (`[[fic-ep-02-uniform-lookback-horizon-amputation]]`) |
| **Computer Vision (Feature Pyramid Networks)** | Multi-scale pyramid (`1/32` coarse semantics -> `1/4` crisp pixel edges) | Upsampled/projected spatial feature grid aligning coarse object boxes w/ fine edges | Single-resolution CNN misses either small objects or global scene context |
| **Fluid Dynamics / Automotive Aero CFD** | Adaptive multi-grid mesh (coarse far-field airflow + ultra-fine boundary layer at wing surface) | Conservative flux interpolation across coarse/fine grid faces | Uniform coarse grid misses stall vortex; uniform fine grid blows up memory 1,000x |
| **Financial / Physical Time-Series** | `1D` (5y) + `4H` (2y) + `1H` (12m) + `30m` (6m) + `15m` (8w) | Exact `0.1`-unit IntervalTree + canonical overlap-POI alignment grid | Flat `180d` cap blinds the engine to an untouched 9-month macro wall |

## 6. When To Apply vs. When NOT To Apply
- **MANDATORY WHEN:** Integrating signals across multiple timescales, abstraction layers, sensor modalities, or memory horizons (especially any `FCP`, `FIE`, search/retrieval, or dynamical modeling engine).
- **DO NOT OVER-ENGINEER WHEN:** Operating strictly within one uniform scale with a single scalar key (e.g., deduplicating recent log lines within the last 10 seconds).

## 7. Failure Counterexamples & Graph Links
- **Real Incident:** [[fic-ep-02-uniform-lookback-horizon-amputation]] (`LOOKBACK_DAYS={"240": 180}` blinded the engine to an untouched 9-month macro anchor).
- **Real Incident:** [[fic-ep-01-stale-substrate-regex-cosplay-overhaul]] (claiming a 4D tensor while never extracting Axis 1 `shape` in code).
- **Related Axioms:** [[fic-ax-01-parent-container-gpu-inpainting]], [[fic-ax-02-fcp-computation-floor]], [[fic-ax-07-three-signal-anti-lobotomy-integrity]].
- **Provenance:** [[src-advanced-swe-fundamentals-bible]], [[src-plutus-154-epoch-trajectory]], [[src-ag-setup-v72-codesign-audit]].
