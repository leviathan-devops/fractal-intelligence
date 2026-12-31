# fractal-architecture-core — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T10:39:55Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `37b823b656c94f0eaa63ea5f7663edca65e97a8395e6b92d9f99e8de4d21de2f` | **Repo SHA:** `6b9b9bbd1ffa565d9f5533d5`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9801538461538462`)
- **Receipts:** `pb1=pb1:993bd442037583b6c293` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=py:git_changed+js:git_changed`, `hit=36`, `missed=0` |
| Sandbox SQLite State | `RUNTIME_PROVEN` | `code=SANDBOX_SQLITE_CLEAN`, `total_rows=54`, `dbs=4` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9649`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=1442.37MiB`, `container_swap=0.0MiB`, `container_procs=23`, `zombies=0`, `vram=11146.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=-584.2MiB`, `host_mcp_delta=-5` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['artifacts/fi-fasb-1798454079605-547f5f/aether_runs.sqlite', 'artifacts/fi-fasb-1798454079605-547f5f/aether_runs.sqlite-shm', 'artifacts/fi-fasb-1798454079605-547f5f/aether_runs.sqlite-wal', 'artifacts/fi-fasb-1798454079605-547f5f/audit_receipt.json', 'artifacts/fi-fasb-1798454079605-547f5f/graphify_bugs.json', 'artifacts/fi-fasb-1798454079605-547f5f/mcp_job_stderr.log', 'artifacts/fi-fasb-1798454079605-547f5f/mcp_job_stdout.log', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/BUILD-MPSE-01.json', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/BUILD-MPSE-01.md', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/input_jesl_cards.json', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/j_in/J-0001.jesl.json', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/j_in/J-0002.jesl.json', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/j_in/J-0003.jesl.json', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/j_in/J-0004.jesl.json', 'artifacts/fi-fasb-1798454079605-547f5f/mpse_cards/stage0_acp_provenance.json', 'artifacts/fi-fasb-1798454079605-547f5f/semantica_rca.json', 'artifacts/fi-fasb-1798454079605-547f5f/thanatos_report.md', 'artifacts/fi-fisb-1798454080120-c78506/aether_runs.sqlite', 'artifacts/fi-fisb-1798454080120-c78506/aether_runs.sqlite-shm', 'artifacts/fi-fisb-1798454080120-c78506/aether_runs.sqlite-wal', 'artifacts/fi-fisb-1798454080120-c78506/audit_receipt.json', 'artifacts/fi-fisb-1798454080120-c78506/claim_graph.json', 'artifacts/fi-fisb-1798454080120-c78506/mcp_job_stderr.log', 'artifacts/fi-fisb-1798454080120-c78506/mcp_job_stdout.log', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/BUILD-MPSE-01.json', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/BUILD-MPSE-01.md', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/input_claim_cards.json', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/j_in/C-0001.jesl.json', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/j_in/C-0002.jesl.json', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/j_in/C-0003.jesl.json', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/j_in/C-0004.jesl.json', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/j_in/C-0005.jesl.json', 'artifacts/fi-fisb-1798454080120-c78506/mpse_cards/stage0_acp_provenance.json', 'artifacts/fi-fisb-1798454080120-c78506/semantica_rca.json', 'artifacts/fi-fisb-1798454080120-c78506/thanatos_report.md', 'fac_parity_golden24.json', 'fac_scope.sqlite', 'fac_scope.sqlite-shm', 'fac_scope.sqlite-wal', 'fault_brittle_arch_veto.json', 'fault_yaml_rejected.json', 'fractal_jobs.sqlite', 'fractal_jobs.sqlite-shm', 'fractal_jobs.sqlite-wal', 'immutable_zones_sha256_proof.json', 'py_watchdog_live_proof.json', 'st3_semantic_arch_gate.txt', 't2_six_repo_census.json', 't4_mcp_live_dogfood.json', 'ts_watchdog_live_proof.json']`
