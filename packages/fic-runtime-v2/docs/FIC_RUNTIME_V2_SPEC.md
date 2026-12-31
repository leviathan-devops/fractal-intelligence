# FIC Runtime v2.1 Specification

## 1. Purpose and Scope

`fic-runtime-v2` (v`2.1.0`) is the unified verification-first runtime for Fractal Intelligence Core (`FIC`), anchored in `$FRACTAL_HOME/packages/fic-runtime-v2`. It compiles a valid **AFMC v2.1** source conduit (`conduits/fic_l1_boot_conduit.afmc`) strictly through `afmc_v2.compiler.compile_file()` into a `523 B` UTF-8 L1 boot conduit (`<= 950 B` cap, `2.092%` Lock-18 overhead vs `25,000 B` baseline) anchoring **all 22** certified `Fractal_Intelligence_Core` disk cards (`fic-ax-01..15` + `fic-ep-01..07`, with `0` pending `au-mailbox/approved/` cards), packages a **staged Lock-1 standalone `SessionStart` plugin** (`plugins/fic-boot-conduit/`), and executes a **zero-regex `:8090` + `FASB` + live coding-fixture multi-turn A/B benchmark** over dynamic light-tier `agy acp --stdio` sessions (`src/fic_v2/ab_harness.py` reusing `afmc_v2.semantic_judge`).

---

## 2. System Architecture and Data Flow

```text
┌────────────────────────────────────────────────────────────────────┐
│  [1] conduits/fic_l1_boot_conduit.afmc  (Valid AFMC v2.1 source)   │
│      @MODULE fic_v2_boot VERSION "2.1.0"                           │
│      @CONDUIT fic_l1 CAP 950B | @DEEP_REF Fractal_Intelligence_Core│
│      22 certified AU canon disk cards + 0 pending mailbox cards    │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │ compiled via afmc_v2.compiler.compile_file()
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│  [2] src/fic_v2/conduit_compiler.py                                │
│      Emits: conduits/fic_l1_boot_conduit.compiled.txt  (523 B)     │
│             conduits/fic_l1_conduit_manifest.json (22 SHA-256s)    │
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
| AFMC v2.1 Source | Valid `@MODULE` / `@CONDUIT` / `@DEEP_REF` anchoring 22 certified cards | `conduits/fic_l1_boot_conduit.afmc` |
| Compiled L1 Conduit | Deterministic `523 B` UTF-8 L1 payload (`<= 950 B` target) | `conduits/fic_l1_boot_conduit.compiled.txt` |
| Integrity Manifest | `fic-v2.1-l1-manifest` (`source_sha256`, `conduit_sha256`, 22 card SHA-256s) | `conduits/fic_l1_conduit_manifest.json` |
| Conduit Compiler | Calls `afmc_v2.compiler.compile_file()` directly; syncs plugin assets | `src/fic_v2/conduit_compiler.py` |
| Repo Boot Injector | Stdlib-only, foreign-CWD-safe `SessionStart` fail-closed injector | `src/fic_v2/boot_injector.py` |
| Staged Lock-1 Plugin | Self-contained `plugin.json`, `hooks.json`, `scripts/boot_injector.py`, `assets/` (staged inside repo, NOT yet deployed to `~/.gemini/config/plugins/`) | `plugins/fic-boot-conduit/` |
| Zero-Regex A/B Harness | Reuses `afmc_v2.semantic_judge` (6 coding fixtures, `pytest`+`fasb`+`:8090`, dynamic `agy-resolve-model`) | `src/fic_v2/ab_harness.py` |
| Staged Skills | `afmc-v2-compiler` and `fia-tensor-kernel` (`<= 1,200 B` each, undeployed) | `skills/*/SKILL.md` |
| Verification Suite | Supplementary 7-check regression harness covering 22 cards, Lock-1 plugin, CWD, `:8090` replay, live ACP + `fta-eval` | `tests/test_fic_v2.py` |

---

## 4. Formal Invariants and Fail-Closed Gates

### 4.1 Direct `afmc-v2` Compilation, Byte Budget & 22-Card Certified Inventory

Let $S$ be `conduits/fic_l1_boot_conduit.afmc` and let $C_{\text{L1}} = \operatorname{compile\_file}(S)$ (`src/fic_v2/conduit_compiler.py` calling `afmc_v2.compiler.compile_file`). Compilation and `verify_manifest` enforce:

$$0 < |C_{\text{L1}}| \le B_{\text{target}} = 950 \le B_{\text{hard}} = 1024$$

- **Compiled size:** `523 B` UTF-8 (`sha256=81e75d624bbf7889ece299333e1f8895d1f2363fc0bc48b6aa2c64d6cc305d1e`).
- **Lock-18 transcript overhead vs `25,000 B` baseline:** $\frac{523}{25000} \times 100 = 2.092\% < 5.0\%$.
- **All 22 certified AU canon disk cards verified (`FIC v1.2`, `CERTIFIED_3STEP`):** `fic-ax-01..15` (`cards/`) + `fic-ep-01..07` (`episodes/`), every card SHA-256 verified against `Shared_Workspace/KNOWLEDGE_GRAPHS/Fractal_Intelligence_Core/`.
- **Approved `au-mailbox/approved/` FIC cards:** `0` pending (all 5 previously approved mailbox cards applied and archived into `Fractal_Intelligence_Core` v1.2; `total_anchored_count == 22`).
- **Compact L1 indexing:** L1 conduit text carries `AX-01..15,EP-01..07`, while `fic_l1_conduit_manifest.json` stores every full stem, path, byte count, and SHA-256 digest.
- **Zero split-brain asset parity:** `plugins/fic-boot-conduit/assets/{fic_l1_boot_conduit.compiled.txt,fic_l1_conduit_manifest.json}` must match `conduits/` byte-for-byte (enforced in `tests/test_fic_v2.py`).

### 4.2 Anchored 22-Card Certified Inventory (`22` AU Canon Disk + `0` Pending Mailbox)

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
| `cards/` | `fic-ax-13-runtime-proof-classification-and-verification-physics` | `CANON_DISK` |
| `cards/` | `fic-ax-14-dual-system-brain-enforcement` | `CANON_DISK` |
| `cards/` | `fic-ax-15-paragon-mecha-reasoning-brain-sopk-v3` | `CANON_DISK` |
| `episodes/` | `fic-ep-01-stale-substrate-regex-cosplay-overhaul` | `CANON_DISK` |
| `episodes/` | `fic-ep-02-uniform-lookback-horizon-amputation` | `CANON_DISK` |
| `episodes/` | `fic-ep-03-goodhart-self-typed-float-lobotomy` | `CANON_DISK` |
| `episodes/` | `fic-ep-04-exponential-decay-murdering-long-horizon-laws` | `CANON_DISK` |
| `episodes/` | `fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency` | `CANON_DISK` |
| `episodes/` | `fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss` | `CANON_DISK` |
| `episodes/` | `fic-ep-07-hybrid-fate-kernel-pipe-live-dogfood-and-tr19` | `CANON_DISK` |

### 4.3 Staged Lock-1 Standalone Plugin & Fail-Closed `SessionStart` Injection

`plugins/fic-boot-conduit/` is staged inside the repo (NOT promoted into `~/.gemini/config/plugins/` yet):

- `plugin.json` declares `fic-boot-conduit` v`2.1.0`.
- `hooks.json` registers `SessionStart` -> `python3 ./scripts/boot_injector.py` (`timeout: 5`).
- `scripts/boot_injector.py` imports **Python stdlib only** (zero cross-plugin imports; `validate_standalone_plugin.py` exits `0`, `errors: []`) and MUST remain **byte-identical** to `src/fic_v2/boot_injector.py` (it selects `../assets/` when sibling `plugin.json` exists, otherwise `../../conduits/`).
- **Non-bricking fail-closed `SessionStart` contract (strict Antigravity `protojson` host ABI):** `SessionStart` MUST NEVER block or brick session startup and MUST emit strictly `protojson`-valid keys (`injectSteps` ONLY on primary injection; `{}` on skip/error — never unrecognized keys like `decision` or `additionalContext` that cause Go `protojson` deserialization failures). On any corruption, missing artifact, size breach, UTF-8 error, SHA mismatch, or tampered card inventory, `load_verified_conduit()` returns `None` and emits the exact `FIC_BOOT_*` diagnostic token to `stderr`, and `evaluate_hook()` returns `{}` **with `injectSteps` withheld** (never injecting corrupt bytes).
- **Fail-closed guards and stderr diagnostic tokens:**
  - `FIC_BOOT_MANIFEST_OR_CONDUIT_MISSING`: compiled conduit or manifest missing.
  - `FIC_BOOT_CONDUIT_READ_ERROR`: compiled conduit unreadable (`OSError`).
  - `FIC_BOOT_CONDUIT_SIZE_INVALID`: empty or `> 1024 B`.
  - `FIC_BOOT_CONDUIT_UTF8_ERROR`: non-UTF-8 bytes.
  - `FIC_BOOT_CONDUIT_MARKER_MISSING`: `[FIC-V2-L1` marker absent.
  - `FIC_BOOT_MANIFEST_INVALID` / `FIC_BOOT_MANIFEST_NOT_OBJECT`: corrupt manifest JSON.
  - `FIC_BOOT_MANIFEST_SHA_MISSING` / `FIC_BOOT_MANIFEST_SHA_MISMATCH`: invalid or mismatched 64-hex `conduit_sha256`.
  - `FIC_BOOT_MANIFEST_BYTE_COUNT_MISMATCH`: bool or integer mismatch against raw byte length.
  - `FIC_BOOT_MANIFEST_CARDS_MISSING` / `FIC_BOOT_MANIFEST_CARD_INVALID` / `FIC_BOOT_MANIFEST_CARD_FIELD_INVALID` / `FIC_BOOT_MANIFEST_DUPLICATE_CARD` / `FIC_BOOT_MANIFEST_COUNT_MISMATCH`: tampered, non-object, unreachable, or mismatched card inventory against canonical `Fractal_Intelligence_Core/`.
  - `FIC_BOOT_INVALID_STDIN_JSON`: malformed or non-object JSON on hook stdin.
  - `FIC_BOOT_JSONL_LINE_SKIP` / `FIC_BOOT_TRANSCRIPT_READ_ERROR`: corrupt JSONL transcript line skipped or existing transcript unreadable (suppresses duplicate injection).
  - `FIC_BOOT_MISSING_CONV_ID` / `FIC_BOOT_STATE_WRITE_ERROR`: empty `conversationId` or unwritable state directory (withholds `injectSteps` so injection is never un-dedupable).
- **Measured latency from `cwd=/tmp` (with full 22-card SHA-256 disk verification):** `0.35 ms` median in-process; `34.4 ms` median cold `python3` subprocess (`< 0.7%` of the `5,000 ms` hook timeout; Python 3.12 cold startup alone measures `~25 ms`).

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
| `byte_count` / `target_cap_bytes` / `hard_cap_bytes` | `int` | `523` / `950` / `1024` |
| `verified_card_count` | `int` | `22` (`Fractal_Intelligence_Core` v1.2 certified disk canon) |
| `approved_mailbox_card_count` | `int` | `0` (all approved FIC mailbox cards applied into canon) |
| `total_anchored_count` | `int` | `22` |
| `verified_cards` / `approved_mailbox_cards` | `array<object>` | Each entry contains `graph`, `via`, `stem`, `layer`, `relpath`, `abs_path`, `bytes`, `sha256`, `status` |

---

## 6. Verification Contract (Live Consumer Dogfooding + Blind A/B + PBT Only)

> Unit tests and synthetic mocks are **non-evidence** under the Zero-Unit-Tests law. Release verification is generated externally by the FATE v4.4 harness into `$FRACTAL_HOME/reports/gfy_fractal_stack_v44_r4/fic-runtime-v2/` (never hand-committed inside source git trees) and must satisfy:

1. **Live CLI & Compiler Check (`cwd=/tmp`):** `afmc-v2 check conduits/fic_l1_boot_conduit.afmc --json` exits `0` (`ok: true`, `l1_bytes: 523`, `deep_ref_cards_verified: 22`, `approved_mailbox_cards_verified: 0`) and `python3 -m fic_v2.conduit_compiler --verify-only` exits `0` (`verified_card_count: 22`, `approved_mailbox_card_count: 0`, `total_anchored_count: 22`).
2. **Lock-1 Plugin Isolation:** `validate_standalone_plugin.py --plugin-dir plugins/fic-boot-conduit --plugin-name fic-boot-conduit` exits `0` (`ok: true`, `errors: []`), with `plugins/fic-boot-conduit/scripts/boot_injector.py` byte-identical to `src/fic_v2/boot_injector.py`.
3. **Stage 1.5 PBT (`pbt1:` receipt in external FATE out-dir):** `pbt run --spec docs/FIC_RUNTIME_V2_SPEC.md --suite testing/pbt/fic_runtime_invariants.pbt.ts` passes (`0` counterexamples, `4/4` mutants caught, real `_read_stdin_payload` fuzzing, strict `ConduitCompileError` tamper code assertions).
4. **Isolated `bwrap` Dogfood (`pb1:`) + Signed Blind A/B (`ab1:` in external FATE out-dir):** Live `SessionStart` primary injection (`523 B`, `AX-01..15,EP-01..07`), turn-2 dedup, subagent skip, empty `conversationId` fail-closed (`FIC_BOOT_MISSING_CONV_ID`), corrupt stdin fail-closed (`FIC_BOOT_INVALID_STDIN_JSON`), tampered manifest/card SHA-256 fail-closed (`FIC_BOOT_MANIFEST_SHA_MISMATCH` / `FIC_BOOT_MANIFEST_CARD_FIELD_INVALID`), live `conduit_compiler` compile + `--verify-only`, and live ACP NDJSON corrupt-stdout fail-closed (`NDJSON_PROTOCOL_CORRUPT`), paired with signed Control vs Treatment `ab1:` receipt.
5. **Two-Key Theatricality & Two-Tier Anti-Regression Gates (external FATE out-dir):** `theatricality-gate --strict-swallows` exits `0` (`ZERO_REJECTIONS_DETECTED`, `tg1:`) and `anti-regression-gate full` exits `0` (`ZERO_REGRESSIONS_DETECTED`, `ar1:`).
