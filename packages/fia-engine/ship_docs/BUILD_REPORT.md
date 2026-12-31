# SHIP BUILD REPORT — `fia-engine` `v2.1.1`

- **Package:** `fia-engine` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fia-engine` @ `42b4573099cbb87f205cfc3196457e2444a719a4` (`main`)
- **Tree SHA-256:** `537b53cb847437b324a8fda8e005652c36d8ce0a4503489ff450cdaaa62d53ab`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Architecture & Deliverables
Stateful Bun + Effect-TS `@fia/engine` composing frozen `@fac/core` (`StratifiedTensor`, `DecisionMatrix`, `DualPolarityField`, `CauchyFactorGraph`, `solveViterbi2Best`, `FcpDag`) and `@fac/effect` over a persistent SQLite WAL session store (`FiaStateStore`). Enforces parent-before-leaf anchor freezing (`FIC-AX-01`), `-Infinity` hard-veto pre-solve dominance, zero-epoch-decay (`dw/depoch === 0`, `FIC-AX-05`) with SHA-256 tamper verification on reload, and two isomorphic domain connectors (`SweFiaConnector` for FASB v2.1.2 `.jesl.json` DAG remediation and strictly read-only `PlutusFiaConnector` with root confinement and finite-number OHLCV checks).

## Dossier Excerpt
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

