# FAS-SYS-09 · FIC Runtime v2 — 553B Boot Conduit & Coding A/B Harness (`W5` · Weight `99`)

- **ID:** `FAS-SYS-09`
- **Category:** `Macro System`
- **Weight Tier:** `W5`
- **Repo:** `fic-runtime-v2` (`HEAD: 6f81b7e`)
- **Status:** `verified_with_caveats`
- **TLDR:** `fic-runtime-v2` compiles the `Fractal_Intelligence_Core` canon into a **553-byte** L1 boot conduit (`2.212%` Lock-18 overhead, SHA-256 `190f6bd2...`, anchoring `18 + 3 = 21` verified disk cards — awaiting recompile for `FIC-AX-15` & `FIC-EP-07`) via `afmc_v2.compiler.compile_file()`, injects it idempotently at `SessionStart` using a byte-identical stdlib-only hook (`813a034ebd265438`), and grades its live behavioral lift with a cold persistent-ACP coding A/B harness (conjunctive gate: `pytest_ok and fasb_gate_ok and semantic_score >= 0.70`; reported `total_score = 0.40*pytest + 0.20*fasb + 0.40*:8090`). FATE recorded `0.8834` with A/B lift `ab1:44bf25e56386` (`Δ=+0.9114`), though Phase 5 ARG flagged `KEY2` and the halved `60.0s` default timeout in `ab_harness.py:419`.
anchor: $FRACTAL_HOME/packages/fic-runtime-v2/src/fic_v2/conduit_compiler.py

## 1. Architectural Purpose & Mental Model

Injecting a 25 KB prose manifesto into every `SessionStart` hook burns Lock-18 prompt budget, triggers the Hydrogen Cliff (`0/24` adherence on verbose prose/XML), and invites drift whenever someone edits the prompt by hand without verifying that every referenced knowledge card still exists on disk. `fic-runtime-v2` turns boot injection into a **compiled, measured, self-verifying conduit**:
1. **Compile:** `conduit_compiler.py` delegates 100% of parsing, ref-checking, and packing to `afmc_v2.compiler.compile_file()`, producing a `553 B` UTF-8 L1 conduit + a `13,297 B` manifest (`fic_l1_conduit_manifest.json`) proving every anchored card exists on disk.
2. **Inject:** `boot_injector.py` (zero third-party imports, stdlib-only `286L`) runs inside `SessionStart`, emitting Antigravity protojson `injectSteps` exactly once per top-level session while skipping subagents and foreign-CWD traps.
3. **Prove Lift:** `ab_harness.py` executes isolated paired `control` vs `treatment` trials in fresh `ColdLightAcpSession` temp repo copies and grades them mechanically — banning vibes or self-graded LLM prose.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ fic-runtime-v2 — COMPILE -> INJECT -> MEASURE LOOP                     │
├────────────────────────────────────────────────────────────────────────┤
│  conduits/fic_l1_boot_conduit.afmc (2,180 B)                           │
│         │                                                              │
│         ▼  conduit_compiler.py (100% delegates to afmc_v2.compile_file)│
│  fic_l1_boot_conduit.compiled.txt  (553 B = 2.212% Lock-18, <=950B)    │
│    SHA-256: 190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a...      │
│    Anchors: 18 + 3 = 21 cards (AX-01..12, EP-01..06, +AX-13/async/14)  │
│         │                                                              │
│         ├──► plugins/fic-boot-conduit/scripts/boot_injector.py (286L)  │
│         │    (byte-identical SHA 813a034ebd265438 w/ src/fic_v2/)      │
│         │    SessionStart ──► emit protojson {injectSteps} | fail {}   │
│         │                                                              │
│         └──► ab_harness.py (659L, ColdLightAcpSession, PGID cleanup)   │
│              total_score = 0.40*pytest + 0.20*fasb + 0.40*:8090        │
│              passed = pytest_ok AND fasb_gate_ok AND sem >= 0.70       │
│              Measured FATE lift: Δ = +0.9114                           │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Module Map, Conduit Spec, Hook ABI & Grading Formula

Live repository `$FRACTAL_HOME/packages/fic-runtime-v2/` (`git HEAD: 6f81b7e`, commit `fix(gfy-r2): lazy-resolve DEFAULT_LIGHT_MODEL via PEP 562 __getattr__ and unify 60s default idle watchdog across ab_harness & cli`):

| File Path | Lines / Bytes | Verified Facts & Anchors |
| :--- | :--- | :--- |
| `src/fic_v2/conduit_compiler.py` | 482L / 20,339B | Delegates 100% to `afmc_v2.compiler.compile_file()`. `HARD_CAP=1024B`, `DEFAULT_TARGET_CAP=950B`. |
| `src/fic_v2/boot_injector.py` | 286L / 11,207B | Stdlib-only hook (`SHA: 813a034ebd265438`). Byte-identical copy at `plugins/fic-boot-conduit/scripts/boot_injector.py`. |
| `src/fic_v2/ab_harness.py` | 659L | PEP 562 `__getattr__` lazy `DEFAULT_LIGHT_MODEL` (`:66-69`), `ColdLightAcpSession` (`start_new_session=True`, `PyStreamWatchdog`, `NDJSON_PROTOCOL_CORRUPT`, PGID cleanup), `timeout_sec=60.0` (`:419`). |
| `src/fic_v2/cli.py` | 94L | Subcommands `compile`, `verify`, `hook`, `bench` (`--timeout-sec` default `60.0` at `:45`, `--concurrency` default `3` at `:46`). |
| `conduits/fic_l1_boot_conduit.compiled.txt` | 553B | Compiled UTF-8 conduit (`SHA-256: 190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c`). Mirrored identically inside `plugins/fic-boot-conduit/assets/`. |
| `conduits/fic_l1_conduit_manifest.json` | 13,297B | Full disk anchor manifest covering `21` verified `Fractal_Intelligence_Core` cards. |

**Lock-18 Budget & Card Coverage:**
$$\text{Overhead}_{\text{Lock18}} = \frac{553\text{ B}}{25{,}000\text{ B}} = 2.212\% \quad (< 5\%\text{ hard bar, } < 950\text{ B target, } < 1{,}024\text{ B cap})$$
The live `553 B` compiled conduit (`SHA-256: 190f6bd2...`) anchors `18 + 3 = 21` verified cards: `AX-01..12`, `EP-01..06`, `+AX-13`, `+async-parallel`, and `+AX-14`. It **awaits its next recompile** to incorporate `FIC-AX-15` (`SOPK v3`) and `FIC-EP-07` (`Hybrid FATE Kernel Pipe`), which were added in `Fractal_Intelligence_Core v1.1/v1.2`.

**`boot_injector.py` Host Safety Invariants:**
1. **Foreign-CWD Resilience:** Resolves `assets/fic_l1_boot_conduit.compiled.txt` relative to `_HERE` (`Path(__file__).resolve().parent`), never `os.getcwd()`.
2. **Subagent & Dedupe Filtering:** Skips subagent invocations and tracks session dedupe without treating plain `USER_INPUT` turns as fresh boots.
3. **Fail-Closed Protojson ABI:** On any missing asset, malformed stdin, or read failure, emits `{}` (never crashes `SessionStart` or leaks stack traces into model context). On valid top-level boot, emits `injectSteps`.

**PEP 562 Dynamic Model Resolution (`ab_harness.py:62-69`):** Replaces hardcoded Gemini codenames (`FAS-AX-16`) by lazily calling `resolve_dynamic_light_model("medium", env_var="FIC_AB_MODEL")` on attribute access to `DEFAULT_LIGHT_MODEL`.

**Coding A/B Grading Metric & Conjunctive Pass Predicate (`ab_harness.py:475-478,511`):**
The harness reports a combined metric:
$$\text{total\_score} = 0.40 \cdot s_{\text{pytest}} + 0.20 \cdot s_{\text{fasb}} + 0.40 \cdot s_{\text{8090\_noul\_3clause}}$$
However, `total_score >= 0.70` is **NOT** the pass condition! Line `:511` enforces a strict conjunctive boolean gate:
```python
passed = bool(code_eval["pytest_ok"] and fasb_gate_ok and sem_eval["semantic_score"] >= 0.70)
```
Consequently, a trial with `pytest = 1`, `fasb = 1`, and `semantic_score = 0.25` achieves `total_score = 0.70` yet **STILL FAILS** (`passed = False`) because `0.25 < 0.70`. Each trial copies `task.repo_fixture_dir` into a fresh `TemporaryDirectory` (`ab_harness.py:427-429`), spawns an isolated `ColdLightAcpSession` (`init_timeout_sec=min(30.0, max(8.0, timeout_sec))` at `:442`), subtracts session init elapsed time from the remaining turn budget (`rem = max(15.0, timeout_sec - (monotonic() - t0))` at `:444`), and tears down the entire process group in `finally: sess.close()` (`:449-450`).

## 3. Why Base Weights / Naive Designs Fail Here (`impulse_root`)

1. **Prose Bloat & Hydrogen Cliff:** Verbose system instructions hit the empirical Hydrogen Cliff (`0/24` compliance in `afmc-v2`'s 99-trial bench). Compressing 21 disk cards down to `553 B` of structured triggers keeps context overhead at `2.212%` while maintaining `100%` deep-card traceability.
2. **Import-Time Hardcoded Model Freezing:** Prior revisions evaluated `DEFAULT_LIGHT_MODEL = resolve_...()` at import time, risking stale pins or breaking unit imports without `agy-resolve-model`. PEP 562 `__getattr__` (`ab_harness.py:66-69`) defers resolution cleanly until runtime use.
3. **Orphaned ACP Child Processes:** Spawning `agy acp` without `start_new_session=True` and PGID cleanup leaves zombie processes eating memory and API quota after a timeout. `ColdLightAcpSession` enforces group teardown inside `finally:`.

## 4. Micro-Nuances, Edge Traps & Brutally Honest Open Defects

**Verified Round-2 Evidence (`6f81b7e`):** FATE `0.8834`, live A/B proof `ab1:44bf25e56386` showing **`Δ = +0.9114`** lift, PBT `4/4`, Lock 20 `TG 0r`, and host deploy SHA parity `813a034ebd265438` (confirmed byte-identical between `src/fic_v2/boot_injector.py` and `plugins/fic-boot-conduit/scripts/boot_injector.py`). Current status is **`verified_with_caveats`**.

| Honest Seam / Defect | Exact Location | Mechanism & Real Impact |
| :--- | :--- | :--- |
| **`timeout_sec=60.0` halved from `120s` + init subtraction** | `ab_harness.py:419,444,524,358,633` & `cli.py:45` | Commit `6f81b7e` unified `timeout_sec` to `60.0s` — half the previous `120s` budget. Worse, line `:444` subtracts cold ACP initialization time (`up to 30s`) from `60s`, leaving slow live tasks as little as `15s–30s` before watchdog cutoff. Phase 5 Macro ARG flagged this explicitly (`AB_TIMEOUT_DEFAULT_HALVED`). |
| **Unsigned `TrialReceipt` inside repo** | `ab_harness.py` | Repo-emitted `TrialReceipt` JSON/JSONL records are **unsigned** plain files. The `ab1:` HMAC signature (`ab1:44bf25e56386`) is applied externally by FATE's wrapper — not inside `fic-runtime-v2` itself. |
| **No runtime re-hash of 21 AU cards inside hook** | `boot_injector.py` | To keep `SessionStart` fast and stdlib-only, `boot_injector.py` injects the precompiled `553 B` asset without re-hashing all 21 live `Ars Umbris` card files on disk at every boot. Drift detection depends on running `fic-v2 verify`. |
| **Conduit pending recompile for `FIC v1.1/v1.2`** | `conduits/fic_l1_boot_conduit.compiled.txt` | Live `553 B` asset (`SHA-256: 190f6bd2...`) covers `21` refs (`AX-01..14`, `EP-01..06`, `+async-parallel`). Awaits next recompile to incorporate `FIC-AX-15` (`SOPK v3`) and `FIC-EP-07` (`Hybrid FATE Kernel Pipe`). |
| **Phase 5 ARG `KEY2`** | Dec 27 GFY ledger | Remains open alongside `AB_TIMEOUT_DEFAULT_HALVED`. |

## 5. Cross-System Coupling & Integration Table

| Coupled System | Direction | Contract / Seam |
| :--- | :--- | :--- |
| `afmc-v2` (`FAS-SYS-10`) | `conduit_compiler.py -> compile_file()` | 100% delegation to `afmc_v2.compiler.compile_file()` — zero duplicate parser/linker logic. |
| `Fractal_Intelligence_Core` (`Brain 2`) | Compile-time link verification | Anchors 21 live cards (`AX-01..12`, `EP-01..06`, `+AX-13`, `+async-parallel`, `+AX-14`). |
| `agy-resolve-model` (`FAS-AX-16`) | `ab_harness.py:62-69` | Dynamic light-tier resolution (`env_var="FIC_AB_MODEL"`). |
| `fasb-cli` (`FAS-SYS-04`) | `ab_harness -> fasb` | Supplies `0.20` weight in coding A/B grade formula. |
| System One `:8090` (`FAS-SYS-16`) | `ab_harness -> :8090` | Supplies `0.40` weight via 3-clause `noul` semantic evaluation. |
| `FATE v4.4` (`FAS-SYS-14`) | Wrapper attestation | Wraps unsigned `TrialReceipt` outputs in signed `ab1:` evidence tokens. |

## 6. Operational Commands & Mechanical Verification Gates

```bash
cd $FRACTAL_HOME/packages/fic-runtime-v2

# Verify byte-identical hook deployment parity and 553B compiled conduit SHA-256
sha256sum src/fic_v2/boot_injector.py plugins/fic-boot-conduit/scripts/boot_injector.py
sha256sum conduits/fic_l1_boot_conduit.compiled.txt plugins/fic-boot-conduit/assets/fic_l1_boot_conduit.compiled.txt

# Verify compiled conduit against live 21-card manifest and test SessionStart hook ABI
PYTHONPATH=src python3 -m fic_v2.cli verify
echo '{}' | PYTHONPATH=src python3 -m fic_v2.cli hook
```

**Before Closing Caveats:** Restore activity-reset idle watchdog semantics decoupled from a halved `60s` total wall-clock cap (stopping init subtraction from starving live coding trials), add optional `--verify-live-cards` drift checks in CI, and rerun Phase 5 ARG `KEY2`.

## 7. Failure Counterexamples, Provenance & Related Cards

- **Counterexample A (Foreign-CWD Hook Failure):** Earlier hooks using relative paths (`./assets/...`) silently emitted empty strings when `SessionStart` fired from `/tmp` or a nested repo. Anchoring to `_HERE` eliminated CWD-induced silent boot loss.
- **Counterexample B (Self-Mirroring Benchmark):** Unlike quarantined `afmc_bench_v3` (Dec 17 autopsy), `ab_harness.py` executes real coding edits inside copied temp repos graded by external `pytest` + `fasb` + `:8090` 3-clause `noul`.
- **Counterexample C (Init-Starved Coding Trial):** Under a slow cold ACP boot taking `28s`, `timeout_sec=60.0` leaves only `32s` for reasoning, editing, and testing (`ab_harness.py:444`). Operators running complex tasks should pass `--timeout-sec 120` explicitly until the default is fixed.
- **Provenance:** `fic-runtime-v2@6f81b7e`, Dec 27 Round-2 GFY ledger (`FATE 0.8834`, `ab1:44bf25e56386 Δ=+0.9114`, `PBT 4/4`, `TG 0r`, `boot_injector SHA 813a034ebd265438`, `conduit SHA 190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c`).
- **Related Cards:** [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]], [[fas-sys-11-afmc-v3-dual-plane-bytecode-vm-blueprint]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]], [[fas-ep-01-dec17-overnight-theater-quarantine-autopsy]], [[fas-ep-10-hydrogen-cliff-and-weight-computer-empirical-discovery]], [[src-fas-07-fic-runtime-v2-and-afmc-v2]].
