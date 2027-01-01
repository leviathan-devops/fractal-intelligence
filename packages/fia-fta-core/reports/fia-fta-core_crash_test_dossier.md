# fia-fta-core — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T03:58:31Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `ff890c8b2f081a08f410cb6c96185f7448838109d135fa3dfbac0efda8c6a9a9` | **Repo SHA:** `c1b32b1e84833767f9b187d4`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9821153846153846`)
- **Receipts:** `pb1=pb1:5cd491e45ae7b8640e92` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=py:git_changed`, `hit=8`, `missed=0` |
| Sandbox SQLite State | `NOT_APPLICABLE` | `code=SANDBOX_SQLITE_NOT_APPLICABLE`, `total_rows=0`, `dbs=0` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9672`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=111.16MiB`, `container_swap=0.0MiB`, `container_procs=6`, `zombies=0`, `vram=11146.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=-15.3MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['anti_lobotomy_fault.json', 'anti_lobotomy_pos.json', 'cauchy_fault.json', 'cauchy_pos.json', 'input_real_fasb_receipt.json', 'jesl_eval_pos.json', 'matrix_eval_escalate.json', 'matrix_eval_pos.json', 'tensor_check_fault.json', 'tensor_check_pos.json', 'viterbi_fault.json', 'viterbi_pos.json']`
