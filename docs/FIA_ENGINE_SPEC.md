# FIA Engine (`@fia/engine` v1.0.0) — Stateful Effect-TS Fractal Planner Spec

**CLASS:** `product_cli`
**Object:** Native Bun + Effect-TS `@fia/engine` package at `$FRACTAL_HOME/packages/fia-engine/` (entrypoint `bin/fia-engine`, symlinked to `$HOME/.local/bin/fia-engine`), strictly composing frozen `@fac/core` (`$FRACTAL_HOME/packages/fractal-architecture-core/fac-ts`) and `@fac/effect` (`$FRACTAL_HOME/packages/fractal-architecture-core/fac-effect`) with cross-language parity to `$HOME/.local/bin/fia-fta-core` and `$FRACTAL_HOME/packages/jesl-v3-kernel/core/fta-tensor.ts`.

## Scope

In-scope deliverables: stateful multi-turn `FiaSessionPlanner` (`Effect.Service` / `Layer`) backed by SQLite-WAL (`fia_state.sqlite`, `PRAGMA journal_mode=WAL`, `PRAGMA busy_timeout=15000`), immutable parent-container anchor freeze (`FIC-AX-01`), zero-epoch-decay `DualPolarityField` persistence (`FIC-AX-05`, `Math.abs(reloaded - original) === 0`), `-Infinity` hard-veto `DecisionMatrix` dominance before scoring, `CauchyFactorGraph` IRLS solving preserving `UnanchoredFactorGraphError`, `solveViterbi2Best` primary vs runner-up margin decoding, `SweFiaConnector` (consuming `AtomicJeslBugCard.v2` pure-JSON cards plus optional `ripwire` caller fanout), read-only `PlutusFiaConnector` (consuming `plutus-vision-evolved` multi-timeframe `FX_EURUSD` bars `[D, 240, 60, 30]` without mutating Plutus), fail-closed pure RFC 8259 JSON CLI (`bin/fia-engine`), and live tests verifying `< 1e-6` Python-to-TypeScript numerical parity. Out-of-scope: mutating `fractal-architecture-core`, `jesl-v3-kernel`, `plutus-vision-evolved`, `fasb-cli`, or `fisb-cli`. Zero shadow math classes and zero YAML files are permitted.

## §0 · Architecture & One-Way Plane Stack

```text
┌────────────────────────────────────────────────────────────────────────┐
│ @fia/engine ONE-WAY PLANE STACK (BUN + EFFECT 3.22.1 + SQLITE-WAL)     │
├────────────────────────────────────────────────────────────────────────┤
│ L4  CLI & BARREL (`bin/fia-engine`, `src/cli.ts`, `src/index.ts`)      │
│     • 7 pure JSON verbs: freeze-anchor, add-wall, step, inspect,       │
│       swe-plan, plutus-eval, parity-check (exit 0 or 2 fail-closed)    │
├───────────────────────────────────┬────────────────────────────────────┤
│                                   ▼                                    │
│ L3  DOMAIN CONNECTORS (`src/connectors/swe.ts`, `connectors/plutus.ts`)│
│     • SweFiaConnector: AtomicJeslBugCard.v2 + FcpDag + ripwire fanout  │
│     • PlutusFiaConnector: read-only 4-TF [1D,4H,1H,30m] bar adapter    │
├───────────────────────────────────┬────────────────────────────────────┤
│                                   ▼                                    │
│ L2  STATEFUL PLANNER (`src/planner.ts`)                                │
│     • freezeAnchor() -> FIC-AX-01 tamper guard (overrideReceiptSha)    │
│     • addRepulsionWall() -> FIC-AX-05 persistent -1 wall               │
│     • step() -> Anchors -> ValidMask -> Matrix -> Variance ->          │
│                 Cauchy IRLS -> Viterbi 2-Best -> Polarity -> WAL       │
├───────────────────────────────────┬────────────────────────────────────┤
│                                   ▼                                    │
│ L1  SQLITE-WAL PERSISTENCE (`src/store.ts`)                            │
│     • fia_state.sqlite (journal_mode=WAL, busy_timeout=15000)          │
│     • Exact IEEE-754 double check: |weight - original_weight| === 0    │
│     • SHA-256 deterministic state hash across restarts                 │
├───────────────────────────────────┬────────────────────────────────────┤
│                                   ▼                                    │
│ L0  FROZEN SUBSTRATES (DIRECT IMPORTS — ZERO SHADOW MATH CLASSES)      │
│     • @fac/core: StratifiedTensor, DecisionMatrix, DualPolarityField,  │
│       CauchyFactorGraph, solveViterbi2Best, FcpDag, HardVetoCode       │
│     • @fac/effect: FacTensorService, FacDecisionService, FacDagService │
└────────────────────────────────────────────────────────────────────────┘
```

## §1 · Strict Reuse & Non-Duplication Contract

All mathematical primitives are imported strictly from frozen `@fac/core` and `@fac/effect`:

| Primitive | Source Package | Usage in `@fia/engine` |
| :--- | :--- | :--- |
| `StratifiedTensor`, `makeStratifiedTensor`, `assertAxisVariance`, `computeAxisStats` | `@fac/core` | `src/types.ts`, `src/planner.ts`, connectors |
| `DecisionMatrix`, `DecisionCell`, `encodeWireScore`, `decodeWireScore`, `HardVetoCode` | `@fac/core` | `src/types.ts`, `src/store.ts`, `src/planner.ts`, `src/cli.ts` |
| `DualPolarityField`, `PolarityForce`, `DualPolarityResult` | `@fac/core` | `src/types.ts`, `src/store.ts`, `src/planner.ts` |
| `CauchyFactorGraph`, `UnanchoredFactorGraphError`, `solveViterbi2Best` | `@fac/core` | `src/types.ts`, `src/planner.ts`, `src/cli.ts` |
| `FcpDag` | `@fac/core` | `src/connectors/swe.ts` upstream-to-downstream ordering |
| `FacTensorServiceLive`, `FacDecisionServiceLive`, `FacDagServiceLive` | `@fac/effect` | `src/planner.ts` Effect layer composition |

## §2 · Domain Contracts & Fail-Closed Error Algebra (`src/types.ts`)

| Type / Error | Contract | Fail-Closed Trigger |
| :--- | :--- | :--- |
| `ParentAnchor` | Immutable `{ anchorId, kind, frozenAtTurn, sha256, immutable: true, overrideReceiptSha? }` | Invalid 64-hex `sha256` or mutation without receipt |
| `FiaSessionState` | `{ sessionId, domain, epoch, stateVersion, stateSha256, parentAnchors, polarityField, lastDecision, lastTrajectory, lastFactorSolution }` | Missing session throws `FiaStateNotFoundError` |
| `FiaUnanchoredSessionError` | `code: "UNANCHORED_FACTOR_GRAPH"`, `action: "HARD_VETO"`, `score: "-Infinity"` | `step()` when `parentAnchors.length === 0` |
| `FiaAnchorTamperError` | `code: "SCHEMA_MISMATCH"`, `anchorId`, `expectedSha256`, `attemptedSha256` | Modifying frozen anchor without valid `overrideReceiptSha` |
| `FiaParityError` | `code: "SCHEMA_MISMATCH"`, `metric`, `delta` | `|weight - original_weight| !== 0` or Py-TS drift `>= 1e-6` |
| `FiaStateNotFoundError` | `code: "SCHEMA_MISMATCH"`, `sessionId` | `loadState()` on unknown `sessionId` |
| `FiaSchemaError` | `code: "SCHEMA_MISMATCH"`, `message` | Malformed CLI JSON, bug card, or bar file |

## §3 · Stateful Execution Order & Numerical Laws

1. **Parent-Before-Leaf (`FIC-AX-01`):** `step()` checks `parentAnchors.length > 0` before touching tensors or solvers. Zero anchors raises `FiaUnanchoredSessionError` (`HARD_VETO`, `score = -Infinity`).
2. **DecisionMatrix Hard-Veto Dominance:** `DecisionMatrix` runs on the normalized `StratifiedTensor` before variance scoring and Cauchy solving. Any hard veto, non-`RUNTIME_PROVEN` proof class, or zero valid cells yields `action: "HARD_VETO"`, `decision.score === -Infinity`, `factorSolution: null`, `trajectory: null`, persisted to WAL.
3. **Axis Variance Gate:** After hard-veto check, `assertAxisVariance(tensor, requiredSpreadAxes, varianceEps)` rejects zero-valid axes and degenerate spread axes (`validCount < 2` or `variance <= eps`) by routing `DEGENERATE_AXIS_VARIANCE` through `DecisionMatrix` to emit `HARD_VETO` (`-Infinity`).
4. **Cauchy IRLS Anchor Invariant:** `CauchyFactorGraph.solve` runs with `scaleC = 1.0`, `maxIter = 80`, `tol = 1e-7`. Any disconnected unanchored component preserves and fails with `@fac/core`'s `UnanchoredFactorGraphError` (`code === "UNANCHORED_FACTOR_GRAPH"`).
5. **Exact 2-Best Viterbi & Dual-Polarity Field:** `solveViterbi2Best` computes primary path, runner-up path, and margin while preserving `-Infinity` barriers. `DualPolarityField.score` evaluates persistent `+1` anchors and `-1` repulsion walls with verified `|w - w_orig| === 0` (`∂w/∂epoch === 0`).
6. **Atomic SQLite-WAL Commit & Integrity Check:** Every `freezeAnchor`, `addRepulsionWall`, and `step` executes inside a SQLite transaction with `PRAGMA journal_mode=WAL`, `PRAGMA busy_timeout=15000`, and `PRAGMA foreign_keys=ON`, computing a deterministic SHA-256 `stateSha256`. Every `loadState()` / `maybeLoadState()` recomputes `stateSha256` over persisted anchors, polarity forces, and decision snapshots, throwing `FiaParityError` on any out-of-band tampering (including `parent_anchors` or dual-column `polarity_forces` edits).

## §4 · Derived Constants

| Constant | Value | Purpose |
| :--- | :---: | :--- |
| `DEFAULT_SQLITE_BUSY_TIMEOUT_MS` | `15000` | Concurrent SQLite WAL contention ceiling |
| `DEFAULT_VARIANCE_EPS` | `1e-6` | Minimum valid-cell spread threshold |
| `DEFAULT_CAUCHY_SCALE_C` | `1.0` | Matches `fac_core` and `fia-fta-core` parity default |
| `DEFAULT_CAUCHY_MAX_ITER` | `80` | Matches `fac_core` and `fia-fta-core` parity default |
| `DEFAULT_CAUCHY_TOL` | `1e-7` | IRLS convergence tolerance |
| `MAX_PARITY_ABS_DIFF` | `1e-6` | Cross-language Py-to-TS numerical parity ceiling |
| `SHA256_HEX_LEN` | `64` | Anchor hash and override receipt format check |

## §5 · Domain Connectors (Zero Toy Stubs)

- **`SweFiaConnector` (`src/connectors/swe.ts`):** Validates incoming `AtomicJeslBugCard.v2` pure-JSON cards (`$schema`, `bug_id`, `severity`, `hard_veto_code`, `quote_sha256`, `ripwire_callers`, `ripwire_blast_hops`, `jesl_verify_card`, `fta_eval_spec`, `pass2_fcp_enrichment` including wire-encoded `"-Infinity"` / `"Infinity"` `matrix_score`), propagates `pass2_fcp_enrichment.hard_vetoes` (and non-finite `"-Infinity"` scores) directly into `DecisionMatrix` hard vetoes while keeping non-finite wire scores masked `valid: false` (never flattened via `Math.tanh`), optionally invokes live `ripwire` via async `Bun.spawn` guarded by `@fac/brain-core` `IdleHeartbeatWatchdog` with piped stdio, freezes `baseline_sha` and `schema` parent anchors, adds `-1` repulsion walls using exact `bugId` token-boundary matching (never substring `.includes()`), orders findings upstream-to-downstream via `@fac/core`'s `FcpDag`, builds a 3-axis stratified evidence tensor (`severity`, `blast_radius`, `caller_fanout`) plus an optional 4th `triage_confidence` axis whenever at least one card carries a finite `pass2_fcp_enrichment` score (keeping absent cards masked `valid: false`, zero synthetic infill), and executes `FiaSessionPlanner.step()`.
- **`PlutusFiaConnector` (`src/connectors/plutus.ts`):** Strictly read-only adapter over `$FRACTAL_HOME/packages/plutus-vision-evolved/data/tv-bars-evolved/` (`D`, `240`, `60`, `30` JSON bar arrays). Enforces strict wire-format allowlists on `pair`, `month`, `pairPrefix`, and `monday` plus confined `Path.resolve()` containment checks blocking directory traversal. Builds a 4-timeframe stratified tensor (`1D`, `4H`, `1H`, `30m`), freezes HTF catalyst anchor hashes (plus optional `p3_p4_live` status keeping unavailable feeds masked `valid: false`), solves cross-timeframe Cauchy coupling anchored at `1D` close midpoint, and decodes 2-best Viterbi regime trajectories (`BULL`, `RANGE`, `BEAR`). Never writes to `plutus-vision-evolved/`.

## §6 · File Layout

```text
repos/fia-engine/
├── package.json
├── tsconfig.json
├── bin/fia-engine
├── docs/FIA_ENGINE_SPEC.md
├── src/
│   ├── index.ts
│   ├── types.ts
│   ├── store.ts
│   ├── planner.ts
│   ├── cli.ts
│   └── connectors/
│       ├── swe.ts
│       └── plutus.ts
└── tests/
    ├── planner.test.ts
    ├── parity.test.ts
    └── connectors.test.ts
```

## §7 · Layered Verification Matrix (`L0..L4`)

| Layer | Check | Success Criteria | Hard-Blocking Failure |
| :---: | :--- | :--- | :--- |
| `L0` | `bunx tsc --noEmit` + zero YAML + zero shadow classes | Exit `0`, `0` local shadow classes | Any type error, YAML file, or shadow class |
| `L1` | `tests/planner.test.ts` | Happy path, `FiaUnanchoredSessionError`, `FiaAnchorTamperError`, `-Infinity` veto dominance, `UnanchoredFactorGraphError`, SQLite restart `|dw| === 0` | Any failed assertion or drift `!== 0` |
| `L2` | `tests/parity.test.ts` | Live `~/.local/bin/fia-fta-core` parity `< 1e-6` on Cauchy, Viterbi 2-best, DecisionMatrix, StratifiedTensor | Any drift `>= 1e-6` or skipped subprocess |
| `L3` | `tests/connectors.test.ts` + `/tmp` CLI | Real `AtomicJeslBugCard.v2` SWE planning + real `FX_EURUSD` 4-TF Plutus read-only eval + 0 bytes changed in Plutus + `/tmp` CLI exit `0`/`2` | Any stub, mock, write to Plutus, or CLI crash |
| `L4` | `fasb audit`, `fisb audit`, `theatricality-gate --strict-swallows` | Exit `0`, `0` bugs, `ZERO_REJECTIONS_DETECTED` | Any bug, swallow, or rejection |

## Acceptance Criteria

- `$HOME/.local/bin/fia-fta-core --help` and `$HOME/.local/bin/fia-engine --help` both exit `0` when executed from `/tmp`.
- `bunx tsc --noEmit` and full `bun test` in `$FRACTAL_HOME/packages/fia-engine` exit `0` with `0` failures, `0` skips, and live cross-language Python-to-TS parity `max_abs_diff < 1e-6`.
- `fasb audit` on `$FRACTAL_HOME/packages/fia-engine` with this spec exits `0` (`0` atomic bugs), `fisb audit` on this spec exits `0` (`0` atomic bugs), and `theatricality-gate --strict-swallows` emits `ZERO_REJECTIONS_DETECTED` on both `fia-fta-core` and `fia-engine`.
- Zero files are modified inside `fractal-architecture-core`, `jesl-v3-kernel`, `plutus-vision-evolved`, `fasb-cli`, or `fisb-cli`.
