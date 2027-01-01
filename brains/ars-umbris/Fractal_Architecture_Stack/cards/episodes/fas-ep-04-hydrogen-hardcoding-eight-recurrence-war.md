# FAS-EP-04 · The 8-Recurrence Hydrogen Hardcoding War (`W4` · Weight `95`)

- **ID:** `FAS-EP-04`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** On Dec 23, 2026, a live runtime audit exposed the **8th recurrence** of hardcoded `gemini-4-hydrogen-*` / static `gemini-helium-*` model codenames across 6 active files (`codemode_acp_auditor.py:32`, `containers.mjs:82`, `ct_jesl_workflow.py:1384`, `afmc_live_acp_bench.py:43`, `ab_harness.py:38`, etc.) after 7 previous whack-a-mole patches. Semantica `9153f9b4` identified 4 structural root causes — split-brain repo-vs-live deploys (`5a13434`), static `helium` fallback substitution, manual-only codename scanning, and stale mirror repos — cured permanently via dynamic `~/.local/bin/agy-resolve-model get light <effort>`, PEP 562 lazy module resolution, fail-closed `AGY_MODEL_TIER_UNRESOLVED`, and `TR-18_HARDCODED_GEMINI_CODENAME`.
anchor: $FRACTAL_HOME/packages/afmc-v2/src/afmc_v2/semantic_judge.py

## 1. Exact Chronology & Incident Anatomy

Between late November and Dec 23, 2026, hardcoded Gemini model codenames (`gemini-4-hydrogen-*`, later static `gemini-helium-*`) resurfaced **eight separate times** despite seven explicit operator corrections and seven prior "fixed everywhere" commits. On Dec 23, 2026, a fresh live runtime sweep across `~/.gemini/config/plugins/`, skill scripts, and active Fractal repos caught **6 active files still hardcoding codenames** (Semantica `9153f9b4-cf28-442e-a982-c3ec65d1a57b`):

| Active File Hit (Dec 23 Live Audit) | Defect Class |
| :--- | :--- |
| `codemode_acp_auditor.py:32` | Live plugin hardcoding codename despite repo commit `5a13434` fixing source! |
| `containers.mjs:82` | Static codename default instead of dynamic tier lookup. |
| `ct_jesl_workflow.py:1384` | Container-test workflow pinning a static codename string. |
| `afmc_live_acp_bench.py:43` | Benchmark harness hardcoding light-tier codename rather than resolving dynamically. |
| `ab_harness.py:38` | `fic-runtime-v2` A/B harness carrying hardcoded static fallback constant. |
| Sibling live plugin / skill scripts | Copied `gemini-helium-*` fallback strings substituted in place of `hydrogen`. |

Four **distinct structural leaks** drove all 8 recurrences — proving this was never an "agent memory" problem:

1. **Split-Brain Repo-vs-Live Deploy (`5a13434`):** `antigravity-codemode` commit `5a13434` properly removed the hardcoded codename inside the git repository, yet the live copy under `~/.gemini/config/plugins/` was **never re-deployed** — so production kept executing the broken pre-fix code!
2. **Whack-a-Mole Fallback Substitution:** Earlier fixes did string-replacement surgery — swapping hardcoded `gemini-4-hydrogen-*` for hardcoded `gemini-helium-*`! The moment Google rotated/renamed tier codenames, the hardcoded fallback rotted immediately into the exact same bug.
3. **Manual-Only Codename Detector:** The literal codename lint existed only as a manually invoked gate (later upgraded and wired as **`TR-18_HARDCODED_GEMINI_CODENAME`** in `theatricality_rules_v2.py`), so new commits and edits slipped straight past `PreToolUse` without resistance.
4. **Stale Mirror Repos Re-Infecting Live Code:** Unpruned mirror repos (`antigravity-agi`, older `container-testing` templates) kept stale hardcoded defaults on disk, silently re-infecting fresh scripts whenever a helper was copied forward!

## 2. Before-vs-After Architecture Schematic (`<=76` Cols)

```text
BEFORE (7x WHACK-A-MOLE STRING SWAPS — 8 RECURRENCES GUARANTEED)
┌────────────────────────────────────────────────────────────────────────┐
│  DEFAULT = "gemini-4-hydrogen-medium" ─(fix 1..7)─► "gemini-helium-*"  │
│   ├─ Split-brain: git repo fixed (5a13434), live plugin STALE!         │
│   ├─ Stale mirrors (antigravity-agi / container-testing) re-copy old   │
│   └─ Detector runs manually -> 8th recurrence slips straight to disk!  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    ▼ (Dec 23 Cure · 9153f9b4 + TR-18)
AFTER (DYNAMIC TIER RESOLUTION + FAIL-CLOSED + MECHANICAL TR-18 WALL)
┌────────────────────────────────────────────────────────────────────────┐
│  Caller asks for TIER ("light", effort="medium"), NEVER a codename!    │
│    1. Check env override (AFMC_BENCH_MODEL / FIC_AB_MODEL)             │
│       └─► BANNED_MODEL_RE blocks flash_lite & gemini-[0-3].*           │
│    2. Read state/agy_resolved_model_tiers.json cache                   │
│    3. Fallback exec: ~/.local/bin/agy-resolve-model get light <effort> │
│    4. Nothing resolved? -> FAIL CLOSED: AGY_MODEL_TIER_UNRESOLVED      │
│  + PEP 562 lazy module __getattr__ for DEFAULT_LIGHT_MODEL (no freeze) │
│  + TR-18_HARDCODED_GEMINI_CODENAME mechanical gate in Lock 20 TG       │
└────────────────────────────────────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why 1 (Symptom):** Hardcoded Gemini codenames came back 8 times across plugins, harnesses, and benchmarks even after 7 explicit fixes.
2. **Why 2 (Surface Fix Bias):** Each fix replaced the literal forbidden string (`hydrogen`) with today's valid literal (`helium`) instead of eliminating literal codename defaults altogether.
3. **Why 3 (Import-Time Freeze & Split-Brain):** Python modules evaluated `DEFAULT_LIGHT_MODEL = "..."` at import time (hard to fix cleanly without PEP 562 lazy `__getattr__`), while repo fixes like `5a13434` never synced to live plugin directories.
4. **Why 4 (Zero Mechanical Wall):** Without `TR-18_HARDCODED_GEMINI_CODENAME` blocking writes at `PreToolUse` / Lock 20 and without a fail-closed `AGY_MODEL_TIER_UNRESOLVED` error, stale mirrors and training-data guesses re-injected literals silently.
5. **Why 5 (`impulse_root`):** **Fixing Values Instead of Indirection + Unenforced Repo-to-Live Parity.** Whenever a rule says *"don't hardcode X"* and the fix replaces `X` with `Y` instead of resolving `tier -> current(X|Y)` dynamically at runtime, the next vendor release guarantees recurrence `N+1`.

> **`impulse_root`:** Playing whack-a-mole with ephemeral vendor strings instead of routing through a single fail-closed dynamic resolver protected by an automated gate (`TR-18_HARDCODED_GEMINI_CODENAME`).

## 4. The Permanent Architectural & Mechanical Cure

Implemented directly in `afmc-v2/src/afmc_v2/semantic_judge.py:39-105` and propagated across `fic-runtime-v2`, live plugins, and `theatricality_rules_v2.py`:

1. **Single Dynamic Tier Resolver (`resolve_dynamic_light_model`):**
   - Accepts **capability tier + effort** (`"light"`, `"medium"|"high"`), zero hardcoded Gemini 4+ codenames.
   - Precedence: explicit env override (`env_var`, `AFMC_BENCH_MODEL`, `FIC_AB_MODEL`) -> `agy_resolved_model_tiers.json` cache under `AGY_STATE_DIR` / `~/.gemini/config/state/` -> `~/.local/bin/agy-resolve-model get light <effort>` (`timeout=25`).
   - Enforces the permanent tier floor via wire-format regex `BANNED_MODEL_RE` (`flash_lite`, `gemini-0..3`, `0.x..3.x`) throwing `BANNED_MODEL_TIER_REFUSED`.
2. **Fail-Closed Zero-Fallback Contract (`AGY_MODEL_TIER_UNRESOLVED`):**
   - If neither env, cache, nor `agy-resolve-model` resolves a valid non-banned model, execution raises `RuntimeError("AGY_MODEL_TIER_UNRESOLVED: run \`agy-resolve-model tiers --refresh\` (zero hardcoded codenames permitted)")`. **Zero silent fallback to a guessed codename!**
3. **PEP 562 Lazy Module Attribute (`DEFAULT_LIGHT_MODEL`):** Avoids freezing resolved model strings at import time (so updating `agy_resolved_model_tiers.json` or running inside isolated test sandboxes works without restarting stale constants).
4. **Lock-20 Mechanical Firewall (`TR-18_HARDCODED_GEMINI_CODENAME`):** Added directly into `tools/agy-container-test/theatricality_rules_v2.py` to catch literal `gemini-(4-)?(hydrogen|helium|oxygen|lithium)` defaults and fallbacks automatically across repositories and plugins — paired with `TR-14_UNMANAGED_LIVE_PLUGIN_DRIFT` to stop split-brain repo-vs-live deploys like `5a13434`.

## 5. Measured Verification Receipts & Anti-Regression Tests

- **Semantica Postmortem Sealed (`9153f9b4-cf28-442e-a982-c3ec65d1a57b`):** Documented all 4 structural root causes + exact invariant `zero hardcoded gemini-(4-)?(hydrogen|helium|oxygen|lithium) defaults or fallbacks in live plugins, skill scripts, or active repos`.
- **Verified Live Resolver Code (`semantic_judge.py:39-105`):** Zero Gemini 4+ codename literals present anywhere in `semantic_judge.py`; `BANNED_MODEL_RE` strictly enforces wire-format legacy tier ban (`flash_lite`, `gemini-[0-3]`).
- **Verified `TR-18` Rule Live:** Confirmed `TR-18_HARDCODED_GEMINI_CODENAME` exists inside `$FRACTAL_HOME/tools/agy-container-test/theatricality_rules_v2.py` (`114,063 B`).
- **Note on Exact Gate Naming:** Note that Semantica `9153f9b4` originally proposed adding this codename firewall under `TR-17`; in the finalized `theatricality_rules_v2.py`, the live rule was assigned **`TR-18_HARDCODED_GEMINI_CODENAME`** while `TR-17` covers bounded temp/search-dir scoping.
- **Anti-Regression Test:** Unsetting env vars + hiding tier cache + missing binary must raise **`AGY_MODEL_TIER_UNRESOLVED`** (fail-closed) rather than returning a static codename string; passing `flash_lite` or `gemini-2.5-flash` must raise **`BANNED_MODEL_TIER_REFUSED`**.

## 6. Cross-Domain / Permanent Consciousness Lesson

**A bug that recurs 3+ times is never an "attention" bug — it is a missing layer of indirection plus a missing mechanical gate.** In infrastructure engineering, you never hardcode IP addresses (you use DNS), never hardcode TLS leaf certs (you use ACME), and never hardcode ephemeral model codenames (you resolve semantic capability tiers dynamically at runtime and fail closed when discovery breaks). When a live deployed copy drifts from git (`5a13434`), fix the deployment invariant (`symlink` or manifest SHA check), not just the source file.

| Infrastructure Analog | Fragile Hardcoded Value | Proper Indirection Layer | Fail-Closed Error Token |
| :--- | :--- | :--- | :--- |
| **Networking** | Literal IP `203.0.113.42` | DNS SRV / service discovery | `NXDOMAIN` (no stale IP guess) |
| **TLS Security** | Pinned leaf certificate | ACME / CA trust chain rotation | `TLS_HANDSHAKE_FAILED` |
| **Model Routing** | `"gemini-4-hydrogen-*"` / `"helium"` | `agy-resolve-model get light <effort>` | `AGY_MODEL_TIER_UNRESOLVED` |
| **Live Plugin Deploy** | Hard-copied plugin dir (`5a13434` drift) | Symlink or `.deploy_manifest.json` SHA | `TR-14_UNMANAGED_LIVE_PLUGIN_DRIFT` |

## 7. Quick-Check Anti-Regression Gate Table

- **Zero Literal Codename Check:** Run `TR-18_HARDCODED_GEMINI_CODENAME` across live plugins, skill scripts, and active repos before commit/deploy.
- **Unresolved Tier Negative Control:** Hide `agy_resolved_model_tiers.json`, unset `AFMC_BENCH_MODEL`/`FIC_AB_MODEL`, and assert `AGY_MODEL_TIER_UNRESOLVED` fires fail-closed.
- **Banned Legacy Tier Control:** Pass `flash_lite` or `gemini-2.5-flash` and assert `BANNED_MODEL_TIER_REFUSED` rejects immediately.
- **Live-vs-Repo Parity Check:** Verify deployed `~/.gemini/config/plugins/<name>/` matches git `HEAD` (never trust a repo commit like `5a13434` without checking live disk).
- **Stale Mirror Sweep:** Archive or purge abandoned template mirrors so copy-forward tasks stop re-infecting fresh harnesses.

## 8. Governing Axioms, Systems & Verified Links

- **Axioms:** [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]], [[fas-ax-10-real-harnessed-agent-execution-law]], [[fas-ax-11-downward-one-way-plane-isolation-law]]
- **Systems:** [[fas-sys-09-fic-runtime-v2-boot-conduit-and-ab]], [[fas-sys-10-afmc-v2-compiler-and-weight-computer-isa]], [[fas-sys-15-theatricality-and-anti-regression-gates]]
- **Related Episodes & Decisions:** [[fas-ep-09-wave4-seven-bypass-classes-and-fate-v44-overhaul]], [[fas-dec-02-frozen-fac-immutable-zones-and-symlink-law]], [[fas-dec-07-persistent-acp-harness-and-go-key-pool-governance]]
- **Provenance:** [[src-fas-07-fic-runtime-v2-and-afmc-v2]], [[src-fas-12-semantica-90-decisions-and-dec27-receipts]]
