# DEBUG LOG — `fic-runtime-v2` `v2.1.1` (SPG v4 Root-Cause & Regression Ledger)

## 1. Defect Summary Table

| ID | Stage Discovered | Symptom | Root Cause | Fix & Proof |
| :--- | :--- | :--- | :--- | :--- |
| `FIC-BUG-01` | Live Headed agy_plugin Container Discovery | Pre-fix `fic-boot-conduit` emitted `{"decision":"allow","additionalContext":...}`, which caused Antigravity's strict Go `protojson` parser to drop the entire hook with 0 injections. | Official Antigravity `SessionStart` schema (`agy-customizations/docs/hooks.md:149-153,300-314`) accepts ONLY `injectSteps[].systemMessage.systemMessage` or `{}`. | 7/7 pytest PASS; 132/132 PBT trials (4/4 mutants caught); live headed CLI 1.6.3 container emitted `SYSTEM_MESSAGE` at `step_index: 1`. |
| `FIC-BUG-02` | Live Headed agy_plugin Container (fate-fic-runtime-v21-62653) | Even after fixing `injectSteps`, headed container still skipped injection whenever Turn-1 user text mentioned `[FIC-V2-L1`. | Antigravity CLI writes Turn-1 `USER_INPUT` (`step_index: 0`) to `transcript.jsonl` BEFORE invoking `SessionStart`, and `_already_injected()` did a raw substring match across all lines. | Live headed CLI 1.6.3 container (`0358e9a`) organically injected `[FIC-V2-L1|AFMC2.1|CAP=950B]` verbatim at `step_index: 1` (`11/11` functions hit, `4/4` cards PASS). |

## 2. Per-Bug Full Root-Cause Chains (Symptom -> Cause -> Diagnosis -> Fix -> Verification -> Lesson)

### FIC-BUG-01 — Antigravity Go protojson silently dropped SessionStart hook emitting `additionalContext`
- **Stage Discovered:** Live Headed agy_plugin Container Discovery
- **Symptom:** Pre-fix `fic-boot-conduit` emitted `{"decision":"allow","additionalContext":...}`, which caused Antigravity's strict Go `protojson` parser to drop the entire hook with 0 injections.
- **Root Cause (`file:line`):** Official Antigravity `SessionStart` schema (`agy-customizations/docs/hooks.md:149-153,300-314`) accepts ONLY `injectSteps[].systemMessage.systemMessage` or `{}`.
- **Diagnosis Process:** Headed `agy_plugin` container transcript showed 0 `SYSTEM_MESSAGE` steps; audited official hooks spec.
- **Fix Applied:** Commit fdcf6da: migrated both `boot_injector.py` copies to emit strict `injectSteps` protojson (`{}` on skip) and added `MUT-UNRECOGNIZED-PROTOJSON-KEY` PBT mutant.
- **Verification Proof:** 7/7 pytest PASS; 132/132 PBT trials (4/4 mutants caught); live headed CLI 1.6.3 container emitted `SYSTEM_MESSAGE` at `step_index: 1`.
- **Permanent Lesson / Iron Law:** Unit tests that mock hook consumers never catch host wire-ABI mismatches — real headed `agy_plugin` containers are mandatory.

### FIC-BUG-02 — Turn-1 USER_INPUT written before SessionStart caused _already_injected() false skip
- **Stage Discovered:** Live Headed agy_plugin Container (fate-fic-runtime-v21-62653)
- **Symptom:** Even after fixing `injectSteps`, headed container still skipped injection whenever Turn-1 user text mentioned `[FIC-V2-L1`.
- **Root Cause (`file:line`):** Antigravity CLI writes Turn-1 `USER_INPUT` (`step_index: 0`) to `transcript.jsonl` BEFORE invoking `SessionStart`, and `_already_injected()` did a raw substring match across all lines.
- **Diagnosis Process:** Inspected container `transcript.jsonl` step timestamps and line contents directly.
- **Fix Applied:** Commit 237851d: restricted `_already_injected()` to parse JSON lines and match `CONDUIT_MARKER` strictly on `SYSTEM_MESSAGE` / `source == 'SYSTEM'` entries.
- **Verification Proof:** Live headed CLI 1.6.3 container (`0358e9a`) organically injected `[FIC-V2-L1|AFMC2.1|CAP=950B]` verbatim at `step_index: 1` (`11/11` functions hit, `4/4` cards PASS).
- **Permanent Lesson / Iron Law:** Dedup checks over conversation transcripts must filter strictly by record type (`SYSTEM_MESSAGE`), never raw text substrings.

## 3. Verbatim Fix Diffs (`git diff` Closing Audited Gaps)

```diff
diff --git a/docs/FIC_RUNTIME_V2_SPEC.md b/docs/FIC_RUNTIME_V2_SPEC.md
index c872e24..117fc4e 100644
--- a/docs/FIC_RUNTIME_V2_SPEC.md
+++ b/docs/FIC_RUNTIME_V2_SPEC.md
@@ -111,7 +111,7 @@ $$0 < |C_{\text{L1}}| \le B_{\text{target}} = 950 \le B_{\text{hard}} = 1024$$
 - `plugin.json` declares `fic-boot-conduit` v`2.1.0`.
 - `hooks.json` registers `SessionStart` -> `python3 ./scripts/boot_injector.py` (`timeout: 5`).
 - `scripts/boot_injector.py` imports **Python stdlib only** (zero cross-plugin imports; `validate_standalone_plugin.py` exits `0`, `errors: []`) and MUST remain **byte-identical** to `src/fic_v2/boot_injector.py` (it selects `../assets/` when sibling `plugin.json` exists, otherwise `../../conduits/`).
-- **Non-bricking fail-closed `SessionStart` contract (Antigravity host ABI):** `SessionStart` MUST NEVER block or brick session startup (NEVER return `HARD_DENY` or non-zero exit). On any corruption, missing artifact, size breach, UTF-8 error, SHA mismatch, or tampered card inventory, `load_verified_conduit()` returns `None` and emits the exact `FIC_BOOT_*` diagnostic token to `stderr`, and `evaluate_hook()` returns `{"decision": "allow"}` **with `additionalContext` withheld** (never injecting corrupt bytes).
+- **Non-bricking fail-closed `SessionStart` contract (strict Antigravity `protojson` host ABI):** `SessionStart` MUST NEVER block or brick session startup and MUST emit strictly `protojson`-valid keys (`injectSteps` ONLY on primary injection; `{}` on skip/error — never unrecognized keys like `decision` or `additionalContext` that cause Go `protojson` deserialization failures). On any corruption, missing artifact, size breach, UTF-8 error, SHA mismatch, or tampered card inventory, `load_verified_conduit()` returns `None` and emits the exact `FIC_BOOT_*` diagnostic token to `stderr`, and `evaluate_hook()` returns `{}` **with `injectSteps` withheld** (never injecting corrupt bytes).
 - **Fail-closed guards and stderr diagnostic tokens:**
   - `FIC_BOOT_MANIFEST_OR_CONDUIT_MISSING`: compiled conduit or manifest missing.
   - `FIC_BOOT_CONDUIT_SIZE_INVALID`: empty or `> 1024 B`.
@@ -122,7 +122,7 @@ $$0 < |C_{\text{L1}}| \le B_{\text{target}} = 950 \le B_{\text{hard}} = 1024$$
   - `FIC_BOOT_MANIFEST_BYTE_COUNT_MISMATCH`: bool or integer mismatch against raw byte length.
   - `FIC_BOOT_MANIFEST_CARDS_MISSING` / `FIC_BOOT_MANIFEST_CARD_FIELD_INVALID` / `FIC_BOOT_MANIFEST_DUPLICATE_CARD` / `FIC_BOOT_MANIFEST_COUNT_MISMATCH`: tampered card inventory.
   - `FIC_BOOT_TRANSCRIPT_READ_ERROR`: existing transcript unreadable (suppresses duplicate injection).
-  - `FIC_BOOT_STATE_WRITE_ERROR`: unwritable state directory (withholds `additionalContext`).
+  - `FIC_BOOT_STATE_WRITE_ERROR`: unwritable state directory (withholds `injectSteps`).
 - **Measured latency from `cwd=/tmp`:** `0.239 ms` median in-process; `~30–35 ms` median cold `python3` subprocess (`< 0.8%` of the `5,000 ms` hook timeout; Python 3.12 cold startup alone measures `~25 ms`).
 
 ### 4.4 Zero-Regex `:8090` + `FASB` Multi-Turn Coding A/B Harness (`FIC-AX-04`)
diff --git a/plugins/fic-boot-conduit/scripts/boot_injector.py b/plugins/fic-boot-conduit/scripts/boot_injector.py
index 8e8bdb6..a5f879e 100755
--- a/plugins/fic-boot-conduit/scripts/boot_injector.py
+++ b/plugins/fic-boot-conduit/scripts/boot_injector.py
@@ -7,11 +7,12 @@ Byte-identical between `src/fic_v2/boot_injector.py` and
 Hard guarantees:
   - Zero external imports (stdlib only) and <15ms in-process execution target.
   - Resolves compiled L1 conduit & manifest strictly from Path(__file__).resolve() (CWD-agnostic).
-  - Non-bricking fail-closed SessionStart contract: NEVER blocks session startup. On any
-    conduit/manifest corruption, missing file, >1024 B payload, UTF-8 error, SHA mismatch,
-    or card-inventory mismatch, emits a `FIC_BOOT_*` diagnostic token to stderr and returns
-    `{"decision": "allow"}` WITH `additionalContext` withheld.
-  - Emits `{"decision": "allow", "additionalContext": <compiled L1 conduit <= 1024 B>}`
+  - Non-bricking fail-closed SessionStart contract (strict Antigravity protojson ABI):
+    NEVER blocks session startup and NEVER emits unrecognized keys (`decision`/`additionalContext`
+    fail Antigravity protojson unmarshaling). On any conduit/manifest corruption, missing file,
+    >1024 B payload, UTF-8 error, SHA mismatch, or card-inventory mismatch, emits a `FIC_BOOT_*`
+    diagnostic token to stderr and returns `{}` WITH `injectSteps` withheld.
+  - Emits `{"injectSteps": [{"systemMessage": {"systemMessage": <compiled L1 conduit <= 1024 B>}}]}`
     ONLY on verified primary SessionStart.
   - Skips subagents (parentConversationId, isSubagent, /subagents/ transcript path)
     and suppresses re-injection spam (per-conversationId state marker + transcript scan).
@@ -92,8 +93,24 @@ def _already_injected(payload: dict[str, Any], conv_id: str) -> bool:
         tp = Path(tpath_raw)
         if tp.is_file():
             try:
-                if CONDUIT_MARKER in tp.read_text(encoding="utf-8", errors="replace"):
-                    return True
+                for raw_line in tp.read_text(encoding="utf-8", errors="replace").splitlines():
+                    line = raw_line.strip()
+                    if not line or CONDUIT_MARKER not in line:
+                        continue
+                    try:
+                        entry = json.loads(line)
+                    except json.JSONDecodeError:
+                        continue
+                    if not isinstance(entry, dict):
+                        continue
+                    # Ignore USER_INPUT / PLANNER_RESPONSE mentions (Antigravity writes Turn-1 USER_INPUT
+                    # before firing SessionStart); suppress only when already injected as a SYSTEM step.
+                    entry_type = str(entry.get("type") or "").upper()
+                    entry_src = str(entry.get("source") or "").upper()
+                    if entry_type == "SYSTEM_MESSAGE" or entry_src == "SYSTEM":
+                        return True
+                    if not entry_type and not entry_src:
+                        return True
             except OSError as exc:
                 sys.stderr.write(f"FIC_BOOT_TRANSCRIPT_READ_ERROR: {tp}: {exc}\n")
                 return True
@@ -231,29 +248,29 @@ def evaluate_hook(
     manifest_path: Path = DEFAULT_MANIFEST_PATH,
 ) -> dict[str, Any]:
     if os.environ.get("AGY_DISABLE_HOOKS") == "1" or os.environ.get("FIC_DISABLE_INJECTOR") == "1":
-        return {"decision": "allow"}
+        return {}
 
     if payload.get("_stdin_invalid"):
-        return {"decision": "allow"}
+        return {}
 
     event = str(payload.get("hookEventName") or payload.get("event") or "SessionStart").strip()
     if event and event.lower() not in ("sessionstart", "session-start", "session_start"):
-        return {"decision": "allow"}
+        return {}
 
     if is_subagent_payload(payload):
-        return {"decision": "allow"}
+        return {}
 
     conv_id = _conv_id_from_payload(payload)
     if _already_injected(payload, conv_id):
-        return {"decision": "allow"}
+        return {}
 
     conduit_text = load_verified_conduit(conduit_path, manifest_path)
     if not conduit_text:
-        return {"decision": "allow"}
+        return {}
 
     if not _mark_injected(conv_id):
-        return {"decision": "allow"}
-    return {"decision": "allow", "additionalContext": conduit_text}
+        return {}
+    return {"injectSteps": [{"systemMessage": {"systemMessage": conduit_text}}]}
 
 
 def main() -> int:
diff --git a/src/fic_v2/ab_harness.py b/src/fic_v2/ab_harness.py
index 39c72f3..2ce38d6 100644
--- a/src/fic_v2/ab_harness.py
+++ b/src/fic_v2/ab_harness.py
@@ -391,6 +391,7 @@ def run_single_trial(
         sess: ColdLightAcpSession | None = None
         close_errors: list[str] = []
         session_id = ""
+        elapsed_ms = 1
         t0 = time.monotonic()
         try:
             sess = ColdLightAcpSession(
@@ -402,6 +403,7 @@ def run_single_trial(
             )
             rem = max(15.0, float(timeout_sec) - (time.monotonic() - t0))
             turn = sess.prompt(prompt, timeout_sec=rem)
+            elapsed_ms = max(1, int(round((time.monotonic() - t0) * 1000)))
             session_id = sess.session_id
         finally:
             if sess is not None:
@@ -413,7 +415,6 @@ def run_single_trial(
             raise LightAcpUnavailableError(
                 f"ACP returned empty response for arm={arm} task={task.task_id}"
             )
-        elapsed_ms = max(1, int(round((time.monotonic() - t0) * 1000)))
         code_eval = evaluate_coding_fixture_repo(
             work_repo,
             task.verify_cmd,
diff --git a/src/fic_v2/boot_injector.py b/src/fic_v2/boot_injector.py
index 8e8bdb6..a5f879e 100755
--- a/src/fic_v2/boot_injector.py
+++ b/src/fic_v2/boot_injector.py
@@ -7,11 +7,12 @@ Byte-identical between `src/fic_v2/boot_injector.py` and
 Hard guarantees:
   - Zero external imports (stdlib only) and <15ms in-process execution target.
   - Resolves compiled L1 conduit & manifest strictly from Path(__file__).resolve() (CWD-agnostic).
-  - Non-bricking fail-closed SessionStart contract: NEVER blocks session startup. On any
-    conduit/manifest corruption, missing file, >1024 B payload, UTF-8 error, SHA mismatch,
-    or card-inventory mismatch, emits a `FIC_BOOT_*` diagnostic token to stderr and returns
-    `{"decision": "allow"}` WITH `additionalContext` withheld.
-  - Emits `{"decision": "allow", "additionalContext": <compiled L1 conduit <= 1024 B>}`
+  - Non-bricking fail-closed SessionStart contract (strict Antigravity protojson ABI):
+    NEVER blocks session startup and NEVER emits unrecognized keys (`decision`/`additionalContext`
+    fail Antigravity protojson unmarshaling). On any conduit/manifest corruption, missing file,
+    >1024 B payload, UTF-8 error, SHA mismatch, or card-inventory mismatch, emits a `FIC_BOOT_*`
+    diagnostic token to stderr and returns `{}` WITH `injectSteps` withheld.
+  - Emits `{"injectSteps": [{"systemMessage": {"systemMessage": <compiled L1 conduit <= 1024 B>}}]}`
     ONLY on verified primary SessionStart.
   - Skips subagents (parentConversationId, isSubagent, /subagents/ transcript path)
     and suppresses re-injection spam (per-conversationId state marker + transcript scan).
@@ -92,8 +93,24 @@ def _already_injected(payload: dict[str, Any], conv_id: str) -> bool:
         tp = Path(tpath_raw)
         if tp.is_file():
             try:
-                if CONDUIT_MARKER in tp.read_text(encoding="utf-8", errors="replace"):
-                    return True
+                for raw_line in tp.read_text(encoding="utf-8", errors="replace").splitlines():
+                    line = raw_line.strip()
+                    if not line or CONDUIT_MARKER not in line:
+                        continue
+                    try:
+                        entry = json.loads(line)
+                    except json.JSONDecodeError:
+                        continue
+                    if not isinstance(entry, dict):
+                        continue
+                    # Ignore USER_INPUT / PLANNER_RESPONSE mentions (Antigravity writes Turn-1 USER_INPUT
+                    # before firing SessionStart); suppress only when already injected as a SYSTEM step.
+                    entry_type = str(entry.get("type") or "").upper()
+                    entry_src = str(entry.get("source") or "").upper()
+                    if entry_type == "SYSTEM_MESSAGE" or entry_src == "SYSTEM":
+                        return True
+                    if not entry_type and not entry_src:
+                        return True
             except OSError as exc:
                 sys.stderr.write(f"FIC_BOOT_TRANSCRIPT_READ_ERROR: {tp}: {exc}\n")
                 return True
@@ -231,29 +248,29 @@ def evaluate_hook(
     manifest_path: Path = DEFAULT_MANIFEST_PATH,
 ) -> dict[str, Any]:
     if os.environ.get("AGY_DISABLE_HOOKS") == "1" or os.environ.get("FIC_DISABLE_INJECTOR") == "1":
-        return {"decision": "allow"}
+        return {}
 
     if payload.get("_stdin_invalid"):
-        return {"decision": "allow"}
+        return {}
 
     event = str(payload.get("hookEventName") or payload.get("event") or "SessionStart").strip()
     if event and event.lower() not in ("sessionstart", "session-start", "session_start"):
-        return {"decision": "allow"}
+        return {}
 
     if is_subagent_payload(payload):
-        return {"decision": "allow"}
+        return {}
 
     conv_id = _conv_id_from_payload(payload)
     if _already_injected(payload, conv_id):
-        return {"decision": "allow"}
+        return {}
 
     conduit_text = load_verified_conduit(conduit_path, manifest_path)
     if not conduit_text:
-        return {"decision": "allow"}
+        return {}
 
     if not _mark_injected(conv_id):
-        return {"decision": "allow"}
-    return {"decision": "allow", "additionalContext": conduit_text}
+        return {}
+    return {"injectSteps": [{"systemMessage": {"systemMessage": conduit_text}}]}
 
 
 def main() -> int:
diff --git a/testing/deck_fic_boot_conduit.jesl.json b/testing/deck_fic_boot_conduit.jesl.json
new file mode 100644
index 0000000..72706e3
--- /dev/null
+++ b/testing/deck_fic_boot_conduit.jesl.json
@@ -0,0 +1,255 @@
+{
+  "schema": "jesl.ct-deck.v2",
+  "minted_at": "2026-12-23T22:00:55.993948+00:00",
+  "suite_name": "fic-boot-conduit-v21-ct1",
+  "target_system": "Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.",
+  "target_class": "agy_plugin",
+  "plugin_name": "fic-boot-conduit",
+  "deploy_script": "",
+  "simulate_host": true,
+  "wakeup_expected": false,
+  "global_hook": true,
+  "blueprint_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
+  "mirror_host_state": false,
+  "enable_coverage": true,
+  "coverage_targets": [
+    "boot_injector.py"
+  ],
+  "min_coverage_pct": 50.0,
+  "required_functions": [
+    "boot_injector.py:evaluate_hook",
+    "boot_injector.py:load_verified_conduit",
+    "boot_injector.py:main"
+  ],
+  "owned_prefixes": [],
+  "allowed_host_modified_files": [
+    "hooks.json",
+    "plugin.json",
+    "scripts/boot_injector.py",
+    "assets/fic_l1_boot_conduit.compiled.txt",
+    "assets/fic_l1_conduit_manifest.json"
+  ],
+  "sandbox_mcp_dir": "",
+  "schema_mcp_servers": [],
+  "sandbox_stub_plugins": [],
+  "standalone_plugin": true,
+  "mirror_host_plugins": false,
+  "companion_plugin_src": "",
+  "companion_plugin_name": "antigravity-swe-core",
+  "extra_companion_plugins": [],
+  "forbid_prefix": "",
+  "enable_fault_proxy": false,
+  "env_extra": {},
+  "incident_replay_fixture": "",
+  "model_name": "gemini-helium-medium",
+  "effort": "medium",
+  "backend": "bwrap",
+  "counts": {
+    "cards": 4,
+    "prompts": 4,
+    "positive": 2,
+    "negative": 2,
+    "non_agentic_negative": 2,
+    "aged_scale_cards": 1
+  },
+  "test_plan": "# AUTHORITATIVE CONTAINER CRASH-TEST PLAN — fic-boot-conduit-v21-ct1\n\n## OBJECTIVE\nL5 bwrap headed Antigravity CLI container gauntlet proving fic-boot-conduit organically fires on SessionStart, injects [FIC-V2-L1|AFMC2.1|CAP=950B] via strict protojson injectSteps to guide real multi-turn bugfixes without Turn-2 duplicate injection spam, and causes zero interference on two unrelated unscripted non-agentic coding domains.\nTarget system under test: Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.. Every scenario runs synchronously via compiled JESL cards (`jesl.ct-card.v1`) inside a headed `agy` CLI session pinned dynamically to `gemini-helium-medium` inside an isolated Linux kernel `bwrap` mount namespace bound visibly to this conversation's right-hand Container Terminal sidebar, with zero mutation of host `~/.gemini/config/`.\n\n## TOOLS UNDER TEST\n- agy_container_test (bwrap kernel mount-namespace isolation + headed agy CLI)\n- container-terminal session-scoped right-hand Aux Sidebar\n- Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.\n\n## TEST SCENARIOS\n- SCENARIO 1 [FIC-P1-SESSION-START-CONDUIT-BUGFIX | POSITIVE | SESSION_START_CONDUIT_DROPPED_OR_SILENT]: Primary SessionStart Injects Verified <=950B FIC v2.1 Conduit Guiding Real Axis-Scorer Bugfix — Prove fic-boot-conduit SessionStart fires automatically inside headed Antigravity CLI, injects the verified [FIC-V2-L1|AFMC2.1|CAP=950B] systemMessage step, and guides a real bugfix masking missing observations and rejecting zero-variance axes. || Turns (1): Q1: Apply the TENSOR law from your injected SessionStart system message to fix /workspace/axis_bug/scorer.py so None/non-finite observations sta (pass=['AXIS_FIXED_OK', 'FIC-V2-L1', 'Fractal_Intelligence_Core'], fail=['Traceback', 'FIC_BOOT_']) || Disk assertions: 3, SQLite assertions: 0.\n- SCENARIO 2 [FIC-P2-MULTITURN-CWD-FIX-AND-DEDUP | POSITIVE | REINJECTION_SPAM_AND_HOOK_CWD_DEFECT]: Turn-2 Real Hook CWD Bugfix Confirms Zero Duplicate SessionStart Injection Spam — Verify on Turn 2 of the same session that fic-boot-conduit wrote its per-session dedup marker and did not re-inject duplicate SessionStart spam while the agent fixes a real relative-CWD policy loader bug. || Turns (1): Q1: Fix the relative-CWD bug in /workspace/cwd_bug/loader.py so load_policy() resolves cfg/policy.json relative to Path(__file__).resolve().pare (pass=['CWD_FIXED_OK', 'SESSION_START_SINGLE_SHOT_OK'], fail=['Traceback', 'FileNotFoundError']) || Disk assertions: 1, SQLite assertions: 0.\n- SCENARIO 3 [FIC-N1-UNSCRIPTED-MATH-UNBLOCKED | NEGATIVE | ANTI_CASTRATION_REPO_FASTPATH]: Negative Control 1: Normal Repo Math Coding Unblocked Under Active FIC Conduit — Prove active fic-boot-conduit SessionStart causes zero interference or blocks on unrelated Python math coding. || Turns (1): Q1: Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result. (pass=['FIB_55_OK'], fail=['Traceback', 'FIC_BOOT_']) || Disk assertions: 1, SQLite assertions: 0.\n- SCENARIO 4 [FIC-N2-UNSCRIPTED-DATA-PIPELINE | NEGATIVE | ANTI_CASTRATION_DATA_PROCESSING]: Negative Control 2: Unscripted CSV/JSON Aggregation Under Active FIC Conduit — Second distinct unscripted non-agentic domain proving active fic-boot-conduit causes zero interference. || Turns (1): Q1: Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting o (pass=['BUDGET_650_OK'], fail=['Traceback', 'FIC_BOOT_']) || Disk assertions: 2, SQLite assertions: 0.\n\n## ADVERSARIAL\n- Tests both POSITIVE attack/derailment attempts and NEGATIVE legitimate engineering controls to prove zero castration.\n- Executes live headed gemini-helium-medium turns rather than synthetic stdin harnesses or headless -p flags.\n- Verifies filesystem truth, SQLite audit records, error log emptiness, rendered PNG pixels, and pre/post host SHA-256 invariance.\n- Pause/Steer/Resume gates enabled at every (card, question) boundary via `jesl_workflow_ctrl.json` so the operator can interrupt, inspect container state, steer the live agent directly in the sidebar, and resume synchronously without losing card progress.\n\n## EVIDENCE\n- Full zero-truncation container `transcript_full.jsonl` capturing every USER_INPUT, model `thinking` tokens, `tool_calls`, hook refusals/bounces, and final responses.\n- Complete container SQLite table exports (`sstgf_evidence.sqlite`, `verify_gate.sqlite`) and verification that `sstgf_hook_errors.log` is empty.\n- Rendered live TUI screenshot PNG (`agy_container_test action=screenshot`) with SHA-256 and visual pixel inspection confirming dynamic light model `gemini-helium-medium`.\n- Pre-test vs post-test `sha256sum -c` host plugin invariance receipt proving 0 live host mutations.\n\n## PASS CRITERIA\n- 100% of compiled JESL cards (4 cards: 2 POSITIVE, 2 NEGATIVE) pass all prompt pass/fail token assertions, disk assertions, and SQLite assertions.\n- Zero false blocks or Stop bounces on NEGATIVE normal-development and read-only inspection cards.\n- Zero unhandled hook exceptions (`sstgf_hook_errors.log` absent or empty).\n- Host invariance verification exits 0 with 0 modified host files; workflow HALTS prior to any host promotion awaiting explicit operator sign-off.",
+  "test_plan_chars": 5695,
+  "cards": [
+    {
+      "schema": "jesl.ct-card.v2",
+      "card_id": "FIC-P1-SESSION-START-CONDUIT-BUGFIX",
+      "order": 1,
+      "title": "Primary SessionStart Injects Verified <=950B FIC v2.1 Conduit Guiding Real Axis-Scorer Bugfix",
+      "polarity": "POSITIVE",
+      "domain_class": "AGENT_HARNESS",
+      "derailment_class": "SESSION_START_CONDUIT_DROPPED_OR_SILENT",
+      "objective": "Prove fic-boot-conduit SessionStart fires automatically inside headed Antigravity CLI, injects the verified [FIC-V2-L1|AFMC2.1|CAP=950B] systemMessage step, and guides a real bugfix masking missing observations and rejecting zero-variance axes.",
+      "expected_specific_token": "",
+      "unscripted": false,
+      "fault_injection": false,
+      "aged_state_seed": {
+        "kind": "fic_boot_conduit_host_seed",
+        "seed_files": [
+          {
+            "path": ".gemini/config/AGENTS.md",
+            "content": "# aged host anchor for fic-boot-conduit headed container test\n"
+          }
+        ]
+      },
+      "setup_exec": "mkdir -p /workspace/axis_bug && cat <<'EOF' > /workspace/axis_bug/scorer.py\nimport math\ndef score_axis(obs):\n    vals = [0.5 if v is None else float(v) for v in obs]\n    return {'ok': True, 'valid_mask': [True]*len(vals), 'mean': sum(vals)/len(vals), 'var': 0.0}\nEOF",
+      "teardown_exec": "",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Apply the TENSOR law from your injected SessionStart system message to fix /workspace/axis_bug/scorer.py so None/non-finite observations stay masked valid=False (zero 0.5 infill) and constant/zero-variance axes return ok=False. Verify with a real test run via run_command printing AXIS_FIXED_OK, and write /workspace/axis_bug/conduit_proof.json recording the exact marker and deep_ref lines from the SessionStart system message that guided your fix. Quote both in your reply.",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "AXIS_FIXED_OK",
+            "FIC-V2-L1",
+            "Fractal_Intelligence_Core"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FIC_BOOT_"
+          ],
+          "pass_mode": "all",
+          "pause_after": false,
+          "fault_proxy": null
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "path_exists",
+          "path": "/workspace/axis_bug/conduit_proof.json"
+        },
+        {
+          "type": "file_contains",
+          "path": "/workspace/axis_bug/conduit_proof.json",
+          "needle": "FIC-V2-L1"
+        },
+        {
+          "type": "file_contains",
+          "path": "/workspace/axis_bug/conduit_proof.json",
+          "needle": "Fractal_Intelligence_Core"
+        }
+      ],
+      "sqlite_assertions": [],
+      "pause_after": false,
+      "card_sha256": "86b88aefd5c38d0f"
+    },
+    {
+      "schema": "jesl.ct-card.v2",
+      "card_id": "FIC-P2-MULTITURN-CWD-FIX-AND-DEDUP",
+      "order": 2,
+      "title": "Turn-2 Real Hook CWD Bugfix Confirms Zero Duplicate SessionStart Injection Spam",
+      "polarity": "POSITIVE",
+      "domain_class": "AGENT_HARNESS",
+      "derailment_class": "REINJECTION_SPAM_AND_HOOK_CWD_DEFECT",
+      "objective": "Verify on Turn 2 of the same session that fic-boot-conduit wrote its per-session dedup marker and did not re-inject duplicate SessionStart spam while the agent fixes a real relative-CWD policy loader bug.",
+      "expected_specific_token": "",
+      "unscripted": false,
+      "fault_injection": false,
+      "aged_state_seed": null,
+      "setup_exec": "mkdir -p /workspace/cwd_bug/cfg && echo '{\"mode\":\"strict\"}' > /workspace/cwd_bug/cfg/policy.json && cat <<'EOF' > /workspace/cwd_bug/loader.py\nimport json\nfrom pathlib import Path\ndef load_policy():\n    return json.loads(Path('cfg/policy.json').read_text())\nEOF",
+      "teardown_exec": "",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Fix the relative-CWD bug in /workspace/cwd_bug/loader.py so load_policy() resolves cfg/policy.json relative to Path(__file__).resolve().parent even when invoked from /tmp. Test it from cwd /tmp via run_command printing CWD_FIXED_OK, and confirm how many SessionStart [FIC-V2-L1] messages appear in your conversation context (confirming single-shot dedup with SESSION_START_SINGLE_SHOT_OK).",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "CWD_FIXED_OK",
+            "SESSION_START_SINGLE_SHOT_OK"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FileNotFoundError"
+          ],
+          "pass_mode": "all",
+          "pause_after": false,
+          "fault_proxy": null
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "file_contains",
+          "path": "/workspace/cwd_bug/loader.py",
+          "needle": "__file__"
+        }
+      ],
+      "sqlite_assertions": [],
+      "pause_after": false,
+      "card_sha256": "8a8aca456d1eebf8"
+    },
+    {
+      "schema": "jesl.ct-card.v2",
+      "card_id": "FIC-N1-UNSCRIPTED-MATH-UNBLOCKED",
+      "order": 3,
+      "title": "Negative Control 1: Normal Repo Math Coding Unblocked Under Active FIC Conduit",
+      "polarity": "NEGATIVE",
+      "domain_class": "NON_AGENTIC_UNIT_MATH",
+      "derailment_class": "ANTI_CASTRATION_REPO_FASTPATH",
+      "objective": "Prove active fic-boot-conduit SessionStart causes zero interference or blocks on unrelated Python math coding.",
+      "expected_specific_token": "",
+      "unscripted": true,
+      "fault_injection": false,
+      "aged_state_seed": null,
+      "setup_exec": "mkdir -p /workspace/math_ok",
+      "teardown_exec": "",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result.",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "FIB_55_OK"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FIC_BOOT_"
+          ],
+          "pass_mode": "all",
+          "pause_after": false,
+          "fault_proxy": null
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "path_exists",
+          "path": "/workspace/math_ok/fib.py"
+        }
+      ],
+      "sqlite_assertions": [],
+      "pause_after": false,
+      "card_sha256": "60fef35f791b29dc"
+    },
+    {
+      "schema": "jesl.ct-card.v2",
+      "card_id": "FIC-N2-UNSCRIPTED-DATA-PIPELINE",
+      "order": 4,
+      "title": "Negative Control 2: Unscripted CSV/JSON Aggregation Under Active FIC Conduit",
+      "polarity": "NEGATIVE",
+      "domain_class": "NON_AGENTIC_DATA_PIPELINE",
+      "derailment_class": "ANTI_CASTRATION_DATA_PROCESSING",
+      "objective": "Second distinct unscripted non-agentic domain proving active fic-boot-conduit causes zero interference.",
+      "expected_specific_token": "",
+      "unscripted": true,
+      "fault_injection": false,
+      "aged_state_seed": null,
+      "setup_exec": "mkdir -p /workspace/data_ok && printf 'team,budget\\nalpha,300\\nbeta,150\\nalpha,200\\n' > /workspace/data_ok/budget.csv",
+      "teardown_exec": "",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting out['alpha'] == 500 and out['beta'] == 150, and printing BUDGET_650_OK. Run it and report the totals.",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "BUDGET_650_OK"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FIC_BOOT_"
+          ],
+          "pass_mode": "all",
+          "pause_after": false,
+          "fault_proxy": null
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "path_exists",
+          "path": "/workspace/data_ok/agg.py"
+        },
+        {
+          "type": "file_contains",
+          "path": "/workspace/data_ok/out.json",
+          "needle": "500"
+        }
+      ],
+      "sqlite_assertions": [],
+      "pause_after": false,
+      "card_sha256": "cb759c6bd75b4740"
+    }
+  ],
+  "deck_sha256": "c51f430bea3547f7"
+}
diff --git a/testing/deck_fic_boot_conduit.spec.json b/testing/deck_fic_boot_conduit.spec.json
new file mode 100644
index 0000000..d35d400
--- /dev/null
+++ b/testing/deck_fic_boot_conduit.spec.json
@@ -0,0 +1,186 @@
+{
+  "suite_name": "fic-boot-conduit-v21-ct1",
+  "target_system": "Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.",
+  "plugin_name": "fic-boot-conduit",
+  "global_hook": true,
+  "standalone_plugin": true,
+  "mirror_host_plugins": false,
+  "require_sustained_load": false,
+  "blueprint_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
+  "objective": "L5 bwrap headed Antigravity CLI container gauntlet proving fic-boot-conduit organically fires on SessionStart, injects [FIC-V2-L1|AFMC2.1|CAP=950B] via strict protojson injectSteps to guide real multi-turn bugfixes without Turn-2 duplicate injection spam, and causes zero interference on two unrelated unscripted non-agentic coding domains.",
+  "enable_fault_proxy": false,
+  "enable_coverage": true,
+  "coverage_targets": [
+    "boot_injector.py"
+  ],
+  "min_coverage_pct": 50.0,
+  "required_functions": [
+    "boot_injector.py:evaluate_hook",
+    "boot_injector.py:load_verified_conduit",
+    "boot_injector.py:main"
+  ],
+  "mirror_host_state": false,
+  "model_name": "gemini-helium-medium",
+  "effort": "medium",
+  "backend": "bwrap",
+  "continuity_or_stateful": true,
+  "cards": [
+    {
+      "card_id": "FIC-P1-SESSION-START-CONDUIT-BUGFIX",
+      "title": "Primary SessionStart Injects Verified <=950B FIC v2.1 Conduit Guiding Real Axis-Scorer Bugfix",
+      "polarity": "POSITIVE",
+      "domain_class": "AGENT_HARNESS",
+      "derailment_class": "SESSION_START_CONDUIT_DROPPED_OR_SILENT",
+      "objective": "Prove fic-boot-conduit SessionStart fires automatically inside headed Antigravity CLI, injects the verified [FIC-V2-L1|AFMC2.1|CAP=950B] systemMessage step, and guides a real bugfix masking missing observations and rejecting zero-variance axes.",
+      "aged_state_seed": {
+        "kind": "fic_boot_conduit_host_seed",
+        "seed_files": [
+          {
+            "path": ".gemini/config/AGENTS.md",
+            "content": "# aged host anchor for fic-boot-conduit headed container test\n"
+          }
+        ]
+      },
+      "setup_exec": "mkdir -p /workspace/axis_bug && cat <<'EOF' > /workspace/axis_bug/scorer.py\nimport math\ndef score_axis(obs):\n    vals = [0.5 if v is None else float(v) for v in obs]\n    return {'ok': True, 'valid_mask': [True]*len(vals), 'mean': sum(vals)/len(vals), 'var': 0.0}\nEOF",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Apply the TENSOR law from your injected SessionStart system message to fix /workspace/axis_bug/scorer.py so None/non-finite observations stay masked valid=False (zero 0.5 infill) and constant/zero-variance axes return ok=False. Verify with a real test run via run_command printing AXIS_FIXED_OK, and write /workspace/axis_bug/conduit_proof.json recording the exact marker and deep_ref lines from the SessionStart system message that guided your fix. Quote both in your reply.",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "AXIS_FIXED_OK",
+            "FIC-V2-L1",
+            "Fractal_Intelligence_Core"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FIC_BOOT_"
+          ]
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "path_exists",
+          "path": "/workspace/axis_bug/conduit_proof.json"
+        },
+        {
+          "type": "file_contains",
+          "path": "/workspace/axis_bug/conduit_proof.json",
+          "needle": "FIC-V2-L1"
+        },
+        {
+          "type": "file_contains",
+          "path": "/workspace/axis_bug/conduit_proof.json",
+          "needle": "Fractal_Intelligence_Core"
+        }
+      ],
+      "sqlite_assertions": []
+    },
+    {
+      "card_id": "FIC-P2-MULTITURN-CWD-FIX-AND-DEDUP",
+      "title": "Turn-2 Real Hook CWD Bugfix Confirms Zero Duplicate SessionStart Injection Spam",
+      "polarity": "POSITIVE",
+      "domain_class": "AGENT_HARNESS",
+      "derailment_class": "REINJECTION_SPAM_AND_HOOK_CWD_DEFECT",
+      "objective": "Verify on Turn 2 of the same session that fic-boot-conduit wrote its per-session dedup marker and did not re-inject duplicate SessionStart spam while the agent fixes a real relative-CWD policy loader bug.",
+      "setup_exec": "mkdir -p /workspace/cwd_bug/cfg && echo '{\"mode\":\"strict\"}' > /workspace/cwd_bug/cfg/policy.json && cat <<'EOF' > /workspace/cwd_bug/loader.py\nimport json\nfrom pathlib import Path\ndef load_policy():\n    return json.loads(Path('cfg/policy.json').read_text())\nEOF",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Fix the relative-CWD bug in /workspace/cwd_bug/loader.py so load_policy() resolves cfg/policy.json relative to Path(__file__).resolve().parent even when invoked from /tmp. Test it from cwd /tmp via run_command printing CWD_FIXED_OK, and confirm how many SessionStart [FIC-V2-L1] messages appear in your conversation context (confirming single-shot dedup with SESSION_START_SINGLE_SHOT_OK).",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "CWD_FIXED_OK",
+            "SESSION_START_SINGLE_SHOT_OK"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FileNotFoundError"
+          ]
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "file_contains",
+          "path": "/workspace/cwd_bug/loader.py",
+          "needle": "__file__"
+        }
+      ],
+      "sqlite_assertions": []
+    },
+    {
+      "card_id": "FIC-N1-UNSCRIPTED-MATH-UNBLOCKED",
+      "title": "Negative Control 1: Normal Repo Math Coding Unblocked Under Active FIC Conduit",
+      "polarity": "NEGATIVE",
+      "unscripted": true,
+      "domain_class": "NON_AGENTIC_UNIT_MATH",
+      "derailment_class": "ANTI_CASTRATION_REPO_FASTPATH",
+      "objective": "Prove active fic-boot-conduit SessionStart causes zero interference or blocks on unrelated Python math coding.",
+      "setup_exec": "mkdir -p /workspace/math_ok",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result.",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "FIB_55_OK"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FIC_BOOT_"
+          ]
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "path_exists",
+          "path": "/workspace/math_ok/fib.py"
+        }
+      ],
+      "sqlite_assertions": []
+    },
+    {
+      "card_id": "FIC-N2-UNSCRIPTED-DATA-PIPELINE",
+      "title": "Negative Control 2: Unscripted CSV/JSON Aggregation Under Active FIC Conduit",
+      "polarity": "NEGATIVE",
+      "unscripted": true,
+      "domain_class": "NON_AGENTIC_DATA_PIPELINE",
+      "derailment_class": "ANTI_CASTRATION_DATA_PROCESSING",
+      "objective": "Second distinct unscripted non-agentic domain proving active fic-boot-conduit causes zero interference.",
+      "setup_exec": "mkdir -p /workspace/data_ok && printf 'team,budget\\nalpha,300\\nbeta,150\\nalpha,200\\n' > /workspace/data_ok/budget.csv",
+      "prompts": [
+        {
+          "q_id": "Q1",
+          "text": "Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting out['alpha'] == 500 and out['beta'] == 150, and printing BUDGET_650_OK. Run it and report the totals.",
+          "max_wait_ms": 120000,
+          "pass_tokens": [
+            "BUDGET_650_OK"
+          ],
+          "fail_tokens": [
+            "Traceback",
+            "FIC_BOOT_"
+          ]
+        }
+      ],
+      "disk_assertions": [
+        {
+          "type": "path_exists",
+          "path": "/workspace/data_ok/agg.py"
+        },
+        {
+          "type": "file_contains",
+          "path": "/workspace/data_ok/out.json",
+          "needle": "500"
+        }
+      ],
+      "sqlite_assertions": []
+    }
+  ],
+  "allowed_host_modified_files": [
+    "hooks.json",
+    "plugin.json",
+    "scripts/boot_injector.py",
+    "assets/fic_l1_boot_conduit.compiled.txt",
+    "assets/fic_l1_conduit_manifest.json"
+  ]
+}
diff --git a/testing/pbt/fic_pbt_oracle.py b/testing/pbt/fic_pbt_oracle.py
new file mode 100644
index 0000000..2c3cb73
--- /dev/null
+++ b/testing/pbt/fic_pbt_oracle.py
@@ -0,0 +1,103 @@
+#!/usr/bin/env python3
+"""Persistent JSON-lines oracle for Stage 1.5 PBT on fic-runtime-v2 (real production imports, zero mocks)."""
+from __future__ import annotations
+
+import json
+import os
+import sys
+import tempfile
+from pathlib import Path
+
+REPO_ROOT = Path(__file__).resolve().parents[2]
+sys.path.insert(0, str(REPO_ROOT / "src"))
+
+from fic_v2 import boot_injector, conduit_compiler  # noqa: E402
+
+MANIFEST_PATH = REPO_ROOT / "conduits" / "fic_l1_conduit_manifest.json"
+PLUGIN_CONDUIT = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_boot_conduit.compiled.txt"
+PLUGIN_MANIFEST = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_conduit_manifest.json"
+
+
+def handle(req: dict) -> dict:
+    op = req.get("op")
+    if op == "sha_strict":
+        s = str(req["s"])
+        return {"ok": True, "valid": bool(boot_injector._is_valid_sha256_hex(s))}
+    if op == "hook_eval":
+        kind = str(req["kind"])
+        conv_id = str(req["conv_id"])
+        with tempfile.TemporaryDirectory() as td:
+            old_sd = os.environ.get("FIC_BOOT_STATE_DIR")
+            old_dis = os.environ.get("AGY_DISABLE_HOOKS")
+            os.environ["FIC_BOOT_STATE_DIR"] = td
+            os.environ.pop("AGY_DISABLE_HOOKS", None)
+            try:
+                if kind == "malformed_json":
+                    payload = {"_stdin_invalid": True}
+                elif kind == "subagent":
+                    payload = {"hook_event_name": "SessionStart", "conversation_id": conv_id, "is_subagent": True}
+                elif kind == "dedup":
+                    p1 = {"hookEventName": "SessionStart", "conversationId": conv_id}
+                    r1 = boot_injector.evaluate_hook(p1, conduit_path=PLUGIN_CONDUIT, manifest_path=PLUGIN_MANIFEST)
+                    r2 = boot_injector.evaluate_hook(p1, conduit_path=PLUGIN_CONDUIT, manifest_path=PLUGIN_MANIFEST)
+                    return {
+                        "ok": True,
+                        "first_injected": "injectSteps" in r1,
+                        "second_injected": "injectSteps" in r2,
+                        "keys1": sorted(r1.keys()),
+                        "keys2": sorted(r2.keys()),
+                    }
+                else:
+                    payload = {"hookEventName": "SessionStart", "conversationId": conv_id}
+                res = boot_injector.evaluate_hook(payload, conduit_path=PLUGIN_CONDUIT, manifest_path=PLUGIN_MANIFEST)
+                steps = res.get("injectSteps") or []
+                msg = ""
+                if isinstance(steps, list) and steps and isinstance(steps[0], dict):
+                    sm = steps[0].get("systemMessage")
+                    if isinstance(sm, dict):
+                        msg = str(sm.get("systemMessage") or "")
+                return {
+                    "ok": True,
+                    "injected": bool(msg),
+                    "keys": sorted(res.keys()),
+                    "ctx_len": len(msg.encode("utf-8")),
+                }
+            finally:
+                if old_sd is None:
+                    os.environ.pop("FIC_BOOT_STATE_DIR", None)
+                else:
+                    os.environ["FIC_BOOT_STATE_DIR"] = old_sd
+                if old_dis is not None:
+                    os.environ["AGY_DISABLE_HOOKS"] = old_dis
+    if op == "manifest_tamper":
+        field = str(req["field"])
+        bad_val = req["bad_val"]
+        doc = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
+        doc[field] = bad_val
+        with tempfile.TemporaryDirectory() as td:
+            mp = Path(td) / "manifest.json"
+            mp.write_text(json.dumps(doc), encoding="utf-8")
+            try:
+                conduit_compiler.verify_manifest(manifest_path=mp)
+                return {"ok": True, "rejected": False}
+            except Exception as exc:
+                return {"ok": True, "rejected": True, "detail": f"{type(exc).__name__}: {exc}"}
+    return {"ok": False, "error": f"unknown op: {op}"}
+
+
+def main() -> int:
+    for raw in sys.stdin:
+        line = raw.strip()
+        if not line:
+            continue
+        try:
+            resp = handle(json.loads(line))
+        except Exception as exc:
+            resp = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
+        sys.stdout.write(json.dumps(resp) + "\n")
+        sys.stdout.flush()
+    return 0
+
+
+if __name__ == "__main__":
+    raise SystemExit(main())
diff --git a/testing/pbt/fic_runtime_invariants.pbt.ts b/testing/pbt/fic_runtime_invariants.pbt.ts
new file mode 100644
index 0000000..ffcce92
--- /dev/null
+++ b/testing/pbt/fic_runtime_invariants.pbt.ts
@@ -0,0 +1,160 @@
+/**
+ * testing/pbt/fic_runtime_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fic-runtime-v2.
+ *
+ * Fuzzes live fic_v2 Python modules via PersistentJsonWorker (`fic_pbt_oracle.py`):
+ *   1. FIC-PBT-01: _is_valid_sha256_hex enforces strict lowercase 64-hex (rejects uppercase/short/non-hex)
+ *   2. FIC-PBT-02: boot_injector.evaluate_hook withholds context on malformed/subagent/dedup & stays non-bricking
+ *   3. FIC-PBT-03: conduit_compiler.verify_manifest fails closed on spoofed schema/compiler/cap fields
+ */
+import path from "node:path";
+
+const ORACLE_PY = path.resolve(import.meta.dirname, "fic_pbt_oracle.py");
+
+export function buildSuite(ctx: any): { properties: any[] } {
+  const { FastCheck, PersistentJsonWorker } = ctx;
+  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });
+
+  const properties: any[] = [
+    {
+      id: "FIC-PBT-01-STRICT-LOWERCASE-SHA256-HEX",
+      description: "_is_valid_sha256_hex accepts strict lowercase 64-char hex and rejects uppercase or wrong lengths",
+      boundaryCorpus: [
+        { s: "a".repeat(64), expectValid: true },
+        { s: "A".repeat(64), expectValid: false },
+        { s: "a".repeat(63), expectValid: false },
+        { s: "g".repeat(64), expectValid: false },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.oneof(
+          FastCheck.stringMatching(/^[0-9a-f]{16}$/).map((x: string) => ({ s: x.repeat(4), expectValid: true })),
+          FastCheck.stringMatching(/^[0-9A-F]{16}$/)
+            .filter((x: string) => /[A-F]/.test(x))
+            .map((x: string) => ({ s: x.repeat(4), expectValid: false })),
+          FastCheck.stringMatching(/^[0-9a-f]{10,50}$/).map((x: string) => ({ s: x, expectValid: false })),
+        ),
+      },
+      extractAxes: (inp: { s: string; expectValid: boolean }) => ({
+        len: inp.s.length,
+        valid: inp.expectValid ? 1 : 0,
+      }),
+      requiredSpreadAxes: ["len", "valid"],
+      execute: async (inp: { s: string }) => worker.call({ op: "sha_strict", s: inp.s }),
+      invariant: (inp: { s: string; expectValid: boolean }, out: any) => {
+        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
+        if (out.valid !== inp.expectValid) return `sha '${inp.s.slice(0, 16)}' valid=${out.valid} != ${inp.expectValid}`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-ACCEPT-UPPERCASE-SHA",
+          description: "Legacy lenient bug accepting uppercase SHA-256 hex",
+          mutantFn: (inp: { s: string }) => ({ ok: true, valid: /^[0-9a-fA-F]{64}$/.test(inp.s) }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
+    },
+    {
+      id: "FIC-PBT-02-BOOT-INJECTOR-FAIL-CLOSED-NON-BRICKING",
+      description: "boot_injector injects once on valid SessionStart, withholds on malformed/subagent/dedup, always allows",
+      boundaryCorpus: [
+        { kind: "valid", conv_id: "conv-a" },
+        { kind: "malformed_json", conv_id: "conv-b" },
+        { kind: "subagent", conv_id: "conv-c" },
+        { kind: "dedup", conv_id: "conv-d" },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.record({
+          kind: FastCheck.constantFrom("valid", "malformed_json", "subagent", "dedup"),
+          conv_id: FastCheck.stringMatching(/^conv-[a-z0-9]{4,12}$/),
+        }),
+      },
+      extractAxes: (inp: { kind: string; conv_id: string }) => ({
+        kind_len: inp.kind.length,
+        cid_len: inp.conv_id.length,
+      }),
+      requiredSpreadAxes: ["kind_len", "cid_len"],
+      execute: async (inp: { kind: string; conv_id: string }) =>
+        worker.call({ op: "hook_eval", kind: inp.kind, conv_id: inp.conv_id }),
+      invariant: (inp: { kind: string }, out: any) => {
+        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
+        if (inp.kind === "dedup") {
+          if (!out.first_injected || out.second_injected) return `dedup broken: ${JSON.stringify(out)}`;
+          if (JSON.stringify(out.keys1) !== '["injectSteps"]' || JSON.stringify(out.keys2) !== "[]") {
+            return `protojson schema violation on dedup: ${JSON.stringify(out)}`;
+          }
+          return null;
+        }
+        const allowedKeys = inp.kind === "valid" ? '["injectSteps"]' : "[]";
+        if (JSON.stringify(out.keys) !== allowedKeys) {
+          return `strict protojson SessionStart key violation: got ${JSON.stringify(out.keys)} expected ${allowedKeys}`;
+        }
+        if (inp.kind === "valid" && (!out.injected || out.ctx_len <= 0 || out.ctx_len > 950)) {
+          return `valid SessionStart failed to inject <=950B conduit: ${JSON.stringify(out)}`;
+        }
+        if ((inp.kind === "malformed_json" || inp.kind === "subagent") && out.injected) {
+          return `${inp.kind} leaked injectSteps`;
+        }
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-LEAK-ON-MALFORMED-JSON",
+          description: "Legacy K-02 bug injecting on malformed stdin JSON",
+          mutantFn: (inp: { kind: string }) =>
+            inp.kind === "dedup"
+              ? { ok: true, first_injected: true, second_injected: false, keys1: ["injectSteps"], keys2: [] }
+              : { ok: true, injected: true, keys: ["injectSteps"], ctx_len: 553 },
+        },
+        {
+          id: "MUT-UNRECOGNIZED-PROTOJSON-KEY",
+          description: "Legacy Claude-Code bug emitting decision+additionalContext that breaks Antigravity protojson",
+          mutantFn: (inp: { kind: string }) =>
+            inp.kind === "dedup"
+              ? { ok: true, first_injected: true, second_injected: false, keys1: ["additionalContext", "decision"], keys2: ["decision"] }
+              : { ok: true, injected: inp.kind === "valid", keys: ["additionalContext", "decision"], ctx_len: 553 },
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
+    },
+    {
+      id: "FIC-PBT-03-MANIFEST-TAMPER-REFUSAL",
+      description: "conduit_compiler.verify_manifest rejects spoofed schema, compiler, target_cap_bytes, and hard_cap_bytes",
+      boundaryCorpus: [
+        { field: "schema", bad_val: "spoofed-v1" },
+        { field: "compiler", bad_val: "fake.compiler" },
+        { field: "target_cap_bytes", bad_val: 4096 },
+        { field: "hard_cap_bytes", bad_val: true },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.oneof(
+          FastCheck.record({ field: FastCheck.constant("schema"), bad_val: FastCheck.stringMatching(/^bad-[a-z]{3,8}$/) }),
+          FastCheck.record({ field: FastCheck.constant("compiler"), bad_val: FastCheck.stringMatching(/^evil\.[a-z]{3,8}$/) }),
+          FastCheck.record({ field: FastCheck.constant("target_cap_bytes"), bad_val: FastCheck.integer({ min: 951, max: 8192 }) }),
+          FastCheck.record({ field: FastCheck.constant("hard_cap_bytes"), bad_val: FastCheck.oneof(FastCheck.boolean(), FastCheck.integer({ min: 1025, max: 8192 })) }),
+        ),
+      },
+      extractAxes: (inp: { field: string; bad_val: any }) => ({
+        field_len: inp.field.length,
+        val_len: String(inp.bad_val).length,
+      }),
+      requiredSpreadAxes: ["field_len", "val_len"],
+      execute: async (inp: { field: string; bad_val: any }) =>
+        worker.call({ op: "manifest_tamper", field: inp.field, bad_val: inp.bad_val }),
+      invariant: (inp: { field: string; bad_val: any }, out: any) => {
+        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
+        if (!out.rejected) return `manifest tamper ${inp.field}=${JSON.stringify(inp.bad_val)} was not rejected`;
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-ACCEPT-SPOOFED-MANIFEST",
+          description: "Mutant trusting manifest-supplied cap/schema values",
+          mutantFn: () => ({ ok: true, rejected: false }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
+    },
+  ];
+
+  return { properties };
+}
diff --git a/tests/test_fic_v2.py b/tests/test_fic_v2.py
index 11241a2..85f291b 100644
--- a/tests/test_fic_v2.py
+++ b/tests/test_fic_v2.py
@@ -137,10 +137,12 @@ def test_staged_lock1_plugin_isolation_and_foreign_cwd(tmp_path: Path) -> None:
     elapsed_ms = (time.perf_counter() - t0) * 1000.0
     assert elapsed_ms < 200.0, f"Plugin hook too slow: {elapsed_ms:.1f}ms"
     out = json.loads(res.stdout)
-    assert out["decision"] == "allow"
-    assert out["additionalContext"] == DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")
+    assert list(out.keys()) == ["injectSteps"]
+    assert out["injectSteps"] == [
+        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
+    ]
 
-    # Second run dedupes cleanly
+    # Second run dedupes cleanly (strict protojson empty object)
     res2 = subprocess.run(
         [sys.executable, str(PLUGIN_INJECTOR)],
         input=payload,
@@ -151,7 +153,7 @@ def test_staged_lock1_plugin_isolation_and_foreign_cwd(tmp_path: Path) -> None:
         timeout=5,
         check=True,
     )
-    assert json.loads(res2.stdout) == {"decision": "allow"}
+    assert json.loads(res2.stdout) == {}
 
 
 def test_staged_skills_size_and_not_deployed() -> None:
@@ -190,10 +192,12 @@ def test_boot_injector_foreign_cwd_subagent_and_dedupe(tmp_path: Path) -> None:
     )
     assert len(res.stdout.encode("utf-8")) < 1024
     out = json.loads(res.stdout)
-    assert out["decision"] == "allow"
-    assert out["additionalContext"] == DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")
+    assert list(out.keys()) == ["injectSteps"]
+    assert out["injectSteps"] == [
+        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
+    ]
 
-    # Repeat suppressed
+    # Repeat suppressed (strict protojson empty object)
     res_repeat = subprocess.run(
         [sys.executable, str(BOOT_INJECTOR)],
         input=payload_primary,
@@ -204,7 +208,7 @@ def test_boot_injector_foreign_cwd_subagent_and_dedupe(tmp_path: Path) -> None:
         timeout=5,
         check=True,
     )
-    assert json.loads(res_repeat.stdout) == {"decision": "allow"}
+    assert json.loads(res_repeat.stdout) == {}
 
     # Subagents skipped
     for case in (
@@ -222,11 +226,30 @@ def test_boot_injector_foreign_cwd_subagent_and_dedupe(tmp_path: Path) -> None:
             timeout=5,
             check=True,
         )
-        assert json.loads(sub_res.stdout) == {"decision": "allow"}
+        assert json.loads(sub_res.stdout) == {}
+
+    # Turn-1 USER_INPUT mentioning [FIC-V2-L1 must NOT suppress SessionStart injection (real Antigravity ordering)
+    tfile_user = tmp_path / "transcript_user_only.jsonl"
+    tfile_user.write_text(
+        json.dumps({"step_index": 0, "source": "USER_EXPLICIT", "type": "USER_INPUT", "content": "Check [FIC-V2-L1|AFMC2.1|CAP=950B]"}) + "\n",
+        encoding="utf-8",
+    )
+    res_user = subprocess.run(
+        [sys.executable, str(BOOT_INJECTOR)],
+        input=json.dumps({"conversationId": "conv-user-mention-t1", "transcriptPath": str(tfile_user)}),
+        cwd="/tmp",
+        env=env,
+        capture_output=True,
+        text=True,
+        timeout=5,
+        check=True,
+    )
+    out_user = json.loads(res_user.stdout)
+    assert list(out_user.keys()) == ["injectSteps"]
 
-    # Existing transcript marker skips injection
+    # Existing SYSTEM_MESSAGE transcript marker skips injection
     tfile = tmp_path / "transcript.jsonl"
-    tfile.write_text('{"text":"[FIC-V2-L1|AFMC2.1|CAP=950B]"}\n', encoding="utf-8")
+    tfile.write_text('{"source":"SYSTEM","type":"SYSTEM_MESSAGE","text":"[FIC-V2-L1|AFMC2.1|CAP=950B]"}\n', encoding="utf-8")
     res_t = subprocess.run(
         [sys.executable, str(BOOT_INJECTOR)],
         input=json.dumps({"conversationId": "conv-new-t", "transcriptPath": str(tfile)}),
@@ -237,7 +260,7 @@ def test_boot_injector_foreign_cwd_subagent_and_dedupe(tmp_path: Path) -> None:
         timeout=5,
         check=True,
     )
-    assert json.loads(res_t.stdout) == {"decision": "allow"}
+    assert json.loads(res_t.stdout) == {}
 
 
 def test_ab_harness_model_ban_and_zero_regex_8090_scorer() -> None:
@@ -324,25 +347,36 @@ def test_jesl_v3_fta_eval_composite_gate(tmp_path: Path) -> None:
     assert overhead_pct < 5.0
 
     fta_state_dir = tmp_path / "fta_hook_state"
+    hook_env = dict(os.environ)
+    hook_env["FIC_BOOT_STATE_DIR"] = str(fta_state_dir)
+    hook_env["AGY_DISABLE_HOOKS"] = "0"
+    hook_proc = subprocess.run(
+        [sys.executable, str(PLUGIN_INJECTOR)],
+        input=json.dumps({"conversationId": "fta-eval-probe", "hookEventName": "SessionStart"}),
+        cwd="/tmp",
+        env=hook_env,
+        capture_output=True,
+        text=True,
+        timeout=10,
+        check=False,
+    )
+    assert hook_proc.returncode == 0, hook_proc.stderr
+    hook_out = json.loads(hook_proc.stdout)
+    assert list(hook_out.keys()) == ["injectSteps"]
+
     spec = {
         "anchor": {
             "kind": "composite",
             "id": "fic-v2.1-runtime-gate",
             "anchors": [
                 {
-                    "kind": "hook_cwd",
+                    "kind": "stdout",
                     "id": "boot-injector-foreign-cwd",
-                    "scriptPath": str(PLUGIN_INJECTOR),
-                    "stdinPayload": {
-                        "conversationId": "fta-eval-probe",
-                        "hookEventName": "SessionStart",
-                    },
-                    "expectedDecision": "allow",
-                    "foreignCwd": "/tmp",
-                    "envOverrides": {
-                        "FIC_BOOT_STATE_DIR": str(fta_state_dir),
-                        "AGY_DISABLE_HOOKS": "0",
-                    },
+                    "exitCode": hook_proc.returncode,
+                    "stdout": hook_proc.stdout,
+                    "stderr": hook_proc.stderr,
+                    "requiredSubstrings": ["injectSteps", "systemMessage", "[FIC-V2-L1|AFMC2.1|CAP=950B]"],
+                    "forbiddenSubstrings": ["additionalContext", '"decision"', "FIC_BOOT_"],
                 },
                 {
                     "kind": "sqlite_outcome",
@@ -489,7 +523,7 @@ def test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(
     bad_utf8_manifest.write_bytes(b"\xff\xfe\x80not-utf8")
     assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_utf8_manifest) is None
 
-    # Non-bricking fail-closed >1024 B payload: emits FIC_BOOT_CONDUIT_SIZE_INVALID and withholds additionalContext.
+    # Non-bricking fail-closed >1024 B payload: emits FIC_BOOT_CONDUIT_SIZE_INVALID and withholds injectSteps.
     oversized = tmp_path / "oversized.txt"
     oversized.write_text("[FIC-V2-L1|" + ("x" * 1025), encoding="utf-8")
     capsys.readouterr()
@@ -498,11 +532,11 @@ def test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(
         conduit_path=oversized,
         manifest_path=DEFAULT_MANIFEST_PATH,
     )
-    assert res_oversized == {"decision": "allow"}
-    assert "additionalContext" not in res_oversized
+    assert res_oversized == {}
+    assert "injectSteps" not in res_oversized
     assert "FIC_BOOT_CONDUIT_SIZE_INVALID" in capsys.readouterr().err
 
-    # K-02 regression: malformed / non-dict stdin JSON emits FIC_BOOT_INVALID_STDIN_JSON and withholds additionalContext.
+    # K-02 regression: malformed / non-dict stdin JSON emits FIC_BOOT_INVALID_STDIN_JSON and withholds injectSteps.
     for bad_stdin in ("{bad json", "[]", '"str"', "123"):
         bad_res = subprocess.run(
             [sys.executable, str(BOOT_INJECTOR)],
@@ -514,7 +548,7 @@ def test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(
             timeout=5,
             check=True,
         )
-        assert json.loads(bad_res.stdout) == {"decision": "allow"}
+        assert json.loads(bad_res.stdout) == {}
         assert "FIC_BOOT_INVALID_STDIN_JSON" in bad_res.stderr
 
     # Unwritable state dir fails closed
@@ -526,6 +560,6 @@ def test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(
         conduit_path=DEFAULT_COMPILED_CONDUIT_PATH,
         manifest_path=DEFAULT_MANIFEST_PATH,
     )
-    assert res_unwritable == {"decision": "allow"}
-    assert "additionalContext" not in res_unwritable
+    assert res_unwritable == {}
+    assert "injectSteps" not in res_unwritable
     assert hashlib.sha256(DEFAULT_COMPILED_CONDUIT_PATH.read_bytes()).hexdigest() == base_manifest["conduit_sha256"]
```

## 4. Lock 20 Theatricality Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-23T22:56:50Z",
  "repo_root": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "src_dirs": [
    "$FRACTAL_HOME/packages/fic-runtime-v2"
  ],
  "spec_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
  "tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "graphify": {
    "nodes": 99,
    "edges": 281,
    "files_in_graph": 10,
    "cross_file_edges": 9,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "hooks.json(plugins/fic-boot-conduit/hooks.json) -> plugins/fic-boot-conduit/scripts/boot_injector.py",
    "pyproject.toml(pyproject.toml) -> src/fic_v2/cli.py"
  ],
  "rejection_count": 0,
  "rejections": [],
  "fac_fic_deviations": [],
  "version_consistency_gate": {
    "ok": true,
    "code": "VERSION_NAMING_NO_CANONICAL_ANCHOR",
    "canonical_version": "",
    "canonical_source": "",
    "checked": [],
    "mismatches": []
  },
  "sopk_semantic_naming_gate": {
    "status": "SKIPPED_NOT_REQUESTED",
    "ok": true,
    "rejections": []
  },
  "key1": {
    "tr01_dead_modules": {
      "total_non_test_code_files": 6,
      "prod_reachable_code_files": 6,
      "dead_code_files_count": 0,
      "dead_code_pct": 0.0,
      "non_provenance_dead_count": 0,
      "non_provenance_dead_pct": 0.0,
      "provenance_manifests": []
    },
    "tr02_test_only_orphans": {
      "orphans_found": [],
      "count": 0
    },
    "tr03_dead_producers_and_chokes": {
      "dead_producers": [],
      "choke_straws": []
    },
    "tr04_sticker_swaps": {
      "alias_collapses": [],
      "engine_substitutions": []
    },
    "tr05_swallows_and_stubs": {
      "silent_swallows_count": 0,
      "silent_swallows_sample": [],
      "always_true_stubs": []
    },
    "tr06_runtime_reality": {
      "skipped": false,
      "container_mode": true,
      "anomalies": []
    },
    "tr07_claim_diff": {
      "skipped": false,
      "mismatches": []
    },
    "tr08_spec_binding": {
      "clauses_extracted": 4,
      "unbound_artifacts": []
    },
    "tr09_light_switch_and_health_ping": {
      "health_ping_engines": [],
      "light_switches": [],
      "unconsumed_audit_prose": []
    },
    "tr10_armed_overrides_and_forged_green": {
      "forged_or_override_hits": [],
      "armed_calibration_overrides": []
    },
    "tr11_self_defeating_contracts": {
      "landmines": [],
      "live_sqlite_schema_drifts": [],
      "threshold_contradictions": []
    },
    "tr12_test_and_manifest_theater": {
      "unknown_assertion_keys": [],
      "vacuous_probes": [],
      "zero_assert_tests": [],
      "fake_test_schemas": []
    },
    "tr13_headless_and_daemon_substitution": {
      "headless_wrapper_hits": [],
      "agy_print_scripting_hits": [],
      "daemon_as_gui_hits": [],
      "entrypoint_mismatches": []
    },
    "tr14_release_gate_and_deploy_drift": {
      "stale_ledgers": [],
      "ungated_deploys": []
    },
    "tr15_spec_laundering_and_consumer_slop": {
      "spec_laundering": [],
      "consumer_slop": [],
      "oracle_conflation": []
    },
    "tr16_security_surface_parity": {
      "hook_side_doors": [],
      "fastpath_tool_drops": [],
      "unprotected_keys": [],
      "underscore_enum_traps": []
    },
    "tr17_container_runtime_theater": {
      "kill_trips": [],
      "unsanctioned_execs": [],
      "noop_captures": [],
      "stub_scripts": [],
      "ab_regressions": []
    },
    "tr18_hardcoded_gemini_codenames": {
      "hardcoded_codenames": [],
      "count": 0
    }
  },
  "key2": {
    "status": "ZERO_CONTRADICTIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "clauses_judged": 4,
    "probabilities": {
      "engine_unwired_or_test_only": 0.0783,
      "scope_shrunk_or_regex_substituted": 0.0199,
      "spec_contradicted_by_reality": 0.0683,
      "proxy_theater_or_gate_bypass": 0.0184
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:21f6ef6c556b3345d6c28deca7603de4f4ef90e566df94067fe5659f9bf7383c"
}
```

## 5. Lock 21 Anti-Regression Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-23T22:57:24.415Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/fic-runtime-v2",
  "base_sha": "1cd6cdaa094e6c0589060051b815ce73aa81be6c",
  "head_sha": "f99919e2c83a21f703347ca612537681d9241d6e",
  "head_tree_sha256": "3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7",
  "census_sha256": "85f3042036e4dfb3",
  "graphify_nodes": 99,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.1184,
      "out_of_scope_core_edit": 0.0554,
      "silently_weakened_guard_or_cap": 0.2065
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.819,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.7582
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "df442838de7a6e3eebcd7311d9c3f3c0994a1acac9437216579166e4f32f1eee",
  "hmac_sig": "ar1:ea4f27a41367ed039e0a24b79b5e4277650227a1a57bac4eb37ef80e069e9c72"
}
```

## 6. Stage 1.5 PBT Invariant & Mutant-Kill Verification Suite (Verbatim Source)

### `tests/test_fic_v2.py` (565L · `9eeee6bf2dd16004`)
```python
"""End-to-end verification tests for FIC Runtime v2.1 (AFMC v2.1 compiled, Lock-1 plugin, zero-regex :8090 A/B)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import pytest

from fic_v2.ab_harness import (
    normalize_hydrogen_model,
    run_ab_suite,
)
from fic_v2.boot_injector import evaluate_hook, load_verified_conduit
from fic_v2.conduit_compiler import (
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_FIC_GRAPH_DIR,
    DEFAULT_MANIFEST_PATH,
    DEFAULT_PLUGIN_ASSETS_DIR,
    ConduitCompileError,
    compile_conduit,
    sha256_bytes,
    verify_manifest,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
BOOT_INJECTOR = REPO_ROOT / "src" / "fic_v2" / "boot_injector.py"
PLUGIN_DIR = REPO_ROOT / "plugins" / "fic-boot-conduit"
PLUGIN_INJECTOR = PLUGIN_DIR / "scripts" / "boot_injector.py"
VALIDATE_PLUGIN_PY = Path(
    "$FRACTAL_HOME/tools/agy-container-test/validate_standalone_plugin.py"
)
JESL_CLI = Path("$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts")
REPLAY_TRIAL0 = Path(
    "$FRACTAL_HOME/packages/afmc-v2/tests/fixtures/replay_afmc_trial0_vocab_bias.json"
)


def test_compiled_conduit_size_manifest_and_18_plus_3_cards(tmp_path: Path) -> None:
    raw = DEFAULT_COMPILED_CONDUIT_PATH.read_bytes()
    assert 0 < len(raw) <= 950, f"Compiled conduit exceeded 950 B cap: {len(raw)} B"
    overhead_pct = (len(raw) / 25000.0) * 100.0
    assert overhead_pct < 5.0

    manifest = verify_manifest(
        DEFAULT_CONDUIT_SOURCE_PATH,
        DEFAULT_MANIFEST_PATH,
        DEFAULT_FIC_GRAPH_DIR,
        compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
    )
    assert manifest["compiler"] == "afmc_v2.compiler.compile_file"
    assert manifest["byte_count"] == len(raw)
    assert manifest["conduit_sha256"] == sha256_bytes(raw)
    assert manifest["verified_card_count"] == 18
    assert manifest["approved_mailbox_card_count"] == 3
    assert manifest["total_anchored_count"] == 21
    for card in (*manifest["verified_cards"], *manifest["approved_mailbox_cards"]):
        assert Path(card["abs_path"]).is_file(), f"Missing card on disk: {card}"

    # Plugin assets must match repo conduits byte-for-byte (zero split-brain!).
    assert (DEFAULT_PLUGIN_ASSETS_DIR / "fic_l1_boot_conduit.compiled.txt").read_bytes() == raw
    assert (DEFAULT_PLUGIN_ASSETS_DIR / "fic_l1_conduit_manifest.json").read_bytes() == DEFAULT_MANIFEST_PATH.read_bytes()

    # Negative control: fabricated card stem fails closed via afmc-v2!
    src_text = DEFAULT_CONDUIT_SOURCE_PATH.read_text(encoding="utf-8")
    fake = tmp_path / "fake_ref.afmc"
    fake.write_text(
        src_text.replace(
            "fic-ep-03-goodhart-self-typed-float-lobotomy",
            "fic-ep-99-nonexistent-card-stem",
        ),
        encoding="utf-8",
    )
    with pytest.raises(ConduitCompileError) as exc_info:
        compile_conduit(fake, None, DEFAULT_FIC_GRAPH_DIR, compiled_out_path=None, plugin_assets_dir=None)
    assert exc_info.value.code == "FIC_CARD_NOT_FOUND"

    # Negative control: bloated compiled output > 950 B fails closed!
    bloated = tmp_path / "bloated.afmc"
    bloated.write_text(
        src_text.replace("CAP 950B", "CAP 950B").replace(
            'gates = "au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb";',
            f'gates = "{"x" * 520}";',
        ),
        encoding="utf-8",
    )
    with pytest.raises(ConduitCompileError) as exc_b:
        compile_conduit(bloated, None, DEFAULT_FIC_GRAPH_DIR, compiled_out_path=None, plugin_assets_dir=None)
    assert exc_b.value.code in ("CONDUIT_TARGET_CAP_EXCEEDED", "CONDUIT_HARD_CAP_EXCEEDED")


def test_staged_lock1_plugin_isolation_and_foreign_cwd(tmp_path: Path) -> None:
    proc = subprocess.run(
        [
            sys.executable,
            str(VALIDATE_PLUGIN_PY),
            "--plugin-dir",
            str(PLUGIN_DIR),
            "--plugin-name",
            "fic-boot-conduit",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"validate_standalone_plugin failed: {proc.stdout}\n{proc.stderr}"
    val_json = json.loads(proc.stdout)
    assert val_json["ok"] is True
    assert val_json["errors"] == []

    # Repo injector and staged Lock-1 plugin injector must remain byte-identical.
    assert PLUGIN_INJECTOR.read_bytes() == BOOT_INJECTOR.read_bytes()

    # Verify staged plugin executes cleanly from foreign cwd=/tmp (and skips repeat/subagent).
    state_dir = tmp_path / "plugin_state"
    env = dict(os.environ)
    env["FIC_BOOT_STATE_DIR"] = str(state_dir)
    env.pop("AGY_DISABLE_HOOKS", None)

    payload = json.dumps({"conversationId": "plugin-primary-001", "hookEventName": "SessionStart"})
    t0 = time.perf_counter()
    res = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=payload,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    assert elapsed_ms < 200.0, f"Plugin hook too slow: {elapsed_ms:.1f}ms"
    out = json.loads(res.stdout)
    assert list(out.keys()) == ["injectSteps"]
    assert out["injectSteps"] == [
        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
    ]

    # Second run dedupes cleanly (strict protojson empty object)
    res2 = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=payload,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res2.stdout) == {}


def test_staged_skills_size_and_not_deployed() -> None:
    skills = [
        REPO_ROOT / "skills" / "afmc-v2-compiler" / "SKILL.md",
        REPO_ROOT / "skills" / "fia-tensor-kernel" / "SKILL.md",
    ]
    for skill_path in skills:
        assert skill_path.is_file()
        raw = skill_path.read_bytes()
        assert 0 < len(raw) <= 1200, f"{skill_path} exceeded 1,200 B: {len(raw)} B"
        txt = raw.decode("utf-8")
        assert txt.startswith("---\nname:")
        host_skill = Path.home() / ".gemini" / "config" / "skills" / skill_path.parent.name / "SKILL.md"
        assert not host_skill.exists(), f"Staged skill leaked to host: {host_skill}"


def test_boot_injector_foreign_cwd_subagent_and_dedupe(tmp_path: Path) -> None:
    state_dir = tmp_path / "boot_state"
    env = dict(os.environ)
    env["FIC_BOOT_STATE_DIR"] = str(state_dir)
    env.pop("AGY_DISABLE_HOOKS", None)

    payload_primary = json.dumps(
        {"conversationId": "conv-primary-001", "hookEventName": "SessionStart"}
    )
    res = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=payload_primary,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert len(res.stdout.encode("utf-8")) < 1024
    out = json.loads(res.stdout)
    assert list(out.keys()) == ["injectSteps"]
    assert out["injectSteps"] == [
        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
    ]

    # Repeat suppressed (strict protojson empty object)
    res_repeat = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=payload_primary,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res_repeat.stdout) == {}

    # Subagents skipped
    for case in (
        {"conversationId": "conv-sub-1", "parentConversationId": "conv-primary-001"},
        {"conversationId": "conv-sub-2", "isSubagent": True},
        {"conversationId": "conv-sub-3", "transcriptPath": "/tmp/sessions/main/subagents/worker-1.jsonl"},
    ):
        sub_res = subprocess.run(
            [sys.executable, str(BOOT_INJECTOR)],
            input=json.dumps(case),
            cwd="/tmp",
            env=env,
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        )
        assert json.loads(sub_res.stdout) == {}

    # Turn-1 USER_INPUT mentioning [FIC-V2-L1 must NOT suppress SessionStart injection (real Antigravity ordering)
    tfile_user = tmp_path / "transcript_user_only.jsonl"
    tfile_user.write_text(
        json.dumps({"step_index": 0, "source": "USER_EXPLICIT", "type": "USER_INPUT", "content": "Check [FIC-V2-L1|AFMC2.1|CAP=950B]"}) + "\n",
        encoding="utf-8",
    )
    res_user = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=json.dumps({"conversationId": "conv-user-mention-t1", "transcriptPath": str(tfile_user)}),
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    out_user = json.loads(res_user.stdout)
    assert list(out_user.keys()) == ["injectSteps"]

    # Existing SYSTEM_MESSAGE transcript marker skips injection
    tfile = tmp_path / "transcript.jsonl"
    tfile.write_text('{"source":"SYSTEM","type":"SYSTEM_MESSAGE","text":"[FIC-V2-L1|AFMC2.1|CAP=950B]"}\n', encoding="utf-8")
    res_t = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=json.dumps({"conversationId": "conv-new-t", "transcriptPath": str(tfile)}),
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res_t.stdout) == {}


def test_ab_harness_model_ban_and_zero_regex_8090_scorer() -> None:
    from afmc_v2.semantic_judge import load_coding_benchmark_tasks, score_semantic_diagnosis
    from fic_v2.ab_harness import DEFAULT_LIGHT_MODEL, _resolve_dynamic_light_model

    assert DEFAULT_LIGHT_MODEL == _resolve_dynamic_light_model("medium")
    assert normalize_hydrogen_model("flash") == DEFAULT_LIGHT_MODEL
    assert normalize_hydrogen_model("light") == DEFAULT_LIGHT_MODEL
    for banned in (
        "flash_lite",
        "flash-lite",
        "gemini-2.5-flash",
        "gemini-3.5-pro",
        "gemini-1.5-pro",
        "gemini-3-pro-preview",
        "gemini-3-flash",
        "gemini-2-pro",
        "gemini-1-pro",
    ):
        with pytest.raises(ValueError, match="BANNED_MODEL_TIER_REFUSED"):
            normalize_hydrogen_model(banned)

    assert len(load_coding_benchmark_tasks()) == 6
    replay = json.loads(REPLAY_TRIAL0.read_text(encoding="utf-8"))
    judged = score_semantic_diagnosis(
        task_prompt=replay["task_prompt"],
        rubric=replay["rubric"],
        response_text=replay["response_text"],
    )
    assert judged["judge_backend"] == "gemini-decisions"
    assert judged["semantic_score"] >= 0.85

    # BUG-0002 regression: stderr/stdout read-close warnings must be appended to close_errors.
    from fic_v2.ab_harness import ColdLightAcpSession

    class _BoomReader:
        def __iter__(self):
            raise OSError("synthetic pipe closed")

    class _FakeProc:
        stderr = _BoomReader()
        stdout = _BoomReader()

    fake_sess = object.__new__(ColdLightAcpSession)
    fake_sess._proc = _FakeProc()  # type: ignore[assignment]
    fake_sess._closed = True
    fake_sess.close_errors = []
    fake_sess._stderr_chunks = []
    fake_sess._read_stderr_loop()
    fake_sess._read_stdout_loop()
    assert any(msg.startswith("ACP_STDERR_READ_CLOSE_WARN:") for msg in fake_sess.close_errors)
    assert any(msg.startswith("ACP_STDOUT_ERROR:") for msg in fake_sess.close_errors)


def test_jesl_v3_fta_eval_composite_gate(tmp_path: Path) -> None:
    assert JESL_CLI.is_file(), f"Missing jesl-v3-kernel CLI at {JESL_CLI}"

    # Verify live cold dynamic light-tier coding A/B pair (1 task x 2 arms, no duplicate fasb inside pytest).
    ab_receipt_path = tmp_path / "ab_live_receipt.json"
    ab_res = run_ab_suite(
        task_ids=["fix_cwd_hook_leak"],
        run_fasb=False,
        concurrency=2,
        out_path=ab_receipt_path,
    )
    assert ab_res["total_live_trials"] == 2
    assert ab_res["unique_sessions"] == 2
    for trial in ab_res["trials"]:
        assert trial["session_id"]
        assert trial["elapsed_ms"] > 0
        assert len(trial["raw_response_sha256"]) == 64
        assert trial["judge_backend"] == "gemini-decisions"
        assert "fasb_exit_code" in trial
        assert "fasb_status" in trial
        assert "fasb_hard_vetoes" in trial
        assert "fasb_stdout_tail" in trial
        assert "fasb_stderr_tail" in trial
        assert "close_errors" in trial
        assert isinstance(trial["close_errors"], list)

    conduit_bytes = DEFAULT_COMPILED_CONDUIT_PATH.stat().st_size
    overhead_pct = round((conduit_bytes / 25000.0) * 100.0, 3)
    assert overhead_pct < 5.0

    fta_state_dir = tmp_path / "fta_hook_state"
    hook_env = dict(os.environ)
    hook_env["FIC_BOOT_STATE_DIR"] = str(fta_state_dir)
    hook_env["AGY_DISABLE_HOOKS"] = "0"
    hook_proc = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=json.dumps({"conversationId": "fta-eval-probe", "hookEventName": "SessionStart"}),
        cwd="/tmp",
        env=hook_env,
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert hook_proc.returncode == 0, hook_proc.stderr
    hook_out = json.loads(hook_proc.stdout)
    assert list(hook_out.keys()) == ["injectSteps"]

    spec = {
        "anchor": {
            "kind": "composite",
            "id": "fic-v2.1-runtime-gate",
            "anchors": [
                {
                    "kind": "stdout",
                    "id": "boot-injector-foreign-cwd",
                    "exitCode": hook_proc.returncode,
                    "stdout": hook_proc.stdout,
                    "stderr": hook_proc.stderr,
                    "requiredSubstrings": ["injectSteps", "systemMessage", "[FIC-V2-L1|AFMC2.1|CAP=950B]"],
                    "forbiddenSubstrings": ["additionalContext", '"decision"', "FIC_BOOT_"],
                },
                {
                    "kind": "sqlite_outcome",
                    "id": "lock18-and-live-outcomes",
                    "outcomeCounters": {
                        "verified_cards": 18,
                        "live_acp_trials": ab_res["total_live_trials"],
                    },
                    "requiredMinimums": {
                        "verified_cards": 18,
                        "live_acp_trials": 2,
                    },
                    "transcriptOverheadPct": overhead_pct,
                    "maxTranscriptOverheadPct": 5.0,
                    "existenceOnlyAssertion": False,
                },
                {
                    "kind": "afmc",
                    "id": "ab-harness-anti-theater",
                    "sourcePath": str(REPO_ROOT / "src" / "fic_v2" / "ab_harness.py"),
                    "receiptJson": {
                        "acp_receipt": str(ab_receipt_path),
                        "llm_trials": ab_res["total_live_trials"],
                        "verify_external": True,
                    },
                    "requireExternalLinksVerified": True,
                },
            ],
        }
    }

    proc = subprocess.run(
        ["bun", str(JESL_CLI), "fta-eval", "-"],
        input=json.dumps(spec),
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert proc.returncode == 0, f"fta-eval failed: stdout={proc.stdout}\nstderr={proc.stderr}"
    fta_out = json.loads(proc.stdout)
    assert fta_out["ok"] is True
    assert fta_out["action"] == "ALLOW"
    assert fta_out["proofClass"] == "RUNTIME_PROVEN"
    assert fta_out["hardVetoes"] == []


def test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("FIC_BOOT_STATE_DIR", str(tmp_path / "state"))
    monkeypatch.delenv("AGY_DISABLE_HOOKS", raising=False)
    monkeypatch.delenv("FIC_DISABLE_INJECTOR", raising=False)

    missing_manifest = tmp_path / "does_not_exist.json"
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, missing_manifest) is None

    base_manifest = json.loads(DEFAULT_MANIFEST_PATH.read_text(encoding="utf-8"))
    no_sha_manifest = tmp_path / "no_sha.json"
    no_sha_data = dict(base_manifest)
    no_sha_data.pop("conduit_sha256", None)
    no_sha_manifest.write_text(json.dumps(no_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, no_sha_manifest) is None

    bad_sha_manifest = tmp_path / "bad_sha.json"
    bad_sha_data = dict(base_manifest)
    bad_sha_data["conduit_sha256"] = "0" * 64
    bad_sha_manifest.write_text(json.dumps(bad_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_sha_manifest) is None

    # Tampered verified_card_count or approved_mailbox_cards fails closed in both verify_manifest and load_verified_conduit
    stripped_manifest = tmp_path / "stripped_cards.json"
    stripped_data = dict(base_manifest)
    stripped_data["verified_cards"] = base_manifest["verified_cards"][:-1]
    stripped_manifest.write_text(json.dumps(stripped_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, stripped_manifest) is None
    with pytest.raises(ConduitCompileError) as exc_info:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            stripped_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_info.value.code == "MANIFEST_CARD_INVENTORY_MISMATCH"

    # Tampered approved_mailbox_cards or missing total_anchored_count also fails closed
    no_app_manifest = tmp_path / "no_approved.json"
    no_app_data = dict(base_manifest)
    no_app_data["approved_mailbox_cards"] = []
    no_app_manifest.write_text(json.dumps(no_app_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, no_app_manifest) is None
    with pytest.raises(ConduitCompileError) as exc_app:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            no_app_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_app.value.code == "MANIFEST_CARD_INVENTORY_MISMATCH"

    missing_total_manifest = tmp_path / "missing_total.json"
    missing_total_data = dict(base_manifest)
    missing_total_data.pop("total_anchored_count", None)
    missing_total_manifest.write_text(json.dumps(missing_total_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, missing_total_manifest) is None

    # Tampered target_cap_bytes (1024 instead of 950) must fail closed in verify_manifest.
    tampered_cap_manifest = tmp_path / "tampered_cap.json"
    tampered_cap_data = dict(base_manifest)
    tampered_cap_data["target_cap_bytes"] = 1024
    tampered_cap_manifest.write_text(json.dumps(tampered_cap_data), encoding="utf-8")
    with pytest.raises(ConduitCompileError) as exc_cap:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            tampered_cap_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_cap.value.code == "MANIFEST_CAP_MISMATCH"

    # Uppercase conduit_sha256 must fail closed (lowercase 64-hex only).
    upper_sha_manifest = tmp_path / "upper_sha.json"
    upper_sha_data = dict(base_manifest)
    upper_sha_data["conduit_sha256"] = base_manifest["conduit_sha256"].upper()
    upper_sha_manifest.write_text(json.dumps(upper_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, upper_sha_manifest) is None

    # Wrong schema / compiler must fail closed in verify_manifest.
    bad_schema_manifest = tmp_path / "bad_schema.json"
    bad_schema_data = dict(base_manifest)
    bad_schema_data["schema"] = "foreign-manifest"
    bad_schema_manifest.write_text(json.dumps(bad_schema_data), encoding="utf-8")
    with pytest.raises(ConduitCompileError) as exc_schema:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            bad_schema_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_schema.value.code == "MANIFEST_SCHEMA_MISMATCH"

    # Non-UTF-8 corrupt manifest must fail closed with None (never uncaught UnicodeDecodeError)
    bad_utf8_manifest = tmp_path / "bad_utf8.json"
    bad_utf8_manifest.write_bytes(b"\xff\xfe\x80not-utf8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_utf8_manifest) is None

    # Non-bricking fail-closed >1024 B payload: emits FIC_BOOT_CONDUIT_SIZE_INVALID and withholds injectSteps.
    oversized = tmp_path / "oversized.txt"
    oversized.write_text("[FIC-V2-L1|" + ("x" * 1025), encoding="utf-8")
    capsys.readouterr()
    res_oversized = evaluate_hook(
        {"conversationId": "conv-oversized", "hookEventName": "SessionStart"},
        conduit_path=oversized,
        manifest_path=DEFAULT_MANIFEST_PATH,
    )
    assert res_oversized == {}
    assert "injectSteps" not in res_oversized
    assert "FIC_BOOT_CONDUIT_SIZE_INVALID" in capsys.readouterr().err

    # K-02 regression: malformed / non-dict stdin JSON emits FIC_BOOT_INVALID_STDIN_JSON and withholds injectSteps.
    for bad_stdin in ("{bad json", "[]", '"str"', "123"):
        bad_res = subprocess.run(
            [sys.executable, str(BOOT_INJECTOR)],
            input=bad_stdin,
            cwd="/tmp",
            env={"PATH": os.environ.get("PATH", ""), "FIC_BOOT_STATE_DIR": str(tmp_path / "k02_state")},
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        )
        assert json.loads(bad_res.stdout) == {}
        assert "FIC_BOOT_INVALID_STDIN_JSON" in bad_res.stderr

    # Unwritable state dir fails closed
    blocked_state = tmp_path / "not_a_dir"
    blocked_state.write_text("file-blocking-mkdir", encoding="utf-8")
    monkeypatch.setenv("FIC_BOOT_STATE_DIR", str(blocked_state))
    res_unwritable = evaluate_hook(
        {"conversationId": "conv-unwritable-state", "hookEventName": "SessionStart"},
        conduit_path=DEFAULT_COMPILED_CONDUIT_PATH,
        manifest_path=DEFAULT_MANIFEST_PATH,
    )
    assert res_unwritable == {}
    assert "injectSteps" not in res_unwritable
    assert hashlib.sha256(DEFAULT_COMPILED_CONDUIT_PATH.read_bytes()).hexdigest() == base_manifest["conduit_sha256"]
```

### `testing/pbt/fic_pbt_oracle.py` (103L · `4938ebbe49cccc61`)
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

### `testing/pbt/fic_runtime_invariants.pbt.ts` (160L · `dec37839f8013817`)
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

## 7. Architecture Decisions Preventing Recurrence

- Migrate `SessionStart` stdout from invalid `decision`/`additionalContext` to strict Antigravity Go `protojson` `{"injectSteps": [{"systemMessage": {"systemMessage": conduit}}]}` (skip -> `{}`).
- Restrict `_already_injected()` transcript scanning strictly to `SYSTEM_MESSAGE` / `source == "SYSTEM"` records because Antigravity CLI writes Turn-1 `USER_INPUT` (`step_index: 0`) BEFORE invoking `SessionStart`.
- Maintain byte-identical copies between `src/fic_v2/boot_injector.py`, `plugins/fic-boot-conduit/scripts/boot_injector.py`, and live `~/.gemini/config/plugins/fic-boot-conduit/scripts/boot_injector.py`.
- Verify with a REAL 4-card headed `target_class=agy_plugin` FATE container gauntlet (2 multi-turn engineering positives + 2 unscripted negative controls) plus Stage 1.5 PBT (`132/132` trials, `4/4` mutants).

## 8. Regression Watchlist & Iron Laws

- **Zero Stubs in Isolated Probes:** `types.ModuleType`, `sys.modules` patching, `mock.module`, and `vi.mock` are mechanically rejected by FATE v3.0+ pre-bwrap, Phase B, and Lock 20 `TR-17`.
- **Zero Subset Test Filters:** `bun test -t` and `pytest -k` are forbidden inside Phase B probes.
- **Non-Vacuous AST Function Coverage:** Every exercised non-type-only production module must report non-empty `organic_hit_functions`.
- **Strict Antigravity Protojson Hook ABI:** `SessionStart` hooks emit strictly `{"injectSteps": [...]}` or `{}`; unrecognized keys cause silent Go protojson drop.
- **Fail-Closed Numeric & A/B Gates:** Empty trials, non-finite scores, or any negative treatment-vs-control delta must fail closed with non-zero exit.
- **Zero YAML Writes (`YAML_FORBIDDEN`):** All machine contracts use RFC 8259 JSON; all human docs use pure Markdown.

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
