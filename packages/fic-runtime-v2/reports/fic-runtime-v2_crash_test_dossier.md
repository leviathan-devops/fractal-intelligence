# fic-runtime-v2 — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T04:29:26Z`
- **Harness:** `antigravity` | **Target Class:** `agy_plugin`
- **Tree SHA-256:** `67b39fe214176f9d13a09a58495755c86d99d1188468f5d1145fb101e63d5717` | **Repo SHA:** `9ba0b957f30e942eaea85f59`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9579428571428572`)
- **Receipts:** `pb1=pb1:0c2a2d3dbe883640d3e1` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=py:git_changed`, `hit=6`, `missed=0` |
| Sandbox SQLite State | `NOT_APPLICABLE` | `code=SANDBOX_SQLITE_NOT_APPLICABLE`, `total_rows=0`, `dbs=0` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9584`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `agy_plugin`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=46.56MiB`, `container_swap=0.0MiB`, `container_procs=5`, `zombies=0`, `vram=11146.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=-0.2MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['fic_afmc_check.json', 'fic_fault_missing_conv_id.txt', 'fic_fault_stdin.txt', 'fic_hook_primary.json']`
