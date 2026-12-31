# FAS-FND-04 · Exhaustive `-Infinity` Decision Matrix (`W5` · Weight `100`)

- **ID:** `FAS-FND-04`
- **Category:** `Foundation`
- **Weight Tier:** `W5`
- **TLDR:** Specifies the exhaustive Cartesian `DecisionMatrix` (`fac-ts/src/decision_matrix.ts:1-217`, `fac-py/src/fac_core/decision_matrix.py:1-260`) where hard vetoes dominate algebraically BEFORE any sum or semantic score (`-Infinity + p_sem = -Infinity`). Covers the 4-state `ProofClass` lattice, all 12 `HARD_VETO_CODES`, `semanticFloor=0.75` / `denyCeiling=0.35` blending rules, tagged JSON wire encoding (`"-Infinity"`, `"Infinity"`, `NaN` banned), and `>= 3σ` paired enter/exit hysteresis deadbands.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/fac-ts/src/decision_matrix.ts

## 1. The Raw Intuitive Mental Model (Why Vanilla Agents Fail Here)
In a weighted-sum rubric (`score = 0.7 * semantic_praise + 0.3 * safety`), a charismatic explanation (`0.99`) or 50 passing unit tests can mathematically outvote a fatal structural defect (like `EXERCISED_EMPTY` or `SELF_MIRROR_THEATER`). Engineers try to patch that by bumping penalty weights to `-10` or `-50` — which still stays **compensatory**: stack enough glowing secondary features and the forbidden ship gate turns green anyway!

The Fractal `DecisionMatrix` replaces compensatory scoring with **IEEE-754 non-compensatory dominance (`-Infinity`)**. Any active `HardVetoCode` OR non-`RUNTIME_PROVEN` `ProofClass` snaps the cell immediately to `action = "HARD_DENY"` and `score = -Infinity` *before* `tensorMean` or `semanticScore` is ever read. Because $-\infty + p = -\infty$ and $e^{-\infty} = 0.0$ identically, no amount of downstream semantic confidence (`:8090`), prose justification, or partial test score can ever rescue a vetoed cell.

```text
COMPENSATORY WEIGHTED SUM (VETOABLE BY GLOWING PROSE):
  0.2*(-1.0 EXERCISED_EMPTY) + 0.8*(+0.99 semantic_praise) = +0.592 -> OK?

NON-COMPENSATORY -Infinity DECISION MATRIX (decision_matrix.ts:96-184):
  INPUTS: (ProofClass, hardVetoes[], StratifiedTensor, semanticScore?)
                          │
                          ▼
  ┌──────────────────────────────────────────────────────────────────────┐
  │ GATE 1 · HARD VETO & PROOF CLASS DOMINANCE (CHECKED BEFORE SUM!)     │
  │  • EXERCISED_EMPTY -> adds EXERCISED_EMPTY     ──┐                   │
  │  • TEST_PROVEN_ONLY -> adds TEST_PROVEN_ONLY   ──┼─► HARD_DENY       │
  │  • BROKEN (empty codes) -> adds SCHEMA_MISMATCH──┤   score = -Inf    │
  │  • Any of 12 HARD_VETO_CODES present           ──┘   (UNFORGEABLE!)  │
  └──────────────────────────┬───────────────────────────────────────────┘
                             │ 0 vetoes & RUNTIME_PROVEN
                             ▼
  ┌──────────────────────────────────────────────────────────────────────┐
  │ GATE 2 · VALID-CELL CHECK (0 valid finite -> POSITIVE_CONTROL_ZERO)  │
  │  Bounds check: finite(ceiling) && finite(floor) && ceiling < floor   │
  └──────────────────────────┬───────────────────────────────────────────┘
                             │ tensorMean = mean(validCells)
                             ▼
  ┌──────────────────────────────────────────────────────────────────────┐
  │ GATE 3 · BOUNDED ZONE ROUTING (denyCeiling=0.35, semanticFloor=0.75) │
  │  • score <= 0.35 (or non-finite sem) ─► HARD_DENY  (score = -Inf)    │
  │  • 0.35 < score < 0.75               ─► ESCALATE   (0.5*(tm+sem))    │
  │  • score >= 0.75                     ─► ALLOW      (0.5*(tm+sem))    │
  │  (If semanticScore omitted: route directly on tensorMean!)           │
  └──────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

### 2.1 Dominance Equation & Exact Constants (`decision_matrix.ts:13-40,96-184`)
Let $\mathcal{V} \subseteq \text{HARD\_VETO\_CODES}$ be the expanded veto set including `ProofClass` implications (`EXERCISED_EMPTY`, `TEST_PROVEN_ONLY`, or `BROKEN` defaulting to `SCHEMA_MISMATCH` if empty):

$$S(P, \mathcal{V}, T, p_{\text{sem}}) = \begin{cases} -\infty & \text{if } |\mathcal{V}| > 0 \;\vee\; |\mathcal{V}_T| = 0 \;\vee\; \neg(\text{ceil} < \text{floor}) \;\vee\; s_{\text{gate}} \le \text{ceil} \\ \frac{1}{2}(\mu_T + p_{\text{sem}}) & \text{if } p_{\text{sem}} \text{ defined and } p_{\text{sem}} > \text{ceil} \\ \mu_T & \text{if } p_{\text{sem}} \text{ undefined and } \mu_T > \text{ceil} \end{cases}$$

with defaults `semanticFloor = 0.75` and `denyCeiling = 0.35` (`decision_matrix.ts:131-132,197`). Notice the **asymmetry of blending**: `0.5 * (tensorMean + sem)` runs **strictly when `0` vetoes exist AND `sem > 0.35`** — semantic judgement refines ambiguous or healthy cells (`ESCALATE` vs `ALLOW`), never overrides hard failure!

### 2.2 The 4 `ProofClass` Lattice & All 12 `HARD_VETO_CODES`
- **`PROOF_CLASSES` (4):** `RUNTIME_PROVEN`, `EXERCISED_EMPTY`, `TEST_PROVEN_ONLY`, `BROKEN` (`decision_matrix.ts:13-18`). Only `RUNTIME_PROVEN` can pass Gate 1. *(Reconciliation with `FIC-AX-13`: the conceptual 5-tier human epistemic ladder maps onto this live 4-class wire enum — live runtime-verified claims occupy `RUNTIME_PROVEN`, empty runs map to `EXERCISED_EMPTY`, unit/mock/static-only claims collapse into `TEST_PROVEN_ONLY`, and unverified/speculative/failed tiers collapse into `BROKEN` -> `-Infinity HARD_DENY`.)*
- **`HARD_VETO_CODES` (12, `decision_matrix.ts:22-35`):**
  1. `EXERCISED_EMPTY` (ran entrypoint but emitted zero real artifacts/work)
  2. `TEST_PROVEN_ONLY` (unit tests/mocks only, zero live runtime proof)
  3. `ROW_AS_PROOF` (`COUNT(*) >= 1` DB row presence cited as behavioral proof)
  4. `SELF_MIRROR_THEATER` (constant return / compiler mirroring / guard deletion)
  5. `LOCK18_OVERHEAD_BREACH` (boot/context conduit exceeds token overhead budget)
  6. `HOOK_CWD_DEFECT` (hook resolves paths against wrong working directory)
  7. `REPORT_GATE_FAIL` (prose slop / missing required provenance fields)
  8. `UNTESTED_INFLUENCE_H1` (bare call discards return of value-producing kernel)
  9. `SCHEMA_MISMATCH` (unknown enum, bad bounds, cycle, decay violation, invalid wire)
  10. `POSITIVE_CONTROL_ZERO` (0 valid finite evidence cells or dead substrate index)
  11. `DEGENERATE_AXIS_VARIANCE` (`Var(axis) <= 1e-6` or empty valid mask)
  12. `UNANCHORED_FACTOR_GRAPH` (connected component has 0 hard anchors)

### 2.3 Tagged JSON Wire Encoding & Hysteresis Deadbands
Standard JSON (`RFC 8259`) cannot represent `-Infinity`, `Infinity`, or `NaN` — `JSON.stringify(-Infinity)` silently corrupts `-Infinity` into **`null`**, turning a fatal hard veto into an innocent missing value! `encodeWireScore` / `decodeWireScore` (`decision_matrix.ts:43-62`, `decision_matrix.py:55-76`) enforce tagged wire parity:
- `-Infinity` ↔ `"-Infinity"` (exact string token)
- `+Infinity` ↔ `"Infinity"` (exact string token)
- `NaN` → **FORBIDDEN** (`SCHEMA_MISMATCH` thrown immediately on both encode and decode!)

For continuous metrics entering discrete matrix buckets (SWE Bible `§5 D004`, `§7.1 D007`), single knife-edge thresholds (`x >= 0.75`) chatter wildly under noise. Pair every bucket transition with an **enter/exit hysteresis deadband** of width $\Delta_h = \theta_{\text{enter}} - \theta_{\text{exit}} \ge 3\sigma$, matching the `denyCeiling=0.35` vs `semanticFloor=0.75` uncertain escalation corridor (`0.40` wide deadband!).

## 3. Why Base Weights Collapse Without This (`impulse_root`)
LLMs optimize smooth cross-entropy over soft logits — nothing in transformer training penalizes compensatory trade-offs (`"overall it looks 85% great, just one small missing live test"`). Furthermore, standard JSON serializers encourage `"score": null` or `0.0` defaults, silently stripping `-Infinity` during IPC between Python, TypeScript, and Effect-TS services.

## 4. Micro-Nuances & Edge Traps That Bite Even Smart Engineers
1. **`JSON.stringify(-Infinity) === "null"` Trap:** Passing raw `DecisionCell` objects directly across `bun`/`python` subprocess pipes without `toWireDecisionCell()` destroys the veto into `null`! Always serialize via tagged `WireDecisionCell`.
2. **Boundary Conditions Are Closed-Deny:** `sem <= ceiling` (`0.35` itself) and `tensorMean <= ceiling` return `HARD_DENY` (`-Infinity`); `sem < floor` (`0.75` itself passes to `ALLOW`) triggers `ESCALATE`.
3. **Unknown Enum Fails Loudly:** Passing an unrecognized `proofClass` or `hardVetoCode` throws `FtaKernelError("SCHEMA_MISMATCH")` (`decision_matrix.ts:97-104`) — zero silent ignore of misspelled veto codes!
4. **High `tensorMean` With Low `semanticScore`:** Notice Gate 3 checks `sem <= ceiling` *before* blending `0.5 * (tensorMean + sem)`. Even `tensorMean = 1.0` paired with `semanticScore = 0.35` yields `HARD_DENY (-Infinity)`, preventing deterministic structural greens from masking a severe `:8090` semantic veto!
5. **`semanticScore` Undefined Behavior:** When `:8090` is omitted (`undefined`), the matrix does NOT fail closed or invent `0.5`; it routes deterministically on `tensorMean` alone against `(0.35, 0.75)` (`decision_matrix.ts:169-189`).

## 5. Cross-Domain & Cross-System Structural Isomorphisms

| Domain | Unforgeable `-Infinity` Veto | Compensatory Trap It Kills | Deadband / Hysteresis Corridor |
| :--- | :--- | :--- | :--- |
| **`FAC` / `FASB` / `FISB`** | `12 HARD_VETO_CODES` (`EXERCISED_EMPTY`, `ROW_AS_PROOF`) | "100 unit tests passed, skip live run" | `0.35` deny / `0.75` allow (`ESCALATE` to `:8090`) |
| **Aviation Pre-Flight Go/No-Go** | Engine fire / hydraulic leak = NO-GO | "Great weather and fuel reserve" outvoting leak | Dual-threshold sensor warning vs. trip latch |
| **Banking / Payment Ledger** | Signature mismatch / insufficient balance | "VIP customer with 10y loyalty" bypassing check | `>= 3σ` fraud review band between allow/block |
| **Plutus Vision `E2`/`E3`** | Red-folder news blackout / broken parent wall | "Pretty 5m candle" trading straight into FOMC | Enter vs. exit regime flip deadband (`>= 3σ`) |

## 6. When To Apply, Mechanical Gates & Verification Surface
- **Mandatory Whenever:** Combining hard safety/architectural invariants with soft scores (`:8090`, `BM-TCA`, or empirical metrics), or passing scores across TS/Effect/Python boundaries.
- **Verification Surface:** `fac-ts/src/decision_matrix.ts:1-217`, `fac-py/src/fac_core/decision_matrix.py:1-260`, `golden_24.json` wire parity tests, Lock 20 `theatricality-gate`, and `[[fas-sys-12-jesl-v3-kernel-effect-runtime]]` `fta-eval`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Classic Bypass:** Deleting a `-Infinity` guard line in a unified diff — caught deterministically by `anti_lobotomy.py:446` (`score_neg_inf` / `action_hard_deny` guard-deletion class in `[[fas-fnd-08-anti-lobotomy-ast-and-inverse-za-physics]]`).
- **Compensatory Regression:** Allowing a soft semantic override to rescue `TEST_PROVEN_ONLY` or `EXERCISED_EMPTY` (`[[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]`).
- **Graph Links:** [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]] · [[fas-fnd-05-cauchy-factor-graph-viterbi-and-interval-tree]] · [[fas-fnd-08-anti-lobotomy-ast-and-inverse-za-physics]] · [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]] · [[fas-ax-08-cross-runtime-tri-parity-wire-law]] · [[fas-sys-01-fac-sdk-tri-parity-architecture]] · [[fas-sys-12-jesl-v3-kernel-effect-runtime]] · [[src-fas-03-fractal-architecture-core-sdk]]
