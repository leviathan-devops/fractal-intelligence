# fractal-intel-mcp — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T12:49:24Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `335b4783f38ddea9dfd259e5615fb403837de67f538505c2a6a1da7472d9a8d4` | **Repo SHA:** `1cf40dc7377392591dbef9d4`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9829769230769231`)
- **Receipts:** `pb1=pb1:d8f00b57358dc53a8f4a` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=js:git_changed`, `hit=12`, `missed=0` |
| Sandbox SQLite State | `RUNTIME_PROVEN` | `code=SANDBOX_SQLITE_CLEAN`, `total_rows=43`, `dbs=3` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9705`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=1460.2MiB`, `container_swap=0.0MiB`, `container_procs=20`, `zombies=0`, `vram=77.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=-331.6MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['artifacts/fi-fasb-1798461516150-a5c07b/aether_runs.sqlite', 'artifacts/fi-fasb-1798461516150-a5c07b/aether_runs.sqlite-shm', 'artifacts/fi-fasb-1798461516150-a5c07b/aether_runs.sqlite-wal', 'artifacts/fi-fasb-1798461516150-a5c07b/audit_receipt.json', 'artifacts/fi-fasb-1798461516150-a5c07b/graphify_bugs.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mcp_job_stderr.log', 'artifacts/fi-fasb-1798461516150-a5c07b/mcp_job_stdout.log', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/BUILD-MPSE-01.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/BUILD-MPSE-01.md', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/input_jesl_cards.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/j_in/J-0001.jesl.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/j_in/J-0002.jesl.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/j_in/J-0003.jesl.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/j_in/J-0004.jesl.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/j_in/J-0005.jesl.json', 'artifacts/fi-fasb-1798461516150-a5c07b/mpse_cards/stage0_acp_provenance.json', 'artifacts/fi-fasb-1798461516150-a5c07b/semantica_rca.json', 'artifacts/fi-fasb-1798461516150-a5c07b/thanatos_report.md', 'artifacts/fi-fasb-1798461586220-5d7b0f/mcp_job_stderr.log', 'artifacts/fi-fasb-1798461586220-5d7b0f/mcp_job_stdout.log', 'artifacts/fi-fisb-1798461521164-fcc04c/aether_runs.sqlite', 'artifacts/fi-fisb-1798461521164-fcc04c/aether_runs.sqlite-shm', 'artifacts/fi-fisb-1798461521164-fcc04c/aether_runs.sqlite-wal', 'artifacts/fi-fisb-1798461521164-fcc04c/audit_receipt.json', 'artifacts/fi-fisb-1798461521164-fcc04c/claim_graph.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mcp_job_stderr.log', 'artifacts/fi-fisb-1798461521164-fcc04c/mcp_job_stdout.log', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/BUILD-MPSE-01.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/BUILD-MPSE-01.md', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/input_claim_cards.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/j_in/C-0001.jesl.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/j_in/C-0002.jesl.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/j_in/C-0003.jesl.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/j_in/C-0004.jesl.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/j_in/C-0005.jesl.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/j_in/C-0006.jesl.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/j_in/C-0007.jesl.json', 'artifacts/fi-fisb-1798461521164-fcc04c/mpse_cards/stage0_acp_provenance.json', 'artifacts/fi-fisb-1798461521164-fcc04c/semantica_rca.json', 'artifacts/fi-fisb-1798461521164-fcc04c/thanatos_report.md', 'fault_canon_write_blocked.json', 'fault_fta_hard_veto.json', 'fault_invalid_input.json', 'fault_mcp_transport_stall.json', 'fault_missing_run.json', 'fault_path_escape.json', 'fault_unknown_tool.json', 'fractal_jobs.sqlite', 'fractal_jobs.sqlite-shm', 'fractal_jobs.sqlite-wal', 'mcp_16tool_coverage.json']`
