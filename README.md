# `fasb-cli` — Operator Manual

**Machinery:** `fasb-cli` (Fractal Architecture System Brain CLI; `package.json` `2.2.0` sealed in `FractalStack-v2.4.2-Sealed`)
**Branch / Release:** `fasb-cli` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `0e950549c245e320c68afbf34113e1eb10679617`
**Operator Job:** Audit a target codebase for architectural/runtime drift via ripgrep-shaped CLI verbs (`audit`, `triage`, `blast`, `inspect`), emit verified atomic bug card bundles (`PASS-1` + `PASS-2` + SQLite WAL ledger), and enforce `-Infinity` dogfood/brittle-design vetoes from a cold standalone checkout.

- **WHY** it is designed this way: [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md) · [`./BUILD_REPORT.md`](./BUILD_REPORT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 3 (Auditor) │
│  fasb-cli (Bun + Effect-TS)      │
└────────────────┬─────────────────┘
                 │ vendored deps
                 ▼
┌──────────────────────────────────┐
│ vendor/fractal-architecture-core │
│ vendor/psychoscript-runtime      │
└────────────────┬─────────────────┘
                 │ 4 verbs
                 ▼
┌──────────────────────────────────┐
│ Stage-0 Distill · Stage-1 :8090  │
│ Stage-2 ACP · Stage-3 FCP/WAL    │
│ audit · triage · blast · inspect │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Produce a fail-closed `audit_receipt.json`, `graphify_bugs.json`, `aether_runs.sqlite`, and validated JESL/MPSE bug cards returning exit `0` (`FRACTAL_VERIFIED`) or exit `2` (`SHIP_BLOCKED` / `REMEDIATION_REQUIRED` / named veto).

**Use this branch when:**
- Auditing a repository's architecture, AST census, call graph, and runtime proof (`fasb audit`).
- Running fast Stage-0 + Stage-1 `:8090` SOPK triage (`fasb triage`).
- Computing H1/H2/H3 blast propagation (`fasb blast`) or reading an existing audit receipt (`fasb inspect` / alias `report`).

**Do NOT use this branch when:**
- Checking spec/claim/Semantica `SEALED` drift or CoT transcripts (use [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli)).
- You only need offline math solvers without `:8090` or ACP (use [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) or [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core)).

**Operational limits (summary — full list in §9):** `audit` and `triage` **fail closed** if System One (`AGY_SYSTEMONE_URL`, default `http://127.0.0.1:8090/health`) is unreachable, and `audit` requires a working ACP host plus `rg` and `ripwire`. `blast` and `inspect` run offline on an existing audit directory.

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Bun | `bun` >= 1.2 | `bun --version` |
| Ripgrep | `rg` binary (`FASB_RG_BIN`) | `rg --version` |
| Ripwire | `ripwire` binary (`FASB_RIPWIRE_BIN`) | `command -v ripwire` |
| System One `:8090` | Required for `audit` and `triage` | `curl -sf http://127.0.0.1:8090/health` |
| ACP host | Required for Stage-2 `audit` shards | Check `AETHER_MODEL` / `FASB_AETHER_MODEL` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch fasb-cli --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git fasb-cli
   cd fasb-cli
   ```
2. Install Bun workspace dependencies (vendored `@fac/*` + `psychoscript-runtime`) and write `~/.local/bin/fasb`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Verify the CLI banner:
   ```bash
   fasb --help
   ```
4. Run fast triage on a repo (requires `:8090`):
   ```bash
   fasb triage /path/to/repo --spec /path/to/spec.md --ndjson --out /tmp/fasb_triage_out
   ```
5. Run a full audit with dogfood proof enforcement:
   ```bash
   fasb audit /path/to/repo --spec /path/to/spec.md --runtime-proof /path/to/proof.json --require-dogfood --out /tmp/fasb_audit_out
   ```
6. Inspect blast radius and receipt offline:
   ```bash
   fasb blast /tmp/fasb_audit_out --require-seeds
   fasb inspect /tmp/fasb_audit_out
   ```

---

## §4 · Full Procedure (`A-1` .. `A-5`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `git` and `bun` installed.
- **ACTION:** Clone branch `fasb-cli` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[fasb-cli-bootstrap] COMPLETE.` and creates `~/.local/bin/fasb` pointing at `src/cli.ts`.
- **IF NOT:** Check `SYM-1` (missing `bun` or workspace `node_modules`).
- **PROVES:** `fasb` runs from any foreign working directory without `main`.

### A-2 · Triage Target Repo (`triage`)
- **PRECONDITION:** System One `:8090` healthy, `rg` and `ripwire` reachable, Ars Umbris dirs populated (`FRACTAL_AU_DIR` / `FASB_AU_JESL_DIR` / `FASB_AU_MPSE_DIR`).
- **ACTION:** Run `fasb triage <target> [--spec <f>] [--prompt <f>] [--ship <f|d>] [--ndjson] [--out <dir>]`.
- **EXPECTED:** Writes `triage_summary.json` and emits JSON (or `FractalStreamEvent.v1` NDJSON). Exit `0` when `RED_FLAG == 0`, exit `2` when `RED_FLAG > 0` or substrate error.
- **IF NOT:** Check `SYM-2` (`FASB_SYSTEMONE_UNAVAILABLE`), `SYM-3` (`FASB_RG_UNAVAILABLE` / `FASB_RIPWIRE_UNAVAILABLE`), or `SYM-4` (`FASB_STAGE0_DISTILL_FAIL`).
- **PROVES:** Stage-0 AST census + MPSE cards passed Stage-1 `:8090` SOPK scoring.

### A-3 · Run Full Architecture Audit (`audit`)
- **PRECONDITION:** `A-2` prerequisites plus live ACP host for Stage-2 shards. Pass `--dogfood-mode static-triage` (or `--static-triage`) when intentionally auditing without a runtime proof receipt.
- **ACTION:** Run `fasb audit <target> [--spec <f>] [--prompt <f>] [--ship <f|d>] [--transcript <jsonl>] [--project <slug>] [--runtime-proof <proof.json>] [--require-dogfood | --dogfood-mode auto|require|static-triage | --static-triage] [--full] [--ndjson] [--out <dir>] [--db <sqlite>]`.
- **EXPECTED:** Emits `audit_receipt.json`, `graphify_bugs.json`, `aether_runs.sqlite`, and validated bug cards. Exit `0` iff `FRACTAL_VERIFIED` (`atomicBugCount === 0` and `hardVetoes.length === 0`); exit `2` otherwise.
- **IF NOT:** Check `SYM-5` (`E2E_DOGFOOD_PROOF_MISSING` / `ARCH_BRITTLE_DESIGN_VETO`), `SYM-6` (`FASB_STAGE2_ACP_FAIL` / `FASB_PASS2_VERIFY_FAIL`), or `SYM-7` (`JESL_OUTPUT_GATE_FIREWALL_BLOCKED`).
- **PROVES:** Full Stage-0→1→2→3 architecture audit passed the output firewall.

### A-4 · Compute H1/H2/H3 Bug Blast Radius (`blast`)
- **PRECONDITION:** Existing `<audit-dir>` containing `graphify_bugs.json`.
- **ACTION:** Run `fasb blast <audit-dir> [--require-seeds]`.
- **EXPECTED:** JSON with `seedCount`, `exercisedGraphPropagation`, `aggregate`, and `perSeed`, exit `0`. With `--require-seeds`, exit `2` (`FASB_BLAST_EMPTY_SEEDS`) if zero seeds traversed.
- **IF NOT:** Check `SYM-8` (`FASB_BLAST_FAILED` / `FASB_BLAST_EMPTY_SEEDS`).
- **PROVES:** Graph propagation over discovered bug/cycle seeds is real (not empty theater).

### A-5 · Inspect Audit Receipt & SQLite Ledger (`inspect` / `report`)
- **PRECONDITION:** Existing `<audit-dir>` containing `audit_receipt.json` (and optional `aether_runs.sqlite`).
- **ACTION:** Run `fasb inspect <audit-dir>` (alias: `fasb report <audit-dir>`).
- **EXPECTED:** JSON summary with `verdict`, `manifest`, `openScopeFindingsCount`, `recentRunsCount`, and enriched `bugs[]`. Exit `0` if `FRACTAL_VERIFIED` and `exitCode === 0`, else `2`.
- **IF NOT:** Check `SYM-9` (`FASB_INSPECT_FAILED`).
- **PROVES:** Persisted verdict, bug cards, and SQLite scope findings agree.

---

## §5 · What You Should See (Source-Verified Output)

Output of `fasb --help` (from `src/cli.ts`):

```text
USAGE:
  fasb audit <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--transcript <jsonl>] [--project <slug>] [--runtime-proof <proof.json>] [--require-dogfood] [--dogfood-mode auto|require|static-triage] [--static-triage] [--ndjson] [--out <dir>] [--db <sqlite>] [--full]
  fasb triage <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--ndjson] [--out <dir>]
  fasb blast <audit-dir> [--require-seeds]
  fasb inspect <audit-dir>

EXIT CODES:
  0  FRACTAL_VERIFIED (0 atomic bugs, 0 -Infinity hard vetoes)
  2  SHIP_BLOCKED / REMEDIATION_REQUIRED / E2E_DOGFOOD_PROOF_MISSING / ARCH_BRITTLE_DESIGN_VETO
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `fasb: command not found` or missing workspace packages | Install `bun`, run `bun install` in `vendor/fractal-architecture-core/{fac-ts,fac-effect,brain-core}`, `vendor/psychoscript-runtime`, and `.`, and add `~/.local/bin` to `PATH`. |
| `SYM-2` | `FASB_SYSTEMONE_UNAVAILABLE` (exit `2`) | Start System One on `http://127.0.0.1:8090` (or set `AGY_SYSTEMONE_URL`) and confirm `curl -sf <url>/health`. |
| `SYM-3` | `FASB_RG_UNAVAILABLE` or `FASB_RIPWIRE_UNAVAILABLE` (exit `2`) | Install `rg` / `ripwire` or point `FASB_RG_BIN` / `FASB_RIPWIRE_BIN` to their binaries. |
| `SYM-4` | `FASB_STAGE0_DISTILL_FAIL` (exit `2`) | Verify target has readable source files and Stage-0 produced non-empty pure JSON+MD MPSE cards (no YAML frontmatter). |
| `SYM-5` | `E2E_DOGFOOD_PROOF_MISSING` or `ARCH_BRITTLE_DESIGN_VETO` (exit `2`) | Provide a valid `fractal.e2e_dogfood_proof.v1` JSON via `--runtime-proof`, fix the brittle pattern, or use `--static-triage` strictly for static triage (never ship proof). |
| `SYM-6` | `FASB_STAGE2_ACP_FAIL` or `FASB_PASS2_VERIFY_FAIL` (exit `2`) | Check ACP model/effort (`FASB_AETHER_MODEL`, `FASB_ACP_EFFORT`) and quota; inspect `<outDir>` logs before retrying. |
| `SYM-7` | `JESL_OUTPUT_GATE_FIREWALL_BLOCKED` or `YAML_FORBIDDEN` (exit `2`) | Remove any YAML frontmatter or malformed card artifacts reported in stderr and rerun `A-3`. |
| `SYM-8` | `FASB_BLAST_FAILED` or `FASB_BLAST_EMPTY_SEEDS` (exit `2`) | Verify `<audit-dir>/graphify_bugs.json` exists with `nodes[]`/`edges[]`; drop `--require-seeds` only when inspecting a 0-bug audit. |
| `SYM-9` | `FASB_INSPECT_FAILED` (exit `2`) | Pass a completed audit directory containing `audit_receipt.json` (not a triage dir). |
| `SYM-10` | `FASB_INVALID_ARGS` / `FASB_UNKNOWN_FLAG` / `FASB_UNKNOWN_VERB` (exit `2`) | Run `fasb --help` and check flag spelling and `--dogfood-mode` value (`auto\|require\|static-triage`). |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Press `Ctrl+C` (in NDJSON mode, stream emits activity-reset heartbeats rather than fixed wall-clock kills). Reap orphaned ACP child processes if force-killed (`pgrep -af opencode`).
- **Rollback:**
  ```bash
  rm -f ~/.local/bin/fasb && rm -rf ./node_modules ./vendor/*/*/node_modules ./vendor/psychoscript-runtime/node_modules ./state
  ```
- **Resume:** Pass the same `--db <sqlite>` path to retain WAL scope memory across runs, and inspect partial artifacts in `<outDir>` via `fasb inspect <outDir>`.

---

## §8 · The Second Run & Incremental Use

- Stream machine-readable progress frames with `--ndjson` (or `FRACTAL_STREAM_NDJSON=1`).
- Use `--full` (alias `--thorough`) only when you want 100% of scanned source files queued into Stage-2 ACP shards.
- Re-link skills without reinstalling Bun packages: `./bootstrap.sh --skip-deps --harness <name>`.

---

## §9 · Limits & Source-Verified Boundaries

- **Version string vs release tag:** `package.json` reports `2.2.0` while the branch ships inside `FractalStack-v2.4.2-Sealed` (audited `v2.4.1` manifest).
- **External live services required for `audit`/`triage`:** System One `:8090`, `rg`, `ripwire`, and (for `audit`) ACP shards are not bundled inside this branch.
- **No auto-merge of harness JSON configs:** `bootstrap.sh` only symlinks `skills/*`.
- **Single exit error code:** Fatal runtime errors, vetoes, and usage errors all exit `2` (never `1`).
- **Zero YAML allowed:** Output firewall blocks `.yaml`/`.yml` and YAML frontmatter.

---

## §10 · Traps a Stranger Gets Wrong

1. **Passing `--static-triage` as ship proof:** It masks the dogfood axis (`validMask=false`); it does **not** prove runtime readiness.
2. **Expecting `fasb` with no args to fail:** Running bare `fasb` prints help and exits `0`.
3. **Mixing `fasb inspect` on a `triage` directory:** `triage` writes `triage_summary.json`, not `audit_receipt.json`.
4. **Assuming `--json` changes `fasb audit` stdout:** JSON is already default unless `--ndjson` is passed.

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `bin/fasb` & `src/cli.ts` | Ripgrep-shaped CLI (`audit`, `triage`, `blast`, `inspect` / `report`) |
| `src/` | `stage0_distiller`, `stage2_thanatos_kernel`, `stage3_fcp_engine`, `ast_repo_census`, `atomic_bug_emitter`, `disk_quote_bracket`, `e2e_dogfood_proof_plane`, `semantica_rca_builder`, `adapters/{graphify,jesl_mpse_canon,rg,ripwire}`, `detectors/` |
| `vendor/` | `fractal-architecture-core`, `psychoscript-runtime` |
| `brains/ars-umbris/` | `Fractal_Architecture_Stack`, `JESL`, `MPSE` |
| `brains/semantica/` | `fasb-fisb-system-brains`, `fasb-fisb-system-brains-failures` |
| `brains/codebase-graphs/fasb-cli/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `fasb`, `mpse-card-writing`, `jesl-warhead-writing`, `e2e-dogfood-crash-test`, `mpse-pbt-kernel` |
| `harnesses/` | Rules snippets & `env.example` for 5 harnesses |
| `templates/`, `skill/`, `reports/`, `ship_docs/`, `testing/`, `boilerplate/`, `visual/`, `context_management/` | Schemas, skill doc, and ship-package receipts |

### Environment Variables

`AGY_SYSTEMONE_URL` · `FRACTAL_AU_DIR` · `FASB_AU_JESL_DIR` · `FASB_AU_MPSE_DIR` · `FASB_RG_BIN` · `FASB_RIPWIRE_BIN` · `FRACTAL_STREAM_NDJSON` · `FASB_AETHER_MODEL` · `FASB_ACP_EFFORT` · `HOME`

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 5 bundled skills.
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into your harness rules.
3. For `fractal-intel` MCP integration, pass `FI_MCP_FASB_BIN="$HOME/.local/bin/fasb"`.

### Verification Checklist

- [ ] `fasb --help` prints `audit`, `triage`, `blast`, `inspect` and exits `0`.
- [ ] `fasb --version` prints `2.2.0` and exits `0`.
- [ ] `fasb blast /missing` exits `2` with `FASB_BLAST_FAILED`.

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `bash -n ./bootstrap.sh` (exit `0`); verified all flags, verbs, error tokens, env vars, and exit codes directly in `src/cli.ts` (`lines 1-869`).
- **Not run in clean worktree:** `fasb audit` / `triage` (requires `bun install` + live `:8090` + ACP host).
- **Source-verified findings:** Documented `package.json` version `2.2.0` vs release tag `v2.4.2`, `report` alias for `inspect`, and exit-`2` error handling across all failure modes.

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
