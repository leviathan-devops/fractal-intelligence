# BUILD-MPSE-01 · FIA Engine Stateful Effect-TS Fractal Planner

**Target:** `$FRACTAL_HOME/packages/fia-engine/docs/FIA_ENGINE_SPEC.md`
**Class:** `product_cli` · **Weight:** W5 · **Layer:** `build_spec_audit`
**Bound axioms:** `FIC-AX-01`, `FIC-AX-05`, `FIC-AX-09`, `FIC-AX-10`

## 1. Cognitive Claim & Target Identity

The FIA Engine (`@fia/engine` v1.0.0) is a stateful, multi-turn Effect-TS
fractal planner that composes frozen `@fac/core` and `@fac/effect` as its
only mathematical substrate. It is not a standalone math library and not a
prose orchestration wrapper: every tensor, decision matrix, polarity field,
Cauchy factor graph, and 2-best Viterbi solver is imported from the frozen
`@fac/core` package, with `FacTensorService`, `FacDecisionService`, and
`FacDagService` composed from `@fac/effect`.

Core cognitive claim: planning must solve parent containers first, then
propagate hard structural constraints as non-negotiable dominance barriers
before any variance or scoring runs. The spec forbids:
- shadow math classes duplicating `@fac/core` primitives;
- YAML files or YAML frontmatter anywhere in the package;
- flattening non-finite wire scores through `Math.tanh`;
- substring `.includes()` matching for repulsion walls;
- synthetic infill for absent connector data;
- writes into `plutus-vision-evolved`, `fractal-architecture-core`,
  `jesl-v3-kernel`, `fasb-cli`, or `fisb-cli`.

## 2. Bound Ars Umbris Axioms & Semantica Invariants

- **FIC-AX-01 (Parent-Container Anchor-First):** `step()` must check
  `parentAnchors.length > 0` before touching tensors or solvers. Empty
  anchors raise `FiaUnanchoredSessionError` (`code: "UNANCHORED_FACTOR_GRAPH"`,
  `action: "HARD_VETO"`, `score: "-Infinity"`).
- **FIC-AX-05 (Dual-Polarity Coupled Fields):** persistent `+1` anchors and
  `-1` repulsion walls are stored with exact IEEE-754 conservation
  (`|reloaded - original| === 0`, `∂w/∂epoch === 0`).
- **FIC-AX-09 (Deterministic Substrate Compilation):** all structural rules
  are compiled into SQLite-WAL state, a deterministic SHA-256 `stateSha256`,
  live Python-to-TypeScript parity against `fia-fta-core`, and fail-closed
  CLI exit `0` or `2` — never narrated from prose memory.
- **FIC-AX-10 (Structural Commitment):** hard-veto dominance commits cleanly
  to `-Infinity`; it never averages conflicting evidence into mush.

## 3. Architecture Diagram — One-Way Plane Stack

```text
┌────────────────────────────────────────────────────────────────┐
│ FIA ENGINE · ONE-WAY PLANE STACK · BUN/EFFECT/SQLITE-WAL      │
├────────────────────────────────────────────────────────────────┤
│ L4 CLI · 7 JSON verbs · exit 0 | 2 fail-closed                │
│    freeze-anchor add-wall step inspect swe-plan plutus-eval   │
│    parity-check                                               │
├────────────────────────────────────────────────────────────────┤
│ L3 CONNECTORS · SweFia (JESL card + ripwire) | Plutus RO      │
├────────────────────────────────────────────────────────────────┤
│ L2 PLANNER · Anchors -> ValidMask -> Matrix -> Variance ->    │
│    Cauchy IRLS -> Viterbi 2-Best -> Polarity -> WAL commit    │
├────────────────────────────────────────────────────────────────┤
│ L1 STORE · fia_state.sqlite WAL · busy_timeout=15000 · SHA256 │
├────────────────────────────────────────────────────────────────┤
│ L0 FROZEN @fac/core + @fac/effect · ZERO SHADOW MATH CLASSES  │
└────────────────────────────────────────────────────────────────┘
```

The stack is strictly one-way: L4 verbs call L3 connectors, L3 connectors
call L2 planner, L2 planner commits through L1 store, and every layer
depends downward on L0 frozen substrates.

## 4. Stateful Execution Order & Mathematical Laws

Execution order inside `step()` is rigid and fail-closed:

1. **Parent-Before-Leaf gate.** Anchors are checked before tensor work.
2. **DecisionMatrix hard-veto dominance.** Runs on the normalized
   `StratifiedTensor` before variance scoring and Cauchy solving.
3. **Axis variance gate.** `assertAxisVariance(tensor, requiredSpreadAxes,
   varianceEps)` rejects zero-valid axes and degenerate spread axes
   (`validCount < 2` or `variance <= eps`) by routing
   `DEGENERATE_AXIS_VARIANCE` through `DecisionMatrix` to `HARD_VETO`.
4. **Cauchy IRLS anchor invariant.** `scaleC = 1.0`, `maxIter = 80`,
   `tol = 1e-7`; disconnected unanchored components preserve and rethrow
   `UnanchoredFactorGraphError` (`code === "UNANCHORED_FACTOR_GRAPH"`).
5. **Exact 2-best Viterbi & dual polarity.** Primary path, runner-up path,
   margin, and `-Infinity` barriers are preserved exactly.

Parent-anchor law:

$$
\text{parentAnchors}(s) = \emptyset \implies
\mathrm{step}(s) = \mathrm{HARD\_VETO},\quad
\mathrm{score}(s) = -\infty
$$

Hard-veto dominance over downstream solvers:

$$
\min_{c \in \mathrm{cells}(M)} \mathrm{score}(c) = -\infty
\implies \mathrm{factorSolution}(s) = \emptyset \;\wedge\;
\mathrm{trajectory}(s) = \emptyset
$$

Zero-epoch-decay polarity and parity ceiling:

$$
\left| w_{\mathrm{reloaded}} - w_{\mathrm{original}} \right| = 0
\;\wedge\;
\left| \Delta_{\mathrm{py,ts}} \right| < 10^{-6}
$$

## 5. Numerical & Persistence Contracts

Derived constants in §4 fix the numerical envelope:

| Constant | Value | Role |
| :--- | :---: | :--- |
| `DEFAULT_SQLITE_BUSY_TIMEOUT_MS` | `15000` | WAL contention ceiling |
| `DEFAULT_VARIANCE_EPS` | `1e-6` | Spread threshold |
| `DEFAULT_CAUCHY_SCALE_C` | `1.0` | Parity default |
| `DEFAULT_CAUCHY_MAX_ITER` | `80` | IRLS cap |
| `DEFAULT_CAUCHY_TOL` | `1e-7` | Convergence tol |
| `MAX_PARITY_ABS_DIFF` | `1e-6` | Py-to-TS ceiling |
| `SHA256_HEX_LEN` | `64` | Hash/receipt length |

Atomic SQLite-WAL commit: every `freezeAnchor`, `addRepulsionWall`, and
`step` runs inside a transaction with `PRAGMA journal_mode=WAL`,
`PRAGMA busy_timeout=15000`, and `PRAGMA foreign_keys=ON`, computing a
deterministic SHA-256 `stateSha256`. Every `loadState()` / `maybeLoadState()`
recomputes `stateSha256` over anchors, polarity forces, and decision
snapshots, throwing `FiaParityError` on out-of-band edits including
`parent_anchors` or dual-column `polarity_forces` tampering.

Fail-closed errors in `src/types.ts` cover invalid 64-hex hashes, missing
sessions (`FiaStateNotFoundError`), anchor mutation without a valid
`overrideReceiptSha` (`FiaAnchorTamperError`), malformed JSON (`FiaSchemaError`),
and numerical drift (`FiaParityError`).

## 6. Domain Connectors & Non-Collapse Contracts

- **`SweFiaConnector` (`src/connectors/swe.ts`):** validates pure-JSON
  `AtomicJeslBugCard.v2` cards (`$schema`, `bug_id`, `severity`,
  `hard_veto_code`, `quote_sha256`, `ripwire_callers`, `ripwire_blast_hops`,
  `jesl_verify_card`, `fta_eval_spec`, `pass2_fcp_enrichment`). Propagates
  `pass2_fcp_enrichment.hard_vetoes` and non-finite `"-Infinity"` scores into
  `DecisionMatrix` hard vetoes while keeping non-finite wire scores masked
  `valid: false` (never flattened via `Math.tanh`). Optionally invokes live
  `ripwire` via `Bun.spawnSync` with piped stdio. Adds `-1` repulsion walls
  using exact `bugId` token-boundary matching (never substring `.includes()`).
  Orders findings upstream-to-downstream via `FcpDag`. Builds a 3-axis
  stratified evidence tensor (`severity`, `blast_radius`, `caller_fanout`)
  plus an optional 4th `triage_confidence` axis only when at least one card
  carries a finite `pass2_fcp_enrichment` score, keeping absent cards masked
  `valid: false` with zero synthetic infill.
- **`PlutusFiaConnector` (`src/connectors/plutus.ts`):** read-only adapter over
  `data/tv-bars-evolved/` (`D`, `240`, `60`, `30`). Enforces wire-format
  allowlists on `pair`, `month`, `pairPrefix`, and `monday` plus confined
  `Path.resolve()` containment checks blocking directory traversal. Builds a
  4-timeframe `StratifiedTensor` (`1D`, `4H`, `1H`, `30m`), freezes HTF
  catalyst anchor hashes (optional `p3_p4_live` keeps unavailable feeds masked
  `valid: false`), solves cross-timeframe Cauchy coupling anchored at the `1D`
  close midpoint, and decodes 2-best Viterbi trajectories (`BULL`, `RANGE`,
  `BEAR`). Never writes to `plutus-vision-evolved/`.

## 7. Failure Counterexamples & Verification Gate

**Counterexample A — leaf-first planning.** A session with zero parent
anchors that proceeds to tensor normalization and Cauchy IRLS would emit a
plausible score without a container. The spec instead raises
`FiaUnanchoredSessionError` with `HARD_VETO` and `score = -Infinity`.

**Counterexample B — averaging a hard veto.** A `DecisionMatrix` containing
one vetoed cell (`-Infinity`) plus high-scoring cells must not average toward
a finite positive score; dominance commits to `HARD_VETO`, `factorSolution:
null`, `trajectory: null`, persisted to WAL.

**Counterexample C — prose or shadow math.** Re-implementing a local
`StratifiedTensor` or `CauchyFactorGraph` class, or emitting YAML, violates
§1 and §L0. Type errors, YAML files, or shadow classes are hard-blocking.

**Counterexample D — substring wall collision.** Using `.includes(bugId)` to
place a `-1` repulsion wall would match `bug-a` inside `bug-ab`, poisoning
unrelated findings; token-boundary matching is mandatory.

**Counterexample E — wire-score flattening.** Passing `"-Infinity"` through
`Math.tanh` to obtain a finite score erases the veto; non-finite wire scores
stay masked `valid: false` while hard vetoes propagate to `DecisionMatrix`.

**Counterexample F — out-of-band SQLite edit.** Direct edits to
`parent_anchors` or dual-column `polarity_forces` break the recomputed SHA-256
`stateSha256`, so `loadState()` throws `FiaParityError` rather than trusting
corrupted state.

**Verification gate (hard-deny):**

| Layer | Command / Check | Hard-Deny Condition |
| :---: | :--- | :--- |
| `L0` | `bunx tsc --noEmit`, zero YAML, zero shadow classes | Any error, YAML, shadow class |
| `L1` | `tests/planner.test.ts` | Any failed assertion or `|dw| !== 0` |
| `L2` | `tests/parity.test.ts` vs `fia-fta-core` | Drift `>= 1e-6` or skipped subprocess |
| `L3` | `tests/connectors.test.ts` + `/tmp` CLI | Any stub, mock, Plutus write, CLI crash |
| `L4` | `fasb audit`, `fisb audit`, theatricality gate | Any bug, swallow, rejection |

Any failed gate emits `HARD_DENY`: CLI exits `2`, a hard-veto decision emits
`action: "HARD_VETO"` with `decision.score === -Infinity`, and `fia-engine
--help` / `fia-fta-core --help` must exit `0` from `/tmp` when clean.
Acceptance requires `0` failures, `0` skips, `max_abs_diff < 1e-6`, and
`ZERO_REJECTIONS_DETECTED`.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FIC_ALIGNED` · `ALLOW` (`matrix_score=0.9367405882352942`)
- **Matched Archetype (272w BM-TCA):** `FIC-AP-14_PREBUILD_1D_COLLAPSE` (`p=0.0012`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=0`, `h2=0`, `h3=0`
<!-- PASS2_FCP_END -->
