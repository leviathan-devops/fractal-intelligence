# SHIP BUILD REPORT — `fractal-intel-mcp` `v1.0.1`

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`main`)
- **Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Architecture & Deliverables
Unified 16-tool Bun + Effect-TS stdio JSON-RPC 2.0 MCP server (`fractal-intel`) unifying FASB v2.1.2, FISB v2.1.2, frozen FAC v1.0.2 (`@fac/core`), Brain-2 Ars Umbris read-only canon (`Fractal_Intelligence_Core`, `JESL`, `MPSE`, FIC L1 conduit), FTA/FIA (`jesl-v3-kernel` + `fia-fta-core`), `ripgrep` SHA-256 verification, and `ripwire` blast analysis behind a single fail-closed `ToolValidator` + `OutputFirewall` (32 KB spill + `YAML_FORBIDDEN`) + persistent SQLite WAL `JobStore` (`runs.sqlite`).

## Dossier Excerpt
# FATE Crash-Test Flight-Data-Recorder Dossier — `fractal-intel-mcp`

> **Machine-Compiled From Raw Container Evidence (`fate_crash_test.py`)** · Generated `2026-12-24T03:58:54Z` · **0% Builder Prose**

## 1. Release Envelope & Simulated-Host Manifest

| Field | Verified Value |
| :--- | :--- |
| Project / Repo | `fractal-intel-mcp` (`$FRACTAL_HOME/packages/fractal-intel-mcp`) |
| Target Class | `cli_or_mcp_tool` |
| Live `tree_sha256` | `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884` |
| Container | `fate-fractal-intel-mcp-84489` (`bwrap --unshare-pid --die-with-parent`) |
| Simulated-Host Manifest SHA | `9c90674e14feac14` (rules=`[]`, skills_ro=`None`) |
| TDAI `:8420` Isolation | `team=None` `agent=None` (host_team=`None`) |
| `RUNTIME_STUB_KILLSWITCH_COVERAGE` | `exec_during_phase_b=0` · `kill_trips=0` |
| `SIGNED_RAW_RUNTIME_PROOF_GATE` (`pb1:`) | `fate-fractal-intel-mcp-84489_phase_b_receipt.json` · sig=`pb1:a4fe9cbe05b54856...` · `fta_verdict_ok=True` · `Q_REAL=0.8921` |
| `FATE_PROPERTY_INVARIANT_FUZZ_GATE` (`pbt1:`) | `PASS` (trials=`173`, mutants=`4/4`, chain=`True`) |
| `FATE_THEATRICALITY_AUDIT_GATE` (`tg1:`) | `ZERO_REJECTIONS_DETECTED` (rejections=`0`) |
| `FATE_ANTI_REGRESSION_GATE` (`ar1:`) | `ZERO_REGRESSIONS_DETECTED` (rejections=`0`) |

## 2. Red-Team `throw_ledger` & Runtime Captures

- **Positive Controls (Specific Token Verified):** `4`
- **Negative Controls (Zero Misfires):** `1`
- **Generic Preemptions:** `0`
- **`HOOK_STDOUT_ARCHIVE_LINT_GATE` Captures:** count=`0` · `max_wakeup_bytes=0 B`
- **Headed Tool Turns:** `0`
- **TUI Screenshot PNG:** `N/A (non-TUI domain surface)`

## 3. Exported Domain Runtime Artifacts (`target_class=cli_or_mcp_tool` — non-SQLite CLI/Tool Surface)

| Artifact | Surface Class | Size | Proof Class |
| :--- | :--- | ---: | :--- |
| `exec_audit.jsonl` | `cli_or_mcp_tool` | `371 B` | `RUNTIME-PROVEN` |
| `pane.txt` | `cli_or_mcp_tool` | `109 B` | `RUNTIME-PROVEN` |
| `runtime_audit.jsonl` | `cli_or_mcp_tool` | `485 B` | `RUNTIME-PROVEN` |
| `runtime_probe_stdout.txt` | `cli_or_mcp_tool` | `513 B` | `RUNTIME-PROVEN` |
| `simulated_host_manifest.json` | `cli_or_mcp_tool` | `333 B` | `RUNTIME-PROVEN` |

## 4. Polyglot Organic Diff-Function Coverage

| Module | Line % | Organic Fns Hit | Unhit Fns | Missing Required Fns |
| :--- | ---: | ---: | ---: | :--- |
| `src/brain_job_supervisor.ts` | `10.4%` | `5` | `12` | `[]` |
| `src/canon_reader.ts` | `75.1%` | `6` | `0` | `[]` |
| `src/contracts.ts` | `100.0%` | `3` | `0` | `[]` |
| `src/fac_sdk_bridge.ts` | `39.5%` | `5` | `3` | `[]` |
| `src/fta_fia_bridge.ts` | `19.2%` | `3` | `3` | `[]` |
| `src/job_store.ts` | `80.7%` | `11` | `0` | `[]` |
| `src/mcp_server.ts` | `41.5%` | `3` | `4` | `[]` |
| `src/output_firewall.ts` | `71.9%` | `5` | `0` | `[]` |
| `src/rg_ripwire_bridge.ts` | `28.2%` | `3` | `3` | `[]` |
| `src/runtime_layers.ts` | `38.1%` | `5` | `1` | `[]` |
| `src/substrate_health.ts` | `61.8%` | `2` | `1` | `[]` |
| `src/tool_validator.ts` | `63.8%` | `5` | `0` | `[]` |

## 5. Verbatim bwrap Domain Probe Output (`target_class=cli_or_mcp_tool` — non-TUI Surface)

```text
════ BWRAP DOMAIN PROBE OUTPUT ════
[FATE-v2.2 DOMAIN BWRAP SANDBOX | class=cli_or_mcp_tool | rc=0 | elapsed=0.33s]
bun test v1.4.5 (a7733435c)

════ END BWRAP DOMAIN PROBE OUTPUT ════
```

## 6. Primary Artifact Index (For Hostile C1/C2 Auditors)

- `pbt1:` receipt: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fractal-intel-mcp_stage15_pbt_receipt.json`
- `pb1:` receipt: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_phase_b_receipt.json`
- `container_transcript.jsonl`: ``
- `runtime_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/runtime_audit.jsonl`
- `exec_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state/exec_audit.jsonl`
- `hook_injections/`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/hook_injections`
- `exported_state/`: `$FRACTAL_HOME/reports/fate_v313_fractal_intel_mcp/fate-fractal-intel-mcp-84489_artifacts/exported_state`

