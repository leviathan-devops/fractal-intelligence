# FAS-SYS-12 · JESL v3 Kernel — Effect-TS 0-LLM Decision Runtime (`W5` · Weight `99`)

- **ID:** `FAS-SYS-12`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `jesl-v3-kernel` (`HEAD: 902fabe`)
- **Status:** `verified_with_caveats`
- **TLDR:** `jesl-v3-kernel` is the deterministic, zero-LLM Effect-TS 3.22 runtime that compiles typed JSON workflow cards into an 11-opcode IR (`sdk/compile.ts:14-25`), enforces 8 frozen `Schema.TaggedError` tokens (`core/errors.ts:3-94`), transforms 7 `GatewayAnchor` input kinds (`core/input-transformer.ts`), short-circuits `-Infinity` hard vetoes BEFORE paying an HTTP call to `:8090`, and journals durable `JeslRun` executions. FATE scored `0.9668` (`PBT 3/3`, `TG 0r`), **but** Phase 5 (`AR05` 51 bun + `KEY2`) and Phase 6A (C1/C2 `REFUTED`) surfaced **7 concrete open code defects** led by `systemone-8090.ts:81`'s raw global `fetch` violating Bible Law E3.
anchor: $FRACTAL_HOME/packages/jesl-v3-kernel/core/fta-tensor.ts

## 1. Architectural Purpose & Mental Model

LLMs excel at drafting hypotheses but are dangerously unreliable as runtime gatekeepers: they soften hard invariants, fabricate JSON schemas, and hallucinate `PASS` verdicts over missing data. `jesl-v3-kernel` removes the LLM from the enforcement loop completely. Workflows are declarative JSON decks compiled into typed Effect-TS programs (`compileCard` -> `runProgram`), where every node declares explicit capabilities, every generation node is bracketed by deterministic checks, every `GatewayAnchor` maps real artifacts onto `@fac/core` `StratifiedTensor` + `DecisionMatrix` cells, and **only non-vetoed cells** ever cross the wire to `:8090` (`nodes/systemone-8090.ts`).

```text
┌────────────────────────────────────────────────────────────────────────┐
│ jesl-v3-kernel — 0-LLM EFFECT-TS 3.22 RUNTIME PIPELINE                 │
├────────────────────────────────────────────────────────────────────────┤
│  cli/main.ts (45L, single runPromise edge)                             │
│    Verbs: validate | run | fta-eval | diagnose | replay                │
│         │                                                              │
│         ▼                                                              │
│  sdk/compile.ts (204L, 11-opcode IR: Decode .. Halt)                   │
│    Enforces 8 frozen Schema.TaggedError tokens (core/errors.ts)        │
│         │                                                              │
│         ▼                                                              │
│  core/input-transformer.ts (7 GatewayAnchor kinds)                     │
│    mpse | afmc | stdout | sqlite_outcome (Lock-18<5%, H1)              │
│    report_gate | hook_cwd | composite                                  │
│         │                                                              │
│         ▼                                                              │
│  core/fta-tensor.ts (138L, wraps @fac/core)                            │
│    -Infinity HARD_VETO? ──YES──► Short-circuit (0 HTTP cost to :8090!) │
│         │ NO                                                           │
│         ▼                                                              │
│  nodes/systemone-8090.ts (277L, raw fetch DEFECT at :81!)              │
│         │                                                              │
│         ▼                                                              │
│  workflow/jesl-run.ts (172L) + core/journal.ts (242L, FNV hash DRIFT!) │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Module Map, 8 Frozen Errors, 11-Opcode IR & 7 Transformers

Live repository `$FRACTAL_HOME/packages/jesl-v3-kernel/` (`git HEAD: 902fabe`, commit `feat(gfy): add mpse-pbt-kernel invariant and mutant-kill suite`):

| Module Path | Lines | Verified Facts & Anchors |
| :--- | :--- | :--- |
| `cli/main.ts` | 45 | Single `Effect.runPromise` edge exposing `validate`, `run`, `fta-eval`, `diagnose`, `replay`. |
| `core/errors.ts` | 94 | 8 frozen `Schema.TaggedError` tokens (`:3-94`). |
| `core/fta-tensor.ts` | 138 | Wraps `@fac/core` `StratifiedTensor` & `DecisionMatrix` (`-Infinity` short-circuit before `:8090`). |
| `core/input-transformer.ts` | — | 7 `GatewayAnchor` modes (`:59,74,82,101,505-519`). |
| `core/journal.ts` | 242 | Append-only run journal with `simpleHash` (`:51,68,206,224`) hashing `ts` (`:111,180`). |
| `core/registry.ts` | — | `ALL_KINDS` (`:35`, **41** kinds including `subagent-dispatch` at `:76`). |
| `sdk/compile.ts` | 204 | 11-opcode IR (`:14-25`): `Decode`, `Validate`, `BindHandle`, `RequireCap`, `WriteVar`, `Schedule`, `Invoke`, `WriteNet`, `Journal`, `BracketCheck`, `Halt`. |
| `nodes/index.ts` | — | `allFullNodes` (`:111`, **40** nodes — missing `subagent-dispatch.ts`!); carries stale comment at `:82` (`"real impls for all 37 kinds"`). |
| `nodes/systemone-8090.ts` | 277 | Batched `:8090/v1/systemone` judge; URL env chain `AGY_SYSTEMONE_URL -> PARAGON_SYSTEMONE_URL -> http://127.0.0.1:8090/v1/systemone` (`:5`). |
| `nodes/mpse-discharge.ts` | 156 | MPSE oracle discharge node (`requiredCaps: ["mpse:calibrate"]` at `:73`). |
| `nodes/math-eval.ts` | — | Deterministic math evaluator supporting `canonicalDeepEq` and `lookaheadOff`. |
| `mpse/kernel-emit.ts` | 201 | Code emitter generating Effect `@effect/workflow` activities (stale `evalExpr` import at `:60`). |
| `workflow/jesl-run.ts` | 172 | Durable `JeslRun` replay/resume wrapper (unused `activities` map at `:119-122`). |

**8 Frozen `Schema.TaggedError` Tokens (`core/errors.ts:84-93`):**
1. `[JESL UNKNOWN-NODE]` (`JeslUnknownNode`)
2. `[JESL CYCLE]` (`JeslCycle`)
3. `[JESL TIER-VIOLATION]` (`JeslTierViolation`)
4. `[JESL UNBRACKETED-GENERATION]` (`JeslUnbracketedGeneration`)
5. `[JESL CAP-UNBOUND]` (`JeslCapUnbound`)
6. `[JESL ORACLE-MISSING]` (`JeslOracleMissing`)
7. `[JESL CHANNEL-UNSET]` (`JeslChannelUnset`)
8. `[JESL NO-SEED]` (`JeslNoSeed`)

**7 `GatewayAnchor` Input Transformers (`core/input-transformer.ts:505-519`):**
`mpse`, `afmc`, `stdout`, `sqlite_outcome` (enforces Lock-18 `<5%` overhead + H1 checks), `report_gate`, `hook_cwd`, and `composite`. Unsupported kinds emit `SCHEMA_MISMATCH` (`:519`).

**Dataflow Isolation Contract:** `runProgram` fails closed on unset channels with `[JESL CHANNEL-UNSET]` and wraps sibling branches inside `Effect.exit` so one failing node cannot corrupt parallel sibling diagnostics.

### Evolutionary Baseline: `Aether-Circuit-Board-Edition-v1.0`
- **Verified Disk Path:** `$FRACTAL_HOME/packages/antigravity-agi/boilerplates/aether-circuit-board/`
- **What It Is:** The forkable **Aether Circuit Board** baseline where a JESL board card (`board/reference-board.json`, `$schema: "trident-workflow-v1"`) acts as a netlist running on the Effect `^3.22` runtime. It maps Aether Agents to circuit components, JESL traces to copper (`via` nets), tokenflow to current, caps to power rails, and the hash-chained journal to ground/oscilloscope trace (`jesl/bibles/04_AETHER_CIRCUIT.md:7-40`).
- **Core Primitives & EDA Toolchain:** Separates construction (`core/compiler.ts` `compileCard`) from execution (`core/executor.ts` `runProgram`), provides **38 node kinds** under `jesl/nodes/` (nested kernels run in `workflow-machine` IC-NEST sockets, `MAX_DEPTH = 3`), **14 born kernels** under `jesl/kernels/` (including `kernel-builder` as Master Kernel fab), `jesl/mpse/` oracle discharge, and `jesl/sdk/` (`circuit.ts` footprints/netlist/ERC, `lsp.ts` `diagnose` DRC, `compile.ts` IR/emitter, `spec.ts`, `kinds.ts`, `card.ts`).
- **Verified Lineage & Proof (`README.md`):** Selected from 28 scanned JESL trees (winning over W3's 37-kind archive and `JESL-Kernel-Edition-v1.0`'s 38-kind packaging tree because only the Grok `AETHER_JESL` line carried the full `sdk/` circuit toolchain; 11 of 12 core files are byte-identical to Kernel-Edition, with deltas `D-1` `prompt.ts`, `D-2` `gate.ts`, `D-3` `bringup.ts`/`board/`/`checks/`). Recorded proof: `47` test files / `493` vitest tests passing and `BRINGUP PASS 13/13` (5 golden batches + 4 negative controls).
- **Evolution Into `jesl-v3-kernel`:** `jesl-v3-kernel` descends directly from the 38-kind `Aether-Circuit-Board-Edition-v1.0` core (`compileCard`/`runProgram`, 8 frozen `[JESL ...]` tokens, `sdk/compile.ts`, `mpse/`), adding the `GatewayAnchor` input transformer (`7` modes), `@fac/core` `fta-tensor.ts` `-Infinity` short-circuit, `nodes/systemone-8090.ts`, durable `workflow/jesl-run.ts`, and `ALL_KINDS = 41` (while leaving `nodes/index.ts:82`'s stale `"37 kinds"` comment and `allFullNodes = 40` drift behind). Note that `Aether-Circuit-Board-Edition-v1.0` itself ships documented errata `E1–E10` (e.g. `{ok:1}` default on missing outputs, flat last-writer-wins net namespace, `mpse:calibrate` CLI omission) treated as design rules for downstream boards.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)

1. **Calling `:8090` Before Structural Veto Short-Circuit:** Paying an HTTP judge call on an artifact already disqualified by missing schema, zero variance, or Lock-18 overflow wastes quota and risks stochastic mercy overriding a hard mathematical failure. `core/fta-tensor.ts` short-circuits `-Infinity` locally at zero HTTP cost.
2. **Untyped Ad-Hoc String Errors:** Freeform `throw new Error("bad node")` breaks automated workflow diagnostics. Frozen `Schema.TaggedError` tokens (`[JESL ...]`) give compilers, LSPs, and downstream verifiers exact machine-stable contracts.
3. **Uncontrolled Side Effects Inside Effect Nodes:** As Defect #1 below proves live, even disciplined teams accidentally slip a raw `await fetch(...)` into a single node, breaking Effect testability, mock/replay isolation, and Bible Law E3.

## 4. Micro-Nuances, Edge Traps & **Brutally Honest Open Defects (7 Verified)**

**Verified Round-2 Evidence (`902fabe`):** FATE **`0.9668`**, PBT `3/3`, Lock 20 `TG 0r`. However, **Phase 5 flagged `AR05` (51 bun) + `KEY2`**, and **Phase 6A returned C1 `REFUTED` / C2 `REFUTED`**. Status is strictly **`verified_with_caveats`**. All 7 defects below are verified verbatim on live disk:

| # | Defect / Spec-vs-Code Drift | Exact `file:line` | Mechanism & Severity |
| :--- | :--- | :--- | :--- |
| **1** | **Raw global `fetch` + wall-clock `setTimeout` + dead `policy.required_choice`** | `nodes/systemone-8090.ts:81, 79-80, 28` | Calls `await fetch(url, ...)` directly instead of an `Http` `Context.Tag` service (**violates Bible Law E3**), uses `setTimeout(() => ctrl.abort(), timeoutMs)` wall-clock guillotine (`:78-79`), and defines `policy.required_choice` (`:28`) without enforcing it in the decision check. |
| **2** | **Journal hashes `ts` with 32-bit FNV `simpleHash`** | `core/journal.ts:51,68,111,180,206,224` | Hashes wall-clock `ts` into journal chain entries (contradicting Bible §2.5/§35 determinism requirements) using weak 32-bit FNV `simpleHash` rather than SHA-256 over canonical content only. |
| **3** | **Unbound `mpse:calibrate` capability** | `nodes/mpse-discharge.ts:73` | Declares `requiredCaps: ["mpse:calibrate"]` without a corresponding bound provider/policy cap check in standard registry runs (`[JESL CAP-UNBOUND]` exposure). |
| **4** | **Stale `evalExpr` import in generated code** | `mpse/kernel-emit.ts:60` | Emits `import { evalExpr } from "../mpse/parser"` into generated Activity templates even though `evalExpr` moved/diverged from `mpse/parser`. |
| **5** | **`ALL_KINDS=41` vs `allFullNodes=40` (plus stale `"37 kinds"` comment)** | `core/registry.ts:35,76` vs `nodes/index.ts:82,111` | `ALL_KINDS` registers `{ kind: "subagent-dispatch", family: "generation" }` (`:76`), making 41 kinds, while `allFullNodes` exports only **40** implementations (missing `subagent-dispatch.ts`) — and the comment at `nodes/index.ts:82` still reads `"real impls for all 37 kinds"`. |
| **6** | **Dead `activities` map in `JeslRun`** | `workflow/jesl-run.ts:119-122` | Builds `const activities: Record<string, any> = {}` populated with `makeNodeActivity(...)` wrappers that are never wired to execution. |
| **7** | **Broken `kernel-builder/workflow.json` `tsc-gate`** | `kernels/kernel-builder/workflow.json` | Fails `tsc-gate` strict type validation on live repo check. |

## 5. Cross-System Coupling & Integration Table

| Coupled System | Direction | Contract / Seam |
| :--- | :--- | :--- |
| `fractal-architecture-core` (`@fac/core`) | `fta-tensor -> @fac/core` | Direct mathematical substrate for `StratifiedTensor` & `DecisionMatrix`. |
| `fia-fta-core` (`FAS-SYS-08`) | `Python -> bun run fta-eval -` | Consumed via stdin pipe inside `jesl_bridge.py` (`20s` timeout). |
| `afmc-v2` (`FAS-SYS-10`) | `verify_compiler -> JESL` | Emits `GatewayAnchorSpec` & `trident-workflow-v1` graphs. |
| `mpse-pbt-kernel` (`FAS-SYS-13`) | `902fabe` PBT peer | Invariant and mutant-kill suite added at HEAD `902fabe`. |
| System One `:8090` (`FAS-SYS-16`) | `systemone-8090.ts:81` | Live HTTP judge call (currently raw `fetch` — Defect #1). |
| `FATE v4.4` (`FAS-SYS-14`) | Dogfood gate | Scored `0.9668`, though Phase 6A C1/C2 both returned `REFUTED`. |

## 6. Operational Commands & Mechanical Verification Gates

```bash
cd $FRACTAL_HOME/packages/jesl-v3-kernel

# Inspect HEAD and run deterministic fta-eval CLI probe
git log -1 --oneline
bun run cli/main.ts --help

# Verify Defect #1 (raw fetch) and Defect #5 (41 kinds vs 40 nodes) live
sed -n '75,89p' nodes/systemone-8090.ts
bun -e 'import { ALL_KINDS } from "./core/registry"; import { allFullNodes } from "./nodes/index"; console.log({ ALL_KINDS: ALL_KINDS.length, allFullNodes: allFullNodes.length });'
```

**1-Defect-Per-Commit Closure Order:** (1) Inject `Http` `Context.Tag` + idle watchdog + enforce `policy.required_choice` in `nodes/systemone-8090.ts`; (2) switch `core/journal.ts` to SHA-256 excluding `ts` from content hash; (3) align `ALL_KINDS` vs `allFullNodes` (`subagent-dispatch`); (4) fix `mpse/kernel-emit.ts:60` import & remove dead `activities` map in `workflow/jesl-run.ts:119-122`; (5) bind `mpse:calibrate` & repair `kernels/kernel-builder/workflow.json` `tsc-gate`.

## 7. Failure Counterexamples, Provenance & Related Cards

- **Counterexample A (Bible Law E3 Violation — `systemone-8090.ts:81`):** Even in a `0.9668` FATE-scoring repo, a single un-injected global `fetch` allowed Phase 6A C1/C2 to refute architectural purity claims (`FAS-EP-11`).
- **Counterexample B (41 Registered vs 40 Implemented Kinds):** Any generated deck referencing `subagent-dispatch` passes `ALL_KINDS` lookup in `sdk/lsp.ts` and `core/registry.ts:76` yet lacks a runtime entry in `allFullNodes` (`nodes/index.ts:111`).
- **Counterexample C (Non-Deterministic Journal Replay):** Hashing wall-clock `ts` with 32-bit FNV `simpleHash` (`core/journal.ts`) breaks byte-identical replay digests across machines and increases collision risk compared to SHA-256.
- **Provenance:** `jesl-v3-kernel@902fabe`, Dec 27 Round-2 GFY ledger (`FATE 0.9668`, `PBT 3/3`, `TG 0r`, Phase 5 `AR05` 51 bun + `KEY2`, Phase 6A C1/C2 `REFUTED`).
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-08-fia-fta-core-python-math-kernel]], [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]], [[fas-sys-13-mpse-pbt-kernel-stage15-engine]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-13-zero-yaml-pure-json-md-dual-card-law]], [[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]], [[src-fas-09-jesl-v3-and-mpse-pbt-kernels]].
