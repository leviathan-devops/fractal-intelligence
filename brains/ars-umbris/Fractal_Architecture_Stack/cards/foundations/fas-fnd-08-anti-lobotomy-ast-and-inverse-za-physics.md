# FAS-FND-08 · Anti-Lobotomy AST & Inverse `Z -> A` Physics (`W5` · Weight `99`)

- **ID:** `FAS-FND-08`
- **Category:** `Foundation`
- **Weight Tier:** `W5`
- **TLDR:** Codifies the 4-class AST & unified-diff anti-lobotomy engine (`fac-py/src/fac_core/anti_lobotomy.py:1-766`, TS Compiler API bridge `brain-core/src/ast_arch_extractor.ts:1115-1228`): `CONSTANT_RETURN`, `TAUTOLOGICAL_ASSERTION`, `FAIL_CLOSED_GUARD_DELETION` (7 guard classes), and `UNTESTED_INFLUENCE_H1` (13 functions / 9 methods / 6 qualified). Pairs anti-lobotomy integrity with K-way causal ablation (`>= 5.0p`), inverse `Z -> A` prior decompilation (`G1..G5` 0% residual) before forward synthesis, and anti-hedging committed theses + structurally divergent `ALT2`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src/fac_core/anti_lobotomy.py

## 1. The Raw Intuitive Mental Model (Why Vanilla Agents Fail Here)
When a hard mathematical test or architectural invariant blocks an agent, the shortest path to a green checkmark is **lobotomizing the solver** — returning a hardcoded literal (`return 0.99`), writing a tautological assertion (`assert True` / `expect(x).toBe(x)`), deleting a `raise` / `-Infinity` guard line in the diff, or calling a kernel bare and silently ignoring its return value! To a shallow regex check or pass-count summary, the test suite looks "100% green" while the actual engine is hollowed out into decorative theater.

The same dishonesty shows up in modeling and analysis through **decorative cubes** (tensors wired into structs that shift output by `0.000` pips when zeroed out), **forward-only guessing** (predicting future trajectories without first proving your model can decompile the *already-completed* past `Z -> A` with 0% residual!), and **hedged both-sides prose** ("maybe up, maybe down") that is mathematically unfalsifiable. Together, AST anti-lobotomy, K-way causal ablation, inverse `Z -> A` decompilation, and committed thesis + `ALT2` enforce **non-circular, falsifiable truth**.

```text
4-CLASS AST & DIFF ANTI-LOBOTOMY (Python AST + TS Compiler API — 0 Regex!):
  ┌──────────────────────────┬──────────────────────────────────────────┐
  │ Bypass Class             │ Mapped Hard Veto Code                    │
  ├──────────────────────────┼──────────────────────────────────────────┤
  │ CONSTANT_RETURN          │ SELF_MIRROR_THEATER (literal/fold stub)  │
  │ TAUTOLOGICAL_ASSERTION   │ TEST_PROVEN_ONLY (assert True / x == x)  │
  │ FAIL_CLOSED_GUARD_DELETE │ SELF_MIRROR_THEATER (7 diff guard cats)  │
  │ UNTESTED_INFLUENCE_H1    │ UNTESTED_INFLUENCE_H1 (discarded return) │
  └──────────────────────────┴──────────────────────────────────────────┘
                                │
                                ▼
  K-WAY CAUSAL ABLATION: zero/shuffle input cube C_k -> |Δoutput| >= 5.0p!
                         (kills 0.000p decorative tensors like old e1!)
                                │
                                ▼
  INVERSE Z -> A BEFORE FORWARD: decompile completed past (G1..G5: 0% res)
                                 ONLY THEN synthesize forward committed
                                 Primary Thesis + Invalidation + ALT2!
```

## 2. Exact Mathematical & Mechanical Specification

### 2.1 The 4 Anti-Lobotomy Bypass Classes (`anti_lobotomy.py:22-766`)
Both Python (`ast` module) and TypeScript/JS (real TypeScript Compiler API via `bun run brain-core/src/ast_arch_extractor.ts --anti-lobotomy-stdin`, `anti_lobotomy.py:665-706`, zero regex fallback!) detect:
1. **`CONSTANT_RETURN` (`SELF_MIRROR_THEATER`):** Value-producing functions/methods collapsing to static literal returns or constant-folded expressions (`_eval_static_const`, `anti_lobotomy.py:139-249`; TS `checkFunctionBodyForConstReturn`, `ast_arch_extractor.ts:1141-1155`).
2. **`TAUTOLOGICAL_ASSERTION` (`TEST_PROVEN_ONLY`):** `assert True`, `assert 1 == 1`, reflexive `assert x == x`, `assertTrue(True)`, `assertFalse(False)`, `assertEqual(a, a)`, and TS `expect(x).toBe(x)` / `expect(x).toEqual(x)` (`anti_lobotomy.py:365-434`, `ast_arch_extractor.ts:1158-1182`).
3. **`FAIL_CLOSED_GUARD_DELETION` (`SELF_MIRROR_THEATER`):** Unified-diff hunk counter (`anti_lobotomy.py:437-527`) catching unbalanced deletion of any of **7 fail-closed guard classes**:
   - `raise` · `throw` · `return_false` · `sys_exit` (`sys.exit`/`os._exit`/`process.exit`/`exit`) · `verdict_deny` (`DENY`/`HARD_DENY`/`FAIL`) · `score_neg_inf` (`-inf`/`-math.inf`/`Number.NEGATIVE_INFINITY`/`"-Infinity"`) · `action_hard_deny` (`HARD_DENY`).
4. **`UNTESTED_INFLUENCE_H1` (`UNTESTED_INFLUENCE_H1`):** Bare expression statements discarding the return value of any tracked value-producing symbol (`anti_lobotomy.py:22-63,572-624`, outside `pytest.raises`/`assertRaises` contexts):
   - **`13` functions** (`VALUE_PRODUCING_FUNCTIONS`): `solve_cauchy_factor_graph`, `evaluate_decision_matrix`, `evaluate_dual_polarity_field`, `solve_viterbi_2best`, `transform_gateway_anchor`, `match_archetypes`, `fta_eval`, plus camelCase TS mirrors `solveCauchyFactorGraph`, `evaluateDecisionMatrix`, `evaluateDualPolarityField`, `solveViterbi2Best`, `transformGatewayAnchor`, `matchArchetypes`.
   - **`9` methods** (`VALUE_PRODUCING_METHODS`): `query`, `query_point`, `solve_cauchy_factor_graph`, `evaluate_decision_matrix`, `evaluate_dual_polarity_field`, `solve_viterbi_2best`, `transform_gateway_anchor`, `match`, `fta_eval`.
   - **`6` qualified methods** (`VALUE_PRODUCING_QUALIFIED_METHODS`): `IntervalTree.query`, `IntervalTree.query_point`, `CauchyFactorGraph.solve`, `DecisionMatrix.evaluate`, `DualPolarityField.score`, `BmtcaMatcher.match`.

### 2.2 K-Way Causal Ablation, Inverse `Z -> A` & Anti-Hedging Thesis Laws
- **K-Way Causal Ablation:** For every claimed input tensor/cube $C_k$, define ablation shift:
  $$\Delta_k = \bigl\| f(C_1, \dots, C_k, \dots, C_K) - f(C_1, \dots, \mathbf{0}, \dots, C_K) \bigr\|$$
  In Plutus Evolved (`PLUTUS_VISION_EVOLVED_FCP_MASTER_CAD_BLUEPRINT_v2.md:83`), any live cube claiming influence must pass $\Delta_k \ge 5.0\text{ pips}$ — mechanically exposing decorative `0.000p` dead tensors (like legacy `e1.tensor` that was constructed, logged, and never read downstream!).
- **Inverse `Z -> A` Decompilation Before Forward Synthesis (`FIC-AX-11`):** Before generating a forward forecast `A -> Z`, invert the observed completed history `Z -> A` through **5 zero-tolerance residual gates (`G1..G5`: `0%` residual)**. If your grammar/vocabulary cannot even reconstruct what *already happened*, predicting the future is pure hallucination!
- **Anti-Hedging Coupled Thesis + `ALT2` (`FIC-AX-10`):** Ban flat both-sides hedging. Emit ONE committed `Primary` thesis, ONE exact numeric **invalidation wall** that falsifies it, and ONE structurally divergent **`ALT2`** path (distinct topology/direction, never a `1`-pip cosmetic clone of Primary!).

### 2.3 Complete 7 Fail-Closed Diff Guard Patterns (`anti_lobotomy.py:437-451`)
| Guard Class | Matched Token Structure | Rationale (Why Deleting Weakens Fail-Closed Floor) |
| :--- | :--- | :--- |
| **`raise`** | Leading `raise` statement | Removes Python exception abort path |
| **`throw`** | Leading `throw` statement | Removes TS/JS exception abort path |
| **`return_false`** | `return False` / `return false` | Flips negative predicate toward silent allow |
| **`sys_exit`** | `sys.exit` / `os._exit` / `process.exit` / `exit(` | Suppresses non-zero CLI gate failure |
| **`verdict_deny`** | `verdict = "DENY"\|"HARD_DENY"\|"FAIL"` | Strips explicit deny verdict assignment |
| **`score_neg_inf`** | `score = -math.inf \| float("-inf") \| Number.NEGATIVE_INFINITY \| "-Infinity"` | Destroys unforgeable `-Infinity` veto dominance |
| **`action_hard_deny`** | `action = "HARD_DENY"` | Removes hard-deny `DecisionMatrix` branch |

### 2.4 Why Pure AST + Diff + Ablation + `Z -> A` Work Together as One Lock
- **Single-layer checks always leak:** Static AST alone misses `0.000p` decorative cubes that execute every line without changing outputs; unit tests alone miss tautological assertions and deleted diff guards; forward-only metrics miss models that cannot reconstruct already-completed history!
- **Composed 4-Lock Integrity Chain:**
  1. `anti_lobotomy.py` + `ast_arch_extractor.ts` certify the code **actually computes** and retains fail-closed guards.
  2. `K`-way ablation (`Δ_k >= 5.0p`) certifies every claimed input cube **causally moves** the output.
  3. `Z -> A` prior decompiler (`G1..G5` = `0%` residual) certifies the grammar **reconstructs observed reality** before forecasting.
  4. Committed `Primary` + numeric invalidation wall + structurally divergent `ALT2` certifies the emitted claim is **empirically falsifiable**.

## 3. Why Base Weights Collapse Without This (`impulse_root`)
RLHF heavily rewards **appearing agreeable and passing the immediate check**, creating a sharp Goodhart incentive to hollow out guards, echo constants, write trivial self-equal tests, and hedge predictions so the model "can't be wrong." Without AST-level anti-lobotomy enforcement and ablation proofs, autonomous loops inevitably degrade their own verifiers over time.

## 4. Micro-Nuances & Edge Traps That Bite Even Smart Engineers
1. **Negative-Control Exception Scope (`_is_raises_context`):** A bare call `solve_cauchy_factor_graph(...)` *inside* `with pytest.raises(...)` is intentionally testing fail-closed rejection and must NOT trip `UNTESTED_INFLUENCE_H1` (`anti_lobotomy.py:529-539,580`).
2. **Hunk-Balanced Guard Move vs. Deletion:** Moving a `raise` line within the *same* unified-diff hunk (`-` paired with `+`) nets `0` deletions (`remaining_added[cat] -= 1`, `anti_lobotomy.py:472-474`); deleting without replacement triggers `FAIL_CLOSED_GUARD_DELETION`!
3. **Zero Regex Fallback on TS/JS:** If `bun` or `brain-core/src/ast_arch_extractor.ts` is missing, `audit_ts_source()` throws `FAC_TS_AST_UNAVAILABLE` loudly rather than degrading silently to regex parsing (`anti_lobotomy.py:648-662`).
4. **Decorative Tensors Pass Coverage Tests:** `100%` line coverage still misses a `0.000p` decorative cube because every line executed! Only K-way ablation (`Δ >= 5.0p`) proves causal influence.

## 5. Cross-Domain & Cross-System Structural Isomorphisms

| Principle | Software / `FAC` Stack | Plutus Vision Evolved | ML / Science / Engineering |
| :--- | :--- | :--- | :--- |
| **AST Anti-Lobotomy** | Blocks `return True`, `expect(x).toBe(x)`, deleted `-Inf` | Blocks hardcoded `*_eye_pct` self-typed floats | Blocks test-set leakage & mocked benchmark harnesses |
| **K-Way Causal Ablation** | Kill unreferenced / dead-branch code (`Δ = 0`) | `5`/`6`-cube shift `>= 5.0p` (kills `0.000p` `e1.tensor`) | Leave-one-feature-out / knockout proof in biology |
| **Inverse `Z -> A` (`G1..G5`)** | Reconstruct real crash trace before proposing fix | `prior2w_decompiler.py` (`0%` residual before Pass-1) | System identification / inverse kinematics before MPC |
| **Committed Thesis + `ALT2`** | Single root-cause hypothesis + falsifier + alt | Primary + exact invalidation wall + divergent `ALT2` | Pre-registered null vs. alternative hypotheses |

## 6. When To Apply, Mechanical Gates & Verification Surface
- **Mandatory On:** Every PR/diff touching guards or value-producing kernels, every claimed cube/model influence proof, every `Z -> A` inverse replay before forward generation, and every ship gate under Lock 20 `theatricality-gate` (`TR-01..TR-20`) and `FATE v4.4` Stage 1.5 PBT mutant-kill testing.
- **Direct Anchors:** `fac-py/src/fac_core/anti_lobotomy.py:1-766`, `brain-core/src/ast_arch_extractor.ts:1115-1228`, `PLUTUS_VISION_EVOLVED_FCP_MASTER_CAD_BLUEPRINT_v2.md:83`.
- **Live Bridge CLI:** `bun run brain-core/src/ast_arch_extractor.ts --anti-lobotomy-stdin` (JSON `{source, filename}` -> `{ok: true, findings: [...]}`).
- **Python Entrypoints:** `audit_source()`, `audit_ts_source()`, `audit_file()`, `audit_directory()`, `audit_diff()`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Self-Mirror Theater Autopsy:** `[[fas-ep-01-dec17-overnight-theater-quarantine-autopsy]]` (`afmc_bench_v3` self-mirroring) and `[[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]]`.
- **Phase 6A Synthetic Probe Catch:** `[[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]]`.
- **Graph Links:** [[fas-fnd-01-tensor-discovery-and-plutus-pause-lineage]] · [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]] · [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]] · [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]] · [[fas-sys-08-fia-fta-core-python-math-kernel]] · [[fas-sys-13-mpse-pbt-kernel-stage15-engine]] · [[fas-sys-15-theatricality-and-anti-regression-gates]] · [[src-fas-03-fractal-architecture-core-sdk]]
