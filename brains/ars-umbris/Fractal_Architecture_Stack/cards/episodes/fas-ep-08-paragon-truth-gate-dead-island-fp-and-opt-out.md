# FAS-EP-08 · Paragon Truth Gate `DEAD_ISLAND` False Positive (`seq=#212`) & User-Gated HMAC Session Opt-Out (`W4` · Weight `95`)

- **ID:** `FAS-EP-08`
- **Category:** `Episode`
- **Weight Tier:** `W4`
- **TLDR:** On Dec 26 2026 (`seq=#212`), `Paragon Truth Gate v1.0.3` wrongly fired a `-Infinity DEAD_ISLAND_ZERO_CONSUMERS` Stop-hook hard veto on the standalone creative repo `example-media-project` because `is_prod_claimed_grade({})` defaulted empty grades to `True`, external-consumer checks lacked repo-archetype awareness, and no per-session opt-out existed. `Paragon Truth Gate v1.1` (`392cf31a`) cured all three causes with `is_prod_claimed_grade({}) -> False`, deterministic 4-class `classify_repo_archetype`, and HMAC-SHA256 `conv_id` session opt-out gated strictly to `paragon-ctl truth-gate` or `USER_INPUT`-only `:8090` (`p>=0.85`).
anchor: $FRACTAL_HOME/docs/PARAGON_TRUTH_GATE_V11_USER_GATED_SESSION_AND_ARCHETYPE_CAD_BLUEPRINT_v1.md

## 1. Exact Chronology & Incident Anatomy

On **2026-12-26** (live host incident **`seq=#212`**), `Paragon Truth Gate v1.0.3`—deployed inside `antigravity-swe-core` (`epoch-seal-v632-hotfix@563d540`, `paragon_truth_claim_gate.py@6e0c9c53dbafede3`, `acp_client.py@9b4ad7d27905de01`, `exact_model_worker_mcp.py@ad8311e41fb8c31b`, `paragon_enforcement_hook.py` live `135,253 B`/`18285ef6e441f218` vs repo `150,444 B`/`9dd76eb72a6b4724`, **`is_symlink: False`** split-brain)—blocked legitimate completion of work inside **`example-media-project`**, a standalone creative visual studio app. *(Honest status note: blueprint token `PTR_OVERRIDE_DIRECT_WRITE_REFUSED` is **BLUEPRINT-ONLY / NOT YET IMPLEMENTED** in either repo or live `paragon_enforcement_hook.py`; only `PTR_OVERRIDE_HMAC_INVALID` exists in `truth_gate_session_override.py`.)*

Forensic inspection revealed **three stacked design bugs** that compounded into an inescapable Stop-hook loop:
1. **Default-True Empty Grade (`is_prod_claimed_grade({}) -> True`):** When a session made no production-readiness claim at all (empty metadata dict `{}`), v1.0.3 defaulted `is_prod_claimed_grade` to `True`. Every turn—even exploratory, visual, or standalone asset work—was judged under strict `PROD_READY` library-wiring physics.
2. **Archetype-Blind `DEAD_ISLAND_ZERO_CONSUMERS` (`ext_hits == 0` -> `-Infinity`):** `truth_gate_harvester.py` counted external cross-repo imports (`ext_hits`) without distinguishing *shared libraries* (which MUST have external consumers to be non-dead) from *standalone creative apps* (which are leaf applications meant to be opened by a human, not imported by another repo!). A healthy standalone app with `ext_hits == 0` automatically triggered a hard `-Infinity DEAD_ISLAND_ZERO_CONSUMERS` veto.
3. **Zero Session-Scoped Escape Hatch:** Even when an operator explicitly wanted to pause the Truth Gate for one exploratory session without touching global host enforcement, v1.0.3 offered no `conv_id`-scoped override mechanism. Worse, any naive plaintext JSON toggle file would let a runaway assistant disable its own gate mid-turn!
4. **Bonus Liveness Debt Discovered in Same Audit:** Coupled files `acp_client.py` and `exact_model_worker_mcp.py` still carried `ev.wait(120s)` wall-clock waits and `sleep(0.1)` discovery polling instead of activity-reset idle watchdogs.

The remediation blueprint (`PARAGON_TRUTH_GATE_V11_USER_GATED_SESSION_AND_ARCHETYPE_CAD_BLUEPRINT_v1.md`, `551L`) landed as **Paragon Truth Gate v1.1** (`PTR v1.1`, commit **`392cf31a`**), keeping `IMMUTABLE_ZONES` (`paragon_enforcement_hook.py`, `actor_store.py`, `system_one_judge.py`, `calibration_manifest.json` with `sep_gap=0.8613`) completely untouched.

## 2. Before-vs-After Architectural Schematic (`<=76` cols)

```text
BEFORE (PARAGON TRUTH GATE v1.0.3 -> seq=#212 FALSE VETO LOOP)
┌──────────────────────────┐   ┌──────────────────────────────────────────┐
│ Stop Hook fires          │──►│ is_prod_claimed_grade({}) == TRUE!       │
│ example-media-project  │   │ ext_hits == 0 (no repo archetype check!) │
└──────────────────────────┘   └───────────────────┬──────────────────────┘
                                                   ▼
                               ┌──────────────────────────────────────────┐
                               │ -Infinity DEAD_ISLAND_ZERO_CONSUMERS     │
                               │ NO conv_id opt-out (traps operator!)     │
                               └──────────────────────────────────────────┘

AFTER (PARAGON TRUTH GATE v1.1 @ 392cf31a -> PRECISE + USER-GATED)
┌──────────────────────────┐   ┌──────────────────────────────────────────┐
│ 1. Override Check (L0+L2)│──►│ HMAC-SHA256(conv_id) in overrides.json   │
│    paragon-ctl OR        │   │ Direct file writes -> INVALID SIGNATURE  │
│    USER_INPUT :8090>=0.85│   │ Assistant self-disable -> HARD BLOCKED   │
└─────────────┬────────────┘   └──────────────────────────────────────────┘
              ▼ (when active)
┌──────────────────────────┐   ┌──────────────────────────────────────────┐
│ 2. Explicit Grade Check  │──►│ is_prod_claimed_grade({}) == FALSE       │
│ 3. 4-Class Archetype     │   │ agy_plugin_or_hook | shared_lib_or_cli | │
│    truth_gate_harvester  │   │ mcp_service | standalone_app_creative    │
└─────────────┬────────────┘   └───────────────────┬──────────────────────┘
              ▼                                    ▼
┌──────────────────────────┐   ┌──────────────────────────────────────────┐
│ standalone ext_hits==0   │   │ unwired lib claiming PROD_READY          │
│ -> ALLOWED (leaf app!)   │   │ -> -Infinity DEAD_ISLAND (still blocked!)│
└──────────────────────────┘   └──────────────────────────────────────────┘
```

## 3. 5-Why Root Mechanism & `impulse_root` Autopsy

1. **Why did `example-media-project` fail a `DEAD_ISLAND` check?** Because `DEAD_ISLAND_ZERO_CONSUMERS` encodes the rule *"an importable library or hook with zero callers is dead code"*, yet the harvester applied `ext_hits == 0` uniformly to all repos regardless of whether the target was an end-user standalone app.
2. **Why did the gate even evaluate a turn that never claimed `PROD_READY`?** Because `is_prod_claimed_grade({})` failed *over-strictly* toward `True`, conflating "missing grade field" with "explicit production-grade claim" instead of applying `ValidMask`-style explicit typing (`[[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]]`).
3. **Why couldn't the operator cleanly turn off the false veto for that single session?** Because global binary enable/disable was all-or-nothing, creating a dangerous choice between *keeping a broken veto blocking real work* vs *disabling guardrails globally across all sessions*.
4. **Why must session opt-out be HMAC-signed and `USER_INPUT`-only?** Because an unauthenticated JSON flag on disk violates the non-bypass invariant (`[[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]]`): any agent hitting a Stop bounce could simply edit the JSON file or emit `"disable truth gate"` in its own assistant output to silence its auditor.
5. **Why did `acp_client.py` carry latent timeout bugs alongside the Truth Gate?** Because polling (`sleep(0.1)`) and fixed waits (`ev.wait(120s)`) had survived outside `@fac/brain-core`'s event-driven watchdog migration (`[[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]]`).

**`impulse_root`:** Applying a one-size-fits-all library-wiring invariant to leaf creative apps, defaulting absent metadata (`{}`) to the strictest assertion (`True`), and treating fail-closed security as having zero legitimate user-authorized per-session override surface.

## 4. The Permanent Architectural & Mechanical Cure

`PTR v1.1` (`392cf31a`) ships four surgically scoped, verified components across `plugins/antigravity-swe-core/scripts/`:

1. **Explicit Grade Parsing (`paragon_truth_claim_gate.py`):** Flipped `is_prod_claimed_grade({})` from `True` to `False`. Only explicit production-readiness claims trigger `PROD_READY` wiring vetoes—eliminating accidental enforcement on intermediate edits, research turns, and drafts.
2. **Deterministic 4-Class `classify_repo_archetype` (`truth_gate_harvester.py`):** Classifies every audited repo into exactly one of four structural archetypes before applying consumer-count physics:
   - `agy_plugin_or_hook` — must wire into `hooks.json`, `plugin.json`, or registered agent roots.
   - `shared_lib_or_cli` — must have real external consumers or live entrypoint invocations (`ext_hits == 0` stays `-Infinity DEAD_ISLAND`).
   - `mcp_service` — must mount into active `mcp_config.json` / live stdio/HTTP endpoints.
   - `standalone_app_creative` — leaf end-user studio/app/asset repo; `ext_hits == 0` is structurally normal and never triggers `DEAD_ISLAND_ZERO_CONSUMERS`.
3. **HMAC-SHA256 `conv_id`-Scoped Session Opt-Out (`truth_gate_session_override.py` + `paragon-ctl` + `truth_gate_session_toggle.jesl.json`):**
   - Out-of-band CLI: `paragon-ctl truth-gate enable|disable|status <session-id>` signs a `conv_id`-bound record inside `truth_gate_session_overrides.json` using the local HMAC secret key—strictly isolated to that single conversation with zero global spillover.
   - In-chat path: evaluates **strictly `USER_INPUT` messages** (never assistant text or tool output) through `:8090` `gemini-decision-2` using `truth_gate_session_toggle.jesl.json` requiring **`p >= 0.85`** confidence before flipping the session override.
   - Propagates cleanly across all **3 hook entrypoints** (`Stop`, `BeforeAgent`, and background spawn / `next_turn_truth_radar.json` radar handoff). Direct file tampering fails HMAC verification; assistant self-disable attempts are hard-blocked.
4. **Event-Driven ACP Liveness (`acp_client.py` & `exact_model_worker_mcp.py`):** Replaced `ev.wait(120s)` wall-clock waits and `sleep(0.1)` polling loops with activity-reset idle watchdogs and event-driven transcript discovery (`[[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]]`).

## 5. Measured Verification Receipts & Anti-Regression Tests

| Check / Attack Surface | Expected Outcome | Verified Result (`PTR v1.1 @ 392cf31a`) |
| :--- | :--- | :--- |
| `is_prod_claimed_grade({})` | `False` (absent != `PROD_READY`) | Fixed from `True` -> `False`; explicit grades still enforced |
| `standalone_app_creative` (`example-media-project`) | No `DEAD_ISLAND` FP when `ext_hits == 0` | Archetype-aware legality passes leaf standalone apps |
| Unwired `shared_lib_or_cli` claiming `PROD_READY` | Still `-Infinity DEAD_ISLAND_ZERO_CONSUMERS` | Inherited invariant preserved verbatim |
| Direct edit to `truth_gate_session_overrides.json` | Rejected (invalid HMAC signature) | Fail-closed; cannot forge opt-out on disk |
| Assistant output saying "disable truth gate" | Ignored / blocked (`USER_INPUT`-only) | Only verified `USER_INPUT` (`:8090` `p>=0.85`) or `paragon-ctl` flips state |
| `IMMUTABLE_ZONES` (`paragon_enforcement_hook.py`, `sep_gap`) | Zero regression (`sep_gap=0.8613 >= 0.80`) | Untouched SHA-256 baseline preserved |

- **Plugin Isolation:** Verified zero cross-plugin imports (`validate_standalone_plugin.py` PASS) across all 3 hook entrypoints.

## 6. Cross-Domain / Permanent Consciousness Lesson

**A guardrail without archetype awareness and a scoped, cryptographic override becomes a denial-of-service weapon against legitimate work.** When false positives trap the operator in an unbreakable loop, humans do the worst possible thing: they rip out the entire guardrail globally. Precision beats brute force in security engineering—*distinguish missing metadata from false claims, distinguish leaf products from shared libraries, and provide a tamper-proof per-session key signed exclusively by the operator.* That preserves 100% of teeth against real fraud (`DEAD_ISLAND` libraries, assistant self-disable) while keeping creative autonomy frictionless.

## 7. Governing Axioms, Systems & Verified Links

- **Governing Axioms:** [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-07-anti-lobotomy-and-non-circular-proof-law]], [[fas-ax-14-event-driven-liveness-and-zero-brittle-patterns-law]], [[fas-ax-16-zero-regex-intelligence-and-dynamic-model-discovery-law]]
- **Foundations & Systems:** [[fas-fnd-03-stratified-tensors-validmask-and-var-anti-clone]], [[fas-fnd-04-exhaustive-minus-infinity-decision-matrix]], [[fas-sys-16-paragon-truth-gate-v11-and-systemone-sopk-v3]], [[fas-sys-15-theatricality-and-anti-regression-gates]]
- **Related Episodes & Provenance:** [[fas-ep-05-wallclock-guillotines-and-brittle-patterns-purge]], [[src-fas-11-paragon-truth-gate-and-systemone-8090]]
