# `jesl-v3-kernel` — Operator Manual

**Machinery:** `jesl-v3-kernel` (`@jesl/kernel` v1.0.0, Effect-TS 3.22 CLI `jesl`, 41 registered node kinds)
**Branch / Release:** `jesl-v3-kernel` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `3cb0ebe5bb300ce7fa08dd4580861f7a5e5ea7fd`
**Operator Job:** Validate pure RFC 8259 JSON workflow docs, evaluate `-Infinity` FTA anchor specs, diagnose cards via the LSP checker, execute journaled workflows, and verify replay hash chains from a cold standalone checkout.

- **WHY** it is designed this way: [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md) · [`./BUILD_REPORT.md`](./BUILD_REPORT.md)
- **WHAT** is true about it: [`./JESL_AUTHORITATIVE_RUNTIME_BIBLE.md`](./JESL_AUTHORITATIVE_RUNTIME_BIBLE.md) · [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 1 (Kernel)  │
│  jesl-v3-kernel (Effect-TS/Bun)  │
└────────────────┬─────────────────┘
                 │ composes vendored
                 ▼
┌──────────────────────────────────┐
│ vendor/fractal-architecture-core │
│ (@fac/core, offline)             │
└────────────────┬─────────────────┘
                 │ 5 CLI verbs
                 ▼
┌──────────────────────────────────┐
│ validate · fta-eval · diagnose   │
│ run · replay  (41 node kinds)    │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Return deterministic `0` / `2` verdicts and hash-chained journals over pure JSON JESL workflows and `GatewayAnchorSpec` / DecisionMatrix cards.

**Use this branch when:**
- Validating workflow JSON documents (`validate`) for schema, DAG cycles, unknown node kinds, or unbracketed generation.
- Evaluating zero-LLM `-Infinity` FTA anchor specs (`fta-eval`, including stdin `-`).
- Running card diagnostics (`diagnose`), executing workflows (`run`), or verifying journal hash chains (`replay`).
- Supplying `jesl-v3-kernel/cli/main.ts` to `fia-fta-core`, `afmc-v2`, or `fractal-intel-mcp`.

**Do NOT use this branch when:**
- You need pure Python math solvers without Bun (use [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core)).
- You need multi-file repo AST + ACP auditing (use [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) or [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli)).

**Operational limits (summary — full list in §9):** `validate`, `diagnose`, `replay`, and deterministic `fta-eval` run offline. `systemone-8090-judge` nodes require a live System One server (`AGY_SYSTEMONE_URL` / `PARAGON_SYSTEMONE_URL`, default `http://127.0.0.1:8090`). The `cli` and `test` drivers bind only `Shell`, `Fs`, `Http`, `Journal` (not `Llm`/`Subagent`/`ToolClient`).

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Bun | `bun` >= 1.2 (for CLI + `better-sqlite3` runtime) | `bun --version` |
| Writable paths | Repo dir + `~/.local/bin` | `test -w . && mkdir -p ~/.local/bin` |
| Optional `:8090` | Only for `systemone-8090-judge` workflows | `curl -sf http://127.0.0.1:8090/health` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch jesl-v3-kernel --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git jesl-v3-kernel
   cd jesl-v3-kernel
   ```
2. Install Bun workspace deps (including vendored `@fac/core`) and write `~/.local/bin/jesl`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Verify the CLI prints all 5 verbs:
   ```bash
   jesl --help
   ```
4. Validate an existing kernel workflow JSON:
   ```bash
   jesl validate ./kernels/event-bus/workflow.json
   ```
5. Check exit code (`0` = `ok`, `2` = `[JESL ...]` token violation or missing input, `1` = unexpected non-JESL error).

---

## §4 · Full Procedure (`A-1` .. `A-6`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `git` and `bun` installed.
- **ACTION:** Clone branch `jesl-v3-kernel` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[jesl-v3-kernel-bootstrap] COMPLETE.` and creates `~/.local/bin/jesl`.
- **IF NOT:** Check `SYM-1` (missing `bun` or install error).
- **PROVES:** Bun deps (`effect`, `better-sqlite3`, `@fac/core`) and wrapper are ready without `main`.

### A-2 · Validate a Workflow Document (`validate`)
- **PRECONDITION:** Pure RFC 8259 JSON workflow doc path.
- **ACTION:** Run `jesl validate <doc.json> [--db jesl_runs.sqlite]`.
- **EXPECTED:** Prints `ok` on stdout, exits `0` (and appends a `PASS` row to `jesl_runs` if `--db` or `JESL_RUNS_DB` is set).
- **IF NOT:** Check `SYM-2` (`[JESL UNKNOWN-NODE]`, `[JESL CYCLE]`, `[JESL UNBRACKETED-GENERATION]`, exit `2`).
- **PROVES:** Document decodes, uses known `ALL_KINDS` (`41`), is acyclic, and brackets generation nodes.

### A-3 · Evaluate an FTA Anchor or Card Spec (`fta-eval`)
- **PRECONDITION:** JSON spec file path or `-` for stdin.
- **ACTION:** Run `jesl fta-eval <anchor-or-card.json|-> [--db jesl_runs.sqlite]`.
- **EXPECTED:** JSON evaluation output on stdout, exit `0` when ALLOW (exit `2` on `-Infinity` hard veto or invalid spec).
- **IF NOT:** Check `SYM-3` (invalid spec / veto / `:8090` unreachable when card invokes `systemone-8090-judge`).
- **PROVES:** Deterministic FTA DecisionMatrix gate verdict matches `fia-fta-core` and `@fac/core`.

### A-4 · Diagnose a Card or Workflow (`diagnose`)
- **PRECONDITION:** Path to JSON doc/card file.
- **ACTION:** Run `jesl diagnose <doc.json>`.
- **EXPECTED:** Structured LSP diagnostics on stdout, exit `0` when clean.
- **IF NOT:** Check `SYM-2` or `SYM-4` (missing path / malformed JSON, exit `2`).
- **PROVES:** Card passes static structural diagnostics prior to execution.

### A-5 · Execute a Workflow (`run`)
- **PRECONDITION:** Validated workflow JSON (passes `A-2`); optional `--in vars.json` and `--driver cli|test`.
- **ACTION:** Run `jesl run <doc.json> [--in vars.json] [--driver cli|test] [--db jesl_runs.sqlite]`.
- **EXPECTED:** Executes registered node implementations from `core/registry.ts` (never local stub maps), emits run output/journal, exits `0`.
- **IF NOT:** Check `SYM-5` (`[JESL CAP-UNBOUND]` or `[JESL UNBRACKETED-GENERATION]`, exit `2`).
- **PROVES:** Live end-to-end execution under bounded budget (`deadlineMs: 600000`, `maxNodesFiring: 15`).

### A-6 · Replay and Verify a Journal (`replay`)
- **PRECONDITION:** Journal file path emitted by a prior `run`.
- **ACTION:** Run `jesl replay <journal-file>`.
- **EXPECTED:** Verifies hash chain via `core/journal.ts verifyChain`, exits `0` when intact.
- **IF NOT:** Check `SYM-6` (corrupt/tampered journal chain, exit `2`).
- **PROVES:** Run evidence chain is unmodified.

---

## §5 · What You Should See (Source-Verified Output)

Output of `jesl --help` (from `cli/args.ts`):

```text
jesl — JSON Effect Scripting Language (v3 FIA/FTA Kernel)
Usage:
  jesl run <doc.json> [--in vars.json] [--driver cli|test] [--db jesl_runs.sqlite]
  jesl fta-eval <anchor-or-card.json> [--db jesl_runs.sqlite]
  jesl validate <doc.json> [--db jesl_runs.sqlite]
  jesl diagnose <doc.json>
  jesl replay <journal-file>
  jesl --help
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `jesl: command not found` or missing `node_modules` | Ensure `bun` is in `PATH`, run `cd vendor/fractal-architecture-core/fac-ts && bun install && cd ../../.. && bun install`, add `~/.local/bin` to `PATH`. |
| `SYM-2` | `[JESL UNKNOWN-NODE]`, `[JESL CYCLE]`, or `[JESL UNBRACKETED-GENERATION]` (exit `2`) | Read `node=`, `field=`, `actual=`, `remedy=` on stderr; use only the 41 kinds in `core/registry.ts`, break cycles, or bracket generation nodes. |
| `SYM-3` | `fta-eval` exits `2` on spec or `:8090` failure | Fix the reported schema/veto error; if using `systemone-8090-judge`, start System One on `AGY_SYSTEMONE_URL` (`http://127.0.0.1:8090`). |
| `SYM-4` | `error: missing doc path` (exit `2`) | Pass `<doc.json>` (or `-` for `fta-eval`) as positional argument 1. |
| `SYM-5` | `[JESL CAP-UNBOUND]` (exit `2`) | Verify `--driver` is `cli` or `test` and check `drivers/cli-live` exports `CliLive`. Workflows requiring `Llm`/`Subagent`/`ToolClient` need the `opencode` driver host. |
| `SYM-6` | `replay` exits `2` | Treat journal as tampered or truncated; re-run `A-5` to produce a fresh hash-chained journal. |
| `SYM-7` | `JESL_SQLITE_QUICK_CHECK_FAILED` | Do not write into a corrupted `--db` file; move it aside and point `--db` to a fresh SQLite path. |
| `SYM-8` | `[JESL TIER-VIOLATION]`, `[JESL ORACLE-MISSING]`, `[JESL CHANNEL-UNSET]`, or `[JESL NO-SEED]` | Fix the named contract field cited in stderr `remedy=` and re-validate (`A-2`). |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Press `Ctrl+C`. SQLite audit writes (`--db` / `JESL_RUNS_DB`) use `busy_timeout = 15000` + `WAL` + `quick_check`, closing cleanly in `finally`.
- **Rollback:**
  ```bash
  rm -f ~/.local/bin/jesl && rm -rf ./node_modules ./vendor/fractal-architecture-core/*/node_modules ./state
  ```
- **Resume:** Inspect the last row in `jesl_runs` (`sqlite3 jesl_runs.sqlite "SELECT id,command,verdict,exit_code FROM jesl_runs ORDER BY id DESC LIMIT 5;"`) and rerun `A-2`..`A-6`.

---

## §8 · The Second Run & Incremental Use

- Set `export JESL_RUNS_DB="$PWD/state/jesl_runs.sqlite"` once to log every `validate`, `fta-eval`, and run verdict automatically.
- Run TypeScript check after edits: `bun run check` (`tsc --noEmit`).
- Re-link skills only: `./bootstrap.sh --skip-deps --harness <name>`.

---

## §9 · Limits & Source-Verified Boundaries

- **Only 5 CLI verbs exist:** `run`, `fta-eval`, `validate`, `diagnose`, `replay` (plus `--help`/`-h`/`help`). Any unknown verb prints help and exits `0`.
- **Driver capability cap:** `cli` and `test` drivers bind only `Shell`, `Fs`, `Http`, `Journal`. `ToolClient`, `Subagent`, `Llm`, `Clock`, `EmitCap`, and `mpse:calibrate` bind only under `opencode`.
- **Pure JSON only:** Zero YAML workflow or card specs.
- **`bootstrap.sh` does not modify harness config JSON:** `harnesses/<name>/` contains rule snippets and `env.example` only.
- **Note on `npm run prepare`:** `package.json` runs `effect-language-service patch || true`; not required for CLI runtime.
- **Bundled `vitest.config.ts` / `tests/`:** Historical repository assets; do not treat unit tests as runtime proof.

---

## §10 · Traps a Stranger Gets Wrong

1. **Passing `--help` after an unknown verb expecting exit `2`:** Unknown commands fall through to `help` and exit `0`.
2. **Expecting `run` to resolve node stubs:** `cli/handlers.ts` resolves exclusively from `core/registry.ts` (`ALL_KINDS`, 41 kinds).
3. **Passing a corrupted `--db` SQLite file:** Triggers `JESL_SQLITE_QUICK_CHECK_FAILED` immediately before any insert.
4. **Assuming `jesl` uses `main`:** Set `JESL_V3_CLI_PATH="$PWD/cli/main.ts"` so `fia-fta-core` and `afmc-v2` point straight at this standalone branch.

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `cli/` | `args.ts`, `handlers.ts`, `main.ts` (`bin.jesl`) |
| `core/` | `schema`, `compiler`, `graph`, `executor`, `registry` (`41` kinds), `fta-tensor`, `input-transformer`, `journal`, `caps`, `errors` |
| `nodes/`, `drivers/`, `bindings/`, `sdk/`, `checks/`, `scanners/`, `packager/` | Registered node impls, `cli-live` driver, harness bindings, LSP/compiler SDK |
| `kernels/`, `fixtures/`, `profiles/`, `mpse/`, `algorithms/`, `workflow/`, `wraps/`, `artifacts/`, `public/` | Built-in executable kernels & golden fixtures |
| `vendor/fractal-architecture-core/` | Vendored `@fac/core` & sibling packages |
| `JESL_AUTHORITATIVE_RUNTIME_BIBLE.md` | Full runtime bible (companion to this manual) |
| `brains/ars-umbris/` | `JESL`, `Fractal_Architecture_Stack` |
| `brains/semantica/` | `fractal-intelligence-core`, `fractal-intelligence-architecture` |
| `brains/codebase-graphs/jesl-v3-kernel/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `jesl-warhead-writing`, `mpse-card-writing`, `fia-tensor-kernel`, `aether-circuit-schematic` |
| `harnesses/` | Rules snippets & `env.example` for 5 harnesses |

### Frozen `JESL_TOKENS` (`8` Error Tokens in `core/errors.ts`)

`[JESL UNKNOWN-NODE]` · `[JESL CYCLE]` · `[JESL TIER-VIOLATION]` · `[JESL UNBRACKETED-GENERATION]` · `[JESL CAP-UNBOUND]` · `[JESL ORACLE-MISSING]` · `[JESL CHANNEL-UNSET]` · `[JESL NO-SEED]`

### Environment Variables & Exit Codes

- **Env vars:** `JESL_RUNS_DB` (optional SQLite audit ledger) · `AGY_SYSTEMONE_URL` / `PARAGON_SYSTEMONE_URL` (default `http://127.0.0.1:8090`) · `HOME`
- **Exit codes:** `0` ok/clean · `2` `[JESL ...]` error, missing doc path, or hard veto · `1` uncaught non-JESL error

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 4 bundled skills.
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into your harness rules and source `./harnesses/<harness>/env.example`.
3. Point downstream tools (`fia-fta-core`, `afmc-v2`, `fractal-intel-mcp`) at `$PWD/cli/main.ts` via `JESL_V3_CLI_PATH` / `FI_MCP_JESL_CLI`.

### Verification Checklist

- [ ] `jesl --help` lists `run`, `fta-eval`, `validate`, `diagnose`, `replay` and exits `0`.
- [ ] `jesl validate ./kernels/event-bus/workflow.json` prints `ok` and exits `0`.
- [ ] `jesl validate /nonexistent.json` exits `2` with `[JESL UNKNOWN-NODE]`.

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `bash -n ./bootstrap.sh` (exit `0`); inspected `cli/args.ts`, `cli/main.ts`, `cli/handlers.ts`, `core/errors.ts`, and `core/registry.ts` directly (`41` `ALL_KINDS` verified).
- **Not run in clean worktree:** `jesl validate` / `fta-eval` (requires `bun install` for `effect` and `better-sqlite3`).
- **Source-verified findings:** Confirmed unknown CLI verbs exit `0` via help fallback, `JESL_SQLITE_QUICK_CHECK_FAILED` guards `--db`, and `bootstrap.sh` does not modify harness JSON files.

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
