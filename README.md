# `fia-engine` — Operator Manual

**Machinery:** `fia-engine` (`@fia/engine` v1.0.0, stateful Effect-TS multi-turn FIA planner & typed domain connectors)
**Branch / Release:** `fia-engine` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `8c826c275f73c187adf14b772c9e5fe60979a9de`
**Operator Job:** Freeze immutable parent anchors, attach repulsion walls, execute SQLite-WAL-backed multi-turn `step` plans, run typed `swe-plan` / `plutus-eval` connectors, and verify live TS↔Python parity (`parity-check`) from a cold standalone checkout.

- **WHY** it is designed this way: [`./docs/FIA_ENGINE_SPEC.md`](./docs/FIA_ENGINE_SPEC.md) · [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 4 (Planner) │
│  fia-engine (Bun + Effect-TS)    │
└────────────────┬─────────────────┘
                 │ composes vendored
                 ▼
┌──────────────────────────────────┐
│ vendor/fractal-architecture-core │
│ (@fac/core, @fac/effect, WAL)    │
└────────────────┬─────────────────┘
                 │ 7 CLI verbs
                 ▼
┌──────────────────────────────────┐
│ freeze-anchor · add-wall · step  │
│ inspect · swe-plan · plutus-eval │
│ parity-check* (*fia-fta-core)    │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Persist deterministic, fail-closed FIA planning sessions in SQLite WAL (`fia_state.sqlite`) and emit pure RFC 8259 JSON receipts exiting `0` (`ok`) or `2` (`HARD_VETO` / `SCHEMA_MISMATCH` / parity drift).

**Use this branch when:**
- Managing multi-turn parent-anchor state and repulsion walls (`freeze-anchor`, `add-wall`, `step`, `inspect`).
- Generating ordered SWE remediation plans (`swe-plan`) or multi-timeframe Plutus evaluations (`plutus-eval`).
- Verifying live TypeScript↔Python Cauchy, Viterbi, and DecisionMatrix parity (`parity-check`).

**Do NOT use this branch when:**
- Running pure Python single-shot math solvers without SQLite session state (use [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core)).
- Running multi-file codebase/spec audits (use [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) or [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli)).

**Operational limits (summary — full list in §9):** Six of seven verbs run 100% offline with vendored `fractal-architecture-core`. **`parity-check`** spawns an external `fia-fta-core` binary (`FIA_FTA_CORE_BIN` or `~/.local/bin/fia-fta-core`), which is **not** vendored on this standalone branch. `plutus-eval` reads market data from `PLUTUS_DATA_DIR` (restricted by `FIA_PLUTUS_ALLOWED_ROOTS`).

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Bun | `bun` >= 1.2 | `bun --version` |
| Writable paths | Repo dir + `~/.local/bin` + state dir | `test -w . && mkdir -p ~/.local/bin` |
| Only for `parity-check` | `fia-fta-core` installed (`FIA_FTA_CORE_BIN`) | `command -v fia-fta-core \|\| test -x "${FIA_FTA_CORE_BIN}"` |
| Only for `plutus-eval` | Data dir under `PLUTUS_DATA_DIR` | `test -d "${PLUTUS_DATA_DIR}"` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch fia-engine --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git fia-engine
   cd fia-engine
   ```
2. Install Bun workspace deps and write `~/.local/bin/fia-engine`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Verify the CLI outputs its JSON command list:
   ```bash
   fia-engine --help
   ```
4. Freeze a session anchor and inspect it using an isolated SQLite DB:
   ```bash
   fia-engine freeze-anchor - --db /tmp/fia_demo.sqlite <<'JSON'
   {"sessionId":"demo-1","domain":"generic","anchor":{"id":"parent-1","summary":"Freeze schema before leaf edits"}}
   JSON
   fia-engine inspect demo-1 --db /tmp/fia_demo.sqlite
   ```
5. (With `fia-fta-core` installed) run live parity:
   ```bash
   fia-engine parity-check --db /tmp/fia_demo.sqlite
   ```

---

## §4 · Full Procedure (`A-1` .. `A-8`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `git` and `bun` installed.
- **ACTION:** Clone branch `fia-engine` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[fia-engine-bootstrap] COMPLETE.` and creates `~/.local/bin/fia-engine`.
- **IF NOT:** Check `SYM-1` (missing `bun` or workspace `node_modules`).
- **PROVES:** CLI and vendored `@fac/*` dependencies run without `main`.

### A-2 · Freeze a Parent Anchor (`freeze-anchor`)
- **PRECONDITION:** JSON object (file path or `-`) with `sessionId`, optional `domain` (default `"generic"`), and `anchor`.
- **ACTION:** Run `fia-engine freeze-anchor <json|-> [--db <sqlite>]`.
- **EXPECTED:** JSON `{"ok": true, "state": ...}`, exit `0`.
- **IF NOT:** Check `SYM-2` (`SCHEMA_MISMATCH`, exit `2`).
- **PROVES:** Immutable parent anchor is persisted in SQLite WAL.

### A-3 · Add a Repulsion Wall (`add-wall`)
- **PRECONDITION:** Existing `sessionId` plus `id`, numeric `weight`, `reason`, optional `activation` (default `1.0`).
- **ACTION:** Run `fia-engine add-wall <json|-> [--db <sqlite>]`.
- **EXPECTED:** JSON `{"ok": true, "state": ...}` showing the attached wall, exit `0`.
- **IF NOT:** Check `SYM-2` (exit `2`).
- **PROVES:** Negative constraint weight is durably coupled to the session.

### A-4 · Execute a Planning Step (`step`)
- **PRECONDITION:** JSON with `sessionId`, `evidenceTensor` (`axes[]`, `scales[]`, `cells[]`), `proofClass`, optional `hardVetoes`, `candidateActions`, `transitions`, `anchorConstraints`, `pairwiseEdges`.
- **ACTION:** Run `fia-engine step <json|-> [--db <sqlite>]`.
- **EXPECTED:** JSON `{"ok": true, "step": ...}` when `step.action !== "HARD_VETO"`, exit `0`. Returns `"ok": false` and exit `2` on `HARD_VETO`.
- **IF NOT:** Check `SYM-3` (`HARD_VETO` / `SCHEMA_MISMATCH`, exit `2`).
- **PROVES:** Evidence tensor, DecisionMatrix, Viterbi 2-best, and Cauchy graph jointly selected the step.

### A-5 · Inspect Session State (`inspect`)
- **PRECONDITION:** Existing `sessionId` in `--db` (or `$FIA_ENGINE_STATE_DIR/fia_state.sqlite`).
- **ACTION:** Run `fia-engine inspect <sessionId> [--db <sqlite>]`.
- **EXPECTED:** JSON `{"ok": true, "state": ...}`, exit `0`.
- **IF NOT:** Check `SYM-4` (unknown session or wrong `--db` path, exit `2`).
- **PROVES:** Session history survived process exit/restart.

### A-6 · Run SWE Remediation Planner (`swe-plan`)
- **PRECONDITION:** JSON with non-empty `sessionId`, `baselineSha256`, and `cards` array.
- **ACTION:** Run `fia-engine swe-plan <json|-> [--db <sqlite>]`.
- **EXPECTED:** JSON with `orderedBugIds`, `remediationPlan`, `repulsionWallCount`, `step`, `state`, exit `0` unless `HARD_VETO` (exit `2`).
- **IF NOT:** Check `SYM-2` or `SYM-3`.
- **PROVES:** Bug cards are ordered topologically with repulsion walls applied.

### A-7 · Run Plutus Multi-TF Connector (`plutus-eval`)
- **PRECONDITION:** JSON with `sessionId`, `pair`, `month`; local market data present under `PLUTUS_DATA_DIR` and permitted by `FIA_PLUTUS_ALLOWED_ROOTS`.
- **ACTION:** Run `fia-engine plutus-eval <json|-> [--db <sqlite>]`.
- **EXPECTED:** JSON with `sourceSha256`, `catalystStatus`, `barCounts`, `meanCloses`, `step`, `state`, exit `0` unless `HARD_VETO` (exit `2`).
- **IF NOT:** Check `SYM-5` (missing data or root restriction, exit `2`).
- **PROVES:** Multi-timeframe data connector evaluated cleanly against the frozen FIA session.

### A-8 · Verify Live TS↔Python Parity (`parity-check`)
- **PRECONDITION:** `fia-fta-core` installed at `FIA_FTA_CORE_BIN` or `~/.local/bin/fia-fta-core`.
- **ACTION:** Run `fia-engine parity-check [<custom.json|->] [--db <sqlite>]`.
- **EXPECTED:** JSON `{"command": "parity-check", "ok": true, "maxAbsDiff": ..., "cauchyMaxDiff": ..., "viterbiMaxDiff": ..., "matrixMatched": true}`, exit `0`.
- **IF NOT:** Check `SYM-6` (`Missing fia-fta-core wrapper` or parity drift, exit `2`).
- **PROVES:** Bun/TS and Python `fia-fta-core` agree within `MAX_PARITY_ABS_DIFF` on Cauchy, Viterbi, and DecisionMatrix.

---

## §5 · What You Should See (Source-Verified Output)

Output of `fia-engine --help` (JSON envelope from `src/cli.ts`):

```json
{
  "ok": true,
  "cli": "fia-engine",
  "commands": ["freeze-anchor", "add-wall", "step", "inspect", "swe-plan", "plutus-eval", "parity-check"],
  "error": null,
  "usage": "fia-engine — Stateful Bun + Effect-TS FIA/FTA Planner CLI ..."
}
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `fia-engine: command not found` or missing `node_modules` | Install `bun`, run `bun install` in `vendor/fractal-architecture-core/{fac-ts,fac-effect,brain-core}` and `.`, add `~/.local/bin` to `PATH`. |
| `SYM-2` | `{"ok": false, "error": "SCHEMA_MISMATCH", ...}` (exit `2`) | Verify input is a JSON object with all required fields for that subcommand (use string `"-Infinity"` for infinite wire scores). |
| `SYM-3` | `step` / `swe-plan` / `plutus-eval` exits `2` with `step.action: "HARD_VETO"` | Read `step.vetoCodes` / `step.reason` and clear the blocking veto or invalid proof class before re-stepping. |
| `SYM-4` | `inspect` fails (exit `2`) | Confirm you passed the exact same `--db` path (default `~/.local/share/fia-engine/fia_state.sqlite` or `$FIA_ENGINE_STATE_DIR/fia_state.sqlite`). |
| `SYM-5` | `plutus-eval` fails with missing data or disallowed root | Set `PLUTUS_DATA_DIR` and include it in `FIA_PLUTUS_ALLOWED_ROOTS`, then rerun `A-7`. |
| `SYM-6` | `Missing fia-fta-core wrapper` or parity drift > tolerance | Clone branch `fia-fta-core` (or `main`), run its `./bootstrap.sh`, or export `FIA_FTA_CORE_BIN=/path/to/fia-fta-core`, then rerun `A-8`. |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Press `Ctrl+C`. SQLite WAL writes stay atomic per subcommand.
- **Rollback:**
  ```bash
  rm -f ~/.local/bin/fia-engine && rm -rf ./node_modules ./vendor/fractal-architecture-core/*/node_modules ./state
  ```
  Delete any test `--db` file (plus `-wal` and `-shm` sidecars) once done.
- **Resume:** Call `fia-engine inspect <sessionId> --db <sqlite>` to confirm the last committed anchor/wall/step state before issuing the next `step`.

---

## §8 · The Second Run & Incremental Use

- Set `export FIA_ENGINE_STATE_DIR="$PWD/state/fia-engine"` to avoid repeating `--db`.
- Type-check after local changes: `bun run check` (`tsc --noEmit`).
- Re-link skills only: `./bootstrap.sh --skip-deps --harness <name>`.

---

## §9 · Limits & Source-Verified Boundaries

- **`parity-check` needs external `fia-fta-core`:** Not vendored on this standalone branch; install branch `fia-fta-core` or `main` and set `FIA_FTA_CORE_BIN`.
- **`plutus-eval` needs external market data:** No market OHLC datasets are committed in this public repo.
- **No auto-merge of harness JSON configs:** `bootstrap.sh` only symlinks `skills/*`.
- **Two exit codes only:** `0` (`ok`) or `2` (`HARD_VETO` / `SCHEMA_MISMATCH` / error). Running with no args exits `2`.
- **JSON-only stdout:** Even `--help` outputs JSON.

---

## §10 · Traps a Stranger Gets Wrong

1. **Passing bare `-` without stdin:** Throws `Malformed JSON input '-'` (`SCHEMA_MISMATCH`, exit `2`).
2. **Expecting `fia-engine` with no arguments to exit `0`:** Only `--help` / `-h` exits `0`; bare invocation exits `2`.
3. **Forgetting `--db` matches across calls:** Default DB is `~/.local/share/fia-engine/fia_state.sqlite` unless `FIA_ENGINE_STATE_DIR` or `--db` is supplied.
4. **Assuming `parity-check` uses Python inside `vendor/fractal-architecture-core/fac-py`:** It specifically spawns the `fia-fta-core` executable (`FIA_FTA_CORE_BIN`).

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `bin/fia-engine` & `src/cli.ts` | 7-verb JSON CLI (`freeze-anchor`, `add-wall`, `step`, `inspect`, `swe-plan`, `plutus-eval`, `parity-check`) |
| `src/` | `index.ts`, `planner.ts`, `store.ts`, `types.ts`, `connectors/swe.ts`, `connectors/plutus.ts` |
| `docs/` | `FIA_ENGINE_SPEC.md`, `git_worktree_graph.json` |
| `vendor/fractal-architecture-core/` | Vendored `@fac/core`, `@fac/effect`, `@fac/brain-core`, `@fac/dataset` |
| `brains/ars-umbris/` | `Fractal_Architecture_Stack`, `Fractal_Intelligence_Core` |
| `brains/semantica/` | `fractal-intelligence-architecture`, `fractal-intelligence-core` |
| `brains/codebase-graphs/fia-engine/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `fia-tensor-kernel`, `fractal-consciousness`, `e2e-dogfood-crash-test`, `mpse-pbt-kernel` |
| `harnesses/` | Rules snippets & `env.example` for 5 harnesses |
| `reports/`, `ship_docs/`, `testing/`, `boilerplate/`, `visual/`, `context_management/` | Audited ship-package artifacts |

### Environment Variables

`FIA_ENGINE_STATE_DIR` · `FIA_FTA_CORE_BIN` · `PLUTUS_DATA_DIR` · `FIA_PLUTUS_ALLOWED_ROOTS` · `HOME`

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 4 bundled skills.
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into your harness rules.
3. For `fractal-intel` MCP integration, set `FI_MCP_FIA_ENGINE_BIN="$HOME/.local/bin/fia-engine"` and `FI_MCP_FIA_ENGINE_DIR="$PWD"`.

### Verification Checklist

- [ ] `fia-engine --help` emits JSON with all 7 commands and exits `0`.
- [ ] `freeze-anchor` followed by `inspect` on `/tmp/fia_demo.sqlite` both exit `0`.
- [ ] (With `fia-fta-core` installed) `fia-engine parity-check` exits `0` with `matrixMatched: true`.

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `bash -n ./bootstrap.sh` (exit `0`); verified all 7 verbs, flag parsing, DB defaults, external `fia-fta-core` spawn, and exit codes directly in `src/cli.ts` (`lines 1-565`).
- **Not run in clean worktree:** `fia-engine --help` / `parity-check` (requires `bun install` + external `fia-fta-core` binary for `parity-check`).
- **Source-verified findings:** Documented that bare invocation exits `2`, `--help` prints JSON, and `parity-check` requires external `fia-fta-core`.

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
