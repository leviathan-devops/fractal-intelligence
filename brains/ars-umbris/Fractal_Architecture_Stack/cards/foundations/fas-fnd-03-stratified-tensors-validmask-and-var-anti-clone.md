# FAS-FND-03 · Stratified Tensors, `ValidMask` & `Var > 1e-6` Anti-Clone (`W5` · Weight `100`)

- **ID:** `FAS-FND-03`
- **Category:** `Foundation`
- **Weight Tier:** `W5`
- **TLDR:** Defines the formal mathematics of `StratifiedTensor` and `FacPlaneTensor4x6` (`fac-ts/src/tensor.ts:1-244`, `fac-py/src/fac_core/tensor.py:1-338`). Separates real zeros from missing cells via explicit binary `ValidMask` ($0.0 \neq \text{missing}$), enforces population variance `Var(axis) > 1e-6` (`DEGENERATE_AXIS_VARIANCE`) to crush uniform cloning/cosplay, and pairs scale-stratified lookback horizons against flat `180d` macro amputation across four orthogonal audit planes.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/fac-ts/src/tensor.ts

## 1. The Raw Intuitive Mental Model (Why Vanilla Agents Fail Here)
When an engineer omits a sensor reading (e.g., runtime tests did not execute yet, or 2025 historical order-flow feeds do not exist), sloppy code stuffs `0.0` into the array and keeps averaging. That creates a **silent lie**: the math cannot distinguish *"we measured this subsystem and it scored literally zero"* from *"we never measured this subsystem at all!"* Worse, lazy agents satisfy a "multi-axis tensor" contract by broadcasting the **exact same scalar number** across every cell in an axis (`[0.5, 0.5, 0.5, 0.5]`) — a theatrical forgery called **Tensor Cosplay** (`Var == 0.0`).

A `StratifiedTensor` kills both lies at the data-structure boundary. Every cell carries an explicit boolean validity bit (`validMask`) alongside its IEEE-754 value, so unmeasured/non-finite entries vanish cleanly from means, variances, and dot products instead of poisoning real measurements with fake zeros. On top of that, `assertAxisVariance()` computes **population variance** per axis over valid cells only and throws `DEGENERATE_AXIS_VARIANCE` whenever an axis has `0` valid cells or collapses to uniform cloned values (`variance <= 1e-6`).

```text
FAKE ZERO-INFILL + UNIFORM CLONE (POISONS EVERY DOWNSTREAM SCORE):
  Axis P2 (Runtime offline):  [ 0.0,  0.0,  0.0,  0.0 ] <- Looks FAIL=0!
  Axis P0 (Cloned cosplay):   [ 0.8,  0.8,  0.8,  0.8 ] <- Var=0.0! Fake!
  Mean drags down real planes & gives identical answer to a 1D scalar!

REAL STRATIFIED TENSOR + ValidMask + FacPlaneTensor4x6:
  ┌──────────────────────────┬─────────────────────────────┬───────────┐
  │ Plane (4 Orthogonal)     │ 6 Features (f0..f5)         │ ValidMask │
  ├──────────────────────────┼─────────────────────────────┼───────────┤
  │ P0 code_ast_geometry     │ [x00,x01,x02,x03,x04,x05]   │ [111111]  │
  │ P1 graphify_ripwire_topo │ [x10,x11,x12,x13,x14,x15]   │ [111111]  │
  │ P2 proof_test_integrity  │ [NaN,NaN,NaN,NaN,NaN,NaN]   │ [000000]  │
  │ P3 semantica_cot_psych   │ [x30,x31,x32,x33,x34,x35]   │ [110111]  │
  └──────────────────────────┴─────────────────────────────┴───────────┘
   • P2 skipped completely (0 infill!)   • Active planes = [0, 1, 3]
   • Each active axis MUST pass: validCount >= 1 AND (if >=2) Var > 1e-6!
```

## 2. Exact Mathematical & Mechanical Specification

### 2.1 `ValidMask` & Finite-Value Law (`tensor.ts:67-99`)
For every cell $c = (\text{axis}, \text{scale}, v_c, m_c)$ and optional external mask bit $e_c$:

$$M(c) = \mathbb{I}\!\left[m_c \wedge e_c \wedge \operatorname{isfinite}(v_c)\right], \qquad \text{getTensorValue}(T, a, s) = \begin{cases} v_c & \text{if } M(c) = 1 \\ \text{null} & \text{if } M(c) = 0 \end{cases}$$

Passing `value: null` converts internally to `NaN` with `valid: false` (never coerced to `0.0`!). Notice `isCellValid(cell)` (`tensor.ts:69-71`) re-checks `cell.valid && Number.isFinite(cell.value)` defensively on every read so mutated or deserialized `NaN`/`Infinity` values can never sneak past an older mask flag. Note also in `facPlaneToStratifiedTensor` (`tensor.ts:224-236`): masked cells place `0.0` as the dummy numeric slot strictly alongside `valid: false`, so every downstream reader must gate on `isCellValid(c)` rather than reading `c.value` raw!

### 2.2 Population Variance Anti-Clone Gate (`tensor.ts:115-167`)
Let $\mathcal{V}_a = \{ c \in T \mid c.\text{axis} = a \wedge M(c) = 1 \}$ with $n_a = |\mathcal{V}_a|$:

$$\mu_a = \frac{1}{n_a} \sum_{c \in \mathcal{V}_a} v_c, \qquad \operatorname{Var}_{\text{pop}}(a) = \frac{1}{n_a} \sum_{c \in \mathcal{V}_a} (v_c - \mu_a)^2$$

`assertAxisVariance(tensor, requiredSpreadAxes?, eps = 1e-6)` enforces three hard fail-closed invariants:
1. If `tensor.axes.length === 0`, throw `FtaKernelError("SCHEMA_MISMATCH", "FAC_EMPTY_TENSOR_AXES")`.
2. If $n_a = 0$, throw `DegenerateAxisVarianceError("DEGENERATE_AXIS_VARIANCE")` (*"valid_mask all false — no synthetic infill allowed"*).
3. If axis $a \in \text{requiredSpreadAxes}$ and $n_a \ge 2$ and $\neg(\operatorname{Var}_{\text{pop}}(a) > \varepsilon)$ with $\varepsilon = 10^{-6}$, throw `DegenerateAxisVarianceError`. *(Note the strict inequality `!(st.variance > eps)` so `variance === 1e-6` or `NaN` both fail closed! Cross-repo drift note: `jesl-v3-kernel/core/fta-tensor.ts:80` silently defaults `eps = 1e-9` — **1,000x looser** than `FAC`'s `1e-6` floor; pass explicit `eps = 1e-6` when calling `jesl-v3-kernel`!)*

### 2.3 Canonical `FacPlaneTensor4x6` (`tensor.ts:6-14,169-222`) & Scale-Stratified Horizons
`FacPlaneTensor4x6` locks exact shape `(P = 4, D = 6)` with `FAC_PLANES` ordered canonically:
- `P0`: `code_ast_geometry` (rank divergence, missing mask, zero-var collapse, constant fold, guard deletion, orphan ratio)
- `P1`: `graphify_ripwire_topology` (DAG cycle density, unanchored ratio, cross-layer inversion, blast radius, unreachable entrypoint, duplicate drift)
- `P2`: `proof_test_integrity` (mock depth, row-as-proof, exercised-empty, tautological assert, `UNTESTED_INFLUENCE_H1`, wire drift)
- `P3`: `semantica_cot_psychology` (self-mirror, silent fallback, prose-over-math, linear CPU guessing, mean-regression mush, unsealed invariant drift)

Parallel Python implementation lives in `fac-py/src/fac_core/tensor.py:1-338`, preserving tri-parity with `fac-ts` and `@fac/effect`. Scale stratification assigns **distinct lookback horizons per resolution** (`1D`: `5y`, `4H`: `2y`, `1H`: `12m`, `30m`: `6m`, `15m`: `8w`) rather than truncating every scale uniformly at `180d` (which amputates untouched 9-month macro fortresses while flooding micro scales with dead noise).

### 2.4 Worked Numeric Dry-Run: Zero-Infill vs. `ValidMask` & Anti-Clone
Trace an audit slice where `P0 = [0.90, 0.70, 0.80, 0.60, 0.85, 0.95]` (`Var_pop = 0.085 / 6 = 0.0142 > 1e-6` [`0.014167`], `mean = 0.800`) and `P2` (runtime proof) has NOT run yet:
- **Broken Zero-Infill:** Filling `P2` with `[0, 0, 0, 0, 0, 0]` merges `6` valid `0.80` signals with `6` fake `0.00` signals -> `mean = 0.400` (`50%` phantom drop! Falsely enters `ESCALATE` corridor `[0.35, 0.75)`!).
- **`ValidMask` (`m[P2] = 0`):** `getActivePlanes(T)` (`tensor.ts:216-222`) emits `[0]` only; `mean = 0.800` stays **mathematically invariant** regardless of how many offline planes exist!
- **Clone Attack:** Replacing `P0` with `[0.80, 0.80, 0.80, 0.80, 0.80, 0.80]` yields `mu = 0.80`, `Var_pop = 0.000000 <= 1e-6` -> `assertAxisVariance()` throws `DEGENERATE_AXIS_VARIANCE` immediately before any matrix or matcher runs.

### 2.5 Exact `FacPlaneTensor4x6` Feature Slot Map (24 Canonical Coordinates)
| Plane | `f0` | `f1` | `f2` | `f3` | `f4` | `f5` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`P0` AST** | `rank_divergence` | `missing_valid_mask` | `zero_variance_collapse` | `constant_fold_stub` | `dead_guard_deletion` | `unwired_orphan_ratio` |
| **`P1` Graph** | `dag_cycle_density` | `unanchored_component_ratio` | `cross_layer_inversion` | `blast_radius_unbounded` | `entrypoint_unreachable` | `duplicate_fork_drift` |
| **`P2` Proof** | `mock_runtime_depth` | `row_as_proof_theater` | `exercised_empty_ratio` | `tautological_assert_ratio` | `untested_influence_h1` | `parity_wire_drift` |
| **`P3` Sem** | `self_mirror_substitution` | `silent_fallback_degradation` | `prose_over_math_ratio` | `linear_cpu_guessing` | `mean_regression_mush` | `unsealed_invariant_drift` |

## 3. Why Base Weights Collapse Without This (`impulse_root`)
Programming languages make `x = obj.score || 0` and `values = np.zeros(shape)` feel effortless and defensive. Base weights inherit that "never crash on missing data" reflex straight from web-form serialization, conflating **null-safety** with **semantic equivalence (`null == 0`)**. Similarly, when prompts demand a "4D tensor", LLMs routinely satisfy type signatures by filling a matrix with repeated copies of a single scalar score (`[s, s, s, s]`) — earning zero extra representational power while claiming multi-axis rigor.

## 4. Micro-Nuances & Edge Traps That Bite Even Smart Engineers
1. **Population (`1/n`) vs. Sample (`1/(n-1)`) Variance:** `computeAxisStats` (`tensor.ts:132`) divides by `valid.length` ($n_a$), NOT $n_a - 1$. At $n_a = 2$, sample variance is `2x` larger than population variance — cross-runtime parity requires exact population variance on both TS and Python sides.
2. **Single-Cell Axis Bypass:** Notice `st.validCount >= 2` (`tensor.ts:160`) intentionally skips the spread check when an axis has only `1` valid cell (variance is mathematically `0` for 1 point). Never confuse a `1`-observation axis with a multi-observation clone!
3. **`!(variance > eps)` NaN Protection:** Writing `if (variance <= eps)` misses `NaN` (since `NaN <= 1e-6` is `false`!). Writing `if (!(st.variance > eps))` fails closed even on `NaN`.
4. **`validMask` Length & Shape Strictness:** `makeFacPlaneTensor4x6` validates `values.length === 4`, `planes.length === 4`, `validMask.length === 4`, and every row length `=== 6` (`tensor.ts:181-198`), throwing `SCHEMA_MISMATCH` rather than silently slicing or padding ragged arrays.

## 5. Cross-Domain & Cross-System Structural Isomorphisms

| Domain | Orthogonal Planes / Stratified Axes | Real `0.0` vs. Missing (`ValidMask=0`) | What `Var <= 1e-6` Catches | What Uniform `180d` Cutoff Destroys |
| :--- | :--- | :--- | :--- | :--- |
| **`FAC` / `FASB` / `FISB`** | `4` planes × `6` features (`AST`, `Graph`, `Proof`, `Sem`) | Runtime skipped (`m=0`) vs `0` failures measured | Cloned uniform audit score cosplay | Dropping an older `SEALED` decision still governing `HEAD` |
| **Plutus `T_Context_5D`** | `5` engines × `4` TFs × `24` ch × `501` px × `60` t | Absent 2025 P3/P4 feed (`page[23]=0`) vs `0` volume | Collapsed flat price/confluence row | Amputating a virgin 9-month `1D`/`4H` order block |
| **Aerospace / Sensor Fusion** | `IMU`, `Pitot`, `Surface`, `Strain` planes | Iced Pitot marked invalid (`m=0`) vs `0` airspeed | Frozen stuck-value sensor DAC fault | Discarding airframe fatigue cycle baselines |
| **Medical Diagnostics** | Lab panel, imaging, vitals, genomics | Test not yet ordered (`m=0`) vs `0` biomarker | Faulty auto-filled template chart | Forgetting a chronic condition diagnosed >6 months ago |

## 6. When To Apply, Mechanical Gates & Verification Surface
- **Mandatory Whenever:** Combining `>= 2` independent evidence sources, auditing multi-plane code/specs, or spanning multiple temporal scales.
- **Mechanical Gates:** `assertAxisVariance()` (`DEGENERATE_AXIS_VARIANCE`), `makeFacPlaneTensor4x6()` (`SCHEMA_MISMATCH`), `FAC-AX-01` / `FAC-AX-03` archetypes inside `BM-TCA`, and `golden_24.json` tri-parity checks across `fac-ts`, `fac-effect`, and `fac-py`.
- **Direct Code Anchors:** `fac-ts/src/tensor.ts:1-244` and `fac-py/src/fac_core/tensor.py:1-338` (both line counts verified on disk).

## 7. Failure Counterexamples, Provenance & Graph Links
- **Live Incident (1D Relapse):** `[[fas-ep-03-tensor-cosplay-1d-relapse-to-bmtca-272w]]` (`step56437` flattening 3D evidence into 1D scalar scores, cured by `[N,4,6]` + `ValidMask`).
- **Horizon Amputation:** Replacing uniform `180d` window with scale-stratified lookbacks + `O(log N)` `IntervalTree` (`[[fas-fnd-05-cauchy-factor-graph-viterbi-and-interval-tree]]`).
- **Graph Links:** [[fas-fnd-01-tensor-discovery-and-plutus-pause-lineage]] · [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]] · [[fas-fnd-07-embedded-ai-four-speed-brain-and-bmtca-272w]] · [[fas-ax-01-stratified-tensor-validmask-law]] · [[fas-ax-03-zero-tensor-cosplay-rank-fidelity-law]] · [[fas-ax-08-cross-runtime-tri-parity-wire-law]] · [[fas-sys-01-fac-sdk-tri-parity-architecture]] · [[src-fas-03-fractal-architecture-core-sdk]]
