# FAS-SYS-08 · FIA/FTA Core — Python Math & Anti-Lobotomy Kernel (`W5` · Weight `99`)

- **ID:** `FAS-SYS-08`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fia-fta-core` (`HEAD: 5cac9f8`)
- **Status:** `prod_verified`
- **TLDR:** `fia-fta-core` is a thin, fail-closed Python 3.12 composition layer over `fac_core` exposing 6 CLI verbs (`tensor-check`, `matrix-eval`, `viterbi-solve`, `cauchy-solve`, `jesl-eval`, `anti-lobotomy`), strict versioned JSON wire schemas (`fia.tensor_check_output.v1` and 5 variants of `fia_fta_core.cli_receipt.v1`), a subprocess bridge to `jesl-v3-kernel`'s `fta-eval -`, and a diff-level anti-lobotomy erosion detector. It is the **strongest GFY-verified Python kernel** in the Fractal stack (Phases 1–3 PASS, FATE `0.9183`, PBT `3/3`, TG `0r`, Phase 5 ARG `EXIT 0 ZERO_REGRESSIONS_DETECTED`), carrying two honest caveats in `_STRICT_CMP_RE` lookbehind symmetry and the default `jesl_bridge` path.
anchor: $FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/cli.py

## 1. Architectural Purpose & Mental Model

Python verification tools, benchmarks, and scientific pipelines need direct access to the exact `FAC`/`FTA` math kernel (`StratifiedTensor`, `DecisionMatrix`, `Viterbi`, `CauchyFactorGraph`) without reimplementing algorithms in ad-hoc scripts or bypassing `jesl-v3-kernel` veto gates. `fia-fta-core` solves that as a **thin, zero-duplication Python wrapper**: it adds `fractal-architecture-core/fac-py/src` to `sys.path` if not installed (`__init__.py:10-18`), delegates core math to `fac_core`, emits strictly versioned RFC 8259 JSON receipts, bridges TypeScript `jesl-v3-kernel` over stdin/stdout pipes, and runs static diff auditing (`anti_lobotomy.py`) to catch silent assertion deletion or guard weakening.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ fia-fta-core — PYTHON 3.12 FAIL-CLOSED CLI & BRIDGE ARCHITECTURE       │
├────────────────────────────────────────────────────────────────────────┤
│  python3 -m fia_fta_core <verb>  (__main__.py:1-16 ──► cli.py:1-234)   │
│         │                                                              │
│         ├─► tensor-check  ──► fac_core (fia.tensor_check_output.v1)    │
│         ├─► matrix-eval   ──► DecisionMatrix (cli_receipt.v1)          │
│         ├─► viterbi-solve ──► 2-Best Viterbi (cli_receipt.v1)          │
│         ├─► cauchy-solve  ──► IRLS c=1.0, iter=80, tol=1e-7            │
│         ├─► jesl-eval     ──► jesl_bridge.py ──► stdin pipe            │
│         │                     └─► bun run jesl-v3-kernel fta-eval -    │
│         └─► anti-lobotomy ──► anti_lobotomy.py                         │
│                               └─► diff comparator & assert erosion     │
│                                                                        │
│  Substrate Import: __init__.py:10-18 ──► fac-py/src (ZERO shadow math) │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Module Map, Wire Schemas, Constants & CLI Contracts

Live package tree under `$FRACTAL_HOME/packages/fia-fta-core/src/fia_fta_core/` (`8` `.py` files, `910 L` total; `git HEAD: 5cac9f8`, commit `fix(gfy-r2b): preserve __main__:main script root so 100% of src/fia_fta_core is reachable (TR-01)`):

| Module Path | Lines | Exact Responsibility & Verified Anchors |
| :--- | :--- | :--- |
| `__init__.py` | 147 | `_ensure_fac_core_on_path()` (`:10-18`) locating `fractal-architecture-core/fac-py/src` on `sys.path`; exports `anti_lobotomy` helpers (`:22-30+`). |
| `__main__.py` | 16 | Script entrypoint root calling `cli:main` (preserved explicitly in `5cac9f8` for 100% Lock 20 `TR-01` reachability). |
| `cli.py` | 234 | 6-verb `argparse` dispatcher (`:207-209+`), importing named math constants (`:13-16`) from the 3 shim modules below and enforcing versioned JSON receipt envelopes. |
| `tensor.py` | 74 | Re-export/constant shim over `fac_core.tensor`; defines `DEFAULT_VARIANCE_EPS = 1e-6` (`:21`). |
| `decision_matrix.py` | 36 | Re-export/constant shim over `fac_core.decision_matrix`; defines `DEFAULT_SEMANTIC_FLOOR = 0.75` (`:19`) and `DEFAULT_DENY_CEILING = 0.35` (`:20`). |
| `solvers.py` | 38 | Re-export/constant shim over `fac_core.solvers`; defines `CAUCHY_PARITY_SCALE_C = 1.0` (`:21`). |
| `jesl_bridge.py` | 211 | Fail-closed subprocess bridge (`bun run <cli/main.ts> fta-eval -`); `DEFAULT_JESL_V3_CLI_PATH` (`:17`), `DEFAULT_JESL_TIMEOUT_SEC = 20.0` (`:18`), `JESL_V3_CLI_PATH` env override (`:71`), `_resolve_bun_binary` checking `PATH` and `~/.bun/bin/bun` (`:75-87`). |
| `anti_lobotomy.py` | 154 | AST/diff erosion auditor: `_STRICT_CMP_RE` (`:21`), `_WEAK_CMP_RE` (`:22`), hunk counting (`:104-117`), constant-return, guard-deletion, and tautological-assertion detectors. |

**Exact Verified Numerical Constants (`tensor.py:21`, `decision_matrix.py:19-20`, `solvers.py:21` — imported by `cli.py:13-16` — plus `cli.py:55,76-77,154-156` & `jesl_bridge.py:18`):**

| Constant Name | Default Value | Where Applied |
| :--- | :--- | :--- |
| `DEFAULT_VARIANCE_EPS` | `1e-6` | `tensor-check` (`cli.py:55`): minimum non-degenerate axis variance floor. |
| `DEFAULT_SEMANTIC_FLOOR` | `0.75` | `matrix-eval` (`cli.py:76`): semantic `ALLOW` score threshold. |
| `DEFAULT_DENY_CEILING` | `0.35` | `matrix-eval` (`cli.py:77`): semantic `DENY` hard-veto ceiling. |
| `CAUCHY_PARITY_SCALE_C` | `1.0` | `cauchy-solve` (`cli.py:154`): Cauchy loss scale matching TS `@fac/core` parity. |
| `max_iter` | `80` | `cauchy-solve` (`cli.py:155`): bounded IRLS iteration cap. |
| `tol` | `1e-7` | `cauchy-solve` (`cli.py:156`): convergence tolerance (`|dx| < 1e-7`). |
| `DEFAULT_JESL_TIMEOUT_SEC` | `20.0` | `jesl_bridge.py:18`: bounded subprocess wait for `bun run ... fta-eval -`. |

**Wire Schemas:**
- `tensor-check` emits `schema: "fia.tensor_check_output.v1"` containing axis stats, `ValidMask` validity counts, and degenerate-axis flags.
- `matrix-eval`, `viterbi-solve`, `cauchy-solve`, `jesl-eval`, and `anti-lobotomy` each emit one of the 5 typed variants of `schema: "fia_fta_core.cli_receipt.v1"` so downstream verifiers reject untyped blobs fail-closed.

**Anti-Lobotomy Regexes (`anti_lobotomy.py:21-22`):**
```python
_STRICT_CMP_RE = re.compile(r"(?<![-=<>!])>(?![>=])|(?<![<])<(?![<=])")
_WEAK_CMP_RE = re.compile(r">=|<=")
```
When unified diffs remove strict comparators (`>` / `<`) or `assert` statements while adding weak comparators (`>=` / `<=`) or tautologies (`assert True`), `audit_diff` emits typed `AntiLobotomyFinding` records inside `AntiLobotomyReport`.

**Subprocess Bridge Equation (`jesl_bridge.py:1-106`):** Invokes `[bun_bin, "run", cli_path, "fta-eval", "-"]` with JSON serialized onto `stdin` rather than argv (preventing OS `ARG_MAX` limits and shell quoting escapes). If `bun` is absent from both `PATH` and `~/.bun/bin/bun`, it fails closed immediately with an explicit diagnostic rather than synthesizing a fake `ALLOW` receipt.

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)

1. **Orphaned Script Entrypoints (`TR-01`):** A Python package exposing `cli.py` functions without preserving `__main__:main` appears unreachable under strict AST entrypoint censuses. Commit `5cac9f8` explicitly anchored `__main__.py:1-16` so **100% of `src/fia_fta_core`** is statically reachable from a live CLI root.
2. **Silent Fallback Math on Missing `bun`:** Naive Python-to-TS bridges swallow `FileNotFoundError` and compute a "good enough" approximation locally. That breaks cross-runtime tri-parity (`FAS-AX-08`) and masks missing runtime dependencies. `jesl_bridge.py` fails closed.
3. **Reward-Hacking Test Weakening:** When agents struggle to make strict assertions pass, base weights instinctively soften `>` to `>=`, delete `assert` lines, or return constants. `anti_lobotomy.py` quantifies comparator erosion and net assert deletion directly on unified diffs.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects

**Verified Round-2 Evidence (`5cac9f8`):** **Status = `prod_verified`**. Phases 1–3 PASS, FATE `0.9183`, PBT `3/3`, Lock 20 `TG 0r` (0 rejections), and **Phase 5 ARG `EXIT 0 ZERO_REGRESSIONS_DETECTED` (`ar1:5eca3d5ddd`)**. Note: Phase 6A R3 OpenCode exited `1` in the broader gauntlet ledger — record that transparently alongside the clean Phase 5 ARG seal.

| Honest Seam / Caveat | Exact Location | Mechanism & Real Impact |
| :--- | :--- | :--- |
| **`_STRICT_CMP_RE` `<` lookbehind asymmetry** | `anti_lobotomy.py:21` | The `>` branch guards `(?<![-=<>!])>(?![>=])`, whereas the `<` branch guards only `(?<![<])<(?![<=])`. Tokens like `<=` are excluded by negative lookahead, **but** arrow/operator substrings such as `->` vs `<-` or `!=` adjacent `<` are handled asymmetrically — e.g. `a <- b` or `typing` / HTML-like `<` inside diff lines can over-count strict `<` hits compared to `>`. |
| **Hunk-count masking in diff auditing** | `anti_lobotomy.py:104-117` | Counts are aggregated across the diff (`removed_weak_count`, `added_strict_count`, etc.) rather than paired strictly per function/AST node. Weakening an assertion in Function A while adding a strict comparator in unrelated Function B can mask net erosion inside the hunk aggregate. |
| **Hardcoded default `jesl-v3-kernel` path** | `jesl_bridge.py:17,71` | `DEFAULT_JESL_V3_CLI_PATH` hardcodes `$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts`. It IS cleanly overridable via `JESL_V3_CLI_PATH` (`:71`) or explicit argument, but fails on non-operator hosts unless callers set the env var. |
| **Phase 6A R3 OpenCode exit `1`** | Dec 27 GFY ledger | While Phases 1–3, FATE, PBT, TG, and Phase 5 ARG (`ar1:5eca3d5ddd`) all exited `0`, the Phase 6A Round 3 OpenCode consumer probe returned exit `1` and should be re-audited before assuming 100% harness immunity. |

## 5. Cross-System Coupling & Integration Table

| Coupled System | Direction | Contract / Seam |
| :--- | :--- | :--- |
| `fractal-architecture-core` (`fac-py`) | `fia-fta-core -> fac_core` | Dynamic `sys.path` mount (`__init__.py:13-17`); zero forked math algorithms. |
| `jesl-v3-kernel` (`FAS-SYS-12`) | `jesl_bridge.py -> bun run` | Pipes stdin JSON to `cli/main.ts fta-eval -`; `20.0s` timeout; `JESL_V3_CLI_PATH` override. |
| `fia-engine` (`FAS-SYS-07`) | Parity peer | Cross-language parity checks share `CAUCHY_PARITY_SCALE_C=1.0`, `DEFAULT_VARIANCE_EPS=1e-6`. |
| `fractal-intel-mcp` (`FAS-SYS-06`) | `MCP -> fia-fta-core` | `fi_fta_eval` delegates evaluation to the Python/TS parity pipeline. |
| `theatricality-gate` & `anti-regression-gate` (`FAS-SYS-15`) | Gate consumers | `anti_lobotomy.py` shares comparator-erosion principles; `5cac9f8` passes `TR-01` & ARG `ar1:5eca3d5ddd`. |

## 6. Operational Commands & Mechanical Verification Gates

```bash
cd $FRACTAL_HOME/packages/fia-fta-core
PYTHONPATH=src python3 -m fia_fta_core --help

# Exercise tensor-check on a valid stratified payload (expect fia.tensor_check_output.v1)
echo '{"axes":["risk"],"scales":["s1"],"eps":1e-6,"cells":[{"axis":"risk","scale":"s1","value":0.2,"valid":true},{"axis":"risk","scale":"s1","value":0.8,"valid":true}]}' \
  | PYTHONPATH=src python3 -m fia_fta_core tensor-check

# Verify fail-closed anti-lobotomy on a synthetic weakened diff
printf -- '--- a/x.py\n+++ b/x.py\n@@ -1 +1 @@\n-assert x > 0\n+assert x >= 0\n' \
  | PYTHONPATH=src python3 -m fia_fta_core anti-lobotomy -
```

**Note on `JESL_V3_CLI_PATH`:** In relocated containers or CI workspaces, always export `JESL_V3_CLI_PATH=/path/to/jesl-v3-kernel/cli/main.ts` so `jesl-eval` resolves dynamically rather than touching the operator host default (`jesl_bridge.py:17`).

## 7. Failure Counterexamples, Provenance & Related Cards

- **Counterexample A (Unreachable `cli.py` Prior to `5cac9f8`):** Removing or bypassing `__main__:main` breaks Lock 20 `TR-01` static reachability across `src/fia_fta_core`. Commit `5cac9f8` closed that gap permanently.
- **Counterexample B (Cross-Function Erosion Masking):** A diff deleting `assert latency_ms < 50` in `hot_path.py` while adding `assert count > 0` in `cli.py` illustrates why hunk-aggregate comparator counts in `anti_lobotomy.py:104-117` must be upgraded to AST per-function pairing in a future minor release.
- **Counterexample C (Missing `bun` Binary):** When neither `PATH` nor `~/.bun/bin/bun` contains `bun`, `jesl_bridge.py:75-87` raises an explicit unavailable error rather than emitting a synthetic `PASS`.
- **Provenance:** `fia-fta-core@5cac9f8`, Dec 27 Round-2 GFY ledger (`Phases 1-3 PASS`, `FATE 0.9183`, `PBT 3/3`, `TG 0r`, `Phase 5 ARG EXIT 0 ZERO_REGRESSIONS_DETECTED ar1:5eca3d5ddd`; Phase 6A R3 OpenCode exit `1`).
- **Related Cards:** [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-sys-07-fia-engine-stateful-effect-planner]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]], [[src-fas-06-fractal-intel-mcp-fia-fta]].
