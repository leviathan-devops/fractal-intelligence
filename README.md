# `fia-fta-core` — Operator Manual

**Machinery:** `fia-fta-core` (`v0.1.0`, Python 3.12 FTA/FIA math kernel & anti-lobotomy AST auditor)
**Branch / Release:** `fia-fta-core` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `c6c0c29dfa142e5065c1e4f3c44168cb95a9f268`
**Operator Job:** Execute deterministic tensor-variance checks, `-Infinity` DecisionMatrix gates, 2-best Viterbi solves, Cauchy factor-graph solves, Python anti-lobotomy audits, and (with `jesl-v3-kernel` wired) `jesl-eval` bridge calls from a cold standalone checkout.

- **WHY** it is designed this way: [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md) · [`./BUILD_REPORT.md`](./BUILD_REPORT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 1 (Math)    │
│  fia-fta-core (Python 3.12)      │
└────────────────┬─────────────────┘
                 │ composes vendored
                 ▼
┌──────────────────────────────────┐
│ vendor/fractal-architecture-core │
│ (fac-py SDK, offline)            │
└────────────────┬─────────────────┘
                 │ 6 CLI verbs
                 ▼
┌──────────────────────────────────┐
│ tensor-check · matrix-eval       │
│ viterbi-solve · cauchy-solve     │
│ anti-lobotomy · jesl-eval*       │
└──────────────────────────────────┘
  *needs external jesl-v3-kernel
```

---

## §1 · What This Is For

**One outcome:** Emit strict RFC 8259 JSON receipts (`schema: "fia_fta_core.cli_receipt.v1"` or `"fia.tensor_check_output.v1"`) with fail-closed exit `0` / `2` verdicts across 6 mathematical and integrity subcommands.

**Use this branch when:**
- Running standalone Python FTA/FIA math solvers (`tensor-check`, `matrix-eval`, `viterbi-solve`, `cauchy-solve`).
- Auditing Python files or unified diffs for constant returns, guard deletions, tautological assertions, or untested influence (`anti-lobotomy`).
- Backing [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) `parity-check` via `~/.local/bin/fia-fta-core`.

**Do NOT use this branch when:**
- You need TypeScript/Effect-TS parity or `@fac/brain-core` (use [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core)).
- You need stateful multi-turn WAL planning sessions (use [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine)).
- You need the full JESL workflow runtime without installing another branch (use [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) or `main`).

**Operational limits (summary — full list in §9):** Five of six verbs run 100% offline with zero external repos. `jesl-eval` calls `bun run <jesl-v3-kernel>/cli/main.ts fta-eval -`, and `jesl-v3-kernel` is **not** vendored on this standalone branch; set `JESL_V3_CLI_PATH` or clone `jesl-v3-kernel` / `main`.

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Python | `python3` >= 3.12 + `venv` | `python3 --version` |
| Writable paths | Repo dir + `~/.local/bin` | `test -w . && mkdir -p ~/.local/bin` |
| Only for `jesl-eval` | `bun` >= 1.2 + `jesl-v3-kernel/cli/main.ts` | `command -v bun && test -f "${JESL_V3_CLI_PATH}"` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch fia-fta-core --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git fia-fta-core
   cd fia-fta-core
   ```
2. Bootstrap `.venv`, editable `fac-core` + `fia-fta-core`, and `~/.local/bin/fia-fta-core`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Confirm the CLI works:
   ```bash
   fia-fta-core --help
   ```
4. Run an offline Cauchy factor-graph solve over stdin:
   ```bash
   fia-fta-core cauchy-solve - <<'JSON'
   {"node_count":3,"anchors":[{"node":0,"target":1.0,"weight":10.0}],
    "edges":[{"i":0,"j":1,"delta":2.0,"weight":5.0},
             {"i":1,"j":2,"delta":1.0,"weight":5.0}]}
   JSON
   ```
5. Check exit code (`0` = valid/ALLOW, `2` = HARD_DENY/veto/error).

---

## §4 · Full Procedure (`A-1` .. `A-7`)

### A-1 · Clone and Install Standalone Wrapper
- **PRECONDITION:** Python >= 3.12 with `venv` installed.
- **ACTION:** Clone branch `fia-fta-core` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[fia-fta-core-bootstrap] COMPLETE.` and creates executable `~/.local/bin/fia-fta-core` pointing at `.venv/bin/fia-fta-core`.
- **IF NOT:** Check `SYM-1` (missing module after silent `pip || true`) or `SYM-2` (`~/.local/bin` not on `PATH`).
- **PROVES:** `fia-fta-core` runs from any foreign working directory with vendored `fac-py`.

### A-2 · Check Axis Variance (`tensor-check`)
- **PRECONDITION:** JSON file or stdin (`-`) containing `axes`, `scales`, `cells` (or wrapped under `tensor`), optional `required_spread_axes`, `eps`.
- **ACTION:** Run `fia-fta-core tensor-check <input.json|->`.
- **EXPECTED:** JSON with `"schema": "fia.tensor_check_output.v1"`, `"ok": true`, and per-axis `valid_count`, `total_count`, `mean`, `variance`, exit `0`.
- **IF NOT:** Check `SYM-3` (`DEGENERATE_AXIS_VARIANCE`, exit `2`).
- **PROVES:** Evidence tensor masks missing cells cleanly and contains non-degenerate spread.

### A-3 · Evaluate `-Infinity` DecisionMatrix (`matrix-eval`)
- **PRECONDITION:** JSON payload with `tensor`, `proof_class`, optional `hard_vetoes`, `semantic_score`, `semantic_floor`, `deny_ceiling`.
- **ACTION:** Run `fia-fta-core matrix-eval <input.json|->`.
- **EXPECTED:** JSON receipt with `"ok": true`, `"action": "ALLOW"`, numeric `"score"`, `"codes": []`, exit `0`. Any triggered veto yields `"ok": false`, `"action": "HARD_DENY"`, `"score": "-Infinity"`, exit `2`.
- **IF NOT:** Check `SYM-4` (`HARD_DENY` or `SCHEMA_MISMATCH`, exit `2`).
- **PROVES:** Candidate proof state obeys the unforgeable `-Infinity` veto matrix.

### A-4 · Solve 2-Best Viterbi Path (`viterbi-solve`)
- **PRECONDITION:** JSON payload with non-empty `steps` (`{step_id, states, emission}`) and optional `transitions` (`"u->v": score`, supporting `"-Infinity"`).
- **ACTION:** Run `fia-fta-core viterbi-solve <input.json|->`.
- **EXPECTED:** JSON with `"ok": true`, `"primary"`, `"runner_up"`, `"margin"`, exit `0` when primary score is finite.
- **IF NOT:** Check `SYM-5` (non-finite primary or `SCHEMA_MISMATCH`, exit `2`).
- **PROVES:** Exact top-2 sequence paths and decision margin without silent fallback.

### A-5 · Solve Robust Cauchy Factor Graph (`cauchy-solve`)
- **PRECONDITION:** JSON payload with `node_count > 0`, `anchors` (`{node, target, weight}`), `edges` (`{i, j, delta, weight}`), optional `scale_c`, `max_iter`, `tol`.
- **ACTION:** Run `fia-fta-core cauchy-solve <input.json|->`.
- **EXPECTED:** JSON with `"ok": true` and `"solution"` array of length `node_count`, exit `0`.
- **IF NOT:** Check `SYM-6` (`UNANCHORED_FACTOR_GRAPH` or out-of-range node index, exit `2`).
- **PROVES:** Every connected component is anchored and IRLS converged deterministically.

### A-6 · Run Anti-Lobotomy Audit (`anti-lobotomy`)
- **PRECONDITION:** Target `.py` file path, or unified diff path / `-` with `--diff`.
- **ACTION:** Run `fia-fta-core anti-lobotomy <file.py>` or `git diff | fia-fta-core anti-lobotomy --diff -`.
- **EXPECTED:** JSON with `"ok": true`, `"passed": true`, `"hard_vetoes": []`, `"finding_count": 0`, exit `0`.
- **IF NOT:** Check `SYM-7` (anti-lobotomy findings, exit `2`).
- **PROVES:** Code/diff has no constant returns, guard deletions, tautological assertions, or untested influence.

### A-7 · Evaluate Through Live `jesl-v3-kernel` (`jesl-eval`)
- **PRECONDITION:** `bun` installed AND `JESL_V3_CLI_PATH` pointing to an existing `jesl-v3-kernel/cli/main.ts` (cloned separately or from `main`).
- **ACTION:** Export `JESL_V3_CLI_PATH=/path/to/jesl-v3-kernel/cli/main.ts` and run `fia-fta-core jesl-eval <card.json|->`.
- **EXPECTED:** JSON with `"ok": true`, `"action"`, `"score"`, `"proof_class"`, `"hard_vetoes"`, `"exit_code"`, exit `0` when ALLOW.
- **IF NOT:** Check `SYM-8` (missing `jesl-v3-kernel` or `bun`, exit `2`).
- **PROVES:** Python payload matches TypeScript `jesl-v3-kernel` `fta-eval -` end-to-end.

---

## §5 · What You Should See (Verified Cold-Start Output)

Running `PYTHONPATH=./src:./vendor/fractal-architecture-core/fac-py/src python3 -m fia_fta_core --help`:

```text
usage: fia-fta-core [-h]
                    {tensor-check,matrix-eval,viterbi-solve,cauchy-solve,jesl-eval,anti-lobotomy}
                    ...

FIA/FTA core CLI

positional arguments:
  {tensor-check,matrix-eval,viterbi-solve,cauchy-solve,jesl-eval,anti-lobotomy}

options:
  -h, --help            show this help message and exit
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `ModuleNotFoundError: fac_core` or `fia_fta_core` after bootstrap | Run `./.venv/bin/pip install --no-build-isolation --no-deps -e ./vendor/fractal-architecture-core/fac-py -e .` and rerun `fia-fta-core --help`. |
| `SYM-2` | `fia-fta-core: command not found` | Add `export PATH="$HOME/.local/bin:$PATH"` or invoke `./.venv/bin/fia-fta-core`. |
| `SYM-3` | `DEGENERATE_AXIS_VARIANCE` (exit `2`) | Provide varied valid cells along the flagged axis (zero cloning) and rerun `A-2`. |
| `SYM-4` | `matrix-eval` exits `2` (`HARD_DENY` or `SCHEMA_MISMATCH`) | Inspect `codes` and `reason` in stdout JSON; resolve the named veto or fix `proof_class` / `NaN` values. |
| `SYM-5` | `viterbi-solve` exits `2` (`ok: false` or `SCHEMA_MISMATCH`) | Verify `steps` is non-empty, `emission` contains no `bool`/`NaN`, and at least one finite path exists. |
| `SYM-6` | `cauchy-solve` exits `2` (`ValueError` or `UNANCHORED_FACTOR_GRAPH`) | Confirm `node_count > 0`, every `node`/`i`/`j` is in `[0, node_count)`, and every component has an anchor. |
| `SYM-7` | `anti-lobotomy` exits `2` with `findings` | Inspect `rule_id`, `bypass_class`, `veto_code`, `file`, `line`; fix the flagged code or diff and rerun `A-6`. |
| `SYM-8` | `jesl-eval` exits `2` (`bun executable not found` or missing `cli/main.ts`) | Clone branch `jesl-v3-kernel` (or `main`), install `bun`, set `JESL_V3_CLI_PATH`, and rerun `A-7`. |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Press `Ctrl+C`. All 6 verbs are stateless single-shot stdout JSON invocations with zero database writes.
- **Rollback:** Remove the wrapper and virtualenv cleanly:
  ```bash
  rm -f ~/.local/bin/fia-fta-core && rm -rf ./.venv ./state
  ```
- **Resume:** Rerun any `fia-fta-core <verb> <input|->` command immediately; no daemon or lock cleanup is needed.

---

## §8 · The Second Run & Incremental Use

- Re-link skills without reinstalling Python packages: `./bootstrap.sh --skip-deps --harness <name>`.
- Invoke directly without wrapper via `PYTHONPATH=./src:./vendor/fractal-architecture-core/fac-py/src python3 -m fia_fta_core <verb> <input|->`.
- Pipe stdin JSON (`-`) in CI pipelines to avoid temp-file clutter.

---

## §9 · Limits & Source-Verified Boundaries

- **`jesl-eval` requires external `jesl-v3-kernel`:** This standalone branch vendors `fractal-architecture-core` only; `jesl_bridge.py` defaults to `$FRACTAL_PACKAGES_DIR/jesl-v3-kernel/cli/main.ts`. Override via `JESL_V3_CLI_PATH`.
- **Silent `pip` errors in `bootstrap.sh`:** `bootstrap.sh` uses `|| true` on `pip install`; always verify with `fia-fta-core --help`.
- **`bootstrap.sh` does not modify harness JSON configs:** `harnesses/<name>/` holds snippets and `env.example` only.
- **Single-object JSON inputs:** Passing a JSON array directly raises `ValueError: JSON input payload must be an object` (exit `2`).
- **`anti-lobotomy` targets Python AST/diffs only:** Use `fractal-architecture-core/cli/fac-ctl audit-ast` for TS/Py mixed targets.

---

## §10 · Traps a Stranger Gets Wrong

1. **Passing `bool` or `NaN` in Viterbi emissions:** Explicitly rejected with `SCHEMA_MISMATCH` (exit `2`).
2. **Omitting `--diff` on a unified diff:** Without `--diff`, `anti-lobotomy` parses the target as Python source via `audit_file`.
3. **Encoding `-Infinity` as bare JSON `-Infinity`:** RFC 8259 forbids bare `-Infinity`; pass the string `"-Infinity"`.
4. **Assuming `fia-fta-core` exposes `parity-check`:** Cross-language parity belongs to `fia-engine parity-check` or `fac-ctl parity`.

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `src/fia_fta_core/` | `__init__.py`, `__main__.py`, `cli.py`, `tensor.py`, `solvers.py`, `decision_matrix.py`, `anti_lobotomy.py`, `jesl_bridge.py` |
| `vendor/fractal-architecture-core/` | Vendored `fac-py`, `fac-ts`, `fac-effect`, `brain-core`, `dataset`, `cards`, `schemas`, `fixtures` |
| `brains/ars-umbris/` | `Fractal_Architecture_Stack`, `Fractal_Intelligence_Core` |
| `brains/semantica/` | `fractal-intelligence-architecture`, `fractal-intelligence-core` |
| `brains/codebase-graphs/fia-fta-core/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `fia-tensor-kernel`, `fractal-consciousness`, `mpse-pbt-kernel` |
| `harnesses/` | Rules snippets & `env.example` for `antigravity`, `opencode`, `omp`, `dsh`, `mimocode` |
| `reports/`, `testing/`, `boilerplate/`, `visual/`, `context_management/` | Audited ship-package artifacts & receipts |

### CLI Verbs, Env Vars & Exit Codes

- **Verbs (`fia-fta-core` / `python3 -m fia_fta_core`):** `tensor-check <file|->` · `matrix-eval <file|->` · `viterbi-solve <file|->` · `cauchy-solve <file|->` · `jesl-eval <file|->` · `anti-lobotomy <file|-> [--diff]`
- **Exit codes:** `0` valid/ALLOW · `2` HARD_DENY/veto/finding/schema/runtime error (always JSON receipt on stdout)
- **Env vars:** `FRACTAL_PACKAGES_DIR` (default `$HOME/.fractal-intelligence/packages`) · `JESL_V3_CLI_PATH` (explicit override for `jesl-eval`)

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 3 bundled skills.
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into harness rules and set `FRACTAL_HOME="$PWD"`.
3. For `fractal-intel` MCP integration, pass `FI_MCP_FIA_FTA_CORE_BIN="$HOME/.local/bin/fia-fta-core"` and `FI_MCP_FIA_CORE_SRC="$PWD/src"`.

### Verification Checklist

- [ ] `fia-fta-core --help` lists all 6 verbs and exits `0`.
- [ ] `cauchy-solve` stdin smoke returns `"ok": true` and exit `0`.
- [ ] `anti-lobotomy ./src/fia_fta_core/cli.py` exits `0`.

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `PYTHONPATH=./src:./vendor/fractal-architecture-core/fac-py/src python3 -m fia_fta_core --help` (exit `0`), `bash -n ./bootstrap.sh` (exit `0`).
- **Source-verified findings:** Confirmed `jesl_bridge.py` requires external `jesl-v3-kernel/cli/main.ts` (`JESL_V3_CLI_PATH`), `bootstrap.sh` wraps `pip install` with `|| true`, and `fia-fta-core` emits exit `0` or `2` only (no exit `1`).

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
