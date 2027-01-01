# fisb-cli — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-29T16:42:39Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `90bdbf335ced2c5de509b3b69f2166c0b5012d849be3b0e43ae0a0c03bdb4f04` | **Repo SHA:** `d2bd4a5ed7f29be7294217cc`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9866730769230769`)
- **Receipts:** `pb1=pb1:460be2931b235f5a10b7` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=js:git_changed`, `hit=13`, `missed=0` |
| Sandbox SQLite State | `RUNTIME_PROVEN` | `code=SANDBOX_SQLITE_CLEAN`, `total_rows=1`, `dbs=1` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9751`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=755.43MiB`, `container_swap=0.0MiB`, `container_procs=19`, `zombies=0`, `vram=77.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=-65.6MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['aether_runs.sqlite', 'aether_runs.sqlite-shm', 'aether_runs.sqlite-wal', 'fisb_live_audit.ndjson', 'fisb_live_audit/audit_receipt.json', 'fisb_live_audit/claim_graph.json', 'fisb_live_audit/mpse_cards/BUILD-MPSE-01.json', 'fisb_live_audit/mpse_cards/BUILD-MPSE-01.md', 'fisb_live_audit/mpse_cards/input_claim_cards.json', 'fisb_live_audit/mpse_cards/j_in/C-0001.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0002.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0003.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0004.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0005.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0006.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0007.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0008.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0009.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0010.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0011.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0012.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0013.jesl.json', 'fisb_live_audit/mpse_cards/j_in/C-0014.jesl.json', 'fisb_live_audit/mpse_cards/stage0_acp_provenance.json', 'fisb_live_audit/semantica_rca.json', 'fisb_live_audit/thanatos_report.md', 'fisb_seal_check_fault.json', 'fisb_seal_check_pos.json', 'fisb_semantic_judge_probe.json']`
