# `fractal-intel-mcp` — Operator Manual

**Machinery:** `fractal-intel-mcp` (`v1.0.0`, unified 16-tool `fi_*` stdio JSON-RPC 2.0 MCP server)
**Branch / Release:** `fractal-intel-mcp` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `277716ae341986c11006bb8602f2addd84059d23`
**Operator Job:** Launch the stdio JSON-RPC 2.0 MCP server with strict FD-1 isolation, verify all 12 substrate probes via `fi_substrate_health`, wire the server into Antigravity / OpenCode / OMP / DSH / MiMoCode, and run all 16 `fi_*` tools safely from a cold standalone checkout.

- **WHY** it is designed this way: [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md) · [`./BUILD_REPORT.md`](./BUILD_REPORT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 5 (MCP Hub) │
│  fractal-intel-mcp (16 fi_*)     │
└────────────────┬─────────────────┘
                 │ stdio JSON-RPC
                 ▼
┌──────────────────────────────────┐
│ FD-1 pure JSON · WAL job store   │
│ 32KB spill cap · YAML firewall   │
└────────────────┬─────────────────┘
                 │ 12 probes
                 ▼
┌──────────────────────────────────┐
│ vendored: fac-core + brains      │
│ external*: fasb · fisb · jesl    │
│ fia · afmc · fic · fia-engine    │
│ sopk(:8090) · acp · rg · ripwire │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Serve 16 schema-validated `fi_*` MCP tools over stdio JSON-RPC 2.0 with zero stray stdout bytes, async SQLite WAL job tracking (`fractal_jobs.sqlite`), `32,768 B` inline spill protection, and fail-closed `FI_MCP_*` error tokens.

**Use this branch when:**
- Exposing all 16 `fi_*` tools to Antigravity, OpenCode, OMP, DSH, or MiMoCode over stdio MCP.
- Testing JSON-RPC `initialize`, `tools/list`, `tools/call`, and `fi_substrate_health` directly.
- Running async `fi_fasb_audit` / `fi_fisb_audit` jobs polled with `fi_job_status` without blocking MCP stdio.

**Do NOT use this branch when:**
- You expect a single branch clone to bundle `fasb-cli`, `fisb-cli`, `jesl-v3-kernel`, `fia-fta-core`, `afmc-v2`, `fic-runtime-v2`, and `fia-engine` (clone [`main`](https://github.com/leviathan-devops/fractal-intelligence) for all 9 architectures + upstreams in one checkout).

**Operational limits (summary — full list in §9):**
- **Vendoring boundary:** Standalone `fractal-intel-mcp` vendors **`fractal-architecture-core` only**. `resolveFiMcpPaths()` in `src/contracts.ts` expects sibling binaries/repos (`fasb`, `fisb`, `jesl-v3-kernel`, `fia-fta-core`, `fic-runtime-v2`, `afmc-v2`, `fia-engine`) under `$WORKSPACE_ROOT/Antigravity/repos/<name>` or `~/.local/bin/<name>` unless overridden via `FI_MCP_*` env vars. Without them, `fi_fac_*` / `fi_fic_query` / `fi_rg_search` / `fi_ripwire_blast` work, while missing external probes turn `fi_substrate_health` red (`healthy: false`).
- **Harness auto-merge caveat:** Although `harnesses/antigravity/README.md` and `harnesses/omp/README.md` say `./bootstrap.sh` merges MCP config JSON automatically, the actual standalone `bootstrap.sh` **only symlinks `skills/*`** and prints the fragment directory path. Merge the JSON fragment manually per §11.

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Bun | `bun` >= 1.2 | `bun --version` |
| Ripgrep / Ripwire | `/usr/bin/rg` (or `FI_MCP_RG_BIN`) and `ripwire` (`FI_MCP_RIPWIRE_BIN`) | `rg --version && command -v ripwire` |
| External substrates (for 12/12 green) | `main` clone or sibling branch installs + `:8090` + ACP binary | `curl -sf http://127.0.0.1:8090/health` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch fractal-intel-mcp --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git fractal-intel-mcp
   cd fractal-intel-mcp
   ```
2. Install Bun workspace deps (vendored `@fac/*` + root) and write `~/.local/bin/fractal-intel-mcp`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Verify CLI flags (do **not** start raw stdin without JSON-RPC frames):
   ```bash
   fractal-intel-mcp --version && fractal-intel-mcp --help
   ```
4. Smoke-test `initialize` + `tools/list` (`16` tools) over stdio JSON-RPC 2.0:
   ```bash
   printf '%s\n%s\n' \
     '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"smoke","version":"1"}}}' \
     '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' \
     | fractal-intel-mcp
   ```
5. Probe all 12 substrates via `tools/call` on `fi_substrate_health`:
   ```bash
   printf '%s\n' \
     '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"fi_substrate_health","arguments":{"deep_parity":false}}}' \
     | fractal-intel-mcp
   ```
6. Merge `./harnesses/<harness>/*.fragment.json` into your harness MCP config (see §11) — replace `$FRACTAL_HOME` with your absolute checkout path.

---

## §4 · Full Procedure (`A-1` .. `A-6`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `git` and `bun` installed.
- **ACTION:** Clone branch `fractal-intel-mcp` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[fractal-intel-mcp-bootstrap] COMPLETE.` and creates `~/.local/bin/fractal-intel-mcp`.
- **IF NOT:** Check `SYM-1` (missing `bun` or workspace `node_modules`).
- **PROVES:** Server wrapper and vendored `@fac/*` dependencies are ready.

### A-2 · Verify CLI Flags & FD-1 JSON-RPC Purity
- **PRECONDITION:** `A-1` complete.
- **ACTION:** Run `fractal-intel-mcp --version` and pipe `initialize` + `tools/list` into `fractal-intel-mcp`.
- **EXPECTED:** `--version` prints `fractal-intel-mcp 1.0.0` (exit `0`); piped output emits strictly valid JSON-RPC 2.0 lines on FD 1 with exactly `16` `fi_*` tool definitions and zero extra text.
- **IF NOT:** Check `SYM-2` (parse error `-32700` / stray stdout / fatal boot exit `1`).
- **PROVES:** Server obeys stdio JSON-RPC 2.0 framing (`AP-02`).

### A-3 · Run `fi_substrate_health` (12-Probe Positive Control)
- **PRECONDITION:** Any external sibling packages pointed via `FI_MCP_*` env vars (or installed via `main`).
- **ACTION:** Call `fi_substrate_health` with `{"deep_parity": false}` (or `{"deep_parity": true}` to bypass the 30 s cache and verify `golden_24` parity `<= 1e-9`).
- **EXPECTED:** `FiMcpEnvelope` with `ok: true`, `data.healthy: true`, `data.failed_substrates: []`, and `count > 0` across all 12 substrates (`sopk`, `acp`, `fac`, `fic`, `fasb`, `fisb`, `fta`, `fia`, `rg`, `ripwire`, `afmc_v2`, `fia_engine`).
- **IF NOT:** Check `SYM-3` (inspect `data.failed_substrates` and each `detail`).
- **PROVES:** Every downstream tool dependency passes a live `> 0` positive control.

### A-4 · Execute Synchronous In-Process / Fast Tools
- **PRECONDITION:** Target path falls inside `FI_MCP_ALLOWED_ROOTS` (colon-separated).
- **ACTION:** Call `fi_fac_query`, `fi_fac_eval`, `fi_fic_query`, `fi_fta_eval`, `fi_fia_solve`, `fi_rg_search`, or `fi_ripwire_blast`.
- **EXPECTED:** `FiMcpEnvelope` JSON (`schema: "antigravity.fractal-intel-mcp.v1"`) with `ok: true`, `error_token: null`, and `artifact_uris[]` (populated when payload exceeds `32,768 B`).
- **IF NOT:** Check `SYM-4` (`FI_MCP_ALLOWED_ROOTS` / `FI_MCP_YAML_FORBIDDEN` / `FI_MCP_INVALID_INPUT`).
- **PROVES:** Fast tools return grounded, YAML-free JSON within `20,000 ms`.

### A-5 · Launch & Poll Async Audit Jobs (`fi_fasb_audit` / `fi_fisb_audit` → `fi_job_status`)
- **PRECONDITION:** `fasb` / `fisb`, `:8090`, and ACP host healthy (`A-3`).
- **ACTION:** Call `fi_fasb_audit` or `fi_fisb_audit` with `target` (default `wait_ms: 5000`, `timeout_sec: 600`); if still running, poll `fi_job_status` with `{"run_id": "<id>", "include_bugs": true}`.
- **EXPECTED:** Returns early completion or `RUNNING` with `run_id` stored in `fractal_jobs.sqlite` WAL without blocking concurrent fast calls.
- **IF NOT:** Check `SYM-5` (`FI_MCP_RUN_NOT_FOUND`, `FI_MCP_TIMEOUT_EXCEEDED`, `FI_MCP_SPAWN_FAILED`).
- **PROVES:** Long audits run decoupled from stdio and survive polling cycles.

### A-6 · Wire Into Your Harness Manually
- **PRECONDITION:** Absolute install path known (`$PWD`).
- **ACTION:** Copy `./harnesses/<harness>/<fragment>` into the target harness config file (replacing `$FRACTAL_HOME` with `$PWD`) and confirm skills symlinked by `./bootstrap.sh --harness <harness>`.
- **EXPECTED:** Harness lists all 16 `fi_*` tools after reload.
- **IF NOT:** Check `SYM-6` (unexpanded `$FRACTAL_HOME` or missing wrapper env).
- **PROVES:** Agent harness communicates cleanly with `fractal-intel-mcp`.

---

## §5 · What You Should See (Source-Verified Output)

Output of `fractal-intel-mcp --help` (from `src/mcp_server.ts`):

```text
fractal-intel-mcp — Unified Fractal Intelligence MCP Server (v1.0.0)

USAGE:
  fractal-intel-mcp            Start stdio JSON-RPC 2.0 MCP server (16 fi_* tools)
  fractal-intel-mcp --help     Show this usage text and exit 0
  fractal-intel-mcp --version  Print server version and exit 0

ENV:
  FI_MCP_STATE_DIR             SQLite WAL state directory (fractal_jobs.sqlite; legacy alias runs.sqlite)
  FI_MCP_JOBS_DB_NAME          SQLite WAL job registry filename (default: fractal_jobs.sqlite; legacy alias: runs.sqlite)
  FI_MCP_ALLOWED_ROOTS         Colon-separated allowed filesystem roots
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `fractal-intel-mcp: command not found` or fatal boot exit `1` | Install `bun`, run `bun install` in `vendor/fractal-architecture-core/{fac-ts,fac-effect,brain-core}` and `.`, check stderr for boot errors. |
| `SYM-2` | JSON-RPC `-32700 Invalid JSON` or `-32601 Method not found` | Send newline-delimited RFC 8259 JSON objects with `initialize`, `tools/list`, `tools/call`, or `ping`. |
| `SYM-3` | `fi_substrate_health` returns `failed_substrates` non-empty | For standalone clones, install sibling branches (or `main`) and set the matching `FI_MCP_*_BIN`/`FI_MCP_*_DIR` env vars; start `:8090` for `sopk`. |
| `SYM-4` | `FI_MCP_YAML_FORBIDDEN`, `FI_MCP_PATH_NOT_FOUND`, or `FI_MCP_INVALID_INPUT` | Remove `.yaml`/`.yml`/`.jesl.md` artifacts or YAML frontmatter, check `FI_MCP_ALLOWED_ROOTS`, and match each tool's strict `additionalProperties: false` schema. |
| `SYM-5` | `FI_MCP_TIMEOUT_EXCEEDED`, `FI_MCP_RUN_NOT_FOUND`, or `FI_MCP_SQLITE_*` | Inspect `fractal_jobs.sqlite` under `FI_MCP_STATE_DIR`, raise `timeout_sec` (max `1800`) if needed, or delete corrupt WAL only after stopping the server. |
| `SYM-6` | Harness shows `0` `fi_*` tools after `./bootstrap.sh --harness <name>` | Merge `./harnesses/<name>/*fragment*` manually with literal absolute paths (no unexpanded `$FRACTAL_HOME`) and reload the harness. |
| `SYM-7` | `FI_MCP_RG_UNAVAILABLE` / `FI_MCP_RIPWIRE_UNAVAILABLE` / `FI_MCP_ACP_UNAVAILABLE` | Install the missing binary or set `FI_MCP_RG_BIN` / `FI_MCP_RIPWIRE_BIN` / `FI_MCP_ACP_BIN`. |
| `SYM-8` | `FI_MCP_FAC_CARD_NOT_FOUND` / `FI_MCP_CANON_CARD_NOT_FOUND` / `FI_MCP_PROJECT_NOT_FOUND` | Confirm `FI_MCP_FAC_ROOT`, `FI_MCP_AU_DIR`, and `FI_MCP_SEMANTICA_DIR` point to the bundled dirs. |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Send `SIGTERM`/`SIGINT` or close stdin; `mcp_server.ts` calls `runtime.shutdown()` (PGID reap with `3,000 ms` SIGKILL grace) and disposes `ManagedRuntime` cleanly before exiting `0`.
- **Rollback:**
  ```bash
  rm -f ~/.local/bin/fractal-intel-mcp && rm -rf ./node_modules ./vendor/fractal-architecture-core/*/node_modules ./state
  ```
  Remove the `"fractal-intel"` entry from your harness MCP config file.
- **Resume:** Restart `fractal-intel-mcp`; previously logged async job IDs remain queryable in `$FI_MCP_STATE_DIR/fractal_jobs.sqlite` via `fi_job_status`.

---

## §8 · The Second Run & Incremental Use

- Override `FI_MCP_JOBS_DB_NAME` only with a clean basename matching `[A-Za-z0-9][A-Za-z0-9._-]{0,127}\.sqlite` (no `..`).
- Pass `deep_parity: false` on routine checks to reuse the `30,000 ms` health cache; use `deep_parity: true` after upgrades.
- Read spilled payloads from the `artifact_uris[]` path whenever inline output exceeds `32,768 B`.

---

## §9 · Limits & Source-Verified Boundaries

- **Only `fractal-architecture-core` is vendored on this branch:** Full 12/12 `fi_substrate_health` requires sibling installs of `fasb-cli`, `fisb-cli`, `jesl-v3-kernel`, `fia-fta-core`, `fic-runtime-v2`, `afmc-v2`, `fia-engine`, plus `:8090`, `acp`, `rg`, and `ripwire` (or clone [`main`](https://github.com/leviathan-devops/fractal-intelligence)).
- **`bootstrap.sh` does NOT auto-merge MCP JSON configs:** Despite wording inside `harnesses/antigravity/README.md` and `harnesses/omp/README.md`, standalone `bootstrap.sh` only symlinks `skills/*` and writes `~/.local/bin/fractal-intel-mcp`.
- **Strict schema (`additionalProperties: false`):** Extra undocumented arguments fail validation.
- **Strict FD-1 isolation:** Never emit debug logs to stdout; diagnostics go to stderr.
- **YAML firewall:** `.yaml`/`.yml`/`.jesl.md` paths and YAML frontmatter trigger `FI_MCP_YAML_FORBIDDEN` (only `fi_rg_search` with `flag_yaml: true` exempts match reporting fields).

---

## §10 · Traps a Stranger Gets Wrong

1. **Expecting `bootstrap.sh --harness antigravity` to edit `mcp_config.json`:** It does not — merge the fragment manually.
2. **Leaving literal `"$FRACTAL_HOME"` inside JSON MCP configs:** JSON does not expand shell variables; substitute the absolute path.
3. **Treating `isError: false` from `tools/call` without checking `data.healthy`:** Always parse the envelope JSON (`ok`, `error_token`, `data.healthy`, `data.failed_substrates`).
4. **Assuming `fi_fasb_audit` finishes synchronously:** After `wait_ms` (default `5000 ms`), it returns `RUNNING` + `run_id`; poll `fi_job_status`.

---

## §11 · Complete 16-Tool, Asset, Env & Harness Reference

### All 16 `fi_*` MCP Tools (`src/contracts.ts`)

| Tool | Required Args | Purpose |
|---|---|---|
| `fi_fasb_audit` | `target` | Async FASB audit via WAL (`wait_ms` default `5000`, `timeout_sec` default `600`) |
| `fi_fasb_triage` | `target` | FASB Stage-0 + Stage-1 `:8090` SOPK triage |
| `fi_fasb_blast` | `audit_dir` | `fasb blast` (default) or `inspect` over completed audit dir |
| `fi_fisb_audit` | `target` | Async FISB audit via WAL (`dogfood_proof_score` optional `[0,1]`) |
| `fi_fisb_triage` | `target` | FISB Stage-0 + Stage-1 `:8090` + AU triage |
| `fi_fisb_drift` | `project` | Semantica `SEALED` decision drift audit (read-only) |
| `fi_fisb_seal_check` | `project`, `candidate_json` | Anti-slop grounding gate over candidate decision JSON |
| `fi_job_status` | `run_id` | Poll async job status, PID liveness, verdict, bugs, log tail |
| `fi_fac_query` | `mode` (`list`/`card`/`archetypes`/`parity`) | Query FAC cards, BM-TCA manifest, or `golden_24` parity |
| `fi_fac_eval` | `op`, `payload` | Zero-LLM `bmtca` / `matrix` / `dag_blast` / `mpse_validate` |
| `fi_fic_query` | `corpus` (`fic`/`jesl`/`mpse`/`conduit`/`all`) | Read-only AU canon + L1 conduit search/retrieval |
| `fi_fta_eval` | `op`, `input_json` | `jesl-v3-kernel` `validate` / `fta-eval` / `diagnose` / `replay` |
| `fi_fia_solve` | `op`, `payload` | `fia-fta-core` `tensor-check` / `matrix-eval` / `viterbi-solve` / `cauchy-solve` / `anti-lobotomy` |
| `fi_rg_search` | `pattern`, `path` | NUL-safe `rg --json --fixed-strings` + optional `quote_sha256` + `flag_yaml` |
| `fi_ripwire_blast` | `repo`, `symbol`, `mode` | AST `find` / `callers` / `impact` / `explore` + FcpDag H1..H3 blast |
| `fi_substrate_health` | *(optional `deep_parity`)* | Live `> 0` health probe across all 12 substrates (`30 s` cache) |

### Key Environment Variables (`resolveFiMcpPaths`)

`FI_MCP_STATE_DIR` · `FI_MCP_JOBS_DB_NAME` · `FI_MCP_ALLOWED_ROOTS` · `FI_WORKSPACE_ROOT` · `FI_MCP_FAC_ROOT` · `FI_MCP_AU_DIR` · `FI_MCP_SEMANTICA_DIR` · `FI_MCP_SOPK_URL` / `PARAGON_SYSTEMONE_URL` · `FI_MCP_FASB_BIN` · `FI_MCP_FISB_BIN` · `FI_MCP_JESL_CLI` · `FI_MCP_FIA_CORE_SRC` · `FI_MCP_FIC_RUNTIME_DIR` · `FI_MCP_AFMC_V2_DIR` · `FI_MCP_AFMC_V2_BIN` · `FI_MCP_FIA_ENGINE_DIR` · `FI_MCP_FIA_ENGINE_BIN` · `FI_MCP_FIA_FTA_CORE_BIN` · `FI_MCP_RG_BIN` · `FI_MCP_RIPWIRE_BIN` · `FI_MCP_ACP_BIN` · `FI_MCP_PYTHON_BIN` · `FI_MCP_BUN_BIN`

### 5-Harness Manual MCP Fragment Targets

| Harness | Fragment in `./harnesses/` | Target Config |
|---|---|---|
| Antigravity | `antigravity/mcp_config.fragment.json` | `~/.gemini/config/mcp_config.json` (+ `GEMINI.snippet.md` → `GEMINI.md`) |
| OMP | `omp/mcp.fragment.json` | `~/.omp/agent/mcp.json` |
| OpenCode | `opencode/opencode.local.fragment.json` / `mcp-hub-backends.fragment.json` | OpenCode MCP config |
| DSH | `dsh/dsh-mcp-patch.fragment.json` | DSH MCP config |
| MiMoCode | `mimocode/mimocode.fragment.jsonc` | MiMoCode config |

### Verification Checklist

- [ ] `fractal-intel-mcp --version` prints `fractal-intel-mcp 1.0.0` (exit `0`).
- [ ] `tools/list` returns exactly `16` `fi_*` tools with zero stray stdout bytes.
- [ ] `fi_substrate_health` returns `healthy: true`, `failed_substrates: []` (with all 12 substrates wired).

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `bash -n ./bootstrap.sh` (exit `0`); verified all 16 tool definitions, `resolveFiMcpPaths()`, `SubstrateHealthMonitor`, `output_firewall.ts`, error tokens, and `mcp_server.ts` CLI flags directly from source.
- **Not run in clean worktree:** Live `tools/list` / `fi_substrate_health` (requires `bun install` + external sibling packages for 12/12 green).
- **Source-verified findings:** Flagged mismatch between `harnesses/{antigravity,omp}/README.md` auto-merge claims and actual standalone `bootstrap.sh`, and documented vendoring boundary (`fractal-architecture-core` only).

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine)
