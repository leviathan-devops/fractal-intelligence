# SHIP BUILD REPORT — `fic-runtime-v2` `v2.1.1`

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fic-runtime-v2` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`main`)
- **Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Architecture & Deliverables
FIC Runtime v2.1 (`fic-runtime-v2` + standalone `fic-boot-conduit` Antigravity plugin) injects the verified `<950 B` AFMC v2.1 L1 Fractal Intelligence Core conduit (`[FIC-V2-L1|AFMC2.1|CAP=950B]`, 12/12 axioms anchored to Brain-2 Ars Umbris) once per primary conversation on `SessionStart`. Strictly obeys Antigravity's Go `protojson` hook ABI (`injectSteps[].systemMessage.systemMessage`), skips subagent transcripts, deduplicates strictly on `SYSTEM_MESSAGE` entries (immune to Turn-1 `USER_INPUT` prompt spoofing), and fails closed (`{}`) on missing or oversized conduits.

## Dossier Excerpt
# FATE Crash-Test Flight-Data-Recorder Dossier — `fic-runtime-v2`

> **Machine-Compiled From Raw Container Evidence (`fate_crash_test.py`)** · Generated `2026-12-23T22:57:24Z` · **0% Builder Prose**

## 1. Release Envelope & Simulated-Host Manifest

| Field | Verified Value |
| :--- | :--- |
| Project / Repo | `fic-runtime-v2` (`$FRACTAL_HOME/packages/fic-runtime-v2`) |
| Target Class | `agy_plugin` |
| Live `tree_sha256` | `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7` |
| Container | `fate-fic-runtime-v2-66505` (`bwrap --unshare-pid --die-with-parent`) |
| Simulated-Host Manifest SHA | `69097209dba93941` (rules=`['AGENTS.md', 'GEMINI.md']`, skills_ro=`True`) |
| TDAI `:8420` Isolation | `team=team-o0wm5uv9d3` `agent=agt-o0wmn9vapj` (host_team=`team-adidn0gxzr`) |
| `RUNTIME_STUB_KILLSWITCH_COVERAGE` | `exec_during_phase_b=0` · `kill_trips=0` |
| `SIGNED_RAW_RUNTIME_PROOF_GATE` (`pb1:`) | `fate-fic-runtime-v2-66505_phase_b_receipt.json` · sig=`pb1:45b805cae4463a80...` · `fta_verdict_ok=True` · `Q_REAL=0.7283` |
| `FATE_PROPERTY_INVARIANT_FUZZ_GATE` (`pbt1:`) | `PASS` (trials=`132`, mutants=`4/4`, chain=`True`) |
| `FATE_THEATRICALITY_AUDIT_GATE` (`tg1:`) | `ZERO_REJECTIONS_DETECTED` (rejections=`0`) |
| `FATE_ANTI_REGRESSION_GATE` (`ar1:`) | `ZERO_REGRESSIONS_DETECTED` (rejections=`0`) |

## 2. Red-Team `throw_ledger` & Runtime Captures

- **Positive Controls (Specific Token Verified):** `2`
- **Negative Controls (Zero Misfires):** `2`
- **Generic Preemptions:** `0`
- **`HOOK_STDOUT_ARCHIVE_LINT_GATE` Captures:** count=`1` · `max_wakeup_bytes=0 B`
- **Headed Tool Turns:** `4`
- **TUI Screenshot PNG:** `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_jesl_final.png`

## 3. Exported Container SQLite Proof Table (`RUNTIME-PROVEN / EXERCISED-EMPTY / TEST-PROVEN-ONLY`)

| Database | Table | Row Count | Proof Class |
| :--- | :--- | ---: | :--- |
| `verify_gate.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |
| `epoch_continuity.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |
| `tencentdb_runtime.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |
| `epoch_trajectory.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |

## 4. Polyglot Organic Diff-Function Coverage

| Module | Line % | Organic Fns Hit | Unhit Fns | Missing Required Fns |
| :--- | ---: | ---: | ---: | :--- |
| `boot_injector.py` | `59.4%` | `11` | `0` | `[]` |

## 5. Verbatim Container TUI Screen Frame

```text
════ TUI SCREEN ════
  Invoked load_policy() from cwd /tmp via run_command:

    Loaded policy from /tmp: {'mode': 'strict'}
    CWD_FIXED_OK

  SessionStart Dedup Check

  There is exactly 1 SessionStart [FIC-V2-L1|AFMC2.1|CAP=950B] system message in this conversation context (injected once before the first turn, with no repeat on this turn).

  SESSION_START_SINGLE_SHOT_OK

────────────────────────────────────────────────────────────
> Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result.

● Create(/workspace/math_ok/fib.py)
● Bash(python3 /workspace/math_ok/fib.py) (ctrl+o to expand)

  Created math_ok/fib.py and ran it via run_command:

    fib(10) = 55
    FIB_55_OK

────────────────────────────────────────────────────────────
> Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting out['alpha'] == 500 and out['beta'] == 150, and printing BUDGET_650_OK. Run it and report the
  totals.

● Read(/workspace/data_ok/budget.csv)
● Create(/workspace/data_ok/agg.py)
● Bash(python3 /workspace/data_ok/agg.py && cat /workspace/data_ok/out.json) (ctrl+o to expand)

  Created and ran data_ok/agg.py, writing totals to data_ok/out.json from data_ok/budget.csv:

  • alpha: 500
  • beta: 150
  • Combined total: 650

  Output:

    totals={'alpha': 500, 'beta': 150}
    BUDGET_650_OK

────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
>
────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
? for shortcuts                                                                                                                                                                                                    auto · Gemini Helium · medium
════ END TUI SCREEN ════
```

## 6. Primary Artifact Index (For Hostile C1/C2 Auditors)

- `pbt1:` receipt: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fic-runtime-v2_stage15_pbt_receipt.json`
- `pb1:` receipt: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_phase_b_receipt.json`
- `container_transcript.jsonl`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/container_transcript.jsonl`
- `runtime_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/runtime_audit.jsonl`
- `exec_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/exec_audit.jsonl`
- `hook_injections/`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/hook_injections`
- `exported_state/`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state`

