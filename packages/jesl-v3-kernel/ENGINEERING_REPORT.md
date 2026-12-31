# JESL v3 Kernel (jesl-v3-kernel) — GFY v4.4 Runtime Audit

> **Verdict:** `RELEASE_GATE_UNLOCKED` · **HEAD:** `8b6d835` (`dirty=0`) · **Tag:** `FractalStack-v2.3.0-GFY-FullReleaseUnlock` · **Mode B Functional Runtime Audit**

**Role:** Zero-LLM Deterministic RFC 8259 Executable Card & FTA Eval Kernel (`$FRACTAL_HOME/packages/jesl-v3-kernel`).

## 1. Stage-by-Stage Boundary Artifact Map

```text
┌────────────────────────────────────┐
│ STAGE 0: RFC8259 JSON              │
└─────────────────┬──────────────────┘
                  │ input contract
                  ▼
┌────────────────────────────────────┐
│ STAGE 1: Schema Gate               │
└─────────────────┬──────────────────┘
                  │ typed JSON/AST
                  ▼
┌────────────────────────────────────┐
│ STAGE 2: FTA -Inf Eval             │
└─────────────────┬──────────────────┘
                  │ signed checks
                  ▼
┌────────────────────────────────────┐
│ STAGE 3: WAL SQLite                │
└─────────────────┬──────────────────┘
                  │ WAL + receipt
                  ▼
┌────────────────────────────────────┐
│ RELEASE GATE: pb1/tg1/ar1/C1/C2    │
└────────────────────────────────────┘
```

## 2. Live Consumer Execution & Fault Control Flow

```text
┌────────────────────────────────────┐
│ STEP 1: Live Consumer Entrypoint   │
└─────────────────┬──────────────────┘
                  │ bwrap --seccomp
                  ▼
┌────────────────────────────────────┐
│ OBS: probe_rc=0 rows=5             │
└─────────────────┬──────────────────┘
                  │ fault injected
                  ▼
┌────────────────────────────────────┐
│ STEP 2: Negative Control FailClose │
└─────────────────┬──────────────────┘
                  │ EXIT=2 + token
                  ▼
┌────────────────────────────────────┐
│ TIMELINE: AST_MISSED=0 ZOMBIES=0   │
└────────────────────────────────────┘
```

## 3. GFY v4.4 Verification Topology

```text
┌────────────────────────────────────┐
│ PBT (mpse-pbt-kernel) 100% mutants │
└────────┬──────────────────┬────────┘
         │ pbt1 PASS        │
         ▼                  ▼
┌──────────────────┐ ┌───────────────┐
│ Phase B bwrap    │ │ TG Key-1/2    │
│ RUNTIME_PROVEN   │ │ rej=0 (tg1)   │
└────────┬─────────┘ └──────┬────────┘
         │                  │
         ▼                  ▼
┌────────────────────────────────────┐
│ ARG Full (AR-01..12 + Key-2 + ACP) │
└─────────────────┬──────────────────┘
                  │ ar1 rej=0
                  ▼
┌────────────────────────────────────┐
│ OBSERVER: C1=PASS C2=PASS          │
└────────────────────────────────────┘
```

## 4. Wire Contract, Entrypoints & Surface Coverage

- **Wire Surface:** CLI verbs: validate, fta-eval, run, diagnose, replay, help; pure RFC 8259 JSON (0 YAML); SQLite WAL jesl_runs table (5 live rows verified)
- **Verified Surface Tokens / Commands:** `validate`, `fta-eval`, `run`, `diagnose`, `replay`, `help`, `jesl_runs`
- **Governing Spec:** [FRACTAL_STACK_OVERHAUL_AND_E2E_DOGFOOD_DPL1_SPEC_v1.md](file://$FRACTAL_HOME/docs/FRACTAL_STACK_OVERHAUL_AND_E2E_DOGFOOD_DPL1_SPEC_v1.md)
- **Visual Checkpoint:** [vc_gfy_v44_jesl-v3-kernel.png](file://$FRACTAL_HOME/packages/jesl-v3-kernel/visual/FractalStack-v2.3.0-GFY-FullReleaseUnlock.png)

## 5. Complete Verbatim GFY Gate Summary Artifact

```json
{
  "repo": "jesl-v3-kernel",
  "head_sha": "8b6d83563f8ee2d9f2c9931bbdb0295acc970a76",
  "checkpoint_tag": "FractalStack-v2.3.0-GFY-FullReleaseUnlock",
  "tree_sha256": "476632814d10e37a072f3bab2059d41ef2645e35082b1a537f5ef62228e116ef",
  "phase_b_verdict": "RUNTIME_PROVEN",
  "phase_b_score": 0.9834423076923078,
  "pbt_code": "PBT_PASS",
  "theatricality_verdict": "ZERO_REJECTIONS_DETECTED",
  "arg_verdict": "ZERO_REGRESSIONS_DETECTED",
  "c1_verdict": "PASS",
  "c1_reads": 24,
  "c2_verdict": "PASS",
  "c2_reads": 19,
  "sqlite_rows": 5,
  "zombies_leaked": 0,
  "lifecycle_phase": "RELEASE_GATE_UNLOCKED"
}
```

## 6. Wired vs. Partial / Residual Matrix & Code Anchors

| Component | Status | Verified Code Anchor |
| :--- | :--- | :--- |
| `deepFreeze` | **WIRED & PROVEN** | [`core/bus.ts:12`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/bus.ts#L12) |
| `Shell` | **WIRED & PROVEN** | [`core/caps.ts:42`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/caps.ts#L42) |
| `deepCopy` | **WIRED & PROVEN** | [`core/channels.ts:10`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/channels.ts#L10) |
| `isKnownKind` | **WIRED & PROVEN** | [`core/compiler.ts:37`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/compiler.ts#L37) |
| `JeslUnknownNode` | **WIRED & PROVEN** | [`core/errors.ts:3`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/errors.ts#L3) |
| `isEventFresh` | **WIRED & PROVEN** | [`core/evidence.ts:26`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/evidence.ts#L26) |
| `FtaKernelError` | **WIRED & PROVEN** | [`core/fta-tensor.ts:57`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/fta-tensor.ts#L57) |
| `chunk15` | **WIRED & PROVEN** | [`core/graph.ts:26`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/graph.ts#L26) |
| `evalMpseExpr` | **WIRED & PROVEN** | [`core/input-transformer.ts:117`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/input-transformer.ts#L117) |
| `FileSinkTag` | **WIRED & PROVEN** | [`core/journal.ts:31`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/core/journal.ts#L31) |

### Wired vs. Stubbed / Unwired / Residual Audit
- **Wired & Proven (`RUNTIME_PROVEN`):** All changed production modules reached organically (`ast_coverage.missed=0`), `0` silent swallows, `0` YAML artifacts, `0` zombies, `0` host SQLite leaks.
- **Stubbed / Unwired Modules:** `0` dead modules (`tr01_dead_modules.dead_code_files_count=0`).
- **Honest Residual / Caveat:** net_unshared=false in Phase B container (required for live local host :8090 / runtime bridge); 0 open defects.

## 7. Executed Verification Receipts

- `fate run --repo $FRACTAL_HOME/packages/jesl-v3-kernel` -> `[EXIT=0]` (`RUNTIME_PROVEN`, `pbt=PBT_PASS`, `peak_rss=680.02 MiB`, `sql_rows=5`)
- `fate check-theatricality --phase full` -> `[EXIT=0]` (`ZERO_REJECTIONS_DETECTED`, `rej=0`, `graphify_nodes=2166`)
- `fate check-regression --base ...` -> `[EXIT=0]` (`ZERO_REGRESSIONS_DETECTED`, `rej=0`, `macro_findings=0`)
- `fate verify-auditors` -> `[EXIT=0]` (`C1=PASS` reads=`24`, `C2=PASS` reads=`19`)
- Negative control verified inside `bwrap --seccomp` (`[EXIT=2]` fail-closed on declared fault scenario).

> **Receipt Footer:** `pb1` / `pbt1` / `tg1` / `ar1` / `C1` / `C2` stored verbatim in [`reports/`](file://$FRACTAL_HOME/reports/gfy_fractal_stack_v44_r4/jesl-v3-kernel) and packaged in [`SHIP_PACKAGES/jesl-v3-kernel/reports/`](file://$FRACTAL_HOME/packages/jesl-v3-kernel/reports).
