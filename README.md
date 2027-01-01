# `fisb-cli` — Operator Manual

**Machinery:** `fisb-cli` (Fractal Implementation / Intelligence System Brain CLI; `package.json` `2.2.0` sealed in `FractalStack-v2.4.2-Sealed`)
**Branch / Release:** `fisb-cli` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `cd105af9d9ad35d824fddddd7f73309f004aed4f`
**Operator Job:** Audit spec/claim/transcript alignment against Brain-2 Ars Umbris and Brain-4 Semantica (`audit`, `triage`), detect `SEALED` decision drift (`drift`), and gate candidate decision seals against ungrounded slop (`seal-check`) from a cold standalone checkout.

- **WHY** it is designed this way: [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md) · [`./BUILD_REPORT.md`](./BUILD_REPORT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 3 (Auditor) │
│  fisb-cli (Bun + Effect-TS)      │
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
│ audit · triage · drift           │
│ seal-check  (AU + Semantica +    │
│              :8090 + ACP)        │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Return fail-closed `0` (`FIC_ALIGNED` / `FIC_DRIFT_CLEAN` / `SEAL_GROUNDING_PASS`) or `2` (`COGNITIVE_VIOLATION` / `FISB_DRIFT_DETECTED` / `FISB_SLOP_SEAL_BLOCKED` / named substrate error) receipts grounded on disk, Brain-2 Ars Umbris, and Brain-4 Semantica.

**Use this branch when:**
- Checking a spec, repo, ship doc, or transcript JSONL for cognitive violations and fabricated citations (`fisb audit`).
- Running fast Stage-0 + Stage-1 `:8090` claim triage (`fisb triage`).
- Detecting contradictions or broken evidence refs across Semantica `SEALED` decisions (`fisb drift`).
- Blocking ungrounded `PROVISIONAL` or candidate JSON decisions before sealing (`fisb seal-check`).

**Do NOT use this branch when:**
- You need AST-census/call-graph codebase bug hunting (use [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli)).
- You only need offline math solvers without `:8090` or ACP (use [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) or [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core)).

**Operational limits (summary — full list in §9):** All 4 verbs require System One `:8090` (`AGY_SYSTEMONE_URL`) and populated Ars Umbris graphs (`FRACTAL_AU_DIR` / `FISB_ARSUMBRIS_DIR`). `audit` and `drift` also require an ACP host; `seal-check` evaluates candidates against Semantica + `:8090` without ACP.

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Bun | `bun` >= 1.2 | `bun --version` |
| Ripgrep / Ripwire | `rg` (`FISB_RG_BIN`) and `ripwire` (`FISB_RIPWIRE_BIN`) | `rg --version && command -v ripwire` |
| System One `:8090` | Required for all 4 verbs | `curl -sf http://127.0.0.1:8090/health` |
| Brains | `brains/ars-umbris/` + `brains/semantica/` (bundled!) | `ls ./brains/ars-umbris ./brains/semantica` |
| ACP host | Required for `audit` and `drift` | Check `FISB_AETHER_MODEL` / `AETHER_MODEL` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch fisb-cli --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git fisb-cli
   cd fisb-cli
   ```
2. Install Bun workspace deps and write `~/.local/bin/fisb`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Verify the CLI banner:
   ```bash
   fisb --help
   ```
4. Check Semantica `SEALED` decision drift (requires `:8090` + ACP):
   ```bash
   fisb drift --project fasb-fisb-system-brains --json
   ```
5. Gate a candidate decision JSON before sealing (requires `:8090`):
   ```bash
   fisb seal-check --project fasb-fisb-system-brains --candidate ./candidate.json --json
   ```
6. Run a full claim/spec/transcript audit:
   ```bash
   fisb audit /path/to/repo --spec /path/to/spec.md --project fasb-fisb-system-brains --json
   ```

---

## §4 · Full Procedure (`A-1` .. `A-5`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `git` and `bun` installed.
- **ACTION:** Clone branch `fisb-cli` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[fisb-cli-bootstrap] COMPLETE.` and creates `~/.local/bin/fisb`.
- **IF NOT:** Check `SYM-1` (missing `bun` or workspace `node_modules`).
- **PROVES:** `fisb` runs from any foreign working directory with bundled AU/Semantica brain slices.

### A-2 · Run Fast Claim Triage (`triage`)
- **PRECONDITION:** `:8090` healthy and Ars Umbris cards loaded (`> 0`).
- **ACTION:** Run `fisb triage <target> [--spec <f>] [--prompt <f>] [--ship <f|d>] [--transcript <f>] [--project <slug>] [--ndjson] [--json]`.
- **EXPECTED:** Stage-0 + Stage-1 `:8090` SOPK triage summary, exit `0` when clean or `2` on violations/substrate failure.
- **IF NOT:** Check `SYM-2` (`FISB_SYSTEMONE_UNAVAILABLE`) or `SYM-3` (`FISB_AU_SUBSTRATE_ZERO`).
- **PROVES:** Claims are triaged against live AU axioms and `:8090` SOPK before full ACP auditing.

### A-3 · Run Full Cognitive/Spec Audit (`audit`)
- **PRECONDITION:** `A-2` prerequisites plus live ACP host (`FISB_AETHER_MODEL`).
- **ACTION:** Run `fisb audit <target> [--spec <f>] [--prompt <f>] [--ship <f|d>] [--transcript <f>] [--project <slug>] [--dogfood-proof-score <0..1>] [--out <dir>] [--db <sqlite>] [--ndjson] [--full] [--json]`.
- **EXPECTED:** Single-line status `FISB_AUDIT status=FIC_ALIGNED exit=0 ...` (or JSON receipt / NDJSON stream), exit `0` when aligned or `2` on violation/veto.
- **IF NOT:** Check `SYM-4` (`FISB_FABRICATED_CITATION` / `FISB_STAGE2_ACP_FAIL`) or `SYM-5` (`JESL_OUTPUT_GATE_FIREWALL_BLOCKED`).
- **PROVES:** Target spec/code/transcript passed PASS-1, PASS-2, and the output gate firewall.

### A-4 · Check Semantica `SEALED` Drift (`drift`)
- **PRECONDITION:** Valid Semantica project slug under `FRACTAL_SEMANTICA_DIR` / `FISB_SEMANTICA_ROOT`, live `:8090`, and ACP host.
- **ACTION:** Run `fisb drift --project <slug> [--json] [--ndjson]`.
- **EXPECTED:** JSON `FisbDriftMatrix.v1` with `status: "FIC_DRIFT_CLEAN"`, `driftCount: 0`, exit `0` (or `FISB_DRIFT_DETECTED`, exit `2`).
- **IF NOT:** Check `SYM-6` (`FISB_SEMANTICA_UNAVAILABLE` / `FISB_DRIFT_ACP_FAIL`).
- **PROVES:** `SEALED` decisions show zero pairwise or `FIC-AX` contradictions.

### A-5 · Gate Candidate Decision Seal (`seal-check`)
- **PRECONDITION:** Semantica project slug exists and `:8090` is healthy. Omit `--candidate` to check the project's `PROVISIONAL` decisions, or pass `--candidate <file-or-inline-json>`.
- **ACTION:** Run `fisb seal-check --project <slug> [--candidate <json-file-or-inline>] [--json]`.
- **EXPECTED:** JSON `FisbSealCheck.v1` with `status: "SEAL_GROUNDING_PASS"`, `blockedCount: 0`, exit `0`.
- **IF NOT:** Check `SYM-7` (`FISB_SLOP_SEAL_BLOCKED`, `FISB_CANDIDATE_FILE_NOT_FOUND`, `FISB_INVALID_CANDIDATE_JSON`, exit `2`).
- **PROVES:** Candidate decision is grounded and free of sealed conflicts or SOPK red flags.

---

## §5 · What You Should See (Source-Verified Output)

Output of `fisb --help` (from `src/cli.ts`):

```text
USAGE:
  fisb audit <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--transcript <file>] [--project <slug>] [--dogfood-proof-score <0..1>] [--out <dir>] [--ndjson] [--full] [--json]
  fisb triage <target> [--spec <file>] [--prompt <file>] [--ship <file-or-dir>] [--transcript <file>] [--project <slug>] [--ndjson] [--json]
  fisb drift --project <slug> [--json]
  fisb seal-check --project <slug> [--candidate <json-file-or-inline>] [--json]

EXIT CODES:
  0  FIC_ALIGNED / CLEAN / GROUNDED
  2  COGNITIVE_VIOLATION / FISB_AU_SUBSTRATE_ZERO / FISB_SYSTEMONE_UNAVAILABLE / FISB_STAGE0_DISTILL_FAIL / FISB_STAGE2_ACP_FAIL / FISB_FABRICATED_CITATION / FISB_DRIFT_DETECTED / FISB_SLOP_SEAL_BLOCKED
  1  Usage or unexpected error
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `fisb: command not found` or missing workspace packages | Install `bun`, run `bun install` inside vendored FAC + `psychoscript-runtime` + `.`, add `~/.local/bin` to `PATH`. |
| `SYM-2` | `FISB_SYSTEMONE_UNAVAILABLE` (exit `2`) | Start System One on `http://127.0.0.1:8090` (or set `AGY_SYSTEMONE_URL`) and confirm `/health`. |
| `SYM-3` | `FISB_AU_SUBSTRATE_ZERO` or `FISB_AU_READ_ERROR` (exit `2`) | Verify `FRACTAL_AU_DIR` / `FISB_ARSUMBRIS_DIR` points to `./brains/ars-umbris` containing `Fractal_Architecture_Stack`, `Fractal_Intelligence_Core`, `JESL`, `MPSE`. |
| `SYM-4` | `FISB_FABRICATED_CITATION`, `FISB_STAGE2_ACP_FAIL`, or `FISB_PASS2_VERIFY_FAIL` (exit `2`) | Verify cited file paths exist on disk, check ACP model/quota (`FISB_AETHER_MODEL`), and inspect `<outDir>` before retrying. |
| `SYM-5` | `JESL_OUTPUT_GATE_FIREWALL_BLOCKED` or `YAML_FORBIDDEN` (exit `2`) | Strip YAML frontmatter and regenerate pure JSON+MD cards; rerun `A-3`. |
| `SYM-6` | `FISB_SEMANTICA_UNAVAILABLE` or `FISB_DRIFT_ACP_FAIL` (exit `2`) | Check `--project` matches a directory under `FRACTAL_SEMANTICA_DIR` (bundled: `fasb-fisb-system-brains`, `fasb-fisb-system-brains-failures`) and confirm ACP is healthy. |
| `SYM-7` | `FISB_SLOP_SEAL_BLOCKED` or `FISB_CANDIDATE_FILE_NOT_FOUND` (exit `2`) | Read `verdicts[].reasons[]` in JSON output; do **not** seal until candidate passes with `blockedCount: 0` (empty `[]` arrays are hard-blocked). |
| `SYM-8` | `FISB_INVALID_ARGS` (exit `2`) | Verify `--dogfood-proof-score` is finite in `[0, 1]` and every flag has a non-flag value. |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort:** Press `Ctrl+C` (NDJSON heartbeats replace fixed wall-clock stream kills). Reap stray ACP children if force-killed (`pgrep -af opencode`).
- **Rollback:**
  ```bash
  rm -f ~/.local/bin/fisb && rm -rf ./node_modules ./vendor/*/*/node_modules ./vendor/psychoscript-runtime/node_modules ./state
  ```
- **Resume:** Rerun `fisb drift` / `fisb seal-check` directly (read-only on `brains/semantica/`). For `audit`, pass `--db <sqlite>` to persist scope state across reruns.

---

## §8 · The Second Run & Incremental Use

- Use `--ndjson` (or `FRACTAL_STREAM_NDJSON=1`) when driving `fisb` from CI or orchestrators.
- Use `--json` for full structured receipts on `audit`, `triage`, `drift`, and `seal-check`.
- Re-link skills only: `./bootstrap.sh --skip-deps --harness <name>`.

---

## §9 · Limits & Source-Verified Boundaries

- **Version string vs release tag:** `package.json` reports `2.2.0` while the branch ships inside `FractalStack-v2.4.2-Sealed` (audited `v2.4.1` manifest).
- **Read-only on Semantica:** `fisb drift` and `fisb seal-check` audit Semantica graphs read-only — they never write or seal decisions themselves.
- **Empty candidate array fails closed:** Passing `--candidate '[]'` always returns `FISB_SLOP_SEAL_BLOCKED` (exit `2`).
- **External services required:** `:8090` is required for all 4 verbs; ACP host is required for `audit` and `drift`.
- **No auto-merge of harness JSON configs:** `bootstrap.sh` only symlinks `skills/*`.

---

## §10 · Traps a Stranger Gets Wrong

1. **Passing `--dogfood-proof-score 95` instead of `0.95`:** Must be in `[0, 1]` (`FISB_INVALID_ARGS`, exit `2`).
2. **Expecting `fisb seal-check` without `--candidate` to fail:** It checks the project's `provisionalDecisions` automatically.
3. **Mixing `fasb` and `fisb` flags:** `--runtime-proof` / `--require-dogfood` / `--static-triage` belong to `fasb`; `--dogfood-proof-score` / `--candidate` belong to `fisb`.
4. **Assuming `drift` accepts inline JSON:** `drift` takes `--project <slug>` only; `seal-check` accepts `--candidate`.

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `bin/fisb` & `src/cli.ts` | Ripgrep-shaped CLI (`audit`, `triage`, `drift`, `seal-check`) |
| `src/` | `stage0_claim_distiller`, `stage2_thanatos_kernel`, `stage3_fcp_engine`, `cot_transcript_parser`, `canon_and_disk_bracket`, `atomic_derail_emitter`, `semantica_rca_builder`, `adapters/{arsumbris,rg,semantica}`, `detectors/` |
| `dataset/` | `fic_archetypes.json`, `fic_matcher_272w.json` |
| `vendor/` | `fractal-architecture-core`, `psychoscript-runtime` |
| `brains/ars-umbris/` | `Fractal_Architecture_Stack`, `Fractal_Intelligence_Core`, `JESL`, `MPSE` |
| `brains/semantica/` | `fasb-fisb-system-brains`, `fasb-fisb-system-brains-failures` |
| `brains/codebase-graphs/fisb-cli/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `fisb`, `mpse-card-writing`, `jesl-warhead-writing`, `e2e-dogfood-crash-test`, `mpse-pbt-kernel` |
| `harnesses/` | Rules snippets & `env.example` for 5 harnesses |
| `templates/`, `skill/`, `reports/`, `ship_docs/`, `testing/`, `boilerplate/`, `visual/`, `context_management/` | Schemas, skill doc, and ship-package receipts |

### Environment Variables

`AGY_SYSTEMONE_URL` · `FRACTAL_AU_DIR` · `FISB_ARSUMBRIS_DIR` · `FISB_AU_GRAPH_DIR` · `FISB_AU_JESL_DIR` · `FISB_AU_MPSE_DIR` · `FRACTAL_AU_MAILBOX` · `FRACTAL_SEMANTICA_DIR` · `FISB_SEMANTICA_ROOT` · `FISB_RG_BIN` · `FISB_RIPWIRE_BIN` · `FRACTAL_STREAM_NDJSON` · `FISB_AETHER_MODEL` · `FISB_ACP_EFFORT` · `HOME`

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 5 bundled skills.
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into your harness rules.
3. For `fractal-intel` MCP integration, pass `FI_MCP_FISB_BIN="$HOME/.local/bin/fisb"`.

### Verification Checklist

- [ ] `fisb --help` lists `audit`, `triage`, `drift`, `seal-check` and exits `0`.
- [ ] `fisb --version` prints `2.2.0` and exits `0`.
- [ ] `fisb drift` without `--project` exits `1` (`--project <slug> is required`).

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `bash -n ./bootstrap.sh` (exit `0`); verified all 4 verbs, flags, exit codes (`0`/`1`/`2`), error tokens, and env vars directly in `src/cli.ts` (`lines 1-1099`).
- **Not run in clean worktree:** `fisb audit` / `triage` / `drift` / `seal-check` (requires `bun install` + live `:8090` + ACP host).
- **Source-verified findings:** Documented `package.json` version `2.2.0` vs release tag `v2.4.2`, empty candidate array hard-block, and read-only Semantica posture.

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fic-runtime-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/fic-runtime-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
