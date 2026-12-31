# AFMC v2.1.0 (afmc-v2) — GFY v4.4 Runtime Audit

> **Verdict:** `RELEASE_GATE_UNLOCKED` · **HEAD:** `55ecbe5` (`dirty=0`) · **Tag:** `FractalStack-v2.3.0-GFY-FullReleaseUnlock` · **Mode B Functional Runtime Audit**

**Role:** Executable L1 Boot Conduit Compiler & Verification Gate (`$FRACTAL_HOME/packages/afmc-v2`).

## 1. Stage-by-Stage Boundary Artifact Map

```text
┌────────────────────────────────────┐
│ STAGE 0: Source Canon              │
└─────────────────┬──────────────────┘
                  │ input contract
                  ▼
┌────────────────────────────────────┐
│ STAGE 1: Compiler Pass             │
└─────────────────┬──────────────────┘
                  │ typed JSON/AST
                  ▼
┌────────────────────────────────────┐
│ STAGE 2: Budget Gate               │
└─────────────────┬──────────────────┘
                  │ signed checks
                  ▼
┌────────────────────────────────────┐
│ STAGE 3: L1 Conduit                │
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

- **Wire Surface:** CLI verbs: compile, verify-gate, inspect, benchmark; pure JSON/AFMC output (<1KB L1 budget)
- **Verified Surface Tokens / Commands:** `afmc-v2`, `compile`, `verify-gate`, `check`, `emit-jesl`, `emit-psycho`, `bench`
- **Governing Spec:** [FRACTAL_STACK_OVERHAUL_AND_E2E_DOGFOOD_DPL1_SPEC_v1.md](file://$FRACTAL_HOME/docs/FRACTAL_STACK_OVERHAUL_AND_E2E_DOGFOOD_DPL1_SPEC_v1.md)
- **Visual Checkpoint:** [vc_gfy_v44_afmc-v2.png](file://$FRACTAL_HOME/packages/afmc-v2/visual/FractalStack-v2.3.0-GFY-FullReleaseUnlock.png)

## 5. Complete Verbatim GFY Gate Summary Artifact

```json
{
  "repo": "afmc-v2",
  "head_sha": "55ecbe5b61054cf778128f15eae4cc5ac69ddd40",
  "checkpoint_tag": "FractalStack-v2.3.0-GFY-FullReleaseUnlock",
  "tree_sha256": "fc13b1564929889d0f531899ae8083e49eac3112194b2cc3a9de5b6252eb5ba9",
  "phase_b_verdict": "RUNTIME_PROVEN",
  "phase_b_score": 0.9729423076923076,
  "pbt_code": "PBT_PASS",
  "theatricality_verdict": "ZERO_REJECTIONS_DETECTED",
  "arg_verdict": "ZERO_REGRESSIONS_DETECTED",
  "c1_verdict": "PASS",
  "c1_reads": 31,
  "c2_verdict": "PASS",
  "c2_reads": 14,
  "sqlite_rows": 0,
  "zombies_leaked": 0,
  "lifecycle_phase": "RELEASE_GATE_UNLOCKED"
}
```

## 6. Wired vs. Partial / Residual Matrix & Code Anchors

| Component | Status | Verified Code Anchor |
| :--- | :--- | :--- |
| `__getattr__` | **WIRED & PROVEN** | [`src/afmc_v2/__init__.py:49`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/__init__.py#L49) |
| `_load_module` | **WIRED & PROVEN** | [`src/afmc_v2/cli.py:30`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/cli.py#L30) |
| `CompiledBundle` | **WIRED & PROVEN** | [`src/afmc_v2/compiler.py:30`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/compiler.py#L30) |
| `SourceSpan` | **WIRED & PROVEN** | [`src/afmc_v2/grammar.py:9`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/grammar.py#L9) |
| `Token` | **WIRED & PROVEN** | [`src/afmc_v2/lexer.py:10`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/lexer.py#L10) |
| `ResolvedRef` | **WIRED & PROVEN** | [`src/afmc_v2/link_verifier.py:22`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/link_verifier.py#L22) |
| `_Parser` | **WIRED & PROVEN** | [`src/afmc_v2/parser.py:37`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/parser.py#L37) |
| `_load_stream_watchdog` | **WIRED & PROVEN** | [`src/afmc_v2/semantic_judge.py:28`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/semantic_judge.py#L28) |
| `_ensure_fac_core_importable` | **WIRED & PROVEN** | [`src/afmc_v2/verify_compiler.py:33`](file://$FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/verify_compiler.py#L33) |
| `_resolve_dynamic_light_model` | **WIRED & PROVEN** | [`tools/afmc_live_acp_bench.py:54`](file://$FRACTAL_HOME/packages/afmc-v2/tools/afmc_live_acp_bench.py#L54) |

### Wired vs. Stubbed / Unwired / Residual Audit
- **Wired & Proven (`RUNTIME_PROVEN`):** All changed production modules reached organically (`ast_coverage.missed=0`), `0` silent swallows, `0` YAML artifacts, `0` zombies, `0` host SQLite leaks.
- **Stubbed / Unwired Modules:** `0` dead modules (`tr01_dead_modules.dead_code_files_count=0`).
- **Honest Residual / Caveat:** No open HIGH/CRITICAL defects; net_unshared=true in bwrap Phase B.

## 7. Executed Verification Receipts

- `fate run --repo $FRACTAL_HOME/packages/afmc-v2` -> `[EXIT=0]` (`RUNTIME_PROVEN`, `pbt=PBT_PASS`, `peak_rss=74.48 MiB`, `sql_rows=0`)
- `fate check-theatricality --phase full` -> `[EXIT=0]` (`ZERO_REJECTIONS_DETECTED`, `rej=0`, `graphify_nodes=338`)
- `fate check-regression --base ...` -> `[EXIT=0]` (`ZERO_REGRESSIONS_DETECTED`, `rej=0`, `macro_findings=0`)
- `fate verify-auditors` -> `[EXIT=0]` (`C1=PASS` reads=`31`, `C2=PASS` reads=`14`)
- Negative control verified inside `bwrap --seccomp` (`[EXIT=2]` fail-closed on declared fault scenario).

> **Receipt Footer:** `pb1` / `pbt1` / `tg1` / `ar1` / `C1` / `C2` stored verbatim in [`reports/`](file://$FRACTAL_HOME/reports/gfy_fractal_stack_v44_r4/afmc-v2) and packaged in [`SHIP_PACKAGES/afmc-v2/reports/`](file://$FRACTAL_HOME/packages/afmc-v2/reports).
