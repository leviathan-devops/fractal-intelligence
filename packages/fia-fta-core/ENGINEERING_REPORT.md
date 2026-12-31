# FIA/FTA Core (fia-fta-core) — GFY v4.4 Runtime Audit

> **Verdict:** `RELEASE_GATE_UNLOCKED` · **HEAD:** `29fccd3` (`dirty=0`) · **Tag:** `FractalStack-v2.3.0-GFY-FullReleaseUnlock` · **Mode B Functional Runtime Audit**

**Role:** 4x6 Tensor Math Kernel, Viterbi Solver, Cauchy Graph & Anti-Lobotomy (`$FRACTAL_HOME/packages/fia-fta-core`).

## 1. Stage-by-Stage Boundary Artifact Map

```text
┌────────────────────────────────────┐
│ STAGE 0: 4x6 Tensor                │
└─────────────────┬──────────────────┘
                  │ input contract
                  ▼
┌────────────────────────────────────┐
│ STAGE 1: ValidMask Gate            │
└─────────────────┬──────────────────┘
                  │ typed JSON/AST
                  ▼
┌────────────────────────────────────┐
│ STAGE 2: DecisionMatrix            │
└─────────────────┬──────────────────┘
                  │ signed checks
                  ▼
┌────────────────────────────────────┐
│ STAGE 3: Viterbi/Cauchy            │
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
│ OBS: probe_rc=0 rows=0             │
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

- **Wire Surface:** 6 CLI verbs: tensor-check, matrix-eval, viterbi-solve, cauchy, jesl-eval, anti-lobotomy
- **Verified Surface Tokens / Commands:** `tensor-check`, `matrix-eval`, `viterbi-solve`, `cauchy`, `jesl-eval`, `anti-lobotomy`
- **Governing Spec:** [FRACTAL_STACK_OVERHAUL_AND_E2E_DOGFOOD_DPL1_SPEC_v1.md](file://$FRACTAL_HOME/docs/FRACTAL_STACK_OVERHAUL_AND_E2E_DOGFOOD_DPL1_SPEC_v1.md)
- **Visual Checkpoint:** [vc_gfy_v44_fia-fta-core.png](file://$FRACTAL_HOME/packages/fia-fta-core/visual/FractalStack-v2.3.0-GFY-FullReleaseUnlock.png)

## 5. Complete Verbatim GFY Gate Summary Artifact

```json
{
  "repo": "fia-fta-core",
  "head_sha": "29fccd3274ad661702a01fda92c03733769034d9",
  "checkpoint_tag": "FractalStack-v2.3.0-GFY-FullReleaseUnlock",
  "tree_sha256": "ff890c8b2f081a08f410cb6c96185f7448838109d135fa3dfbac0efda8c6a9a9",
  "phase_b_verdict": "RUNTIME_PROVEN",
  "phase_b_score": 0.9821153846153846,
  "pbt_code": "PBT_PASS",
  "theatricality_verdict": "ZERO_REJECTIONS_DETECTED",
  "arg_verdict": "ZERO_REGRESSIONS_DETECTED",
  "c1_verdict": "PASS",
  "c1_reads": 49,
  "c2_verdict": "PASS",
  "c2_reads": 25,
  "sqlite_rows": 0,
  "zombies_leaked": 0,
  "lifecycle_phase": "RELEASE_GATE_UNLOCKED"
}
```

## 6. Wired vs. Partial / Residual Matrix & Code Anchors

| Component | Status | Verified Code Anchor |
| :--- | :--- | :--- |
| `_ensure_fac_core_on_path` | **WIRED & PROVEN** | [`src/fia_fta_core/__init__.py:10`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/__init__.py#L10) |
| `main` | **WIRED & PROVEN** | [`src/fia_fta_core/__main__.py:11`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/__main__.py#L11) |
| `_count_line_comparators` | **WIRED & PROVEN** | [`src/fia_fta_core/anti_lobotomy.py:36`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/anti_lobotomy.py#L36) |
| `_read_json_arg` | **WIRED & PROVEN** | [`src/fia_fta_core/cli.py:35`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/cli.py#L35) |
| `JeslBridgeError` | **WIRED & PROVEN** | [`src/fia_fta_core/jesl_bridge.py:21`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/jesl_bridge.py#L21) |
| `_stratified_tensor_assert_axis_variance` | **WIRED & PROVEN** | [`src/fia_fta_core/tensor.py:24`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/tensor.py#L24) |
| `_has_tautological_disjunction_tokens` | **WIRED & PROVEN** | [`src/fia_fta_core/anti_lobotomy.py:76`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/anti_lobotomy.py#L76) |
| `_line_has_assert_guard` | **WIRED & PROVEN** | [`src/fia_fta_core/anti_lobotomy.py:110`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/anti_lobotomy.py#L110) |
| `_is_boolean_disjunction_tautology` | **WIRED & PROVEN** | [`src/fia_fta_core/anti_lobotomy.py:131`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/anti_lobotomy.py#L131) |
| `_has_tautological_disjunction` | **WIRED & PROVEN** | [`src/fia_fta_core/anti_lobotomy.py:146`](file://$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/anti_lobotomy.py#L146) |

### Wired vs. Stubbed / Unwired / Residual Audit
- **Wired & Proven (`RUNTIME_PROVEN`):** All changed production modules reached organically (`ast_coverage.missed=0`), `0` silent swallows, `0` YAML artifacts, `0` zombies, `0` host SQLite leaks.
- **Stubbed / Unwired Modules:** `0` dead modules (`tr01_dead_modules.dead_code_files_count=0`).
- **Honest Residual / Caveat:** 1 ARG MEDIUM (anti_lobotomy.py:27) independently refuted as false positive on live regex test by research auditor 6db850af.

## 7. Executed Verification Receipts

- `fate run --repo $FRACTAL_HOME/packages/fia-fta-core` -> `[EXIT=0]` (`RUNTIME_PROVEN`, `pbt=PBT_PASS`, `peak_rss=111.16 MiB`, `sql_rows=0`)
- `fate check-theatricality --phase full` -> `[EXIT=0]` (`ZERO_REJECTIONS_DETECTED`, `rej=0`, `graphify_nodes=130`)
- `fate check-regression --base ...` -> `[EXIT=0]` (`ZERO_REGRESSIONS_DETECTED`, `rej=0`, `macro_findings=1`)
- `fate verify-auditors` -> `[EXIT=0]` (`C1=PASS` reads=`49`, `C2=PASS` reads=`25`)
- Negative control verified inside `bwrap --seccomp` (`[EXIT=2]` fail-closed on declared fault scenario).

> **Receipt Footer:** `pb1` / `pbt1` / `tg1` / `ar1` / `C1` / `C2` stored verbatim in [`reports/`](file://$FRACTAL_HOME/reports/gfy_fractal_stack_v44_r4/fia-fta-core) and packaged in [`SHIP_PACKAGES/fia-fta-core/reports/`](file://$FRACTAL_HOME/packages/fia-fta-core/reports).
