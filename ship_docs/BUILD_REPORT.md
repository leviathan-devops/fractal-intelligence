# SHIP BUILD REPORT — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Architecture & Deliverables
AFMC v2.1 (Aether Fractal Machine Code Compiler) compiles compact `<1 KB` L1 instruction conduits anchored to Brain-2 Ars Umbris cards, validates strict byte ceilings, `@REF`/`@DEEP_REF` disk links, and zero-YAML invariants (`afmc_v2.compiler`, `afmc_v2.link_verifier`, `afmc_v2.verify_compiler`, `afmc_v2.semantic_judge`), and enforces a fail-closed live ACP coding A/B regression gate (`evaluate_ab_regression_gate()` in `tools/afmc_live_acp_bench.py`) that rejects any conduit producing negative score or pass-rate deltas.

## Dossier Excerpt
# FATE Crash-Test Flight-Data-Recorder Dossier — `afmc-v2`

> **Machine-Compiled From Raw Container Evidence (`fate_crash_test.py`)** · Generated `2026-12-24T01:33:25Z` · **0% Builder Prose**

## 1. Release Envelope & Simulated-Host Manifest

| Field | Verified Value |
| :--- | :--- |
| Project / Repo | `afmc-v2` (`$FRACTAL_HOME/packages/afmc-v2`) |
| Target Class | `cli_or_mcp_tool` |
| Live `tree_sha256` | `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8` |
| Container | `fate-afmc-v2-75816` (`bwrap --unshare-pid --die-with-parent`) |
| Simulated-Host Manifest SHA | `d0afb55c35451442` (rules=`[]`, skills_ro=`None`) |
| TDAI `:8420` Isolation | `team=None` `agent=None` (host_team=`None`) |
| `RUNTIME_STUB_KILLSWITCH_COVERAGE` | `exec_during_phase_b=0` · `kill_trips=0` |
| `SIGNED_RAW_RUNTIME_PROOF_GATE` (`pb1:`) | `fate-afmc-v2-75816_phase_b_receipt.json` · sig=`pb1:89aeb9d16a18681d...` · `fta_verdict_ok=True` · `Q_REAL=0.9383` |
| `FATE_PROPERTY_INVARIANT_FUZZ_GATE` (`pbt1:`) | `PASS` (trials=`132`, mutants=`3/3`, chain=`True`) |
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
| `exec_audit.jsonl` | `cli_or_mcp_tool` | `299 B` | `RUNTIME-PROVEN` |
| `pane.txt` | `cli_or_mcp_tool` | `847 B` | `RUNTIME-PROVEN` |
| `runtime_audit.jsonl` | `cli_or_mcp_tool` | `787 B` | `RUNTIME-PROVEN` |
| `runtime_probe_stdout.txt` | `cli_or_mcp_tool` | `766 B` | `RUNTIME-PROVEN` |
| `simulated_host_manifest.json` | `cli_or_mcp_tool` | `323 B` | `RUNTIME-PROVEN` |

## 4. Polyglot Organic Diff-Function Coverage

| Module | Line % | Organic Fns Hit | Unhit Fns | Missing Required Fns |
| :--- | ---: | ---: | ---: | :--- |
| `src/afmc_v2/__init__.py` | `13.8%` | `1` | `0` | `[]` |
| `src/afmc_v2/compiler.py` | `54.6%` | `6` | `3` | `[]` |
| `src/afmc_v2/grammar.py` | `78.0%` | `33` | `1` | `[]` |
| `src/afmc_v2/lexer.py` | `75.6%` | `3` | `0` | `[]` |
| `src/afmc_v2/link_verifier.py` | `38.6%` | `6` | `6` | `[]` |
| `src/afmc_v2/parser.py` | `65.1%` | `33` | `3` | `[]` |
| `src/afmc_v2/semantic_judge.py` | `15.6%` | `3` | `9` | `[]` |
| `tools/afmc_live_acp_bench.py` | `15.6%` | `3` | `18` | `[]` |

## 5. Verbatim bwrap Domain Probe Output (`target_class=cli_or_mcp_tool` — non-TUI Surface)

```text
════ BWRAP DOMAIN PROBE OUTPUT ════
[FATE-v2.2 DOMAIN BWRAP SANDBOX | class=cli_or_mcp_tool | rc=0 | elapsed=0.45s]
(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError
(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError
(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError
(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError
(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS
7 passed, 0 failed
{
  "ok": true,
  "l1_bytes": 495,
  "controls_verified": [
    "pep562_unknown_attr_rejected",
    "runtime_proof_gate_compiled",
    "valid_ref_verified",
    "broken_ref_rejected",
    "l1_budget_overflow_rejected",
    "syntax_error_rejected",
    "ab_regression_gate_positive_and_negative"
  ]
}

════ END BWRAP DOMAIN PROBE OUTPUT ════
```

## 6. Primary Artifact Index (For Hostile C1/C2 Auditors)

- `pbt1:` receipt: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/afmc-v2_stage15_pbt_receipt.json`
- `pb1:` receipt: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_phase_b_receipt.json`
- `container_transcript.jsonl`: ``
- `runtime_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/runtime_audit.jsonl`
- `exec_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state/exec_audit.jsonl`
- `hook_injections/`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/hook_injections`
- `exported_state/`: `$FRACTAL_HOME/reports/fate_v32_afmc_v2/fate-afmc-v2-75816_artifacts/exported_state`

