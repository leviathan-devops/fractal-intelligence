# FAILURE LOG — `fractal-intel-mcp` `v1.0.1`

- **Package:** `fractal-intel-mcp` `v1.0.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fractal-intel-mcp` @ `e0fee8eec3c41809903b496e98f486731b56548f` (`main`)
- **Tree SHA-256:** `0b600e7fd1a00b21a46b641e4892422c41a318c5766b22d80c52ac08689a6884`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Caught & Closed Failure Chains
### FIMCP-GAP-01
- Symptom: `~/.local/bin/fractal-intel-mcp --help` blocked until timeout (rc=124); live `runs.sqlite` had 0 rows; `git status` showed untracked `?? .codegraph/`.
- Root Cause: src/mcp_server.ts entered stdin loop unconditionally without parsing argv flags; live production MCP audit tool had not been invoked against host state; .gitignore lacked `.codegraph/`.
- Fix: Commit 8aa6fbc: added `handleCliFlags(argv)` in src/mcp_server.ts:142 + unit/subprocess tests; added `.codegraph/` to `.gitignore`; executed live `fi_fisb_audit` MCP call populating host `runs.sqlite` (`1 DONE row`, `3 events`).
- Verification: `fractal-intel-mcp --help EXIT=0`, `--version EXIT=0`; `sqlite3 runs.sqlite` returns `1` job and `3` events; `git status --short` is empty.

### FIMCP-GAP-02
- Symptom: Initial tests/l1_sandbox_runtime.test.ts checked `typeof queryCanonReadOnly === 'function'` instead of executing canon/job/health/RPC paths; C1 and C2 both returned NOT_READY.
- Root Cause: tests/l1_sandbox_runtime.test.ts:119-124 used shape-only `typeof` assertions and only dispatched `tools/list` rather than `tools/call`.
- Fix: Commit e0fee8e: seeded isolated sandbox AU/FAC/conduit fixtures in `tests/l1_sandbox_runtime.test.ts`, removed every `typeof` placeholder, executed real functions across all 12 `src/*.ts` modules plus 6 live `tools/call` JSON-RPC dispatches (positive + negative controls).
- Verification: FATE v2.3.1 r2: 12/12 non-type-only modules report non-empty `organic_hit_functions` (`canon_reader=6`, `job_store=11`, `runtime_layers=6`, `mcp_server=4`, etc.); C1 & C2 both `READY` with `0` defects.

