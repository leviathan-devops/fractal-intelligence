# `fic-runtime-v2` — Operator Manual

**Machinery:** `fic-runtime-v2` (`v2.1.0`, FIC L1 boot conduit compiler/verifier, stdlib `SessionStart` hook plugin, A/B harness, CLI `fic-v2`)
**Branch / Release:** `fic-runtime-v2` · `FractalStack-v2.4.2-Sealed`
**Sealed Source SHA:** `0d541f3f0326a377a37825b2e5e5e6ad9a593f20`
**Operator Job:** Compile and SHA-256-verify the `523 B` FIC v2.1 L1 boot conduit (`22` cards: `AX-01..15`, `EP-01..07`), run the stdlib-only `SessionStart` hook injector (`boot_injector.py`), and run zero-regex A/B benchmarks from a cold standalone checkout.

- **WHY** it is designed this way: [`./docs/FIC_RUNTIME_V2_SPEC.md`](./docs/FIC_RUNTIME_V2_SPEC.md) · [`./FULL_BUILD_CONTEXT.md`](./FULL_BUILD_CONTEXT.md)
- **WHAT** is true about it: [`./ENGINEERING_REPORT.md`](./ENGINEERING_REPORT.md) · [`./SHIP_MANIFEST.md`](./SHIP_MANIFEST.md) · [`./PACKAGE_AUDIT.md`](./PACKAGE_AUDIT.md)
- **HOW** to run it today: **THIS MANUAL**

```text
┌──────────────────────────────────┐
│  9-Arch Stack: Layer 2 (Runtime) │
│  fic-runtime-v2 (Python >= 3.11) │
└────────────────┬─────────────────┘
                 │ composes vendored
                 ▼
┌──────────────────────────────────┐
│ vendor/afmc-v2 +                 │
│ vendor/fractal-architecture-core │
└────────────────┬─────────────────┘
                 │ emits + injects
                 ▼
┌──────────────────────────────────┐
│ 523B L1 Conduit (22 FIC cards)   │
│ SessionStart boot_injector.py    │
│ (AX-01..15, EP-01..07, <= 950B)  │
└──────────────────────────────────┘
```

---

## §1 · What This Is For

**One outcome:** Produce a verified, SHA-256-pinned `<= 950 B` (hard cap `1,024 B`) L1 boot conduit manifest and a non-bricking Antigravity protojson `SessionStart` hook that injects `[FIC-V2-L1|AFMC2.1|CAP=950B]` into primary sessions only (skipping subagents and duplicate injections).

**Use this branch when:**
- Compiling or verifying `./conduits/fic_l1_boot_conduit.afmc` against `Fractal_Intelligence_Core` (`22` cards).
- Running or staging `./plugins/fic-boot-conduit/` as a standalone stdlib-only `SessionStart` hook.
- Running the zero-regex `:8090` coding A/B harness (`fic-v2 bench`).

**Do NOT use this branch when:**
- Writing arbitrary custom `.afmc` modules unrelated to FIC boot conduits (use [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2)).
- Auditing repository source drift (use [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli)).

**Operational limits (summary — full list in §9):**
- **CRITICAL cold-start finding:** The committed `conduits/fic_l1_conduit_manifest.json` carries scrubbed `abs_path` strings (`$FRACTAL_HOME/brains/...`), while `boot_injector.py` validates `abs_path` against `~/JARVIS_WORKSPACE/Shared_Workspace/KNOWLEDGE_GRAPHS/Fractal_Intelligence_Core` (and ignores `FIC_GRAPH_DIR`). On a fresh standalone clone, `boot_injector.py` logs `FIC_BOOT_MANIFEST_CARD_FIELD_INVALID` and emits `{}` until you either recompile the manifest against the canonical graph path or mount `brains/ars-umbris/Fractal_Intelligence_Core` there (see `SYM-2`).
- Note that `AGENT_BOOT.md` refers to "12 axioms + 4 episodes", whereas the actual committed conduit (`conduits/fic_l1_boot_conduit.compiled.txt` + `conduits/fic_l1_conduit_manifest.json`) contains **22 cards (`AX-01..15` + `EP-01..07`), 523 bytes**.
- No `fic_v2.__main__` exists — invoke `fic-v2` or `python3 -m fic_v2.cli`.

---

## §2 · Before You Start

| Check | Requirement | Verify Command |
|---|---|---|
| Git | `git` >= 2.25 | `git --version` |
| Python | `python3` >= 3.11 + `venv` | `python3 --version` |
| Writable paths | Repo dir + `~/.local/bin` | `test -w . && mkdir -p ~/.local/bin` |
| Optional `bench` | Live System One `:8090` + ACP host + `fasb` (unless `--no-fasb`) | `curl -sf http://127.0.0.1:8090/health` |

---

## §3 · Quick Start (Standalone, Zero Dependency on `main`)

1. Clone **only** this branch:
   ```bash
   git clone --branch fic-runtime-v2 --single-branch \
     https://github.com/leviathan-devops/fractal-intelligence.git fic-runtime-v2
   cd fic-runtime-v2
   ```
2. Bootstrap `.venv`, vendored `fac-py`, `afmc-v2`, `fic-runtime-v2`, and `~/.local/bin/fic-v2`:
   ```bash
   ./bootstrap.sh --harness antigravity   # or: opencode | omp | dsh | mimocode | none
   ```
3. Confirm CLI version:
   ```bash
   fic-v2 --version
   ```
4. Verify the conduit against the bundled `Fractal_Intelligence_Core` graph:
   ```bash
   fic-v2 verify --graph-dir ./brains/ars-umbris/Fractal_Intelligence_Core
   ```
5. Recompile the conduit if `abs_path` mismatches your local graph root:
   ```bash
   fic-v2 compile --graph-dir ./brains/ars-umbris/Fractal_Intelligence_Core
   ```

---

## §4 · Full Procedure (`A-1` .. `A-5`)

### A-1 · Clone and Bootstrap Standalone
- **PRECONDITION:** `python3` >= 3.11 with `venv`.
- **ACTION:** Clone branch `fic-runtime-v2` and run `./bootstrap.sh --harness none`.
- **EXPECTED:** Prints `[fic-runtime-v2-bootstrap] COMPLETE.` and installs `~/.local/bin/fic-v2`.
- **IF NOT:** Check `SYM-1` (missing `fic_v2`, `afmc_v2`, or `fac_core` after silent `pip || true`).
- **PROVES:** Runtime CLI and both vendored Python deps are installed standalone.

### A-2 · Compile the L1 Boot Conduit (`compile`)
- **PRECONDITION:** Readable `.afmc` source (`./conduits/fic_l1_boot_conduit.afmc`) and `Fractal_Intelligence_Core` card directory.
- **ACTION:** Run `fic-v2 compile --conduit ./conduits/fic_l1_boot_conduit.afmc --compiled-out ./conduits/fic_l1_boot_conduit.compiled.txt --manifest ./conduits/fic_l1_conduit_manifest.json --graph-dir ./brains/ars-umbris/Fractal_Intelligence_Core`.
- **EXPECTED:** JSON with `"ok": true`, `"compiler": "afmc_v2.compiler.compile_file"`, `"byte_count": 523` (`<= 950`), `"verified_card_count": 22`, exit `0`.
- **IF NOT:** Check `SYM-3` (`ConduitCompileError`, exit `2`).
- **PROVES:** Compiled conduit and manifest match your local graph directory SHA-256s.

### A-3 · Verify Conduit, Manifest SHA-256 & 22 Certified Cards (`verify`)
- **PRECONDITION:** Compiled conduit, manifest JSON, and graph dir exist.
- **ACTION:** Run `fic-v2 verify --graph-dir ./brains/ars-umbris/Fractal_Intelligence_Core`.
- **EXPECTED:** JSON with `"ok": true`, `"byte_count"`, `"conduit_sha256"`, `"verified_card_count": 22`, exit `0`.
- **IF NOT:** Check `SYM-2` or `SYM-3` (exit `2`).
- **PROVES:** Disk cards, compiled text, and manifest are byte-consistent.

### A-4 · Exercise the `SessionStart` Hook Injector (`hook`)
- **PRECONDITION:** `plugins/fic-boot-conduit/assets/` synced with compiled conduit + manifest whose `abs_path` points to `~/JARVIS_WORKSPACE/Shared_Workspace/KNOWLEDGE_GRAPHS/Fractal_Intelligence_Core`. Set `FIC_BOOT_STATE_DIR` to a scratch directory when testing.
- **ACTION:** Run `FIC_BOOT_STATE_DIR=/tmp/fic_test fic-v2 hook <<< '{"conversationId":"smoke-1"}'` (or `python3 ./plugins/fic-boot-conduit/scripts/boot_injector.py`).
- **EXPECTED:** Emits `{"injectSteps":[{"systemMessage":{"systemMessage":"[FIC-V2-L1|AFMC2.1|CAP=950B]..."}}]}` on primary run, `{}` on repeat `conversationId` or subagent payload, exit `0`.
- **IF NOT:** Check `SYM-2` (`FIC_BOOT_MANIFEST_CARD_FIELD_INVALID`) or `SYM-4` (`FIC_BOOT_*` stderr token).
- **PROVES:** Primary sessions receive `<= 1,024 B` injection once; subagents and corrupted manifests fail safe to `{}` without bricking startup.

### A-5 · Run the Zero-Regex Coding A/B Harness (`bench`)
- **PRECONDITION:** Live `:8090`, ACP model binary, and optional `fasb` (or pass `--no-fasb`).
- **ACTION:** Run `fic-v2 bench [--tasks <ids...>] [--model <id>] [--timeout-sec 60] [--concurrency 3] [--no-fasb] [--out <file>] [--out-jsonl <file>]`.
- **EXPECTED:** JSON summary printed to stdout, exit `0`.
- **IF NOT:** Check `SYM-5` (`LightAcpUnavailableError`, exit `2`).
- **PROVES:** Conduit-enabled vs baseline sessions are evaluated without regex judges.

---

## §5 · What You Should See (Verified Cold-Start Output)

Running `PYTHONPATH=./src:./vendor/afmc-v2/src:./vendor/fractal-architecture-core/fac-py/src python3 -m fic_v2.cli --version`:

```text
fic-v2 2.1.0
```

Cold `boot_injector.py` output **before** matching the canonical graph root (actual run on scrubbed repo):

```text
FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: abs_path mismatch against canonical graph root for fic-ax-01-parent-container-gpu-inpainting
{}
```

Compiled conduit payload (`./conduits/fic_l1_boot_conduit.compiled.txt`, `523` bytes):

```text
[FIC-V2-L1|AFMC2.1|CAP=950B]
SOLVE:parent_before_leaf:pin schemas,ports,exit_walls FIRST;freeze parent;inpaint leaves;async parallel default
TENSOR:ValidMask+Var>0:stratify axes;mask missing valid=false(0 infill);Var(axis)>0 anti-clone;zero regex intent
VETO:-Infinity(fail-closed):EXERCISED_EMPTY|ROW_AS_PROOF|SELF_MIRROR_THEATER|HOOK_CWD_DEFECT|UNTESTED_INFLUENCE_H1
GATES:au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb
DEEP_REF:Fractal_Intelligence_Core via au_read_card[AX-01..15,EP-01..07]
```

---

## §6 · When It Goes Wrong (`SYM-*` Jump Table)

| ID | Symptom | Action |
|---|---|---|
| `SYM-1` | `No module named fic_v2.__main__` or `ModuleNotFoundError` | Use `fic-v2` or `python3 -m fic_v2.cli`. If uninstalled, run `./.venv/bin/pip install --no-build-isolation --no-deps -e ./vendor/fractal-architecture-core/fac-py -e ./vendor/afmc-v2 -e .`. |
| `SYM-2` | `FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: abs_path mismatch` and `{}` on stdout | Mount/copy `./brains/ars-umbris/Fractal_Intelligence_Core` to `~/JARVIS_WORKSPACE/Shared_Workspace/KNOWLEDGE_GRAPHS/Fractal_Intelligence_Core`, recompile with `A-2` targeting that path, and copy the updated conduit + manifest into `plugins/fic-boot-conduit/assets/`. |
| `SYM-3` | `ConduitCompileError` or `FIC_BOOT_MANIFEST_SHA_MISMATCH` (exit `2`) | Re-run `A-2` cleanly so `compiled.txt` and `manifest.json` regenerate together; never hand-edit one file. |
| `SYM-4` | `boot_injector.py` emits `{}` unexpectedly | Read stderr for the exact `FIC_BOOT_*` token (`CONDUIT_SIZE_INVALID`, `MISSING_CONV_ID`, `INVALID_STDIN_JSON`, `GRAPH_OVERRIDE_IGNORED`) and check `FIC_DISABLE_INJECTOR` is unset. |
| `SYM-5` | `fic-v2 bench` exits `2` (`LightAcpUnavailableError`) | Verify `AGY_BIN` / ACP host works (with `AGY_DISABLE_HOOKS=1` in probes) and System One `:8090` is healthy; pass `--no-fasb` if `fasb` is absent. |

---

## §7 · Recovery (Abort · Rollback · Resume)

- **Abort / disable hook immediately:** Set `export FIC_DISABLE_INJECTOR=1` (non-bricking; `boot_injector.py` returns `{}` immediately).
- **Clear dedup markers for re-testing:** Remove `${FIC_BOOT_STATE_DIR:-/tmp/fic_v2_boot_state}`.
- **Rollback:**
  ```bash
  rm -f ~/.local/bin/fic-v2 && rm -rf ./.venv ./state /tmp/fic_v2_boot_state
  ```
- **Resume:** Rerun `fic-v2 verify` (`A-3`) after restoring `./conduits/` and `./plugins/fic-boot-conduit/assets/` from git or recompiling with `A-2`.

---

## §8 · The Second Run & Incremental Use

- Skip reinstalls: `./bootstrap.sh --skip-deps --harness <name>`.
- Copy `./plugins/fic-boot-conduit/` into your Antigravity plugins dir **only after** verifying `A-4` emits `injectSteps` (not `{}`).
- Remember `src/fic_v2/boot_injector.py` and `plugins/fic-boot-conduit/scripts/boot_injector.py` must stay byte-identical.

---

## §9 · Limits & Source-Verified Boundaries

- **Canonical graph root hardcoded in `boot_injector.py`:** `DEFAULT_CANON_GRAPH_DIR` is `Path.home() / "JARVIS_WORKSPACE" / "Shared_Workspace" / "KNOWLEDGE_GRAPHS" / "Fractal_Intelligence_Core"`. Setting `FIC_GRAPH_DIR` logs `FIC_BOOT_GRAPH_OVERRIDE_IGNORED`.
- **Scrubbed manifest fails `boot_injector.py` out-of-the-box:** Because public scrubbing replaces local home paths with `$FRACTAL_HOME`, `hook` emits `{}` until recompiled/mounted per `SYM-2`.
- **No `python3 -m fic_v2` entrypoint:** `src/fic_v2/__main__.py` does not exist; use `fic-v2` or `python3 -m fic_v2.cli`.
- **Silent `pip || true` in `bootstrap.sh`** and no automatic harness JSON merging.
- **22 cards (`AX-01..15`, `EP-01..07`)**, not "12 axioms + 4 episodes" (stale phrasing in older `AGENT_BOOT.md`).
- **Non-bricking fail-closed ABI:** Errors never raise non-zero from `boot_injector.py` on corrupt manifests; they log `FIC_BOOT_*` to stderr and emit `{}`.

---

## §10 · Traps a Stranger Gets Wrong

1. **Expecting `FIC_GRAPH_DIR` to redirect `boot_injector.py`:** It is ignored on purpose (`FIC_BOOT_GRAPH_OVERRIDE_IGNORED`) to block untrusted graph redirection.
2. **Updating `conduits/` without copying to `plugins/fic-boot-conduit/assets/`:** `boot_injector.py` loads `../assets/` when `plugin.json` sits beside it.
3. **Testing `hook` twice with the same `conversationId`:** Second call returns `{}` by design (re-injection suppression).
4. **Testing `hook` with `parentConversationId` or `/subagents/` in `transcriptPath`:** Subagents are intentionally skipped (`{}`).

---

## §11 · Command, Asset, Env & Harness Reference

### Complete Directory & Asset Map

| Path | Contents |
|---|---|
| `src/fic_v2/` | `cli.py`, `conduit_compiler.py`, `boot_injector.py`, `ab_harness.py` |
| `conduits/` | `fic_l1_boot_conduit.afmc`, `.compiled.txt` (`523 B`), `fic_l1_conduit_manifest.json` (`22` cards) |
| `plugins/fic-boot-conduit/` | Standalone Lock-1 `SessionStart` plugin (`plugin.json`, `hooks.json`, `assets/`, `scripts/boot_injector.py`) |
| `vendor/` | Vendored `afmc-v2` + `fractal-architecture-core` |
| `docs/` | `FIC_RUNTIME_V2_SPEC.md`, `git_worktree_graph.json` |
| `brains/ars-umbris/` | `Fractal_Intelligence_Core`, `Fractal_Architecture_Stack` |
| `brains/semantica/` | `fractal-intelligence-core`, `fractal-intelligence-core-failures` |
| `brains/codebase-graphs/fic-runtime-v2/` | Plane-5 AST/call graph |
| `brains/build-logs/` | Scrubbed durable-facts & build-state digests |
| `skills/` | `fractal-consciousness`, `afmc-v2-compiler`, `fia-tensor-kernel` |
| `harnesses/` | Rules snippets & `env.example` for 5 harnesses |

### CLI Verbs, Env Vars & Exit Codes

- **Verbs (`fic-v2` / `python3 -m fic_v2.cli`):** `compile` · `verify` · `hook` · `bench` (plus `--version`, `-h`)
- **Exit codes:** `0` ok (note: `hook` also exits `0` with `{}` on fail-closed suppression) · `2` `ConduitCompileError` / `LightAcpUnavailableError` / `ValueError`
- **Env vars:** `FIC_DISABLE_INJECTOR` · `FIC_BOOT_STATE_DIR` · `FIC_GRAPH_DIR` (ignored by `boot_injector.py`, used by compiler defaults) · `FRACTAL_AU_DIR` · `FRACTAL_PACKAGES_DIR` · `AGY_BIN` · `AGY_CT_SANDBOX` · `AGY_DISABLE_HOOKS` · `FIC_AB_MODEL`

### Multi-Brain & 5-Harness Wiring

1. Run `./bootstrap.sh --harness <antigravity|opencode|omp|dsh|mimocode>` to symlink the 3 bundled skills.
2. Merge `./harnesses/<harness>/AGENTS.snippet.md` into your harness rules.
3. For Antigravity `SessionStart` injection, mount `./plugins/fic-boot-conduit/` after completing `SYM-2`.

### Verification Checklist

- [ ] `fic-v2 --version` prints `fic-v2 2.1.0` and exits `0`.
- [ ] `conduits/fic_l1_boot_conduit.compiled.txt` is `523` bytes (`<= 950 B` target, `<= 1024 B` cap).
- [ ] After `SYM-2` setup, `fic-v2 hook` emits `injectSteps` once and `{}` on repeat `conversationId`.

---

## §12 · Fresh-Operator Drill Record

- **Walked cold:** `python3 -m fic_v2.cli --version` (exit `0`, `fic-v2 2.1.0`), `FIC_BOOT_STATE_DIR=/tmp/fi_boot_drill_state python3 ./plugins/fic-boot-conduit/scripts/boot_injector.py <<< '{"conversationId":"cold-drill-1"}'` (exit `0`, emitted `FIC_BOOT_MANIFEST_CARD_FIELD_INVALID` + `{}` — captured as `SYM-2`), `bash -n ./bootstrap.sh` (exit `0`).
- **Source-verified findings:** Confirmed 22 cards (`AX-01..15`, `EP-01..07`) / `523` bytes, no `__main__.py`, and scrubbed manifest `abs_path` mismatch.

---

## Navigation

- **Full Bundled Stack:** [`main`](https://github.com/leviathan-devops/fractal-intelligence)
- **Sibling Branches:** [`fractal-architecture-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-architecture-core) · [`fia-fta-core`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-fta-core) · [`jesl-v3-kernel`](https://github.com/leviathan-devops/fractal-intelligence/tree/jesl-v3-kernel) · [`afmc-v2`](https://github.com/leviathan-devops/fractal-intelligence/tree/afmc-v2) · [`fasb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fasb-cli) · [`fisb-cli`](https://github.com/leviathan-devops/fractal-intelligence/tree/fisb-cli) · [`fia-engine`](https://github.com/leviathan-devops/fractal-intelligence/tree/fia-engine) · [`fractal-intel-mcp`](https://github.com/leviathan-devops/fractal-intelligence/tree/fractal-intel-mcp)
