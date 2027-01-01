# afmc-v2 — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T02:37:23Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `fc13b1564929889d0f531899ae8083e49eac3112194b2cc3a9de5b6252eb5ba9` | **Repo SHA:** `b280743c7b064e9a4bc7a5d1`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9729423076923076`)
- **Receipts:** `pb1=pb1:f5f97bc12cc52580ee57` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=py:git_changed`, `hit=10`, `missed=0` |
| Sandbox SQLite State | `NOT_APPLICABLE` | `code=SANDBOX_SQLITE_NOT_APPLICABLE`, `total_rows=0`, `dbs=0` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.967`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=74.48MiB`, `container_swap=0.0MiB`, `container_procs=7`, `zombies=0`, `vram=11146.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=84.8MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['fic_l1_boot_conduit.compiled.txt']`
