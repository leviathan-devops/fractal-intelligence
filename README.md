# `afmc-v2` — Operator Manual

**Machinery:** `afmc-v2` (`v2.1.0`, Aether Fractal Machine Code compiler, `afmc-test` verification emitter, CLI `afmc` / `afmc-v2`)
**Branch / Release:** `afmc-v2` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `55ecbe5b61054cf778128f15eae4cc5ac69ddd40`
**Operator Job:** Compile `.afmc` source files into `<= 1,024 B` verified L1 cognitive boot conduits, check `@REF`/`@DEEP_REF` anchors against disk graphs, emit JESL v3 / Psychoscript verification artifacts, and run `verify-gate` or `bench` from a cold standalone checkout.

- **WHY** it is designed this way: [`./docs/AFMC_V2_SPEC.md`](./docs/AFMC_V2_SPEC.md) · [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 2 (Conduit) │
│  afmc-v2 (Python >= 3.11)        │
└────────────────┬─────────────────┘
                 │ composes vendored
                 ▼
┌──────────────────────────────────┐
│ vendor/fractal-architecture-core │
│ (fac-py DecisionMatrix, offline) │
└────────────────┬─────────────────┘
                 │ 6 CLI verbs
                 ▼
┌──────────────────────────────────┐
│ compile · check · emit-jesl      │
│ emit-psycho · verify-gate*       │
│ bench* (*needs external deps)    │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Turn a `.afmc` specification into a byte-capped (`<= 1,024 B`), SHA-256-anchored, FAC-approved L1 boot conduit or verification JSON/JS artifact with fail-closed exit `0` / `1` / `2`.

**Use this branch when:**
- Compiling or checking `.afmc` boot conduits (`compile`, `check`) offline against `--kg-root ./brains/ars-umbris`.
- Generating JESL v3 `GatewayAnchorSpec` / `trident-workflow-v1` JSON (`emit-jesl`) or Psychoscript JS (`emit-psycho`).
- Running `verify-gate` or `bench` when external `jesl-v3-kernel` / `psychoscript-runtime` / `:8090` are present.

**Do NOT use this branch when:**
- Installing the prebuilt FIC `SessionStart` hook plugin (use [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2)).
- Executing emitted JESL JSON workflows directly (use [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel)).

**Operational limits (summary — full list in §9):** `compile`, `check`, `emit-jesl`, and `emit-psycho` run offline (note: `check` on modules with `@VERIFY`/`@MPSE`/`@PROOF_GATE` compiles those specs in-memory). `verify-gate` invokes external `jesl-v3-kernel/cli/main.ts` (and `psychoscript-runtime` with `--run-psycho`), which are **not** vendored on this standalone branch. No `afmc_v2.__main__` exists — invoke `afmc-v2`, `afmc`, or `python3 -m afmc_v2.cli`.

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Python | `python3` >= 3.11 + `venv` | `python3 --version` |
| Writable paths | Repo dir + `~/.local/bin` | `test -w . && mkdir -p ~/.local/bin` |
| Only for `verify-gate` | `bun` + `jesl-v3-kernel` (+ `psychoscript-runtime` if `--run-psycho`) | `command -v bun && test -d "${FRACTAL_PACKAGES_DIR}/jesl-v3-kernel"` |
| Only for `bench` / `--live-8090` | Live System One `:8090` + ACP binary | `curl -sf http://127.0.0.1:8090/health` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch afmc-v2 --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git afmc-v2
   cd afmc-v2
   ```
2. Install `.venv`, vendored `fac-core`, `afmc-v2`, and `~/.local/bin/{afmc,afmc-v2}`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Verify the wrapper version:
   ```bash
   afmc-v2 --version
   ```
4. Validate the bundled example `.afmc` file against the bundled Ars Umbris graph:
   ```bash
   afmc-v2 check ./examples/runtime_proof_gate.afmc --kg-root ./brains/ars-umbris --json
   ```
5. Compile the example into a `<= 1,024 B` L1 conduit:
   ```bash
   afmc-v2 compile ./examples/runtime_proof_gate.afmc --kg-root ./brains/ars-umbris --json
   ```

---

## §4 · Full Procedure (`A-1` .. `A-7`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `python3` >= 3.11 with `venv`.
- **ACTION:** Clone branch `afmc-v2` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[afmc-v2-bootstrap] COMPLETE.` and installs `~/.local/bin/afmc` and `~/.local/bin/afmc-v2`.
- **IF NOT:** Check `SYM-1` (missing `afmc_v2` / `fac_core` after silent `pip || true`).
- **PROVES:** Compiler CLI and vendored `fac_core` are wired standalone.

### A-2 · Check Syntax, Links, Budget, and FAC Schema (`check`)
- **PRECONDITION:** A `.afmc` source file; pass `--kg-root ./brains/ars-umbris` when checking standalone.
- **ACTION:** Run `afmc-v2 check <file.afmc> --kg-root ./brains/ars-umbris --json`.
- **EXPECTED:** JSON with `"ok": true`, `"l1_bytes" <= budget_cap_bytes` (`<= 1024`), `"refs_verified"`, `"fac_decision.action": "ALLOW"`, exit `0`.
- **IF NOT:** Check `SYM-2` (`AFMC_BROKEN_REF`), `SYM-3` (`AFMC_L1_BUDGET_EXCEEDED`), or `SYM-4` (`AFMC_SYNTAX_ERROR`).
- **PROVES:** Every `@REF`/`@DEEP_REF` exists on disk and the compiled conduit obeys the L1 byte cap and FAC DecisionMatrix.

### A-3 · Compile to L1 Conduit (`compile`)
- **PRECONDITION:** Source passes `A-2`.
- **ACTION:** Run `afmc-v2 compile <file.afmc> [--target <name>] --kg-root ./brains/ars-umbris [--out <file.txt>] [--json]`.
- **EXPECTED:** Writes verified conduit text (or JSON bundle with `sha256`, `l1_bytes`, `l1_conduit`, `fac_decision`), exit `0`.
- **IF NOT:** Check `SYM-5` (`AFMC_VERIFY_LINKS_BYPASSED` / `FAC_VETO`, exit `2`).
- **PROVES:** Emitted conduit is link-verified and FAC-veto-free.

### A-4 · Emit JESL v3 Anchor or Workflow JSON (`emit-jesl`)
- **PRECONDITION:** `.afmc` module with `@VERIFY`/`@ORACLE`/`@PROOF_GATE`/`@MPSE` blocks and valid refs.
- **ACTION:** Run `afmc-v2 emit-jesl <file.afmc> --mode <anchor|workflow> [--gate <name>] [--out <out.json>]`.
- **EXPECTED:** Pure RFC 8259 JSON written to stdout or `--out`, exit `0`.
- **IF NOT:** Check `SYM-2` or `SYM-6` (`AFMC_VERIFY_ERROR` / `AFMC_UNKNOWN_GATE`, exit `2`).
- **PROVES:** Verification directives lower deterministically into JESL v3 JSON.

### A-5 · Emit Psychoscript Verification JS (`emit-psycho`)
- **PRECONDITION:** `.afmc` module passing link verification.
- **ACTION:** Run `afmc-v2 emit-psycho <file.afmc> [--gate <name>] [--out <out.js>]`.
- **EXPECTED:** Durable Psychoscript JS verification workflow emitted to stdout or `--out`, exit `0`.
- **IF NOT:** Check `SYM-2` or `SYM-6` (exit `2`).
- **PROVES:** Verification gate lowers cleanly for Psychoscript execution.

### A-6 · Run Live Verification Gate (`verify-gate`)
- **PRECONDITION:** `FRACTAL_PACKAGES_DIR` points to a tree containing `jesl-v3-kernel/cli/main.ts` (plus `psychoscript-runtime` if passing `--run-psycho`), `bun` on `PATH`, and `:8090` up if passing `--live-8090`.
- **ACTION:** Run `afmc-v2 verify-gate <file.afmc> [--gate <name>] [--live-8090] [--run-psycho] [--json]`.
- **EXPECTED:** JSON report with `"ok": true`, `fta_eval.ok: true`, `workflow_validate.ok: true`, and `fac_eval.decision.action: "ALLOW"`, exit `0`.
- **IF NOT:** Check `SYM-7` (missing external `jesl-v3-kernel` / `psychoscript-runtime` or gate failure, exit `1`/`2`).
- **PROVES:** Compiled gate passed live `jesl-v3-kernel`, workflow validation, FAC DecisionMatrix, and optional Psychoscript.

### A-7 · Dry-Check or Run A/B Coding Benchmark (`bench`)
- **PRECONDITION:** Optional `--file <afmc>`, `--model <id>`; live runs require `:8090` (`AFMC_SYSTEMONE_URL` / `PARAGON_SYSTEMONE_URL`) and ACP host.
- **ACTION:** Run `afmc-v2 bench --dry-check` first; then `afmc-v2 bench [--trials 6] [--concurrency 3] [--no-fasb] [--out <jsonl>]`.
- **EXPECTED:** JSON with `"ok": true` (`dry-check` also reports `fixtures_loaded`), exit `0`.
- **IF NOT:** Check `SYM-8` (`AFMC_RUNTIME_ERROR` / exit `1`).
- **PROVES:** Multi-turn zero-regex `:8090` coding A/B harness is wired and producing JSONL receipts.

---

## §5 · What You Should See (Verified Cold-Start Output)

Running `PYTHONPATH=./src:./vendor/fractal-architecture-core/fac-py/src python3 -m afmc_v2.cli --version`:

```text
afmc-v2 2.1.0
```

Running `afmc-v2 --help`:

```text
usage: afmc-v2 [-h] [--version]
               {compile,check,verify-gate,emit-jesl,emit-psycho,bench} ...
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `No module named afmc_v2.__main__` or `ModuleNotFoundError` | Use `afmc-v2` or `python3 -m afmc_v2.cli` (no `__main__.py` exists). If uninstalled, run `./.venv/bin/pip install --no-build-isolation --no-deps -e ./vendor/fractal-architecture-core/fac-py -e .`. |
| `SYM-2` | `AFMC_BROKEN_REF [line:col]: ... does not exist on disk` (exit `2`) | Pass `--kg-root ./brains/ars-umbris` (or set `FRACTAL_AU_DIR`) and fix the broken `@REF`/`@DEEP_REF` path cited at `line:col`. |
| `SYM-3` | `AFMC_L1_BUDGET_EXCEEDED` (exit `2`) | Trim L1 conduit text until compiled size is `<= budget_cap_bytes` (`<= 1,024 B`); move detail into `@DEEP_REF` cards. |
| `SYM-4` | `AFMC_SYNTAX_ERROR [line:col]` (exit `2`) | Fix the syntax token at the reported `line:col` and rerun `A-2`. |
| `SYM-5` | `AFMC_VERIFY_LINKS_BYPASSED` or `FAC_VETO` (exit `2`) | Inspect `fac_decision.codes` / `reason`; never bypass link verification in production compiles. |
| `SYM-6` | `AFMC_VERIFY_ERROR` or `AFMC_UNKNOWN_GATE` (exit `2`) | Verify `--gate` matches a declared gate name and dict expressions in `@MPSE` use infix syntax or include `"_tag"`. |
| `SYM-7` | `verify-gate` exits `1` or `2` (`jesl-v3-kernel` / `psychoscript-runtime` missing) | Clone `main` (or `jesl-v3-kernel`), set `FRACTAL_PACKAGES_DIR` to the directory holding `jesl-v3-kernel/` and `psychoscript-runtime/`, and rerun `A-6`. |
| `SYM-8` | `bench` exits `1`/`2` or `AFMC_VERIFY_STREAM_IDLE_STALL` | Run `afmc-v2 bench --dry-check` first; confirm `:8090` health (`AFMC_SYSTEMONE_URL`) and pass `--no-fasb` if `fasb` is not installed. |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Press `Ctrl+C`. `compile`, `check`, `emit-jesl`, and `emit-psycho` write only when `--out` is specified.
- **Rollback:**
  ```bash
  rm -f ~/.local/bin/afmc ~/.local/bin/afmc-v2 && rm -rf ./.venv ./state ./out
  ```
- **Resume:** Rerun any `afmc-v2` verb directly. For interrupted `bench` runs, point `--out` at a fresh JSONL file.

---

## §8 · The Second Run & Incremental Use

- Skip reinstalls after first bootstrap: `./bootstrap.sh --skip-deps --harness <name>`.
- Use `--json` in CI scripts to parse `l1_bytes`, `sha256`, and `fac_decision`.
- Note `emit-jesl` / `emit-psycho` support `--out` for reproducible checked-in artifacts.

---

## §9 · Limits & Source-Verified Boundaries

- **No `python3 -m afmc_v2` entrypoint:** `src/afmc_v2/__main__.py` does not exist; use `afmc`, `afmc-v2`, or `python3 -m afmc_v2.cli`.
- **External deps for `verify-gate` and `bench`:** This standalone branch vendors `fractal-architecture-core` only; `verify_compiler.py` resolves `jesl-v3-kernel/cli/main.ts` and `psychoscript-runtime` under `FRACTAL_PACKAGES_DIR` (default `$HOME/.fractal-intelligence/packages`).
- **Silent `pip` errors in `bootstrap.sh`:** Uses `|| true`; always verify with `afmc-v2 --version`.
- **`bootstrap.sh` does not modify harness JSON configs:** `harnesses/<name>/` contains snippets and `env.example` only.
- **Strict `1,024 B` hard cap:** L1 target conduits above 1,024 bytes always fail with `AFMC_L1_BUDGET_EXCEEDED`.

---

## §10 · Traps a Stranger Gets Wrong

1. **Running `python3 -m afmc_v2` instead of `python3 -m afmc_v2.cli`:** Fails with `No module named afmc_v2.__main__`.
2. **Forgetting `--kg-root ./brains/ars-umbris` on standalone clones:** Defaults to `$FRACTAL_AU_DIR` or `$HOME/.fractal-intelligence/brains/ars-umbris`.
3. **Treating `verify-gate` exit `1` as non-blocking:** `verify-gate` exits `1` (not `2`) when `fta_res.ok`, `wf_res.ok`, or `fac_eval` fails — gate on `exit == 0`.
4. **Writing raw YAML inside `.afmc`:** Use typed AFMC blocks and JSON/infix expressions only.

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `src/afmc_v2/` | `cli.py`, `compiler.py`, `grammar.py`, `lexer.py`, `parser.py`, `link_verifier.py`, `semantic_judge.py`, `verify_compiler.py` |
| `tools/afmc_live_acp_bench.py` | Zero-regex `:8090` multi-turn A/B benchmark runner |
| `examples/` | `runtime_proof_gate.afmc` |
| `docs/` | `AFMC_V2_SPEC.md`, `git_worktree_graph.json` |
| `vendor/fractal-architecture-core/` | Vendored `fac-py` + sibling FAC packages |
| `brains/ars-umbris/` | `Fractal_Architecture_Stack`, `Fractal_Intelligence_Core` |
| `brains/semantica/` | `afmc`, `afmc-failures` |
| `brains/codebase-graphs/afmc-v2/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `afmc-v2-compiler`, `fractal-consciousness` |
| `harnesses/` | Rules snippets & `env.example` for 5 harnesses |
| `reports/`, `ship_docs/`, `testing/`, `boilerplate/`, `visual/`, `context_management/` | Audited ship-package artifacts |

### CLI Verbs, Env Vars & Exit Codes

- **Verbs (`afmc` / `afmc-v2`):** `compile` · `check` · `verify-gate` · `emit-jesl` · `emit-psycho` · `bench` (plus `--version`, `-h`)
- **Env vars:** `FRACTAL_PACKAGES_DIR` · `FRACTAL_AU_DIR` · `FRACTAL_AU_MAILBOX` · `AFMC_SYSTEMONE_URL` · `PARAGON_SYSTEMONE_URL` · `AGY_BIN` · `AGY_STATE_DIR` · `BUN_BIN` · `AFMC_BENCH_MODEL`
- **Exit codes:** `0` pass/ALLOW · `1` `verify-gate` or `bench` failure · `2` `AfmcError` / `FAC_VETO` / `AFMC_IO_ERROR` / `AFMC_RUNTIME_ERROR`

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 2 bundled skills.
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into harness rules and export `FRACTAL_HOME="$PWD"` / `FRACTAL_AU_DIR="$PWD/brains/ars-umbris"`.
3. For `fractal-intel` MCP integration, set `FI_MCP_AFMC_V2_BIN="$HOME/.local/bin/afmc-v2"` and `FI_MCP_AFMC_V2_DIR="$PWD"`.

### Verification Checklist

- [ ] `afmc-v2 --version` prints `afmc-v2 2.1.0` and exits `0`.
- [ ] `afmc-v2 check ./examples/runtime_proof_gate.afmc --kg-root ./brains/ars-umbris --json` exits `0`.
- [ ] `afmc-v2 compile` outputs `l1_bytes <= 1024` with `fac_decision.action: "ALLOW"`.

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `PYTHONPATH=... python3 -m afmc_v2` (failed: no `__main__.py` — captured as `SYM-1`), `python3 -m afmc_v2.cli --version` (exit `0`, `afmc-v2 2.1.0`), `bash -n ./bootstrap.sh` (exit `0`).
- **Source-verified findings:** Documented exact exit code split (`0` / `1` / `2`), external `jesl-v3-kernel` + `psychoscript-runtime` needs for `verify-gate`, and silent `pip || true` in `bootstrap.sh`.

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
