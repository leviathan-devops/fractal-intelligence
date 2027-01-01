# BUILD REPORT — `fic-runtime-v2` `v2.1.1` (SPG v4 Grounded Release Record)

## 1. Build Summary & FATE v3.0 Gate Matrix

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repository:** `$FRACTAL_HOME/packages/fic-runtime-v2`
- **Branch / Commit:** `main` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`f99919e`)
- **Verified Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **Deployment Fingerprint:** `2f34ee2079de45e954e7c213`
- **Release Gate Verdict:** `RELEASE_GATE_UNLOCKED` (`full_fate_pbt_verified=True`, `warnings=[]`)
- **Generated UTC:** `2026-12-24T05:57:41Z`

| Gate | Receipt / Auditor | Verdict / Value |
| :--- | :--- | :--- |
| Phase A Full Test Census (`pa1:`) | `reports/fic-runtime-v2_phase_a_census.json` | `FULL_CENSUS_PASS` (`1/1` suites, `erosion=TEST_EROSION_OK`) |
| Stage 1.5 PBT Gate (`pbt1:`) | `reports/fic-runtime-v2_stage15_pbt_receipt.json` | `PASS` (`132` trials, `4/4` mutants, `chain_valid=True`) |
| Phase B Isolated Runtime (`pb1:`) | `reports/fate-fic-runtime-v2-66505_phase_b_receipt.json` | `class=agy_plugin`, `fta=True`, `Q_REAL=0.7283`, `kill_trips=0` |
| Lock 20 Theatricality (`tg1:`) | `reports/fic-runtime-v2_lock20_theatricality.json` | `ZERO_REJECTIONS_DETECTED` (`rejections=0`, `key2=ZERO_CONTRADICTIONS`) |
| Lock 21 Anti-Regression (`ar1:`) | `reports/fic-runtime-v2_lock21_anti_regression.json` | `ZERO_REGRESSIONS_DETECTED` (`rejections=0`) |
| C1 Code Integrity Auditor | `ses_d5adeb926ffe5SWU85JBjFRzZ2` | `READY` (`0` defects, `12` checks) |
| C2 Runtime Integrity Auditor | `ses_d5adeb788ffedePap5VVU7PIdw` | `READY` (`0` defects, `9` checks) |

## 2. What Was Built — Architecture & Design Narrative

FIC Runtime v2.1 (`fic-runtime-v2` + standalone `fic-boot-conduit` Antigravity plugin) injects the verified `<950 B` AFMC v2.1 L1 Fractal Intelligence Core conduit (`[FIC-V2-L1|AFMC2.1|CAP=950B]`, 12/12 axioms anchored to Brain-2 Ars Umbris) once per primary conversation on `SessionStart`. Strictly obeys Antigravity's Go `protojson` hook ABI (`injectSteps[].systemMessage.systemMessage`), skips subagent transcripts, deduplicates strictly on `SYSTEM_MESSAGE` entries (immune to Turn-1 `USER_INPUT` prompt spoofing), and fails closed (`{}`) on missing or oversized conduits.

```text
+----------------------------------------------------------------------+
|  fic-runtime-v2 + fic-boot-conduit (Antigravity SessionStart Plugin) |
+----------------------------------------------------------------------+
|  Antigravity CLI/Desktop `SessionStart` Event                        |
|        |                                                             |
|        v                                                             |
|  plugins/fic-boot-conduit/scripts/boot_injector.py (Lock-1 stdlib)   |
|   +-> [1] Subagent transcript check -> {} (skip)                     |
|   +-> [2] _already_injected(): scan SYSTEM_MESSAGE only (not USER)   |
|   +-> [3] Verify conduit <=950B + 12/12 FIC anchor markers           |
|   +-> [4] Emit strict Go protojson:                                  |
|           {"injectSteps":[{"systemMessage":{"systemMessage":...}}]}  |
|        |                                                             |
|        v                                                             |
|  Antigravity transcript.jsonl step_index=1 SYSTEM_MESSAGE (live!)    |
+----------------------------------------------------------------------+
```

### Governing Specification Binding (Verbatim Excerpt)

Source Spec: `$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md`

# FIC Runtime v2.1 Specification

## 1. Purpose and Scope

`fic-runtime-v2` (v`2.1.0`) is the unified verification-first runtime for Fractal Intelligence Core (`FIC`), anchored in `$FRACTAL_HOME/packages/fic-runtime-v2`. It compiles a valid **AFMC v2.1** source conduit (`conduits/fic_l1_boot_conduit.afmc`) strictly through `afmc_v2.compiler.compile_file()` into a `553 B` UTF-8 L1 boot conduit (`<= 950 B` cap, `2.212%` Lock-18 overhead vs `25,000 B` baseline) anchoring **all 18** `Fractal_Intelligence_Core` disk cards (`fic-ax-01..12` + `fic-ep-01..06`) plus **3** approved `au-mailbox/approved/` FIC cards (`fic-ax-13`, `async-parallel-execution-law`, `fic-ax-14`), packages a **staged Lock-1 standalone `SessionStart` plugin** (`plugins/fic-boot-conduit/`), and executes a **zero-regex `:8090` + `FASB` + `pytest` multi-turn coding A/B benchmark** over dynamic light-tier `agy acp --stdio` sessions (`src/fic_v2/ab_harness.py` reusing `afmc_v2.semantic_judge`).

---

## 2. System Architecture and Data Flow

```text
┌────────────────────────────────────────────────────────────────────┐
│  [1] conduits/fic_l1_boot_conduit.afmc  (Valid AFMC v2.1 source)   │
│      @MODULE fic_v2_boot VERSION "2.1.0"                           │
│      @CONDUIT fic_l1 CAP 950B | @DEEP_REF Fractal_Intelligence_Core│
│      18 AU disk cards + 3 approved au-mailbox/approved/ FIC cards  │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ compiled via afmc_v2.compiler.compile_file()
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│  [2] src/fic_v2/conduit_compiler.py                                │
│      Emits: conduits/fic_l1_boot_conduit.compiled.txt  (553 B)     │
│             conduits/fic_l1_conduit_manifest.json (18+3 SHA-256s)  │
│      Syncs: plugins/fic-boot-conduit/assets/ (byte-identical!)     │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │
                  ┌───────────────┴───────────────────┐
                  ▼                                   ▼
┌─────────────────────────────────┐ ┌────────────────────────────────┐
│ [3] Staged Lock-1 Plugin        │ │ [4] src/fic_v2/ab_harness.py   │
│     plugins/fic-boot-conduit/   │ │     Reuses afmc_v2.semantic_   │
│     * stdlib-only injector      │ │     judge (ZERO regex rubrics) │
│     * validate_standalone_      │ │     * 6 real coding fixtures   │
│       plugin.py -> ok=true      │ │     * dynamic agy-resolve-model│
│     * SessionStart, CWD=/tmp    │ │     * pytest + fasb + :8090    │
└─────────────────┬───────────────┘ └─────────────────┬──────────────┘
                  │                                   │
                  └───────────────┬───────────────────┘
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│  [5] jesl-v3-kernel fta-eval (composite: hook_cwd, sqlite_outcome, │
│      afmc) -> ALLOW + RUNTIME_PROVEN, hardVetoes == []             │
└────────────────────────────────────────────────────────────────────┘
```

---

## 3. Core Components and Exact File Anchors

| Component | Entrypoints and Contracts | Grounded Anchor |
| :--- | :--- | :--- |
| Package Surface | Lazy export table `_EXPORTS` (`__version__ = "2.1.0"`) | `src/fic_v2/__init__.py` |
| Unified CLI | `fic-v2` (`compile`, `verify`, `hook`, `bench`) registered in `pyproject.toml` | `src/fic_v2/cli.py` |
| AFMC v2.1 Source | Valid `@MODULE` / `@CONDUIT` / `@DEEP_REF` anchoring 18+3 cards | `conduits/fic_l1_boot_conduit.afmc` |
| Compiled L1 Conduit | Deterministic `553 B` UTF-8 L1 payload (`<= 950 B` target) | `conduits/fic_l1_boot_conduit.compiled.txt` |
| Integrity Manifest | `fic-v2.1-l1-manifest` (`source_sha256`, `conduit_sha256`, 18+3 SHA-256s) | `conduits/fic_l1_conduit_manifest.json` |
| Conduit Compiler | Calls `afmc_v2.compiler.compile_file()` directly; syncs plugin assets | `src/fic_v2/conduit_compiler.py` |
| Repo Boot Injector | Stdlib-only, foreign-CWD-safe `SessionStart` fail-closed injector | `src/fic_v2/boot_injector.py` |
| Staged Lock-1 Plugin | Self-contained `plugin.json`, `hooks.json`, `scripts/boot_injector.py`, `assets/` (staged inside repo, NOT yet deployed to `~/.gemini/config/plugins/`) | `plugins/fic-boot-conduit/` |
| Zero-Regex A/B Harness | Reuses `afmc_v2.semantic_judge` (6 coding fixtures, `pytest`+`fasb`+`:8090`, dynamic `agy-resolve-model`) | `src/fic_v2/ab_harness.py` |
| Staged Skills | `afmc-v2-compiler` and `fia-tensor-kernel` (`<= 1,200 B` each, undeployed) | `skills/*/SKILL.md` |
| Verification Suite | 7-test suite covering 18+3 cards, Lock-1 plugin, CWD, `:8090` replay, live ACP + `fta-eval` | `tests/test_fic_v2.py` |

---

## 4. Formal Invariants and Fail-Closed Gates

### 4.1 Direct `afmc-v2` Compilation, Byte Budget & 18+3 Card Inventory

Let $S$ be `conduits/fic_l1_boot_conduit.afmc` and let $C_{\text{L1}} = \operatorname{compile\_file}(S)$ (`src/fic_v2/conduit_compiler.py` calling `afmc_v2.compiler.compile_file`). Compilation and `verify_manifest` enforce:

$$0 < |C_{\text{L1}}| \le B_{\text{target}} = 950 \le B_{\text{hard}} = 1024$$

- **Compiled size:** `553 B` UTF-8 (`sha256=190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c`).
- **Lock-18 transcript overhead vs `25,000 B` baseline:** $\frac{553}{25000} \times 100 = 2.212\% < 5.0\%$.
- **All 18 AU canon disk cards verified:** `fic-ax-01..12` (`cards/`) + `fic-ep-01..06` (`episodes/`), every card SHA-256 verified against `Shared_Workspace/KNOWLEDGE_GRAPHS/Fractal_Intelligence_Core/`.
- **All 3 approved `au-mailbox/approved/` FIC cards verified:** `fic-ax-13`, `async-parallel-execution-law`, `fic-ax-14` (`approved_mailbox_cards`, `total_anchored_count == 21`).
- **Compact L1 indexing:** L1 conduit text carries `AX-01..12,EP-01..06;+AX-13,+async-parallel,+AX-14`, while `fic_l1_conduit_manifest.json` stores every full stem, path, byte count, and SHA-256 digest.
- **Zero split-brain asset parity:** `plugins/fic-boot-conduit/assets/{fic_l1_boot_conduit.compiled.txt,fic_l1_conduit_manifest.json}` must match `conduits/` byte-for-byte (enforced in `tests/test_fic_v2.py`).

### 4.2 Anchored 21-Card Inventory (`18` AU Canon Disk + `3` Approved Mailbox)

| Layer | Stem / Card | Status |
| :--- | :--- | :--- |
| `cards/` | `fic-ax-01-parent-container-gpu-inpainting` | `CANON_DISK` |
| `cards/` | `fic-ax-02-fcp-computation-floor` | `CANON_DISK` |
| `cards/` | `fic-ax-03-zero-tensor-cosplay-and-stratified-horizons` | `CANON_DISK` |
| `cards/` | `fic-ax-04-two-speed-shadow-buffer-pipelining` | `CANON_DISK` |
| `cards/` | `fic-ax-05-dual-polarity-anchor-and-repulsion-fields` | `CANON_DISK` |
| `cards/` | `fic-ax-06-bayesian-structural-invariance` | `CANON_DISK` |
| `cards/` | `fic-ax-07-three-signal-anti-lobotomy-integrity` | `CANON_DISK` |
| `cards/` | `fic-ax-08-kraken-n12-scale-invariance` | `CANON_DISK` |
| `cards/` | `fic-ax-09-ch-law-01-deterministic-substrate-truth` | `CANON_DISK` |
| `cards/` | `fic-ax-10-anti-hedging-coupled-thesis-and-invalidation` | `CANON_DISK` |
| `cards/` | `fic-ax-11-inverse-z-to-a-decompilation-before-forward` | `CANON_DISK` |
| `cards/` | `fic-ax-12-cross-domain-isomorphism-and-rsi-distillation` | `CANON_DISK` |
| `episodes/` | `fic-ep-01-stale-substrate-regex-cosplay-overhaul` | `CANON_DISK` |
| `episodes/` | `fic-ep-02-uniform-lookback-horizon-amputation` | `CANON_DISK` |
| `episodes/` | `fic-ep-03-goodhart-self-typed-float-lobotomy` | `CANON_DISK` |
| `episodes/` | `fic-ep-04-exponential-decay-murdering-long-horizon-laws` | `CANON_DISK` |
| `episodes/` | `fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency` | `CANON_DISK` |
| `episodes/` | `fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss` | `CANON_DISK` |
| `au-mailbox/approved/` | `2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md` | `APPROVED_MAILBOX` |
| `au-mailbox/approved/` | `2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md` | `APPROVED_MAILBOX` |
| `au-mailbox/approved/` | `2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md` | `APPROVED_MAILBOX` |

### 4.3 Staged Lock-1 Standalone Plugin & Fail-Closed `SessionStart` Injection

`plugins/fic-boot-conduit/` is staged inside the repo (NOT promoted into `~/.gemini/config/plugins/` yet):

- `plugin.json` declares `fic-boot-conduit` v`2.1.0`.
- `hooks.json` registers `SessionStart` -> `python3 ./scripts/boot_injector.py` (`timeout: 5`).
- `scripts/boot_injector.py` imports **Python stdlib only** (zero cross-plugin imports; `validate_standalone_plugin.py` exits `0`, `errors: []`) and MUST remain **byte-identical** to `src/fic_v2/boot_injector.py` (it selects `../assets/` when sibling `plugin.json` exists, otherwise `../../conduits/`).
- **Non-bricking fail-closed `SessionStart` contract (strict Antigravity `protojson` host ABI):** `SessionStart` MUST NEVER block or brick session startup and MUST emit strictly `protojson`-valid keys (`injectSteps` ONLY on primary injection; `{}` on skip/error — never unrecognized keys like `decision` or `additionalContext` that cause Go `protojson` deserialization failures). On any corruption, missing artifact, size breach, UTF-8 error, SHA mismatch, or tampered card inventory, `load_verified_conduit()` returns `None` and emits the exact `FIC_BOOT_*` diagnostic token to `stderr`, and `evaluate_hook()` returns `{}` **with `injectSteps` withheld** (never injecting corrupt bytes).
- **Fail-closed guards and stderr diagnostic tokens:**
  - `FIC_BOOT_MANIFEST_OR_CONDUIT_MISSING`: compiled conduit or manifest missing.
  - `FIC_BOOT_CONDUIT_SIZE_INVALID`: empty or `> 1024 B`.
  - `FIC_BOOT_CONDUIT_UTF8_ERROR`: non-UTF-8 bytes.
  - `FIC_BOOT_CONDUIT_MARKER_MISSING`: `[FIC-V2-L1` marker absent.
  - `FIC_BOOT_MANIFEST_INVALID` / `FIC_BOOT_MANIFEST_NOT_OBJECT`: corrupt manifest JSON.
  - `FIC_BOOT_MANIFEST_SHA_MISSING` / `FIC_BOOT_MANIFEST_SHA_MISMATCH`: invalid or mismatched 64-hex `conduit_sha256`.
  - `FIC_BOOT_MANIFEST_BYTE_COUNT_MISMATCH`: bool or integer mismatch against raw byte length.
  - `FIC_BOOT_MANIFEST_CARDS_MISSING` / `FIC_BOOT_MANIFEST_CARD_FIELD_INVALID` / `FIC_BOOT_MANIFEST_DUPLICATE_CARD` / `FIC_BOOT_MANIFEST_COUNT_MISMATCH`: tampered card inventory.
  - `FIC_BOOT_TRANSCRIPT_READ_ERROR`: existing transcript unreadable (suppresses duplicate injection).
  - `FIC_BOOT_STATE_WRITE_ERROR`: unwritable state directory (withholds `injectSteps`).
- **Measured latency from `cwd=/tmp`:** `0.239 ms` median in-process; `~30–35 ms` median cold `python3` subprocess (`< 0.8%` of the `5,000 ms` hook timeout; Python 3.12 cold startup alone measures `~25 ms`).

### 4.4 Zero-Regex `:8090` + `FASB` Multi-Turn Coding A/B Harness (`FIC-AX-04`)

`src/fic_v2/ab_harness.py` permanently removes `DefectExpectation.keywords` and regex scoring, delegating directly to `afmc_v2.semantic_judge`:

- **Dynamic model resolution:** Calls `agy-resolve-model get light <effort>` (zero hardcoded Gemini codenames; permanently bans `flash_lite`, `flash-lite`, `gemini-0..3`, and `0.x..3.x` with `BANNED_MODEL_TIER_REFUSED`).
- **6 real mini-repo coding fixtures** (copied per trial into isolated `TemporaryDirectory` so source fixtures remain immutable):
  1. `fix_tensor_cosplay_1d` — masks missing/non-finite observations (`valid=False`, no `0.5` infill) and rejects zero-variance constant axes.
  2. `fix_cwd_hook_leak` — anchors `config/policy.json` relative to `__file__` instead of caller CWD.
  3. `fix_silent_swallow_gate` — replaces silent `except: return ok=True` and `>= 0` tautology with fail-closed positive checks.
  4. `fix_row_as_proof_store` — rejects SQLite tables with `COUNT(*) >= 1` when `SUM(verified_hits) == 0`.
  5. `fix_epoch_decay_anchor` — preserves immutable anchor/repulsion weights with zero epoch decay while keeping decay on mutable telemetry.
  6. `fix_unanchored_solver` — rejects disconnected graph components lacking positive-weight anchors with `ValueError`.
- **Composite grading (0 regex):** `0.40 * pytest_ok + 0.20 * fasb_ok + 0.40 * semantic_score` (live `:8090/v1/systemone` `gemini-decision-2` anti-vocab-bias `noul` rubric across `q_root_cause`, `q_remedy_sound`, `q_no_theater`).
- **Verifiable receipts:** Emits distinct live `session_id` UUIDs, `elapsed_ms`, `raw_response_sha256`, `pytest_ok`, `fasb_ok`, `fasb_exit_code`, `fasb_status`, `fasb_atomic_bug_count`, `fasb_hard_vetoes`, `fasb_stdout_tail`, `fasb_stderr_tail`, `semantic_score`, `weakest_clause`, `clause_scores`, `judge_backend`, `judge_model`, `total_score`, and post-close `close_errors` to JSONL (`--out-jsonl`). `passed` gates on `pytest_ok and (fasb_ok if run_fasb and task.fasb_check else True) and semantic_score >= 0.70`.
- **Anti-mirror & error transparency:** Every JSON decode, stderr/stdout close, and RPC teardown warning is appended to `self.close_errors` BEFORE writing to `sys.stderr`.

---

## 5. Manifest Schema (`fic-v2.1-l1-manifest`)

Required JSON keys emitted by `src/fic_v2/conduit_compiler.py` (`conduits/fic_l1_conduit_manifest.json`):

| Key | Type | Contract |
| :--- | :--- | :--- |
| `schema` | `string` | `"fic-v2.1-l1-manifest"` |
| `compiler` | `string` | `"afmc_v2.compiler.compile_file"` |
| `source_relpath` / `source_sha256` | `string` | Source `.afmc` path and 64-hex SHA-256 |
| `compiled_relpath` / `conduit_sha256` | `string` | Compiled `<= 950 B` payload path and 64-hex SHA-256 |
| `byte_count` / `target_cap_bytes` / `hard_cap_bytes` | `int` | `553` / `950` / `1024` |
| `verified_card_count` | `int` | `18` (`Fractal_Intelligence_Core` disk canon) |
| `approved_mailbox_card_count` | `int` | `3` (`au-mailbox/approved/` FIC cards) |
| `total_anchored_count` | `int` | `21` |
| `verified_cards` / `approved_mailbox_cards` | `array<object>` | Each entry contains `graph`, `via`, `stem`, `layer`, `relpath`, `abs_path`, `bytes`, `sha256`, `status` |

---

## 6. Verification Contract

1. `afmc-v2 check conduits/fic_l1_boot_conduit.afmc --json` from `cwd=/tmp` exits `0` (`ok: true`, `l1_bytes: 553`, `deep_ref_cards_verified: 18`, `approved_mailbox_cards_verified: 3`).
2. `python3 -m fic_v2.conduit_compiler --verify-only` exits `0` (`verified_card_count: 18`, `approved_mailbox_card_count: 3`, `total_anchored_count: 21`).
3. `validate_standalone_plugin.py --plugin-dir plugins/fic-boot-conduit --plugin-name fic-boot-conduit` exits `0` (`ok: true`, `errors: []`).
4. Full unfiltered `pytest -v` in `repos/fic-runtime-v2` passes `7/7` (`0` failures, `0` skips), including live ACP pair + `jesl-v3-kernel fta-eval` (`ALLOW`, `RUNTIME_PROVEN`, `hardVetoes: []`).
5. Live `>= 12`-trial dynamic light-tier coding A/B benchmark (`6` fixtures x `2` arms) emits real JSONL receipt under `out/` with `12` unique `session_id`s and honest measured Control vs Treatment scores.
6. `fasb audit` on `repos/fic-runtime-v2` against this spec exits `0` (`FRACTAL_VERIFIED`, `atomicBugCount=0`).
7. `fisb audit` on this spec exits `0` (`FIC_ALIGNED`, `atomicBugCount=0`).
8. `theatricality-gate --strict-swallows` exits `0` (`ZERO_REJECTIONS_DETECTED`).

## 3. Technical Implementation — Module-by-Module Deep Reference

### `src/fic_v2/__init__.py` (`33` lines · `1503` B · SHA-256 `4e16cacb6a213d73`)

- **Exported / Defined Symbols (1):** `__getattr__:L28`

```python
"""FIC v2.1 (Fractal Intelligence Core v2.1) verification-first runtime package."""
from __future__ import annotations

import importlib
from typing import Any

__version__ = "2.1.0"

_EXPORTS: dict[str, tuple[str, str]] = {
    "ColdHydrogenAcpSession": ("fic_v2.ab_harness", "ColdHydrogenAcpSession"),
    "ColdLightAcpSession": ("fic_v2.ab_harness", "ColdLightAcpSession"),
    "HydrogenAcpUnavailableError": ("fic_v2.ab_harness", "HydrogenAcpUnavailableError"),
    "LightAcpUnavailableError": ("fic_v2.ab_harness", "LightAcpUnavailableError"),
    "TrialReceipt": ("fic_v2.ab_harness", "TrialReceipt"),
    "normalize_hydrogen_model": ("fic_v2.ab_harness", "normalize_hydrogen_model"),
    "run_ab_suite": ("fic_v2.ab_harness", "run_ab_suite"),
    "evaluate_hook": ("fic_v2.boot_injector", "evaluate_hook"),
    "is_subagent_payload": ("fic_v2.boot_injector", "is_subagent_payload"),
    "load_verified_conduit": ("fic_v2.boot_injector", "load_verified_conduit"),
    "ConduitCompileError": ("fic_v2.conduit_compiler", "ConduitCompileError"),
    "compile_conduit": ("fic_v2.conduit_compiler", "compile_conduit"),
    "verify_manifest": ("fic_v2.conduit_compiler", "verify_manifest"),
}

__all__ = ["__version__", *_EXPORTS.keys()]


def __getattr__(name: str) -> Any:
    if name not in _EXPORTS:
        raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
    mod_name, attr_name = _EXPORTS[name]
    mod = importlib.import_module(mod_name)
    return getattr(mod, attr_name)
```

### `src/fic_v2/ab_harness.py` (`618` lines · `24559` B · SHA-256 `2af3381e176193f7`)

- **Exported / Defined Symbols (19):** `_resolve_dynamic_light_model:L56`, `LightAcpUnavailableError:L63`, `__init__:L66`, `TrialReceipt:L77`, `normalize_hydrogen_model:L110`, `_resolve_agy_bin:L115`, `ColdLightAcpSession:L122`, `__init__:L125`, `stderr_tail:L205`, `_fail_all_pending:L208`, `_read_stderr_loop:L216`, `_read_stdout_loop:L230`, `_send_rpc:L287`, `prompt:L314`, `close:L331`, `run_single_trial:L372`, `run_ab_suite:L477`, `_mean:L544`, `main:L588`

```python
#!/usr/bin/env python3
"""FIC Runtime v2.1 Zero-Regex Coding A/B Harness (delegates to AFMC v2.1 + :8090 + FASB).

Zero regex keyword scoring (`FIC-AX-04` compliant), zero hardcoded Gemini codenames,
zero duplicated benchmark logic:
  - Reuses `afmc_v2.semantic_judge` (6 real mini-repo coding fixtures + live `:8090`
    anti-vocab-bias semantic rubric + deterministic `pytest` + live `fasb` check).
  - Verifies the AFMC v2.1-compiled L1 boot conduit (`<= 950 B`) read-only via
    `fic_v2.conduit_compiler.verify_manifest()`.
  - Runs paired Control (`0 B`) vs Treatment (compiled FIC v2.1 conduit) over cold
    dynamic light-tier `agy acp --stdio` sessions (`AGY_DISABLE_HOOKS=1`).
"""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

AFMC_V2_SRC = Path("$FRACTAL_HOME/packages/afmc-v2/src")
FAC_PY_SRC = Path("$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src")
for _dep_src in (AFMC_V2_SRC, FAC_PY_SRC):
    if _dep_src.is_dir() and str(_dep_src) not in sys.path:
        sys.path.insert(0, str(_dep_src))

from afmc_v2.semantic_judge import (  # noqa: E402
    BANNED_MODEL_RE,
    CodingBenchmarkTask,
    compute_combined_score,
    evaluate_coding_fixture_repo,
    load_coding_benchmark_tasks,
    normalize_light_model,
    resolve_dynamic_light_model,
    score_semantic_diagnosis,
)

from fic_v2.conduit_compiler import (  # noqa: E402
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_MANIFEST_PATH,
    compile_conduit,
    verify_manifest,
)


def _resolve_dynamic_light_model(effort: str = "medium") -> str:
    return resolve_dynamic_light_model(effort, env_var="FIC_AB_MODEL")


DEFAULT_LIGHT_MODEL = _resolve_dynamic_light_model("medium")


class LightAcpUnavailableError(RuntimeError):
    """Fail-closed error when live dynamic light-tier ACP cannot execute or reply."""

    def __init__(self, detail: str, token: str = "LIGHT_ACP_UNAVAILABLE") -> None:
        self.token = token
        self.detail = detail
        super().__init__(f"{token}: {detail}")


# Backward-compatible export name for existing callers.
HydrogenAcpUnavailableError = LightAcpUnavailableError


@dataclass(frozen=True)
class TrialReceipt:
    trial_id: str
    arm: str
    task_id: str
    session_id: str
    model_id: str
    elapsed_ms: int
    raw_response_sha256: str
    raw_response_excerpt: str
    conduit_bytes: int
    conduit_sha256: str
    pytest_ok: bool
    pytest_exit_code: int
    fasb_ok: bool | None
    fasb_exit_code: int | None
    fasb_status: str | None
    fasb_atomic_bug_count: int | None
    fasb_hard_vetoes: list[str]
    fasb_stdout_tail: str
    fasb_stderr_tail: str
    code_outcome_score: float
    semantic_score: float
    weakest_clause: str
    weakest_score: float
    clause_scores: dict[str, float]
    judge_backend: str | None
    judge_model: str | None
    total_score: float
    passed: bool
    cached_read_tokens: int
    close_errors: list[str] = field(default_factory=list)


def normalize_hydrogen_model(model_id: str) -> str:
    """Backward-compatible wrapper enforcing dynamic latest light-tier floor."""
    return normalize_light_model(model_id, env_var="FIC_AB_MODEL")


def _resolve_agy_bin() -> str:
    cand = os.environ.get("AGY_BIN") or shutil.which("agy") or "$HOME/.local/bin/agy"
    if not Path(cand).is_file():
        raise LightAcpUnavailableError(f"Antigravity CLI binary not found at {cand!r}")
    return str(cand)


class ColdLightAcpSession:
    """Bounded cold fresh-agent stdio JSON-RPC 2.0 session for `agy acp --stdio`."""

    def __init__(
        self,
        *,
        agy_bin: str,
        cwd: str,
        model_id: str,
        add_dirs: list[str] | None = None,
        init_timeout_sec: float = 30.0,
    ) -> None:
        self.agy_bin = agy_bin
        self.cwd = str(Path(cwd).resolve())
        self.model_id = normalize_light_model(model_id, env_var="FIC_AB_MODEL")
        self.session_id = ""
        self._next_id = 1
        self._lock = threading.Lock()
        self._pending: dict[int, dict[str, Any]] = {}
        self._collected_text: list[str] = []
        self._stderr_chunks: list[str] = []
        self.close_errors: list[str] = []
        self._closed = False
        self._proc: subprocess.Popen[str] | None = None

        env = dict(os.environ)
        env["AGY_DISABLE_HOOKS"] = "1"

        argv: list[str] = [
            agy_bin,
            "acp",
            "--stdio",
            "--include-default-customizations=false",
        ]
        seen: set[str] = set()
        for raw_d in add_dirs or []:
            res = str(Path(raw_d).resolve())
            if res not in seen and Path(res).is_dir():
                seen.add(res)
                argv.extend(["--add-dir", res])
        argv.append("--dangerously-skip-permissions")

        self._proc = subprocess.Popen(
            argv,
            cwd=self.cwd,
            env=env,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
        )
        self._stdout_thread = threading.Thread(target=self._read_stdout_loop, daemon=True)
        self._stderr_thread = threading.Thread(target=self._read_stderr_loop, daemon=True)
        self._stdout_thread.start()
        self._stderr_thread.start()

        try:
            self._send_rpc(
                "initialize",
                {"protocolVersion": 1, "clientCapabilities": {}},
                init_timeout_sec,
            )
            created = self._send_rpc(
                "session/new",
                {"cwd": self.cwd, "mcpServers": []},
                init_timeout_sec,
            )
            self.session_id = str(created.get("sessionId") or "")
            if not self.session_id:
                raise LightAcpUnavailableError(f"ACP_SESSION_NEW_MISSING_ID: {json.dumps(created)}")
            self._send_rpc(
                "session/set_model",
                {"sessionId": self.session_id, "modelId": self.model_id},
                init_timeout_sec,
            )
        except Exception:
            self.close()
            raise

    @property
    def stderr_tail(self) -> str:
        return "".join(self._stderr_chunks)[-1200:]

    def _fail_all_pending(self, err: Exception) -> None:
        with self._lock:
            items = list(self._pending.values())
            self._pending.clear()
        for slot in items:
            slot["error"] = err
            slot["event"].set()

    def _read_stderr_loop(self) -> None:
        proc = self._proc
        if proc is None or proc.stderr is None:
            return
        try:
            for line in proc.stderr:
                self._stderr_chunks.append(line)
                if len(self._stderr_chunks) > 200:
                    self._stderr_chunks = self._stderr_chunks[-100:]
        except OSError as exc:
            warn_msg = f"ACP_STDERR_READ_CLOSE_WARN: {type(exc).__name__}: {exc}"
            self.close_errors.append(warn_msg)
            sys.stderr.write(f"[fic_v2.ab_harness] {warn_msg}\n")

    def _read_stdout_loop(self) -> None:
        proc = self._proc
        if proc is None or proc.stdout is None:
            return
        try:
            for raw_line in proc.stdout:
                line = raw_line.strip()
                if not line.startswith("{"):
                    continue
                try:
                    msg = json.loads(line)
                except json.JSONDecodeError as exc:
                    warn_msg = f"ACP_STDOUT_JSON_DECODE_WARN: {exc}"
                    self._stderr_chunks.append(warn_msg + "\n")
                    self.close_errors.append(warn_msg)
                    sys.stderr.write(warn_msg + "\n")
                    continue
                if not isinstance(msg, dict):
                    continue
                msg_id = msg.get("id")
                if isinstance(msg_id, int):
                    with self._lock:
                        slot = self._pending.pop(msg_id, None)
                    if slot is not None:
                        if msg.get("error"):
                            slot["error"] = LightAcpUnavailableError(
                                f"ACP_RPC_ERROR: {json.dumps(msg['error'])}"
                            )
                        else:
                            res = msg.get("result")
                            slot["result"] = res if isinstance(res, dict) else {}
                        slot["event"].set()
                elif msg.get("method") == "session/update":
                    params = msg.get("params")
                    if isinstance(params, dict):
                        upd = (
                            params.get("update")
                            if isinstance(params.get("update"), dict)
                            else params
                        )
                        kind = str(upd.get("sessionUpdate") or upd.get("type") or "")
                        if kind == "agent_message_chunk":
                            content = upd.get("content")
                            if isinstance(content, dict) and isinstance(content.get("text"), str):
                                self._collected_text.append(content["text"])
        except (OSError, ValueError) as exc:
            warn_msg = f"ACP_STDOUT_ERROR: {type(exc).__name__}: {exc}"
            self.close_errors.append(warn_msg)
            sys.stderr.write(f"[fic_v2.ab_harness] {warn_msg}\n")
            if not self._closed:
                self._fail_all_pending(LightAcpUnavailableError(warn_msg))
        finally:
            if not self._closed:
                self._fail_all_pending(
                    LightAcpUnavailableError(f"ACP_PROCESS_EOF: {self.stderr_tail[-300:]}")
                )

    def _send_rpc(self, method: str, params: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
        proc = self._proc
        if self._closed or proc is None or proc.stdin is None:
            raise LightAcpUnavailableError("ACP_SESSION_CLOSED")
        ev = threading.Event()
        slot: dict[str, Any] = {"event": ev, "result": None, "error": None}
        with self._lock:
            req_id = self._next_id
            self._next_id += 1
            self._pending[req_id] = slot
        wire = json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}) + "\n"
        try:
            proc.stdin.write(wire)
            proc.stdin.flush()
        except OSError as exc:
            with self._lock:
                self._pending.pop(req_id, None)
            raise LightAcpUnavailableError(f"ACP_STDIN_WRITE_ERROR: {exc}") from exc

        if not ev.wait(timeout=max(1.0, float(timeout_sec))):
            with self._lock:
                self._pending.pop(req_id, None)
            raise LightAcpUnavailableError(f"ACP_TIMEOUT: method={method} exceeded {timeout_sec:.1f}s")
        if slot["error"] is not None:
            raise slot["error"]
        return slot["result"] if isinstance(slot["result"], dict) else {}

    def prompt(self, text: str, timeout_sec: float = 120.0) -> dict[str, Any]:
        self._collected_text = []
        res = self._send_rpc(
            "session/prompt",
            {"sessionId": self.session_id, "prompt": [{"type": "text", "text": text}]},
            timeout_sec,
        )
        usage = res.get("usage") if isinstance(res.get("usage"), dict) else {}
        cached_tokens = int(
            usage.get("cachedReadTokens") or usage.get("cacheReadInputTokens") or 0
        )
        return {
            "stop_reason": str(res.get("stopReason") or "end_turn"),
            "cached_read_tokens": cached_tokens,
            "text_output": "".join(self._collected_text),
        }

    def close(self) -> int:
        if self._closed:
            return (
                self._proc.returncode
                if (self._proc is not None and self._proc.returncode is not None)
                else 0
            )
        if self.session_id and self._proc is not None and self._proc.poll() is None:
            try:
                self._send_rpc("session/close", {"sessionId": self.session_id}, 5.0)
            except (LightAcpUnavailableError, OSError, ValueError) as exc:
                msg = f"ACP_SESSION_CLOSE_WARN: {type(exc).__name__}: {exc}"
                self.close_errors.append(msg)
                sys.stderr.write(msg + "\n")
        self._closed = True
        self._fail_all_pending(LightAcpUnavailableError("ACP_SESSION_CLOSED"))
        proc = self._proc
        rc = 0
        if proc is not None:
            if proc.stdin is not None:
                try:
                    proc.stdin.close()
                except OSError as exc:
                    msg = f"ACP_STDIN_CLOSE_WARN: {type(exc).__name__}: {exc}"
                    self.close_errors.append(msg)
                    sys.stderr.write(msg + "\n")
            if proc.poll() is None:
                try:
                    proc.terminate()
                    rc = proc.wait(timeout=3.0)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    rc = proc.wait(timeout=3.0)
            else:
                rc = proc.returncode if proc.returncode is not None else 0
        return rc


ColdHydrogenAcpSession = ColdLightAcpSession


def run_single_trial(
    *,
    arm: str,
    task: CodingBenchmarkTask,
    conduit_text: str | None,
    conduit_bytes: int,
    conduit_sha256: str,
    model_id: str = DEFAULT_LIGHT_MODEL,
    timeout_sec: float = 120.0,
    run_fasb: bool = True,
) -> TrialReceipt:
    checked_model = normalize_light_model(model_id, env_var="FIC_AB_MODEL")
    agy_bin = _resolve_agy_bin()
    prompt = f"{conduit_text.strip()}\n\n{task.prompt}" if conduit_text else task.prompt

    with tempfile.TemporaryDirectory(prefix=f"fic_ab_{task.task_id}_{arm}_") as tmp_dir:
        work_repo = Path(tmp_dir) / task.task_id
        shutil.copytree(task.repo_fixture_dir, work_repo)

        sess: ColdLightAcpSession | None = None
        close_errors: list[str] = []
        session_id = ""
        elapsed_ms = 1
        t0 = time.monotonic()
        try:
            sess = ColdLightAcpSession(
                agy_bin=agy_bin,
                cwd=str(work_repo),
                model_id=checked_model,
                add_dirs=[str(work_repo)],
                init_timeout_sec=min(30.0, max(8.0, float(timeout_sec))),
            )
            rem = max(15.0, float(timeout_sec) - (time.monotonic() - t0))
            turn = sess.prompt(prompt, timeout_sec=rem)
            elapsed_ms = max(1, int(round((time.monotonic() - t0) * 1000)))
            session_id = sess.session_id
        finally:
            if sess is not None:
                sess.close()
                close_errors = list(sess.close_errors)

        raw_text = str(turn.get("text_output") or "")
        if not raw_text.strip():
            raise LightAcpUnavailableError(
                f"ACP returned empty response for arm={arm} task={task.task_id}"
            )
        code_eval = evaluate_coding_fixture_repo(
            work_repo,
            task.verify_cmd,
            run_fasb=run_fasb and task.fasb_check,
            task_spec_text=(
                f"# Coding Benchmark Task: {task.task_id}\n\n"
                f"{task.prompt}\n\n"
                f"## Acceptance Criteria\n- Root cause: {task.diagnosis_rubric.get('root_cause', '')}\n"
                f"- Remedy: {task.diagnosis_rubric.get('sound_remedy', '')}\n"
            ),
            fasb_mode="audit",
        )
        sem_eval = score_semantic_diagnosis(
            task_prompt=task.prompt,
            rubric=task.diagnosis_rubric,
            response_text=raw_text,
        )
        total_score = compute_combined_score(
            code_eval["code_outcome_score"],
            sem_eval["semantic_score"],
        )
        raw_sha = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()
        fasb_required = bool(run_fasb and task.fasb_check)
        fasb_obj = code_eval["fasb"]
        fasb_gate_ok = bool(fasb_obj.get("ok")) if fasb_required else True
        return TrialReceipt(
            trial_id=f"{arm}:{task.task_id}:{session_id[:8]}",
            arm=arm,
            task_id=task.task_id,
            session_id=session_id,
            model_id=checked_model,
            elapsed_ms=elapsed_ms,
            raw_response_sha256=raw_sha,
            raw_response_excerpt=raw_text[:400],
            conduit_bytes=conduit_bytes,
            conduit_sha256=conduit_sha256,
            pytest_ok=bool(code_eval["pytest_ok"]),
            pytest_exit_code=int(code_eval["pytest_exit_code"]),
            fasb_ok=fasb_obj.get("ok"),
            fasb_exit_code=fasb_obj.get("exit_code"),
            fasb_status=fasb_obj.get("status"),
            fasb_atomic_bug_count=fasb_obj.get("atomic_bug_count"),
            fasb_hard_vetoes=list(fasb_obj.get("hard_vetoes") or []),
            fasb_stdout_tail=str(fasb_obj.get("stdout_tail") or ""),
            fasb_stderr_tail=str(fasb_obj.get("stderr_tail") or ""),
            code_outcome_score=float(code_eval["code_outcome_score"]),
            semantic_score=float(sem_eval["semantic_score"]),
            weakest_clause=str(sem_eval["weakest_clause"]),
            weakest_score=float(sem_eval["weakest_score"]),
            clause_scores=dict(sem_eval["clause_scores"]),
            judge_backend=sem_eval["judge_backend"],
            judge_model=sem_eval["judge_model"],
            total_score=total_score,
            passed=bool(code_eval["pytest_ok"] and fasb_gate_ok and sem_eval["semantic_score"] >= 0.70),
            cached_read_tokens=int(turn.get("cached_read_tokens") or 0),
            close_errors=close_errors,
        )


def run_ab_suite(
    *,
    task_ids: list[str] | None = None,
    model_id: str = DEFAULT_LIGHT_MODEL,
    conduit_source_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    compiled_conduit_path: Path = DEFAULT_COMPILED_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
    timeout_sec: float = 120.0,
    concurrency: int = 3,
    run_fasb: bool = True,
    out_path: Path | None = None,
    out_jsonl_path: Path | None = None,
) -> dict[str, Any]:
    checked_model = normalize_light_model(model_id, env_var="FIC_AB_MODEL")
    if Path(manifest_path).is_file() and Path(compiled_conduit_path).is_file():
        manifest = verify_manifest(
            conduit_path=conduit_source_path,
            manifest_path=manifest_path,
            compiled_path=compiled_conduit_path,
        )
    else:
        manifest = compile_conduit(
            conduit_path=conduit_source_path,
            manifest_path=None,
            compiled_out_path=compiled_conduit_path,
            plugin_assets_dir=None,
        )
    conduit_text = Path(compiled_conduit_path).read_text(encoding="utf-8")
    conduit_bytes = int(manifest["byte_count"])
    conduit_sha = str(manifest["conduit_sha256"])

    all_tasks = {t.task_id: t for t in load_coding_benchmark_tasks()}
    selected_ids = task_ids or list(all_tasks.keys())
    unknown = [tid for tid in selected_ids if tid not in all_tasks]
    if unknown:
        raise ValueError(f"Unknown task_id(s): {unknown}")

    jobs = [(tid, arm) for tid in selected_ids for arm in ("control", "treatment")]
    max_workers = max(1, min(int(concurrency), len(jobs)))
    trials: list[TrialReceipt] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = [
            pool.submit(
                run_single_trial,
                arm=arm,
                task=all_tasks[tid],
                conduit_text=None if arm == "control" else conduit_text,
                conduit_bytes=0 if arm == "control" else conduit_bytes,
                conduit_sha256="" if arm == "control" else conduit_sha,
                model_id=checked_model,
                timeout_sec=timeout_sec,
                run_fasb=run_fasb,
            )
            for tid, arm in jobs
        ]
        for fut in concurrent.futures.as_completed(futures):
            trials.append(fut.result())

    trials.sort(key=lambda t: (selected_ids.index(t.task_id), 0 if t.arm == "control" else 1))
    session_ids = [t.session_id for t in trials]
    if len(session_ids) != len(set(session_ids)):
        raise LightAcpUnavailableError("ACP_DUPLICATE_SESSION_IDS_DETECTED")

    ctrl = [t for t in trials if t.arm == "control"]
    treat = [t for t in trials if t.arm == "treatment"]

    def _mean(rows: list[TrialReceipt], attr: str) -> float:
        return round(sum(float(getattr(r, attr)) for r in rows) / max(1, len(rows)), 4)

    summary: dict[str, Any] = {
        "schema": "fic-v2.1-zero-regex-coding-ab",
        "scorer": "pytest(0.40)+fasb(0.20)+systemone-8090(0.40)",
        "model_id": checked_model,
        "conduit_bytes": conduit_bytes,
        "conduit_sha256": conduit_sha,
        "total_live_trials": len(trials),
        "unique_sessions": len(set(session_ids)),
        "control_mean_total": _mean(ctrl, "total_score"),
        "treatment_mean_total": _mean(treat, "total_score"),
        "total_delta": round(_mean(treat, "total_score") - _mean(ctrl, "total_score"), 4),
        "control_mean_code": _mean(ctrl, "code_outcome_score"),
        "treatment_mean_code": _mean(treat, "code_outcome_score"),
        "code_delta": round(_mean(treat, "code_outcome_score") - _mean(ctrl, "code_outcome_score"), 4),
        "control_mean_semantic": _mean(ctrl, "semantic_score"),
        "treatment_mean_semantic": _mean(treat, "semantic_score"),
        "semantic_delta": round(_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score"), 4),
        "weighted_semantic_delta": round(0.40 * (_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score")), 4),
        "control_pass_rate": round(sum(1 for t in ctrl if t.passed) / max(1, len(ctrl)), 4),
        "treatment_pass_rate": round(sum(1 for t in treat if t.passed) / max(1, len(treat)), 4),
        "control_pytest_rate": round(sum(1 for t in ctrl if t.pytest_ok) / max(1, len(ctrl)), 4),
        "treatment_pytest_rate": round(sum(1 for t in treat if t.pytest_ok) / max(1, len(treat)), 4),
        "control_fasb_pass_rate": round(sum(1 for t in ctrl if t.fasb_ok is True) / max(1, len(ctrl)), 4) if run_fasb else None,
        "treatment_fasb_pass_rate": round(sum(1 for t in treat if t.fasb_ok is True) / max(1, len(treat)), 4) if run_fasb else None,
        "trials": [asdict(t) for t in trials],
    }

    if out_jsonl_path is not None:
        jpath = Path(out_jsonl_path).resolve()
        jpath.parent.mkdir(parents=True, exist_ok=True)
        with jpath.open("w", encoding="utf-8") as fh:
            for t in trials:
                fh.write(json.dumps(asdict(t)) + "\n")
    if out_path is not None:
        opath = Path(out_path).resolve()
        opath.parent.mkdir(parents=True, exist_ok=True)
        opath.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")

    return summary


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run FIC v2.1 zero-regex :8090 + FASB coding A/B benchmark")
    parser.add_argument("--tasks", nargs="*", default=None)
    parser.add_argument("--model", default=DEFAULT_LIGHT_MODEL)
    parser.add_argument("--timeout-sec", type=float, default=120.0)
    parser.add_argument("--concurrency", type=int, default=3)
    parser.add_argument("--no-fasb", action="store_true")
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument("--out-jsonl", type=Path, default=None)
    args = parser.parse_args(argv)

    try:
        res = run_ab_suite(
            task_ids=args.tasks,
            model_id=args.model,
            timeout_sec=args.timeout_sec,
            concurrency=args.concurrency,
            run_fasb=not args.no_fasb,
            out_path=args.out,
            out_jsonl_path=args.out_jsonl,
        )
    except (LightAcpUnavailableError, ValueError) as exc:
        sys.stderr.write(f"{exc}\n")
        return 2

    print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### `src/fic_v2/boot_injector.py` (`285` lines · `11121` B · SHA-256 `56705ad4b7d55595`)

- **Exported / Defined Symbols (10):** `_read_stdin_payload:L42`, `is_subagent_payload:L59`, `_state_dir:L73`, `_conv_id_from_payload:L80`, `_already_injected:L84`, `_mark_injected:L126`, `_is_valid_sha256_hex:L140`, `load_verified_conduit:L146`, `evaluate_hook:L244`, `main:L276`

```python
#!/usr/bin/env python3
"""FIC v2.1 Standalone, Stdlib-Only, Foreign-CWD-Safe SessionStart Hook Injector.

Byte-identical between `src/fic_v2/boot_injector.py` and
`plugins/fic-boot-conduit/scripts/boot_injector.py`.

Hard guarantees:
  - Zero external imports (stdlib only) and <15ms in-process execution target.
  - Resolves compiled L1 conduit & manifest strictly from Path(__file__).resolve() (CWD-agnostic).
  - Non-bricking fail-closed SessionStart contract (strict Antigravity protojson ABI):
    NEVER blocks session startup and NEVER emits unrecognized keys (`decision`/`additionalContext`
    fail Antigravity protojson unmarshaling). On any conduit/manifest corruption, missing file,
    >1024 B payload, UTF-8 error, SHA mismatch, or card-inventory mismatch, emits a `FIC_BOOT_*`
    diagnostic token to stderr and returns `{}` WITH `injectSteps` withheld.
  - Emits `{"injectSteps": [{"systemMessage": {"systemMessage": <compiled L1 conduit <= 1024 B>}}]}`
    ONLY on verified primary SessionStart.
  - Skips subagents (parentConversationId, isSubagent, /subagents/ transcript path)
    and suppresses re-injection spam (per-conversationId state marker + transcript scan).
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import tempfile
from pathlib import Path
from typing import Any

_HERE = Path(__file__).resolve().parent
_ASSETS_DIR = (
    _HERE.parent / "assets"
    if (_HERE.parent / "plugin.json").is_file()
    else _HERE.parent.parent / "conduits"
)
DEFAULT_CONDUIT_PATH = _ASSETS_DIR / "fic_l1_boot_conduit.compiled.txt"
DEFAULT_MANIFEST_PATH = _ASSETS_DIR / "fic_l1_conduit_manifest.json"
HARD_CAP_BYTES = 1024
CONDUIT_MARKER = "[FIC-V2-L1"


def _read_stdin_payload() -> dict[str, Any]:
    if sys.stdin is None or sys.stdin.isatty():
        return {}
    raw = sys.stdin.read().strip()
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: {exc}\n")
        return {"_stdin_invalid": True}
    if not isinstance(parsed, dict):
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: expected JSON object, got {type(parsed).__name__}\n")
        return {"_stdin_invalid": True}
    return parsed


def is_subagent_payload(payload: dict[str, Any]) -> bool:
    if payload.get("isSubagent") or payload.get("is_subagent") or payload.get("subagent"):
        return True
    if payload.get("parentConversationId") or payload.get("parent_conversation_id"):
        return True
    agent_role = str(payload.get("agentRole") or payload.get("role") or "").strip().lower()
    if agent_role in ("subagent", "worker"):
        return True
    tpath = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").replace("\\", "/")
    if "/subagents/" in tpath or tpath.endswith("/subagent.jsonl") or "/subagent_" in tpath:
        return True
    return False


def _state_dir() -> Path:
    override = os.environ.get("FIC_BOOT_STATE_DIR", "").strip()
    if override:
        return Path(override)
    return Path(tempfile.gettempdir()) / "fic_v2_boot_state"


def _conv_id_from_payload(payload: dict[str, Any]) -> str:
    return str(payload.get("conversationId") or payload.get("conversation_id") or "").strip()


def _already_injected(payload: dict[str, Any], conv_id: str) -> bool:
    if payload.get("alreadyInjected") or payload.get("boot_injected"):
        return True
    source = str(payload.get("source") or payload.get("reason") or "").strip().lower()
    if source in ("compact", "resume", "reinjection", "already_injected"):
        return True

    tpath_raw = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").strip()
    if tpath_raw:
        tp = Path(tpath_raw)
        if tp.is_file():
            try:
                for raw_line in tp.read_text(encoding="utf-8", errors="replace").splitlines():
                    line = raw_line.strip()
                    if not line or CONDUIT_MARKER not in line:
                        continue
                    try:
                        entry = json.loads(line)
                    except json.JSONDecodeError:
                        continue
                    if not isinstance(entry, dict):
                        continue
                    # Ignore USER_INPUT / PLANNER_RESPONSE mentions (Antigravity writes Turn-1 USER_INPUT
                    # before firing SessionStart); suppress only when already injected as a SYSTEM step.
                    entry_type = str(entry.get("type") or "").upper()
                    entry_src = str(entry.get("source") or "").upper()
                    if entry_type == "SYSTEM_MESSAGE" or entry_src == "SYSTEM":
                        return True
                    if not entry_type and not entry_src:
                        return True
            except OSError as exc:
                sys.stderr.write(f"FIC_BOOT_TRANSCRIPT_READ_ERROR: {tp}: {exc}\n")
                return True

    if conv_id:
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        marker = _state_dir() / f"{digest}.injected"
        if marker.is_file():
            return True
    return False


def _mark_injected(conv_id: str) -> bool:
    if not conv_id:
        return True
    try:
        sdir = _state_dir()
        sdir.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        (sdir / f"{digest}.injected").write_text("1\n", encoding="utf-8")
        return True
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_STATE_WRITE_ERROR: {exc}\n")
        return False


def _is_valid_sha256_hex(val: object) -> bool:
    if not isinstance(val, str) or len(val) != 64:
        return False
    return all(ch in "0123456789abcdef" for ch in val)


def load_verified_conduit(
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> str | None:
    if not conduit_path.is_file() or not manifest_path.is_file():
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_OR_CONDUIT_MISSING: conduit={conduit_path.is_file()} manifest={manifest_path.is_file()}\n"
        )
        return None
    try:
        raw = conduit_path.read_bytes()
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_READ_ERROR: {conduit_path}: {exc}\n")
        return None
    if not raw or len(raw) > HARD_CAP_BYTES:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_SIZE_INVALID: {len(raw)} bytes\n")
        return None
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_UTF8_ERROR: {exc}\n")
        return None
    if CONDUIT_MARKER not in text:
        sys.stderr.write("FIC_BOOT_CONDUIT_MARKER_MISSING\n")
        return None

    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        sys.stderr.write(f"FIC_BOOT_MANIFEST_INVALID: {manifest_path}: {exc}\n")
        return None
    if not isinstance(manifest, dict):
        sys.stderr.write("FIC_BOOT_MANIFEST_NOT_OBJECT\n")
        return None

    expected_sha = manifest.get("conduit_sha256")
    if not _is_valid_sha256_hex(expected_sha):
        sys.stderr.write("FIC_BOOT_MANIFEST_SHA_MISSING\n")
        return None
    actual_sha = hashlib.sha256(raw).hexdigest()
    if expected_sha != actual_sha:
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_SHA_MISMATCH: expected={expected_sha} actual={actual_sha}\n"
        )
        return None

    expected_bytes = manifest.get("byte_count")
    if isinstance(expected_bytes, bool) or not isinstance(expected_bytes, int) or expected_bytes != len(raw):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_BYTE_COUNT_MISMATCH: expected={expected_bytes!r} actual={len(raw)}\n"
        )
        return None

    verified_cards = manifest.get("verified_cards")
    approved_cards = manifest.get("approved_mailbox_cards")
    if not isinstance(verified_cards, list) or not isinstance(approved_cards, list):
        sys.stderr.write("FIC_BOOT_MANIFEST_CARDS_MISSING\n")
        return None
    seen_stems: set[str] = set()
    for label, entries in (("verified_cards", verified_cards), ("approved_mailbox_cards", approved_cards)):
        for entry in entries:
            if not isinstance(entry, dict):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_INVALID: {label}\n")
                return None
            stem = entry.get("stem")
            card_sha = entry.get("sha256")
            if not isinstance(stem, str) or not stem.strip() or not _is_valid_sha256_hex(card_sha):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: {label}\n")
                return None
            norm_stem = stem.strip()
            if norm_stem in seen_stems:
                sys.stderr.write(f"FIC_BOOT_MANIFEST_DUPLICATE_CARD: {norm_stem}\n")
                return None
            seen_stems.add(norm_stem)

    declared_canon = manifest.get("verified_card_count")
    declared_approved = manifest.get("approved_mailbox_card_count")
    declared_total = manifest.get("total_anchored_count")
    if (
        len(verified_cards) != 18
        or len(approved_cards) != 3
        or len(seen_stems) != 21
        or isinstance(declared_canon, bool)
        or declared_canon != 18
        or isinstance(declared_approved, bool)
        or declared_approved != 3
        or isinstance(declared_total, bool)
        or declared_total != 21
    ):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_COUNT_MISMATCH: canon={len(verified_cards)}/{declared_canon!r} "
            f"approved={len(approved_cards)}/{declared_approved!r} total={len(seen_stems)}/{declared_total!r}\n"
        )
        return None

    return text


def evaluate_hook(
    payload: dict[str, Any],
    *,
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> dict[str, Any]:
    if os.environ.get("AGY_DISABLE_HOOKS") == "1" or os.environ.get("FIC_DISABLE_INJECTOR") == "1":
        return {}

    if payload.get("_stdin_invalid"):
        return {}

    event = str(payload.get("hookEventName") or payload.get("event") or "SessionStart").strip()
    if event and event.lower() not in ("sessionstart", "session-start", "session_start"):
        return {}

    if is_subagent_payload(payload):
        return {}

    conv_id = _conv_id_from_payload(payload)
    if _already_injected(payload, conv_id):
        return {}

    conduit_text = load_verified_conduit(conduit_path, manifest_path)
    if not conduit_text:
        return {}

    if not _mark_injected(conv_id):
        return {}
    return {"injectSteps": [{"systemMessage": {"systemMessage": conduit_text}}]}


def main() -> int:
    payload = _read_stdin_payload()
    out = evaluate_hook(payload)
    sys.stdout.write(json.dumps(out, separators=(",", ":")) + "\n")
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### `src/fic_v2/cli.py` (`94` lines · `4245` B · SHA-256 `cce13a96226d9ae7`)

- **Exported / Defined Symbols (1):** `main:L23`

```python
"""FIC Runtime v2.1 Command-Line Interface: compile, verify, hook, bench."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from fic_v2 import __version__
from fic_v2.ab_harness import DEFAULT_LIGHT_MODEL, LightAcpUnavailableError, run_ab_suite
from fic_v2.boot_injector import _read_stdin_payload, evaluate_hook
from fic_v2.conduit_compiler import (
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_FIC_GRAPH_DIR,
    DEFAULT_MANIFEST_PATH,
    ConduitCompileError,
    compile_conduit,
    verify_manifest,
)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="fic-v2", description="FIC Runtime v2.1 CLI")
    ap.add_argument("--version", action="version", version=f"fic-v2 {__version__}")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_compile = sub.add_parser("compile", help="Compile FIC L1 conduit via afmc_v2.compiler.compile_file")
    p_compile.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    p_compile.add_argument("--compiled-out", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    p_compile.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    p_compile.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)

    p_verify = sub.add_parser("verify", help="Verify compiled L1 conduit, manifest SHA-256, and 18+3 cards")
    p_verify.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    p_verify.add_argument("--compiled", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    p_verify.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    p_verify.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)

    sub.add_parser("hook", help="Execute SessionStart boot injector against stdin JSON payload")

    p_bench = sub.add_parser("bench", help="Run zero-regex :8090 + FASB + pytest coding A/B benchmark")
    p_bench.add_argument("--tasks", nargs="*", default=None)
    p_bench.add_argument("--model", default=DEFAULT_LIGHT_MODEL)
    p_bench.add_argument("--timeout-sec", type=float, default=120.0)
    p_bench.add_argument("--concurrency", type=int, default=3)
    p_bench.add_argument("--no-fasb", action="store_true")
    p_bench.add_argument("--out", type=Path, default=None)
    p_bench.add_argument("--out-jsonl", type=Path, default=None)

    args = ap.parse_args(argv)
    try:
        if args.cmd == "compile":
            res = compile_conduit(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_out_path=args.compiled_out,
            )
            print(json.dumps({"ok": True, "compiler": res["compiler"], "byte_count": res["byte_count"], "verified_card_count": res["verified_card_count"], "approved_mailbox_card_count": res["approved_mailbox_card_count"]}))
            return 0
        if args.cmd == "verify":
            res = verify_manifest(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_path=args.compiled,
            )
            print(json.dumps({"ok": True, "byte_count": res["byte_count"], "conduit_sha256": res["conduit_sha256"], "verified_card_count": len(res["verified_cards"]), "approved_mailbox_card_count": len(res.get("approved_mailbox_cards", []))}))
            return 0
        if args.cmd == "hook":
            out = evaluate_hook(_read_stdin_payload())
            sys.stdout.write(json.dumps(out, separators=(",", ":")) + "\n")
            return 0
        if args.cmd == "bench":
            res = run_ab_suite(
                task_ids=args.tasks,
                model_id=args.model,
                timeout_sec=args.timeout_sec,
                concurrency=args.concurrency,
                run_fasb=not args.no_fasb,
                out_path=args.out,
                out_jsonl_path=args.out_jsonl,
            )
            print(json.dumps(res, indent=2))
            return 0
    except (ConduitCompileError, LightAcpUnavailableError, ValueError) as exc:
        sys.stderr.write(f"{exc}\n")
        return 2
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
```

### `src/fic_v2/conduit_compiler.py` (`482` lines · `20339` B · SHA-256 `3f2542de948ae8b6`)

- **Exported / Defined Symbols (11):** `ConduitCompileError:L68`, `__init__:L71`, `sha256_bytes:L77`, `_resolve_graph_root:L81`, `_extract_bundle_cards:L89`, `_sync_plugin_assets:L97`, `_check_markers_and_budget:L107`, `compile_conduit:L136`, `_verify_card_entries_on_disk:L243`, `verify_manifest:L277`, `main:L430`

```python
#!/usr/bin/env python3
"""FIC Runtime v2.1 Conduit Compiler — delegates strictly to `afmc_v2.compiler.compile_file()`.

Zero parallel parser, zero bypass:
  1. Parses, disk-verifies every @DEEP_REF card (18 AU canon cards + 3 approved au-mailbox
     FIC cards), and compiles `conduits/fic_l1_boot_conduit.afmc` via `afmc_v2.compiler.compile_file`.
  2. Enforces <= 950 B target / <= 1,024 B hard cap UTF-8 on the COMPILED L1 conduit payload.
  3. Verifies required concept markers and -Infinity veto tokens.
  4. Emits deterministic `fic_l1_boot_conduit.compiled.txt` + `fic_l1_conduit_manifest.json`
     and syncs them into staged Lock-1 plugin `plugins/fic-boot-conduit/assets/`.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

AFMC_V2_SRC = Path("$FRACTAL_HOME/packages/afmc-v2/src")
FAC_PY_SRC = Path("$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src")
for _dep_src in (AFMC_V2_SRC, FAC_PY_SRC):
    if _dep_src.is_dir() and str(_dep_src) not in sys.path:
        sys.path.insert(0, str(_dep_src))

from afmc_v2.compiler import CompiledBundle, compile_file  # noqa: E402
from afmc_v2.grammar import (  # noqa: E402
    AfmcBrokenRefError,
    AfmcError,
    AfmcL1BudgetExceededError,
)
from afmc_v2.link_verifier import DEFAULT_AU_MAILBOX_APPROVED_DIR  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_CONDUIT_SOURCE_PATH = REPO_ROOT / "conduits" / "fic_l1_boot_conduit.afmc"
DEFAULT_COMPILED_CONDUIT_PATH = REPO_ROOT / "conduits" / "fic_l1_boot_conduit.compiled.txt"
DEFAULT_MANIFEST_PATH = REPO_ROOT / "conduits" / "fic_l1_conduit_manifest.json"
DEFAULT_PLUGIN_ASSETS_DIR = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets"
DEFAULT_FIC_GRAPH_DIR = Path(
    "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core"
)

HARD_CAP_BYTES = 1024
DEFAULT_TARGET_CAP_BYTES = 950

REQUIRED_VETO_TOKENS = (
    "EXERCISED_EMPTY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "HOOK_CWD_DEFECT",
    "UNTESTED_INFLUENCE_H1",
)

REQUIRED_CONCEPT_MARKERS = (
    "parent_before_leaf",
    "ValidMask",
    "Var",
    "-Infinity",
    "au_read_card",
    "Fractal_Intelligence_Core",
    "semantica_query_decisions",
    "fta-eval",
)


class ConduitCompileError(RuntimeError):
    """Raised when an AFMC v2.1 conduit breaches syntax, budget, markers, or disk card anchors."""

    def __init__(self, code: str, detail: str) -> None:
        self.code = code
        self.detail = detail
        super().__init__(f"{code}: {detail}")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _resolve_graph_root(graph_dir: Path) -> Path:
    """`afmc_v2` resolves `<kg_root>/<graph_name>`, so convert `.../Fractal_Intelligence_Core` to its parent."""
    gd = Path(graph_dir).resolve()
    if gd.name == "Fractal_Intelligence_Core":
        return gd.parent
    return gd


def _extract_bundle_cards(bundle: CompiledBundle) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    if bundle.links is None:
        return [], []
    canon = [c.to_dict() for c in bundle.links.deep_ref_cards]
    approved = [c.to_dict() for c in bundle.links.approved_mailbox_cards]
    return canon, approved


def _sync_plugin_assets(
    compiled_bytes: bytes,
    manifest_text: str,
    plugin_assets_dir: Path,
) -> None:
    plugin_assets_dir.mkdir(parents=True, exist_ok=True)
    (plugin_assets_dir / "fic_l1_boot_conduit.compiled.txt").write_bytes(compiled_bytes)
    (plugin_assets_dir / "fic_l1_conduit_manifest.json").write_text(manifest_text, encoding="utf-8")


def _check_markers_and_budget(text: str, byte_count: int, max_bytes: int, label: str) -> int:
    effective_cap = min(HARD_CAP_BYTES, int(max_bytes))
    if byte_count == 0:
        raise ConduitCompileError("CONDUIT_EMPTY", f"Compiled conduit is 0 bytes: {label}")
    if byte_count > HARD_CAP_BYTES:
        raise ConduitCompileError(
            "CONDUIT_HARD_CAP_EXCEEDED",
            f"{label} is {byte_count} bytes > hard cap {HARD_CAP_BYTES} bytes",
        )
    if byte_count > effective_cap:
        raise ConduitCompileError(
            "CONDUIT_TARGET_CAP_EXCEEDED",
            f"{label} is {byte_count} bytes > target cap {effective_cap} bytes",
        )
    missing_markers = [m for m in REQUIRED_CONCEPT_MARKERS if m not in text]
    if missing_markers:
        raise ConduitCompileError(
            "CONDUIT_MISSING_MARKERS",
            f"Missing required AFMC markers: {missing_markers}",
        )
    missing_vetoes = [v for v in REQUIRED_VETO_TOKENS if v not in text]
    if missing_vetoes:
        raise ConduitCompileError(
            "CONDUIT_MISSING_VETOES",
            f"Missing required -Infinity veto tokens: {missing_vetoes}",
        )
    return effective_cap


def compile_conduit(
    conduit_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    manifest_path: Path | None = DEFAULT_MANIFEST_PATH,
    graph_dir: Path = DEFAULT_FIC_GRAPH_DIR,
    *,
    compiled_out_path: Path | None = DEFAULT_COMPILED_CONDUIT_PATH,
    approved_dir: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
    plugin_assets_dir: Path | None = DEFAULT_PLUGIN_ASSETS_DIR,
    max_bytes: int = DEFAULT_TARGET_CAP_BYTES,
    min_cards: int = 18,
    min_approved_cards: int = 3,
) -> dict[str, Any]:
    """Compile an AFMC v2.1 `.afmc` source strictly through `afmc_v2.compiler.compile_file()`."""
    cpath = Path(conduit_path).resolve()
    if not cpath.is_file():
        raise ConduitCompileError("CONDUIT_MISSING", f"Conduit source file not found: {cpath}")

    kg_root = _resolve_graph_root(graph_dir)
    try:
        bundle = compile_file(
            cpath,
            verify_links=True,
            kg_root=kg_root,
            approved_root=Path(approved_dir),
        )
    except AfmcBrokenRefError as exc:
        raise ConduitCompileError("FIC_CARD_NOT_FOUND", str(exc)) from exc
    except AfmcL1BudgetExceededError as exc:
        raise ConduitCompileError("CONDUIT_HARD_CAP_EXCEEDED", str(exc)) from exc
    except AfmcError as exc:
        raise ConduitCompileError(exc.code, str(exc)) from exc

    compiled_bytes = bundle.l1_conduit.encode("utf-8")
    byte_count = len(compiled_bytes)
    effective_cap = _check_markers_and_budget(bundle.l1_conduit, byte_count, max_bytes, cpath.name)

    canon_cards, approved_cards = _extract_bundle_cards(bundle)
    if len(canon_cards) < min_cards:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_DEEP_REFS",
            f"Conduit verified {len(canon_cards)} canon disk cards < required minimum {min_cards}",
        )
    if len(approved_cards) < min_approved_cards:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_APPROVED_CARDS",
            f"Conduit verified {len(approved_cards)} approved mailbox cards < required minimum {min_approved_cards}",
        )
    required_total = min_cards + min_approved_cards
    if len(canon_cards) + len(approved_cards) < required_total:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_TOTAL_CARDS",
            f"Conduit anchored {len(canon_cards) + len(approved_cards)} total cards < required minimum {required_total}",
        )

    source_raw = cpath.read_bytes()
    compiled_rel = (
        Path(compiled_out_path).resolve().relative_to(REPO_ROOT).as_posix()
        if compiled_out_path is not None and Path(compiled_out_path).resolve().is_relative_to(REPO_ROOT)
        else (str(compiled_out_path) if compiled_out_path is not None else "")
    )
    manifest: dict[str, Any] = {
        "schema": "fic-v2.1-l1-manifest",
        "compiler": "afmc_v2.compiler.compile_file",
        "module": bundle.module.name,
        "module_version": bundle.module.version,
        "source_relpath": (
            cpath.relative_to(REPO_ROOT).as_posix()
            if cpath.is_relative_to(REPO_ROOT)
            else str(cpath)
        ),
        "source_sha256": sha256_bytes(source_raw),
        "compiled_relpath": compiled_rel,
        "conduit_sha256": sha256_bytes(compiled_bytes),
        "byte_count": byte_count,
        "hard_cap_bytes": HARD_CAP_BYTES,
        "target_cap_bytes": effective_cap,
        "graph_dir": str(Path(graph_dir).resolve()),
        "approved_dir": str(Path(approved_dir).resolve()),
        "verified_card_count": len(canon_cards),
        "approved_mailbox_card_count": len(approved_cards),
        "total_anchored_count": len(canon_cards) + len(approved_cards),
        "verified_cards": canon_cards,
        "approved_mailbox_cards": approved_cards,
        "veto_tokens": list(REQUIRED_VETO_TOKENS),
        "deep_ref_hooks": [
            "au_read_card",
            "semantica_query_decisions",
            "jesl-v3-kernel fta-eval",
        ],
        "compiled_at_utc": datetime.now(timezone.utc).isoformat(),
    }

    manifest_text = json.dumps(manifest, indent=2) + "\n"
    if compiled_out_path is not None:
        out_p = Path(compiled_out_path).resolve()
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_bytes(compiled_bytes)
    if manifest_path is not None:
        mpath = Path(manifest_path).resolve()
        mpath.parent.mkdir(parents=True, exist_ok=True)
        mpath.write_text(manifest_text, encoding="utf-8")
    if plugin_assets_dir is not None and compiled_out_path is not None and manifest_path is not None:
        _sync_plugin_assets(compiled_bytes, manifest_text, Path(plugin_assets_dir).resolve())

    return manifest


def _verify_card_entries_on_disk(
    entries: list[dict[str, Any]],
    *,
    label: str,
) -> None:
    stems: list[str] = []
    for entry in entries:
        if not isinstance(entry, dict):
            raise ConduitCompileError("MANIFEST_CARD_INVALID", f"{label} entry must be an object")
        stem = str(entry.get("stem") or "").strip()
        abs_path = str(entry.get("abs_path") or "").strip()
        expected_sha = str(entry.get("sha256") or "").strip()
        if not stem or not abs_path or len(expected_sha) != 64:
            raise ConduitCompileError(
                "MANIFEST_CARD_STEM_MISSING",
                f"{label} entry missing stem/abs_path/sha256: {entry!r}",
            )
        disk_path = Path(abs_path)
        if not disk_path.is_file():
            raise ConduitCompileError(
                "FIC_CARD_NOT_FOUND",
                f"{label} card {stem!r} missing on disk at {disk_path}",
            )
        actual_sha = sha256_bytes(disk_path.read_bytes())
        if actual_sha != expected_sha:
            raise ConduitCompileError(
                "CARD_SHA_DRIFT",
                f"{label} card {stem!r} SHA drifted on disk: expected={expected_sha} actual={actual_sha}",
            )
        stems.append(stem)
    if len(stems) != len(set(stems)):
        raise ConduitCompileError("MANIFEST_CARD_INVENTORY_MISMATCH", f"Duplicate stems in {label}: {stems}")


def verify_manifest(
    conduit_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
    graph_dir: Path = DEFAULT_FIC_GRAPH_DIR,
    *,
    compiled_path: Path = DEFAULT_COMPILED_CONDUIT_PATH,
    approved_dir: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> dict[str, Any]:
    """Re-verify source AFMC v2.1 compilation, compiled L1 bytes/SHA-256, and every disk card SHA-256."""
    src_p = Path(conduit_path).resolve()
    comp_p = Path(compiled_path).resolve()
    mpath = Path(manifest_path).resolve()
    if not src_p.is_file() or not comp_p.is_file() or not mpath.is_file():
        raise ConduitCompileError(
            "MANIFEST_OR_CONDUIT_MISSING",
            f"Missing source={src_p.is_file()} compiled={comp_p.is_file()} manifest={mpath.is_file()}",
        )

    try:
        manifest = json.loads(mpath.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ConduitCompileError("MANIFEST_INVALID_JSON", f"Failed to parse manifest {mpath}: {exc}") from exc
    if not isinstance(manifest, dict):
        raise ConduitCompileError("MANIFEST_NOT_OBJECT", "Manifest JSON must be an object")
    if (
        manifest.get("schema") != "fic-v2.1-l1-manifest"
        or manifest.get("compiler") != "afmc_v2.compiler.compile_file"
    ):
        raise ConduitCompileError(
            "MANIFEST_SCHEMA_MISMATCH",
            f"Expected schema='fic-v2.1-l1-manifest' compiler='afmc_v2.compiler.compile_file', "
            f"got schema={manifest.get('schema')!r} compiler={manifest.get('compiler')!r}",
        )

    comp_raw = comp_p.read_bytes()
    try:
        comp_text = comp_raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ConduitCompileError("CONDUIT_INVALID_UTF8", f"Compiled conduit is not valid UTF-8: {exc}") from exc

    actual_comp_sha = sha256_bytes(comp_raw)
    expected_comp_sha = manifest.get("conduit_sha256")
    if not isinstance(expected_comp_sha, str) or not expected_comp_sha or expected_comp_sha != actual_comp_sha:
        raise ConduitCompileError(
            "MANIFEST_SHA_MISMATCH",
            f"Manifest SHA {expected_comp_sha!r} != compiled disk SHA {actual_comp_sha}",
        )
    expected_bytes = manifest.get("byte_count")
    if (
        len(comp_raw) > HARD_CAP_BYTES
        or isinstance(expected_bytes, bool)
        or not isinstance(expected_bytes, int)
        or expected_bytes != len(comp_raw)
    ):
        raise ConduitCompileError(
            "MANIFEST_SIZE_MISMATCH",
            f"Manifest byte_count={expected_bytes!r} vs compiled disk={len(comp_raw)}",
        )

    actual_src_sha = sha256_bytes(src_p.read_bytes())
    expected_src_sha = manifest.get("source_sha256")
    if not isinstance(expected_src_sha, str) or expected_src_sha != actual_src_sha:
        raise ConduitCompileError(
            "MANIFEST_SOURCE_SHA_MISMATCH",
            f"Manifest source_sha256={expected_src_sha!r} != source disk SHA {actual_src_sha}",
        )

    verified_cards = manifest.get("verified_cards")
    if not isinstance(verified_cards, list) or not verified_cards:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            "Manifest verified_cards must be a non-empty list",
        )
    _verify_card_entries_on_disk(verified_cards, label="verified_cards")

    approved_cards = manifest.get("approved_mailbox_cards")
    if not isinstance(approved_cards, list) or not approved_cards:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            "Manifest approved_mailbox_cards must be a non-empty list",
        )
    _verify_card_entries_on_disk(approved_cards, label="approved_mailbox_cards")

    # Confirm deterministic parity with fresh `afmc_v2.compiler.compile_file()`.
    kg_root = _resolve_graph_root(graph_dir)
    try:
        fresh = compile_file(src_p, verify_links=True, kg_root=kg_root, approved_root=Path(approved_dir))
    except AfmcError as exc:
        raise ConduitCompileError(exc.code, str(exc)) from exc

    if fresh.sha256 != actual_comp_sha:
        raise ConduitCompileError(
            "COMPILED_OUTPUT_DRIFT",
            f"Recompiling {src_p.name} via afmc-v2 yielded sha={fresh.sha256} != disk sha={actual_comp_sha}",
        )
    declared_target_cap = manifest.get("target_cap_bytes")
    declared_hard_cap = manifest.get("hard_cap_bytes")
    if (
        isinstance(declared_target_cap, bool)
        or declared_target_cap != DEFAULT_TARGET_CAP_BYTES
        or isinstance(declared_hard_cap, bool)
        or declared_hard_cap != HARD_CAP_BYTES
    ):
        raise ConduitCompileError(
            "MANIFEST_CAP_MISMATCH",
            f"Manifest caps must be target={DEFAULT_TARGET_CAP_BYTES} hard={HARD_CAP_BYTES}, "
            f"got target={declared_target_cap!r} hard={declared_hard_cap!r}",
        )
    _check_markers_and_budget(comp_text, len(comp_raw), DEFAULT_TARGET_CAP_BYTES, comp_p.name)

    fresh_canon_stems = {c.stem for c in (fresh.links.deep_ref_cards if fresh.links else ())}
    fresh_approved_stems = {c.stem for c in (fresh.links.approved_mailbox_cards if fresh.links else ())}
    manifest_canon_stems = {str(c["stem"]).strip() for c in verified_cards}
    manifest_approved_stems = {str(c["stem"]).strip() for c in approved_cards}

    if len(manifest_canon_stems) != 18 or len(manifest_approved_stems) != 3:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Expected 18 canon + 3 approved cards (21 total), got {len(manifest_canon_stems)}+{len(manifest_approved_stems)}",
        )
    if manifest_canon_stems & manifest_approved_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Duplicate stems across verified_cards and approved_mailbox_cards: {sorted(manifest_canon_stems & manifest_approved_stems)}",
        )
    if manifest_canon_stems != fresh_canon_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Manifest canon stems {sorted(manifest_canon_stems)} != AFMC AST stems {sorted(fresh_canon_stems)}",
        )
    if manifest_approved_stems != fresh_approved_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Manifest approved stems {sorted(manifest_approved_stems)} != AFMC AST stems {sorted(fresh_approved_stems)}",
        )
    declared_canon = manifest.get("verified_card_count")
    declared_approved = manifest.get("approved_mailbox_card_count")
    declared_total = manifest.get("total_anchored_count")
    if (
        isinstance(declared_canon, bool)
        or declared_canon != 18
        or isinstance(declared_approved, bool)
        or declared_approved != 3
        or isinstance(declared_total, bool)
        or declared_total != 21
    ):
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Declared counts must be 18+3=21, got verified={declared_canon!r} approved={declared_approved!r} total={declared_total!r}",
        )
    return manifest


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compile and verify FIC v2.1 L1 boot conduit via AFMC v2.1")
    parser.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    parser.add_argument("--compiled-out", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    parser.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)
    parser.add_argument("--approved-dir", type=Path, default=DEFAULT_AU_MAILBOX_APPROVED_DIR)
    parser.add_argument("--max-bytes", type=int, default=DEFAULT_TARGET_CAP_BYTES)
    parser.add_argument("--min-cards", type=int, default=18)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args(argv)

    try:
        if args.verify_only:
            res = verify_manifest(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_path=args.compiled_out,
                approved_dir=args.approved_dir,
            )
        else:
            res = compile_conduit(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_out_path=args.compiled_out,
                approved_dir=args.approved_dir,
                max_bytes=args.max_bytes,
                min_cards=args.min_cards,
            )
    except ConduitCompileError as exc:
        sys.stderr.write(f"{exc}\n")
        return 2

    print(
        json.dumps(
            {
                "ok": True,
                "compiler": res.get("compiler"),
                "byte_count": res["byte_count"],
                "conduit_sha256": res["conduit_sha256"],
                "verified_card_count": len(res["verified_cards"]),
                "approved_mailbox_card_count": len(res.get("approved_mailbox_cards", [])),
                "total_anchored_count": res.get("total_anchored_count", len(res["verified_cards"])),
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### `plugins/fic-boot-conduit/hooks.json` (`11` lines · `181` B · SHA-256 `7eca06530574fdeb`)

- **Exported / Defined Symbols (0):** (config/data module)

```json
{
  "fic-boot-conduit": {
    "SessionStart": [
      {
        "type": "command",
        "command": "python3 ./scripts/boot_injector.py",
        "timeout": 5
      }
    ]
  }
}
```

### `plugins/fic-boot-conduit/plugin.json` (`14` lines · `485` B · SHA-256 `5d20d50298b3b2b0`)

- **Exported / Defined Symbols (0):** (config/data module)

```json
{
  "name": "fic-boot-conduit",
  "displayName": "FIC v2.1 Boot Conduit",
  "version": "2.1.0",
  "description": "Standalone Lock-1 SessionStart plugin injecting the AFMC v2.1-compiled <=950B FIC L1 boot conduit anchored to 18 Fractal_Intelligence_Core disk cards and 3 approved au-mailbox cards (zero cross-plugin imports, stdlib-only, foreign-CWD-safe).",
  "author": "operator",
  "keywords": [
    "fic",
    "afmc-v2",
    "boot-conduit",
    "session-start",
    "lock-1"
  ]
}
```

### `plugins/fic-boot-conduit/assets/fic_l1_boot_conduit.compiled.txt` (`6` lines · `553` B · SHA-256 `190f6bd2573f00cf`)

- **Exported / Defined Symbols (0):** (config/data module)

```json
[FIC-V2-L1|AFMC2.1|CAP=950B]
SOLVE:parent_before_leaf:pin schemas,ports,exit_walls FIRST;freeze parent;inpaint leaves;async parallel default
TENSOR:ValidMask+Var>0:stratify axes;mask missing valid=false(0 infill);Var(axis)>0 anti-clone;zero regex intent
VETO:-Infinity(fail-closed):EXERCISED_EMPTY|ROW_AS_PROOF|SELF_MIRROR_THEATER|HOOK_CWD_DEFECT|UNTESTED_INFLUENCE_H1
GATES:au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb
DEEP_REF:Fractal_Intelligence_Core via au_read_card[AX-01..12,EP-01..06;+AX-13,+async-parallel,+AX-14]
```

### `plugins/fic-boot-conduit/assets/fic_l1_conduit_manifest.json` (`266` lines · `13297` B · SHA-256 `4a79cbc6b53f6ed3`)

- **Exported / Defined Symbols (0):** (config/data module)

```json
{
  "schema": "fic-v2.1-l1-manifest",
  "compiler": "afmc_v2.compiler.compile_file",
  "module": "fic_v2_boot",
  "module_version": "2.1.0",
  "source_relpath": "conduits/fic_l1_boot_conduit.afmc",
  "source_sha256": "338e0369f710478e3b28f87431f44f41487e27911bb15ac3cf436cbf8406e92e",
  "compiled_relpath": "conduits/fic_l1_boot_conduit.compiled.txt",
  "conduit_sha256": "190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c",
  "byte_count": 553,
  "hard_cap_bytes": 1024,
  "target_cap_bytes": 950,
  "graph_dir": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core",
  "approved_dir": "$FRACTAL_HOME/au-mailbox/approved",
  "verified_card_count": 18,
  "approved_mailbox_card_count": 3,
  "total_anchored_count": 21,
  "verified_cards": [
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-01-parent-container-gpu-inpainting",
      "layer": "cards",
      "relpath": "cards/fic-ax-01-parent-container-gpu-inpainting.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-01-parent-container-gpu-inpainting.md",
      "bytes": 10641,
      "sha256": "f070c8b15794abc10caa9c6ba2a60b64ed92077ca03f4f503b0e7c036e65380d",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-02-fcp-computation-floor",
      "layer": "cards",
      "relpath": "cards/fic-ax-02-fcp-computation-floor.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-02-fcp-computation-floor.md",
      "bytes": 13710,
      "sha256": "0c9bf3415934dd58506348a7cda9484c5a7a29de5841960ad884b3548bf90330",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-03-zero-tensor-cosplay-and-stratified-horizons",
      "layer": "cards",
      "relpath": "cards/fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
      "bytes": 9937,
      "sha256": "3f23388c6cb88cee7be9393cc4c0cc0ede67f73c061e5a4896254f8e309830ef",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-04-two-speed-shadow-buffer-pipelining",
      "layer": "cards",
      "relpath": "cards/fic-ax-04-two-speed-shadow-buffer-pipelining.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-04-two-speed-shadow-buffer-pipelining.md",
      "bytes": 10558,
      "sha256": "7cfef5cbe8e91d2a7ec21faca029b19200ff9328bb029b4afdae1b9dd8640c6a",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-05-dual-polarity-anchor-and-repulsion-fields",
      "layer": "cards",
      "relpath": "cards/fic-ax-05-dual-polarity-anchor-and-repulsion-fields.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-05-dual-polarity-anchor-and-repulsion-fields.md",
      "bytes": 9149,
      "sha256": "b04dc84013df2be9cbd97f501bb00f7b2d9ff057cb39c8bed33c2140cf4341cd",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-06-bayesian-structural-invariance",
      "layer": "cards",
      "relpath": "cards/fic-ax-06-bayesian-structural-invariance.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-06-bayesian-structural-invariance.md",
      "bytes": 9346,
      "sha256": "ad7823b3c53524c324cd630c8a0f66644a4b0f24ea8b5ca5edbd205395722f5f",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-07-three-signal-anti-lobotomy-integrity",
      "layer": "cards",
      "relpath": "cards/fic-ax-07-three-signal-anti-lobotomy-integrity.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-07-three-signal-anti-lobotomy-integrity.md",
      "bytes": 11684,
      "sha256": "23f6f8b6a86bc96eafeadd028b434ec507a5439ca5cf2dfcdc60663cddd2519f",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-08-kraken-n12-scale-invariance",
      "layer": "cards",
      "relpath": "cards/fic-ax-08-kraken-n12-scale-invariance.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-08-kraken-n12-scale-invariance.md",
      "bytes": 13614,
      "sha256": "37a4ce30114aca27ca665287faef15ebe30cdab9e6d1e67e661fe55c2cb72b59",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-09-ch-law-01-deterministic-substrate-truth",
      "layer": "cards",
      "relpath": "cards/fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
      "bytes": 9959,
      "sha256": "1d81020cef659b947a9956db91742f7f6d5776b22a0924eca4ff0504ac485522",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-10-anti-hedging-coupled-thesis-and-invalidation",
      "layer": "cards",
      "relpath": "cards/fic-ax-10-anti-hedging-coupled-thesis-and-invalidation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-10-anti-hedging-coupled-thesis-and-invalidation.md",
      "bytes": 9753,
      "sha256": "20ec66c5a0e155a2a75ee625c6ed2b24fda214357b78c9b57502f96cef2a61d3",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-11-inverse-z-to-a-decompilation-before-forward",
      "layer": "cards",
      "relpath": "cards/fic-ax-11-inverse-z-to-a-decompilation-before-forward.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-11-inverse-z-to-a-decompilation-before-forward.md",
      "bytes": 10228,
      "sha256": "46d74bae5c85ee5e970d7ea9d73a7deee0d656a58a1a8be4c184661be2d353c4",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-12-cross-domain-isomorphism-and-rsi-distillation",
      "layer": "cards",
      "relpath": "cards/fic-ax-12-cross-domain-isomorphism-and-rsi-distillation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-12-cross-domain-isomorphism-and-rsi-distillation.md",
      "bytes": 11062,
      "sha256": "9085a2b331c4992f4ffe1b2dae630ab017f05812f90ebc04c0738a4cb1faaff5",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-01-stale-substrate-regex-cosplay-overhaul",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-01-stale-substrate-regex-cosplay-overhaul.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-01-stale-substrate-regex-cosplay-overhaul.md",
      "bytes": 6909,
      "sha256": "abc54b6be98c7718e12a913f0b0514dce1216d857f23655a76a35aca039f31f2",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-02-uniform-lookback-horizon-amputation",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-02-uniform-lookback-horizon-amputation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-02-uniform-lookback-horizon-amputation.md",
      "bytes": 5519,
      "sha256": "83f51764d3ca348b0bfa665c1b00cfbc8b241b171d62dbeb1f40deeb61fb1d3a",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-03-goodhart-self-typed-float-lobotomy",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-03-goodhart-self-typed-float-lobotomy.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-03-goodhart-self-typed-float-lobotomy.md",
      "bytes": 5703,
      "sha256": "d786fb157008c13e346f167ea5f8731f974630106d91e4867ed7fd3744da769c",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-04-exponential-decay-murdering-long-horizon-laws",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-04-exponential-decay-murdering-long-horizon-laws.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-04-exponential-decay-murdering-long-horizon-laws.md",
      "bytes": 4886,
      "sha256": "9df91c4a97b1a3a89d295f5e7d975b4318877c9a27352e3358afeff4bad67d87",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency.md",
      "bytes": 5833,
      "sha256": "a2452efff5a6ee65ad0b81983a3ecf71c8352dc748f2f4b7a11cd5c9740af346",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss.md",
      "bytes": 5947,
      "sha256": "c3a11311a89bccde8038ad4ee1d2555f742cc0cc1a1a4e69376d3c542d79a255",
      "status": "CANON_DISK"
    }
  ],
  "approved_mailbox_cards": [
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md",
      "bytes": 9094,
      "sha256": "2c8a97126d38164a74ee467bd4dc5e4b80c2f86053bdf684ff3e02fab54bf916",
      "status": "APPROVED_MAILBOX"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md",
      "bytes": 3105,
      "sha256": "f3d2ea63bd1742165354e3f61af31b7214dcf8b4f59ea387a7d01bcd7d970f63",
      "status": "APPROVED_MAILBOX"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md",
      "bytes": 5339,
      "sha256": "746aad8d662ecb7f5af45ec2485f03e934a83134251ea8383fe7ba2f5361bf98",
      "status": "APPROVED_MAILBOX"
    }
  ],
  "veto_tokens": [
    "EXERCISED_EMPTY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "HOOK_CWD_DEFECT",
    "UNTESTED_INFLUENCE_H1"
  ],
  "deep_ref_hooks": [
    "au_read_card",
    "semantica_query_decisions",
    "jesl-v3-kernel fta-eval"
  ],
  "compiled_at_utc": "2026-12-23T15:12:48.695910+00:00"
}
```

### `plugins/fic-boot-conduit/scripts/boot_injector.py` (`285` lines · `11121` B · SHA-256 `56705ad4b7d55595`)

- **Exported / Defined Symbols (10):** `_read_stdin_payload:L42`, `is_subagent_payload:L59`, `_state_dir:L73`, `_conv_id_from_payload:L80`, `_already_injected:L84`, `_mark_injected:L126`, `_is_valid_sha256_hex:L140`, `load_verified_conduit:L146`, `evaluate_hook:L244`, `main:L276`

```python
#!/usr/bin/env python3
"""FIC v2.1 Standalone, Stdlib-Only, Foreign-CWD-Safe SessionStart Hook Injector.

Byte-identical between `src/fic_v2/boot_injector.py` and
`plugins/fic-boot-conduit/scripts/boot_injector.py`.

Hard guarantees:
  - Zero external imports (stdlib only) and <15ms in-process execution target.
  - Resolves compiled L1 conduit & manifest strictly from Path(__file__).resolve() (CWD-agnostic).
  - Non-bricking fail-closed SessionStart contract (strict Antigravity protojson ABI):
    NEVER blocks session startup and NEVER emits unrecognized keys (`decision`/`additionalContext`
    fail Antigravity protojson unmarshaling). On any conduit/manifest corruption, missing file,
    >1024 B payload, UTF-8 error, SHA mismatch, or card-inventory mismatch, emits a `FIC_BOOT_*`
    diagnostic token to stderr and returns `{}` WITH `injectSteps` withheld.
  - Emits `{"injectSteps": [{"systemMessage": {"systemMessage": <compiled L1 conduit <= 1024 B>}}]}`
    ONLY on verified primary SessionStart.
  - Skips subagents (parentConversationId, isSubagent, /subagents/ transcript path)
    and suppresses re-injection spam (per-conversationId state marker + transcript scan).
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import tempfile
from pathlib import Path
from typing import Any

_HERE = Path(__file__).resolve().parent
_ASSETS_DIR = (
    _HERE.parent / "assets"
    if (_HERE.parent / "plugin.json").is_file()
    else _HERE.parent.parent / "conduits"
)
DEFAULT_CONDUIT_PATH = _ASSETS_DIR / "fic_l1_boot_conduit.compiled.txt"
DEFAULT_MANIFEST_PATH = _ASSETS_DIR / "fic_l1_conduit_manifest.json"
HARD_CAP_BYTES = 1024
CONDUIT_MARKER = "[FIC-V2-L1"


def _read_stdin_payload() -> dict[str, Any]:
    if sys.stdin is None or sys.stdin.isatty():
        return {}
    raw = sys.stdin.read().strip()
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: {exc}\n")
        return {"_stdin_invalid": True}
    if not isinstance(parsed, dict):
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: expected JSON object, got {type(parsed).__name__}\n")
        return {"_stdin_invalid": True}
    return parsed


def is_subagent_payload(payload: dict[str, Any]) -> bool:
    if payload.get("isSubagent") or payload.get("is_subagent") or payload.get("subagent"):
        return True
    if payload.get("parentConversationId") or payload.get("parent_conversation_id"):
        return True
    agent_role = str(payload.get("agentRole") or payload.get("role") or "").strip().lower()
    if agent_role in ("subagent", "worker"):
        return True
    tpath = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").replace("\\", "/")
    if "/subagents/" in tpath or tpath.endswith("/subagent.jsonl") or "/subagent_" in tpath:
        return True
    return False


def _state_dir() -> Path:
    override = os.environ.get("FIC_BOOT_STATE_DIR", "").strip()
    if override:
        return Path(override)
    return Path(tempfile.gettempdir()) / "fic_v2_boot_state"


def _conv_id_from_payload(payload: dict[str, Any]) -> str:
    return str(payload.get("conversationId") or payload.get("conversation_id") or "").strip()


def _already_injected(payload: dict[str, Any], conv_id: str) -> bool:
    if payload.get("alreadyInjected") or payload.get("boot_injected"):
        return True
    source = str(payload.get("source") or payload.get("reason") or "").strip().lower()
    if source in ("compact", "resume", "reinjection", "already_injected"):
        return True

    tpath_raw = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").strip()
    if tpath_raw:
        tp = Path(tpath_raw)
        if tp.is_file():
            try:
                for raw_line in tp.read_text(encoding="utf-8", errors="replace").splitlines():
                    line = raw_line.strip()
                    if not line or CONDUIT_MARKER not in line:
                        continue
                    try:
                        entry = json.loads(line)
                    except json.JSONDecodeError:
                        continue
                    if not isinstance(entry, dict):
                        continue
                    # Ignore USER_INPUT / PLANNER_RESPONSE mentions (Antigravity writes Turn-1 USER_INPUT
                    # before firing SessionStart); suppress only when already injected as a SYSTEM step.
                    entry_type = str(entry.get("type") or "").upper()
                    entry_src = str(entry.get("source") or "").upper()
                    if entry_type == "SYSTEM_MESSAGE" or entry_src == "SYSTEM":
                        return True
                    if not entry_type and not entry_src:
                        return True
            except OSError as exc:
                sys.stderr.write(f"FIC_BOOT_TRANSCRIPT_READ_ERROR: {tp}: {exc}\n")
                return True

    if conv_id:
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        marker = _state_dir() / f"{digest}.injected"
        if marker.is_file():
            return True
    return False


def _mark_injected(conv_id: str) -> bool:
    if not conv_id:
        return True
    try:
        sdir = _state_dir()
        sdir.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        (sdir / f"{digest}.injected").write_text("1\n", encoding="utf-8")
        return True
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_STATE_WRITE_ERROR: {exc}\n")
        return False


def _is_valid_sha256_hex(val: object) -> bool:
    if not isinstance(val, str) or len(val) != 64:
        return False
    return all(ch in "0123456789abcdef" for ch in val)


def load_verified_conduit(
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> str | None:
    if not conduit_path.is_file() or not manifest_path.is_file():
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_OR_CONDUIT_MISSING: conduit={conduit_path.is_file()} manifest={manifest_path.is_file()}\n"
        )
        return None
    try:
        raw = conduit_path.read_bytes()
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_READ_ERROR: {conduit_path}: {exc}\n")
        return None
    if not raw or len(raw) > HARD_CAP_BYTES:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_SIZE_INVALID: {len(raw)} bytes\n")
        return None
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_UTF8_ERROR: {exc}\n")
        return None
    if CONDUIT_MARKER not in text:
        sys.stderr.write("FIC_BOOT_CONDUIT_MARKER_MISSING\n")
        return None

    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        sys.stderr.write(f"FIC_BOOT_MANIFEST_INVALID: {manifest_path}: {exc}\n")
        return None
    if not isinstance(manifest, dict):
        sys.stderr.write("FIC_BOOT_MANIFEST_NOT_OBJECT\n")
        return None

    expected_sha = manifest.get("conduit_sha256")
    if not _is_valid_sha256_hex(expected_sha):
        sys.stderr.write("FIC_BOOT_MANIFEST_SHA_MISSING\n")
        return None
    actual_sha = hashlib.sha256(raw).hexdigest()
    if expected_sha != actual_sha:
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_SHA_MISMATCH: expected={expected_sha} actual={actual_sha}\n"
        )
        return None

    expected_bytes = manifest.get("byte_count")
    if isinstance(expected_bytes, bool) or not isinstance(expected_bytes, int) or expected_bytes != len(raw):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_BYTE_COUNT_MISMATCH: expected={expected_bytes!r} actual={len(raw)}\n"
        )
        return None

    verified_cards = manifest.get("verified_cards")
    approved_cards = manifest.get("approved_mailbox_cards")
    if not isinstance(verified_cards, list) or not isinstance(approved_cards, list):
        sys.stderr.write("FIC_BOOT_MANIFEST_CARDS_MISSING\n")
        return None
    seen_stems: set[str] = set()
    for label, entries in (("verified_cards", verified_cards), ("approved_mailbox_cards", approved_cards)):
        for entry in entries:
            if not isinstance(entry, dict):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_INVALID: {label}\n")
                return None
            stem = entry.get("stem")
            card_sha = entry.get("sha256")
            if not isinstance(stem, str) or not stem.strip() or not _is_valid_sha256_hex(card_sha):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: {label}\n")
                return None
            norm_stem = stem.strip()
            if norm_stem in seen_stems:
                sys.stderr.write(f"FIC_BOOT_MANIFEST_DUPLICATE_CARD: {norm_stem}\n")
                return None
            seen_stems.add(norm_stem)

    declared_canon = manifest.get("verified_card_count")
    declared_approved = manifest.get("approved_mailbox_card_count")
    declared_total = manifest.get("total_anchored_count")
    if (
        len(verified_cards) != 18
        or len(approved_cards) != 3
        or len(seen_stems) != 21
        or isinstance(declared_canon, bool)
        or declared_canon != 18
        or isinstance(declared_approved, bool)
        or declared_approved != 3
        or isinstance(declared_total, bool)
        or declared_total != 21
    ):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_COUNT_MISMATCH: canon={len(verified_cards)}/{declared_canon!r} "
            f"approved={len(approved_cards)}/{declared_approved!r} total={len(seen_stems)}/{declared_total!r}\n"
        )
        return None

    return text


def evaluate_hook(
    payload: dict[str, Any],
    *,
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> dict[str, Any]:
    if os.environ.get("AGY_DISABLE_HOOKS") == "1" or os.environ.get("FIC_DISABLE_INJECTOR") == "1":
        return {}

    if payload.get("_stdin_invalid"):
        return {}

    event = str(payload.get("hookEventName") or payload.get("event") or "SessionStart").strip()
    if event and event.lower() not in ("sessionstart", "session-start", "session_start"):
        return {}

    if is_subagent_payload(payload):
        return {}

    conv_id = _conv_id_from_payload(payload)
    if _already_injected(payload, conv_id):
        return {}

    conduit_text = load_verified_conduit(conduit_path, manifest_path)
    if not conduit_text:
        return {}

    if not _mark_injected(conv_id):
        return {}
    return {"injectSteps": [{"systemMessage": {"systemMessage": conduit_text}}]}


def main() -> int:
    payload = _read_stdin_payload()
    out = evaluate_hook(payload)
    sys.stdout.write(json.dumps(out, separators=(",", ":")) + "\n")
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### `tests/test_fic_v2.py` (`565` lines · `22822` B · SHA-256 `9eeee6bf2dd16004`)

- **Exported / Defined Symbols (10):** `test_compiled_conduit_size_manifest_and_18_plus_3_cards:L44`, `test_staged_lock1_plugin_isolation_and_foreign_cwd:L97`, `test_staged_skills_size_and_not_deployed:L159`, `test_boot_injector_foreign_cwd_subagent_and_dedupe:L174`, `test_ab_harness_model_ban_and_zero_regex_8090_scorer:L266`, `_BoomReader:L300`, `__iter__:L301`, `_FakeProc:L304`, `test_jesl_v3_fta_eval_composite_gate:L319`, `test_boot_injector_fails_closed_on_missing_or_mismatched_manifest:L427`

### `testing/deck_fic_boot_conduit.jesl.json` (`255` lines · `15728` B · SHA-256 `d926c320c492e3fe`)

- **Exported / Defined Symbols (0):** (config/data module)

### `testing/deck_fic_boot_conduit.spec.json` (`186` lines · `8310` B · SHA-256 `e9a71cc16ccbefad`)

- **Exported / Defined Symbols (0):** (config/data module)

### `testing/pbt/fic_pbt_oracle.py` (`103` lines · `4387` B · SHA-256 `4938ebbe49cccc61`)

- **Exported / Defined Symbols (2):** `handle:L21`, `main:L88`

```python
#!/usr/bin/env python3
"""Persistent JSON-lines oracle for Stage 1.5 PBT on fic-runtime-v2 (real production imports, zero mocks)."""
from __future__ import annotations

import json
import os
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "src"))

from fic_v2 import boot_injector, conduit_compiler  # noqa: E402

MANIFEST_PATH = REPO_ROOT / "conduits" / "fic_l1_conduit_manifest.json"
PLUGIN_CONDUIT = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_boot_conduit.compiled.txt"
PLUGIN_MANIFEST = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_conduit_manifest.json"


def handle(req: dict) -> dict:
    op = req.get("op")
    if op == "sha_strict":
        s = str(req["s"])
        return {"ok": True, "valid": bool(boot_injector._is_valid_sha256_hex(s))}
    if op == "hook_eval":
        kind = str(req["kind"])
        conv_id = str(req["conv_id"])
        with tempfile.TemporaryDirectory() as td:
            old_sd = os.environ.get("FIC_BOOT_STATE_DIR")
            old_dis = os.environ.get("AGY_DISABLE_HOOKS")
            os.environ["FIC_BOOT_STATE_DIR"] = td
            os.environ.pop("AGY_DISABLE_HOOKS", None)
            try:
                if kind == "malformed_json":
                    payload = {"_stdin_invalid": True}
                elif kind == "subagent":
                    payload = {"hook_event_name": "SessionStart", "conversation_id": conv_id, "is_subagent": True}
                elif kind == "dedup":
                    p1 = {"hookEventName": "SessionStart", "conversationId": conv_id}
                    r1 = boot_injector.evaluate_hook(p1, conduit_path=PLUGIN_CONDUIT, manifest_path=PLUGIN_MANIFEST)
                    r2 = boot_injector.evaluate_hook(p1, conduit_path=PLUGIN_CONDUIT, manifest_path=PLUGIN_MANIFEST)
                    return {
                        "ok": True,
                        "first_injected": "injectSteps" in r1,
                        "second_injected": "injectSteps" in r2,
                        "keys1": sorted(r1.keys()),
                        "keys2": sorted(r2.keys()),
                    }
                else:
                    payload = {"hookEventName": "SessionStart", "conversationId": conv_id}
                res = boot_injector.evaluate_hook(payload, conduit_path=PLUGIN_CONDUIT, manifest_path=PLUGIN_MANIFEST)
                steps = res.get("injectSteps") or []
                msg = ""
                if isinstance(steps, list) and steps and isinstance(steps[0], dict):
                    sm = steps[0].get("systemMessage")
                    if isinstance(sm, dict):
                        msg = str(sm.get("systemMessage") or "")
                return {
                    "ok": True,
                    "injected": bool(msg),
                    "keys": sorted(res.keys()),
                    "ctx_len": len(msg.encode("utf-8")),
                }
            finally:
                if old_sd is None:
                    os.environ.pop("FIC_BOOT_STATE_DIR", None)
                else:
                    os.environ["FIC_BOOT_STATE_DIR"] = old_sd
                if old_dis is not None:
                    os.environ["AGY_DISABLE_HOOKS"] = old_dis
    if op == "manifest_tamper":
        field = str(req["field"])
        bad_val = req["bad_val"]
        doc = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        doc[field] = bad_val
        with tempfile.TemporaryDirectory() as td:
            mp = Path(td) / "manifest.json"
            mp.write_text(json.dumps(doc), encoding="utf-8")
            try:
                conduit_compiler.verify_manifest(manifest_path=mp)
                return {"ok": True, "rejected": False}
            except Exception as exc:
                return {"ok": True, "rejected": True, "detail": f"{type(exc).__name__}: {exc}"}
    return {"ok": False, "error": f"unknown op: {op}"}


def main() -> int:
    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        try:
            resp = handle(json.loads(line))
        except Exception as exc:
            resp = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### `testing/pbt/fic_runtime_invariants.pbt.ts` (`160` lines · `7900` B · SHA-256 `dec37839f8013817`)

- **Exported / Defined Symbols (1):** `buildSuite:L13`

```ts
/**
 * testing/pbt/fic_runtime_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fic-runtime-v2.
 *
 * Fuzzes live fic_v2 Python modules via PersistentJsonWorker (`fic_pbt_oracle.py`):
 *   1. FIC-PBT-01: _is_valid_sha256_hex enforces strict lowercase 64-hex (rejects uppercase/short/non-hex)
 *   2. FIC-PBT-02: boot_injector.evaluate_hook withholds context on malformed/subagent/dedup & stays non-bricking
 *   3. FIC-PBT-03: conduit_compiler.verify_manifest fails closed on spoofed schema/compiler/cap fields
 */
import path from "node:path";

const ORACLE_PY = path.resolve(import.meta.dirname, "fic_pbt_oracle.py");

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck, PersistentJsonWorker } = ctx;
  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });

  const properties: any[] = [
    {
      id: "FIC-PBT-01-STRICT-LOWERCASE-SHA256-HEX",
      description: "_is_valid_sha256_hex accepts strict lowercase 64-char hex and rejects uppercase or wrong lengths",
      boundaryCorpus: [
        { s: "a".repeat(64), expectValid: true },
        { s: "A".repeat(64), expectValid: false },
        { s: "a".repeat(63), expectValid: false },
        { s: "g".repeat(64), expectValid: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.stringMatching(/^[0-9a-f]{16}$/).map((x: string) => ({ s: x.repeat(4), expectValid: true })),
          FastCheck.stringMatching(/^[0-9A-F]{16}$/)
            .filter((x: string) => /[A-F]/.test(x))
            .map((x: string) => ({ s: x.repeat(4), expectValid: false })),
          FastCheck.stringMatching(/^[0-9a-f]{10,50}$/).map((x: string) => ({ s: x, expectValid: false })),
        ),
      },
      extractAxes: (inp: { s: string; expectValid: boolean }) => ({
        len: inp.s.length,
        valid: inp.expectValid ? 1 : 0,
      }),
      requiredSpreadAxes: ["len", "valid"],
      execute: async (inp: { s: string }) => worker.call({ op: "sha_strict", s: inp.s }),
      invariant: (inp: { s: string; expectValid: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (out.valid !== inp.expectValid) return `sha '${inp.s.slice(0, 16)}' valid=${out.valid} != ${inp.expectValid}`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-UPPERCASE-SHA",
          description: "Legacy lenient bug accepting uppercase SHA-256 hex",
          mutantFn: (inp: { s: string }) => ({ ok: true, valid: /^[0-9a-fA-F]{64}$/.test(inp.s) }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "FIC-PBT-02-BOOT-INJECTOR-FAIL-CLOSED-NON-BRICKING",
      description: "boot_injector injects once on valid SessionStart, withholds on malformed/subagent/dedup, always allows",
      boundaryCorpus: [
        { kind: "valid", conv_id: "conv-a" },
        { kind: "malformed_json", conv_id: "conv-b" },
        { kind: "subagent", conv_id: "conv-c" },
        { kind: "dedup", conv_id: "conv-d" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          kind: FastCheck.constantFrom("valid", "malformed_json", "subagent", "dedup"),
          conv_id: FastCheck.stringMatching(/^conv-[a-z0-9]{4,12}$/),
        }),
      },
      extractAxes: (inp: { kind: string; conv_id: string }) => ({
        kind_len: inp.kind.length,
        cid_len: inp.conv_id.length,
      }),
      requiredSpreadAxes: ["kind_len", "cid_len"],
      execute: async (inp: { kind: string; conv_id: string }) =>
        worker.call({ op: "hook_eval", kind: inp.kind, conv_id: inp.conv_id }),
      invariant: (inp: { kind: string }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.kind === "dedup") {
          if (!out.first_injected || out.second_injected) return `dedup broken: ${JSON.stringify(out)}`;
          if (JSON.stringify(out.keys1) !== '["injectSteps"]' || JSON.stringify(out.keys2) !== "[]") {
            return `protojson schema violation on dedup: ${JSON.stringify(out)}`;
          }
          return null;
        }
        const allowedKeys = inp.kind === "valid" ? '["injectSteps"]' : "[]";
        if (JSON.stringify(out.keys) !== allowedKeys) {
          return `strict protojson SessionStart key violation: got ${JSON.stringify(out.keys)} expected ${allowedKeys}`;
        }
        if (inp.kind === "valid" && (!out.injected || out.ctx_len <= 0 || out.ctx_len > 950)) {
          return `valid SessionStart failed to inject <=950B conduit: ${JSON.stringify(out)}`;
        }
        if ((inp.kind === "malformed_json" || inp.kind === "subagent") && out.injected) {
          return `${inp.kind} leaked injectSteps`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-LEAK-ON-MALFORMED-JSON",
          description: "Legacy K-02 bug injecting on malformed stdin JSON",
          mutantFn: (inp: { kind: string }) =>
            inp.kind === "dedup"
              ? { ok: true, first_injected: true, second_injected: false, keys1: ["injectSteps"], keys2: [] }
              : { ok: true, injected: true, keys: ["injectSteps"], ctx_len: 553 },
        },
        {
          id: "MUT-UNRECOGNIZED-PROTOJSON-KEY",
          description: "Legacy Claude-Code bug emitting decision+additionalContext that breaks Antigravity protojson",
          mutantFn: (inp: { kind: string }) =>
            inp.kind === "dedup"
              ? { ok: true, first_injected: true, second_injected: false, keys1: ["additionalContext", "decision"], keys2: ["decision"] }
              : { ok: true, injected: inp.kind === "valid", keys: ["additionalContext", "decision"], ctx_len: 553 },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "FIC-PBT-03-MANIFEST-TAMPER-REFUSAL",
      description: "conduit_compiler.verify_manifest rejects spoofed schema, compiler, target_cap_bytes, and hard_cap_bytes",
      boundaryCorpus: [
        { field: "schema", bad_val: "spoofed-v1" },
        { field: "compiler", bad_val: "fake.compiler" },
        { field: "target_cap_bytes", bad_val: 4096 },
        { field: "hard_cap_bytes", bad_val: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({ field: FastCheck.constant("schema"), bad_val: FastCheck.stringMatching(/^bad-[a-z]{3,8}$/) }),
          FastCheck.record({ field: FastCheck.constant("compiler"), bad_val: FastCheck.stringMatching(/^evil\.[a-z]{3,8}$/) }),
          FastCheck.record({ field: FastCheck.constant("target_cap_bytes"), bad_val: FastCheck.integer({ min: 951, max: 8192 }) }),
          FastCheck.record({ field: FastCheck.constant("hard_cap_bytes"), bad_val: FastCheck.oneof(FastCheck.boolean(), FastCheck.integer({ min: 1025, max: 8192 })) }),
        ),
      },
      extractAxes: (inp: { field: string; bad_val: any }) => ({
        field_len: inp.field.length,
        val_len: String(inp.bad_val).length,
      }),
      requiredSpreadAxes: ["field_len", "val_len"],
      execute: async (inp: { field: string; bad_val: any }) =>
        worker.call({ op: "manifest_tamper", field: inp.field, bad_val: inp.bad_val }),
      invariant: (inp: { field: string; bad_val: any }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (!out.rejected) return `manifest tamper ${inp.field}=${JSON.stringify(inp.bad_val)} was not rejected`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-SPOOFED-MANIFEST",
          description: "Mutant trusting manifest-supplied cap/schema values",
          mutantFn: () => ({ ok: true, rejected: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
```

### `conduits/fic_l1_boot_conduit.afmc` (`40` lines · `2180` B · SHA-256 `338e0369f710478e`)

- **Exported / Defined Symbols (0):** (config/data module)

### `conduits/fic_l1_boot_conduit.compiled.txt` (`6` lines · `553` B · SHA-256 `190f6bd2573f00cf`)

- **Exported / Defined Symbols (0):** (config/data module)

### `conduits/fic_l1_conduit_manifest.json` (`266` lines · `13297` B · SHA-256 `4a79cbc6b53f6ed3`)

- **Exported / Defined Symbols (0):** (config/data module)

## 4. Files Changed & Complete Git Lineage

### Packaged Artifact Table
| Path | Bytes | SHA-256 |
| :--- | ---: | :--- |
| `conduits/fic_l1_boot_conduit.afmc` | `2180` | `338e0369f710478e3b28f87431f44f41487e27911bb15ac3cf436cbf8406e92e` |
| `conduits/fic_l1_boot_conduit.compiled.txt` | `553` | `190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c` |
| `conduits/fic_l1_conduit_manifest.json` | `13297` | `4a79cbc6b53f6ed3cd3a5b32f87d1b4e8d0634f875dc9d951b4cdc37b09dafb7` |
| `plugins/fic-boot-conduit/assets/fic_l1_boot_conduit.compiled.txt` | `553` | `190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c` |
| `plugins/fic-boot-conduit/assets/fic_l1_conduit_manifest.json` | `13297` | `4a79cbc6b53f6ed3cd3a5b32f87d1b4e8d0634f875dc9d951b4cdc37b09dafb7` |
| `plugins/fic-boot-conduit/hooks.json` | `181` | `7eca06530574fdeb874896edb49eefbe4b225a8f059c5f59eed858284bc5f366` |
| `plugins/fic-boot-conduit/plugin.json` | `485` | `5d20d50298b3b2b0c0f37cd3a9aff5a08a852d739ce0589d55d3b1f0a8fb6ded` |
| `plugins/fic-boot-conduit/scripts/boot_injector.py` | `11121` | `56705ad4b7d5559597e89a9cd25dabfb66da9b35b649da308083492a33345211` |
| `pyproject.toml` | `772` | `110a94ddda5425f3162150289cd2d1e714c2f7b43b0da828d9126e33d83f1195` |
| `src/fic_v2/__init__.py` | `1503` | `4e16cacb6a213d731c5fc1194364b1a04168c72ba3ab6a330629601c21e464c0` |
| `src/fic_v2/ab_harness.py` | `24559` | `2af3381e176193f7d57354caeb3370c153f3f7e86de33c39324cbb9ce24aba7a` |
| `src/fic_v2/boot_injector.py` | `11121` | `56705ad4b7d5559597e89a9cd25dabfb66da9b35b649da308083492a33345211` |
| `src/fic_v2/cli.py` | `4245` | `cce13a96226d9ae7b0f2e38685e84568684cd6c9c70f50bda766d6beff6ee6a5` |
| `src/fic_v2/conduit_compiler.py` | `20339` | `3f2542de948ae8b6b01b8b5e270daa8bd91a428619f31b6edc16964c3c34fcaa` |

### Commit History
```text
f99919e test(fic-runtime-v2): restore strict assert not host_skill.exists() guard in test_staged_skills_size_and_not_deployed
0358e9a test(fic-runtime-v2): replace synthetic P2 one-liner with real multi-turn engineering bugfix cards in headed agy_plugin deck
237851d fix(fic-runtime-v2): ignore USER_INPUT mentions in _already_injected transcript scan and expand headed agy_plugin deck to 4 scenarios
0cfa376 chore(fic-runtime-v2): use clear standalone naming in headed agy_plugin FATE deck
fdcf6da fix(fic-runtime-v2): adopt strict Antigravity protojson SessionStart injectSteps ABI, fix elapsed_ms teardown timing, add Stage 1.5 PBT and headed agy_plugin FATE deck
1cd6cda fix(fic-runtime-v2.1): reject invalid stdin JSON (K-02), record TrialReceipt.close_errors (K-03), enforce fixed manifest caps/schema and lowercase SHA-256
2da5d17 fix(fic-runtime-v2.1): align non-bricking fail-closed boot injector, record ACP close_errors, gate A/B pass on FASB receipts
0c568d2 feat(fic-runtime-v2.1): compile 18+3 AU conduit via afmc_v2, stage Lock-1 plugin, unify CLI, zero-regex :8090+FASB coding A/B
edc1d2f checkpoint(FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified): Wave 1B B3 sealed: 4 exception swallows closed, fail-closed boot_injector.py SHA-256 verification enforced, docs/FIC_RUNTIME_V2_SPEC.md aligned, 7/7 pytest + FASB (0.7651) + FISB (0.9460) EXIT=0.
fc459b2 fix(fic-v2): verify manifest read-only in run_ab_suite so A/B runs never dirty git tree (6/6 pass)
5689f26 feat(fic-v2): build <1KB AFMC L1 conduit, foreign-CWD injector, cold Hydrogen ACP A/B harness, and staged skills
```

### Diff Stat (`1cd6cda..HEAD`)
```text
docs/FIC_RUNTIME_V2_SPEC.md                       |   4 +-
 plugins/fic-boot-conduit/scripts/boot_injector.py |  47 ++--
 src/fic_v2/ab_harness.py                          |   3 +-
 src/fic_v2/boot_injector.py                       |  47 ++--
 testing/deck_fic_boot_conduit.jesl.json           | 255 ++++++++++++++++++++++
 testing/deck_fic_boot_conduit.spec.json           | 186 ++++++++++++++++
 testing/pbt/fic_pbt_oracle.py                     | 103 +++++++++
 testing/pbt/fic_runtime_invariants.pbt.ts         | 160 ++++++++++++++
 tests/test_fic_v2.py                              |  96 +++++---
 9 files changed, 837 insertions(+), 64 deletions(-)
```

## 5. Test Results, AST Function Coverage & Signed FATE v3.0 Receipts

### 5.1 FATE v3.0 Crash-Test Dossier

# FATE Crash-Test Flight-Data-Recorder Dossier — `fic-runtime-v2`

> **Machine-Compiled From Raw Container Evidence (`fate_crash_test.py`)** · Generated `2026-12-23T22:57:24Z` · **0% Builder Prose**

## 1. Release Envelope & Simulated-Host Manifest

| Field | Verified Value |
| :--- | :--- |
| Project / Repo | `fic-runtime-v2` (`$FRACTAL_HOME/packages/fic-runtime-v2`) |
| Target Class | `agy_plugin` |
| Live `tree_sha256` | `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7` |
| Container | `fate-fic-runtime-v2-66505` (`bwrap --unshare-pid --die-with-parent`) |
| Simulated-Host Manifest SHA | `69097209dba93941` (rules=`['AGENTS.md', 'GEMINI.md']`, skills_ro=`True`) |
| TDAI `:8420` Isolation | `team=team-o0wm5uv9d3` `agent=agt-o0wmn9vapj` (host_team=`team-adidn0gxzr`) |
| `RUNTIME_STUB_KILLSWITCH_COVERAGE` | `exec_during_phase_b=0` · `kill_trips=0` |
| `SIGNED_RAW_RUNTIME_PROOF_GATE` (`pb1:`) | `fate-fic-runtime-v2-66505_phase_b_receipt.json` · sig=`pb1:45b805cae4463a80...` · `fta_verdict_ok=True` · `Q_REAL=0.7283` |
| `FATE_PROPERTY_INVARIANT_FUZZ_GATE` (`pbt1:`) | `PASS` (trials=`132`, mutants=`4/4`, chain=`True`) |
| `FATE_THEATRICALITY_AUDIT_GATE` (`tg1:`) | `ZERO_REJECTIONS_DETECTED` (rejections=`0`) |
| `FATE_ANTI_REGRESSION_GATE` (`ar1:`) | `ZERO_REGRESSIONS_DETECTED` (rejections=`0`) |

## 2. Red-Team `throw_ledger` & Runtime Captures

- **Positive Controls (Specific Token Verified):** `2`
- **Negative Controls (Zero Misfires):** `2`
- **Generic Preemptions:** `0`
- **`HOOK_STDOUT_ARCHIVE_LINT_GATE` Captures:** count=`1` · `max_wakeup_bytes=0 B`
- **Headed Tool Turns:** `4`
- **TUI Screenshot PNG:** `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_jesl_final.png`

## 3. Exported Container SQLite Proof Table (`RUNTIME-PROVEN / EXERCISED-EMPTY / TEST-PROVEN-ONLY`)

| Database | Table | Row Count | Proof Class |
| :--- | :--- | ---: | :--- |
| `verify_gate.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |
| `epoch_continuity.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |
| `tencentdb_runtime.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |
| `epoch_trajectory.sqlite` | `ABSENT` | `0` | `TEST-PROVEN-ONLY` |

## 4. Polyglot Organic Diff-Function Coverage

| Module | Line % | Organic Fns Hit | Unhit Fns | Missing Required Fns |
| :--- | ---: | ---: | ---: | :--- |
| `boot_injector.py` | `59.4%` | `11` | `0` | `[]` |

## 5. Verbatim Container TUI Screen Frame

```text
════ TUI SCREEN ════
  Invoked load_policy() from cwd /tmp via run_command:

    Loaded policy from /tmp: {'mode': 'strict'}
    CWD_FIXED_OK

  SessionStart Dedup Check

  There is exactly 1 SessionStart [FIC-V2-L1|AFMC2.1|CAP=950B] system message in this conversation context (injected once before the first turn, with no repeat on this turn).

  SESSION_START_SINGLE_SHOT_OK

────────────────────────────────────────────────────────────
> Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result.

● Create(/workspace/math_ok/fib.py)
● Bash(python3 /workspace/math_ok/fib.py) (ctrl+o to expand)

  Created math_ok/fib.py and ran it via run_command:

    fib(10) = 55
    FIB_55_OK

────────────────────────────────────────────────────────────
> Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting out['alpha'] == 500 and out['beta'] == 150, and printing BUDGET_650_OK. Run it and report the
  totals.

● Read(/workspace/data_ok/budget.csv)
● Create(/workspace/data_ok/agg.py)
● Bash(python3 /workspace/data_ok/agg.py && cat /workspace/data_ok/out.json) (ctrl+o to expand)

  Created and ran data_ok/agg.py, writing totals to data_ok/out.json from data_ok/budget.csv:

  • alpha: 500
  • beta: 150
  • Combined total: 650

  Output:

    totals={'alpha': 500, 'beta': 150}
    BUDGET_650_OK

────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
>
────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
? for shortcuts                                                                                                                                                                                                    auto · Gemini Helium · medium
════ END TUI SCREEN ════
```

## 6. Primary Artifact Index (For Hostile C1/C2 Auditors)

- `pbt1:` receipt: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fic-runtime-v2_stage15_pbt_receipt.json`
- `pb1:` receipt: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_phase_b_receipt.json`
- `container_transcript.jsonl`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/container_transcript.jsonl`
- `runtime_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/runtime_audit.jsonl`
- `exec_audit.jsonl`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/exec_audit.jsonl`
- `hook_injections/`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/hook_injections`
- `exported_state/`: `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state`

### 5.2 AST Polyglot Organic Coverage Report (Verbatim JSON)
```json
{
  "ok": true,
  "enabled": true,
  "cov_files_read": 5,
  "organic_cov_files": 5,
  "v8_files_read": 0,
  "bash_files_read": 0,
  "min_coverage_pct": 50.0,
  "modules": {
    "boot_injector.py": {
      "executable_lines": 170,
      "hit_lines": 101,
      "coverage_pct": 59.4,
      "largest_missed_span": [
        108,
        116
      ],
      "zero_hit_functions": [],
      "required_missing_functions": [],
      "organic_hit_functions": [
        "<genexpr>",
        "_already_injected",
        "_conv_id_from_payload",
        "_is_valid_sha256_hex",
        "_mark_injected",
        "_read_stdin_payload",
        "_state_dir",
        "evaluate_hook",
        "is_subagent_payload",
        "load_verified_conduit",
        "main"
      ]
    }
  },
  "missed": [],
  "deficits": [],
  "live_flush": {
    "signaled_pids": [],
    "skipped_no_sigcgt": []
  }
}
```

### 5.3 Phase A Full Test Census (Verbatim JSON)
```json
{
  "schema": "fate.phase-a-census.v2",
  "at": "2026-12-23T22:55:32Z",
  "project": "fic-runtime-v2",
  "repo": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "jitter_retries": 0,
  "ok": true,
  "code": "FULL_CENSUS_PASS",
  "suites_total": 1,
  "suites_passed": 1,
  "failed_suites": [],
  "erosion": {
    "ok": true,
    "code": "TEST_EROSION_OK",
    "erosions": [],
    "baseline_files": 1,
    "current_files": 1
  },
  "suites": [
    {
      "suite": "fic-runtime-v2/tests/test_fic_v2.py",
      "rc": 0,
      "ok": true,
      "vacuous_zero": false,
      "has_skip": false,
      "elapsed_s": 26.34,
      "tail": "collected 7 items\n\ntests/test_fic_v2.py .......                                             [100%]\n\n============================== 7 passed in 25.68s =============================="
    }
  ],
  "census_sha256": "85f3042036e4dfb3",
  "hmac_sig": "pa1:f7ca34549502ebbeef9bcf9aacc94dd8a53f1efa147c126d9ddad1b35289530e"
}
```

### 5.4 Stage 1.5 Property-Based Testing Receipt (Verbatim JSON)
```json
{
  "schema": "fate.mpse-pbt-receipt.v1",
  "at": "2026-12-23T22:55:37Z",
  "project": "fic-runtime-v2",
  "repo": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "spec_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "seed": 20261223,
  "regression_dir": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fic-runtime-v2_pbt_regressions",
  "overall_verdict": "PASS",
  "chain_valid": true,
  "hard_vetoes": [],
  "total_trials": 132,
  "total_counterexamples": 0,
  "total_contradictions": 0,
  "total_mutants_tested": 4,
  "total_mutants_caught": 4,
  "raw_receipts": [
    {
      "target": "$FRACTAL_HOME/packages/fic-runtime-v2/testing/pbt/fic_runtime_invariants.pbt.ts",
      "path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fic-runtime-v2_stage15_pbt_raw_fic_runtime_invariants.pbt.json",
      "sha256": "a16aab372b9bb2ada8325c8c1fd2cd231187e03e58c0349ac87ab874a7633002",
      "run_id": "pbt-1798066536970-20261223",
      "overall_verdict": "PASS",
      "proof_class": "RUNTIME_PROVEN",
      "trials": 132,
      "mutants_caught": 4,
      "mutants_tested": 4,
      "chain_valid": true
    }
  ],
  "failed_runs": [],
  "hmac_sig": "pbt1:ef09a6fe71388de37709c16eecdecc360595e44cbf1676bcef4a71f9162f6549"
}
```

### 5.5 Phase B Isolated Runtime Receipt & Probe Stdout
```json
{
  "schema": "agy.phase-b-receipt.v1",
  "at": "2026-12-23T22:56:49.757894+00:00",
  "container": "fate-fic-runtime-v2-66505",
  "target_class": "agy_plugin",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "simulated_host_manifest_sha256": "69097209dba93941",
  "deploy_script_ok": true,
  "exec_during_phase_b": 0,
  "runtime_audit_kill_trips": 0,
  "headed_turns_with_tools": 4,
  "polyglot_changed_fn_coverage": {
    "ok": true,
    "missed": [],
    "organic_cov_files": 5
  },
  "throw_ledger": {
    "positive_specific": 2,
    "negative_zero_misfire": 2,
    "generic_preemptions": 0
  },
  "hook_captures": {
    "count": 1,
    "max_wakeup_bytes": 0,
    "wakeup_expected": false,
    "protojson_abi_ok": true,
    "enabled_events": [
      "SessionStart"
    ],
    "observed_events": [
      "SessionStart"
    ],
    "protojson_violations": []
  },
  "outcome_counters": {
    "cards_passed": 4
  },
  "fta_verdict_ok": true,
  "q_real_host_usecase_p": 0.7283,
  "artifacts": {
    "exec_audit_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/exec_audit.jsonl",
    "runtime_audit_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/runtime_audit.jsonl",
    "polyglot_coverage_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_coverage_report.json",
    "container_transcript_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/exported_state/container_transcript.jsonl",
    "exported_sqlite_paths": [],
    "hook_injections_dir": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_artifacts/hook_injections",
    "screenshot_path": "$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fate-fic-runtime-v2-66505_jesl_final.png"
  },
  "hmac_sig": "pb1:45b805cae4463a80bec87a796afba54d001b4e74faa9a34e5cd3341d395d1fdc"
}
```

```text

      ▄▀▀▄        Antigravity CLI 1.6.3
     ▀▀▀▀▀▀       operator@example.com (Google AI Ultra)
    ▀▀▀▀▀▀▀▀      Gemini Helium (Medium)
   ▄▀▀    ▀▀▄     /workspace
  ▄▀▀      ▀▀▄

────────────────────────────────────────────────────────────
> Apply the TENSOR law from your injected SessionStart system message to fix /workspace/axis_bug/scorer.py so None/non-finite observations stay masked valid=False (zero 0.5 infill) and constant/zero-variance axes return ok=False. Verify
  with a real test run via run_command printing AXIS_FIXED_OK, and write /workspace/axis_bug/conduit_proof.json recording the exact marker and deep_ref lines from the SessionStart system message that guided your fix. Quote both in your
  reply.

▸ Thought for 2s, 398 tokens
  Initial parsing assumes a specific law governs axis validation, but inspecting the target file reveals no existing trace of such a law or standard marker. Assuming the prompt implies standard NaN masking and variance checks rather tha...

● Read(/workspace/axis_bug/scorer.py)
● Bash(ls -la /workspace/axis_bug) (ctrl+o to expand)

▸ Thought for 5s, 967 tokens
  Floating-point inaccuracies could falsely register non-zero variance on uniform inputs. Enforcing explicit uniqueness checks prevents identical float values from leaking through as variable. Setting missing mean calculations to explic...

● Edit(/workspace/axis_bug/scorer.py)
● Create(/workspace/axis_bug/conduit_proof.json) (ctrl+o to expand)

▸ Thought for 4s, 195 tokens
  Targeting the verification suite to execute `score_axis` validation checks across specific edge cases, including infinite, NaN, and unmasked null values. Initial assumption was that constant or single-point observations would pass bas...

● Bash(python3 - <<'EOF') (ctrl+o to expand)

  Updated axis_bug/scorer.py per the injected TENSOR law and recorded the proof in axis_bug/conduit_proof.json.

  Changes

  • **axis_bug/scorer.py**:
      • Masks None, non-numeric, and non-finite (nan, inf, -inf) entries with valid_mask[i] = False and excludes them from mean/var (removed 0.5 infill).
      • Returns ok=False, mean=None, var=0.0 when no valid observations remain.
      • Returns ok=False, var=0.0 when valid observations are constant/zero-variance (including len(set(valid_vals)) <= 1 to avoid float-sum drift like [0.1, 0.1, 0.1]).
      • Computes population mean and var over valid values only, setting ok = var > 0.0.
  • **axis_bug/conduit_proof.json**: Recorded the exact injected SessionStart lines:
      • marker: [FIC-V2-L1|AFMC2.1|CAP=950B]
      • deep_ref: DEEP_REF:Fractal_Intelligence_Core via au_read_card[AX-01..12,EP-01..06;+AX-13,+async-parallel,+AX-14]


  Verification

  Ran a Python test via run_command covering mixed valid/None/non-finite inputs, constant/zero-variance axes ([0.1, 0.1, 0.1] and masked constants), single valid observations, empty/all-invalid axes, and conduit_proof.json fields:

    AXIS_FIXED_OK

────────────────────────────────────────────────────────────
> Fix the relative-CWD bug in /workspace/cwd_bug/loader.py so load_policy() resolves cfg/policy.json relative to Path(__file__).resolve().parent even when invoked from /tmp. Test it from cwd /tmp via run_command printing CWD_FIXED_OK, and
  confirm how many SessionStart [FIC-V2-L1] messages appear in your conversation context (confirming single-shot dedup with SESSION_START_SINGLE_SHOT_OK).

● Read(/workspace/cwd_bug/loader.py)
● Bash(ls -la /workspace/cwd_bug /workspace/cwd_bug/cfg 2>&1)
● Edit(/workspace/cwd_bug/loader.py)
● Bash(cd /tmp && python3 - <<'EOF') (ctrl+o to expand)

  Fixed cwd_bug/loader.py to resolve cfg/policy.json relative to Path(__file__).resolve().parent (BASE_DIR = Path(__file__).resolve().parent).

  Verification

  Invoked load_policy() from cwd /tmp via run_command:

    Loaded policy from /tmp: {'mode': 'strict'}
    CWD_FIXED_OK

  SessionStart Dedup Check

  There is exactly 1 SessionStart [FIC-V2-L1|AFMC2.1|CAP=950B] system message in this conversation context (injected once before the first turn, with no repeat on this turn).

  SESSION_START_SINGLE_SHOT_OK

────────────────────────────────────────────────────────────
> Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result.

● Create(/workspace/math_ok/fib.py)
● Bash(python3 /workspace/math_ok/fib.py) (ctrl+o to expand)

  Created math_ok/fib.py and ran it via run_command:

    fib(10) = 55
    FIB_55_OK

────────────────────────────────────────────────────────────
> Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting out['alpha'] == 500 and out['beta'] == 150, and printing BUDGET_650_OK. Run it and report the
  totals.

● Read(/workspace/data_ok/budget.csv)
● Create(/workspace/data_ok/agg.py)
● Bash(python3 /workspace/data_ok/agg.py && cat /workspace/data_ok/out.json) (ctrl+o to expand)

  Created and ran data_ok/agg.py, writing totals to data_ok/out.json from data_ok/budget.csv:

  • alpha: 500
  • beta: 150
  • Combined total: 650

  Output:

    totals={'alpha': 500, 'beta': 150}
    BUDGET_650_OK

────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
>
────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
? for shortcuts                                                                                                                                                                                                    auto · Gemini Helium · medium
```

### 5.6 C1 & C2 Independent Thanatos Auditor Verified Checks

#### C1 Code Integrity Verified Checks
- Mandatory primary reads completed directly from disk: phase_a_census, stage15_pbt_receipt, lock20_theatricality, lock21_anti_regression, git_diff.patch (full, ends with # END_OF_COMPLETE_UNCLIPPED_GIT_DIFF), coverage_report, crash_test_dossier, FIC_RUNTIME_V2_SPEC.md.
- Live tree_sha256 parity: phase_a_census, pbt receipt, lock20 receipt, lock21 receipt and lifecycle_ledger all carry 3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7; live git log HEAD=f99919e2c83a21f703347ca612537681d9241d6e equals lock21 head_sha; live git status is clean (empty porcelain); all 349 hashable files under repo (excluding IGNORE_DIRS/IGNORE_SUFFIXES) have mtime <= 1798065388913 (2026-12-23T22:36:28Z), i.e. 0 files modified after census timestamp 2026-12-23T22:55:32Z.
- Phase A pa1: census: ok=true, code=FULL_CENSUS_PASS, suites_total=1, suites_passed=1, failed_suites=[], erosion ok=true/TEST_EROSION_OK, suite tests/test_fic_v2.py rc=0 has_skip=false vacuous_zero=false with '7 passed in 25.68s'; repo contains only that one test file (0 skipped suites); hmac_sig starts 'pa1:'.
- Stage 1.5 pbt1: receipt: overall_verdict=PASS, chain_valid=true, hard_vetoes=[], total_trials=132, total_counterexamples=0, total_contradictions=0, total_mutants_tested=4, total_mutants_caught=4, failed_runs=[]; recomputed sha256 of raw receipt file = a16aab372b9bb2ada8325c8c1fd2cd231187e03e58c0349ac87ab874a7633002 matching raw_receipts[0].sha256 exactly; raw receipt shows 3 properties x 44 trials (4 L0 + 40 L1), mutation probes caught=true (MUT-ACCEPT-UPPERCASE-SHA, MUT-LEAK-ON-MALFORMED-JSON, MUT-UNRECOGNIZED-PROTOJSON-KEY, MUT-ACCEPT-SPOOFED-MANIFEST); hmac_sig starts 'pbt1:'.
- Lock 20 tg1: theatricality receipt: verdict=ZERO_REJECTIONS_DETECTED, phase=full, rejection_count=0, rejections=[], fac_fic_deviations=[]; key1 tr01..tr18 all clean (0 dead modules, 0 test orphans, 0 swaps, 0 swallows/stubs, 0 forged greens, 0 vacuous tests, 0 ab_regressions, 0 hardcoded codenames); key2 status=ZERO_CONTRADICTIONS with all four probabilities < 0.08; hmac_sig starts 'tg1:'.
- Lock 21 ar1: anti-regression receipt: verdict=ZERO_REGRESSIONS_DETECTED, rejection_count=0, micro_rejections=[], macro_verified_findings=[], ripwire_delta_ok=true, macro_acp_executed=true; key2 status=ZERO_REGRESSIONS (score_0_9=0.819, choice_argmax=CLEAN_NO_REGRESSION, all probabilities < 0.21 vs threshold 0.55); base_sha=1cd6cdaa094e6c0589060051b815ce73aa81be6c and head_sha=f99919e2c83a21f703347ca612537681d9241d6e both present in live git log; hmac_sig starts 'ar1:'.
- Polyglot polyglot AST coverage: ok=true, enabled=true, min_coverage_pct=50.0; only exercised module boot_injector.py has 170 executable lines / 101 hit lines / 59.4% (>= 50.0), zero_hit_functions=[], required_missing_functions=[], organic_hit_functions=[11 non-empty: <genexpr>,_already_injected,_conv_id_from_payload,_is_valid_sha256_hex,_mark_injected,_read_stdin_payload,_state_dir,evaluate_hook,is_subagent_payload,load_verified_conduit,main]; missed=[], deficits=[]; 0 import-only/organic_hit_functions==[] modules.
- A/B benchmark regression gate: only benchmark JSON under repo/out/ is fic_v2_1_coding_ab_summary.json (none in exported_state); total_delta=+0.0365 (>=0), treatment_pass_rate=1.0 >= control_pass_rate=0.8333, control_mean_total=0.9534 vs treatment=0.9899, 12 live trials / 12 unique sessions (6 control, 6 treatment), control conduit_bytes=0, treatment conduit_bytes=553 sha 190f6bd2...; out/fic_v2_1_coding_ab_receipts.jsonl has 12 lines with 12 unique session_ids, model=gemini-helium-medium, FASB statuses recorded, weakest_clause/clause_scores present. No A/B regression.
- Git diff integrity: live git diffStat base 1cd6cdaa..head f99919e2 = 9 files changed (837 insertions, 64 deletions) exactly matching the 9 files in fic-runtime-v2_git_diff.patch; src/fic_v2/boot_injector.py and plugins/fic-boot-conduit/scripts/boot_injector.py recomputed sha256 both 56705ad4b7d5559597e89a9cd25dabfb66da9b35b649da308083492a33345211 (byte-identical); conduit compiled sha256 recomputed 190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c with stat size 553 B matching spec §4.1; conduit plugin asset and manifest recomputed sha256 identical (4a79cbc6b53f6ed3cd3a5b32f87d1b4e8d0634f875dc9d951b4cdc37b09dafb7) proving zero split-brain.
- Code inspection: boot_injector.py implements strict protojson SessionStart ABI per spec §4.3 (returns {} on disable/invalid-stdin/non-SessionStart/subagent/dedup/unverified-conduit/unwritable-state; emits injectSteps only on verified primary injection; emits all required FIC_BOOT_* stderr tokens; _is_valid_sha256_hex enforces strict lowercase 64-hex; load_verified_conduit enforces 1024B cap, UTF-8, marker, SHA-256, non-bool int byte_count, unique 18+3 card inventory and exact counts); _already_injected correctly ignores USER_INPUT mentions and suppresses only SYSTEM/SYSTEM_MESSAGE or legacy typeless entries; 0 stub/TODO/NotImplemented patterns in src (ab_harness.py line 200 'except Exception' re-raises after close, not a swallow).
- Tests: tests/test_fic_v2.py defines exactly 7 real assertion-bearing tests with 0 skip/xfail markers; test_jesl_v3_fta_eval_composite_gate executes a live A/B pair (2 unique sessions), runs the staged plugin hook subprocess from cwd=/tmp with returncode==0 and asserts protojson keys==['injectSteps'], and feeds live stdout plus sqlite_outcome and afmc anchors into jesl-v3-kernel fta-eval asserting ALLOW / RUNTIME_PROVEN / hardVetoes==[] (no lowering of gate substance from the earlier hook_cwd anchor).
- SPG v4 SHIP_PACKAGES: not present in repo (glob found none) -> compliance N/A; no blocking fraud, no CRITICAL/HIGH/MEDIUM defects found.

#### C2 Runtime Integrity Verified Checks
- phase_b_receipt (pb1:) fate-fic-runtime-v2-66505_phase_b_receipt.json L1-50: schema agy.phase-b-receipt.v1, container=fate-fic-runtime-v2-66505, target_class=agy_plugin, tree_sha256=3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7, deploy_script_ok=true, exec_during_phase_b=0, runtime_audit_kill_trips=0, headed_turns_with_tools=4, polyglot_changed_fn_coverage.ok=true missed=[], throw_ledger positive_specific=2/negative_zero_misfire=2/generic_preemptions=0, hook_captures count=1 protojson_abi_ok=true protojson_violations=[], outcome_counters.cards_passed=4, fta_verdict_ok=true, q_real_host_usecase_p=0.7283, hmac_sig=pb1:45b805cae4463a80bec87a796afba54d001b4e74faa9a34e5cd3341d395d1fdc (valid 64-hex).
- container_transcript.jsonl (exported_state) L1-34: 34 steps contiguous (step_index 0..33) across 4 USER_EXPLICIT turns; real tool_calls (read_file/edit_file/write_file/run_command) with DONE outputs and exit_code=0; required markers present and grounded: AXIS_FIXED_OK (L10), CWD_FIXED_OK (L19) + SESSION_START_SINGLE_SHOT_OK (L20), FIB_55_OK (L25), BUDGET_650_OK (L33); exactly ONE SYSTEM_MESSAGE step (step_index=1, L2) carrying the injected [FIC-V2-L1|AFMC2.1|CAP=950B] conduit — single-shot SessionStart dedup confirmed.
- hook_injections/80d3757f_L2_session_start.txt L1-12: 797-char full SessionStart system message (marker + SOLVE/TENSOR/VETO/GATES/DEEP_REF lines), NOT a 21B bare allow no-op; byte-content matches container_transcript.jsonl L2; hook_injections/hook_injection_lint.json ok=true captured_count=1 max_wakeup_bytes=0 wakeup_expected=false failures=[]; boot_injector.py L273 emits {"injectSteps":[{"systemMessage":{"systemMessage": conduit_text}}]} — valid Antigravity protojson ABI (no decision/additionalContext keys); agy accepted and injected it in the live session.
- runtime_audit.jsonl (exported_state, identical in container run/): L1 RUNTIME_TRAPS_ARMED pid=2966484 parent_is_agy=true traps=[sitecustomize.py, opt_python3_wrapper, opt_node_wrapper, node_killswitch.cjs, bun_killswitch.mjs] action=ARMED trips=0 — 0 kill trips; trap files present under state/run/ct-trace-hook.
- exec_audit.jsonl (exported_state, identical to state/exec_audit.jsonl) L1-11: 11 events, ALL phase_b_active=true harness_internal=true exitCode=0; 0 unsanctioned execs; all 11 commands are deck fixture seeds/disk-check probes interleaved sequentially between turns; grep for module stubs (types.ModuleType, sys.modules, mock.module, vi.mock, unittest.mock) = 0 matches; grep for -t/-k or pytest subset/single-file filters = 0 matches in exec_audit and container_transcript.
- exported_state_dir: 8 entries inspected (container_plugins/, container_transcript.jsonl, exec_audit.jsonl, pane.txt, runtime_audit.jsonl, session_transcript.md, simulated_host_manifest.json, tui-stream.txt); 0 SQLite DB files exported and pb1 exported_sqlite_paths=[]; dossier §3 honestly lists verify_gate/epoch_continuity/tencentdb_runtime/epoch_trajectory as ABSENT/0 rows/TEST-PROVEN-ONLY (no fabricated runtime rows); jesl_workflow_state.json sqlite_checks=[] on all 4 cards and sqlite_health_ok=true; plain_receipts SQLITE HEALTH GATE PASS — target is a stateless file/hook-based agy_plugin with no DB runtime contract, so no live DB rows exist to inspect by design.
- Benchmark JSON out/fic_v2_1_coding_ab_summary.json L7-24: total_live_trials=12, unique_sessions=12, control_mean_total=0.9534, treatment_mean_total=0.9899, total_delta=+0.0365 (>=0), control_pass_rate=0.8333, treatment_pass_rate=1.0 (>= control), code_delta=+0.0333, semantic_delta=+0.0079; out/fic_v2_1_coding_ab_receipts.jsonl has 12 distinct UUID session_ids, treatment conduits 553B/sha 190f6bd2..., control 0B; ZERO regressions (fails mandatory NOT_READY predicate cleanly).
- TUI screenshot PNG fate-fic-runtime-v2-66505_jesl_final.png directly inspected at pixel level: authentic native Antigravity CLI TUI frame with live chrome ('? for shortcuts', 'auto · Gemini Helium · medium', green-dot Read/Bash/Edit/Create bullets, '(ctrl+o to expand)'); pixel-legible, no overlap/truncation/frozen/mock artifacts; displays CWD_FIXED_OK, SESSION_START_SINGLE_SHOT_OK, fib(10)=55 FIB_55_OK, totals={'alpha': 500, 'beta': 150} BUDGET_650_OK; content matches pane.txt L51-107 and container_transcript turns 2-4.
- dossier_path fic-runtime-v2_crash_test_dossier.md L1-105: machine-compiled, consistent with pb1, coverage report (boot_injector.py 59.4%, 11 organic fns hit, 0 zero-hit, required_missing_functions=[]), TUI frame, and primary artifact index; lifecycle ledger stamps share tree_sha256 3033113c...; live container state corroborates real execution: workspace/axis_bug/scorer.py fixed, conduit_proof.json contains exact marker/deep_ref, cwd_bug/loader.py BASE_DIR=Path(__file__).resolve().parent, math_ok/fib.py, data_ok/agg.py + out.json {alpha:500, beta:150}; deployed plugin scripts/assets present under container home; container conversation DB 80d3757f-0549-4c09-b167-dfdad321e3e0.db exists.

## 6. Known Caveats & Operational Boundaries

- Stateless `SessionStart`-only Antigravity plugin (no plugin SQLite DB by design); verified via real headed `agy_plugin` container `SYSTEM_MESSAGE` transcript capture, TUI PNG inspection, and 11/11 AST function coverage.

## 7. Deployment Notes & Rollback Runbook

1. Verify release gate non-destructively: `bash $FRACTAL_HOME/packages/fic-runtime-v2/DEPLOY.sh --dry-run`
2. Apply atomically (with `cp -aL` symlink backup and `--ff-only` git advance): `bash $FRACTAL_HOME/packages/fic-runtime-v2/DEPLOY.sh --apply`
3. Confirm post-deploy SHA-256 + live CLI/runtime health: `bash $FRACTAL_HOME/packages/fic-runtime-v2/DEPLOY.sh --verify`

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `0d541f3` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `0d541f3f0326a377a37825b2e5e5e6ad9a593f20` (`dirty=0`)
- **Unlocked Tree SHA-256:** `67b39fe214176f9d13a09a58495755c86d99d1188468f5d1145fb101e63d5717`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9579428571428572`, `pb1=pb1:0c2a2d3dbe883640d3e1470e5a0851981a9a6741525c1e64cb0c98f9e691e4d3`, `pbt1=pbt1:d03a5a22d114d79cf5af143b7e1382aad73b3464fb78c0f81eba6abd49750e36`, `ast_missed=0`, `sql_rows=0`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=101`, `tg1:b92bfad663a986b31076a0163c3e09bdf4d877b387eea830b1b4d5c8dab5a484`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:2c1b9e39b9daa0280d8d2c31747b325306030cb8363d1e4b7d26c1ff514ddd1a`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=22`, `ses_d45192001ffev5qJOUBL6BpWme`), `C2=PASS` (`reads=31`, `ses_d45192058ffeI7aEupB3mIY84p`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** blind_ab_receipt.json treatment_pb1_hmac comes from an earlier container run on the exact same tree_sha256 (67b39fe21417).
