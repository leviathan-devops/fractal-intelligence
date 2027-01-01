# `fractal-architecture-core` — Operator Manual

**Machinery:** `fractal-architecture-core` (`@fac/core`, `@fac/effect`, `@fac/brain-core`, `fac-core` Py, `fac-ctl`)
**Branch / Release:** `fractal-architecture-core` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `3c639b588ee9c6b231151fa31c845d35cdab2403`
**Operator Job:** Validate the frozen `[N, P=4, D=6]` BM-TCA math kernel, verify TS/Effect/Python parity, validate pure JSON+MD MPSE cards, audit anti-lobotomy AST rules, and compute DAG blast radius from a cold standalone checkout.

- **WHY** it is designed this way: [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md) · [`./BUILD_REPORT.md`](./BUILD_REPORT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 0 (Base)    │
│  fractal-architecture-core       │
└────────────────┬─────────────────┘
                 │ exports SDK +
                 │ @fac/brain-core
                 ▼
┌──────────────────────────────────┐
│ fac-ts · fac-effect · fac-py     │
│ brain-core · dataset · fac-ctl   │
└────────────────┬─────────────────┘
                 │ consumed by
                 ▼
┌──────────────────────────────────┐
│ fia-fta-core · jesl · afmc · fic │
│ fasb · fisb · fia-engine · mcp   │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Produce deterministic `0`/`1`/`2` gate receipts for BM-TCA matching, tri-runtime parity (`fac-py` vs `fac-ts` vs `fac-effect`), MPSE card schema checks, anti-lobotomy AST audits, and Kahn DAG blast propagation.

**Use this branch when:**
- Running `fac-ctl` or `python3 -m fac_core` standalone with zero dependency on `main`.
- Checking numerical drift (`< eps`, default `1e-6`) across Python, TypeScript, and Effect-TS.
- Validating pure `.json` + `.md` MPSE card directories (`YAML_FORBIDDEN` + `G1..G5`).
- Consuming `@fac/core`, `@fac/effect`, `@fac/brain-core`, or `fac-core` inside downstream services.

**Do NOT use this branch when:**
- Auditing a full repo with ACP shards and `:8090` judges (use [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) or [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli)).
- Executing JESL workflow JSON documents (use [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel)).
- Compiling `<1 KB` AFMC boot conduits (use [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2)).
- Running the 16-tool MCP server (use [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)).

**Operational limits (summary — full list in §9):** No standalone CLI binary is installed into `~/.local/bin` by `./bootstrap.sh`; run `./cli/fac-ctl` or `.venv/bin/python -m fac_core`. `brain-core` semantic gates require a reachable System One endpoint (`:8090`) and ACP config when invoked outside pure math checks.

---

## §2 · Before You Start

Verify every prerequisite before running Step 1:

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Python | `python3` >= 3.11 + `venv` | `python3 --version` |
| Bun | `bun` >= 1.2 (for `fac-ts`, `fac-effect`, `brain-core`, `fac-ctl parity`) | `bun --version` |
| Disk | Writable repo checkout + `~/.local/bin` | `test -w . && test -w "${HOME}"` |
| Optional `:8090` | Needed only for `@fac/brain-core` semantic gate / SOPK filter | `curl -sf http://127.0.0.1:8090/health` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch fractal-architecture-core --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git \
     fractal-architecture-core
   cd fractal-architecture-core
   ```
2. Install TS (`fac-ts`, `fac-effect`, `brain-core`) and Python (`fac-py`) deps, and optionally symlink skills:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Run the Python SDK health check (expected `ok: true`, `archetype_count: 16`, `total_params: 272`):
   ```bash
   ./.venv/bin/python -m fac_core health
   ```
4. Run tri-runtime parity across Python, TypeScript, and Effect-TS:
   ```bash
   python3 ./cli/fac-ctl parity --fixtures ./fixtures/golden_24.json
   ```
5. Validate the bundled MPSE/FAC cards directory:
   ```bash
   ./.venv/bin/python -m fac_core validate-mpse ./cards
   ```
6. Inspect the exit code (`0` = pass, `1` = drift/retry, `2` = hard deny/error).

---

## §4 · Full Procedure (`A-1` .. `A-7`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `git`, `python3`, and `bun` on `PATH` (pass `--skip-deps` to skip installs).
- **ACTION:** Run `git clone --branch fractal-architecture-core --single-branch https://github.com/leviathan-devops/fractal-intelligence.git fractal-architecture-core && cd fractal-architecture-core && ./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[fractal-architecture-core-bootstrap] COMPLETE.`, creates `.venv/`, installs `fac-ts`, `fac-effect`, `brain-core`, and editable `fac-py`.
- **IF NOT:** Check `SYM-1` (missing `bun`) or `SYM-2` (silent `pip` failure behind `|| true`).
- **PROVES:** Local TS and Python runtimes are wired with zero dependency on `main`.

### A-2 · Verify Dataset Integrity & `4x6` Tensor Contract
- **PRECONDITION:** `A-1` complete (or `PYTHONPATH=./fac-py/src` set).
- **ACTION:** Run `./.venv/bin/python -m fac_core health` (or `PYTHONPATH=./fac-py/src python3 -m fac_core health`).
- **EXPECTED:** Single-line JSON containing `"ok": true`, `"archetype_count": 16`, `"total_params": 272`, `"dataset_sha256": "2f1b99f92ba2acdb"`, `"tensor_shape": [4, 6]`, exit `0`.
- **IF NOT:** Check `SYM-3` (`FAC_DATASET_SHA_MISMATCH` / `FAC_WEIGHTS_CORRUPT`).
- **PROVES:** Frozen BM-TCA archetypes and weights match their canonical SHA-256.

### A-3 · Run Tri-Runtime Parity (`fac-py` / `fac-ts` / `fac-effect`)
- **PRECONDITION:** `bun` installed, `fac-ts` and `fac-effect` `node_modules` populated via `A-1`.
- **ACTION:** Run `python3 ./cli/fac-ctl parity --fixtures ./fixtures/golden_24.json --eps 1e-6`.
- **EXPECTED:** JSON report with `"ok": true`, `"command": "parity"`, `"failures": []`, and `max_overall_delta < 1e-6`, exit `0`.
- **IF NOT:** Check `SYM-1` (`BUN_UNAVAILABLE`), `SYM-4` (`PARITY_RUNTIME_ERROR`), or `SYM-5` (exit `1` drift).
- **PROVES:** Python, pure TS, and Effect-TS agree numerically on every golden fixture.

### A-4 · Score a `4x6` Feature Bundle (`match`)
- **PRECONDITION:** Input JSON file containing `values` (4×6 matrix) or `plane_tensor.values`, plus optional `valid_mask`, `proof_class`, `hard_vetoes`, `risk_threshold`, `semantic_score`.
- **ACTION:** Run `python3 ./cli/fac-ctl match <input.json>`.
- **EXPECTED:** JSON with `"command": "match"`, `"decision"`, and `"match"`. Exit `0` for `ALLOW`, `1` for `RETRY`/`ESCALATE`, `2` for `HARD_DENY` or schema/SHA error.
- **IF NOT:** Check `SYM-3` or `SYM-6` (`SCHEMA_MISMATCH` / `HARD_DENY`).
- **PROVES:** Input bundle passes or fails closed against the 272-param BM-TCA matcher and DecisionMatrix.

### A-5 · Validate MPSE Card Directory (`validate-mpse`)
- **PRECONDITION:** Target directory contains pure `.json` + `.md` card pairs (zero `.yaml`/`.yml`, zero YAML frontmatter).
- **ACTION:** Run `python3 ./cli/fac-ctl validate-mpse <dir_path>` (or `./.venv/bin/python -m fac_core validate-mpse <dir_path>`).
- **EXPECTED:** JSON with `"ok": true`, `"command": "validate-mpse"`, exit `0`.
- **IF NOT:** Check `SYM-7` (`YAML_FORBIDDEN` / G1..G5 failure, exit `2`).
- **PROVES:** Card corpus obeys pure RFC 8259 JSON + pure Markdown and G1..G5.

### A-6 · Run Anti-Lobotomy AST Audit (`audit-ast`)
- **PRECONDITION:** Readable Python or TypeScript file or directory.
- **ACTION:** Run `python3 ./cli/fac-ctl audit-ast <target_path>`.
- **EXPECTED:** JSON with `"ok": true`, `"command": "audit-ast"`, exit `0`.
- **IF NOT:** Check `SYM-8` (`FAC_TS_AST_FAILED` / anti-lobotomy findings, exit `2`).
- **PROVES:** Audited source contains no constant-return, tautological, or guard-deletion defects.

### A-7 · Compute Kahn DAG Topological Order & Blast Radius (`blast`)
- **PRECONDITION:** DAG JSON with `nodes` (`string[]`), `edges` (`{source,target}[]` or `[src,dst][]`), `seeds` (`string[]`), optional `entrypoints`, `max_hops` (default `3`).
- **ACTION:** Run `python3 ./cli/fac-ctl blast <dag.json>`.
- **EXPECTED:** JSON with `"ok": true`, `topological_order`, `h1`, `h2`, `h3`, and `orphan_nodes`, exit `0`.
- **IF NOT:** Check `SYM-9` (`FAC_DAG_CYCLE`, exit `2`).
- **PROVES:** Dependency graph is acyclic and H1/H2/H3 blast hops are computed deterministically.

---

## §5 · What You Should See (Verified Cold-Start Output)

Running `PYTHONPATH=./fac-py/src python3 -m fac_core health`:

```json
{"ok": true, "archetypes_path": "<repo>/dataset/fac_archetypes.json", "weights_path": "<repo>/dataset/fac_matcher_bmtca.json", "archetype_count": 16, "total_params": 272, "dataset_sha256": "2f1b99f92ba2acdb", "tensor_shape": [4, 6], "max_risk": 0.466174}
```

Running `python3 ./cli/fac-ctl --help`:

```text
usage: fac-ctl [-h] {parity,match,validate-mpse,audit-ast,blast} ...

Fractal Architecture Core (FAC v1.0) CLI

positional arguments:
  {parity,match,validate-mpse,audit-ast,blast}
    parity              Run cross-runtime tri-parity across fac-py, fac-ts,
                        and fac-effect
    match               Run 272-param BM-TCA + DecisionMatrix gate on a JSON
                        feature bundle
    validate-mpse       Validate MPSE .md cards against G1..G5
    audit-ast           Run anti-lobotomy AST audit on Python/TS files
    blast               Run Kahn DAG sort + 1/2/3-hop blast propagation
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `BUN_UNAVAILABLE: bun executable not found` | Install `bun` into `PATH` or `~/.bun/bin/bun`, then rerun `A-3`. |
| `SYM-2` | `ModuleNotFoundError: fac_core` after `./bootstrap.sh` (`pip` uses `\|\| true`) | Run `./.venv/bin/pip install --no-build-isolation --no-deps -e ./fac-py` without `\|\| true` and verify `A-2`. |
| `SYM-3` | `FAC_DATASET_SHA_MISMATCH` or `FAC_WEIGHTS_CORRUPT` (exit `2`) | Restore `./dataset/` from git (`git checkout -- dataset/`) and rerun `A-2`. Do not patch SHA pins manually. |
| `SYM-4` | `PARITY_RUNTIME_ERROR` from `fac-ctl parity` (exit `2`) | Run `cd fac-ts && bun install` and `cd ../fac-effect && bun install`; inspect stderr printed inside `message`. |
| `SYM-5` | `fac-ctl parity` exits `1` with non-empty `failures` | Compare `max_py_ts_delta`, `max_py_effect_delta`, `max_ts_effect_delta`; roll back the offending package edit and re-check `A-3`. |
| `SYM-6` | `fac-ctl match` exits `2` (`HARD_DENY` or `SCHEMA_MISMATCH`) | Inspect `decision.codes` and `decision.reason`. Fix invalid `proof_class`, unknown veto token, `NaN`, or resolve the triggered veto. |
| `SYM-7` | `validate-mpse` exits `2` (`YAML_FORBIDDEN` or G1..G5 error) | Remove `.yaml`/`.yml` files and YAML frontmatter; pair every `.md` card with its companion `.json` file and rerun `A-5`. |
| `SYM-8` | `audit-ast` exits `2` (`FAC_TS_AST_FAILED` / findings) | Inspect JSON findings (`file`, `line`, `rule_id`); fix the reported defect or syntax error and rerun `A-6`. |
| `SYM-9` | `FAC_DAG_CYCLE` from `fac-ctl blast` (exit `2`) | Break the cycle listed in `detail` in your DAG JSON and rerun `A-7`. |
| `SYM-10` | `DEGENERATE_AXIS_VARIANCE` or `UNANCHORED_FACTOR_GRAPH` | Ensure each required axis has variance `> 0` and every Cauchy connected component has at least one anchor factor. |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Press `Ctrl+C` during any `fac-ctl` or `fac_core` command. All subcommands are stateless read/compute passes (temporary parity runner scripts live in `tempfile.TemporaryDirectory` and auto-delete).
- **Rollback:** This branch installs only `./.venv/` and `*/node_modules/`, plus optional symlinks inside your harness skill directory (`~/.gemini/config/skills`, `~/.agents/skills`, `~/.config/mimocode/skills`, or `~/.dsh/skills`). Remove them cleanly:
  ```bash
  rm -rf ./.venv ./fac-ts/node_modules ./fac-effect/node_modules ./brain-core/node_modules ./state
  ```
  Reset modified dataset/source files with `git checkout -- .`.
- **Resume:** Rerun `./cli/fac-ctl` or `./.venv/bin/python -m fac_core` directly; no daemon or SQLite ledger lock exists for base SDK commands.

---

## §8 · The Second Run & Incremental Use

- Skip reinstalls after first bootstrap: `./bootstrap.sh --skip-deps --harness <name>`.
- Override datasets without editing `./dataset/`: pass `--archetypes <path> --weights <path>` to `fac-ctl parity` or `fac-ctl match`.
- Run `bun run check` / `tsc --noEmit` inside `fac-ts/`, `fac-effect/`, or `brain-core/` after local edits.
- Tune BM-TCA calibration via `scripts/calibrate_bmtca.py` only when validating paired improvements against `./fixtures/golden_24.json`.

---

## §9 · Limits & Source-Verified Boundaries

- **No CLI wrapper in `~/.local/bin`:** `./bootstrap.sh` prints `(Library package — no standalone CLI binary required)` and writes zero wrappers. Invoke `python3 ./cli/fac-ctl` or `./.venv/bin/python -m fac_core`.
- **Silent `pip` errors in `bootstrap.sh`:** `bootstrap.sh` appends `|| true` to `pip install`, so it prints `COMPLETE.` even if editable install fails. Always verify with `A-2`.
- **`bootstrap.sh` does not edit harness config files:** `harnesses/<name>/` holds snippets and `env.example` only; merge rules manually.
- **No YAML support:** Pure RFC 8259 JSON + pure Markdown only (`YAML_FORBIDDEN`).
- **Frozen `4x6` schema:** `FAC_PLANES` (4 planes) × `FAC_FEATURES_PER_PLANE` (6 features) and `HARD_VETO_CODES` (12 codes) are locked.
- **Optional `:8090` dependency for `@fac/brain-core`:** Pure math exports (`@fac/core`, `@fac/effect`, `fac-py`) run 100% offline. `@fac/brain-core` semantic gates (`semantic_arch_gate.ts`, `stage1_sopk_filter.ts`) and `aether_acp_harness.ts` require a live System One server (`AGY_SYSTEMONE_URL`, default `http://127.0.0.1:8090`) and ACP model config (`AETHER_MODEL` / `FAC_AETHER_MODEL`).

---

## §10 · Traps a Stranger Gets Wrong

1. **Passing `NaN` in DecisionMatrix inputs:** Rejected with `SCHEMA_MISMATCH`; encode `-Infinity` / `Infinity` as JSON strings `"-Infinity"` / `"Infinity"`.
2. **Expecting `fac-ctl` on `PATH`:** Run `python3 ./cli/fac-ctl ...` from the repo root (or add `./cli` to `PATH`).
3. **Mixing `fac-ts` relative imports with `fac-effect`:** Always install `fac-ts` before running `fac-effect` (`link:../fac-ts`).
4. **Assuming `validate-mpse` accepts YAML frontmatter:** Any `---` frontmatter block triggers `YAML_FORBIDDEN` (exit `2`).
5. **Passing `python3 -m fac_core` with no subcommand:** Defaults to `health` (exit `0`), which masks a typo if you intended `validate-mpse`. Always pass the explicit subcommand.

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `cli/fac-ctl` | Tri-parity, `match`, `validate-mpse`, `audit-ast`, and `blast` CLI |
| `fac-ts/` | Pure zero-dep TS/Bun SDK (`@fac/core`): `tensor`, `cauchy`, `decision_matrix`, `fcp_dag`, `bmtca_matcher`, `mpse_validator` |
| `fac-effect/` | Effect-TS 3.22 layers & services (`@fac/effect`) |
| `fac-py/` | Python SDK (`fac-core`): `tensor`, `solvers`, `decision_matrix`, `fcp_dag`, `bmtca_matcher`, `mpse_validator`, `anti_lobotomy`, `stream_watchdog` |
| `brain-core/` | `@fac/brain-core`: NDJSON protocol, idle watchdog, async SQLite lock, ACP harness, 3-chokepoint JESL output firewall, SOPK filter, AST extractor, semantic arch gate |
| `dataset/` | Frozen `fac_archetypes.json` + `fac_matcher_bmtca.json` (16 archetypes, 272 params) |
| `cards/` & `fixtures/` & `schemas/` | FAC axiom cards, `golden_24.json`, JSON schemas |
| `scripts/` | `calibrate_bmtca.py` |
| `brains/ars-umbris/` | `Fractal_Architecture_Stack`, `MPSE` |
| `brains/semantica/` | `fractal-intelligence-architecture`, `fractal-intelligence-core` |
| `brains/codebase-graphs/fractal-architecture-core/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `fractal-consciousness`, `mpse-card-writing`, `mpse-pbt-kernel`, `arsumbris`, `semantica-context` |
| `harnesses/` | Rules snippets & `env.example` for `antigravity`, `opencode`, `omp`, `dsh`, `mimocode` |
| `reports/`, `testing/`, `boilerplate/`, `visual/`, `context_management/` | Audited ship-package artifacts & receipts |

### CLI Verbs & Exit Codes

| Command | Verbs / Flags | Exit Codes |
|---|---|---|
| `python3 ./cli/fac-ctl` | `parity --fixtures <json> [--archetypes <p>] [--weights <p>] [--eps 1e-6]` · `match <input.json> [--archetypes <p>] [--weights <p>]` · `validate-mpse <dir>` · `audit-ast <target>` · `blast <dag.json>` | `0` ALLOW/pass · `1` drift/RETRY/ESCALATE · `2` HARD_DENY/error |
| `python3 -m fac_core` | `health` · `validate-mpse <dir>` | `0` pass · `2` fail |

### Key Environment Variables (`@fac/brain-core`)

`AGY_SYSTEMONE_URL` · `AETHER_MODEL` · `FAC_AETHER_MODEL` · `AETHER_ACP_EFFORT` · `FASB_AETHER_MODEL` · `FASB_ACP_EFFORT` · `FISB_AETHER_MODEL` · `FISB_ACP_EFFORT` · `OPENCODE_CONFIG_PATH`

### Frozen `PROOF_CLASSES` & `HARD_VETO_CODES`

- `PROOF_CLASSES` (`4`): `RUNTIME_PROVEN`, `EXERCISED_EMPTY`, `TEST_PROVEN_ONLY`, `BROKEN`
- `HARD_VETO_CODES` (`12`, map to `-Infinity` `HARD_DENY`): `EXERCISED_EMPTY`, `TEST_PROVEN_ONLY`, `ROW_AS_PROOF`, `SELF_MIRROR_THEATER`, `LOCK18_OVERHEAD_BREACH`, `HOOK_CWD_DEFECT`, `REPORT_GATE_FAIL`, `UNTESTED_INFLUENCE_H1`, `SCHEMA_MISMATCH`, `POSITIVE_CONTROL_ZERO`, `DEGENERATE_AXIS_VARIANCE`, `UNANCHORED_FACTOR_GRAPH`

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 5 bundled skills:
   - `antigravity` → `~/.gemini/config/skills/`
   - `mimocode` → `~/.config/mimocode/skills/`
   - `dsh` → `~/.dsh/skills/`
   - `opencode` / `omp` → `~/.agents/skills/`
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into your harness rules and source `./harnesses/<harness>/env.example` (setting `FRACTAL_HOME="$PWD"`).
3. Inspect bundled brains offline under `./brains/ars-umbris/`, `./brains/semantica/`, `./brains/codebase-graphs/fractal-architecture-core/`, and `./brains/build-logs/`.

### Verification Checklist

- [ ] `python3 -m fac_core health` returns `"ok": true`, `archetype_count: 16`, `total_params: 272`.
- [ ] `python3 ./cli/fac-ctl parity --fixtures ./fixtures/golden_24.json` exits `0` with `failures: []`.
- [ ] `python3 ./cli/fac-ctl validate-mpse ./cards` exits `0`.

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `PYTHONPATH=./fac-py/src python3 -m fac_core health` (exit `0`, `dataset_sha256: "2f1b99f92ba2acdb"`), `python3 ./cli/fac-ctl --help` (exit `0`), `bash -n ./bootstrap.sh` (exit `0`).
- **Not run in clean worktree:** `fac-ctl parity` (requires `bun install` in `fac-ts/` and `fac-effect/`).
- **Source-verified findings:** Documented that `bootstrap.sh` writes no `~/.local/bin` wrapper, uses `|| true` on `pip install`, and does not auto-merge harness config files.

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Next / Related Branches:** [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
