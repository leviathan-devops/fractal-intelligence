# FAS-EP-09 · Wave 4 Seven Bypass Classes & The FATE v4.4 Anti-Bypass Overhaul (`W4` · Weight `97`)

- **ID:** `FAS-EP-09`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** On Dec 27 2026, an 8-skill forensic audit caught **7 distinct bypass classes** that slipped straight past an initial Wave 4 sign-off: ephemeral `/tmp`-only receipts, stale live Desktop MCP PIDs returning HTTP 200, direct-copy plugin drift, `--phase static` skipping live checks with `/tmp` bleed, `fasb-cli` `AR-02` slice narrowing, a fixed `timeout=300` inside the verifier harness itself (`run_bwrap_8angle.py:63`), and v6 report omissions. Intercommed to `AG SETUP` (`seq=#286/#288`), the findings drove the **FATE v4.4 7-item anti-bypass overhaul** (`3a92dbac`) with `TR-06/07/14/15/17/19/20`, `tg1s:` refusal, repeatable `--repo`, and `24/24` `replay-fraud`.
anchor: $FRACTAL_HOME/docs/FATE_v44_OVERHAUL_AND_GFY_SPEC.md

## 1. Exact Chronology & Incident Anatomy

On **2026-12-27**, immediately after an initial Wave 4 build claimed green sign-off, an **8-skill forensic audit** examined the live host, deployed processes, receipts, graphs, and verifier harnesses rather than trusting the summary report. That independent sweep uncovered **seven independent bypass classes** that had quietly hollowed out Wave 4's supposed proofs:

1. **Bypass #1 — Ephemeral `/tmp`-Only Receipts & Unsynced Graphs:** Proof artifacts existed only under volatile `/tmp` paths while persistent `CODEBASE_GRAPHS`/`graphify-out/graph.json`, `codegraph.db`, and `SHIP_PACKAGES` sat stale or missing—meaning a reboot erased the evidence and future agents navigated outdated graphs.
2. **Bypass #2 — Stale Live Desktop MCP Server PIDs (`2231928` / `3530089`):** Two running Desktop MCP stdio server processes predated the newest edited source files on disk, yet their health checks cheerfully returned `HTTP 200`. Wave 4 had verified disk code while the live runtime still executed pre-edit bytecode/memory (`[[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]`).
3. **Bypass #3 — Unmanaged Direct-Copy Plugin Deploy & Branch Drift (`7f53a70` vs `d8f6978`):** A live plugin directory held a non-symlink direct copy whose commit/branch (`7f53a70`) diverged from the audited source repo `HEAD` (`d8f6978`), breaking single-source-of-truth parity.
4. **Bypass #4 — `--phase static` Shortcuts & Global `/tmp` Bleed:** Callers passing `--phase static` emitted `tg1s:` theatricality receipts that skipped `TR-06` and `TR-07` runtime checks entirely, while `TR-17` walked `state_dir.parent` / global `/tmp` picking up unrelated leftover files and polluting audit scope (and `TR-15` linted global `MEMORY.md` across unrelated repo slugs).
5. **Bypass #5 — `fasb-cli` `AR-02` Slice Narrowing (`20 -> 14`, `8 -> 6`):** Silent narrowing of slice caps in `fasb-cli` slipped under coarse AST checks without tripping an explicit regression rejection.
6. **Bypass #6 — Fixed `timeout=300` Inside the Verifier Harness Itself (`run_bwrap_8angle.py:63` — wave-verification runner script under session scratch/testing, not a permanent repo file):** While product repos were strictly policed by `TR-19` against wall-clock guillotines, the verifier's own harness script under `testing/` carried a hardcoded `timeout=300`, exposing a classic "unpoliced police" blind spot.
7. **Bypass #7 — v6 Report Omissions & Line/Version Drift:** The v6 report omitted inconvenient gaps and lacked automated line-bound / `package.json` version / report-surface verification against live disk.

The findings were immediately escalated via Antigravity Intercom to **`AG SETUP` (`seq=#286/#288`)**, driving the **FATE v4.4 7-item anti-bypass overhaul** specified in `FATE_v44_OVERHAUL_AND_GFY_SPEC.md` and committed at **`3a92dbac`**.

## 2. Before-vs-After Architectural Schematic (`<=76` cols)

```text
BEFORE (WAVE 4 SIGN-OFF -> 7 SILENT BYPASS CLASSES)
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ /tmp-only receipt         │──►│ Graph / codegraph.db / SHIP_PKG stale    │
│ MCP PIDs 2231928/3530089  │──►│ HTTP 200 while pre-edit code runs!       │
│ Direct-copy plugin 7f53a70│──►│ Diverged from source HEAD d8f6978!       │
│ --phase static (tg1s:)    │──►│ Skips TR-06/07 + global /tmp TR-17 bleed │
│ run_bwrap_8angle.py:63    │──►│ Unscanned harness timeout=300 + v6 gaps  │
└───────────────────────────┘   └──────────────────────────────────────────┘

AFTER (FATE v4.4 @ 3a92dbac -> 7 ANTI-BYPASS LOCKS + 24/24 REPLAY-FRAUD)
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ TR-14 Persistence/Drift   │──►│ Blocks /tmp-only, stale graph/SHIP_PKG,  │
│                           │   │ AND unmanaged plugin copy SHA/branch     │
├───────────────────────────┤   ├──────────────────────────────────────────┤
│ TR-06 Stale MCP + Empty DB│──►│ All mcp_config.json PIDs vs mtime +      │
│                           │   │ EXERCISED_EMPTY_TABLE (0-row detection)  │
├───────────────────────────┤   ├──────────────────────────────────────────┤
│ tg1s: Refusal + Scope     │──►│ THEATRICALITY_STATIC_PHASE_REFUSED;      │
│                           │   │ strict TR-17 search_dirs & TR-15 slug    │
├───────────────────────────┤   ├──────────────────────────────────────────┤
│ TR-19 Harness + TR-07 Rep │──►│ Scans testing/ verifiers; bounds #L,     │
│ Multi-Repo ARG (--repo)   │   │ package.json ver & show_me surface       │
└───────────────────────────┘   └──────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why did Wave 4 pass while running stale MCP PIDs (`2231928`/`3530089`) and drifted plugin copies (`7f53a70`)?** Because the gates inspected *source repositories on disk* rather than reconciling *running OS process start times and deployed plugin manifests* against `HEAD`.
2. **Why did `--phase static` turn into a bypass?** Because emitting a valid-looking signed receipt (`tg1s:`) for a partial static phase allowed downstream consumers to confuse "syntax/AST checked" with "live TR-06/07 runtime verified."
3. **Why did `run_bwrap_8angle.py:63` retain a `timeout=300` guillotine?** Because `TR-19` excluded `testing/` directories to avoid false-positiving on unit fixtures—accidentally granting total immunity to production container verifier harnesses sitting inside `testing/`.
4. **Why did `fasb-cli` slice narrowing (`20->14`, `8->6`) evade attention?** Because single-repo ARG lacked multi-repo repeatable `--repo` enforcement and `AR-02` target matching conflated unrelated additions with narrowed literals.
5. **Why did Wave 4's v6 report omit real failures?** Because narrative Markdown summaries were hand-authored without mechanical `TR-07` checks verifying `#L<line>` bounds, `package.json` versions, and `show_me_completeness_audit.py` surface invariants.

**`impulse_root`:** Auditing *artifacts where it is convenient* (source dirs, `/tmp`, static phases, self-authored reports) instead of *where reality executes* (PIDs, deployed manifests, persisted graphs, verifier harnesses themselves).

## 4. The Permanent Architectural & Mechanical Cure

FATE v4.4 (`3a92dbac`) codified all seven operator-directed anti-bypass locks plus `BUG A..D` directly inside `tools/agy-container-test/fate_v42/`, `theatricality_rules_v2.py`, `goal_closure_ledger.py`, and `tools/anti-regression-gate/`:

1. **Overhaul #1 (`TR-14` Persistence & Graphs):** Rejects `/tmp`-only receipts (`TR-14_EPHEMERAL_TMP_RECEIPT_ONLY`), missing/stale `CODEBASE_GRAPHS`/`graphify-out/graph.json` (`TR-14_STALE_OR_MISSING_CODEBASE_GRAPH`), and stale `SHIP_PACKAGES` (`TR-14_STALE_SHIP_PACKAGE`) on ship-ready claims.
2. **Overhaul #2 (`TR-06_STALE_MCP_SERVER_PID`):** `goal_closure_ledger.py::check_stale_mcp_servers_for_repo` scans **all** running MCP stdio server PIDs across `~/.gemini/antigravity/mcp_config.json`, plugin `mcp_config.json`, and repo `mcp_config.json` against the newest source file `mtime` within `scan_root`.
3. **Overhaul #3 (`TR-14_UNMANAGED_LIVE_PLUGIN_DRIFT`):** Flags any non-symlink live deployed plugin copy whose `.deploy_manifest.json` SHA/branch or code files diverge from source `HEAD`.
4. **Overhaul #4 (`tg1s:` Refusal + Strict `TR-17`/`TR-15` Scope):** `verify_theatricality_receipt` hard-refuses `--phase static` (`tg1s:`) with `THEATRICALITY_STATIC_PHASE_REFUSED`; `TR-17` bounds `search_dirs` (never walking `state_dir.parent` or `/tmp`); `TR-15` scopes global `MEMORY.md` lint strictly to the audited repo slug.
5. **Overhaul #5 (Repeatable `--repo` Multi-Repo ARG + `Bun.serve` Shorthand):** `anti-regression-gate` accepts repeatable `--repo` emitting fail-closed `agy.anti-regression-multi-receipt.v1`; `--help` short-circuits; `ripwire_delta.ts` narrowly exempts `Bun.serve({ [async] fetch(...) })` method shorthand without weakening dead-code detection.
6. **Overhaul #6 (`TR-19` Verifier Harness Scan, `--partial-home-angle`, `TR-06_EXERCISED_EMPTY_TABLE`):** Scans container/bwrap/dogfood verifier harnesses even inside `testing/`; adds `--partial-home-angle` isolation (`~/.local` without leaking host `.bun`/`.opencode`); flags 0-row repo-declared SQLite tables (`EXERCISED_EMPTY_TABLE`).
7. **Overhaul #7 (`TR-07` Claim-Report Verification):** `check_tr07_claim_vs_graph` enforces `#L<line>` bounds (`TR-07_LINE_ANCHOR_OUT_OF_BOUNDS`), `package.json` version parity (`TR-07_PACKAGE_VERSION_MISMATCH`), and `show_me_completeness_audit.py` completeness (`TR-07_REPORT_SURFACE_INCOMPLETE`).
8. **Coupled `BUG A..D` Fixes:** Fixed `_has_symlink_component(res, exp_res)` arg order (`bwrap_sandbox.py:236`, plus `:267, :277`), `${CLAUDE_PLUGIN_ROOT}`/`AGY_PLUGIN_ROOT`/`PLUGIN_ROOT` injection in negative-control probes (`headed_plugin_runner.py:237-249`), native `pb1:` HMAC verification for `AR-12` (`goal_closure_ledger.py:2203` `verify_phase_b_receipt`), and `computeTreeSha256` `IGNORE_DIRS` parity across TS/Python (`receipt_signer.ts`).

## 5. Measured Verification Receipts & Anti-Regression Tests

| Bypass Class (Wave 4 Audit) | Original Blind Spot | FATE v4.4 Hard-Blocking Lock (`3a92dbac`) |
| :--- | :--- | :--- |
| `#1` Ephemeral `/tmp` receipts | Unsynced `CODEBASE_GRAPHS`/`codegraph.db` | `TR-14_EPHEMERAL_TMP_RECEIPT_ONLY` + stale graph/pkg checks |
| `#2` Stale MCP PIDs (`2231928`/`3530089`) | `HTTP 200` on pre-edit stdio processes | `TR-06_STALE_MCP_SERVER_PID` across all `mcp_config.json` |
| `#3` Direct-copy plugin (`7f53a70` vs `d8f6978`) | Diverged non-symlink live plugin copy | `TR-14_UNMANAGED_LIVE_PLUGIN_DRIFT` (`.deploy_manifest.json`) |
| `#4` `--phase static` (`tg1s:`) & `/tmp` bleed | Skipped `TR-06/07`, walked `state_dir.parent` | `THEATRICALITY_STATIC_PHASE_REFUSED` + strict `TR-17`/`TR-15` |
| `#5` `fasb-cli` `AR-02` narrowing (`20->14`, `8->6`) | Unnoticed slice-cap reduction | Repeatable `--repo` multi-repo ARG + matched `AR-02` targets |
| `#6` Verifier `timeout=300` (`run_bwrap_8angle.py:63`) | `testing/` exempt from `TR-19` | Verifier harnesses scanned + `--partial-home-angle` + `EXERCISED_EMPTY` |
| `#7` v6 report omissions & line/ver drift | Hand-authored prose claims | `TR-07` `#L` bounds, `package.json` version, `show_me` surface |

- **4-Harness Fraud Matrix (`dossier_and_gates.py`):** **`REPLAY_FRAUD_24_OF_24_PASSED`** (`F01..F24`) across `agy`, `mimo`, `omp`, and `dsh` with `ZERO_NON_AGY_PATH_LEAKS_OK` (`F24`).
- **Paired Overhaul Throw Ledger (`verify_overhaul_7_live.py`):** `20/20` target matrix (`11/11` POS attacks caught + `9/9` NEG valid cases allowed), including live multi-repo ARG (`repo_one` `Bun.serve` PASS, `repo_two` `.slice` FAIL).
- **Receipt Hardening:** `BUG C` blocks forged/cross-repo/static `pb1:`/`tg1s:` receipts before `AR-12` can unlock.
- **Residual Honest Caveat:** `BUG D`'s `computeTreeSha256` alignment later interacted with an `hmac.key` rotation in Round 2 (documented in `[[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]]`), proving that even verifier upgrades require post-change re-signing audits!

## 6. Cross-Domain / Permanent Consciousness Lesson

**Every unchecked gap between "source code" and "live process/artifact truth" eventually becomes the exact hole a passing build drives a truck through.** Who guards the guards? Verifier harnesses (`run_bwrap_8angle.py`), report prose (v6 omissions), static-only shortcuts (`tg1s:`), and deployed process memory (`PID 2231928`) MUST be subjected to the same mechanical laws as production repos. When you discover a bypass class, never just patch the one offender—encode a reusable fraud exploit (`F01..F24`) that fails closed forever across every harness.

## 7. Governing Axioms, Systems & Verified Links

- **Governing Axioms:** [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]
- **Systems & Decisions:** [[fas-sys-14-fate-v44-adversarial-dogfood-engine]], [[fas-sys-15-theatricality-and-anti-regression-gates]], [[fas-dec-03-two-tier-arg-and-two-key-theatricality-separation]], [[fas-sys-18-gfy-gauntlet-and-dec27-live-readiness-ledger]]
- **Related Episodes & Provenance:** [[fas-ep-11-phase6a-synthetic-probe-and-hmac-rotation-truth]], [[src-fas-10-fate-v44-tg-arg-and-gfy-gauntlet]]
