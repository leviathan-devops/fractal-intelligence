# Universal Layered Testing Matrix — `fasb-cli` (`kind=app`, CT `v3.4` + `deep-host-testing v2.3`)

| Layer | Specific Tests / Commands / Faults | Success Criteria | Failure Criteria (Hard Block) |
| :--- | :--- | :--- | :--- |
| **L0 · Static & Scope** | `py_compile` / typecheck / AST Lock-1 isolation (`validate_standalone_plugin.py`) / provenance SHA check | `0` syntax errors, `0` cross-plugin imports | Any import leak or provenance drift |
| **L1 · Wire & Calibration** | Guardrail positive/negative minimal pairs, latency `p95`, judge holdout sweep (`Lock 16`) | `0` false blocks, `FPR <= 5%` | Any misfire or rubber-stamp judge |
| **L2 · Core & CLI Reachability** | `goal_closure_ledger.py check-reachability` (`Lock 6`) + all exported CLI/MCP verbs | `0` dead orphans, positive controls `> 0` | Any unwired subcommand or silent `0` |
| **L3 · Integration & Faults** | End-to-end pipeline drain, outage fallback tests, concurrency lock checks | Clean drain (`pending == 0`), graceful fail-closed | Stranded backlog or unhandled exception |
| **L4 · Anti-Regression & Scale** | `goal_closure_ledger.py run-test-census` + AST `TEST_EROSION_GUARD` (`Lock 8`) + scale stress (`Lock 11`) | `100%` pass, `0` eroded asserts, `p99 <= 50%` | Any deleted test/assert or timeout |
| **L5 · Isolated Integration** | N/A for `bwrap` (`kind=app` — Anti-Castration Scope Boundary); run isolated end-to-end process/API smoke | Clean isolated E2E exit `0` | Uncaught error or timeout |
| **L6 · Dual Hydrogen (`C1`+`C2`)** | Persistent `C1` + fresh zero-context `C2` (`auditor_id != C1`) reviewing diffs + archived artifacts | Both `READY`, `scope_ok=true`, `anti_theater_ok=true` | Any `NOT_READY` -> reset to Phase A |
| **L6b · Theatricality Audit Gate (`Lock 20`)** | `testing/run_all_layers.sh l6-theatricality <spec.md>` (fresh Graphify AST + `TR-01..TR-16` + Key-2 `:8090` spec-vs-graph contradiction check) | `ZERO_REJECTIONS_DETECTED` (`exit 0`, signed `tg1:` receipt stamped to ledger) | Any `THEATRICALITY_REJECTED` or `THEATRICALITY_GATE_UNAVAILABLE` (`exit 2`) |
| **L7 · Mechanical Live Hot-Seat** | `deploy.sh --release-gate` + Desktop 2.36.0 reload + `hotseat_probe_runner.py` + `stamp-phase-z2 --hotseat-receipt` (`Lock 19`) | `fresh >= 1` PIDs (`cwd`-verified), `stale == 0`, `error_log_delta == 0`, `PHASE_Z2_LIVE_VERIFIED` | Any stale/missing PID, failed probe, or error byte -> Phase A reset |
