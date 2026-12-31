# fia-engine — Machine-Compiled FATE Crash-Test Dossier

- **Generated At:** `2026-12-28T10:55:59Z`
- **Harness:** `antigravity` | **Target Class:** `cli_or_mcp_tool`
- **Tree SHA-256:** `e13c89b3d5d8e967c0b6b9372987acabc3586f371ab2436cab265379a4102ba3` | **Repo SHA:** `f1b54902fcfb5d24cd4c5c4a`
- **Verdict:** `ALLOW` (`FATE_DOGFOOD_VERIFIED`, score=`0.9829807692307693`)
- **Receipts:** `pb1=pb1:7986133353a377771706` | `c1=PASS` | `c2=PASS`

## 3-Bucket Proof Classification (Machine-Derived)

| Axis | Proof Bucket | Raw Metric / Evidence |
| :--- | :--- | :--- |
| Live Consumer Execution | `RUNTIME_PROVEN` | `rc=0`, `bwrap_isolated=True`, `seccomp_armed=True`, `audit_pipe_write_only=True`, `kill_trips=0` |
| Polyglot Pipe Coverage | `RUNTIME_PROVEN` | `mode=js:git_changed`, `hit=7`, `missed=0` |
| Sandbox SQLite State | `RUNTIME_PROVEN` | `code=SANDBOX_SQLITE_CLEAN`, `total_rows=31`, `dbs=1` |
| Adversarial Fault | `RUNTIME_PROVEN` | `p_fault=0.9769`, `declared_faults=1` |
| Restart Survival | `NOT_APPLICABLE` | `restart_required=False` (stateless target class `cli_or_mcp_tool`) |
| Container Footprint (Gated) | `RUNTIME_PROVEN` | `peak_rss=182.54MiB`, `container_swap=0.0MiB`, `container_procs=6`, `zombies=0`, `vram=11146.0` |
| Ambient Host Context | `UNATTRIBUTED_INFO` | `host_surface_scoped=False`, `host_swap_delta=3.5MiB`, `host_mcp_delta=0` |

## Vetoes & Open Gaps

- **Dogfood Vetoes:** `[]`
- **FAC Hard Vetoes:** `[]`
- **Exported Artifacts:** `['fia_state.sqlite', 'fia_state.sqlite-shm', 'fia_state.sqlite-wal', 'parity_check_proof.json', 'plutus_eval_proof.json', 'restart_survival_proof.json', 'swe_plan_proof.json']`
