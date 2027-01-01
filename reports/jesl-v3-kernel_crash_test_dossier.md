# jesl-v3-kernel — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T07:51:48Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `476632814d10e37a072f3bab2059d41ef2645e35082b1a537f5ef62228e116ef` | **Repo SHA:** `74db1f8f975c0ef9ea656188`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9834423076923078`)
- **Receipts:** `pb1=pb1:6c304d26090701d694f8` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=js:git_changed`, `hit=88`, `missed=0` |
| Sandbox SQLite State | `RUNTIME_PROVEN` | `code=SANDBOX_SQLITE_CLEAN`, `total_rows=5`, `dbs=1` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9766`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=680.02MiB`, `container_swap=0.0MiB`, `container_procs=9`, `zombies=0`, `vram=11146.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=18.1MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['jesl_runs.sqlite', 'jesl_runs.sqlite-shm', 'jesl_runs.sqlite-wal']`
