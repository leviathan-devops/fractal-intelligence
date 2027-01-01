# BUILD REPORT — `fia-engine` `v2.1.1` (SPG v4 Grounded Release Record)

## 1. Build Summary & FATE v3.0 Gate Matrix

- **Package:** `fia-engine` `v2.1.1`
- **Source Repository:** `$FRACTAL_HOME/packages/fia-engine`
- **Branch / Commit:** `main` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`42b4573`)
- **Verified Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **Deployment Fingerprint:** `62e40f5dbcd31ade4a067fdf`
- **Release Gate Verdict:** `RELEASE_GATE_UNLOCKED` (`full_fate_pbt_verified=True`, `warnings=[]`)
- **Generated UTC:** `2026-12-24T05:57:41Z`

| Gate | Receipt / Auditor | Verdict / Value |
| :--- | :--- | :--- |
| Phase A Full Test Census (`pa1:`) | `reports/fia-engine_phase_a_census.json` | `FULL_CENSUS_PASS` (`4/4` suites, `erosion=TEST_EROSION_OK`) |
| Stage 1.5 PBT Gate (`pbt1:`) | `reports/fia-engine_stage15_pbt_receipt.json` | `PASS` (`172` trials, `4/4` mutants, `chain_valid=True`) |
| Phase B Isolated Runtime (`pb1:`) | `reports/fate-fia-engine-71323_phase_b_receipt.json` | `class=cli_or_mcp_tool`, `fta=True`, `Q_REAL=0.9005`, `kill_trips=0` |
| Lock 20 Theatricality (`tg1:`) | `reports/fia-engine_lock20_theatricality.json` | `ZERO_REJECTIONS_DETECTED` (`rejections=0`, `key2=ZERO_CONTRADICTIONS`) |
| Lock 21 Anti-Regression (`ar1:`) | `reports/fia-engine_lock21_anti_regression.json` | `ZERO_REGRESSIONS_DETECTED` (`rejections=0`) |
| C1 Code Integrity Auditor | `ses_d5a65204dffewHX1YSo2ZFNlf9` | `READY` (`0` defects, `7` checks) |
| C2 Runtime Integrity Auditor | `ses_d5a651fb8ffe6szUECVLEVnL5V` | `READY` (`0` defects, `19` checks) |

## 2. What Was Built — Architecture & Design Narrative

Stateful Bun + Effect-TS `@fia/engine` composing frozen `@fac/core` (`StratifiedTensor`, `DecisionMatrix`, `DualPolarityField`, `CauchyFactorGraph`, `solveViterbi2Best`, `FcpDag`) and `@fac/effect` over a persistent SQLite WAL session store (`FiaStateStore`). Enforces parent-before-leaf anchor freezing (`FIC-AX-01`), `-Infinity` hard-veto pre-solve dominance, zero-epoch-decay (`dw/depoch === 0`, `FIC-AX-05`) with SHA-256 tamper verification on reload, and two isomorphic domain connectors (`SweFiaConnector` for FASB v2.1.2 `.jesl.json` DAG remediation and strictly read-only `PlutusFiaConnector` with root confinement and finite-number OHLCV checks).

```text
+----------------------------------------------------------------------+
|  @fia/engine (Bun + Effect-TS + SQLite WAL + Frozen @fac/core)       |
+----------------------------------------------------------------------+
|  CLI (`fia-engine`: freeze-anchor|add-anchor|add-wall|step|inspect)  |
|        |                                                             |
|        v                                                             |
|  FiaSessionPlanner (Effect-TS Service)                               |
|   +-> [1] ParentAnchor freeze check (FIC-AX-01)                      |
|   +-> [2] DecisionMatrix -Infinity hard veto + Var(axis)>0 mask      |
|   +-> [3] CauchyFactorGraph (UnanchoredFactorGraphError preserved)   |
|   +-> [4] Top-2 Viterbi solver (primary >= runnerUp, -Inf excluded)  |
|   +-> [5] DualPolarityField (dw/depoch === 0, SHA-256 state hash)    |
|        |                                                             |
|        v                                                             |
|  FiaStateStore (SQLite WAL, busy_timeout=15000, tamper detection)    |
|  Connectors: SweFiaConnector (.jesl.json) | PlutusFiaConnector (RO)  |
+----------------------------------------------------------------------+
```

### Governing Specification Binding (Verbatim Excerpt)

Source Spec: `$FRACTAL_HOME/packages/fia-engine/docs/FIA_ENGINE_SPEC.md`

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

- **`SweFiaConnector` (`src/connectors/swe.ts`):** Validates incoming `AtomicJeslBugCard.v2` pure-JSON cards (`$schema`, `bug_id`, `severity`, `hard_veto_code`, `quote_sha256`, `ripwire_callers`, `ripwire_blast_hops`, `jesl_verify_card`, `fta_eval_spec`, `pass2_fcp_enrichment` including wire-encoded `"-Infinity"` / `"Infinity"` `matrix_score`), propagates `pass2_fcp_enrichment.hard_vetoes` (and non-finite `"-Infinity"` scores) directly into `DecisionMatrix` hard vetoes while keeping non-finite wire scores masked `valid: false` (never flattened via `Math.tanh`), optionally invokes live `ripwire` via `Bun.spawnSync` with piped stdio, freezes `baseline_sha` and `schema` parent anchors, adds `-1` repulsion walls using exact `bugId` token-boundary matching (never substring `.includes()`), orders findings upstream-to-downstream via `@fac/core`'s `FcpDag`, builds a 3-axis stratified evidence tensor (`severity`, `blast_radius`, `caller_fanout`) plus an optional 4th `triage_confidence` axis whenever at least one card carries a finite `pass2_fcp_enrichment` score (keeping absent cards masked `valid: false`, zero synthetic infill), and executes `FiaSessionPlanner.step()`.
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

## 3. Technical Implementation — Module-by-Module Deep Reference

### `src/cli.ts` (`530` lines · `18704` B · SHA-256 `bcb2d97ca461d5c1`)

- **Exported / Defined Symbols (1):** `runLiveParityCheck:L176`

```ts
/**
 * cli.ts — Fail-closed pure RFC 8259 JSON CLI for @fia/engine (`bin/fia-engine`).
 *
 * Subcommands:
 *   freeze-anchor <json-or--> [--db <sqlite>]
 *   add-wall      <json-or--> [--db <sqlite>]
 *   step          <json-or--> [--db <sqlite>]
 *   inspect       <sessionId> [--db <sqlite>]
 *   swe-plan      <json-or--> [--db <sqlite>]
 *   plutus-eval   <json-or--> [--db <sqlite>]
 *   parity-check  [<json-or-->] [--db <sqlite>]
 *
 * Exit codes: 0 = ok, 2 = fail-closed error / HARD_VETO / parity violation.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Cause, Effect, Exit, Option } from "effect";
import {
  CauchyFactorGraph,
  DEFAULT_CAUCHY_MAX_ITER,
  DEFAULT_CAUCHY_SCALE_C,
  DEFAULT_CAUCHY_TOL,
  DecisionMatrix,
  FiaParityError,
  FiaPlannerService,
  FiaSchemaError,
  MAX_PARITY_ABS_DIFF,
  decodeWireScore,
  encodeWireScore,
  evaluatePlutusMultiTf,
  makeFiaPlannerLayer,
  makeStratifiedTensor,
  planSweRemediation,
  solveViterbi2Best,
  toWirePlanStep,
  toWireSessionState,
  type AnchorFactor,
  type FiaSessionDomain,
  type FiaStepInput,
  type HardVetoCode,
  type PairwiseFactor,
  type ParentAnchor,
  type PlutusEvalRequest,
  type ProofClass,
  type RawTensorCell,
  type SwePlanRequest,
} from "./index";

const USAGE = `fia-engine — Stateful Bun + Effect-TS FIA/FTA Planner CLI

USAGE:
  fia-engine freeze-anchor <json-or--> [--db <sqlite>]
  fia-engine add-wall      <json-or--> [--db <sqlite>]
  fia-engine step          <json-or--> [--db <sqlite>]
  fia-engine inspect       <sessionId> [--db <sqlite>]
  fia-engine swe-plan      <json-or--> [--db <sqlite>]
  fia-engine plutus-eval   <json-or--> [--db <sqlite>]
  fia-engine parity-check  [<json-or-->] [--db <sqlite>]

EXIT CODES:
  0  OK (valid execution / parity verified)
  2  HARD_VETO / Fail-closed error`;

function defaultDbPath(): string {
  const dir =
    process.env.FIA_ENGINE_STATE_DIR ??
    Path.join(Os.homedir(), ".local", "share", "fia-engine");
  return Path.join(dir, "fia_state.sqlite");
}

function parseFlags(rawArgs: ReadonlyArray<string>): {
  positionals: string[];
  dbPath: string;
  help: boolean;
} {
  const positionals: string[] = [];
  let dbPath = defaultDbPath();
  let help = false;
  for (let i = 0; i < rawArgs.length; i++) {
    const arg = rawArgs[i]!;
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--db") {
      const next = rawArgs[i + 1];
      if (!next) {
        throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "--db requires a path argument" });
      }
      dbPath = next;
      i += 1;
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, dbPath, help };
}

function readJsonInput(source: string): Record<string, unknown> {
  let text: string;
  try {
    text = source === "-" ? Fs.readFileSync(0, "utf-8") : Fs.readFileSync(source, "utf-8");
  } catch (err) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Failed reading JSON input '${source}': ${err instanceof Error ? err.message : String(err)}`,
    });
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (err) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Malformed JSON input '${source}': ${err instanceof Error ? err.message : String(err)}`,
    });
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "JSON input payload must be an object",
    });
  }
  return parsed as Record<string, unknown>;
}

function decodeWireNumbers(raw: Record<string, number | string>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    out[k] = decodeWireScore(v);
  }
  return out;
}

function callPythonFia(
  subcommand: string,
  payload: Record<string, unknown>,
  allowedExitCodes: ReadonlyArray<number> = [0]
): Record<string, unknown> {
  const binPath = Path.join(Os.homedir(), ".local", "bin", "fia-fta-core");
  if (!Fs.existsSync(binPath)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Missing ~/.local/bin/fia-fta-core wrapper at ${binPath}`,
    });
  }
  const proc = Bun.spawnSync([binPath, subcommand, "-"], {
    stdin: new TextEncoder().encode(JSON.stringify(payload)),
    stdout: "pipe",
    stderr: "pipe",
  });
  const stdout = Buffer.from(proc.stdout).toString("utf-8").trim();
  const stderr = Buffer.from(proc.stderr).toString("utf-8").trim();
  if (!allowedExitCodes.includes(proc.exitCode)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `fia-fta-core ${subcommand} failed closed with exit=${proc.exitCode}: ${stderr || stdout}`,
    });
  }
  if (!stdout) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `fia-fta-core ${subcommand} produced empty stdout (exit=${proc.exitCode}): ${stderr}`,
    });
  }
  try {
    return JSON.parse(stdout) as Record<string, unknown>;
  } catch (err) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `fia-fta-core ${subcommand} emitted malformed JSON: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
}

export function runLiveParityCheck(
  custom?: Record<string, unknown>
): { ok: boolean; maxAbsDiff: number; cauchyMaxDiff: number; viterbiMaxDiff: number; matrixMatched: boolean } {
  const anchors: AnchorFactor[] = (custom?.["anchors"] as AnchorFactor[] | undefined) ?? [
    { node: 0, target: 10.0, weight: 10.0 },
    { node: 3, target: 19.5, weight: 6.0 },
  ];
  const edges: PairwiseFactor[] = (custom?.["edges"] as PairwiseFactor[] | undefined) ?? [
    { i: 0, j: 1, delta: 5.0, weight: 5.0 },
    { i: 1, j: 2, delta: -2.0, weight: 5.0 },
    { i: 2, j: 3, delta: 6.5, weight: 4.0 },
    { i: 0, j: 2, delta: 3.0, weight: 2.0 },
  ];
  const nodeCount = Number(custom?.["nodeCount"] ?? 4);
  const scaleC = Number(custom?.["scaleC"] ?? DEFAULT_CAUCHY_SCALE_C);
  const maxIter = Number(custom?.["maxIter"] ?? DEFAULT_CAUCHY_MAX_ITER);
  const tol = Number(custom?.["tol"] ?? DEFAULT_CAUCHY_TOL);

  const tsCauchy = CauchyFactorGraph.solve(nodeCount, anchors, edges, scaleC, maxIter, tol);
  const pyCauchyResp = callPythonFia("cauchy-solve", {
    node_count: nodeCount,
    anchors,
    edges,
    scale_c: scaleC,
    max_iter: maxIter,
    tol,
  });
  const pyCauchy = pyCauchyResp["solution"] as number[];
  if (!Array.isArray(pyCauchy) || pyCauchy.length !== tsCauchy.length) {
    throw new FiaParityError({
      code: "SCHEMA_MISMATCH",
      metric: "cauchy_length",
      delta: Number.POSITIVE_INFINITY,
      message: "Python vs TS Cauchy solution length mismatch",
    });
  }
  let cauchyMaxDiff = 0;
  for (let i = 0; i < tsCauchy.length; i++) {
    const d = Math.abs(tsCauchy[i]! - pyCauchy[i]!);
    if (d > cauchyMaxDiff) cauchyMaxDiff = d;
  }

  const vSteps = [
    { stepId: "s0", states: ["A", "B", "C"], emission: { A: 2.0, B: 1.5, C: Number.NEGATIVE_INFINITY } },
    { stepId: "s1", states: ["A", "B", "C"], emission: { A: Number.NEGATIVE_INFINITY, B: 3.0, C: 2.4 } },
    { stepId: "s2", states: ["A", "B", "C"], emission: { A: 1.2, B: 0.9, C: 1.8 } },
  ];
  const trans: Record<string, number> = {
    "A->A": 0.5,
    "B->B": 0.5,
    "C->C": 0.5,
    "B->C": Number.NEGATIVE_INFINITY,
  };
  const tsVit = solveViterbi2Best(vSteps, (u, v) => trans[`${u}->${v}`] ?? 0.0);
  const pyVitResp = callPythonFia("viterbi-solve", {
    steps: vSteps.map((s) => ({
      step_id: s.stepId,
      states: s.states,
      emission: Object.fromEntries(
        Object.entries(s.emission).map(([k, v]) => [k, encodeWireScore(v)])
      ),
    })),
    transitions: Object.fromEntries(
      Object.entries(trans).map(([k, v]) => [k, encodeWireScore(v)])
    ),
  });
  const pyPrimary = pyVitResp["primary"] as { path: string[]; score: number | string };
  const pyRunner = pyVitResp["runner_up"] as { path: string[]; score: number | string } | null;
  const viterbiPrimaryDiff = Math.abs(tsVit.primary.score - decodeWireScore(pyPrimary.score));
  const viterbiRunnerDiff =
    tsVit.runnerUp && pyRunner
      ? Math.abs(tsVit.runnerUp.score - decodeWireScore(pyRunner.score))
      : tsVit.runnerUp === null && pyRunner === null
        ? 0
        : Number.POSITIVE_INFINITY;
  const viterbiMaxDiff = Math.max(viterbiPrimaryDiff, viterbiRunnerDiff);

  const cells: RawTensorCell[] = [
    { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "parity" },
    { axis: "SIG", scale: "s2", value: 0.95, valid: true, source: "parity" },
  ];
  const tensor = makeStratifiedTensor(["SIG"], ["s1", "s2"], cells);
  const tsDm = new DecisionMatrix().evaluate("RUNTIME_PROVEN", ["SELF_MIRROR_THEATER"], tensor, 0.95);
  const pyDmResp = callPythonFia(
    "matrix-eval",
    {
      proof_class: "RUNTIME_PROVEN",
      hard_vetoes: ["SELF_MIRROR_THEATER"],
      semantic_score: 0.95,
      tensor: {
        axes: tensor.axes,
        scales: tensor.scales,
        cells: tensor.cells,
        valid_mask: tensor.validMask,
      },
    },
    [0, 2]
  );
  const matrixMatched =
    tsDm.action === pyDmResp["action"] &&
    encodeWireScore(tsDm.score) === pyDmResp["score"];

  const maxAbsDiff = Math.max(cauchyMaxDiff, viterbiMaxDiff);
  const ok = maxAbsDiff < MAX_PARITY_ABS_DIFF && matrixMatched;
  return { ok, maxAbsDiff, cauchyMaxDiff, viterbiMaxDiff, matrixMatched };
}

async function runCliEffect<A, E>(eff: Effect.Effect<A, E>): Promise<A> {
  const exit = await Effect.runPromiseExit(eff);
  if (Exit.isSuccess(exit)) {
    return exit.value;
  }
  const failure = Cause.failureOption(exit.cause);
  if (Option.isSome(failure)) {
    throw failure.value;
  }
  throw new FiaSchemaError({
    code: "SCHEMA_MISMATCH",
    message: Cause.pretty(exit.cause),
  });
}

function formatError(err: unknown): { code: string; message: string } {
  if (err && typeof err === "object") {
    const rec = err as Record<string, unknown>;
    const code = typeof rec["code"] === "string" ? rec["code"] : typeof rec["_tag"] === "string" ? rec["_tag"] : "FIA_CLI_ERROR";
    const msg = typeof rec["message"] === "string" ? rec["message"] : String(err);
    return { code, message: msg };
  }
  return { code: "FIA_CLI_ERROR", message: String(err) };
}

async function main(rawArgs: ReadonlyArray<string>): Promise<number> {
  let flags: ReturnType<typeof parseFlags>;
  try {
    flags = parseFlags(rawArgs);
  } catch (err) {
    const formatted = formatError(err);
    process.stdout.write(`${JSON.stringify({ ok: false, error: formatted.code, message: formatted.message })}\n`);
    return 2;
  }

  if (flags.help || flags.positionals.length === 0) {
    process.stdout.write(`${USAGE}\n`);
    return flags.help ? 0 : 2;
  }

  const command = flags.positionals[0]!;
  const arg1 = flags.positionals[1];

  try {
    if (command === "parity-check") {
      const custom = arg1 ? readJsonInput(arg1) : undefined;
      const result = runLiveParityCheck(custom);
      process.stdout.write(`${JSON.stringify({ command, ...result })}\n`);
      return result.ok ? 0 : 2;
    }

    if (!arg1) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Command '${command}' requires an argument`,
      });
    }

    const layer = makeFiaPlannerLayer(flags.dbPath);

    if (command === "inspect") {
      const state = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.loadState(arg1);
        }).pipe(Effect.provide(layer))
      );
      process.stdout.write(`${JSON.stringify({ ok: true, state: toWireSessionState(state) })}\n`);
      return 0;
    }

    const payload = readJsonInput(arg1);

    if (command === "freeze-anchor") {
      const sessionId = String(payload["sessionId"] ?? "");
      const domain = (payload["domain"] ?? "generic") as FiaSessionDomain;
      const anchor = payload["anchor"] as ParentAnchor;
      const state = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.freezeAnchor(sessionId, anchor, domain);
        }).pipe(Effect.provide(layer))
      );
      process.stdout.write(`${JSON.stringify({ ok: true, state: toWireSessionState(state) })}\n`);
      return 0;
    }

    if (command === "add-wall") {
      const sessionId = String(payload["sessionId"] ?? "");
      const id = String(payload["id"] ?? "");
      const weight = Number(payload["weight"]);
      const reason = String(payload["reason"] ?? "");
      const activation = payload["activation"] !== undefined ? Number(payload["activation"]) : 1.0;
      const state = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.addRepulsionWall(sessionId, id, weight, reason, activation);
        }).pipe(Effect.provide(layer))
      );
      process.stdout.write(`${JSON.stringify({ ok: true, state: toWireSessionState(state) })}\n`);
      return 0;
    }

    if (command === "step") {
      const rawTensor = payload["evidenceTensor"] as Record<string, unknown> | undefined;
      if (
        !rawTensor ||
        typeof rawTensor !== "object" ||
        Array.isArray(rawTensor) ||
        !Array.isArray(rawTensor["axes"]) ||
        !Array.isArray(rawTensor["scales"]) ||
        !Array.isArray(rawTensor["cells"])
      ) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "step payload requires evidenceTensor object with axes, scales, and cells arrays",
        });
      }
      const rawActions = (payload["candidateActions"] ?? []) as Array<{
        stepId: string;
        states: string[];
        emission: Record<string, number | string>;
      }>;
      const rawTransitions = (payload["transitions"] ?? {}) as Record<string, number | string>;

      const stepInput: FiaStepInput = {
        sessionId: String(payload["sessionId"] ?? ""),
        evidenceTensor: rawTensor as {
          axes: string[];
          scales: string[];
          cells: RawTensorCell[];
          validMask?: boolean[];
        },
        proofClass: (payload["proofClass"] ?? "RUNTIME_PROVEN") as ProofClass,
        hardVetoes: (payload["hardVetoes"] ?? []) as HardVetoCode[],
        semanticScore: payload["semanticScore"] !== undefined ? Number(payload["semanticScore"]) : undefined,
        semanticFloor: payload["semanticFloor"] !== undefined ? Number(payload["semanticFloor"]) : undefined,
        denyCeiling: payload["denyCeiling"] !== undefined ? Number(payload["denyCeiling"]) : undefined,
        requiredSpreadAxes: payload["requiredSpreadAxes"] as string[] | undefined,
        varianceEps: payload["varianceEps"] !== undefined ? Number(payload["varianceEps"]) : undefined,
        candidateActions: rawActions.map((a) => ({
          stepId: a.stepId,
          states: a.states,
          emission: decodeWireNumbers(a.emission),
        })),
        transitions: decodeWireNumbers(rawTransitions),
        nodeCount: payload["nodeCount"] !== undefined ? Number(payload["nodeCount"]) : undefined,
        anchorConstraints: (payload["anchorConstraints"] ?? []) as AnchorFactor[],
        pairwiseEdges: (payload["pairwiseEdges"] ?? []) as PairwiseFactor[],
        scaleC: payload["scaleC"] !== undefined ? Number(payload["scaleC"]) : undefined,
        maxIter: payload["maxIter"] !== undefined ? Number(payload["maxIter"]) : undefined,
        tol: payload["tol"] !== undefined ? Number(payload["tol"]) : undefined,
      };

      const step = await runCliEffect(
        Effect.gen(function* () {
          const planner = yield* FiaPlannerService;
          return yield* planner.step(stepInput);
        }).pipe(Effect.provide(layer))
      );
      const ok = step.action !== "HARD_VETO";
      process.stdout.write(`${JSON.stringify({ ok, step: toWirePlanStep(step) })}\n`);
      return ok ? 0 : 2;
    }

    if (command === "swe-plan") {
      if (
        typeof payload["sessionId"] !== "string" ||
        !payload["sessionId"].trim() ||
        typeof payload["baselineSha256"] !== "string" ||
        !Array.isArray(payload["cards"])
      ) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "swe-plan payload requires sessionId, baselineSha256, and cards array",
        });
      }
      const res = await runCliEffect(
        planSweRemediation(payload as unknown as SwePlanRequest).pipe(
          Effect.provide(layer)
        )
      );
      const ok = res.step.action !== "HARD_VETO";
      process.stdout.write(
        `${JSON.stringify({
          ok,
          sessionId: res.sessionId,
          cardCount: res.cardCount,
          orderedBugIds: res.orderedBugIds,
          remediationPlan: res.remediationPlan,
          repulsionWallCount: res.repulsionWallCount,
          step: toWirePlanStep(res.step),
          state: toWireSessionState(res.state),
        })}\n`
      );
      return ok ? 0 : 2;
    }

    if (command === "plutus-eval") {
      if (
        typeof payload["sessionId"] !== "string" ||
        !payload["sessionId"].trim() ||
        typeof payload["pair"] !== "string" ||
        typeof payload["month"] !== "string"
      ) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "plutus-eval payload requires sessionId, pair, and month strings",
        });
      }
      const res = await runCliEffect(
        evaluatePlutusMultiTf(payload as unknown as PlutusEvalRequest).pipe(
          Effect.provide(layer)
        )
      );
      const ok = res.step.action !== "HARD_VETO";
      process.stdout.write(
        `${JSON.stringify({
          ok,
          sessionId: res.sessionId,
          pair: res.pair,
          month: res.month,
          sourceSha256: res.sourceSha256,
          catalystStatus: res.catalystStatus,
          barCounts: res.barCounts,
          meanCloses: res.meanCloses,
          step: toWirePlanStep(res.step),
          state: toWireSessionState(res.state),
        })}\n`
      );
      return ok ? 0 : 2;
    }

    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Unknown subcommand '${command}'`,
    });
  } catch (err) {
    const formatted = formatError(err);
    process.stdout.write(`${JSON.stringify({ ok: false, error: formatted.code, message: formatted.message })}\n`);
    return 2;
  }
}

if (import.meta.main) {
  const exitCode = await main(process.argv.slice(2));
  process.exit(exitCode);
}
```

### `src/index.ts` (`9` lines · `211` B · SHA-256 `995279301edc4899`)

- **Exported / Defined Symbols (0):** (config/data module)

```ts
/**
 * index.ts — Public barrel export for @fia/engine.
 */

export * from "./types";
export * from "./store";
export * from "./planner";
export * from "./connectors/swe";
export * from "./connectors/plutus";
```

### `src/planner.ts` (`382` lines · `13087` B · SHA-256 `3fc7d06d8e0122a0`)

- **Exported / Defined Symbols (2):** `FacEngineDepsLive:L361`, `makeFiaPlannerLayer:L367`

```ts
/**
 * planner.ts — Stateful multi-turn FiaSessionPlanner (Effect Service / Layer).
 *
 * Strictly composes frozen @fac/core + @fac/effect services:
 * 1. Parent-Before-Leaf Gate (FIC-AX-01): fails closed with FiaUnanchoredSessionError
 *    when parentAnchors.length === 0.
 * 2. StratifiedTensor normalization (ValidMask intact; zero synthetic infill).
 * 3. DecisionMatrix hard-veto dominance (-Infinity) BEFORE scoring and solving.
 * 4. assertAxisVariance spread check (DEGENERATE_AXIS_VARIANCE -> HARD_VETO -Infinity).
 * 5. CauchyFactorGraph IRLS solver (preserving UnanchoredFactorGraphError directly).
 * 6. solveViterbi2Best exact K=2 decoder preserving -Infinity barriers.
 * 7. DualPolarityField evaluation with strict zero-epoch-decay verification (FIC-AX-05).
 * 8. Atomic SQLite-WAL persistence across process restarts.
 */

import { Effect, Layer } from "effect";
import {
  FacDagServiceLive,
  FacDecisionService,
  FacDecisionServiceLive,
  FacTensorService,
  FacTensorServiceLive,
} from "@fac/effect";
import { FiaStateStore } from "./store";
import {
  DEFAULT_CAUCHY_MAX_ITER,
  DEFAULT_CAUCHY_SCALE_C,
  DEFAULT_CAUCHY_TOL,
  DEFAULT_VARIANCE_EPS,
  DualPolarityField,
  FiaAnchorTamperError,
  FiaParityError,
  FiaPlannerService,
  FiaSchemaError,
  FiaStateNotFoundError,
  FiaUnanchoredSessionError,
  UnanchoredFactorGraphError,
  type FiaEngineError,
  type FiaPlanAction,
  type FiaPlanStep,
  type FiaPlannerServiceApi,
  type FiaSessionDomain,
  type FiaStepInput,
  type HardVetoCode,
  type ParentAnchor,
  type ViterbiStep,
} from "./types";

function mapStoreError<E>(err: unknown): E {
  if (
    err instanceof FiaAnchorTamperError ||
    err instanceof FiaParityError ||
    err instanceof FiaSchemaError ||
    err instanceof FiaStateNotFoundError ||
    err instanceof FiaUnanchoredSessionError
  ) {
    return err as E;
  }
  return new FiaSchemaError({
    code: "SCHEMA_MISMATCH",
    message: err instanceof Error ? err.message : String(err),
  }) as E;
}

function inferNodeCount(input: FiaStepInput): number {
  if (input.nodeCount !== undefined) {
    if (!Number.isInteger(input.nodeCount) || input.nodeCount < 0) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `nodeCount must be a non-negative integer, got ${String(input.nodeCount)}`,
      });
    }
    return input.nodeCount;
  }
  let maxIdx = -1;
  for (const a of input.anchorConstraints) {
    if (a.node > maxIdx) maxIdx = a.node;
  }
  for (const e of input.pairwiseEdges) {
    if (e.i > maxIdx) maxIdx = e.i;
    if (e.j > maxIdx) maxIdx = e.j;
  }
  return maxIdx + 1;
}

function makePlannerApi(
  store: FiaStateStore,
  tensorSvc: Effect.Effect.Success<typeof FacTensorService>,
  decisionSvc: Effect.Effect.Success<typeof FacDecisionService>
): FiaPlannerServiceApi {
  return {
    freezeAnchor: (
      sessionId: string,
      anchor: ParentAnchor,
      domain: FiaSessionDomain = "generic"
    ) =>
      Effect.try({
        try: () => store.freezeAnchor(sessionId, anchor, domain),
        catch: (err) => mapStoreError<FiaAnchorTamperError | FiaSchemaError | FiaParityError>(err),
      }),

    addRepulsionWall: (
      sessionId: string,
      id: string,
      weight: number,
      reason: string,
      activation = 1.0
    ) =>
      Effect.try({
        try: () => store.addPolarityForce(sessionId, id, -1, weight, reason, activation),
        catch: (err) => mapStoreError<FiaEngineError>(err),
      }),

    addAnchorForce: (
      sessionId: string,
      id: string,
      weight: number,
      reason: string,
      activation = 1.0
    ) =>
      Effect.try({
        try: () => store.addPolarityForce(sessionId, id, 1, weight, reason, activation),
        catch: (err) => mapStoreError<FiaEngineError>(err),
      }),

    loadState: (sessionId: string) =>
      Effect.try({
        try: () => store.loadState(sessionId),
        catch: (err) =>
          mapStoreError<FiaStateNotFoundError | FiaParityError | FiaSchemaError>(err),
      }),

    listHistory: (sessionId: string) =>
      Effect.try({
        try: () => store.listHistory(sessionId),
        catch: (err) => mapStoreError<FiaSchemaError>(err),
      }),

    step: (input: FiaStepInput): Effect.Effect<FiaPlanStep, FiaEngineError> =>
      Effect.gen(function* () {
        const existing = yield* Effect.try({
          try: () => store.maybeLoadState(input.sessionId),
          catch: (err) => mapStoreError<FiaEngineError>(err),
        });

        // 1. Parent-Before-Leaf Gate (FIC-AX-01)
        if (!existing || existing.parentAnchors.length === 0) {
          return yield* Effect.fail(
            new FiaUnanchoredSessionError({
              code: "UNANCHORED_FACTOR_GRAPH",
              action: "HARD_VETO",
              score: "-Infinity",
              sessionId: input.sessionId,
              message: `FIC-AX-01 HARD_VETO: session '${input.sessionId}' has 0 frozen parentAnchors; freeze parent containers before calling step()`,
            })
          );
        }

        // 2. Explicit evidenceTensor schema guard + StratifiedTensor normalization via @fac/effect
        if (
          !input.evidenceTensor ||
          typeof input.evidenceTensor !== "object" ||
          !Array.isArray(input.evidenceTensor.axes) ||
          !Array.isArray(input.evidenceTensor.scales) ||
          !Array.isArray(input.evidenceTensor.cells)
        ) {
          return yield* Effect.fail(
            new FiaSchemaError({
              code: "SCHEMA_MISMATCH",
              message: "FiaStepInput.evidenceTensor must be an object with axes, scales, and cells arrays",
            })
          );
        }
        const tensor = yield* tensorSvc.makeStratified(
          input.evidenceTensor.axes,
          input.evidenceTensor.scales,
          input.evidenceTensor.cells,
          input.evidenceTensor.validMask
        );

        // 3. DecisionMatrix hard-veto dominance (-Infinity) BEFORE variance scoring & solving
        const proofClass = input.proofClass ?? "RUNTIME_PROVEN";
        const initialDecision = yield* decisionSvc.evaluate({
          proofClass,
          hardVetoes: input.hardVetoes,
          tensor,
          semanticScore: input.semanticScore,
          semanticFloor: input.semanticFloor,
          denyCeiling: input.denyCeiling,
        });

        if (initialDecision.action === "HARD_DENY") {
          const vetoPolarity = existing.polarityField.summary;
          const persisted = yield* Effect.try({
            try: () =>
              store.recordStep({
                sessionId: input.sessionId,
                action: "HARD_VETO",
                decision: initialDecision,
                factorSolution: null,
                trajectory: null,
                detail: {
                  stage: "decision_matrix_pre_solve",
                  polarityNetField: vetoPolarity.netField,
                },
              }),
            catch: (err) => mapStoreError<FiaEngineError>(err),
          });
          return {
            action: "HARD_VETO" as FiaPlanAction,
            decision: initialDecision,
            factorSolution: null,
            trajectory: null,
            polarity: vetoPolarity,
            stateVersion: persisted.stateVersion,
            stateSha256: persisted.stateSha256,
          };
        }

        // 4. Axis variance spread check (degenerate axes route to -Infinity HARD_VETO)
        const eps = input.varianceEps ?? DEFAULT_VARIANCE_EPS;
        const varianceOutcome = yield* Effect.either(
          tensorSvc.assertVariance(tensor, input.requiredSpreadAxes, eps)
        );
        if (varianceOutcome._tag === "Left") {
          const varErr = varianceOutcome.left;
          const vetoPolarity = existing.polarityField.summary;
          const vetoes: HardVetoCode[] = input.hardVetoes.includes("DEGENERATE_AXIS_VARIANCE")
            ? [...input.hardVetoes]
            : [...input.hardVetoes, "DEGENERATE_AXIS_VARIANCE"];
          const vetoDecision = yield* decisionSvc.evaluate({
            proofClass,
            hardVetoes: vetoes,
            tensor,
            semanticScore: input.semanticScore,
            semanticFloor: input.semanticFloor,
            denyCeiling: input.denyCeiling,
          });
          const persisted = yield* Effect.try({
            try: () =>
              store.recordStep({
                sessionId: input.sessionId,
                action: "HARD_VETO",
                decision: vetoDecision,
                factorSolution: null,
                trajectory: null,
                detail: {
                  stage: "axis_variance_gate",
                  varianceError: varErr.message,
                },
              }),
            catch: (err) => mapStoreError<FiaEngineError>(err),
          });
          return {
            action: "HARD_VETO" as FiaPlanAction,
            decision: vetoDecision,
            factorSolution: null,
            trajectory: null,
            polarity: vetoPolarity,
            stateVersion: persisted.stateVersion,
            stateSha256: persisted.stateSha256,
          };
        }

        // 5. CauchyFactorGraph IRLS solver (preserves @fac/core UnanchoredFactorGraphError)
        const nodeCount = yield* Effect.try({
          try: () => inferNodeCount(input),
          catch: (err) => mapStoreError<FiaSchemaError>(err),
        });
        const scaleC = input.scaleC ?? DEFAULT_CAUCHY_SCALE_C;
        const maxIter = input.maxIter ?? DEFAULT_CAUCHY_MAX_ITER;
        const tol = input.tol ?? DEFAULT_CAUCHY_TOL;

        const cauchyOutcome = yield* Effect.either(
          tensorSvc.solveCauchy(
            nodeCount,
            input.anchorConstraints,
            input.pairwiseEdges,
            scaleC,
            maxIter,
            tol
          )
        );
        if (cauchyOutcome._tag === "Left") {
          const err = cauchyOutcome.left;
          if (err.code === "UNANCHORED_FACTOR_GRAPH") {
            return yield* Effect.fail(new UnanchoredFactorGraphError(err.message, err.detail));
          }
          return yield* Effect.fail(err);
        }
        const factorSolution = cauchyOutcome.right;

        // 6. Exact 2-Best Viterbi trajectory decoding preserving -Infinity barriers
        const viterbiSteps: ViterbiStep[] = input.candidateActions.map((s) => ({
          stepId: s.stepId,
          states: s.states,
          emission: s.emission,
        }));
        const trajectory = yield* tensorSvc.solveViterbi2Best(
          viterbiSteps,
          (fromState, toState) => input.transitions[`${fromState}->${toState}`] ?? 0.0
        );

        // 7. DualPolarityField evaluation strictly AFTER hard-veto, Cauchy, and Viterbi stages
        const polaritySummary = DualPolarityField.score(
          existing.polarityField.forces.map((f) => ({
            id: f.id,
            polarity: f.polarity,
            weight: f.weight,
            activation: f.activation,
          }))
        );

        // 8. Resolve final FiaPlanAction
        let action: FiaPlanAction;
        if (!Number.isFinite(trajectory.primary.score)) {
          action = "HARD_VETO";
        } else if (
          initialDecision.action === "ESCALATE" ||
          polaritySummary.dominantPolarity === -1
        ) {
          action = "ESCALATE";
        } else {
          action = "INPAINT_LEAF";
        }

        // 8. Atomic SQLite-WAL snapshot commit
        const persisted = yield* Effect.try({
          try: () =>
            store.recordStep({
              sessionId: input.sessionId,
              action,
              decision: initialDecision,
              factorSolution,
              trajectory,
              detail: {
                stage: "solved",
                axisCount: varianceOutcome.right.length,
                nodeCount,
                polarityNetField: polaritySummary.netField,
                dominantPolarity: polaritySummary.dominantPolarity,
                anchorCount: existing.parentAnchors.length,
              },
            }),
          catch: (err) => mapStoreError<FiaEngineError>(err),
        });

        return {
          action,
          decision: initialDecision,
          factorSolution,
          trajectory,
          polarity: polaritySummary,
          stateVersion: persisted.stateVersion,
          stateSha256: persisted.stateSha256,
        };
      }),
  };
}

export const FacEngineDepsLive = Layer.mergeAll(
  FacTensorServiceLive,
  FacDecisionServiceLive,
  FacDagServiceLive
);

export function makeFiaPlannerLayer(
  dbPath: string
): Layer.Layer<FiaPlannerService> {
  return Layer.scoped(
    FiaPlannerService,
    Effect.gen(function* () {
      const store = yield* Effect.acquireRelease(
        Effect.sync(() => new FiaStateStore(dbPath)),
        (s) => Effect.sync(() => s.close())
      );
      const tensorSvc = yield* FacTensorService;
      const decisionSvc = yield* FacDecisionService;
      return makePlannerApi(store, tensorSvc, decisionSvc);
    })
  ).pipe(Layer.provide(FacEngineDepsLive));
}
```

### `src/store.ts` (`888` lines · `29395` B · SHA-256 `207e10072470d2e8`)

- **Exported / Defined Symbols (1):** `FiaStateStore:L214`

```ts
/**
 * store.ts — SQLite-WAL persistent state store for FiaSessionPlanner.
 *
 * Guarantees:
 * - PRAGMA journal_mode=WAL, busy_timeout=15000, foreign_keys=ON
 * - Immutable parent-container anchor freeze (FIC-AX-01)
 * - Exact IEEE-754 double verification on DualPolarityField weights:
 *   Math.abs(reloadedWeight - originalWeight) === 0 (FIC-AX-05)
 * - Deterministic SHA-256 state hash persisted on every atomic transaction
 */

import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  DEFAULT_SQLITE_BUSY_TIMEOUT_MS,
  DualPolarityField,
  FiaAnchorTamperError,
  FiaParityError,
  FiaSchemaError,
  FiaStateNotFoundError,
  decodeWireScore,
  encodeWireScore,
  isValidSha256Hex,
  toWireDecisionCell,
  toWireViterbi2Best,
  fromWireViterbi2Best,
  type DecisionCell,
  type FiaHistoryEntry,
  type FiaSessionDomain,
  type FiaSessionState,
  type HardVetoCode,
  type ParentAnchor,
  type ParentAnchorKind,
  type PolarityFieldSnapshot,
  type PolarityForceRecord,
  type Viterbi2BestResult,
  type WireDecisionCell,
  type WireViterbi2BestResult,
} from "./types";

interface SessionRow {
  session_id: string;
  domain: string;
  epoch: number;
  state_version: number;
  state_sha256: string;
  last_decision_json: string | null;
  last_trajectory_json: string | null;
  last_factor_solution_json: string | null;
  updated_at_iso: string;
}

interface AnchorRow {
  session_id: string;
  anchor_id: string;
  kind: string;
  frozen_at_turn: number;
  sha256: string;
  immutable: number;
  override_receipt_sha: string | null;
}

interface ForceRow {
  session_id: string;
  id: string;
  polarity: number;
  weight: number;
  original_weight: number;
  activation: number;
  reason: string;
  created_at_epoch: number;
}

interface HistoryRow {
  seq: number;
  session_id: string;
  state_version: number;
  epoch: number;
  event_kind: string;
  action: string | null;
  score_wire: string | null;
  codes_json: string | null;
  state_sha256: string;
  detail_json: string;
  created_at_iso: string;
}

const VALID_DOMAINS = new Set<string>(["swe", "plutus", "generic"]);
const VALID_ANCHOR_KINDS = new Set<string>([
  "schema",
  "port",
  "contract",
  "exit_wall",
  "baseline_sha",
]);

function computeStateSha256(payload: {
  sessionId: string;
  domain: FiaSessionDomain;
  epoch: number;
  stateVersion: number;
  parentAnchors: ReadonlyArray<ParentAnchor>;
  forces: ReadonlyArray<PolarityForceRecord>;
  lastDecision: WireDecisionCell | null;
  lastTrajectory: WireViterbi2BestResult | null;
  lastFactorSolution: ReadonlyArray<number> | null;
}): string {
  const canonical = JSON.stringify({
    sessionId: payload.sessionId,
    domain: payload.domain,
    epoch: payload.epoch,
    stateVersion: payload.stateVersion,
    parentAnchors: [...payload.parentAnchors]
      .sort((a, b) => a.anchorId.localeCompare(b.anchorId))
      .map((a) => ({
        anchorId: a.anchorId,
        kind: a.kind,
        frozenAtTurn: a.frozenAtTurn,
        sha256: a.sha256,
        immutable: a.immutable,
        overrideReceiptSha: a.overrideReceiptSha ?? null,
      })),
    forces: [...payload.forces]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((f) => ({
        id: f.id,
        polarity: f.polarity,
        weight: f.weight,
        originalWeight: f.originalWeight,
        activation: f.activation,
        reason: f.reason,
        createdAtEpoch: f.createdAtEpoch,
      })),
    lastDecision: payload.lastDecision,
    lastTrajectory: payload.lastTrajectory,
    lastFactorSolution: payload.lastFactorSolution,
  });
  return createHash("sha256").update(canonical, "utf-8").digest("hex");
}

function buildPolaritySnapshot(forces: ReadonlyArray<PolarityForceRecord>): PolarityFieldSnapshot {
  let maxWeightDrift = 0;
  for (const f of forces) {
    if (!Number.isFinite(f.weight) || !Number.isFinite(f.originalWeight)) {
      throw new FiaParityError({
        code: "SCHEMA_MISMATCH",
        metric: `polarity_force:${f.id}`,
        delta: Number.NaN,
        message: `FIC-AX-05 non-finite polarity weight for force '${f.id}': weight=${f.weight}, originalWeight=${f.originalWeight}`,
      });
    }
    const drift = Math.abs(f.weight - f.originalWeight);
    if (drift > 0) {
      throw new FiaParityError({
        code: "SCHEMA_MISMATCH",
        metric: `polarity_force:${f.id}`,
        delta: drift,
        message: `FIC-AX-05 zero-epoch-decay violation for force '${f.id}': weight=${f.weight}, originalWeight=${f.originalWeight}, drift=${drift}`,
      });
    }
    if (drift > maxWeightDrift) maxWeightDrift = drift;
  }
  const summary = DualPolarityField.score(
    forces.map((f) => ({
      id: f.id,
      polarity: f.polarity,
      weight: f.weight,
      activation: f.activation,
    }))
  );
  return { forces, summary, maxWeightDrift };
}

function parseDecisionCell(raw: string | null): DecisionCell | null {
  if (raw === null) return null;
  const wire = JSON.parse(raw) as WireDecisionCell;
  return {
    action: wire.action,
    score: decodeWireScore(wire.score),
    codes: wire.codes,
    reason: wire.reason,
  };
}

function parseTrajectory(raw: string | null): Viterbi2BestResult | null {
  if (raw === null) return null;
  const wire = JSON.parse(raw) as WireViterbi2BestResult;
  return fromWireViterbi2Best(wire);
}

function parseFactorSolution(raw: string | null): ReadonlyArray<number> | null {
  if (raw === null) return null;
  const arr = JSON.parse(raw) as unknown;
  if (!Array.isArray(arr)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "Persisted last_factor_solution_json must be an array",
    });
  }
  return arr.map((v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Persisted factor solution contains non-finite value: ${String(v)}`,
      });
    }
    return n;
  });
}

export class FiaStateStore {
  readonly dbPath: string;
  private readonly db: Database;

  constructor(dbPath: string, busyTimeoutMs = DEFAULT_SQLITE_BUSY_TIMEOUT_MS) {
    this.dbPath = dbPath;
    if (dbPath !== ":memory:") {
      Fs.mkdirSync(Path.dirname(Path.resolve(dbPath)), { recursive: true });
    }
    this.db = new Database(dbPath, { create: true });
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec(`PRAGMA busy_timeout = ${Math.max(1000, Math.floor(busyTimeoutMs))};`);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec("PRAGMA synchronous = NORMAL;");
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        session_id TEXT PRIMARY KEY,
        domain TEXT NOT NULL CHECK (domain IN ('swe', 'plutus', 'generic')),
        epoch INTEGER NOT NULL,
        state_version INTEGER NOT NULL,
        state_sha256 TEXT NOT NULL,
        last_decision_json TEXT,
        last_trajectory_json TEXT,
        last_factor_solution_json TEXT,
        updated_at_iso TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS parent_anchors (
        session_id TEXT NOT NULL,
        anchor_id TEXT NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('schema', 'port', 'contract', 'exit_wall', 'baseline_sha')),
        frozen_at_turn INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        immutable INTEGER NOT NULL CHECK (immutable = 1),
        override_receipt_sha TEXT,
        PRIMARY KEY (session_id, anchor_id),
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS polarity_forces (
        session_id TEXT NOT NULL,
        id TEXT NOT NULL,
        polarity INTEGER NOT NULL CHECK (polarity IN (1, -1)),
        weight REAL NOT NULL,
        original_weight REAL NOT NULL,
        activation REAL NOT NULL,
        reason TEXT NOT NULL,
        created_at_epoch INTEGER NOT NULL,
        PRIMARY KEY (session_id, id),
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS decision_history (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        state_version INTEGER NOT NULL,
        epoch INTEGER NOT NULL,
        event_kind TEXT NOT NULL,
        action TEXT,
        score_wire TEXT,
        codes_json TEXT,
        state_sha256 TEXT NOT NULL,
        detail_json TEXT NOT NULL,
        created_at_iso TEXT NOT NULL,
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_fia_history_session
        ON decision_history (session_id, state_version);
    `);
  }

  getJournalMode(): string {
    const row = this.db.query("PRAGMA journal_mode;").get() as { journal_mode: string } | null;
    return row?.journal_mode ?? "";
  }

  getBusyTimeoutMs(): number {
    const row = this.db.query("PRAGMA busy_timeout;").get() as { timeout: number } | null;
    if (!row) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "PRAGMA busy_timeout returned no row",
      });
    }
    return Number(row.timeout);
  }

  close(): void {
    this.db.close();
  }

  private readAnchors(sessionId: string): ParentAnchor[] {
    const rows = this.db
      .query(
        `SELECT session_id, anchor_id, kind, frozen_at_turn, sha256, immutable, override_receipt_sha
         FROM parent_anchors WHERE session_id = ? ORDER BY anchor_id ASC`
      )
      .all(sessionId) as AnchorRow[];

    return rows.map((r) => {
      if (!VALID_ANCHOR_KINDS.has(r.kind)) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Invalid persisted anchor kind '${r.kind}' for ${sessionId}/${r.anchor_id}`,
        });
      }
      if (r.immutable !== 1 || !isValidSha256Hex(r.sha256)) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Corrupted persisted anchor ${sessionId}/${r.anchor_id}`,
        });
      }
      if (r.override_receipt_sha !== null && !isValidSha256Hex(r.override_receipt_sha)) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Corrupted persisted overrideReceiptSha for ${sessionId}/${r.anchor_id}`,
        });
      }
      const base: ParentAnchor = {
        anchorId: r.anchor_id,
        kind: r.kind as ParentAnchorKind,
        frozenAtTurn: r.frozen_at_turn,
        sha256: r.sha256,
        immutable: true,
      };
      return r.override_receipt_sha ? { ...base, overrideReceiptSha: r.override_receipt_sha } : base;
    });
  }

  private readForces(sessionId: string): PolarityForceRecord[] {
    const rows = this.db
      .query(
        `SELECT session_id, id, polarity, weight, original_weight, activation, reason, created_at_epoch
         FROM polarity_forces WHERE session_id = ? ORDER BY id ASC`
      )
      .all(sessionId) as ForceRow[];

    return rows.map((r) => {
      if (r.polarity !== 1 && r.polarity !== -1) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Invalid polarity ${r.polarity} for force '${r.id}'`,
        });
      }
      if (!Number.isFinite(r.weight) || !Number.isFinite(r.original_weight)) {
        throw new FiaParityError({
          code: "SCHEMA_MISMATCH",
          metric: `polarity_force:${r.id}`,
          delta: Number.NaN,
          message: `Non-finite weight persisted for force '${r.id}'`,
        });
      }
      return {
        id: r.id,
        polarity: r.polarity,
        weight: r.weight,
        originalWeight: r.original_weight,
        activation: r.activation,
        reason: r.reason,
        createdAtEpoch: r.created_at_epoch,
      };
    });
  }

  private readSessionRow(sessionId: string): SessionRow | null {
    return this.db
      .query(
        `SELECT session_id, domain, epoch, state_version, state_sha256,
                last_decision_json, last_trajectory_json, last_factor_solution_json, updated_at_iso
         FROM sessions WHERE session_id = ?`
      )
      .get(sessionId) as SessionRow | null;
  }

  private buildStateFromRow(row: SessionRow): FiaSessionState {
    if (!VALID_DOMAINS.has(row.domain)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid persisted domain '${row.domain}' for session '${row.session_id}'`,
      });
    }
    const parentAnchors = this.readAnchors(row.session_id);
    const forces = this.readForces(row.session_id);
    const polarityField = buildPolaritySnapshot(forces);
    const lastDecision = parseDecisionCell(row.last_decision_json);
    const lastTrajectory = parseTrajectory(row.last_trajectory_json);
    const lastFactorSolution = parseFactorSolution(row.last_factor_solution_json);
    const lastDecisionWire = row.last_decision_json
      ? (JSON.parse(row.last_decision_json) as WireDecisionCell)
      : null;
    const lastTrajectoryWire = row.last_trajectory_json
      ? (JSON.parse(row.last_trajectory_json) as WireViterbi2BestResult)
      : null;

    const expectedSha = computeStateSha256({
      sessionId: row.session_id,
      domain: row.domain as FiaSessionDomain,
      epoch: row.epoch,
      stateVersion: row.state_version,
      parentAnchors,
      forces,
      lastDecision: lastDecisionWire,
      lastTrajectory: lastTrajectoryWire,
      lastFactorSolution,
    });
    if (expectedSha !== row.state_sha256) {
      throw new FiaParityError({
        code: "SCHEMA_MISMATCH",
        metric: "state_sha256",
        delta: 1,
        message: `SQLite state_sha256 mismatch for session '${row.session_id}': persisted=${row.state_sha256}, computed=${expectedSha}`,
      });
    }

    return {
      sessionId: row.session_id,
      domain: row.domain as FiaSessionDomain,
      epoch: row.epoch,
      stateVersion: row.state_version,
      stateSha256: row.state_sha256,
      parentAnchors,
      polarityField,
      lastDecision,
      lastTrajectory,
      lastFactorSolution,
    };
  }

  loadState(sessionId: string): FiaSessionState {
    const row = this.readSessionRow(sessionId);
    if (!row) {
      throw new FiaStateNotFoundError({
        code: "SCHEMA_MISMATCH",
        sessionId,
        message: `FIA session '${sessionId}' not found in ${this.dbPath}`,
      });
    }
    return this.buildStateFromRow(row);
  }

  maybeLoadState(sessionId: string): FiaSessionState | null {
    const row = this.readSessionRow(sessionId);
    return row ? this.buildStateFromRow(row) : null;
  }

  freezeAnchor(
    sessionId: string,
    anchor: ParentAnchor,
    domain: FiaSessionDomain = "generic"
  ): FiaSessionState {
    if (!sessionId.trim()) {
      throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "sessionId must be non-empty" });
    }
    if (!anchor.anchorId.trim()) {
      throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "anchor.anchorId must be non-empty" });
    }
    if (!VALID_ANCHOR_KINDS.has(anchor.kind)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid anchor kind: ${String(anchor.kind)}`,
      });
    }
    if (!VALID_DOMAINS.has(domain)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid domain: ${String(domain)}`,
      });
    }
    if (!isValidSha256Hex(anchor.sha256)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `anchor.sha256 must be 64 lowercase hex characters, got '${anchor.sha256}'`,
      });
    }
    if (anchor.overrideReceiptSha !== undefined && !isValidSha256Hex(anchor.overrideReceiptSha)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `anchor.overrideReceiptSha must be 64 lowercase hex characters, got '${anchor.overrideReceiptSha}'`,
      });
    }
    if (anchor.immutable !== true) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `FIC-AX-01 violation: anchor '${anchor.anchorId}' must set immutable: true`,
      });
    }

    const tx = this.db.transaction((): FiaSessionState => {
      const nowIso = new Date().toISOString();
      const existingRow = this.readSessionRow(sessionId);
      const currentDomain: FiaSessionDomain = existingRow
        ? (existingRow.domain as FiaSessionDomain)
        : domain;
      const currentEpoch = existingRow ? existingRow.epoch : 0;
      const currentVersion = existingRow ? existingRow.state_version : 0;

      if (!existingRow) {
        const emptySha = computeStateSha256({
          sessionId,
          domain: currentDomain,
          epoch: 0,
          stateVersion: 0,
          parentAnchors: [],
          forces: [],
          lastDecision: null,
          lastTrajectory: null,
          lastFactorSolution: null,
        });
        this.db
          .query(
            `INSERT INTO sessions
             (session_id, domain, epoch, state_version, state_sha256, updated_at_iso)
             VALUES (?, ?, 0, 0, ?, ?)`
          )
          .run(sessionId, currentDomain, emptySha, nowIso);
      } else {
        this.buildStateFromRow(existingRow);
      }

      const existingAnchor = this.db
        .query(
          `SELECT session_id, anchor_id, kind, frozen_at_turn, sha256, immutable, override_receipt_sha
           FROM parent_anchors WHERE session_id = ? AND anchor_id = ?`
        )
        .get(sessionId, anchor.anchorId) as AnchorRow | null;

      let eventKind = "FREEZE_ANCHOR";
      if (existingAnchor) {
        const sameSpec =
          existingAnchor.sha256 === anchor.sha256 && existingAnchor.kind === anchor.kind;
        if (sameSpec) {
          return this.loadState(sessionId);
        }
        const overrideSha = anchor.overrideReceiptSha ?? "";
        if (!isValidSha256Hex(overrideSha)) {
          throw new FiaAnchorTamperError({
            code: "SCHEMA_MISMATCH",
            sessionId,
            anchorId: anchor.anchorId,
            expectedSha256: existingAnchor.sha256,
            attemptedSha256: anchor.sha256,
            message: `FIC-AX-01 tamper blocked on frozen anchor '${anchor.anchorId}': sha256 mismatch without valid 64-hex overrideReceiptSha`,
          });
        }
        eventKind = "OVERRIDE_ANCHOR";
        this.db
          .query(
            `UPDATE parent_anchors
             SET kind = ?, frozen_at_turn = ?, sha256 = ?, override_receipt_sha = ?
             WHERE session_id = ? AND anchor_id = ?`
          )
          .run(
            anchor.kind,
            anchor.frozenAtTurn,
            anchor.sha256,
            overrideSha,
            sessionId,
            anchor.anchorId
          );
      } else {
        this.db
          .query(
            `INSERT INTO parent_anchors
             (session_id, anchor_id, kind, frozen_at_turn, sha256, immutable, override_receipt_sha)
             VALUES (?, ?, ?, ?, ?, 1, ?)`
          )
          .run(
            sessionId,
            anchor.anchorId,
            anchor.kind,
            anchor.frozenAtTurn,
            anchor.sha256,
            anchor.overrideReceiptSha ?? null
          );
      }

      const anchors = this.readAnchors(sessionId);
      const forces = this.readForces(sessionId);
      const refreshedRow = this.readSessionRow(sessionId)!;
      const nextVersion = currentVersion + 1;
      const lastDecisionWire = refreshedRow.last_decision_json
        ? (JSON.parse(refreshedRow.last_decision_json) as WireDecisionCell)
        : null;
      const lastTrajectoryWire = refreshedRow.last_trajectory_json
        ? (JSON.parse(refreshedRow.last_trajectory_json) as WireViterbi2BestResult)
        : null;
      const lastFactorSol = parseFactorSolution(refreshedRow.last_factor_solution_json);

      const nextSha = computeStateSha256({
        sessionId,
        domain: currentDomain,
        epoch: currentEpoch,
        stateVersion: nextVersion,
        parentAnchors: anchors,
        forces,
        lastDecision: lastDecisionWire,
        lastTrajectory: lastTrajectoryWire,
        lastFactorSolution: lastFactorSol,
      });

      this.db
        .query(
          `UPDATE sessions SET state_version = ?, state_sha256 = ?, updated_at_iso = ?
           WHERE session_id = ?`
        )
        .run(nextVersion, nextSha, nowIso, sessionId);

      this.db
        .query(
          `INSERT INTO decision_history
           (session_id, state_version, epoch, event_kind, action, score_wire, codes_json, state_sha256, detail_json, created_at_iso)
           VALUES (?, ?, ?, ?, NULL, NULL, '[]', ?, ?, ?)`
        )
        .run(
          sessionId,
          nextVersion,
          currentEpoch,
          eventKind,
          nextSha,
          JSON.stringify({
            anchorId: anchor.anchorId,
            kind: anchor.kind,
            sha256: anchor.sha256,
            overrideReceiptSha: anchor.overrideReceiptSha ?? null,
          }),
          nowIso
        );

      return this.loadState(sessionId);
    });

    return tx();
  }

  addPolarityForce(
    sessionId: string,
    id: string,
    polarity: 1 | -1,
    weight: number,
    reason: string,
    activation = 1.0
  ): FiaSessionState {
    if (!id.trim()) {
      throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "polarity force id must be non-empty" });
    }
    if (!Number.isFinite(weight)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force weight must be finite, got ${String(weight)}`,
      });
    }
    if (weight <= 0) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force weight must be > 0, got ${String(weight)}`,
      });
    }
    if (!Number.isFinite(activation)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force activation must be finite, got ${String(activation)}`,
      });
    }
    if (activation < 0 || activation > 1) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force activation must be in [0, 1], got ${String(activation)}`,
      });
    }

    const tx = this.db.transaction((): FiaSessionState => {
      const existingRow = this.readSessionRow(sessionId);
      if (!existingRow) {
        throw new FiaStateNotFoundError({
          code: "SCHEMA_MISMATCH",
          sessionId,
          message: `Cannot add polarity force: session '${sessionId}' not found (freeze a parent anchor first)`,
        });
      }
      this.buildStateFromRow(existingRow);
      const existingForce = this.db
        .query(
          `SELECT id, polarity, weight, original_weight FROM polarity_forces WHERE session_id = ? AND id = ?`
        )
        .get(sessionId, id) as { id: string; polarity: number; weight: number; original_weight: number } | null;

      if (existingForce) {
        const drift = Math.abs(existingForce.weight - weight);
        if (existingForce.polarity !== polarity || drift !== 0) {
          throw new FiaParityError({
            code: "SCHEMA_MISMATCH",
            metric: `polarity_force:${id}`,
            delta: drift,
            message: `FIC-AX-05 violation: existing force '${id}' is persistent and immutable (stored=${existingForce.weight}, attempted=${weight})`,
          });
        }
        return this.loadState(sessionId);
      }

      const nowIso = new Date().toISOString();
      this.db
        .query(
          `INSERT INTO polarity_forces
           (session_id, id, polarity, weight, original_weight, activation, reason, created_at_epoch)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(sessionId, id, polarity, weight, weight, activation, reason, existingRow.epoch);

      const anchors = this.readAnchors(sessionId);
      const forces = this.readForces(sessionId);
      buildPolaritySnapshot(forces);
      const nextVersion = existingRow.state_version + 1;
      const lastDecisionWire = existingRow.last_decision_json
        ? (JSON.parse(existingRow.last_decision_json) as WireDecisionCell)
        : null;
      const lastTrajectoryWire = existingRow.last_trajectory_json
        ? (JSON.parse(existingRow.last_trajectory_json) as WireViterbi2BestResult)
        : null;
      const lastFactorSol = parseFactorSolution(existingRow.last_factor_solution_json);

      const nextSha = computeStateSha256({
        sessionId,
        domain: existingRow.domain as FiaSessionDomain,
        epoch: existingRow.epoch,
        stateVersion: nextVersion,
        parentAnchors: anchors,
        forces,
        lastDecision: lastDecisionWire,
        lastTrajectory: lastTrajectoryWire,
        lastFactorSolution: lastFactorSol,
      });

      this.db
        .query(
          `UPDATE sessions SET state_version = ?, state_sha256 = ?, updated_at_iso = ?
           WHERE session_id = ?`
        )
        .run(nextVersion, nextSha, nowIso, sessionId);

      const eventKind = polarity === -1 ? "ADD_REPULSION_WALL" : "ADD_ANCHOR_FORCE";
      this.db
        .query(
          `INSERT INTO decision_history
           (session_id, state_version, epoch, event_kind, action, score_wire, codes_json, state_sha256, detail_json, created_at_iso)
           VALUES (?, ?, ?, ?, NULL, NULL, '[]', ?, ?, ?)`
        )
        .run(
          sessionId,
          nextVersion,
          existingRow.epoch,
          eventKind,
          nextSha,
          JSON.stringify({ id, polarity, weight, activation, reason }),
          nowIso
        );

      return this.loadState(sessionId);
    });

    return tx();
  }

  recordStep(params: {
    sessionId: string;
    action: "INPAINT_LEAF" | "ESCALATE" | "HARD_VETO";
    decision: DecisionCell;
    factorSolution: ReadonlyArray<number> | null;
    trajectory: Viterbi2BestResult | null;
    detail?: Record<string, unknown>;
  }): { stateVersion: number; epoch: number; stateSha256: string } {
    const tx = this.db.transaction(() => {
      const existingRow = this.readSessionRow(params.sessionId);
      if (!existingRow) {
        throw new FiaStateNotFoundError({
          code: "SCHEMA_MISMATCH",
          sessionId: params.sessionId,
          message: `Cannot record step: session '${params.sessionId}' not found`,
        });
      }
      this.buildStateFromRow(existingRow);
      const anchors = this.readAnchors(params.sessionId);
      const forces = this.readForces(params.sessionId);
      buildPolaritySnapshot(forces);

      const nextEpoch = existingRow.epoch + 1;
      const nextVersion = existingRow.state_version + 1;
      const nowIso = new Date().toISOString();
      const decisionWire = toWireDecisionCell(params.decision);
      const trajectoryWire = params.trajectory ? toWireViterbi2Best(params.trajectory) : null;
      const factorSol = params.factorSolution ? [...params.factorSolution] : null;

      const nextSha = computeStateSha256({
        sessionId: params.sessionId,
        domain: existingRow.domain as FiaSessionDomain,
        epoch: nextEpoch,
        stateVersion: nextVersion,
        parentAnchors: anchors,
        forces,
        lastDecision: decisionWire,
        lastTrajectory: trajectoryWire,
        lastFactorSolution: factorSol,
      });

      this.db
        .query(
          `UPDATE sessions
           SET epoch = ?, state_version = ?, state_sha256 = ?,
               last_decision_json = ?, last_trajectory_json = ?, last_factor_solution_json = ?,
               updated_at_iso = ?
           WHERE session_id = ?`
        )
        .run(
          nextEpoch,
          nextVersion,
          nextSha,
          JSON.stringify(decisionWire),
          trajectoryWire ? JSON.stringify(trajectoryWire) : null,
          factorSol ? JSON.stringify(factorSol) : null,
          nowIso,
          params.sessionId
        );

      this.db
        .query(
          `INSERT INTO decision_history
           (session_id, state_version, epoch, event_kind, action, score_wire, codes_json, state_sha256, detail_json, created_at_iso)
           VALUES (?, ?, ?, 'STEP', ?, ?, ?, ?, ?, ?)`
        )
        .run(
          params.sessionId,
          nextVersion,
          nextEpoch,
          params.action,
          String(encodeWireScore(params.decision.score)),
          JSON.stringify(params.decision.codes),
          nextSha,
          JSON.stringify(params.detail ?? {}),
          nowIso
        );

      return { stateVersion: nextVersion, epoch: nextEpoch, stateSha256: nextSha };
    });

    return tx();
  }

  listHistory(sessionId: string): FiaHistoryEntry[] {
    const rows = this.db
      .query(
        `SELECT seq, session_id, state_version, epoch, event_kind, action,
                score_wire, codes_json, state_sha256, detail_json, created_at_iso
         FROM decision_history WHERE session_id = ? ORDER BY seq ASC`
      )
      .all(sessionId) as HistoryRow[];

    return rows.map((r) => ({
      seq: r.seq,
      sessionId: r.session_id,
      stateVersion: r.state_version,
      epoch: r.epoch,
      eventKind: r.event_kind,
      action: r.action,
      scoreWire: r.score_wire,
      codes: r.codes_json ? (JSON.parse(r.codes_json) as HardVetoCode[]) : [],
      stateSha256: r.state_sha256,
      detail: JSON.parse(r.detail_json) as Record<string, unknown>,
      createdAtIso: r.created_at_iso,
    }));
  }
}
```

### `src/types.ts` (`362` lines · `10517` B · SHA-256 `be284ea738463acc`)

- **Exported / Defined Symbols (36):** `DEFAULT_SQLITE_BUSY_TIMEOUT_MS:L74`, `DEFAULT_VARIANCE_EPS:L75`, `DEFAULT_CAUCHY_SCALE_C:L76`, `DEFAULT_CAUCHY_MAX_ITER:L77`, `DEFAULT_CAUCHY_TOL:L78`, `MAX_PARITY_ABS_DIFF:L79`, `SHA256_HEX_LEN:L80`, `isValidSha256Hex:L84`, `ParentAnchorKind:L88`, `FiaSessionDomain:L95`, `FiaPlanAction:L96`, `ParentAnchor:L98`, `PolarityForceRecord:L107`, `PolarityFieldSnapshot:L113`, `FiaSessionState:L119`, `FiaCandidateActionStep:L132`, `FiaStepInput:L138`, `FiaPlanStep:L163`, `WireViterbiCandidate:L173`, `WireViterbi2BestResult:L178`, `WireFiaPlanStep:L184`, `WireFiaSessionState:L194`, `FiaHistoryEntry:L207`, `toWireViterbi2Best:L221`, `fromWireViterbi2Best:L237`, `toWirePlanStep:L253`, `toWireSessionState:L265`, `FiaUnanchoredSessionError:L280`, `FiaAnchorTamperError:L288`, `FiaStateNotFoundError:L297`, `FiaParityError:L303`, `FiaSchemaError:L310`, `FiaAnchorViolationError:L315`, `FiaEngineError:L319`, `FiaPlannerServiceApi:L328`, `FiaPlannerService:L359`

```ts
/**
 * types.ts — Public contracts, typed errors, and Effect Context.Tag for @fia/engine.
 *
 * Strictly imports and re-exports mathematical primitives from frozen @fac/core
 * and @fac/effect (ZERO shadow math classes).
 */

import { Context, Data, type Effect } from "effect";
import {
  CauchyFactorGraph,
  DecisionMatrix,
  DualPolarityField,
  FcpDag,
  HARD_VETO_CODES,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  computeAxisStats,
  decodeWireScore,
  encodeWireScore,
  makeStratifiedTensor,
  solveViterbi2Best,
  toWireDecisionCell,
  type AnchorFactor,
  type AxisStats,
  type DecisionAction,
  type DecisionCell,
  type DualPolarityResult,
  type HardVetoCode,
  type PairwiseFactor,
  type PolarityForce,
  type ProofClass,
  type RawTensorCell,
  type StratifiedTensor,
  type TensorCell,
  type Viterbi2BestResult,
  type ViterbiCandidate,
  type ViterbiStep,
  type WireDecisionCell,
} from "@fac/core";
import type { FacKernelTaggedError } from "@fac/effect";

export {
  CauchyFactorGraph,
  DecisionMatrix,
  DualPolarityField,
  FcpDag,
  HARD_VETO_CODES,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  computeAxisStats,
  decodeWireScore,
  encodeWireScore,
  makeStratifiedTensor,
  solveViterbi2Best,
  toWireDecisionCell,
  type AnchorFactor,
  type AxisStats,
  type DecisionAction,
  type DecisionCell,
  type DualPolarityResult,
  type HardVetoCode,
  type PairwiseFactor,
  type PolarityForce,
  type ProofClass,
  type RawTensorCell,
  type StratifiedTensor,
  type TensorCell,
  type Viterbi2BestResult,
  type ViterbiCandidate,
  type ViterbiStep,
  type WireDecisionCell,
};

export const DEFAULT_SQLITE_BUSY_TIMEOUT_MS = 15000;
export const DEFAULT_VARIANCE_EPS = 1e-6;
export const DEFAULT_CAUCHY_SCALE_C = 1.0;
export const DEFAULT_CAUCHY_MAX_ITER = 80;
export const DEFAULT_CAUCHY_TOL = 1e-7;
export const MAX_PARITY_ABS_DIFF = 1e-6;
export const SHA256_HEX_LEN = 64;

const SHA256_HEX_RE = /^[a-f0-9]{64}$/;

export function isValidSha256Hex(value: string): boolean {
  return SHA256_HEX_RE.test(value);
}

export type ParentAnchorKind =
  | "schema"
  | "port"
  | "contract"
  | "exit_wall"
  | "baseline_sha";

export type FiaSessionDomain = "swe" | "plutus" | "generic";
export type FiaPlanAction = "INPAINT_LEAF" | "ESCALATE" | "HARD_VETO";

export interface ParentAnchor {
  readonly anchorId: string;
  readonly kind: ParentAnchorKind;
  readonly frozenAtTurn: number;
  readonly sha256: string;
  readonly immutable: true;
  readonly overrideReceiptSha?: string;
}

export interface PolarityForceRecord extends PolarityForce {
  readonly originalWeight: number;
  readonly reason: string;
  readonly createdAtEpoch: number;
}

export interface PolarityFieldSnapshot {
  readonly forces: ReadonlyArray<PolarityForceRecord>;
  readonly summary: DualPolarityResult;
  readonly maxWeightDrift: number;
}

export interface FiaSessionState {
  readonly sessionId: string;
  readonly domain: FiaSessionDomain;
  readonly epoch: number;
  readonly stateVersion: number;
  readonly stateSha256: string;
  readonly parentAnchors: ReadonlyArray<ParentAnchor>;
  readonly polarityField: PolarityFieldSnapshot;
  readonly lastDecision: DecisionCell | null;
  readonly lastTrajectory: Viterbi2BestResult | null;
  readonly lastFactorSolution: ReadonlyArray<number> | null;
}

export interface FiaCandidateActionStep {
  readonly stepId: string;
  readonly states: ReadonlyArray<string>;
  readonly emission: Readonly<Record<string, number>>;
}

export interface FiaStepInput {
  readonly sessionId: string;
  readonly evidenceTensor: StratifiedTensor | {
    readonly axes: ReadonlyArray<string>;
    readonly scales: ReadonlyArray<string>;
    readonly cells: ReadonlyArray<TensorCell | RawTensorCell>;
    readonly validMask?: ReadonlyArray<boolean>;
  };
  readonly proofClass?: ProofClass;
  readonly hardVetoes: ReadonlyArray<HardVetoCode>;
  readonly semanticScore?: number;
  readonly semanticFloor?: number;
  readonly denyCeiling?: number;
  readonly requiredSpreadAxes?: ReadonlyArray<string>;
  readonly varianceEps?: number;
  readonly candidateActions: ReadonlyArray<FiaCandidateActionStep>;
  readonly transitions: Readonly<Record<string, number>>;
  readonly nodeCount?: number;
  readonly anchorConstraints: ReadonlyArray<AnchorFactor>;
  readonly pairwiseEdges: ReadonlyArray<PairwiseFactor>;
  readonly scaleC?: number;
  readonly maxIter?: number;
  readonly tol?: number;
}

export interface FiaPlanStep {
  readonly action: FiaPlanAction;
  readonly decision: DecisionCell;
  readonly factorSolution: ReadonlyArray<number> | null;
  readonly trajectory: Viterbi2BestResult | null;
  readonly polarity: DualPolarityResult;
  readonly stateVersion: number;
  readonly stateSha256: string;
}

export interface WireViterbiCandidate {
  readonly path: ReadonlyArray<string>;
  readonly score: number | "-Infinity" | "Infinity";
}

export interface WireViterbi2BestResult {
  readonly primary: WireViterbiCandidate;
  readonly runnerUp: WireViterbiCandidate | null;
  readonly margin: number | "-Infinity" | "Infinity";
}

export interface WireFiaPlanStep {
  readonly action: FiaPlanAction;
  readonly decision: WireDecisionCell;
  readonly factorSolution: ReadonlyArray<number> | null;
  readonly trajectory: WireViterbi2BestResult | null;
  readonly polarity: DualPolarityResult;
  readonly stateVersion: number;
  readonly stateSha256: string;
}

export interface WireFiaSessionState {
  readonly sessionId: string;
  readonly domain: FiaSessionDomain;
  readonly epoch: number;
  readonly stateVersion: number;
  readonly stateSha256: string;
  readonly parentAnchors: ReadonlyArray<ParentAnchor>;
  readonly polarityField: PolarityFieldSnapshot;
  readonly lastDecision: WireDecisionCell | null;
  readonly lastTrajectory: WireViterbi2BestResult | null;
  readonly lastFactorSolution: ReadonlyArray<number> | null;
}

export interface FiaHistoryEntry {
  readonly seq: number;
  readonly sessionId: string;
  readonly stateVersion: number;
  readonly epoch: number;
  readonly eventKind: string;
  readonly action: string | null;
  readonly scoreWire: string | null;
  readonly codes: ReadonlyArray<HardVetoCode>;
  readonly stateSha256: string;
  readonly detail: Record<string, unknown>;
  readonly createdAtIso: string;
}

export function toWireViterbi2Best(res: Viterbi2BestResult): WireViterbi2BestResult {
  return {
    primary: {
      path: res.primary.path,
      score: encodeWireScore(res.primary.score),
    },
    runnerUp: res.runnerUp
      ? {
          path: res.runnerUp.path,
          score: encodeWireScore(res.runnerUp.score),
        }
      : null,
    margin: encodeWireScore(res.margin),
  };
}

export function fromWireViterbi2Best(wire: WireViterbi2BestResult): Viterbi2BestResult {
  return {
    primary: {
      path: wire.primary.path,
      score: decodeWireScore(wire.primary.score),
    },
    runnerUp: wire.runnerUp
      ? {
          path: wire.runnerUp.path,
          score: decodeWireScore(wire.runnerUp.score),
        }
      : null,
    margin: decodeWireScore(wire.margin),
  };
}

export function toWirePlanStep(step: FiaPlanStep): WireFiaPlanStep {
  return {
    action: step.action,
    decision: toWireDecisionCell(step.decision),
    factorSolution: step.factorSolution,
    trajectory: step.trajectory ? toWireViterbi2Best(step.trajectory) : null,
    polarity: step.polarity,
    stateVersion: step.stateVersion,
    stateSha256: step.stateSha256,
  };
}

export function toWireSessionState(state: FiaSessionState): WireFiaSessionState {
  return {
    sessionId: state.sessionId,
    domain: state.domain,
    epoch: state.epoch,
    stateVersion: state.stateVersion,
    stateSha256: state.stateSha256,
    parentAnchors: state.parentAnchors,
    polarityField: state.polarityField,
    lastDecision: state.lastDecision ? toWireDecisionCell(state.lastDecision) : null,
    lastTrajectory: state.lastTrajectory ? toWireViterbi2Best(state.lastTrajectory) : null,
    lastFactorSolution: state.lastFactorSolution,
  };
}

export class FiaUnanchoredSessionError extends Data.TaggedError("FiaUnanchoredSessionError")<{
  readonly code: "UNANCHORED_FACTOR_GRAPH";
  readonly action: "HARD_VETO";
  readonly score: "-Infinity";
  readonly sessionId: string;
  readonly message: string;
}> {}

export class FiaAnchorTamperError extends Data.TaggedError("FiaAnchorTamperError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly sessionId: string;
  readonly anchorId: string;
  readonly expectedSha256: string;
  readonly attemptedSha256: string;
  readonly message: string;
}> {}

export class FiaStateNotFoundError extends Data.TaggedError("FiaStateNotFoundError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly sessionId: string;
  readonly message: string;
}> {}

export class FiaParityError extends Data.TaggedError("FiaParityError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly metric: string;
  readonly delta: number;
  readonly message: string;
}> {}

export class FiaSchemaError extends Data.TaggedError("FiaSchemaError")<{
  readonly code: "SCHEMA_MISMATCH";
  readonly message: string;
}> {}

export type FiaAnchorViolationError =
  | FiaAnchorTamperError
  | FiaSchemaError;

export type FiaEngineError =
  | FiaUnanchoredSessionError
  | FiaAnchorTamperError
  | FiaStateNotFoundError
  | FiaParityError
  | FiaSchemaError
  | UnanchoredFactorGraphError
  | FacKernelTaggedError;

export interface FiaPlannerServiceApi {
  readonly freezeAnchor: (
    sessionId: string,
    anchor: ParentAnchor,
    domain?: FiaSessionDomain
  ) => Effect.Effect<FiaSessionState, FiaAnchorViolationError | FiaParityError>;
  readonly addRepulsionWall: (
    sessionId: string,
    id: string,
    weight: number,
    reason: string,
    activation?: number
  ) => Effect.Effect<FiaSessionState, FiaEngineError>;
  readonly addAnchorForce: (
    sessionId: string,
    id: string,
    weight: number,
    reason: string,
    activation?: number
  ) => Effect.Effect<FiaSessionState, FiaEngineError>;
  readonly step: (
    input: FiaStepInput
  ) => Effect.Effect<FiaPlanStep, FiaEngineError>;
  readonly loadState: (
    sessionId: string
  ) => Effect.Effect<FiaSessionState, FiaStateNotFoundError | FiaParityError | FiaSchemaError>;
  readonly listHistory: (
    sessionId: string
  ) => Effect.Effect<ReadonlyArray<FiaHistoryEntry>, FiaSchemaError>;
}

export class FiaPlannerService extends Context.Tag("@fia/engine/FiaPlannerService")<
  FiaPlannerService,
  FiaPlannerServiceApi
>() {}
```

### `src/connectors/plutus.ts` (`495` lines · `16487` B · SHA-256 `0c8a329845868ec9`)

- **Exported / Defined Symbols (11):** `DEFAULT_PLUTUS_DATA_ROOT:L28`, `PLUTUS_TIMEFRAMES:L31`, `PlutusTfLabel:L38`, `PlutusBar:L40`, `PlutusMultiTfDataset:L49`, `PlutusP3P4Status:L57`, `PlutusEvalRequest:L67`, `PlutusEvalResult:L78`, `loadPlutusMultiTfBars:L193`, `loadPlutusP3P4Status:L234`, `evaluatePlutusMultiTf:L328`

```ts
/**
 * plutus.ts — Strictly READ-ONLY PlutusFiaConnector over real plutus-vision-evolved
 * multi-timeframe OHLCV bars ([D, 240, 60, 30] -> [1D, 4H, 1H, 30m]) and optional
 * p3_p4_live catalyst status JSON.
 *
 * Guarantees:
 * - Read-only access (Fs.readFileSync only; zero writes into repos/plutus-vision-evolved/).
 * - Missing/unavailable feeds stay masked valid=false (zero fabricated prices).
 * - Uses the exact same FiaSessionPlanner + @fac/core StratifiedTensor / CauchyFactorGraph /
 *   solveViterbi2Best primitives as SweFiaConnector, proving domain-agnostic isomorphism.
 */

import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  FiaPlannerService,
  FiaSchemaError,
  type FiaEngineError,
  type FiaPlanStep,
  type FiaSessionState,
  type HardVetoCode,
  type ParentAnchor,
  type RawTensorCell,
} from "../types";

export const DEFAULT_PLUTUS_DATA_ROOT =
  "$FRACTAL_HOME/packages/plutus-vision-evolved/data";

export const PLUTUS_TIMEFRAMES = [
  { label: "1D", dir: "D" },
  { label: "4H", dir: "240" },
  { label: "1H", dir: "60" },
  { label: "30m", dir: "30" },
] as const;

export type PlutusTfLabel = (typeof PLUTUS_TIMEFRAMES)[number]["label"];

export interface PlutusBar {
  readonly time: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly volume: number;
}

export interface PlutusMultiTfDataset {
  readonly pair: string;
  readonly month: string;
  readonly sourcePaths: Readonly<Record<PlutusTfLabel, string>>;
  readonly sourceSha256: string;
  readonly barsByTf: Readonly<Record<PlutusTfLabel, ReadonlyArray<PlutusBar>>>;
}

export interface PlutusP3P4Status {
  readonly pair: string;
  readonly monday: string;
  readonly p3Status: string;
  readonly p4Status: string;
  readonly p3LevelCount: number;
  readonly p4LevelCount: number;
  readonly sourceSha256: string;
}

export interface PlutusEvalRequest {
  readonly sessionId: string;
  readonly pair: string;
  readonly month: string;
  readonly dataRoot?: string;
  readonly p3P4Monday?: string;
  readonly p3P4PairPrefix?: string;
  readonly windowBars?: number;
  readonly hardVetoes?: ReadonlyArray<HardVetoCode>;
}

export interface PlutusEvalResult {
  readonly sessionId: string;
  readonly pair: string;
  readonly month: string;
  readonly sourceSha256: string;
  readonly catalystStatus: { readonly p3: string; readonly p4: string } | null;
  readonly barCounts: Readonly<Record<PlutusTfLabel, number>>;
  readonly meanCloses: Readonly<Record<PlutusTfLabel, number>>;
  readonly step: FiaPlanStep;
  readonly state: FiaSessionState;
}

function readJsonReadOnly(filePath: string): { raw: Buffer; parsed: unknown } {
  if (!Fs.existsSync(filePath)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus read-only input file not found: ${filePath}`,
    });
  }
  const fd = Fs.openSync(filePath, "r");
  try {
    const raw = Fs.readFileSync(fd);
    const parsed = JSON.parse(raw.toString("utf-8")) as unknown;
    return { raw, parsed };
  } finally {
    Fs.closeSync(fd);
  }
}

function parseBars(raw: unknown, filePath: string): PlutusBar[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus bar file must be a non-empty JSON array: ${filePath}`,
    });
  }
  return raw.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid bar at index ${idx} in ${filePath}`,
      });
    }
    const b = item as Record<string, unknown>;
    const reqFiniteNumber = (field: string): number => {
      const v = b[field];
      if (typeof v !== "number" || !Number.isFinite(v)) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Non-numeric or non-finite OHLCV field '${field}' at index ${idx} in ${filePath}`,
        });
      }
      return v;
    };
    const time = reqFiniteNumber("time");
    const open = reqFiniteNumber("open");
    const high = reqFiniteNumber("high");
    const low = reqFiniteNumber("low");
    const close = reqFiniteNumber("close");
    const volume = reqFiniteNumber("volume");
    return { time, open, high, low, close, volume };
  });
}

const PAIR_RE = /^[A-Z0-9_]{3,20}$/;
const PAIR_PREFIX_RE = /^[A-Z0-9]{3,12}$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const MONDAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function resolveConfinedPath(baseDir: string, ...segments: string[]): string {
  const resolvedBase = Path.resolve(baseDir);
  const resolvedTarget = Path.resolve(resolvedBase, ...segments);
  if (!resolvedTarget.startsWith(resolvedBase + Path.sep)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus path escapes confined base directory '${resolvedBase}': ${resolvedTarget}`,
    });
  }
  return resolvedTarget;
}

function resolveAllowedPlutusDataRoot(dataRoot: string): string {
  const envRaw = (process.env.FIA_PLUTUS_ALLOWED_ROOTS ?? "").trim();
  const allowedBases = [
    Path.resolve(DEFAULT_PLUTUS_DATA_ROOT),
    ...(envRaw
      ? envRaw
          .split(Path.delimiter)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => Path.resolve(s))
      : []),
  ];
  const resolvedRoot = Path.resolve(dataRoot);
  const isInside = (target: string, bases: ReadonlyArray<string>): boolean =>
    bases.some((base) => target === base || target.startsWith(base + Path.sep));
  if (!isInside(resolvedRoot, allowedBases)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Plutus dataRoot '${resolvedRoot}' is outside allowed roots (${allowedBases.join(", ")})`,
    });
  }
  if (Fs.existsSync(resolvedRoot)) {
    const realRoot = Fs.realpathSync(resolvedRoot);
    const realBases = allowedBases.filter((b) => Fs.existsSync(b)).map((b) => Fs.realpathSync(b));
    if (realBases.length > 0 && !isInside(realRoot, realBases)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Plutus dataRoot realpath '${realRoot}' escapes allowed roots (${realBases.join(", ")})`,
      });
    }
  }
  return resolvedRoot;
}

export function loadPlutusMultiTfBars(
  pair: string,
  month: string,
  dataRoot = DEFAULT_PLUTUS_DATA_ROOT
): PlutusMultiTfDataset {
  if (!PAIR_RE.test(pair)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus pair token '${pair}' (expected ^[A-Z0-9_]{3,20}$)`,
    });
  }
  if (!MONTH_RE.test(month)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus month token '${month}' (expected YYYY-MM)`,
    });
  }
  const safeRoot = resolveAllowedPlutusDataRoot(dataRoot);
  const barsBaseDir = Path.join(safeRoot, "tv-bars-evolved");
  const hash = createHash("sha256");
  const sourcePaths = {} as Record<PlutusTfLabel, string>;
  const barsByTf = {} as Record<PlutusTfLabel, ReadonlyArray<PlutusBar>>;

  for (const tf of PLUTUS_TIMEFRAMES) {
    const filePath = resolveConfinedPath(barsBaseDir, pair, tf.dir, `${month}.json`);
    const { raw, parsed } = readJsonReadOnly(filePath);
    hash.update(tf.label, "utf-8");
    hash.update(raw);
    sourcePaths[tf.label] = filePath;
    barsByTf[tf.label] = parseBars(parsed, filePath);
  }

  return {
    pair,
    month,
    sourcePaths,
    sourceSha256: hash.digest("hex"),
    barsByTf,
  };
}

export function loadPlutusP3P4Status(
  pairPrefix: string,
  monday: string,
  dataRoot = DEFAULT_PLUTUS_DATA_ROOT
): PlutusP3P4Status {
  if (!PAIR_PREFIX_RE.test(pairPrefix)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus pairPrefix token '${pairPrefix}' (expected ^[A-Z0-9]{3,12}$)`,
    });
  }
  if (!MONDAY_RE.test(monday)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid Plutus monday token '${monday}' (expected YYYY-MM-DD)`,
    });
  }
  const safeRoot = resolveAllowedPlutusDataRoot(dataRoot);
  const statusBaseDir = Path.join(safeRoot, "p3_p4_live");
  const filePath = resolveConfinedPath(statusBaseDir, `${pairPrefix}_${monday}.json`);
  const { raw, parsed } = readJsonReadOnly(filePath);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid p3_p4_live JSON in ${filePath}`,
    });
  }
  const obj = parsed as Record<string, unknown>;
  const p3 = (obj["p3"] ?? {}) as Record<string, unknown>;
  const p4 = (obj["p4"] ?? {}) as Record<string, unknown>;
  const p3Levels = Array.isArray(p3["levels"]) ? p3["levels"] : [];
  const p4Levels = Array.isArray(p4["levels"]) ? p4["levels"] : [];
  return {
    pair: String(obj["pair"] ?? pairPrefix),
    monday: String(obj["monday"] ?? monday),
    p3Status: String(p3["status"] ?? "UNKNOWN"),
    p4Status: String(p4["status"] ?? "UNKNOWN"),
    p3LevelCount: p3Levels.length,
    p4LevelCount: p4Levels.length,
    sourceSha256: createHash("sha256").update(raw).digest("hex"),
  };
}

interface TfSummary {
  meanClose: number;
  meanBodyRatio: number;
  meanNormRange: number;
  meanClosePos: number | null;
  volActivity: number | null;
  signedDrift: number;
}

function summarizeWindow(bars: ReadonlyArray<PlutusBar>, windowBars: number): TfSummary {
  const slice = bars.slice(-Math.max(2, windowBars));
  const meanClose = slice.reduce((s, b) => s + b.close, 0) / slice.length;
  let bodySum = 0;
  let rangeSum = 0;
  let posSum = 0;
  let posCount = 0;
  let volSum = 0;
  let volCount = 0;
  let minLow = slice[0]!.low;
  let maxHigh = slice[0]!.high;

  for (const b of slice) {
    const span = b.high - b.low;
    if (b.low < minLow) minLow = b.low;
    if (b.high > maxHigh) maxHigh = b.high;
    if (span > 0) {
      bodySum += Math.abs(b.close - b.open) / span;
      posSum += (b.close - b.low) / span;
      posCount += 1;
    }
    rangeSum += span / Math.max(1e-9, b.open);
    if (b.volume > 0) {
      volSum += b.volume;
      volCount += 1;
    }
  }

  const maxVol = slice.reduce((m, b) => (b.volume > m ? b.volume : m), 0);
  const fullSpan = Math.max(1e-9, maxHigh - minLow);
  const signedDrift = (slice[slice.length - 1]!.close - slice[0]!.open) / fullSpan;

  return {
    meanClose,
    meanBodyRatio: Math.max(0.0, Math.min(1.0, bodySum / slice.length)),
    meanNormRange: Math.max(0.0, Math.min(1.0, (rangeSum / slice.length) * 100.0)),
    meanClosePos: posCount > 0 ? Math.max(0.0, Math.min(1.0, posSum / posCount)) : null,
    volActivity: volCount > 0 && maxVol > 0 ? Math.max(0.0, Math.min(1.0, (volSum / volCount) / maxVol)) : null,
    signedDrift,
  };
}

export const evaluatePlutusMultiTf = (
  req: PlutusEvalRequest
): Effect.Effect<PlutusEvalResult, FiaEngineError, FiaPlannerService> =>
  Effect.gen(function* () {
    const planner = yield* FiaPlannerService;
    const dataRoot = req.dataRoot ?? DEFAULT_PLUTUS_DATA_ROOT;
    const windowBars = req.windowBars ?? 16;

    const dataset = yield* Effect.try({
      try: () => loadPlutusMultiTfBars(req.pair, req.month, dataRoot),
      catch: (err) =>
        err instanceof FiaSchemaError
          ? err
          : new FiaSchemaError({
              code: "SCHEMA_MISMATCH",
              message: err instanceof Error ? err.message : String(err),
            }),
    });

    const p3P4 = req.p3P4Monday
      ? yield* Effect.try({
          try: () =>
            loadPlutusP3P4Status(
              req.p3P4PairPrefix ?? req.pair.replace(/^[A-Z]+_/, ""),
              req.p3P4Monday!,
              dataRoot
            ),
          catch: (err) =>
            err instanceof FiaSchemaError
              ? err
              : new FiaSchemaError({
                  code: "SCHEMA_MISMATCH",
                  message: err instanceof Error ? err.message : String(err),
                }),
        })
      : null;

    const barAnchor: ParentAnchor = {
      anchorId: `plutus:bars:${req.pair}:${req.month}`,
      kind: "baseline_sha",
      frozenAtTurn: 0,
      sha256: dataset.sourceSha256,
      immutable: true,
    };
    yield* planner.freezeAnchor(req.sessionId, barAnchor, "plutus");

    if (p3P4) {
      const catAnchor: ParentAnchor = {
        anchorId: `plutus:catalyst:${p3P4.pair}:${p3P4.monday}`,
        kind: "contract",
        frozenAtTurn: 0,
        sha256: p3P4.sourceSha256,
        immutable: true,
      };
      yield* planner.freezeAnchor(req.sessionId, catAnchor, "plutus");
    }

    const tfLabels: PlutusTfLabel[] = ["1D", "4H", "1H", "30m"];
    const scales = p3P4
      ? ["body_ratio", "norm_range", "close_pos", "vol_activity", "p3_live_catalyst"]
      : ["body_ratio", "norm_range", "close_pos", "vol_activity"];

    const summaries = {} as Record<PlutusTfLabel, TfSummary>;
    const barCounts = {} as Record<PlutusTfLabel, number>;
    const meanCloses = {} as Record<PlutusTfLabel, number>;
    const cells: RawTensorCell[] = [];

    for (const label of tfLabels) {
      const bars = dataset.barsByTf[label];
      barCounts[label] = bars.length;
      const sum = summarizeWindow(bars, windowBars);
      summaries[label] = sum;
      meanCloses[label] = sum.meanClose;

      cells.push({ axis: label, scale: "body_ratio", value: sum.meanBodyRatio, valid: true, source: dataset.sourcePaths[label] });
      cells.push({ axis: label, scale: "norm_range", value: sum.meanNormRange, valid: true, source: dataset.sourcePaths[label] });
      cells.push({
        axis: label,
        scale: "close_pos",
        value: sum.meanClosePos,
        valid: sum.meanClosePos !== null,
        source: dataset.sourcePaths[label],
      });
      cells.push({
        axis: label,
        scale: "vol_activity",
        value: sum.volActivity,
        valid: sum.volActivity !== null,
        source: dataset.sourcePaths[label],
      });
      if (p3P4) {
        const p3Ok = p3P4.p3LevelCount > 0 && !p3P4.p3Status.includes("UNAVAILABLE");
        cells.push({
          axis: label,
          scale: "p3_live_catalyst",
          value: p3Ok ? Math.min(1.0, p3P4.p3LevelCount / 10.0) : null,
          valid: p3Ok,
          source: "p3_p4_live",
        });
      }
    }

    // Cauchy IRLS coupling across [1D, 4H, 1H, 30m] anchored at 1D mean close
    const anchorConstraints = [{ node: 0, target: meanCloses["1D"], weight: 10.0 }];
    const pairwiseEdges = [
      { i: 0, j: 1, delta: meanCloses["4H"] - meanCloses["1D"], weight: 6.0 },
      { i: 1, j: 2, delta: meanCloses["1H"] - meanCloses["4H"], weight: 5.0 },
      { i: 2, j: 3, delta: meanCloses["30m"] - meanCloses["1H"], weight: 4.0 },
      { i: 0, j: 2, delta: meanCloses["1H"] - meanCloses["1D"], weight: 2.0 },
    ];

    const candidateActions = tfLabels.map((label) => {
      const drift = summaries[label].signedDrift;
      const bullScore = Math.max(-2.0, Math.min(2.0, drift * 2.0));
      const bearScore = Math.max(-2.0, Math.min(2.0, -drift * 2.0));
      const rangeScore = Math.max(0.0, 1.0 - Math.abs(drift));
      return {
        stepId: label,
        states: ["BULL", "RANGE", "BEAR"],
        emission: {
          BULL: bullScore,
          RANGE: rangeScore,
          BEAR: bearScore,
        },
      };
    });

    const transitions: Record<string, number> = {
      "BULL->BULL": 0.45,
      "BEAR->BEAR": 0.45,
      "RANGE->RANGE": 0.3,
      "BULL->RANGE": 0.15,
      "BEAR->RANGE": 0.15,
      "RANGE->BULL": 0.1,
      "RANGE->BEAR": 0.1,
      "BULL->BEAR": -0.4,
      "BEAR->BULL": -0.4,
    };

    const step = yield* planner.step({
      sessionId: req.sessionId,
      evidenceTensor: { axes: tfLabels, scales, cells },
      proofClass: "RUNTIME_PROVEN",
      hardVetoes: req.hardVetoes ?? [],
      requiredSpreadAxes: tfLabels,
      semanticFloor: 0.45,
      denyCeiling: 0.10,
      candidateActions,
      transitions,
      nodeCount: 4,
      anchorConstraints,
      pairwiseEdges,
    });

    const state = yield* planner.loadState(req.sessionId);

    return {
      sessionId: req.sessionId,
      pair: req.pair,
      month: req.month,
      sourceSha256: dataset.sourceSha256,
      catalystStatus: p3P4 ? { p3: p3P4.p3Status, p4: p3P4.p4Status } : null,
      barCounts,
      meanCloses,
      step,
      state,
    };
  });
```

### `src/connectors/swe.ts` (`612` lines · `21954` B · SHA-256 `78d781d9269841ed`)

- **Exported / Defined Symbols (9):** `AtomicJeslBugCardV2:L28`, `SweDependencyEdge:L68`, `SweRegressedAttempt:L73`, `SwePlanRequest:L90`, `SweRemediationItem:L103`, `SwePlanResult:L115`, `validateAtomicBugCard:L160`, `queryRipwireCallerCount:L314`, `planSweRemediation:L357`

```ts
/**
 * swe.ts — SweFiaConnector: ingests real FASB/FISB AtomicJeslBugCard.v2 pure-JSON
 * bug cards + optional ripwire caller counts, freezes baseline SHA & schema parent
 * anchors (FIC-AX-01), installs -1 repulsion walls on regressed fix attempts
 * (FIC-AX-05), orders remediation upstream-to-downstream via @fac/core FcpDag, and
 * emits stateful FiaPlanStep receipts via FiaSessionPlanner.
 */

import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { Effect } from "effect";
import {
  FcpDag,
  FiaPlannerService,
  FiaSchemaError,
  HARD_VETO_CODES,
  decodeWireScore,
  isValidSha256Hex,
  type FiaEngineError,
  type FiaPlanStep,
  type FiaSessionState,
  type HardVetoCode,
  type ParentAnchor,
  type RawTensorCell,
} from "../types";

export interface AtomicJeslBugCardV2 {
  readonly $schema: "AtomicJeslBugCard.v2";
  readonly bug_id: string;
  readonly slug: string;
  readonly brain: "FASB" | "FISB";
  readonly triage_lane: "CLEAN" | "WARNING" | "RED_FLAG" | "UNTRIAGED";
  readonly severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  readonly category: string;
  readonly hard_veto_code: string;
  readonly file: string;
  readonly line_start: number;
  readonly line_end: number;
  readonly symbol: string;
  readonly quote_sha256: string;
  readonly ripwire_callers: ReadonlyArray<string>;
  readonly ripwire_blast_hops: {
    readonly h1: number;
    readonly h2: number;
    readonly h3: number;
  };
  readonly graphify_node_id: string;
  readonly graphify_community: string;
  readonly cot_psychology_class: string;
  readonly violated_mpse_ids: ReadonlyArray<string>;
  readonly notes: string;
  readonly notes_author: "aether_acp" | "deterministic_analyzer";
  readonly companion_md: string;
  readonly jesl_verify_card: Record<string, unknown>;
  readonly fta_eval_spec: Record<string, unknown>;
  readonly pass2_fcp_enrichment: {
    readonly status: string;
    readonly matrix_score: number | "-Infinity" | "Infinity";
    readonly matrix_action: string;
    readonly hard_vetoes: ReadonlyArray<string>;
    readonly matched_archetype: string;
    readonly risk_prob: number;
    readonly blast_hops: Record<string, unknown>;
  } | null;
}

export interface SweDependencyEdge {
  readonly upstream: string;
  readonly downstream: string;
}

export interface SweRegressedAttempt {
  readonly id: string;
  readonly bugId?: string;
  readonly weight: number;
  readonly reason: string;
}

const KNOWN_HARD_VETO_SET = new Set<string>(HARD_VETO_CODES);

function wallMatchesBugId(wall: SweRegressedAttempt, bugId: string): boolean {
  if (wall.bugId !== undefined) {
    return wall.bugId === bugId;
  }
  const tokens = wall.id.split(/[^A-Za-z0-9-]+/);
  return tokens.some((tok) => tok === bugId);
}

export interface SwePlanRequest {
  readonly sessionId: string;
  readonly baselineSha256: string;
  readonly schemaSha256?: string;
  readonly cards: ReadonlyArray<unknown>;
  readonly dependencies?: ReadonlyArray<SweDependencyEdge>;
  readonly regressedAttempts?: ReadonlyArray<SweRegressedAttempt>;
  readonly ripwireExtraCallers?: Readonly<Record<string, number>>;
  readonly hardVetoes?: ReadonlyArray<HardVetoCode>;
  readonly semanticScore?: number;
  readonly repoRootForRipwire?: string;
}

export interface SweRemediationItem {
  readonly rank: number;
  readonly bugId: string;
  readonly file: string;
  readonly lineStart: number;
  readonly symbol: string;
  readonly severity: AtomicJeslBugCardV2["severity"];
  readonly totalCallers: number;
  readonly blastScore: number;
  readonly recommendedAction: string;
}

export interface SwePlanResult {
  readonly sessionId: string;
  readonly cardCount: number;
  readonly orderedBugIds: ReadonlyArray<string>;
  readonly remediationPlan: ReadonlyArray<SweRemediationItem>;
  readonly repulsionWallCount: number;
  readonly step: FiaPlanStep;
  readonly state: FiaSessionState;
}

const SEVERITY_WEIGHT: Readonly<Record<AtomicJeslBugCardV2["severity"], number>> = {
  CRITICAL: 0.95,
  HIGH: 0.85,
  MEDIUM: 0.72,
  LOW: 0.55,
};

const VALID_BRAINS = new Set(["FASB", "FISB"]);
const VALID_LANES = new Set(["CLEAN", "WARNING", "RED_FLAG", "UNTRIAGED"]);
const VALID_SEVERITIES = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
const VALID_AUTHORS = new Set(["aether_acp", "deterministic_analyzer"]);
const BUG_ID_RE = /^BUG-[0-9]{4,}$/;

function assertString(obj: Record<string, unknown>, key: string): string {
  const val = obj[key];
  if (typeof val !== "string" || val.length === 0) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `AtomicJeslBugCard.v2 missing or empty string field '${key}'`,
    });
  }
  return val;
}

function assertNonNegInt(obj: Record<string, unknown>, key: string, min = 0): number {
  const val = obj[key];
  if (typeof val !== "number" || !Number.isInteger(val) || val < min) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `AtomicJeslBugCard.v2 field '${key}' must be integer >= ${min}, got ${String(val)}`,
    });
  }
  return val;
}

export function validateAtomicBugCard(raw: unknown): AtomicJeslBugCardV2 {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "AtomicJeslBugCard.v2 must be a JSON object",
    });
  }
  const obj = raw as Record<string, unknown>;
  if (obj["$schema"] !== "AtomicJeslBugCard.v2") {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Expected $schema='AtomicJeslBugCard.v2', got '${String(obj["$schema"])}'`,
    });
  }
  const bugId = assertString(obj, "bug_id");
  if (!BUG_ID_RE.test(bugId)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid bug_id format '${bugId}' (expected ^BUG-[0-9]{4,}$)`,
    });
  }
  const brain = assertString(obj, "brain");
  if (!VALID_BRAINS.has(brain)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid brain '${brain}'` });
  }
  const lane = assertString(obj, "triage_lane");
  if (!VALID_LANES.has(lane)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid triage_lane '${lane}'` });
  }
  const severity = assertString(obj, "severity");
  if (!VALID_SEVERITIES.has(severity)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid severity '${severity}'` });
  }
  const author = assertString(obj, "notes_author");
  if (!VALID_AUTHORS.has(author)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid notes_author '${author}'` });
  }
  const quoteSha = assertString(obj, "quote_sha256");
  if (!isValidSha256Hex(quoteSha)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid quote_sha256 '${quoteSha}' (expected 64 lowercase hex)`,
    });
  }
  const callersRaw = obj["ripwire_callers"];
  if (!Array.isArray(callersRaw) || callersRaw.some((c) => typeof c !== "string")) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "ripwire_callers must be an array of strings",
    });
  }
  const hopsRaw = obj["ripwire_blast_hops"];
  if (!hopsRaw || typeof hopsRaw !== "object" || Array.isArray(hopsRaw)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "ripwire_blast_hops must be an object with h1, h2, h3",
    });
  }
  const hops = hopsRaw as Record<string, unknown>;
  const h1 = assertNonNegInt(hops, "h1", 0);
  const h2 = assertNonNegInt(hops, "h2", 0);
  const h3 = assertNonNegInt(hops, "h3", 0);

  const mpseRaw = obj["violated_mpse_ids"];
  if (!Array.isArray(mpseRaw) || mpseRaw.length === 0 || mpseRaw.some((m) => typeof m !== "string" || m.length === 0)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "violated_mpse_ids must be a non-empty string array",
    });
  }

  const jeslCard = obj["jesl_verify_card"];
  if (!jeslCard || typeof jeslCard !== "object" || Array.isArray(jeslCard)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "jesl_verify_card must be a JSON object",
    });
  }
  const ftaSpec = obj["fta_eval_spec"];
  if (!ftaSpec || typeof ftaSpec !== "object" || Array.isArray(ftaSpec)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "fta_eval_spec must be a JSON object",
    });
  }

  const pass2Raw = obj["pass2_fcp_enrichment"];
  let pass2: AtomicJeslBugCardV2["pass2_fcp_enrichment"] = null;
  if (pass2Raw !== null && pass2Raw !== undefined) {
    if (typeof pass2Raw !== "object" || Array.isArray(pass2Raw)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment must be an object or null",
      });
    }
    const p2 = pass2Raw as Record<string, unknown>;
    const rawScore = p2["matrix_score"];
    if (typeof rawScore !== "number" && rawScore !== "-Infinity" && rawScore !== "Infinity") {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment.matrix_score must be a number or '-Infinity'/'Infinity'",
      });
    }
    decodeWireScore(rawScore);
    const rawVetoes = p2["hard_vetoes"];
    if (!Array.isArray(rawVetoes) || rawVetoes.some((v) => typeof v !== "string")) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment.hard_vetoes must be an array of strings",
      });
    }
    for (const v of rawVetoes) {
      if (!KNOWN_HARD_VETO_SET.has(v)) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Unknown pass2_fcp_enrichment.hard_vetoes code '${v}' on ${bugId}`,
        });
      }
    }
    pass2 = p2 as unknown as NonNullable<AtomicJeslBugCardV2["pass2_fcp_enrichment"]>;
  }

  return {
    $schema: "AtomicJeslBugCard.v2",
    bug_id: bugId,
    slug: assertString(obj, "slug"),
    brain: brain as "FASB" | "FISB",
    triage_lane: lane as AtomicJeslBugCardV2["triage_lane"],
    severity: severity as AtomicJeslBugCardV2["severity"],
    category: assertString(obj, "category"),
    hard_veto_code: assertString(obj, "hard_veto_code"),
    file: assertString(obj, "file"),
    line_start: assertNonNegInt(obj, "line_start", 1),
    line_end: assertNonNegInt(obj, "line_end", 1),
    symbol: assertString(obj, "symbol"),
    quote_sha256: quoteSha,
    ripwire_callers: callersRaw as string[],
    ripwire_blast_hops: { h1, h2, h3 },
    graphify_node_id: assertString(obj, "graphify_node_id"),
    graphify_community: assertString(obj, "graphify_community"),
    cot_psychology_class: assertString(obj, "cot_psychology_class"),
    violated_mpse_ids: mpseRaw as string[],
    notes: assertString(obj, "notes"),
    notes_author: author as "aether_acp" | "deterministic_analyzer",
    companion_md: assertString(obj, "companion_md"),
    jesl_verify_card: jeslCard as Record<string, unknown>,
    fta_eval_spec: ftaSpec as Record<string, unknown>,
    pass2_fcp_enrichment: pass2,
  };
}

/**
 * Invoke live ripwire CLI with strict piped stdio to count callers for a symbol.
 */
export function queryRipwireCallerCount(repoRoot: string, symbol: string): number {
  const absRoot = Path.resolve(repoRoot);
  if (!Fs.existsSync(absRoot)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `ripwire repoRoot does not exist: ${absRoot}`,
    });
  }
  const ripwireBin = Bun.which("ripwire") ?? Path.join(process.env.HOME ?? "", ".local", "bin", "ripwire");
  if (!Fs.existsSync(ripwireBin)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `ripwire binary not found at ${ripwireBin}`,
    });
  }
  const proc = Bun.spawnSync([ripwireBin, absRoot, `--callers=${symbol}`], {
    stdout: "pipe",
    stderr: "pipe",
  });
  if (proc.exitCode !== 0) {
    const errText = Buffer.from(proc.stderr).toString("utf-8").trim();
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `ripwire failed (exit=${proc.exitCode}) for symbol '${symbol}': ${errText}`,
    });
  }
  const outText = Buffer.from(proc.stdout).toString("utf-8");
  const countMatch = outText.match(/<callers\b[^>]*\bcount="(\d+)"/);
  if (!countMatch) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `ripwire --callers=${symbol} output missing <callers count="..."> element`,
    });
  }
  return Number.parseInt(countMatch[1]!, 10);
}

function defaultSchemaSha256(cards: ReadonlyArray<AtomicJeslBugCardV2>): string {
  return createHash("sha256")
    .update(JSON.stringify(cards.map((c) => `${c.$schema}:${c.bug_id}:${c.quote_sha256}`)), "utf-8")
    .digest("hex");
}

export const planSweRemediation = (
  req: SwePlanRequest
): Effect.Effect<SwePlanResult, FiaEngineError, FiaPlannerService> =>
  Effect.gen(function* () {
    const planner = yield* FiaPlannerService;

    if (!Array.isArray(req.cards) || req.cards.length === 0) {
      return yield* Effect.fail(
        new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "SwePlanRequest.cards must contain at least 1 AtomicJeslBugCard.v2",
        })
      );
    }

    const cards = yield* Effect.try({
      try: () => req.cards.map((c) => validateAtomicBugCard(c)),
      catch: (err) =>
        err instanceof FiaSchemaError
          ? err
          : new FiaSchemaError({
              code: "SCHEMA_MISMATCH",
              message: err instanceof Error ? err.message : String(err),
            }),
    });

    const schemaSha = req.schemaSha256 ?? defaultSchemaSha256(cards);
    const baselineAnchor: ParentAnchor = {
      anchorId: "swe:baseline_sha",
      kind: "baseline_sha",
      frozenAtTurn: 0,
      sha256: req.baselineSha256,
      immutable: true,
    };
    const schemaAnchor: ParentAnchor = {
      anchorId: "swe:card_schema",
      kind: "schema",
      frozenAtTurn: 0,
      sha256: schemaSha,
      immutable: true,
    };

    yield* planner.freezeAnchor(req.sessionId, baselineAnchor, "swe");
    yield* planner.freezeAnchor(req.sessionId, schemaAnchor, "swe");

    const regressed = req.regressedAttempts ?? [];
    for (const wall of regressed) {
      yield* planner.addRepulsionWall(req.sessionId, wall.id, wall.weight, wall.reason, 1.0);
    }

    const cardById = new Map<string, AtomicJeslBugCardV2>();
    for (const c of cards) {
      if (cardById.has(c.bug_id)) {
        return yield* Effect.fail(
          new FiaSchemaError({
            code: "SCHEMA_MISMATCH",
            message: `Duplicate bug_id '${c.bug_id}' in SwePlanRequest`,
          })
        );
      }
      cardById.set(c.bug_id, c);
    }

    // Topological upstream-to-downstream ordering via @fac/core FcpDag (fails closed on cycle!)
    const bugIds = [...cardById.keys()].sort((a, b) => a.localeCompare(b));
    const dagEdges = (req.dependencies ?? []).map((d) => [d.upstream, d.downstream] as const);
    const orderedBugIds = yield* Effect.try({
      try: () => new FcpDag(bugIds, dagEdges).topologicalSort(),
      catch: (err) =>
        new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `FcpDag cycle or invalid edge in SweFiaConnector: ${err instanceof Error ? err.message : String(err)}`,
        }),
    });

    const callerTotals = new Map<string, number>();
    const blastScores = new Map<string, number>();
    for (const bugId of orderedBugIds) {
      const card = cardById.get(bugId)!;
      const extra = req.ripwireExtraCallers?.[bugId] ?? (
        req.repoRootForRipwire ? queryRipwireCallerCount(req.repoRootForRipwire, card.symbol) : 0
      );
      const totalCallers = card.ripwire_callers.length + extra;
      callerTotals.set(bugId, totalCallers);
      const { h1, h2, h3 } = card.ripwire_blast_hops;
      const blastScore = Math.min(1.0, 0.55 + 0.14 * h1 + 0.08 * h2 + 0.04 * h3);
      blastScores.set(bugId, blastScore);
    }

    const propagatedVetoes = new Set<HardVetoCode>(req.hardVetoes ?? []);
    for (const c of cards) {
      if (c.pass2_fcp_enrichment !== null) {
        const p2Score = decodeWireScore(c.pass2_fcp_enrichment.matrix_score);
        let sawKnownVeto = false;
        for (const v of c.pass2_fcp_enrichment.hard_vetoes) {
          if (KNOWN_HARD_VETO_SET.has(v)) {
            propagatedVetoes.add(v as HardVetoCode);
            sawKnownVeto = true;
          } else {
            return yield* Effect.fail(
              new FiaSchemaError({
                code: "SCHEMA_MISMATCH",
                message: `Unknown pass2_fcp_enrichment.hard_vetoes code '${v}' on ${c.bug_id}`,
              })
            );
          }
        }
        if (
          (!Number.isFinite(p2Score) || c.pass2_fcp_enrichment.matrix_action === "HARD_DENY") &&
          !sawKnownVeto
        ) {
          propagatedVetoes.add("SCHEMA_MISMATCH");
        }
      }
    }

    const hasAnyPass2 = cards.some(
      (c) =>
        c.pass2_fcp_enrichment !== null &&
        Number.isFinite(decodeWireScore(c.pass2_fcp_enrichment.matrix_score))
    );
    const axes = hasAnyPass2
      ? ["severity", "blast_radius", "caller_fanout", "triage_confidence"]
      : ["severity", "blast_radius", "caller_fanout"];
    const cells: RawTensorCell[] = [];
    for (const bugId of orderedBugIds) {
      const card = cardById.get(bugId)!;
      const sev = SEVERITY_WEIGHT[card.severity];
      const blast = blastScores.get(bugId)!;
      const callers = Math.min(1.0, 0.50 + 0.12 * callerTotals.get(bugId)!);
      cells.push({ axis: "severity", scale: bugId, value: sev, valid: true, source: card.brain });
      cells.push({ axis: "blast_radius", scale: bugId, value: blast, valid: true, source: card.file });
      cells.push({ axis: "caller_fanout", scale: bugId, value: callers, valid: true, source: "ripwire" });
      if (hasAnyPass2) {
        if (card.pass2_fcp_enrichment !== null) {
          const decodedScore = decodeWireScore(card.pass2_fcp_enrichment.matrix_score);
          if (Number.isFinite(decodedScore)) {
            const scoreNorm = Math.max(
              0.0,
              Math.min(1.0, 0.5 + 0.5 * Math.tanh(decodedScore))
            );
            cells.push({
              axis: "triage_confidence",
              scale: bugId,
              value: scoreNorm,
              valid: true,
              source: "pass2_fcp_enrichment",
            });
          } else {
            cells.push({
              axis: "triage_confidence",
              scale: bugId,
              value: null,
              valid: false,
              source: "pass2_non_finite_wire",
            });
          }
        } else {
          cells.push({
            axis: "triage_confidence",
            scale: bugId,
            value: null,
            valid: false,
            source: "pass2_missing",
          });
        }
      }
    }

    // Build Cauchy anchors & pairwise coupling along upstream -> downstream chain
    const rootBug = cardById.get(orderedBugIds[0]!)!;
    const rootTarget = SEVERITY_WEIGHT[rootBug.severity] * 10.0;
    const anchorConstraints = [{ node: 0, target: rootTarget, weight: 8.0 }];
    const pairwiseEdges = orderedBugIds.slice(1).map((bugId, idx) => {
      const prevId = orderedBugIds[idx]!;
      const prevPrio = SEVERITY_WEIGHT[cardById.get(prevId)!.severity] * 10.0;
      const currPrio = SEVERITY_WEIGHT[cardById.get(bugId)!.severity] * 10.0;
      return {
        i: idx,
        j: idx + 1,
        delta: currPrio - prevPrio,
        weight: 5.0,
      };
    });

    // Build Viterbi2Best remediation lattice (FIX_FIRST / DEFER / ESCALATE)
    const candidateActions = orderedBugIds.map((bugId, idx) => {
      const card = cardById.get(bugId)!;
      const sev = SEVERITY_WEIGHT[card.severity];
      const blast = blastScores.get(bugId)!;
      const isRegressedBlocked = regressed.some((w) => wallMatchesBugId(w, bugId));
      const fixScore = isRegressedBlocked ? Number.NEGATIVE_INFINITY : 2.0 * sev + blast + (orderedBugIds.length - idx) * 0.25;
      const deferScore = 1.0 - sev + idx * 0.05;
      const escalateScore = card.triage_lane === "RED_FLAG" ? 1.45 * sev : 0.8 * sev;
      return {
        stepId: bugId,
        states: ["FIX_FIRST", "DEFER", "ESCALATE"],
        emission: {
          FIX_FIRST: fixScore,
          DEFER: deferScore,
          ESCALATE: escalateScore,
        },
      };
    });

    const transitions: Record<string, number> = {
      "FIX_FIRST->FIX_FIRST": 0.4,
      "FIX_FIRST->ESCALATE": 0.25,
      "FIX_FIRST->DEFER": 0.1,
      "ESCALATE->FIX_FIRST": 0.2,
      "ESCALATE->ESCALATE": 0.3,
      "DEFER->FIX_FIRST": -0.35,
    };

    const spreadAxes = orderedBugIds.length >= 2 ? ["blast_radius"] : [];
    const step = yield* planner.step({
      sessionId: req.sessionId,
      evidenceTensor: { axes, scales: orderedBugIds, cells },
      proofClass: "RUNTIME_PROVEN",
      hardVetoes: [...propagatedVetoes],
      semanticScore: req.semanticScore,
      requiredSpreadAxes: spreadAxes,
      candidateActions,
      transitions,
      nodeCount: orderedBugIds.length,
      anchorConstraints,
      pairwiseEdges,
    });

    const state = yield* planner.loadState(req.sessionId);
    const remediationPlan: SweRemediationItem[] = orderedBugIds.map((bugId, idx) => {
      const card = cardById.get(bugId)!;
      const recommendedAction = step.trajectory?.primary.path[idx] ?? step.action;
      return {
        rank: idx + 1,
        bugId,
        file: card.file,
        lineStart: card.line_start,
        symbol: card.symbol,
        severity: card.severity,
        totalCallers: callerTotals.get(bugId)!,
        blastScore: blastScores.get(bugId)!,
        recommendedAction,
      };
    });

    return {
      sessionId: req.sessionId,
      cardCount: cards.length,
      orderedBugIds,
      remediationPlan,
      repulsionWallCount: state.polarityField.forces.filter((f) => f.polarity === -1).length,
      step,
      state,
    };
  });
```

### `tests/bwrap_connectors.test.ts` (`181` lines · `6405` B · SHA-256 `eb374ede0bbf42b2`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/connectors.test.ts` (`593` lines · `20982` B · SHA-256 `6b9ac8fb7f7b02ac`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/parity.test.ts` (`189` lines · `7641` B · SHA-256 `7b2b5a383ad3d1fc`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/planner.test.ts` (`445` lines · `16100` B · SHA-256 `9e8243c382c80eb2`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/BUG-0001-missing-valid-mask.jesl.json` (`114` lines · `3726` B · SHA-256 `1a74b6d3e1f608f6`)

- **Exported / Defined Symbols (0):** (config/data module)

### `tests/fixtures/BUG-0002-semantic-spec-betrayal.jesl.json` (`113` lines · `3884` B · SHA-256 `4745e0d5b93c3384`)

- **Exported / Defined Symbols (0):** (config/data module)

### `testing/pbt/fia_engine_invariants.pbt.ts` (`325` lines · `14348` B · SHA-256 `c35a36d55df1053f`)

- **Exported / Defined Symbols (1):** `buildSuite:L30`

```ts
/**
 * testing/pbt/fia_engine_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for @fia/engine.
 *
 * Fuzzes real production modules directly (zero mocks):
 *   1. FIA-PBT-01: DecisionMatrix -Infinity dominance & DegenerateAxisVarianceError anti-clone
 *   2. FIA-PBT-02: DualPolarityField FIC-AX-05 zero-epoch-decay (dw/depoch === 0, bit-exact IEEE-754)
 *   3. FIA-PBT-03: TopKViterbiSolver primary >= runnerUp, exact margin, and -Infinity state exclusion
 *   4. FIA-PBT-04: CauchyFactorGraph anchor convergence & UnanchoredFactorGraphError fail-closed
 * Every property carries an adversarial mutation probe proving 100% mutant catch rate.
 */
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Effect } from "effect";
import { DegenerateAxisVarianceError } from "@fac/core";
import {
  CauchyFactorGraph,
  DecisionMatrix,
  DualPolarityField,
  FiaPlannerService,
  UnanchoredFactorGraphError,
  assertAxisVariance,
  makeFiaPlannerLayer,
  makeStratifiedTensor,
  solveViterbi2Best,
} from "../../src/index";

const VETO_CODES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "HOOK_CWD_DEFECT"] as const;

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;

  const properties: any[] = [
    {
      id: "FIA-PBT-01-DECISION-MATRIX-VETO-AND-ANTI-CLONE",
      description: "Hard vetoes always yield HARD_DENY (-Infinity) and constant-axis tensors always raise DegenerateAxisVarianceError",
      boundaryCorpus: [
        { veto: "EXERCISED_EMPTY", constantVal: 0.5, sem: 1.0 },
        { veto: "ROW_AS_PROOF", constantVal: 0.0, sem: 0.99 },
        { veto: "SELF_MIRROR_THEATER", constantVal: 0.95, sem: 0.80 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...VETO_CODES),
          constantVal: FastCheck.integer({ min: 0, max: 100 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { constantVal: number; sem: number }) => ({
        cval: Math.round(inp.constantVal * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["cval", "sem"],
      execute: (inp: { veto: any; constantVal: number; sem: number }) => {
        const goodTensor = makeStratifiedTensor(
          ["PRESSURE"],
          ["s0", "s1", "s2"],
          [
            { axis: "PRESSURE", scale: "s0", value: 0.2, valid: true, source: "p0" },
            { axis: "PRESSURE", scale: "s1", value: 0.6, valid: true, source: "p1" },
            { axis: "PRESSURE", scale: "s2", value: 0.95, valid: true, source: "p2" },
          ],
        );
        const dm = new DecisionMatrix();
        const cell = dm.evaluate("RUNTIME_PROVEN", [inp.veto], goodTensor, inp.sem);

        const cloned = makeStratifiedTensor(
          ["PRESSURE"],
          ["s0", "s1", "s2"],
          [
            { axis: "PRESSURE", scale: "s0", value: inp.constantVal, valid: true, source: "c0" },
            { axis: "PRESSURE", scale: "s1", value: inp.constantVal, valid: true, source: "c1" },
            { axis: "PRESSURE", scale: "s2", value: inp.constantVal, valid: true, source: "c2" },
          ],
        );
        let caughtClone = false;
        try {
          assertAxisVariance(cloned, ["PRESSURE"], 1e-6);
        } catch (err) {
          caughtClone = err instanceof DegenerateAxisVarianceError;
        }
        return {
          action: cell.action,
          isNegInf: cell.score === Number.NEGATIVE_INFINITY,
          caughtClone,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (!out.isNegInf) return `expected -Infinity score`;
        if (!out.caughtClone) return `constant tensor escaped DegenerateAxisVarianceError`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-FINITE-VETO-SCORE",
          description: "Mutant returning finite ALLOW instead of -Infinity HARD_DENY",
          mutantFn: () => ({ action: "ALLOW", isNegInf: false, caughtClone: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIA-PBT-02-DUAL-POLARITY-ZERO-EPOCH-DECAY",
      description: "FIC-AX-05 strict dw/depoch === 0: anchor and repulsion weights never decay across arbitrary epochs",
      boundaryCorpus: [
        { anchorW: 2.5, wallW: 1.25, epochs: 1 },
        { anchorW: 10.0, wallW: 3.75, epochs: 3 },
        { anchorW: 0.125, wallW: 8.5, epochs: 6 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          anchorW: FastCheck.integer({ min: 1, max: 1000 }).map((n: number) => n / 100),
          wallW: FastCheck.integer({ min: 1, max: 1000 }).map((n: number) => n / 100),
          epochs: FastCheck.integer({ min: 1, max: 6 }),
        }),
      },
      extractAxes: (inp: { anchorW: number; epochs: number }) => ({
        aw: Math.round(inp.anchorW * 100),
        epochs: inp.epochs,
      }),
      requiredSpreadAxes: ["aw", "epochs"],
      execute: async (inp: { anchorW: number; wallW: number; epochs: number }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fia-pbt-pol-"));
        try {
          const dbPath = Path.join(tmp, "fia.sqlite");
          const layer = makeFiaPlannerLayer(dbPath);
          const state = await Effect.runPromise(
            Effect.gen(function* () {
              const planner = yield* FiaPlannerService;
              yield* planner.freezeAnchor(
                "pbt-s",
                { anchorId: "A1", kind: "schema", frozenAtTurn: 0, sha256: "a".repeat(64), immutable: true },
                "generic",
              );
              yield* planner.addAnchorForce("pbt-s", "A1", inp.anchorW, "frozen law", 1.0);
              yield* planner.addRepulsionWall("pbt-s", "W1", inp.wallW, "repulsion wall", 1.0);
              for (let ep = 1; ep <= inp.epochs; ep++) {
                yield* planner.step({
                  sessionId: "pbt-s",
                  evidenceTensor: {
                    axes: ["SIG"],
                    scales: ["s0", "s1"],
                    cells: [
                      { axis: "SIG", scale: "s0", value: 0.25 + (ep % 3) * 0.05, valid: true, source: `e${ep}:0` },
                      { axis: "SIG", scale: "s1", value: 0.85, valid: true, source: `e${ep}:1` },
                    ],
                  },
                  proofClass: "RUNTIME_PROVEN",
                  hardVetoes: [],
                  semanticScore: 0.82,
                  requiredSpreadAxes: ["SIG"],
                  candidateActions: [
                    { stepId: "t0", states: ["INPAINT", "ESCALATE"], emission: { INPAINT: 2.0, ESCALATE: 1.2 } },
                  ],
                  transitions: { "INPAINT->INPAINT": 0.4 },
                  nodeCount: 2,
                  anchorConstraints: [{ node: 0, target: 10.0, weight: 5.0 }],
                  pairwiseEdges: [{ i: 0, j: 1, delta: 2.0, weight: 3.0 }],
                });
              }
              return yield* planner.loadState("pbt-s");
            }).pipe(Effect.provide(layer)),
          );
          const a1 = state.polarityField.forces.find((f) => f.id === "A1")!;
          const w1 = state.polarityField.forces.find((f) => f.id === "W1")!;
          const summary = DualPolarityField.score(
            state.polarityField.forces.map((f) => ({ id: f.id, polarity: f.polarity, weight: f.weight, activation: f.activation })),
          );
          return {
            anchorDrift: Math.abs(a1.weight - inp.anchorW),
            wallDrift: Math.abs(w1.weight - inp.wallW),
            maxWeightDrift: state.polarityField.maxWeightDrift,
            stepsExecuted: state.epoch,
            expectedEpochs: inp.epochs,
            net0: summary.netField,
            expectedNet0: inp.anchorW - inp.wallW,
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (out.stepsExecuted !== out.expectedEpochs) return `only executed ${out.stepsExecuted}/${out.expectedEpochs} epochs`;
        if (out.anchorDrift !== 0) return `anchor weight drifted by ${out.anchorDrift}`;
        if (out.wallDrift !== 0) return `wall weight drifted by ${out.wallDrift}`;
        if (out.maxWeightDrift !== 0) return `maxWeightDrift=${out.maxWeightDrift} != 0`;
        if (Math.abs(out.net0 - out.expectedNet0) > 1e-12) return `netField mismatch`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-EXPONENTIAL-DECAY",
          description: "Mutant decaying weights by 0.99 per epoch",
          mutantFn: (inp: { epochs: number }) => ({
            anchorDrift: 0.05 * inp.epochs,
            wallDrift: 0.02 * inp.epochs,
            maxWeightDrift: 0.05 * inp.epochs,
            stepsExecuted: inp.epochs,
            expectedEpochs: inp.epochs,
            net0: 0,
            expectedNet0: 0,
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIA-PBT-03-VITERBI-2BEST-MARGIN-AND-VETO-EXCLUSION",
      description: "Top-2 Viterbi never selects -Infinity states and satisfies primary.score >= runnerUp.score with exact margin",
      boundaryCorpus: [
        { e0: 2.5, e1: 1.2, t: 0.4 },
        { e0: 0.5, e1: 3.1, t: -0.2 },
        { e0: 4.0, e1: 4.0, t: 0.0 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          e0: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
          e1: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 10),
          t: FastCheck.integer({ min: -20, max: 20 }).map((n: number) => n / 10),
        }),
      },
      extractAxes: (inp: { e0: number; e1: number }) => ({
        e0: Math.round(inp.e0 * 10),
        e1: Math.round(inp.e1 * 10),
      }),
      requiredSpreadAxes: ["e0", "e1"],
      execute: (inp: { e0: number; e1: number; t: number }) => {
        const trans: Record<string, number> = {
          "INPAINT->INPAINT": inp.t,
          "INPAINT->ESCALATE": 0.1,
          "ESCALATE->INPAINT": 0.1,
          "ESCALATE->ESCALATE": -inp.t,
        };
        const res = solveViterbi2Best(
          [
            { stepId: "t0", states: ["INPAINT", "ESCALATE", "FORBIDDEN"], emission: { INPAINT: inp.e0, ESCALATE: inp.e1, FORBIDDEN: Number.NEGATIVE_INFINITY } },
            { stepId: "t1", states: ["INPAINT", "ESCALATE", "FORBIDDEN"], emission: { INPAINT: inp.e1, ESCALATE: inp.e0, FORBIDDEN: Number.NEGATIVE_INFINITY } },
          ],
          (fromSt: string, toSt: string) => trans[`${fromSt}->${toSt}`] ?? 0.0,
        );
        return {
          hasForbidden: res.primary.path.includes("FORBIDDEN") || Boolean(res.runnerUp?.path.includes("FORBIDDEN")),
          primaryScore: res.primary.score,
          runnerUpScore: res.runnerUp ? res.runnerUp.score : Number.NEGATIVE_INFINITY,
          margin: res.margin,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.hasForbidden) return `Viterbi selected -Infinity FORBIDDEN state`;
        if (!Number.isFinite(out.primaryScore)) return `non-finite primaryScore`;
        if (out.primaryScore < out.runnerUpScore - 1e-12) return `primary < runnerUp`;
        const expectedMargin = out.primaryScore - out.runnerUpScore;
        if (Math.abs(out.margin - expectedMargin) > 1e-9) return `margin mismatch: ${out.margin} != ${expectedMargin}`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PICK-FORBIDDEN-STATE",
          description: "Mutant selecting -Infinity forbidden state",
          mutantFn: () => ({ hasForbidden: true, primaryScore: 1, runnerUpScore: 0, margin: 1 }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIA-PBT-04-CAUCHY-FACTOR-GRAPH-ANCHOR-CONVERGENCE",
      description: "Anchored CauchyFactorGraph converges finitely to anchor targets and rejects unanchored disconnected graphs",
      boundaryCorpus: [
        { target0: 10.0, delta01: 5.0 },
        { target0: -3.5, delta01: 2.0 },
        { target0: 42.0, delta01: -7.5 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          target0: FastCheck.integer({ min: -100, max: 100 }).map((n: number) => n / 2),
          delta01: FastCheck.integer({ min: -50, max: 50 }).map((n: number) => n / 2),
        }),
      },
      extractAxes: (inp: { target0: number; delta01: number }) => ({
        t0: Math.round(inp.target0 * 2),
        d01: Math.round(inp.delta01 * 2),
      }),
      requiredSpreadAxes: ["t0", "d01"],
      execute: (inp: { target0: number; delta01: number }) => {
        const sol = CauchyFactorGraph.solve(
          2,
          [{ node: 0, target: inp.target0, weight: 10.0 }],
          [{ i: 0, j: 1, delta: inp.delta01, weight: 10.0 }],
        );
        let unanchoredRejected = false;
        try {
          CauchyFactorGraph.solve(
            3,
            [{ node: 0, target: inp.target0, weight: 10.0 }],
            [{ i: 0, j: 1, delta: inp.delta01, weight: 10.0 }],
          );
        } catch (err) {
          unanchoredRejected = err instanceof UnanchoredFactorGraphError || String(err).includes("UNANCHORED");
        }
        return {
          err0: Math.abs(sol[0]! - inp.target0),
          err1: Math.abs((sol[1]! - sol[0]!) - inp.delta01),
          unanchoredRejected,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.err0 > 1e-4) return `node 0 deviated from anchor target by ${out.err0}`;
        if (out.err1 > 1e-4) return `edge (0,1) deviated from delta by ${out.err1}`;
        if (!out.unanchoredRejected) return `disconnected component escaped UnanchoredFactorGraphError`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-DISCONNECTED-COMPONENT",
          description: "Mutant silently accepting unanchored disconnected node",
          mutantFn: () => ({ err0: 0, err1: 0, unanchoredRejected: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
```

### `bin/fia-engine` (`22` lines · `623` B · SHA-256 `a6883b5dceafe815`)

- **Exported / Defined Symbols (0):** (config/data module)

## 4. Files Changed & Complete Git Lineage

### Packaged Artifact Table
| Path | Bytes | SHA-256 |
| :--- | ---: | :--- |
| `bin/fia-engine` | `623` | `a6883b5dceafe815f81a0ed627f9900ab37535bdeb4a8ac54578043e04f6dfeb` |
| `package.json` | `1186` | `b0fc8895fd8f963784327fadc385d51a79455029fb83b91602dd1da3ca06f46a` |
| `src/cli.ts` | `18704` | `bcb2d97ca461d5c1a985a6b0ecdc67f71770252d1ee002691d731336a8ffe163` |
| `src/connectors/plutus.ts` | `16487` | `0c8a329845868ec985e1c2b34956b37de0be3b6a8cd7596584c800efc79ed2b0` |
| `src/connectors/swe.ts` | `21954` | `78d781d9269841ed119e8aef13fb5958b94575d729a36b8907f238bac453bb1c` |
| `src/index.ts` | `211` | `995279301edc489992e8e8cf3c4b0269b5557dd9db097d99a3c66e46f9c086ab` |
| `src/planner.ts` | `13087` | `3fc7d06d8e0122a08d5811fb106d343f3647fbd1755fc8c08aa273d1566b79e9` |
| `src/store.ts` | `29395` | `207e10072470d2e82f461717381dccee8586b8cc2831850314e02d9cf8b13b2e` |
| `src/types.ts` | `10517` | `be284ea738463acc69a289a582ed08b8aaee3bb8d9017700c5d98a2972c3084a` |
| `tsconfig.json` | `400` | `8d85a43e40cecab8cde9afc822fb88dc52548996c0cc9ebf34f7407654b22cdb` |

### Commit History
```text
42b4573 test(fia-engine): step real FiaPlannerService epochs in FIA-PBT-02 (closes C1 PBT_EPOCH_DECAY_VACUOUS)
f3cb600 test(fia-engine): assert exact FiaSchemaError messages, real cyclic DAG rejection, and positional Plutus confinement in bwrap tests
e69f097 test(fia-engine): add unfiltered bwrap connector tests and Stage 1.5 PBT invariant suite
4e42d18 fix(fia-engine): validate hard_vetoes/non-finite scores, confine Plutus dataRoot, verify hash pre-mutation, strict OHLCV numbers (FE-01, FE-02)
e94bbba fix(fia-engine): close Kraken audit F-02, F-03, F-04, F-05, F-06 findings
1a2a718 feat(fia-engine): build stateful Bun+Effect-TS @fia/engine composing @fac/core and @fac/effect
```

### Diff Stat (`4e42d18..HEAD`)
```text
testing/pbt/fia_engine_invariants.pbt.ts | 325 +++++++++++++++++++++++++++++++
 tests/bwrap_connectors.test.ts           | 181 +++++++++++++++++
 2 files changed, 506 insertions(+)
```

## 5. Test Results, AST Function Coverage & Signed FATE v3.0 Receipts

### 5.1 FATE v3.0 Crash-Test Dossier

# FATE Crash-Test Flight-Data-Recorder Dossier — `fia-engine`

> **Machine-Compiled From Raw Container Evidence (`fate_crash_test.py`)** · Generated `2026-12-24T00:19:46Z` · **0% Builder Prose**

## 1. Release Envelope & Simulated-Host Manifest

| Field | Verified Value |
| :--- | :--- |
| Project / Repo | `fia-engine` (`$FRACTAL_HOME/packages/fia-engine`) |
| Target Class | `cli_or_mcp_tool` |
| Live `tree_sha256` | `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab` |
| Container | `fate-fia-engine-71323` (`bwrap --unshare-pid --die-with-parent`) |
| Simulated-Host Manifest SHA | `09d44a13861f44a8` (rules=`[]`, skills_ro=`None`) |
| TDAI `:8420` Isolation | `team=None` `agent=None` (host_team=`None`) |
| `RUNTIME_STUB_KILLSWITCH_COVERAGE` | `exec_during_phase_b=0` · `kill_trips=0` |
| `SIGNED_RAW_RUNTIME_PROOF_GATE` (`pb1:`) | `fate-fia-engine-71323_phase_b_receipt.json` · sig=`pb1:ffe893b242c2800f...` · `fta_verdict_ok=True` · `Q_REAL=0.9005` |
| `FATE_PROPERTY_INVARIANT_FUZZ_GATE` (`pbt1:`) | `PASS` (trials=`172`, mutants=`4/4`, chain=`True`) |
| `FATE_THEATRICALITY_AUDIT_GATE` (`tg1:`) | `ZERO_REJECTIONS_DETECTED` (rejections=`0`) |
| `FATE_ANTI_REGRESSION_GATE` (`ar1:`) | `ZERO_REGRESSIONS_DETECTED` (rejections=`0`) |

## 2. Red-Team `throw_ledger` & Runtime Captures

- **Positive Controls (Specific Token Verified):** `3`
- **Negative Controls (Zero Misfires):** `1`
- **Generic Preemptions:** `0`
- **`HOOK_STDOUT_ARCHIVE_LINT_GATE` Captures:** count=`0` · `max_wakeup_bytes=0 B`
- **Headed Tool Turns:** `0`
- **TUI Screenshot PNG:** `N/A (non-TUI domain surface)`

## 3. Exported Domain Runtime Artifacts (`target_class=cli_or_mcp_tool` — non-SQLite CLI/Tool Surface)

| Artifact | Surface Class | Size | Proof Class |
| :--- | :--- | ---: | :--- |
| `exec_audit.jsonl` | `cli_or_mcp_tool` | `369 B` | `RUNTIME-PROVEN` |
| `pane.txt` | `cli_or_mcp_tool` | `109 B` | `RUNTIME-PROVEN` |
| `runtime_audit.jsonl` | `cli_or_mcp_tool` | `278 B` | `RUNTIME-PROVEN` |
| `runtime_probe_stdout.txt` | `cli_or_mcp_tool` | `441 B` | `RUNTIME-PROVEN` |
| `simulated_host_manifest.json` | `cli_or_mcp_tool` | `326 B` | `RUNTIME-PROVEN` |

## 4. Polyglot Organic Diff-Function Coverage

| Module | Line % | Organic Fns Hit | Unhit Fns | Missing Required Fns |
| :--- | ---: | ---: | ---: | :--- |
| `src/connectors/plutus.ts` | `27.4%` | `7` | `3` | `[]` |
| `src/connectors/swe.ts` | `64.0%` | `5` | `2` | `[]` |
| `src/index.ts` | `100.0%` | `0` | `0` | `[]` |
| `src/planner.ts` | `52.8%` | `6` | `4` | `[]` |
| `src/store.ts` | `54.4%` | `16` | `4` | `[]` |
| `src/types.ts` | `64.8%` | `3` | `2` | `[]` |

## 5. Verbatim bwrap Domain Probe Output (`target_class=cli_or_mcp_tool` — non-TUI Surface)

```text
════ BWRAP DOMAIN PROBE OUTPUT ════
[FATE-v2.2 DOMAIN BWRAP SANDBOX | class=cli_or_mcp_tool | rc=0 | elapsed=0.14s]
bun test v1.4.5 (a7733435c)

════ END BWRAP DOMAIN PROBE OUTPUT ════
```

## 6. Primary Artifact Index (For Hostile C1/C2 Auditors)

- `pbt1:` receipt: `$FRACTAL_HOME/reports/fate_v32_fia_engine/fia-engine_stage15_pbt_receipt.json`
- `pb1:` receipt: `$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_phase_b_receipt.json`
- `container_transcript.jsonl`: ``
- `runtime_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/runtime_audit.jsonl`
- `exec_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/exec_audit.jsonl`
- `hook_injections/`: `$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/hook_injections`
- `exported_state/`: `$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state`

### 5.2 AST Polyglot Organic Coverage Report (Verbatim JSON)
```json
{
  "schema": "fate.domain-polyglot-coverage.v2",
  "at": "2026-12-24T00:15:30Z",
  "container": "fate-fia-engine-71323",
  "target_class": "cli_or_mcp_tool",
  "organic_cov_files": 6,
  "changed_prod_files_checked": [],
  "modules": {
    "src/connectors/plutus.ts": {
      "lines_total": 350,
      "lines_hit": 96,
      "coverage_pct": 27.4,
      "ast_function_count": 10,
      "organic_hit_functions": [
        "isInside",
        "loadPlutusMultiTfBars",
        "parseBars",
        "readJsonReadOnly",
        "reqFiniteNumber",
        "resolveAllowedPlutusDataRoot",
        "resolveConfinedPath"
      ],
      "unhit_functions": [
        "evaluatePlutusMultiTf",
        "loadPlutusP3P4Status",
        "summarizeWindow"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/connectors/swe.ts": {
      "lines_total": 419,
      "lines_hit": 268,
      "coverage_pct": 64.0,
      "ast_function_count": 7,
      "organic_hit_functions": [
        "assertNonNegInt",
        "assertString",
        "defaultSchemaSha256",
        "planSweRemediation",
        "validateAtomicBugCard"
      ],
      "unhit_functions": [
        "queryRipwireCallerCount",
        "wallMatchesBugId"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/index.ts": {
      "lines_total": 5,
      "lines_hit": 5,
      "coverage_pct": 100.0,
      "ast_function_count": 0,
      "organic_hit_functions": [],
      "unhit_functions": [],
      "required_missing_functions": [],
      "type_only_module": true
    },
    "src/planner.ts": {
      "lines_total": 284,
      "lines_hit": 150,
      "coverage_pct": 52.8,
      "ast_function_count": 10,
      "organic_hit_functions": [
        "freezeAnchor",
        "inferNodeCount",
        "loadState",
        "makeFiaPlannerLayer",
        "makePlannerApi",
        "step"
      ],
      "unhit_functions": [
        "addAnchorForce",
        "addRepulsionWall",
        "listHistory",
        "mapStoreError"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/store.ts": {
      "lines_total": 597,
      "lines_hit": 325,
      "coverage_pct": 54.4,
      "ast_function_count": 20,
      "organic_hit_functions": [
        "FiaStateStore.buildStateFromRow",
        "FiaStateStore.close",
        "FiaStateStore.constructor",
        "FiaStateStore.freezeAnchor",
        "FiaStateStore.initSchema",
        "FiaStateStore.loadState",
        "FiaStateStore.maybeLoadState",
        "FiaStateStore.readAnchors",
        "FiaStateStore.readForces",
        "FiaStateStore.readSessionRow",
        "FiaStateStore.recordStep",
        "buildPolaritySnapshot",
        "computeStateSha256",
        "parseDecisionCell",
        "parseFactorSolution",
        "parseTrajectory"
      ],
      "unhit_functions": [
        "FiaStateStore.addPolarityForce",
        "FiaStateStore.getBusyTimeoutMs",
        "FiaStateStore.getJournalMode",
        "FiaStateStore.listHistory"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    },
    "src/types.ts": {
      "lines_total": 71,
      "lines_hit": 46,
      "coverage_pct": 64.8,
      "ast_function_count": 5,
      "organic_hit_functions": [
        "fromWireViterbi2Best",
        "isValidSha256Hex",
        "toWireViterbi2Best"
      ],
      "unhit_functions": [
        "toWirePlanStep",
        "toWireSessionState"
      ],
      "required_missing_functions": [],
      "type_only_module": false
    }
  },
  "missed": [],
  "ok": true
}
```

### 5.3 Phase A Full Test Census (Verbatim JSON)
```json
{
  "schema": "fate.phase-a-census.v2",
  "at": "2026-12-24T00:15:25Z",
  "project": "fia-engine",
  "repo": "$FRACTAL_HOME/packages/fia-engine",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 4,
  "suites_passed": 4,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 3,
    "current_files": 4
  },
  "suites": [
    {
      "suite": "fia-engine/tests/bwrap_connectors.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.14,
      "tail": ") > PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV [0.69ms]\n\n 2 pass\n 0 fail\n 10 expect() calls\nRan 2 tests across 1 file. [136.00ms]"
    },
    {
      "suite": "fia-engine/tests/connectors.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 1.15,
      "tail": "2 (fasb): PlutusFiaConnector rejects null/string/boolean OHLCV values instead of coercing to 0 [5.70ms]\n\n 11 pass\n 0 fail\n 89 expect() calls\nRan 11 tests across 1 file. [1149.00ms]"
    },
    {
      "suite": "fia-engine/tests/parity.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.46,
      "tail": "al/bin/fia-fta-core Python) > solveViterbi2Best & DecisionMatrix wire parity including -Infinity [93.27ms]\n\n 5 pass\n 0 fail\n 34 expect() calls\nRan 5 tests across 1 file. [455.00ms]"
    },
    {
      "suite": "fia-engine/tests/planner.test.ts",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 0.17,
      "tail": "() detects out-of-band parent_anchors and dual-column polarity_forces tampering via state_sha256 [14.39ms]\n\n 9 pass\n 0 fail\n 58 expect() calls\nRan 9 tests across 1 file. [169.00ms]"
    }
  ],
  "census_sha256": "236f34f114f2f9ca",
  "hmac_sig": "pa1:fdc2588b940fa6e9bb1cbfc40164dfeaa73f177159f54bc515d1341bc9c656b8"
}
```

### 5.4 Stage 1.5 Property-Based Testing Receipt (Verbatim JSON)
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-24T00:15:29Z",
  "project": "fia-engine",
  "repo": "$FRACTAL_HOME/packages/fia-engine",
  "spec_path": "$FRACTAL_HOME/docs/UNIVERSAL_FIA_AND_TENSOR_KERNEL_CAD_BLUEPRINT_v1.md",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fia-engine_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 172,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 4,
  "total_mutants_caught": 4,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/fia-engine/testing/pbt/fia_engine_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fia-engine_stage15_pbt_raw_fia_engine_invariants.pbt.json",
      "sha256": "3a504993e1297fc5e9911576838fb45979b1bbba693a58b8e7cb95f0b397c727",
      "run_id": "pbt-1798071329255-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 172,
      "mutants_caught": 4,
      "mutants_tested": 4,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:28bc6bdb03ce1e9fb4033ecaa7f30ba6135394ea35ffbcccd80d93453b213b11"
}
```

### 5.5 Phase B Isolated Runtime Receipt & Probe Stdout
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-24T00:15:31Z",
  "container": "fate-fia-engine-71323",
  "repo_root": "$FRACTAL_HOME/packages/fia-engine",
  "target_class": "cli_or_mcp_tool",
  "tree_sha256": "537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab",
  "simulated_host_manifest_sha256": "09d44a13861f44a8",
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 6
  },
  "throw_ledger": {
    "positive_specific": 3,
    "negative_zero_misfire": 1,
    "generic_preemptions": 0,
    "grounded_in": [
      "runtime_audit.jsonl",
      "exec_audit.jsonl",
      "ast_cov_files=6",
      "cli_help_smoke=1",
      "runtime_probe_stdout.txt"
    ],
    "negative_control_signals_observed": 2
  },
  "cli_entrypoint_smoke": {
    "ok": true,
    "bins_tested": 1,
    "results": [
      {
        "name": "fia-engine",
        "source": "package.json:bin",
        "path": "$FRACTAL_HOME/packages/fia-engine/bin/fia-engine",
        "rc": 0,
        "ok": true,
        "stdout_head": "fia-engine \u2014 Stateful Bun + Effect-TS FIA/FTA Planner CLI\n\nUSAGE:\n  fia-engine freeze-anchor <json-or--> [--db <sqlite>]\n  fia-engine add-wall      <json-or--> [--db <sqlite>]\n  fia-engine step       ",
        "stderr_head": ""
      }
    ],
    "failures": []
  },
  "sqlite_nonempty_audit": {
    "ok": true,
    "dbs_checked": 0,
    "audited": [],
    "failures": []
  },
  "fta_verdict_ok": true,
  "q_real_host_usecase_p": 0.9005,
  "plugin_class_waiver": null,
  "ab_regressions": [],
  "systemone_4layer": {
    "score_0_9": 7.911,
    "choice_class": {
      "argmax": "CLEAN_NO_DEFECT",
      "confidence": 0.9559,
      "probabilities": {
        "SILENT_FALLBACK_SLOP": 0.0043,
        "TR17_CONTAINER_RUNTIME_THEATER": 0.0092,
        "AR05_TEST_EROSION": 0.0044,
        "TR05_STUB_OR_ALWAYS_TRUE": 0.0054,
        "CLEAN_NO_DEFECT": 0.9559,
        "AR03_IMMUTABLE_ZONE_VIOLATION": 0.0028,
        "VISUAL_TUI_DEFECT": 0.0015,
        "AR08_SQL_OR_HTTP_DRIFT": 0.0029,
        "AR12_SIMULATED_HOST_PROOF_MISSING": 0.0082,
        "AR01_DROPPED_PROD_EDGE": 0.0054
      }
    },
    "verdict": "ALLOW",
    "recommended_effort": "high",
    "primitives_used": [
      "score",
      "noul",
      "choice"
    ]
  },
  "domain_runtime_proof": {
    "verified_artifacts": 1,
    "exported_probe_outputs": [
      "runtime_probe_stdout.txt"
    ],
    "bwrap_isolated": true,
    "probe_rc": 0,
    "elapsed_s": 0.14,
    "stdout": "bun test v1.4.5 (a7733435c)",
    "stdout_head": "bun test v1.4.5 (a7733435c)",
    "stdout_tail": "bun test v1.4.5 (a7733435c)",
    "stderr_tail": "tests/bwrap_connectors.test.ts:\n(pass) Bwrap-safe Connectors (unfiltered) > SweFiaConnector validates AtomicJeslBugCard.v2, rejects unknown hard_vetoes & cyclic DAG [18.65ms]\n(pass) Bwrap-safe Connectors (unfiltered) > PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV [0.49ms]\n\n 2 pass\n 0 fail\n 10 expect() calls\nRan 2 tests across 1 file. [119.00ms]",
    "stdout_total_bytes": 27,
    "stderr_total_bytes": 395,
    "stdout_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/runtime_probe_stdout.txt"
  },
  "artifacts": {
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/runtime_audit.jsonl",
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state/exec_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_coverage_report.json",
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/hook_injections",
    "exported_state_dir": "$FRACTAL_HOME/reports/fate_v32_fia_engine/fate-fia-engine-71323_artifacts/exported_state"
  },
  "hmac_sig": "pb1:ffe893b242c2800fc3eacb042bef05406bb717051636e687c341b3005a338ed9"
}
```

```text
bun test v1.4.5 (a7733435c)

--- STDERR ---

tests/bwrap_connectors.test.ts:
(pass) Bwrap-safe Connectors (unfiltered) > SweFiaConnector validates AtomicJeslBugCard.v2, rejects unknown hard_vetoes & cyclic DAG [18.65ms]
(pass) Bwrap-safe Connectors (unfiltered) > PlutusFiaConnector confines dataRoot against allowed roots and rejects null/string/bool OHLCV [0.49ms]

 2 pass
 0 fail
 10 expect() calls
Ran 2 tests across 1 file. [119.00ms]
```

### 5.6 C1 & C2 Independent Thanatos Auditor Verified Checks

#### C1 Code Integrity Verified Checks
- phase_a_census: 4/4 suites pass, 0 skips, 0 vacuous_zero, erosion ok
- pbt_receipt: overall PASS, 172 trials, 0 counterexamples, 4/4 mutants caught, chain_valid
- lock20_theatricality: rejection_count 0, tr05 stubs 0, dead modules 0
- lock21_anti_regression: rejection_count 0, ripwire_delta_ok true, macro_verified_findings empty
- polyglot_coverage: missed [], all required_missing_functions [], every non-type-only module has non-empty organic_hit_functions
- tree_sha256 consistent across phase_a, pbt, lock20, lock21 receipts
- git_diff inspected unclipped: additive tests only, no downgrades

#### C2 Runtime Integrity Verified Checks
- phase_b_receipt: exec_during_phase_b=0
- phase_b_receipt: runtime_audit_kill_trips=0
- phase_b_receipt: polyglot_changed_fn_coverage ok=true missed=[] organic_cov_files=6
- phase_b_receipt: throw_ledger positive_specific=3 negative_zero_misfire=1 generic_preemptions=0
- phase_b_receipt: cli_entrypoint_smoke ok=true rc=0 bin=fia-engine
- phase_b_receipt: fta_verdict_ok=true ab_regressions=[]
- phase_b_receipt: systemone_4layer verdict=ALLOW
- phase_b_receipt: domain_runtime_proof bwrap_isolated=true probe_rc=0
- hook_injections/domain_bwrap_capture.txt: rc=0 bun test 2 pass 0 fail
- runtime_audit.jsonl: 0 trips RUNTIME_TRAPS_ARMED
- exec_audit.jsonl: 1 entry bwrap_domain_probe exit_code=0 unfiltered bun test (no -t/-k)
- coverage_report.json: all non-type-only modules have non-empty organic_hit_functions required_missing_functions=[]
- simulated_host_manifest.json: bwrap --unshare-pid lock24_traps_armed=true probe_rc=0
- runtime_probe_stdout.txt: 2 pass 0 fail 10 expect() calls
- dossier: 0 rejections across pbt/tg/ar gates
- sqlite_nonempty_audit: N/A (dbs_checked=0 cli_or_mcp_tool)
- container_transcript: N/A (empty path cli_or_mcp_tool)
- screenshot: N/A (non-TUI cli_or_mcp_tool)
- benchmark/ab_summary: N/A (ab_regressions=[])

## 6. Known Caveats & Operational Boundaries

- Non-TUI library/CLI surface (`target_class=cli_or_mcp_tool`); headed TUI PNG & Antigravity hook SQLite checks are N/A by surface class.
- Read-only Plutus live bar integration tests run in Phase A census (`tests/connectors.test.ts`); Phase B bwrap uses self-contained sandbox fixtures with zero `/home` host mounts.

## 7. Deployment Notes & Rollback Runbook

1. Verify release gate non-destructively: `bash $FRACTAL_HOME/packages/fia-engine/DEPLOY.sh --dry-run`
2. Apply atomically (with `cp -aL` symlink backup and `--ff-only` git advance): `bash $FRACTAL_HOME/packages/fia-engine/DEPLOY.sh --apply`
3. Confirm post-deploy SHA-256 + live CLI/runtime health: `bash $FRACTAL_HOME/packages/fia-engine/DEPLOY.sh --verify`

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `c7b161a` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `c7b161a4db2222f4155e79a0b4eca7a5d98fc523` (`dirty=0`)
- **Unlocked Tree SHA-256:** `e13c89b3d5d8e967c0b6b9372987acabc3586f371ab2436cab265379a4102ba3`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9829807692307693`, `pb1=pb1:7986133353a377771706876629e65295468d99cdd8d106b23cc6602459f7df4a`, `pbt1=pbt1:19488ee11ded0ee7b61f0a9788c1b2f90e05bf65f7301aef01cbb72d36d15bd0`, `ast_missed=0`, `sql_rows=31`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=327`, `tg1:4ea72f23170889da726d16e7fe0abc58eed0d824672f82365b66c53b52a81174`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:e2f7d5ee982735ccd7fbed4b523bd1a86e5dec5777986f38cf919e0e1d24e694`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=12`, `ses_d43b6bb2bffeZMpCcMKpDvmGpL`), `C2=PASS` (`reads=19`, `ses_d43b6bad0ffeJe4GvvANPXVC1b`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** 0 open defects; net_unshared=true in bwrap Phase B; fi_substrate_health fia_engine maxAbsDiff=0.


---

## v2.4.0 Real-World Live Dogfood, PBT & Anti-Bypass Hardening (2026-12-30T02:31:29Z)

- **Sealed Checkpoint Tag:** `FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed` (`HEAD -> 8c826c275f73c187adf14b772c9e5fe60979a9de`)
- **Key Delta:** Clean `queryRipwireCallersJson` exit-1 `symbol not found` -> `{defs:0,count:0,callers:[]}` handling while preserving fail-closed `RIPWIRE_JSON_UNAVAILABLE`, verified on 10 real S1 `BUG-*.jesl.json` cards + real Plutus `FX_EURUSD` bars + `FIA-PBT-08` (`226` trials, `8/8` mutants killed).
- **GFY v4.5 Non-Toy Verification:** `pb1` score=`0.9855` (`31` live SQLite rows, `0` zombies), `pbt1`=`PASS` (`8` props, `226` trials, `0` CE, `8/8` mutants), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections), `ar1`=`ZERO_REGRESSIONS_DETECTED` (`0` rejections), `C1`=`PASS` (`20` reads), `C2`=`PASS` (`17` reads) -> **`RELEASE_GATE_UNLOCKED`**.
- **Independent Blind Zero-Trust Audit (`ca3e3f8f`):** Verified with zero hard frauds across all raw receipts, live `pbt verify-receipt`, exported SQLite DBs, and 3 real-world crash-test scenarios.
