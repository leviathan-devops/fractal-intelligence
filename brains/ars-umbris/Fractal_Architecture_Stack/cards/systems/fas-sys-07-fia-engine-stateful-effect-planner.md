# FAS-SYS-07 · FIA Engine — Stateful Effect-TS Planner (`W5` · Weight `99`)

- **ID:** `FAS-SYS-07`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fia-engine` (`HEAD: f1a2d5b`)
- **Status:** `verified_with_caveats`
- **TLDR:** `@fia/engine` wraps the frozen mathematical primitives of `@fac/core` and `@fac/effect` into a persistent, tamper-evident Effect-TS planning service (`FiaPlannerService`) backed by SQLite WAL (`fia_state.sqlite`). Every `step()` runs a strict 9-stage Parent-Before-Leaf pipeline combining `StratifiedTensor`, pre-solve `-Infinity` `DecisionMatrix`, variance anti-clone checking, `CauchyFactorGraph` IRLS, `2-Best Viterbi`, `DualPolarityField`, and a final non-finite `HARD_VETO` consistency gate before atomic SHA-256 commitment. Domain connectors for SWE remediation and Plutus multi-timeframe evaluation consume the identical planner kernel with zero shadow math classes.
anchor: $FRACTAL_HOME/packages/fia-engine/src/planner.ts

## 1. Architectural Purpose & Mental Model

`fia-engine` is the stateful execution shell sitting immediately above the pure stateless math libraries `@fac/core` and `@fac/effect`. Stateless solvers answer single-shot questions well, but real multi-epoch engineering and market systems accumulate frozen parent boundaries, opposing anchor/repulsion walls, and historical decision receipts across restarts. If persistence lives in ad-hoc caller JSON files, a restarted process can silently drop a frozen parent constraint, mutate an anchor without audit lineage, or let a stale wall decay exponentially until the system forgets why it halted. `fia-engine` cures that by enforcing state invariants inside a single Effect-TS service (`FiaPlannerService`) paired with SHA-256-sealed SQLite rows (`FiaStateStore`).

```text
┌────────────────────────────────────────────────────────────────────────┐
│ @fia/engine — 9-STAGE STATEFUL FiaPlannerService.step() PIPELINE       │
├────────────────────────────────────────────────────────────────────────┤
│  CLI / MCP Caller (freeze-anchor | add-wall | step | swe-plan | ...)   │
│         │                                                              │
│         ▼                                                              │
│  [1] Parent-Before-Leaf Gate (store.maybeLoadState)                    │
│      0 parentAnchors ──► FiaUnanchoredSessionError (HARD_VETO, -Inf)   │
│         │                                                              │
│  [2] Evidence Tensor Guard ──► @fac/effect makeStratifiedTensor()      │
│         │                                                              │
│  [3] Pre-Solve DecisionMatrix (non-compensatory -Inf veto short-out)   │
│         │                                                              │
│  [4] assertAxisVariance() ──► DEGENERATE_AXIS_VARIANCE (-Inf)          │
│         │                                                              │
│  [5] CauchyFactorGraph IRLS (connected-anchor check, scale c, tol)     │
│         │                                                              │
│  [6] solveViterbi2Best() (2-best trajectory over -Inf barriers)        │
│         │                                                              │
│  [7] DualPolarityField (+1 anchor / -1 repulsion, dw/depoch == 0)      │
│         │                                                              │
│  [8] Final HARD_VETO Consistency Gate                                  │
│      non-finite Viterbi ──► score="-Infinity", trajectory=null         │
│         │                                                              │
│  [9] Atomic SQLite Commit (sessions + decision_history + state_sha256) │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Module Map, Wire/SQLite/CLI Contracts & Equations

Live source tree under `$FRACTAL_HOME/packages/fia-engine/src/` totals `3,384` lines across 7 files (`git HEAD: f1a2d5b`, commit `fix(gfy-r2): throw FiaParityError on numeric parity drift & tampered parent_anchors, remove stale static theatricality receipt`):

| Module Path | Lines | Exact Responsibility & Key Verified Symbols |
| :--- | :--- | :--- |
| `src/index.ts` | 9 | Barrel export surface re-exporting planner, store, connectors, types. |
| `src/types.ts` | 362 | Zero-shadow re-exports from `@fac/core` & `@fac/effect`; `FiaUnanchoredSessionError`, `FiaAnchorTamperError`, `FiaParityError`, `FiaSchemaError`, `FiaStateNotFoundError`; `FiaPlannerService` `Context.Tag`. |
| `src/planner.ts` | 419 | `loadState` (`:126-131`), `listHistory` (`:133-137`), 9-stage `step()` (`:139-399+`), `mapStoreError` (`:51-52+`), `HARD_VETO` non-finite consistency gate. |
| `src/store.ts` | 894 | `FiaStateStore` SQLite WAL persistence (`:215-229` constructor, `:231+` DDL for `sessions`, `parent_anchors`, `polarity_forces`, `decision_history`), `computeStateSha256`, `overrideReceiptSha` anchor lock. |
| `src/connectors/swe.ts` | 656 | SWE remediation planner: `AtomicJeslBugCard.v2` ingestion, `FcpDag` topological sort, `ripwire --json` blast extraction, discrete action space `["FIX_FIRST", "DEFER", "ESCALATE"]`. |
| `src/connectors/plutus.ts` | 495 | Read-only market connector using `openSync("r")`, 4-TF stratified windows (`1D/4H/1H/30m`), discrete regime space `["BULL", "RANGE", "BEAR"]`. |
| `src/cli.ts` | 549 | Pure RFC 8259 JSON CLI (`bin/fia-engine`) with 7 verbs (`:5-11`), exit `0` ok / exit `2` fail-closed (`:13`, `:64`), `MAX_PARITY_ABS_DIFF` check (`:285-296`). |

**SQLite DDL & Tamper-Evidence Invariant (`src/store.ts:231+`):** Four normalized tables bind every planning session: `sessions(session_id PK, domain CHECK IN ('swe','plutus','generic'), epoch, state_version, state_sha256, last_decision_json, last_trajectory_json)`, `parent_anchors`, `polarity_forces`, and `decision_history`. Every load recomputes `computeStateSha256` across persisted state and throws `FiaParityError` if any out-of-band edit altered a row. Frozen `parent_anchors` reject in-place mutation with `FiaAnchorTamperError` unless the caller supplies a verified 64-hex `overrideReceiptSha`. Polarity walls obey exact zero-epoch-decay invariance:

$$w_{\text{eff}}(\text{epoch}) = w_{\text{original}}, \qquad \frac{\partial w}{\partial \text{epoch}} \equiv 0$$

**7 CLI Subcommands (`src/cli.ts:5-11`):** `freeze-anchor <json-or-->`, `add-wall <json-or-->`, `step <json-or-->`, `inspect <sessionId>`, `swe-plan <json-or-->`, `plutus-eval <json-or-->`, and `parity-check [<json-or-->]` (all accepting `--db <sqlite>`). On `parity-check`, drift is rejected at `src/cli.ts:285-296` whenever `maxAbsDiff >= MAX_PARITY_ABS_DIFF` (`1e-6`) or `!matrixMatched`, throwing `FiaParityError` and exiting `2`. Non-finite scores cross JSON strictly as tagged literals `"-Infinity"` / `"Infinity"` via `encodeWireScore` / `decodeWireScore` (`src/cli.ts:30-31`).

**Connector Contracts:** Both domain connectors compile into the exact same `FiaStepInput` contract without duplicating solver math:
- `src/connectors/swe.ts` (`656L`) maps `AtomicJeslBugCard.v2` findings and `ripwire --json` blast radii onto an acyclic `FcpDag` and emits ranked `FIX_FIRST` / `DEFER` / `ESCALATE` decisions.
- `src/connectors/plutus.ts` (`495L`) opens market datasets strictly read-only (`openSync("r")`), builds a 4-timeframe tensor (`1D/4H/1H/30m`), and evaluates `BULL` / `RANGE` / `BEAR` states while refusing zero-variance degenerate axes.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)

Vanilla LLM-generated planning wrappers fail on three predictable impulses:
1. **Unanchored Leaf Planning:** Naive planners accept partial step payloads directly and hallucinate a trajectory even when zero macro boundaries exist. Without `FiaUnanchoredSessionError` at `src/planner.ts:147-157`, early leaf noise cascades into every downstream commit.
2. **Compensatory Averaging Over Broken Constraints:** Base-weight scoring loops sum weighted criteria linearly (`0.4*a + 0.6*b`), letting a high cosmetic score mask a hard veto or non-finite Viterbi path. In `fia-engine`, any pre-solve veto or non-finite final trajectory collapses the entire cell to `score="-Infinity"` with `trajectory=null` and `solution=null`.
3. **Silent Shadow Math & Unhashed State:** Copy-pasting `CauchyFactorGraph` or Viterbi loops inside a service package creates silent numerical divergence from `@fac/core`, while unhashed SQLite rows allow silent corruption or unlogged anchor edits. `src/types.ts:1-60` bans shadow math entirely via direct re-exports.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects

**Verified Round-2 Evidence (`f1a2d5b`):** FATE scored `0.9391`, Lock 20 Theatricality Gate (`TG`) reported `0r` (zero rejections after commit `f1a2d5b` deleted the stale static theatricality receipt), and PBT scored `4/4`. However, Phase 5 ARG flagged `KEY2` alongside the deleted stale receipt (`AR01`), and Phase 6A Round 3 terminated via `SIGKILL`. Current status is therefore strictly **`verified_with_caveats`**, NOT `prod_verified`.

| Defect / Drift | Exact Location | Mechanism & Severity |
| :--- | :--- | :--- |
| **WAL before `busy_timeout` + missing `quick_check`** | `src/store.ts:224-225` | `PRAGMA journal_mode = WAL;` executes BEFORE `PRAGMA busy_timeout = ...;`. Under concurrent writers, switching journal mode can fail with `SQLITE_BUSY` before the timeout is even armed (violating the `H2` `busy_timeout=15000` WAL ordering lesson). No startup `PRAGMA quick_check` guards against truncated WAL recovery. |
| **Parity Tolerance Mismatch (`1e-6` vs `1e-9`)** | `src/types.ts:79` (imported `src/cli.ts:29`, compared `:285`) | `fia-engine` defines `MAX_PARITY_ABS_DIFF = 1e-6` at `src/types.ts:79` (imported at `src/cli.ts:29`, compared at `:285`), whereas the unified `fractal-intel-mcp` parity surface enforces a tighter `1e-9` bound. A drift of `5e-7` passes CLI `parity-check` (exit `0`) yet fails MCP parity checks. |
| **Phase 6A R3 `SIGKILL` & ARG `KEY2`** | Dec 27 GFY ledger | End-to-end live stress under Round 3 was interrupted by `SIGKILL`, and Lock 21 `KEY2` semantic review remains open pending fresh rerun after defect fixes. |

**Edge Trap — `step()` vs `freeze-anchor` Error Shape:** Passing an empty `session_id` with zero frozen anchors correctly triggers exit code `2` and `score: "-Infinity"`, but callers must inspect both process exit code (`2`) and JSON `action === "HARD_VETO"` (`src/cli.ts:462,484,517`). A caller checking only HTTP-style JSON parse success would misread a hard veto as a valid step.

## 5. Cross-System Coupling & Integration Table

| Coupled System | Direction | Contract / Seam |
| :--- | :--- | :--- |
| `fractal-architecture-core` (`@fac/core`, `@fac/effect`) | `fia-engine -> FAC` | Direct imports in `src/types.ts:9-40`; zero shadow math implementations. |
| `fia-fta-core` (`FAS-SYS-08`) | `parity-check` peer | Cross-language TS-vs-Python numerical parity verification (`MAX_PARITY_ABS_DIFF` drift noted above). |
| `fractal-intel-mcp` (`FAS-SYS-06`) | `MCP -> fia-engine` | `fi_fia_solve` invokes planning over unified runtime (`1e-9` vs `1e-6` tolerance drift). |
| `jesl-v3-kernel` (`FAS-SYS-12`) | `SWE -> bug cards` | `src/connectors/swe.ts` consumes `AtomicJeslBugCard.v2` produced by `FASB` / `JESL` pipelines. |
| `ripwire` (`Plane 5`) | `SWE -> ripwire --json` | Supplies structural caller/blast radii for `FcpDag` remediation ordering. |
| `Plutus` datasets | `plutus.ts -> openSync("r")` | Read-only 4-TF (`1D/4H/1H/30m`) inputs; zero writeback to live market data files. |

## 6. Operational Commands & Mechanical Verification Gates

```bash
# Inspect CLI surface & run parity-check against fia_state.sqlite (exit 0 ok, exit 2 veto/drift)
cd $FRACTAL_HOME/packages/fia-engine
bun run src/cli.ts parity-check --db /tmp/fia_verify.sqlite

# Confirm zero parent anchors fail-closed with exit 2 and HARD_VETO -Infinity
echo '{"sessionId":"unanchored-probe","evidenceTensor":{"axes":["a"],"scales":["1"],"cells":[]}}' \
  | bun run src/cli.ts step - --db /tmp/fia_verify.sqlite; echo "rc=$?"

# Confirm clean HEAD and inspect store WAL ordering before patching
git log -1 --oneline && sed -n '223,228p' src/store.ts
```

**Admission Gates Before Promotion to `prod_verified`:** (1) Move `PRAGMA busy_timeout` above `PRAGMA journal_mode = WAL;` and add `PRAGMA quick_check` at `src/store.ts:224-225`; (2) align `MAX_PARITY_ABS_DIFF` with MCP's `1e-9` contract; (3) complete a non-killed Phase 6A live R3 run plus clean Lock 21 `KEY2` sign-off.

## 7. Failure Counterexamples, Provenance & Related Cards

- **Counterexample A (Stale Static Receipt, `AR01`):** Prior to commit `f1a2d5b`, a committed static theatricality receipt masqueraded as current proof; `f1a2d5b` removed it and hardened `FiaParityError` throws on both numeric parity drift and tampered `parent_anchors`.
- **Counterexample B (Silent Anchor Override):** Attempting to overwrite a frozen `parent_anchor` without a matching 64-hex `overrideReceiptSha` throws `FiaAnchorTamperError` and leaves the original SHA-256 chain untouched.
- **Counterexample C (Non-Finite Viterbi Masking):** If `solveViterbi2Best()` produces a non-finite score, Stage 8 overrides the candidate decision to `HARD_VETO`, `score="-Infinity"`, `trajectory=null`, `solution=null` instead of persisting `NaN` into SQLite.
- **Provenance:** `fia-engine@f1a2d5b`, Dec 27 Round-2 GFY ledger (`FATE 0.9391`, `TG 0r`, `PBT 4/4`, Phase 5 `AR01`+`KEY2`, Phase 6A R3 `SIGKILL`).
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-sys-08-fia-fta-core-python-math-kernel]], [[fas-ax-04-cauchy-factor-graph-anchor-connectivity-law]], [[fas-ax-05-dual-polarity-anchor-repulsion-law]], [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-ep-07-operator-scale-hardening-wal-batch-cot-cliffs]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[src-fas-06-fractal-intel-mcp-fia-fta]].
