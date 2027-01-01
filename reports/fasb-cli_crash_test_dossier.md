# fasb-cli — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T21:37:37Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `96a62874e26cf3e92393125af393cb43a69a52c4054aefb38bebf7d7bfbf928f` | **Repo SHA:** `ef6804905ae88e355b1f08aa`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9806153846153847`)
- **Receipts:** `pb1=pb1:57229dc1838d52dc1408` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=js:git_changed`, `hit=16`, `missed=0` |
| Sandbox SQLite State | `RUNTIME_PROVEN` | `code=SANDBOX_SQLITE_CLEAN`, `total_rows=1`, `dbs=1` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9655`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=767.12MiB`, `container_swap=0.0MiB`, `container_procs=20`, `zombies=0`, `vram=77.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=55.4MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['aether_runs.sqlite', 'aether_runs.sqlite-shm', 'aether_runs.sqlite-wal', 'fasb_blast_out.json', 'fasb_dogfood_gate5_probe.json', 'fasb_fault_dead8090.ndjson', 'fasb_inspect_out.json', 'fasb_live_audit.ndjson', 'fasb_live_audit/audit_receipt.json', 'fasb_live_audit/graphify_bugs.json', 'fasb_live_audit/mpse_cards/BUILD-MPSE-01.json', 'fasb_live_audit/mpse_cards/BUILD-MPSE-01.md', 'fasb_live_audit/mpse_cards/input_jesl_cards.json', 'fasb_live_audit/mpse_cards/j_in/J-0001.jesl.json', 'fasb_live_audit/mpse_cards/j_in/J-0002.jesl.json', 'fasb_live_audit/mpse_cards/j_in/J-0003.jesl.json', 'fasb_live_audit/mpse_cards/j_in/J-0004.jesl.json', 'fasb_live_audit/mpse_cards/j_in/J-0005.jesl.json', 'fasb_live_audit/mpse_cards/stage0_acp_provenance.json', 'fasb_live_audit/semantica_rca.json', 'fasb_live_audit/thanatos_report.md']`
