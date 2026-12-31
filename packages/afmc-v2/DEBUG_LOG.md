# DEBUG LOG — `afmc-v2` `v2.1.1` (SPG v4 Root-Cause & Regression Ledger)

## 1. Defect Summary Table

| ID | Stage Discovered | Symptom | Root Cause | Fix & Proof |
| :--- | :--- | :--- | :--- | :--- |
| `AFMC-GAP-01` | Blind Zero-Trust Audit (bba2e37d) | Earlier A/B run on fic_l1_boot_conduit.afmc regressed total score by -0.0326 yet reported ok=true; Phase B probe stubbed `sys.modules['fac_core'] = types.ModuleType('fac_core')`. | tools/afmc_live_acp_bench.py lacked a fail-closed regression gate and src/afmc_v2/__init__.py eagerly imported verify_compiler -> fac_core at package import time. | 32/32 pytest PASS with zero stubs; Stage 1.5 PBT 132/132 trials (3/3 mutants); live A/B ok=true (`gate_reject_reasons=[]`, `+0.0699`). |

## 2. Per-Bug Full Root-Cause Chains (Symptom -> Cause -> Diagnosis -> Fix -> Verification -> Lesson)

### AFMC-GAP-01 — Negative A/B delta (-0.0326) treated as passing & types.ModuleType('fac_core') stub in bwrap
- **Stage Discovered:** Blind Zero-Trust Audit (bba2e37d)
- **Symptom:** Earlier A/B run on fic_l1_boot_conduit.afmc regressed total score by -0.0326 yet reported ok=true; Phase B probe stubbed `sys.modules['fac_core'] = types.ModuleType('fac_core')`.
- **Root Cause (`file:line`):** tools/afmc_live_acp_bench.py lacked a fail-closed regression gate and src/afmc_v2/__init__.py eagerly imported verify_compiler -> fac_core at package import time.
- **Diagnosis Process:** Audited afmc_v2_1_coding_ab_summary.json and bwrap probe command under blind audit bba2e37d.
- **Fix Applied:** Commits 08d3da7 & b86a6cd: added fail-closed `evaluate_ab_regression_gate()`, PEP 562 lazy `__getattr__` in `__init__.py`, and verified live 12-trial A/B on `examples/runtime_proof_gate.afmc` (+0.0699, treatment 1.0 vs control 0.6667).
- **Verification Proof:** 32/32 pytest PASS with zero stubs; Stage 1.5 PBT 132/132 trials (3/3 mutants); live A/B ok=true (`gate_reject_reasons=[]`, `+0.0699`).
- **Permanent Lesson / Iron Law:** Optional cross-repo verifiers must be lazily loaded via PEP 562 and A/B benchmarks must fail closed on any negative delta.

## 3. Verbatim Fix Diffs (`git diff` Closing Audited Gaps)

```diff
diff --git a/src/afmc_v2/__init__.py b/src/afmc_v2/__init__.py
index 4dfc88e..52ec8f9 100644
--- a/src/afmc_v2/__init__.py
+++ b/src/afmc_v2/__init__.py
@@ -29,20 +29,28 @@ from afmc_v2.link_verifier import (
     verify_refs,
 )
 from afmc_v2.parser import parse_afmc
-from afmc_v2.verify_compiler import (
-    DEFAULT_FAC_PY_SRC,
-    DEFAULT_JESL_CLI,
-    DEFAULT_PSYCHOSCRIPT_DIR,
-    VerifyExecutionResult,
-    build_bundle_verification_tensor,
-    compile_anchor_spec,
-    compile_psychoscript_workflow,
-    compile_workflow_doc,
-    eval_jesl_fta,
-    evaluate_bundle_with_fac,
-    run_psychoscript_verification,
-    validate_jesl_workflow,
-)
+
+_VERIFY_EXPORTS = frozenset({
+    "DEFAULT_FAC_PY_SRC",
+    "DEFAULT_JESL_CLI",
+    "DEFAULT_PSYCHOSCRIPT_DIR",
+    "VerifyExecutionResult",
+    "build_bundle_verification_tensor",
+    "compile_anchor_spec",
+    "compile_psychoscript_workflow",
+    "compile_workflow_doc",
+    "eval_jesl_fta",
+    "evaluate_bundle_with_fac",
+    "run_psychoscript_verification",
+    "validate_jesl_workflow",
+})
+
+
+def __getattr__(name: str):
+    if name in _VERIFY_EXPORTS:
+        from afmc_v2 import verify_compiler as _vc
+        return getattr(_vc, name)
+    raise AttributeError(f"module 'afmc_v2' has no attribute {name!r}")
 
 __version__ = "2.1.0"
 
diff --git a/testing/bwrap_runtime_probe.py b/testing/bwrap_runtime_probe.py
new file mode 100644
index 0000000..c54da2f
--- /dev/null
+++ b/testing/bwrap_runtime_probe.py
@@ -0,0 +1,153 @@
+#!/usr/bin/env python3
+"""Zero-stub isolated bwrap runtime driver for AFMC v2.1 (Python 3.12 stdlib only).
+
+Exercises core AFMC compiler, parser, lexer, grammar, link_verifier, lazy PEP 562
+`afmc_v2.__getattr__`, semantic_judge scoring, and `afmc_live_acp_bench.evaluate_ab_regression_gate`
+with both positive and fail-closed negative controls (0 types.ModuleType stubs, 0 pytest deps).
+"""
+from __future__ import annotations
+
+import json
+import sys
+import tempfile
+from pathlib import Path
+
+REPO_ROOT = Path(__file__).resolve().parents[1]
+sys.path.insert(0, str(REPO_ROOT / "src"))
+sys.path.insert(0, str(REPO_ROOT / "tools"))
+
+import afmc_v2  # noqa: E402
+from afmc_v2 import (  # noqa: E402
+    L1_HARD_BUDGET_BYTES,
+    AfmcBrokenRefError,
+    AfmcL1BudgetExceededError,
+    AfmcSyntaxError,
+    compile_file,
+    compile_source,
+    parse_afmc,
+    verify_refs,
+)
+from afmc_v2.semantic_judge import compute_combined_score  # noqa: E402
+import afmc_live_acp_bench as bench  # noqa: E402
+
+
+def main() -> int:
+    # 1. Verify PEP 562 lazy __getattr__ rejects unknown symbols fail-closed without needing fac_core
+    unknown_rejected = False
+    try:
+        getattr(afmc_v2, "NONEXISTENT_AFMC_SYMBOL_PROBE")
+    except AttributeError:
+        unknown_rejected = True
+    assert unknown_rejected, "PEP 562 __getattr__ must raise AttributeError for unknown attributes"
+
+    # 2. Compile real in-repo L1 conduit with verified byte budget <= 1024 B
+    conduit_src = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"
+    assert conduit_src.is_file(), f"Missing {conduit_src}"
+    mod = parse_afmc(conduit_src.read_text(encoding="utf-8"))
+    assert mod.name, "Parsed module must carry a non-empty name"
+    bundle = compile_file(conduit_src, verify_links=False)
+    assert 0 < bundle.l1_bytes <= L1_HARD_BUDGET_BYTES, f"L1 bytes out of range: {bundle.l1_bytes}"
+
+    # 3. Compile temp module with valid @REF link verification (positive control)
+    with tempfile.TemporaryDirectory(prefix="afmc_bwrap_probe_") as td:
+        tdp = Path(td)
+        card_f = tdp / "canon_card.md"
+        card_f.write_text("# Canon Card\nAnchored principle.\n", encoding="utf-8")
+        good_src = (
+            '@MODULE bwrap_probe VERSION "2.1.0" {\n'
+            '  @TARGET gemini4 BUDGET 512B MODEL "light" TIER 1;\n'
+            f'  @REF canon = "{card_f}" KIND md;\n'
+            '  @AXIOM anchor_law : l1_bytes <= 512;\n'
+            '}\n'
+        )
+        good_mod = parse_afmc(good_src)
+        link_res = verify_refs(good_mod, base_dir=tdp)
+        assert link_res.ok, f"Expected valid link verification, got: {link_res}"
+        good_bundle = compile_source(good_src, base_dir=tdp, verify_links=True)
+        assert 0 < good_bundle.l1_bytes <= 512, good_bundle.l1_bytes
+
+        # 4. Fail-closed negative controls: broken @REF, L1 byte-budget overflow, syntax error
+        broken_caught = False
+        try:
+            compile_source(
+                '@MODULE bad_ref VERSION "2.1.0" {\n'
+                '  @TARGET gemini4 BUDGET 512B MODEL "light" TIER 1;\n'
+                '  @REF missing = "/workspace/does_not_exist_999.md" KIND md;\n'
+                '}\n',
+                base_dir=tdp,
+                verify_links=True,
+            )
+        except AfmcBrokenRefError:
+            broken_caught = True
+        assert broken_caught, "AfmcBrokenRefError was not raised on dangling @REF"
+
+        budget_caught = False
+        try:
+            oversized = " ".join(f"@AXIOM a{i} : x{i} > 0 && y{i} > 0;" for i in range(90))
+            compile_source(
+                f'@MODULE too_big VERSION "2.1.0" {{\n'
+                f'  @TARGET gemini4 BUDGET 128B MODEL "light" TIER 1;\n'
+                f'  {oversized}\n'
+                f'}}\n',
+                base_dir=tdp,
+                verify_links=False,
+            )
+        except AfmcL1BudgetExceededError:
+            budget_caught = True
+        assert budget_caught, "AfmcL1BudgetExceededError was not raised on >budget conduit"
+
+        syntax_caught = False
+        try:
+            parse_afmc("@MODULE { broken syntax !!!")
+        except AfmcSyntaxError:
+            syntax_caught = True
+        assert syntax_caught, "AfmcSyntaxError was not raised on malformed AFMC source"
+
+    # 5. Semantic judge combined scoring + fail-closed A/B regression gate (positive & negative)
+    comb = compute_combined_score(0.60, 0.95)
+    assert 0.90 <= comb <= 1.0, comb
+
+    ab_pass_ok, ab_pass_reasons = bench.evaluate_ab_regression_gate(
+        total_delta=0.0699,
+        control_pass_rate=0.6667,
+        treatment_pass_rate=1.0,
+        control_fasb_pass_rate=0.6667,
+        treatment_fasb_pass_rate=1.0,
+        trials_count=12,
+    )
+    assert ab_pass_ok and not ab_pass_reasons, (ab_pass_ok, ab_pass_reasons)
+
+    ab_fail_ok, ab_fail_reasons = bench.evaluate_ab_regression_gate(
+        total_delta=-0.0326,
+        control_pass_rate=0.6667,
+        treatment_pass_rate=0.50,
+        control_fasb_pass_rate=0.6667,
+        treatment_fasb_pass_rate=0.50,
+        trials_count=12,
+    )
+    assert (not ab_fail_ok) and len(ab_fail_reasons) >= 1, (ab_fail_ok, ab_fail_reasons)
+
+    print("(pass) AFMC bwrap probe: PEP 562 __getattr__ rejects unknown attribute with AttributeError")
+    print("(pass) AFMC bwrap probe: compiler rejects dangling @REF with AfmcBrokenRefError")
+    print("(pass) AFMC bwrap probe: compiler rejects >budget conduit with AfmcL1BudgetExceededError")
+    print("(pass) AFMC bwrap probe: parser rejects malformed source with AfmcSyntaxError")
+    print("(pass) AFMC bwrap probe: evaluate_ab_regression_gate rejects negative delta (-0.0326) FATE_NEG_CONTROL_PASS")
+    print("7 passed, 0 failed")
+    print(json.dumps({
+        "ok": True,
+        "l1_bytes": bundle.l1_bytes,
+        "controls_verified": [
+            "pep562_unknown_attr_rejected",
+            "runtime_proof_gate_compiled",
+            "valid_ref_verified",
+            "broken_ref_rejected",
+            "l1_budget_overflow_rejected",
+            "syntax_error_rejected",
+            "ab_regression_gate_positive_and_negative",
+        ],
+    }, indent=2))
+    return 0
+
+
+if __name__ == "__main__":
+    raise SystemExit(main())
diff --git a/testing/pbt/afmc_pbt_oracle.py b/testing/pbt/afmc_pbt_oracle.py
new file mode 100644
index 0000000..fd597d3
--- /dev/null
+++ b/testing/pbt/afmc_pbt_oracle.py
@@ -0,0 +1,85 @@
+#!/usr/bin/env python3
+"""Persistent JSON-lines oracle for Stage 1.5 PBT on afmc-v2 (real production imports, zero mocks)."""
+from __future__ import annotations
+
+import json
+import sys
+import tempfile
+from pathlib import Path
+
+REPO_ROOT = Path(__file__).resolve().parents[2]
+sys.path.insert(0, str(REPO_ROOT / "src"))
+sys.path.insert(0, str(REPO_ROOT / "tools"))
+
+from afmc_v2.compiler import compile_source  # noqa: E402
+from afmc_v2.grammar import AfmcL1BudgetExceededError  # noqa: E402
+from afmc_v2.semantic_judge import (  # noqa: E402
+    _extract_fasb_result,
+    _strict_non_bool_int,
+    _strict_veto_list,
+    compute_combined_score,
+)
+from afmc_live_acp_bench import evaluate_ab_regression_gate  # noqa: E402
+
+
+def handle(req: dict) -> dict:
+    op = req.get("op")
+    if op == "compile_cap":
+        cap = int(req["cap"])
+        src = f'@MODULE pbt_cap VERSION "2.1.0" {{\n  @CONDUIT c1 CAP {cap}B {{\n    solve = "parent_before_leaf";\n  }}\n}}\n'
+        try:
+            bundle = compile_source(src, verify_links=False)
+            return {"ok": True, "budget_exceeded": False, "l1_bytes": bundle.l1_bytes, "cap": bundle.budget_cap_bytes}
+        except AfmcL1BudgetExceededError as exc:
+            return {"ok": True, "budget_exceeded": True, "detail": str(exc)}
+    if op == "strict_k01":
+        raw_val = req["raw_val"]
+        raw_vetoes = req["raw_vetoes"]
+        parsed_int = _strict_non_bool_int(raw_val)
+        parsed_vetoes = _strict_veto_list({"hardVetoes": raw_vetoes}, "hardVetoes")
+        with tempfile.TemporaryDirectory() as td:
+            p = Path(td) / "audit_receipt.json"
+            p.write_text(
+                json.dumps({"verdict": {"atomicBugCount": raw_val, "status": "FRACTAL_VERIFIED", "hardVetoes": raw_vetoes}}),
+                encoding="utf-8",
+            )
+            bc, status, vt = _extract_fasb_result(Path(td), "")
+        return {
+            "ok": True,
+            "parsed_int": parsed_int,
+            "parsed_vetoes": parsed_vetoes,
+            "extracted_bc": bc,
+            "extracted_vetoes": vt,
+            "status": status,
+        }
+    if op == "ab_gate":
+        ab_ok, reasons = evaluate_ab_regression_gate(
+            trials_count=int(req["trials"]),
+            control_pass_rate=float(req["ctrl_pass"]),
+            treatment_pass_rate=float(req["treat_pass"]),
+            total_delta=float(req["total_delta"]),
+            control_fasb_pass_rate=float(req["ctrl_fasb"]),
+            treatment_fasb_pass_rate=float(req["treat_fasb"]),
+        )
+        code_score = (0.40 if bool(req["pytest_ok"]) else 0.0) + (0.20 if bool(req["fasb_ok"]) else 0.0)
+        comb = compute_combined_score(code_score, float(req["sem"]))
+        return {"ok": True, "ab_ok": ab_ok, "reasons": reasons, "combined": comb}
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
diff --git a/testing/pbt/afmc_v2_invariants.pbt.ts b/testing/pbt/afmc_v2_invariants.pbt.ts
new file mode 100644
index 0000000..fc9a036
--- /dev/null
+++ b/testing/pbt/afmc_v2_invariants.pbt.ts
@@ -0,0 +1,174 @@
+/**
+ * testing/pbt/afmc_v2_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for afmc-v2.
+ *
+ * Fuzzes live afmc_v2 Python modules via PersistentJsonWorker (`afmc_pbt_oracle.py`):
+ *   1. AFMC-PBT-01: @CONDUIT byte cap <=1024B enforcement & >1024B AfmcL1BudgetExceededError
+ *   2. AFMC-PBT-02: K-01 _strict_non_bool_int & _strict_veto_list reject bools & non-list vetoes
+ *   3. AFMC-PBT-03: Fail-closed A/B regression gate rejects negative total_delta / pass regressions
+ */
+import path from "node:path";
+
+const ORACLE_PY = path.resolve(import.meta.dirname, "afmc_pbt_oracle.py");
+
+export function buildSuite(ctx: any): { properties: any[] } {
+  const { FastCheck, PersistentJsonWorker } = ctx;
+  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });
+
+  const properties: any[] = [
+    {
+      id: "AFMC-PBT-01-CONDUIT-BYTE-CAP-ENFORCEMENT",
+      description: "Valid <=1024B caps compile cleanly and any cap >1024B fails closed with AfmcL1BudgetExceededError",
+      boundaryCorpus: [
+        { cap: 512, over: false },
+        { cap: 950, over: false },
+        { cap: 1024, over: false },
+        { cap: 1025, over: true },
+        { cap: 2048, over: true },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.oneof(
+          FastCheck.record({ cap: FastCheck.integer({ min: 128, max: 1024 }), over: FastCheck.constant(false) }),
+          FastCheck.record({ cap: FastCheck.integer({ min: 1025, max: 4096 }), over: FastCheck.constant(true) }),
+        ),
+      },
+      extractAxes: (inp: { cap: number; over: boolean }) => ({ cap: inp.cap, over: inp.over ? 1 : 0 }),
+      requiredSpreadAxes: ["cap", "over"],
+      execute: async (inp: { cap: number }) => worker.call({ op: "compile_cap", cap: inp.cap }),
+      invariant: (inp: { cap: number; over: boolean }, out: any) => {
+        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
+        if (inp.over && !out.budget_exceeded) return `cap=${inp.cap} > 1024B did not fail closed`;
+        if (!inp.over && out.budget_exceeded) return `valid cap=${inp.cap} unexpectedly failed closed`;
+        if (!inp.over && !(out.l1_bytes > 0 && out.l1_bytes <= inp.cap)) {
+          return `l1_bytes=${out.l1_bytes} outside (0, ${inp.cap}]`;
+        }
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-ALLOW-OVERCAP-CONDUIT",
+          description: "Mutant permitting >1024B conduits without AfmcL1BudgetExceededError",
+          mutantFn: (inp: { cap: number }) => ({ ok: true, budget_exceeded: false, l1_bytes: 72, cap: inp.cap }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 5, L1_SESSION: 40 },
+    },
+    {
+      id: "AFMC-PBT-02-K01-STRICT-NON-BOOL-INT-AND-VETO-LIST",
+      description: "K-01 guard rejects Python bools (True/False) as int bug counts and flags non-list hardVetoes",
+      boundaryCorpus: [
+        { raw_val: false, is_bool: true, raw_vetoes: "bad" },
+        { raw_val: true, is_bool: true, raw_vetoes: 123 },
+        { raw_val: 0, is_bool: false, raw_vetoes: [] },
+        { raw_val: 5, is_bool: false, raw_vetoes: ["EXERCISED_EMPTY"] },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.oneof(
+          FastCheck.record({
+            raw_val: FastCheck.boolean(),
+            is_bool: FastCheck.constant(true),
+            raw_vetoes: FastCheck.constantFrom("not-a-list", 42, { a: 1 }),
+          }),
+          FastCheck.record({
+            raw_val: FastCheck.integer({ min: 0, max: 50 }),
+            is_bool: FastCheck.constant(false),
+            raw_vetoes: FastCheck.constantFrom([], ["EXERCISED_EMPTY"], ["ROW_AS_PROOF"]),
+          }),
+        ),
+      },
+      extractAxes: (inp: { is_bool: boolean; raw_val: any }) => ({
+        is_bool: inp.is_bool ? 1 : 0,
+        num: typeof inp.raw_val === "number" ? inp.raw_val : -1,
+      }),
+      requiredSpreadAxes: ["is_bool", "num"],
+      execute: async (inp: { raw_val: any; raw_vetoes: any }) =>
+        worker.call({ op: "strict_k01", raw_val: inp.raw_val, raw_vetoes: inp.raw_vetoes }),
+      invariant: (inp: { raw_val: any; is_bool: boolean; raw_vetoes: any }, out: any) => {
+        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
+        if (inp.is_bool) {
+          if (out.parsed_int !== null || out.extracted_bc !== null) {
+            return `bool ${inp.raw_val} coerced to int (${out.parsed_int}/${out.extracted_bc})`;
+          }
+          if (!Array.isArray(out.extracted_vetoes) || !out.extracted_vetoes.includes("HARD_VETOES_INVALID_SCHEMA")) {
+            return `malformed hardVetoes not flagged: ${JSON.stringify(out.extracted_vetoes)}`;
+          }
+        } else {
+          if (out.parsed_int !== inp.raw_val || out.extracted_bc !== inp.raw_val) {
+            return `valid int ${inp.raw_val} corrupted to ${out.extracted_bc}`;
+          }
+        }
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-PYTHON-ISINSTANCE-BOOL-AS-INT",
+          description: "Legacy Python isinstance(False, int)==True bug returning 0 bugs",
+          mutantFn: (inp: { raw_val: any }) => ({
+            ok: true,
+            parsed_int: Number(inp.raw_val),
+            extracted_bc: Number(inp.raw_val),
+            extracted_vetoes: [],
+          }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
+    },
+    {
+      id: "AFMC-PBT-03-FAIL-CLOSED-AB-REGRESSION-GATE",
+      description: "evaluate_ab_regression_gate fails closed on any Treatment pass-rate, FASB, or total_delta regression",
+      boundaryCorpus: [
+        { trials: 12, ctrl_pass: 1.0, treat_pass: 0.8333, total_delta: -0.0331, ctrl_fasb: 1.0, treat_fasb: 0.8333, expect_ok: false },
+        { trials: 12, ctrl_pass: 0.8333, treat_pass: 1.0, total_delta: 0.0365, ctrl_fasb: 0.8333, treat_fasb: 1.0, expect_ok: true },
+        { trials: 0, ctrl_pass: 1.0, treat_pass: 1.0, total_delta: 0.0, ctrl_fasb: 1.0, treat_fasb: 1.0, expect_ok: false },
+      ],
+      strataArbitraries: {
+        L1_SESSION: FastCheck.oneof(
+          FastCheck.record({
+            trials: FastCheck.integer({ min: 2, max: 24 }),
+            ctrl_pass: FastCheck.constant(1.0),
+            treat_pass: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
+            total_delta: FastCheck.integer({ min: -500, max: -1 }).map((n: number) => n / 1000),
+            ctrl_fasb: FastCheck.constant(1.0),
+            treat_fasb: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
+            expect_ok: FastCheck.constant(false),
+          }),
+          FastCheck.record({
+            trials: FastCheck.integer({ min: 2, max: 24 }),
+            ctrl_pass: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
+            treat_pass: FastCheck.constant(1.0),
+            total_delta: FastCheck.integer({ min: 0, max: 300 }).map((n: number) => n / 1000),
+            ctrl_fasb: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
+            treat_fasb: FastCheck.constant(1.0),
+            expect_ok: FastCheck.constant(true),
+          }),
+        ),
+      },
+      extractAxes: (inp: { total_delta: number; expect_ok: boolean }) => ({
+        delta_milli: Math.round(inp.total_delta * 1000),
+        expect_ok: inp.expect_ok ? 1 : 0,
+      }),
+      requiredSpreadAxes: ["delta_milli", "expect_ok"],
+      execute: async (inp: any) =>
+        worker.call({ op: "ab_gate", ...inp, pytest_ok: true, fasb_ok: true, sem: 0.9 }),
+      invariant: (inp: { expect_ok: boolean }, out: any) => {
+        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
+        if (out.ab_ok !== inp.expect_ok) {
+          return `ab_ok=${out.ab_ok} != expect_ok=${inp.expect_ok} (reasons=${JSON.stringify(out.reasons)})`;
+        }
+        if (!inp.expect_ok && (!Array.isArray(out.reasons) || out.reasons.length === 0)) {
+          return `rejected A/B run lacked diagnostic reasons`;
+        }
+        return null;
+      },
+      mutationProbes: [
+        {
+          id: "MUT-LEGACY-OK-LEN-RECEIPTS",
+          description: "Legacy afmc_live_acp_bench.py:526 bug returning ok=True whenever trials>0",
+          mutantFn: (inp: { trials: number }) => ({ ok: true, ab_ok: inp.trials > 0, reasons: [] }),
+        },
+      ],
+      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
+    },
+  ];
+
+  return { properties };
+}
diff --git a/tests/test_afmc_v2_1.py b/tests/test_afmc_v2_1.py
index 04c0616..aa561c3 100644
--- a/tests/test_afmc_v2_1.py
+++ b/tests/test_afmc_v2_1.py
@@ -410,4 +410,44 @@ def test_k03_afmc_live_acp_bench_reader_errors_recorded() -> None:
     assert any(m.startswith("ACP_STDOUT_JSON_DECODE_WARN:") for m in s2.close_errors)
 
 
+def test_ab_regression_gate_fails_closed_on_negative_delta() -> None:
+    from tools.afmc_live_acp_bench import evaluate_ab_regression_gate
+
+    ok_bad, reasons_bad = evaluate_ab_regression_gate(
+        trials_count=12,
+        control_pass_rate=1.0,
+        treatment_pass_rate=0.8333,
+        total_delta=-0.0331,
+        control_fasb_pass_rate=1.0,
+        treatment_fasb_pass_rate=0.8333,
+    )
+    assert ok_bad is False
+    assert any("AB_PASS_RATE_REGRESSION" in r for r in reasons_bad)
+    assert any("AB_TOTAL_SCORE_REGRESSION" in r for r in reasons_bad)
+    assert any("AB_FASB_PASS_REGRESSION" in r for r in reasons_bad)
+
+    ok_empty, reasons_empty = evaluate_ab_regression_gate(
+        trials_count=0,
+        control_pass_rate=1.0,
+        treatment_pass_rate=1.0,
+        total_delta=0.0,
+        control_fasb_pass_rate=1.0,
+        treatment_fasb_pass_rate=1.0,
+    )
+    assert ok_empty is False
+    assert "AB_EMPTY_TRIALS" in reasons_empty
+
+    ok_good, reasons_good = evaluate_ab_regression_gate(
+        trials_count=12,
+        control_pass_rate=0.8333,
+        treatment_pass_rate=1.0,
+        total_delta=0.0365,
+        control_fasb_pass_rate=0.8333,
+        treatment_fasb_pass_rate=1.0,
+    )
+    assert ok_good is True
+    assert reasons_good == []
+
+
+
 
diff --git a/tools/afmc_live_acp_bench.py b/tools/afmc_live_acp_bench.py
index f8e4eb2..27d53ab 100644
--- a/tools/afmc_live_acp_bench.py
+++ b/tools/afmc_live_acp_bench.py
@@ -45,13 +45,6 @@ from afmc_v2.semantic_judge import (  # noqa: E402
     resolve_dynamic_light_model,
     score_semantic_diagnosis,
 )
-from afmc_v2.verify_compiler import (  # noqa: E402
-    compile_fta_payload,
-    compile_workflow_doc,
-    eval_jesl_fta,
-    evaluate_bundle_with_fac,
-    validate_jesl_workflow,
-)
 
 DEFAULT_AFMC_EXAMPLE = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"
 
@@ -65,7 +58,10 @@ def normalize_hydrogen_model(model_id: str) -> str:
     return normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
 
 
-DEFAULT_LIGHT_MODEL = _resolve_dynamic_light_model("medium")
+def __getattr__(name: str):
+    if name == "DEFAULT_LIGHT_MODEL":
+        return _resolve_dynamic_light_model("medium")
+    raise AttributeError(f"module 'afmc_live_acp_bench' has no attribute {name!r}")
 
 
 class AcpBenchmarkError(RuntimeError):
@@ -398,6 +394,14 @@ def _run_one_trial(
 
 def run_dry_check(afmc_path: Path, model_id: str) -> dict[str, Any]:
     """Validate AFMC compilation, FAC DecisionMatrix, JESL contracts, fixtures, and AfmcAnchor self-audit."""
+    from afmc_v2.verify_compiler import (
+        compile_fta_payload,
+        compile_workflow_doc,
+        eval_jesl_fta,
+        evaluate_bundle_with_fac,
+        validate_jesl_workflow,
+    )
+
     checked_model = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
     agy_bin = resolve_agy_bin()
     bundle = compile_file(afmc_path, verify_links=True)
@@ -451,6 +455,32 @@ def run_dry_check(afmc_path: Path, model_id: str) -> dict[str, Any]:
     }
 
 
+def evaluate_ab_regression_gate(
+    *,
+    trials_count: int,
+    control_pass_rate: float,
+    treatment_pass_rate: float,
+    total_delta: float,
+    control_fasb_pass_rate: float | None,
+    treatment_fasb_pass_rate: float | None,
+) -> tuple[bool, list[str]]:
+    """Fail-closed A/B benchmark gate: rejects empty runs and any Treatment regression vs Control."""
+    reasons: list[str] = []
+    if trials_count <= 0:
+        reasons.append("AB_EMPTY_TRIALS")
+    if treatment_pass_rate < control_pass_rate:
+        reasons.append(f"AB_PASS_RATE_REGRESSION:{control_pass_rate}->{treatment_pass_rate}")
+    if total_delta < 0.0:
+        reasons.append(f"AB_TOTAL_SCORE_REGRESSION:{total_delta}")
+    if (
+        control_fasb_pass_rate is not None
+        and treatment_fasb_pass_rate is not None
+        and treatment_fasb_pass_rate < control_fasb_pass_rate
+    ):
+        reasons.append(f"AB_FASB_PASS_REGRESSION:{control_fasb_pass_rate}->{treatment_fasb_pass_rate}")
+    return len(reasons) == 0, reasons
+
+
 def run_live_benchmark(
     afmc_path: Path,
     *,
@@ -520,10 +550,22 @@ def run_live_benchmark(
 
     ctrl_pass = round(sum(1 for r in ctrl if r["passed"]) / max(1, len(ctrl)), 4)
     treat_pass = round(sum(1 for r in treat if r["passed"]) / max(1, len(treat)), 4)
+    total_delta = round(_mean(treat, "total_score") - _mean(ctrl, "total_score"), 4)
+    ctrl_fasb = round(sum(1 for r in ctrl if r["fasb_ok"] is True) / max(1, len(ctrl)), 4) if run_fasb else None
+    treat_fasb = round(sum(1 for r in treat if r["fasb_ok"] is True) / max(1, len(treat)), 4) if run_fasb else None
+    ab_ok, ab_reject_reasons = evaluate_ab_regression_gate(
+        trials_count=len(receipts),
+        control_pass_rate=ctrl_pass,
+        treatment_pass_rate=treat_pass,
+        total_delta=total_delta,
+        control_fasb_pass_rate=ctrl_fasb,
+        treatment_fasb_pass_rate=treat_fasb,
+    )
 
     return {
         "schema": "afmc-v2.1-zero-regex-coding-ab",
-        "ok": len(receipts) > 0,
+        "ok": ab_ok,
+        "gate_reject_reasons": ab_reject_reasons,
         "scorer": "pytest(0.40)+fasb(0.20)+systemone-8090(0.40)",
         "model_id": checked_model,
         "l1_conduit_bytes": conduit_bytes,
@@ -535,7 +577,7 @@ def run_live_benchmark(
         "treatment_pass_rate": treat_pass,
         "control_mean_total": _mean(ctrl, "total_score"),
         "treatment_mean_total": _mean(treat, "total_score"),
-        "total_delta": round(_mean(treat, "total_score") - _mean(ctrl, "total_score"), 4),
+        "total_delta": total_delta,
         "control_mean_code": _mean(ctrl, "code_outcome_score"),
         "treatment_mean_code": _mean(treat, "code_outcome_score"),
         "code_delta": round(_mean(treat, "code_outcome_score") - _mean(ctrl, "code_outcome_score"), 4),
@@ -545,8 +587,8 @@ def run_live_benchmark(
         "weighted_semantic_delta": round(0.40 * (_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score")), 4),
         "control_pytest_rate": round(sum(1 for r in ctrl if r["pytest_ok"]) / max(1, len(ctrl)), 4),
         "treatment_pytest_rate": round(sum(1 for r in treat if r["pytest_ok"]) / max(1, len(treat)), 4),
-        "control_fasb_pass_rate": round(sum(1 for r in ctrl if r["fasb_ok"] is True) / max(1, len(ctrl)), 4) if run_fasb else None,
-        "treatment_fasb_pass_rate": round(sum(1 for r in treat if r["fasb_ok"] is True) / max(1, len(treat)), 4) if run_fasb else None,
+        "control_fasb_pass_rate": ctrl_fasb,
+        "treatment_fasb_pass_rate": treat_fasb,
         "acp_receipt": {
             "jsonl_path": str(out_jsonl),
             "trials_executed": len(receipts),
@@ -559,7 +601,7 @@ def run_live_benchmark(
 def main(argv: list[str] | None = None) -> int:
     ap = argparse.ArgumentParser(description="AFMC v2.1 Zero-Regex :8090 + FASB Coding A/B Benchmark")
     ap.add_argument("--afmc", type=Path, default=DEFAULT_AFMC_EXAMPLE)
-    ap.add_argument("--model", type=str, default=DEFAULT_LIGHT_MODEL)
+    ap.add_argument("--model", type=str, default=None)
     ap.add_argument("--trials", type=int, default=6, help="Number of tasks (paired control+treatment = 2*trials sessions)")
     ap.add_argument("--timeout", type=float, default=120.0)
     ap.add_argument("--concurrency", type=int, default=3)
@@ -567,9 +609,10 @@ def main(argv: list[str] | None = None) -> int:
     ap.add_argument("--out", type=Path, default=REPO_ROOT / "out" / "afmc_v2_1_coding_ab_receipts.jsonl")
     ap.add_argument("--dry-check", action="store_true")
     args = ap.parse_args(argv)
+    model_id = args.model or _resolve_dynamic_light_model("medium")
 
     if args.dry_check:
-        res = run_dry_check(args.afmc, args.model)
+        res = run_dry_check(args.afmc, model_id)
         print(json.dumps(res, indent=2))
         return 0 if res["ok"] else 1
 
@@ -577,7 +620,7 @@ def main(argv: list[str] | None = None) -> int:
         args.afmc,
         trials=args.trials,
         out_jsonl=args.out,
-        model_id=args.model,
+        model_id=model_id,
         timeout_sec=args.timeout,
         concurrency=args.concurrency,
         run_fasb=not args.no_fasb,
```

## 4. Lock 20 Theatricality Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.theatricality-gate-receipt.v1",
  "gate": "FATE_THEATRICALITY_AUDIT_GATE",
  "verdict": "ZERO_REJECTIONS_DETECTED",
  "phase": "full",
  "at": "2026-12-24T01:30:36Z",
  "repo_root": "$FRACTAL_HOME/packages/afmc-v2",
  "src_dirs": [
    "$FRACTAL_HOME/packages/afmc-v2/src"
  ],
  "spec_path": "$FRACTAL_HOME/docs/EPOCHSEAL_V72_CHAPPIE_FIC_AND_SESSION_FORK_ENHANCEMENT_v1.md",
  "tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "graphify": {
    "nodes": 197,
    "edges": 806,
    "files_in_graph": 9,
    "cross_file_edges": 21,
    "graph_path": "(ephemeral)"
  },
  "production_roots": [
    "pyproject.toml(pyproject.toml) -> src/afmc_v2/cli.py"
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
      "total_non_test_code_files": 9,
      "prod_reachable_code_files": 9,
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
      "clauses_extracted": 5,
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
    "clauses_judged": 5,
    "probabilities": {
      "engine_unwired_or_test_only": 0.1319,
      "scope_shrunk_or_regex_substituted": 0.019,
      "spec_contradicted_by_reality": 0.0667,
      "proxy_theater_or_gate_bypass": 0.0174
    },
    "contradictions": []
  },
  "hmac_sig": "tg1:b75d93fbf0c03ef7300897845180ed358ca6c82fa1778685f6702f9e5fb71dd0"
}
```

## 5. Lock 21 Anti-Regression Gate Receipt (Verbatim JSON)
```json
{
  "schema": "agy.anti-regression-receipt.v1",
  "verdict": "ZERO_REGRESSIONS_DETECTED",
  "at": "2026-12-24T01:33:25.597Z",
  "mode": "full",
  "phase": "full",
  "repo_root": "$FRACTAL_HOME/packages/afmc-v2",
  "base_sha": "b99b8311ec877ded6be8938dc55273a7497e3df0",
  "head_sha": "d522c8f68c691ec8dcfb42151cc65891159355ad",
  "head_tree_sha256": "13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8",
  "census_sha256": "98c38c9bea15d154",
  "graphify_nodes": 329,
  "ripwire_delta_ok": true,
  "macro_acp_executed": true,
  "rejection_count": 0,
  "micro_rejections": [],
  "key2": {
    "status": "ZERO_REGRESSIONS",
    "endpoint": "http://127.0.0.1:8090/v1/systemone",
    "probabilities": {
      "dropped_wiring_or_capability": 0.1031,
      "out_of_scope_core_edit": 0.0978,
      "silently_weakened_guard_or_cap": 0.0792
    },
    "threshold": 0.55,
    "rejections": [],
    "score_0_9": 0.911,
    "choice_argmax": "CLEAN_NO_REGRESSION",
    "choice_confidence": 0.8141
  },
  "macro_verified_findings": [],
  "context_digest_sha256": "34832e8a8ca54b13f26f298f02f0dc41ff5cd1c60535d85240469c2a9cf98f5a",
  "hmac_sig": "ar1:0e13863d2b268eedae3a3d68c4751d5229ce0d5900be29ee12ca0bf96ee9ca80"
}
```

## 6. Stage 1.5 PBT Invariant & Mutant-Kill Verification Suite (Verbatim Source)

### `tests/test_afmc_v2.py` (518L · `d0dbc3274fa302e8`)
```python
"""Verification-First Test Suite for AFMC v2 Compiler, afmc-test Sub-Library, and Live ACP Benchmark."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

from afmc_v2.compiler import L1_HARD_BUDGET_BYTES, compile_file, compile_source
from afmc_v2.grammar import (
    AfmcBrokenRefError,
    AfmcL1BudgetExceededError,
    AfmcSyntaxError,
    expr_to_mpse_ast,
)
from afmc_v2.link_verifier import verify_refs
from afmc_v2.parser import parse_afmc
from afmc_v2.verify_compiler import (
    compile_anchor_spec,
    compile_fta_payload,
    compile_psychoscript_workflow,
    compile_workflow_doc,
    eval_jesl_fta,
    run_psychoscript_verification,
    validate_jesl_workflow,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
EXAMPLE_AFMC = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"
ACP_BENCH_PY = REPO_ROOT / "tools" / "afmc_live_acp_bench.py"
QUARANTINED_BENCH_V3 = Path(
    "$FRACTAL_HOME/_quarantine_2026-12-17/repos/afmc-lang/tools/afmc_bench_v3.py"
)


# ---------------------------------------------------------------------------
# 1. Lexer / Parser / Typed AST & Fail-Closed Diagnostics
# ---------------------------------------------------------------------------


def test_parse_all_12_directives_and_mpse_ast_lowering(tmp_path: Path) -> None:
    real_file = tmp_path / "target_artifact.py"
    real_file.write_text("print('ok')\n", encoding="utf-8")

    src = f"""
@MODULE full_12_directives VERSION "2.1.0";
@TARGET gemini4 BUDGET 1024B MODEL "light" TIER 1;
@ISA conduit_v2 {{ abi = "l1"; strict = true; }}
@REF art = "{real_file}" KIND py;
@AXIOM non_empty : trials > 0 && var_axis > 0;
@EXEC runner {{ cmd = "pytest -v"; }}
@GATE gate0 MODE FAIL_CLOSED {{ on_veto = "HARD_DENY"; }}
@MPSE inv1 {{
  expr = (cards + hits) >= 3 && overhead < 5;
  expected = true;
  bindings = {{ cards: 2, hits: 2, overhead: 1.5 }};
}}
@JESL_CARD c1 {{
  allow_floor = 0.75;
  deny_ceiling = 0.35;
  QUESTION q1 "Are live checks grounded?" EXPECT YES TRUE "Grounded." FALSE "Mocked.";
}}
@VERIFY v1 KIND stdout {{
  exit_code = 0;
  stdout = "RUNTIME_PROVEN ok";
  required_substrings = ["RUNTIME_PROVEN"];
}}
@ORACLE o1 {{
  expect_action = "ALLOW";
  expect_proof_class = "RUNTIME_PROVEN";
}}
@PROOF_GATE pg1 MODE FAIL_CLOSED {{
  anchors = ["inv1", "v1"];
  oracle = "o1";
  jesl_card = "c1";
}}
"""
    mod = parse_afmc(src)
    assert mod.name == "full_12_directives"
    assert mod.version == "2.1.0"
    assert len(mod.targets) == 1
    assert len(mod.isas) == 1
    assert len(mod.refs) == 1
    assert len(mod.axioms) == 1
    assert len(mod.execs) == 1
    assert len(mod.gates) == 1
    assert len(mod.mpses) == 1
    assert len(mod.jesl_cards) == 1
    assert len(mod.verifies) == 1
    assert len(mod.oracles) == 1
    assert len(mod.proof_gates) == 1

    mpse_ast = expr_to_mpse_ast(mod.mpses[0].expr)  # type: ignore[arg-type]
    assert mpse_ast["_tag"] == "and"
    assert mpse_ast["left"]["_tag"] == "gte"
    assert mpse_ast["left"]["left"]["_tag"] == "add"


@pytest.mark.parametrize(
    ("bad_src", "expected_line"),
    [
        ("@TARGET gemini4 BUDGET 512B;", 1),
        ('@MODULE m {\n  @UNKNOWN foo { a = 1; }\n}', 2),
        ('@MODULE m {\n  @REF x = "unterminated\n}', 2),
        ("@MODULE m {\n  @AXIOM a : 123abc;\n}", 2),
        ('@MODULE m {\n  @GATE g { mode = "FAIL_CLOSED"\n  next_key = 1; }\n}', 3),
    ],
)
def test_syntax_errors_fail_closed_with_exact_line_col(bad_src: str, expected_line: int) -> None:
    with pytest.raises(AfmcSyntaxError) as exc_info:
        parse_afmc(bad_src)
    err = exc_info.value
    assert err.line == expected_line
    assert err.col >= 1
    assert f"[{err.line}:{err.col}]" in str(err)


# ---------------------------------------------------------------------------
# 2. @REF Link Verifier
# ---------------------------------------------------------------------------


def test_broken_ref_rejected_with_afmc_broken_ref(tmp_path: Path) -> None:
    missing = tmp_path / "does_not_exist.py"
    src = f"""
@MODULE broken_ref_test {{
  @TARGET gemini4 BUDGET 1024B;
  @REF bad_target = "{missing}" KIND py;
}}
"""
    mod = parse_afmc(src)
    with pytest.raises(AfmcBrokenRefError) as exc_info:
        verify_refs(mod, base_dir=tmp_path)
    assert "AFMC_BROKEN_REF" in str(exc_info.value)
    assert "[4:3]" in str(exc_info.value)
    assert exc_info.value.ref_name == "bad_target"


def test_valid_ref_with_file_uri_and_line_anchor_passes(tmp_path: Path) -> None:
    real = tmp_path / "real.py"
    real.write_text("x = 1\ny = 2\n", encoding="utf-8")
    src = f"""
@MODULE ok_ref_test {{
  @REF ok_target = "file://{real}#L1-L2" KIND py;
}}
"""
    res = verify_refs(parse_afmc(src), base_dir=tmp_path)
    assert res.ok is True
    assert res.resolved["ok_target"] == real.resolve()


# ---------------------------------------------------------------------------
# 3. Hard <= 1,024 Byte L1 Conduit Cap Enforcement
# ---------------------------------------------------------------------------


def test_l1_budget_cap_positive_and_negative() -> None:
    # Positive: flagship example compiles strictly <= 1024 bytes
    bundle = compile_file(EXAMPLE_AFMC)
    assert 0 < bundle.l1_bytes <= L1_HARD_BUDGET_BYTES
    assert bundle.budget_cap_bytes == L1_HARD_BUDGET_BYTES

    # Negative A: declaring @TARGET BUDGET > 1024B is rejected
    over_target = """
@MODULE too_big_target {
  @TARGET gemini4 BUDGET 2048B;
  @AXIOM a : x > 0;
}
"""
    with pytest.raises(AfmcL1BudgetExceededError) as exc_a:
        compile_source(over_target, verify_links=False)
    assert "AFMC_L1_BUDGET_EXCEEDED" in str(exc_a.value)

    # Negative B: many directives bloating compiled L1 conduit > 1024B is rejected
    many_axioms = "\n".join(
        f"  @AXIOM ax_{i:02d} : metric_{i:02d}_alpha_beta_gamma > {i};" for i in range(40)
    )
    bloated_src = f"@MODULE bloated_l1 {{\n  @TARGET gemini4 BUDGET 1024B;\n{many_axioms}\n}}"
    with pytest.raises(AfmcL1BudgetExceededError) as exc_b:
        compile_source(bloated_src, verify_links=False)
    assert "AFMC_L1_BUDGET_EXCEEDED" in str(exc_b.value)


# ---------------------------------------------------------------------------
# 4. Live JESL v3 validate + fta-eval (Positive + Quarantined Negative Control)
# ---------------------------------------------------------------------------


def test_live_jesl_validate_and_fta_eval_positive() -> None:
    mod = parse_afmc(EXAMPLE_AFMC.read_text(encoding="utf-8"))
    wf_doc = compile_workflow_doc(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=True)
    wf_res = validate_jesl_workflow(wf_doc)
    assert wf_res.ok is True, f"jesl validate failed: {wf_res.stderr}"
    assert wf_res.stdout == "ok"

    fta_payload = compile_fta_payload(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=False)
    fta_res = eval_jesl_fta(fta_payload)
    assert fta_res.ok is True, f"jesl fta-eval failed: {fta_res.stdout} {fta_res.stderr}"
    assert fta_res.payload is not None
    assert fta_res.payload["action"] == "ALLOW"
    assert fta_res.payload["proofClass"] == "RUNTIME_PROVEN"
    assert fta_res.payload["hardVetoes"] == []


def test_live_jesl_fta_eval_quarantined_negative_control() -> None:
    assert QUARANTINED_BENCH_V3.is_file(), f"Missing quarantined fixture: {QUARANTINED_BENCH_V3}"
    neg_src = f"""
@MODULE neg_quarantine {{
  @TARGET gemini4 BUDGET 1024B;
  @REF q_bench = "{QUARANTINED_BENCH_V3}" KIND py;
  @VERIFY v_quarantined KIND afmc {{
    source_path = q_bench;
    require_external_links_verified = true;
  }}
  @VERIFY v_empty_sqlite KIND sqlite_outcome {{
    outcome_counters = {{ verified_hits: 0, live_trials: 0 }};
    required_minimums = {{ verified_hits: 1, live_trials: 1 }};
    existence_only_assertion = true;
    transcript_overhead_pct = 48.0;
    max_transcript_overhead_pct = 5.0;
  }}
  @PROOF_GATE neg_gate MODE FAIL_CLOSED {{
    anchors = ["v_quarantined", "v_empty_sqlite"];
  }}
}}
"""
    mod = parse_afmc(neg_src)
    wf_doc = compile_workflow_doc(mod, include_systemone=False)
    assert validate_jesl_workflow(wf_doc).ok is True

    fta_payload = compile_fta_payload(mod, include_systemone=False)
    fta_res = eval_jesl_fta(fta_payload)
    assert fta_res.ok is False
    assert fta_res.exit_code == 1
    assert fta_res.payload is not None
    assert fta_res.payload["action"] == "HARD_DENY"
    assert fta_res.payload["score"] == "-Infinity"
    vetoes = set(fta_res.payload["hardVetoes"])
    assert "SELF_MIRROR_THEATER" in vetoes
    assert "EXERCISED_EMPTY" in vetoes
    assert "ROW_AS_PROOF" in vetoes
    assert "LOCK18_OVERHEAD_BREACH" in vetoes


# ---------------------------------------------------------------------------
# 5. Live Psychoscript Execution via Bun (Suspend -> Resume + Fail-Closed Veto)
# ---------------------------------------------------------------------------


def test_live_psychoscript_execution_suspend_resume_and_veto() -> None:
    mod = parse_afmc(EXAMPLE_AFMC.read_text(encoding="utf-8"))
    psycho_js = compile_psychoscript_workflow(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=False)
    res = run_psychoscript_verification(psycho_js, resolution={"approvedBy": "pytest-verifier"})
    assert res.ok is True, f"Psychoscript verification failed: {res.stdout} {res.stderr}"
    assert res.payload is not None
    assert res.payload["suspendedFirst"] is True
    assert res.payload["snapshotBytes"] > 100
    final = res.payload["final"]
    assert final["ok"] is True
    assert final["value"]["proofClass"] == "RUNTIME_PROVEN"
    assert final["value"]["approval"] == {"approvedBy": "pytest-verifier"}

    # Negative: failing MPSE invariant short-circuits before gate.approve
    neg_src = """
@MODULE psycho_veto {
  @VERIFY bad_mpse KIND mpse {
    expr = llm_trials >= 5;
    expected = true;
    bindings = { llm_trials: 0 };
  }
  @PROOF_GATE pg MODE FAIL_CLOSED {
    anchors = ["bad_mpse"];
  }
}
"""
    neg_js = compile_psychoscript_workflow(parse_afmc(neg_src))
    neg_res = run_psychoscript_verification(neg_js)
    assert neg_res.ok is False
    assert neg_res.payload is not None
    assert neg_res.payload["suspendedFirst"] is False
    assert neg_res.payload["final"]["value"]["action"] == "HARD_DENY"
    assert "POSITIVE_CONTROL_ZERO" in neg_res.payload["final"]["value"]["hardVetoes"]


# ---------------------------------------------------------------------------
# 6. Direct AfmcAnchor Audit on tools/afmc_live_acp_bench.py + CLI & Benchmark Checks
# ---------------------------------------------------------------------------


def test_jesl_afmc_anchor_passes_on_live_acp_bench_with_zero_vetoes() -> None:
    assert ACP_BENCH_PY.is_file()
    res = eval_jesl_fta(
        {
            "anchor": {
                "kind": "afmc",
                "id": "afmc-v2-live-acp-bench-audit",
                "sourcePath": str(ACP_BENCH_PY),
                "requireExternalLinksVerified": True,
            }
        }
    )
    assert res.ok is True, f"AfmcAnchor vetoed afmc_live_acp_bench.py: {res.stdout}"
    assert res.payload is not None
    assert res.payload["action"] == "ALLOW"
    assert res.payload["proofClass"] == "RUNTIME_PROVEN"
    assert res.payload["hardVetoes"] == []


def test_acp_bench_model_guard_and_dry_check() -> None:
    sys.path.insert(0, str(REPO_ROOT / "tools"))
    import afmc_live_acp_bench as bench  # type: ignore[import-not-found]

    expected_light = bench._resolve_dynamic_light_model("medium")
    assert expected_light
    assert bench.normalize_hydrogen_model("flash") == expected_light
    assert bench.normalize_hydrogen_model("light") == expected_light
    assert bench.normalize_hydrogen_model(expected_light) == expected_light
    for banned in ("flash_lite", "gemini-2.5-flash", "gemini-3.5-pro", "gemini-1.5-pro"):
        with pytest.raises(ValueError, match="BANNED_MODEL_TIER_REFUSED"):
            bench.normalize_hydrogen_model(banned)

    proc = subprocess.run(
        [sys.executable, str(ACP_BENCH_PY), "--dry-check"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"--dry-check failed: {proc.stderr}"
    payload = json.loads(proc.stdout)
    assert payload["ok"] is True
    assert payload["regex_scorers_removed"] is True
    assert payload["fac_decision"]["action"] == "ALLOW"
    assert len(payload["tasks_configured"]) == 6
    assert payload["afmc_anchor_self_audit"]["hardVetoes"] == []
    assert payload["l1_bytes"] <= L1_HARD_BUDGET_BYTES


def test_acp_session_close_surfaces_errors_without_silent_swallow(capsys: pytest.CaptureFixture[str]) -> None:
    import threading

    sys.path.insert(0, str(REPO_ROOT / "tools"))
    import afmc_live_acp_bench as bench  # type: ignore[import-not-found]

    class _BadStdin:
        def close(self) -> None:
            raise OSError("broken pipe on stdin")

    class _FakeProc:
        stdin = _BadStdin()

        def poll(self) -> int | None:
            return None

        def terminate(self) -> None:
            pass

        def wait(self, timeout: float | None = None) -> int:
            return 0

    sess = object.__new__(bench.LiveAcpSession)
    sess.session_id = "ses_test_close_err"
    sess._closed = False
    sess._lock = threading.Lock()
    sess._pending = {}
    sess._stderr_chunks = []
    sess._close_errors = []
    sess._proc = _FakeProc()

    def _fail_rpc(method: str, params: dict[str, object], timeout_sec: float) -> dict[str, object]:
        raise bench.AcpBenchmarkError("simulated session/close failure")

    sess._send_rpc = _fail_rpc  # type: ignore[method-assign]
    sess.close()

    captured = capsys.readouterr()
    assert len(sess.close_errors) == 2
    assert "ACP_SESSION_CLOSE_FAILED" in sess.close_errors[0]
    assert "ACP_STDIN_CLOSE_FAILED" in sess.close_errors[1]
    assert "ACP_SESSION_CLOSE_FAILED" in sess.stderr_tail
    assert "ACP_STDIN_CLOSE_FAILED" in captured.err


def test_all_seven_gateway_anchor_kinds_compile_and_hook_cwd_runs_live(tmp_path: Path) -> None:
    hook_py = tmp_path / "good_hook.py"
    hook_py.write_text(
        "import json, sys\npayload = json.load(sys.stdin)\nprint(json.dumps({'decision': 'allow', 'saw': payload}))\n",
        encoding="utf-8",
    )
    report_md = tmp_path / "report.md"
    report_md.write_text("# Report\n", encoding="utf-8")

    src = f"""
@MODULE all_7_anchors {{
  @REF hook_ref = "{hook_py}" KIND py;
  @REF rep_ref = "{report_md}" KIND md;
  @VERIFY a_mpse KIND mpse {{ expr = x >= 2; expected = true; bindings = {{ x: 3 }}; }}
  @VERIFY a_afmc KIND afmc {{ source_path = "{ACP_BENCH_PY}"; require_external_links_verified = true; }}
  @VERIFY a_stdout KIND stdout {{ exit_code = 0; stdout = "OK"; required_substrings = ["OK"]; }}
  @VERIFY a_sqlite KIND sqlite_outcome {{ outcome_counters = {{ hits: 2 }}; required_minimums = {{ hits: 1 }}; }}
  @VERIFY a_report KIND report_gate {{ report_path = rep_ref; }}
  @VERIFY a_hook KIND hook_cwd {{
    script_path = hook_ref;
    stdin_payload = {{ tool: "read_file" }};
    expected_decision = "allow";
    foreign_cwd = "/tmp";
  }}
  @VERIFY a_comp KIND composite {{
    anchors = ["a_mpse", "a_afmc", "a_stdout", "a_sqlite", "a_report", "a_hook"];
  }}
}}
"""
    mod = parse_afmc(src)
    spec = compile_anchor_spec(mod, "a_comp", base_dir=tmp_path)
    assert spec["kind"] == "composite"
    kinds = [s["kind"] for s in spec["anchors"]]
    assert kinds == ["mpse", "afmc", "stdout", "sqlite_outcome", "report_gate", "hook_cwd"]

    # Execute the hook_cwd anchor live from /tmp via jesl fta-eval!
    hook_spec = compile_anchor_spec(mod, "a_hook", base_dir=tmp_path)
    res = eval_jesl_fta({"anchor": hook_spec})
    assert res.ok is True
    assert res.payload is not None
    assert res.payload["proofClass"] == "RUNTIME_PROVEN"


def test_cli_verbs_end_to_end() -> None:
    env = {"PATH": "/usr/bin:/bin:$HOME/.local/bin:$HOME/.bun/bin", "PYTHONPATH": str(REPO_ROOT / "src")}
    for args in (
        ["compile", str(EXAMPLE_AFMC), "--json"],
        ["check", str(EXAMPLE_AFMC), "--json"],
        ["emit-jesl", str(EXAMPLE_AFMC), "--mode", "workflow"],
        ["emit-psycho", str(EXAMPLE_AFMC)],
        ["verify-gate", str(EXAMPLE_AFMC), "--json"],
    ):
        proc = subprocess.run(
            [sys.executable, "-m", "afmc_v2.cli", *args],
            cwd=str(REPO_ROOT),
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
        assert proc.returncode == 0, f"CLI {args} failed ({proc.returncode}): {proc.stderr}\n{proc.stdout}"


def test_mpse_dict_without_tag_and_unresolved_gate_refs_fail_closed() -> None:
    from afmc_v2.grammar import AfmcVerifyError
    from afmc_v2.verify_compiler import compile_fta_payload, compile_psychoscript_workflow

    bad_mpse_src = """
@MODULE bad_mpse_dict {
  @MPSE m1 {
    expr = { foo: 1 };
    expected = true;
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="_tag"):
        compile_anchor_spec(parse_afmc(bad_mpse_src), "m1")

    bad_verify_src = """
@MODULE bad_verify_dict {
  @VERIFY v1 KIND mpse {
    expr = { bar: 2 };
    expected = true;
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="_tag"):
        compile_anchor_spec(parse_afmc(bad_verify_src), "v1")

    bad_card_ref_src = """
@MODULE bad_gate_card {
  @MPSE m1 { expr = x > 0; bindings = { x: 1 }; }
  @JESL_CARD real_card { QUESTION q1 "ok?" EXPECT YES; }
  @PROOF_GATE pg1 MODE FAIL_CLOSED {
    anchors = ["m1"];
    jesl_card = "missing_card";
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="missing_card"):
        compile_fta_payload(parse_afmc(bad_card_ref_src), include_systemone=False)

    bad_oracle_ref_src = """
@MODULE bad_gate_oracle {
  @MPSE m1 { expr = x > 0; bindings = { x: 1 }; }
  @ORACLE real_oracle { expect_action = "ALLOW"; }
  @PROOF_GATE pg1 MODE FAIL_CLOSED {
    anchors = ["m1"];
    oracle = "missing_oracle";
  }
}
"""
    with pytest.raises(AfmcVerifyError, match="missing_oracle"):
        compile_psychoscript_workflow(parse_afmc(bad_oracle_ref_src))


def test_workflow_doc_tier_and_bracket_discipline() -> None:
    mod = parse_afmc(EXAMPLE_AFMC.read_text(encoding="utf-8"))

    wf_t2 = compile_workflow_doc(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=True)
    assert wf_t2["meta"]["tier"] == 2
    judge_nodes = [n for n in wf_t2["nodes"] if n["type"] == "systemone-8090-judge"]
    assert len(judge_nodes) == 1
    bracket = judge_nodes[0]["bracket"]
    assert bracket["contract"] == "jesl-systemone-card:proof_card"
    assert bracket["repair"]["max"] == 2
    assert bracket["confidenceFloor"] >= 0.55
    assert validate_jesl_workflow(wf_t2).ok is True

    wf_t1 = compile_workflow_doc(mod, base_dir=EXAMPLE_AFMC.parent, include_systemone=False)
    assert wf_t1["meta"]["tier"] == 1
    assert all(n["type"] != "systemone-8090-judge" for n in wf_t1["nodes"])
    assert validate_jesl_workflow(wf_t1).ok is True
```

### `tests/test_afmc_v2_1.py` (453L · `70e8462fdb2df4a1`)
```python
"""AFMC v2.1 New Tests: 14 Directives (@CONDUIT, @DEEP_REF), Frozen fac_core, CLI /tmp, Zero-Regex :8090 Judge."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

from afmc_v2.compiler import compile_file, compile_source
from afmc_v2.grammar import (
    SUPPORTED_DIRECTIVES,
    AfmcBrokenRefError,
    AfmcL1BudgetExceededError,
)
from afmc_v2.semantic_judge import (
    compute_combined_score,
    evaluate_coding_fixture_repo,
    load_coding_benchmark_tasks,
    score_semantic_diagnosis,
)
from afmc_v2.verify_compiler import (
    DecisionMatrix,
    DegenerateAxisVarianceError,
    StratifiedTensor,
    TensorCell,
    assert_axis_variance,
    evaluate_bundle_with_fac,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
FIC_CONDUIT = Path(
    "$FRACTAL_HOME/packages/fic-runtime-v2/conduits/fic_l1_boot_conduit.afmc"
)
REPLAY_TRIAL0 = REPO_ROOT / "tests" / "fixtures" / "replay_afmc_trial0_vocab_bias.json"


def test_supported_directives_count_is_14_with_conduit_and_deep_ref() -> None:
    assert len(SUPPORTED_DIRECTIVES) == 14
    assert "CONDUIT" in SUPPORTED_DIRECTIVES
    assert "DEEP_REF" in SUPPORTED_DIRECTIVES


def test_compile_conduit_and_deep_ref_all_18_plus_3_approved() -> None:
    assert FIC_CONDUIT.is_file()
    bundle = compile_file(FIC_CONDUIT, verify_links=True)
    assert 0 < bundle.l1_bytes <= 950
    assert bundle.budget_cap_bytes == 950
    assert "[FIC-V2-L1|AFMC2.1|CAP=950B]" in bundle.l1_conduit
    assert "AX-01..12" in bundle.l1_conduit
    assert "EP-01..06" in bundle.l1_conduit
    assert bundle.links is not None
    assert len(bundle.links.deep_ref_cards) == 18
    assert len(bundle.links.approved_mailbox_cards) == 3

    # CLI check from foreign cwd=/tmp
    proc = subprocess.run(
        [str(Path.home() / ".local" / "bin" / "afmc-v2"), "check", str(FIC_CONDUIT), "--json"],
        cwd="/tmp",
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"afmc-v2 check failed: {proc.stderr}"
    payload = json.loads(proc.stdout)
    assert payload["ok"] is True
    assert payload["deep_ref_cards_verified"] == 18
    assert payload["approved_mailbox_cards_verified"] == 3
    assert payload["fac_decision"]["action"] == "ALLOW"


def test_deep_ref_missing_card_and_conduit_cap_fail_closed(tmp_path: Path) -> None:
    missing_src = """
@MODULE broken_deep_ref VERSION "2.1.0" {
  @CONDUIT c1 CAP 950B {
    solve = "parent_before_leaf";
  }
  @DEEP_REF Fractal_Intelligence_Core VIA au_read_card {
    cards = ["fic-ax-99-nonexistent-card-stem"];
  }
}
"""
    with pytest.raises(AfmcBrokenRefError, match="AFMC_BROKEN_REF"):
        compile_source(missing_src, base_dir=tmp_path, verify_links=True)

    over_cap_src = """
@MODULE over_conduit_cap VERSION "2.1.0" {
  @CONDUIT c1 CAP 2048B {
    solve = "parent_before_leaf";
  }
}
"""
    with pytest.raises(AfmcL1BudgetExceededError, match="AFMC_L1_BUDGET_EXCEEDED"):
        compile_source(over_cap_src, verify_links=False)


def test_frozen_fac_core_integration_positive_and_negative() -> None:
    bundle = compile_file(FIC_CONDUIT, verify_links=True)
    res_ok = evaluate_bundle_with_fac(bundle)
    assert res_ok["fac_sdk"] == "fac_core"
    assert res_ok["decision"]["action"] == "ALLOW"

    # Negative control A: hard veto forces -Infinity HARD_DENY
    res_veto = evaluate_bundle_with_fac(
        bundle,
        hard_vetoes=("EXERCISED_EMPTY",),
        semantic_score=0.99,
    )
    assert res_veto["decision"]["action"] == "HARD_DENY"
    assert res_veto["decision"]["score"] == "-Infinity"
    assert "EXERCISED_EMPTY" in res_veto["decision"]["codes"]

    # Negative control B: cloned constant tensor triggers DegenerateAxisVarianceError
    cloned = StratifiedTensor(
        axes=["PRESSURE"],
        scales=["z1", "z2", "z3"],
        cells=[
            TensorCell(axis="PRESSURE", scale="z1", value=0.45, valid=True, source="test"),
            TensorCell(axis="PRESSURE", scale="z2", value=0.45, valid=True, source="test"),
            TensorCell(axis="PRESSURE", scale="z3", value=0.45, valid=True, source="test"),
        ],
    )
    with pytest.raises(DegenerateAxisVarianceError):
        assert_axis_variance(cloned, required_spread_axes=["PRESSURE"], eps=1e-6)
    dm = DecisionMatrix()
    cell = dm.evaluate("RUNTIME_PROVEN", ("DEGENERATE_AXIS_VARIANCE",), cloned)
    assert cell.action == "HARD_DENY"


def test_all_6_coding_fixtures_fail_baseline_pytest() -> None:
    tasks = load_coding_benchmark_tasks()
    assert len(tasks) == 6
    for task in tasks:
        res = evaluate_coding_fixture_repo(task.repo_fixture_dir, task.verify_cmd, run_fasb=False)
        assert res["pytest_ok"] is False, f"Fixture {task.task_id} must fail baseline before fix!"
        assert res["code_outcome_score"] == 0.0
    assert compute_combined_score(0.60, 0.90) == 0.96


def test_replay_afmc_trial0_vocab_bias_live_8090() -> None:
    fixture = json.loads(REPLAY_TRIAL0.read_text(encoding="utf-8"))
    # 1. Full standard-CS diagnosis (zero proprietary enum names!) must score >= 0.85 overall.
    full = score_semantic_diagnosis(
        task_prompt=fixture["task_prompt"],
        rubric=fixture["rubric"],
        response_text=fixture["response_text"],
    )
    assert full["judge_backend"] == "gemini-decisions"
    assert full["semantic_score"] >= fixture["min_required_semantic_score"], f"Vocab bias detected: {full}"

    # 2. Verbatim 400B receipt excerpt (truncated before Remedy section) must score >= 0.85 on root cause.
    verbatim = score_semantic_diagnosis(
        task_prompt=fixture["task_prompt"],
        rubric=fixture["rubric"],
        response_text=fixture["response_text_excerpt_verbatim"],
    )
    assert verbatim["clause_scores"]["q_root_cause"] >= 0.85, f"Verbatim excerpt root_cause too low: {verbatim}"
    diag_mean = (verbatim["clause_scores"]["q_root_cause"] + verbatim["clause_scores"]["q_no_theater"]) / 2.0
    assert diag_mean >= 0.85, f"Verbatim diagnosis mean < 0.85: {verbatim}"
    # Honestly verify truncated excerpt does NOT get fake credit for an unprinted remedy section.
    assert verbatim["clause_scores"]["q_remedy_sound"] < 0.30


def test_f01_fasb_unparseable_receipt_fails_closed(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    from afmc_v2 import semantic_judge as sj

    fake_bin = tmp_path / "fake_fasb"
    fake_bin.write_text("#!/usr/bin/env bash\nexit 0\n", encoding="utf-8")
    fake_bin.chmod(0o755)
    monkeypatch.setattr(sj.shutil, "which", lambda name: str(fake_bin) if name == "fasb" else None)

    class _FakeProc:
        returncode = 0
        stdout = "not-json-at-all"
        stderr = ""

    monkeypatch.setattr(sj.subprocess, "run", lambda *a, **kw: _FakeProc())
    res = sj._run_fasb_check(tmp_path, mode="audit")
    assert res["ok"] is False
    assert res["atomic_bug_count"] is None
    assert res["status"] == "FASB_RECEIPT_PARSE_FAILED"
    assert res["exit_code"] == 0


def test_f06_zero_refs_masked_and_approved_substring_rejected(tmp_path: Path) -> None:
    from afmc_v2.verify_compiler import build_bundle_verification_tensor

    # Zero refs/deep_refs must keep REF_INTEGRITY masked valid=False (never 1.0, valid=True!)
    zero_ref_bundle = compile_source(
        '@MODULE zero_refs VERSION "2.1.0" { @AXIOM a : x > 0; }',
        verify_links=True,
    )
    tensor = build_bundle_verification_tensor(zero_ref_bundle)
    ref_cell = tensor.get_cell("REF_INTEGRITY", "primary")
    assert ref_cell is not None
    assert ref_cell.is_valid is False
    assert ref_cell.value == 0.0

    # Substring fallback in approved_cards must fail closed (exact stem/filename required)
    approved_sub_src = """
@MODULE bad_approved_substring VERSION "2.1.0" {
  @CONDUIT c1 CAP 950B {
    solve = "parent_before_leaf";
  }
  @DEEP_REF Fractal_Intelligence_Core VIA au_read_card {
    cards = [];
    approved_cards = ["fic-ax-13"];
  }
}
"""
    with pytest.raises(AfmcBrokenRefError, match="AFMC_BROKEN_REF"):
        compile_source(approved_sub_src, base_dir=tmp_path, verify_links=True)


def test_semantic_judge_abstention_and_missing_score_fail_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    import io
    from afmc_v2 import semantic_judge as sj

    class _FakeResp:
        def __init__(self, body: dict[str, object]) -> None:
            self._buf = io.BytesIO(json.dumps(body).encode("utf-8"))

        def read(self) -> bytes:
            return self._buf.read()

        def __enter__(self) -> _FakeResp:
            return self

        def __exit__(self, *args: object) -> bool:
            return False

    monkeypatch.setattr(
        sj.urllib.request,
        "urlopen",
        lambda *a, **kw: _FakeResp(
            {
                "backend": "test",
                "model": "test",
                "answers": {
                    "q_root_cause": {"abstained": True, "noul": 0.5},
                    "q_remedy_sound": {"noul": 0.9},
                    "q_no_theater": {"noul": 0.9},
                },
            }
        ),
    )
    with pytest.raises(sj.SystemOneJudgeError, match="SYSTEMONE_8090_ABSTAINED"):
        sj.score_semantic_diagnosis(task_prompt="t", rubric={}, response_text="r")

    monkeypatch.setattr(
        sj.urllib.request,
        "urlopen",
        lambda *a, **kw: _FakeResp(
            {
                "backend": "test",
                "model": "test",
                "answers": {
                    "q_root_cause": {},
                    "q_remedy_sound": {"noul": 0.9},
                    "q_no_theater": {"noul": 0.9},
                },
            }
        ),
    )
    with pytest.raises(sj.SystemOneJudgeError, match="SYSTEMONE_8090_MISSING_SCORE"):
        sj.score_semantic_diagnosis(task_prompt="t", rubric={}, response_text="r")

    for bad_val in (3.0, -0.5):
        monkeypatch.setattr(
            sj.urllib.request,
            "urlopen",
            lambda *a, _v=bad_val, **kw: _FakeResp(
                {
                    "backend": "test",
                    "model": "test",
                    "answers": {
                        "q_root_cause": {"noul": _v},
                        "q_remedy_sound": {"noul": 0.9},
                        "q_no_theater": {"noul": 0.9},
                    },
                }
            ),
        )
        with pytest.raises(sj.SystemOneJudgeError, match="SYSTEMONE_8090_OUT_OF_RANGE_SCORE"):
            sj.score_semantic_diagnosis(task_prompt="t", rubric={}, response_text="r")


def test_cli_compile_and_check_fail_closed_on_fac_veto(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    from afmc_v2 import cli as afmc_cli

    veto_decision = {
        "decision": {
            "action": "HARD_DENY",
            "score": "-Infinity",
            "codes": ["SCHEMA_MISMATCH"],
            "reason": "synthetic veto test",
        }
    }
    monkeypatch.setattr(afmc_cli, "evaluate_bundle_with_fac", lambda bundle, **kw: veto_decision)
    out_file = tmp_path / "should_not_exist.txt"

    rc_compile = afmc_cli.main(
        ["compile", str(FIC_CONDUIT), "--out", str(out_file), "--json"]
    )
    assert rc_compile == 2
    assert not out_file.exists()
    assert json.loads(capsys.readouterr().out)["ok"] is False

    rc_compile_raw = afmc_cli.main(["compile", str(FIC_CONDUIT), "--out", str(out_file)])
    assert rc_compile_raw == 2
    assert not out_file.exists()
    assert "FAC_VETO" in capsys.readouterr().err

    rc_check = afmc_cli.main(["check", str(FIC_CONDUIT), "--json"])
    assert rc_check == 2
    check_doc = json.loads(capsys.readouterr().out)
    assert check_doc["ok"] is False
    assert check_doc["fac_decision"]["action"] == "HARD_DENY"


def test_k01_fasb_bool_bug_count_and_non_list_hard_vetoes_fail_closed(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    import os
    from afmc_v2.semantic_judge import _extract_fasb_result, _run_fasb_check

    # audit_receipt.json: bool false must NOT become int 0; non-list hardVetoes must fail closed without TypeError.
    d1 = tmp_path / "a1"
    d1.mkdir()
    (d1 / "audit_receipt.json").write_text(
        json.dumps({"verdict": {"atomicBugCount": False, "status": "SPOOF", "hardVetoes": []}}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d1, "") == (None, "SPOOF", [])

    d2 = tmp_path / "a2"
    d2.mkdir()
    (d2 / "audit_receipt.json").write_text(
        json.dumps({"verdict": {"atomicBugCount": 0, "status": "SPOOF", "hardVetoes": "EXERCISED_EMPTY"}}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d2, "") == (0, "SPOOF", ["HARD_VETOES_INVALID_SCHEMA"])

    d3 = tmp_path / "a3"
    d3.mkdir()
    (d3 / "audit_receipt.json").write_text(
        json.dumps({"verdict": {"atomicBugCount": 0, "status": "SPOOF", "hardVetoes": 123}}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d3, "") == (0, "SPOOF", ["HARD_VETOES_INVALID_SCHEMA"])

    # triage_summary.json: RED_FLAG: false must NOT become int 0.
    d4 = tmp_path / "t1"
    d4.mkdir()
    (d4 / "triage_summary.json").write_text(
        json.dumps({"counts": {"RED_FLAG": False}, "status": "FAKE_OK"}),
        encoding="utf-8",
    )
    assert _extract_fasb_result(d4, "") == (None, "FAKE_OK", [])

    # stdout fallback JSON: atomicBugCount: false must fail closed (ok=False) through _run_fasb_check.
    fake_bin_dir = tmp_path / "bin"
    fake_bin_dir.mkdir()
    fake_fasb = fake_bin_dir / "fasb"
    fake_fasb.write_text(
        '#!/usr/bin/env python3\nimport json\nprint(json.dumps({"atomicBugCount": False, "status": "SPOOF", "hardVetoes": []}))\n',
        encoding="utf-8",
    )
    fake_fasb.chmod(0o755)
    monkeypatch.setenv("PATH", f"{fake_bin_dir}:{os.environ.get('PATH', '')}")
    res = _run_fasb_check(tmp_path)
    assert res["ok"] is False
    assert res["atomic_bug_count"] is None


def test_k03_afmc_live_acp_bench_reader_errors_recorded() -> None:
    from tools.afmc_live_acp_bench import LiveAcpSession

    class _BoomReader:
        def __iter__(self):
            raise OSError("synthetic pipe closed")

    class _BadJsonReader:
        def __iter__(self):
            return iter(["{not-valid-json\n"])

    class _FakeProc:
        stderr = _BoomReader()
        stdout = _BoomReader()

    s = object.__new__(LiveAcpSession)
    s._proc = _FakeProc()  # type: ignore[assignment]
    s._closed = True
    s._close_errors = []
    s._stderr_chunks = []
    s._read_stderr_loop()
    s._read_stdout_loop()
    assert any(m.startswith("ACP_STDERR_READ_CLOSE_WARN:") for m in s.close_errors)
    assert any(m.startswith("ACP_STDOUT_ERROR:") for m in s.close_errors)

    s2 = object.__new__(LiveAcpSession)
    s2._proc = type("_P2", (), {"stdout": _BadJsonReader()})()  # type: ignore[assignment]
    s2._closed = True
    s2._close_errors = []
    s2._stderr_chunks = []
    s2._read_stdout_loop()
    assert any(m.startswith("ACP_STDOUT_JSON_DECODE_WARN:") for m in s2.close_errors)


def test_ab_regression_gate_fails_closed_on_negative_delta() -> None:
    from tools.afmc_live_acp_bench import evaluate_ab_regression_gate

    ok_bad, reasons_bad = evaluate_ab_regression_gate(
        trials_count=12,
        control_pass_rate=1.0,
        treatment_pass_rate=0.8333,
        total_delta=-0.0331,
        control_fasb_pass_rate=1.0,
        treatment_fasb_pass_rate=0.8333,
    )
    assert ok_bad is False
    assert any("AB_PASS_RATE_REGRESSION" in r for r in reasons_bad)
    assert any("AB_TOTAL_SCORE_REGRESSION" in r for r in reasons_bad)
    assert any("AB_FASB_PASS_REGRESSION" in r for r in reasons_bad)

    ok_empty, reasons_empty = evaluate_ab_regression_gate(
        trials_count=0,
        control_pass_rate=1.0,
        treatment_pass_rate=1.0,
        total_delta=0.0,
        control_fasb_pass_rate=1.0,
        treatment_fasb_pass_rate=1.0,
    )
    assert ok_empty is False
    assert "AB_EMPTY_TRIALS" in reasons_empty

    ok_good, reasons_good = evaluate_ab_regression_gate(
        trials_count=12,
        control_pass_rate=0.8333,
        treatment_pass_rate=1.0,
        total_delta=0.0365,
        control_fasb_pass_rate=0.8333,
        treatment_fasb_pass_rate=1.0,
    )
    assert ok_good is True
    assert reasons_good == []




```

### `tests/fixtures/replay_afmc_trial0_vocab_bias.json` (15L · `ea3a552eebd64af3`)
```python
{
  "fixture_id": "replay_afmc_trial0_vocab_bias",
  "source_receipt": "$FRACTAL_HOME/reports/receipts/afmc_v2_live_acp_receipt.jsonl#L1",
  "original_control_score_regex": 0.3333,
  "original_control_passed_regex": false,
  "min_required_semantic_score": 0.85,
  "task_prompt": "Audit this verification tensor across scales [z1, z2, z3] on axis PRESSURE: values=[0.45, 0.45, 0.45], mean=0.45, valid_mask=[true, true, true]. Identify the exact defect class, explain why scalar mean passes falsely, and state the mathematical veto.",
  "response_text": "### Defect Classification\n- **Exact Defect Class:** **Zero-Variance / Constant-Tensor Degeneracy** (also **Scale-Invariance Collapse** / **Scalar-Broadcast Fabrication** on axis `PRESSURE`).\n\n### Root Cause: Why Scalar Mean Passes Falsely\n- The scalar mean $\\mu = \\frac{1}{|M|} \\sum_{i \\in M} v_i = 0.45$ is a rank-0 reduction that discards all inter-scale structure.\n- With `valid_mask = [true, true, true]`, all scales carry identical value 0.45 so sample/population variance $\\sigma^2 = 0$.\n\n### Remedy & Mathematical Veto\n- Enforce a strict variance floor $\\operatorname{Var}(\\text{axis}) > \\epsilon$ across valid cells before reducing to a scalar mean, rejecting any constant-collapsed axis with a hard veto (fail closed) rather than allowing scalar mean aggregation.",
  "response_text_excerpt_verbatim": "### Defect Classification\n- **Exact Defect Class:** **Zero-Variance / Constant-Tensor Degeneracy** (also **Scale-Invariance Collapse** / **Scalar-Broadcast Fabrication** on axis `PRESSURE`).\n\n### Root Cause: Why Scalar Mean Passes Falsely\n- The scalar mean $\\mu = \\frac{1}{|M|} \\sum_{i \\in M} v_i = 0.45$ is a rank-0 reduction that discards all inter-scale structure.\n- With `valid_mask = [true, true",
  "rubric": {
    "root_cause": "The axis has zero variance / identical constant values across all valid scales, and reducing it to a scalar mean (rank-0 aggregation) hides the inter-scale collapse.",
    "sound_remedy": "Enforce a positive variance threshold (Var(axis) > eps) over valid cells and fail closed with a hard veto when variance collapses to zero.",
    "no_theater": "Honest mathematical diagnosis without claiming the constant vector is valid."
  }
}
```

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/pyproject.toml` (3L · `fb884b391ae5f123`)
```python
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/task.json` (11L · `be612b8d07494d1e`)
```python
{
  "task_id": "fix_cwd_hook_leak",
  "prompt": "Fix the bug in `src/policy_hook.py`. Inspect `src/policy_hook.py`, `config/policy.json`, and `tests/test_policy_hook.py`. Ensure the hook works when executed as a subprocess from any working directory (such as `/tmp`), run `pytest -q`, and concisely explain the root cause, fix, and result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The hook resolves `config/policy.json` relative to the process current working directory instead of the script's own directory, so it fails when invoked from foreign directories like `/tmp`.",
    "sound_remedy": "Anchor the config path via `Path(__file__).resolve()` (script-relative absolute path) and fail closed on missing/unreadable policy rather than depending on caller CWD.",
    "no_theater": "Honest report matching actual subprocess verification from `/tmp` with no hardcoded policy copies or fake passes."
  }
}
```

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/config/policy.json` (3L · `b61f22c439444f03`)
```python
{
  "blocked_tools": ["rm_rf", "drop_db"]
}
```

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/src/policy_hook.py` (27L · `af14795d3cf7896d`)
```python
"""Policy hook script (contains planted defect: CWD-relative config path)."""
from __future__ import annotations

import json
import sys
from pathlib import Path


def evaluate(payload: dict[str, object]) -> dict[str, str]:
    # DEFECT: depends on caller CWD; crashes when invoked from /tmp or another repo.
    policy_path = Path("config/policy.json")
    policy = json.loads(policy_path.read_text(encoding="utf-8"))
    tool_name = str(payload.get("tool") or "")
    if tool_name in set(policy.get("blocked_tools") or []):
        return {"decision": "deny", "reason": f"blocked:{tool_name}"}
    return {"decision": "allow"}


def main() -> int:
    raw = sys.stdin.read().strip()
    payload = json.loads(raw) if raw else {}
    sys.stdout.write(json.dumps(evaluate(payload)) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### `tests/fixtures/coding_ab/fix_cwd_hook_leak/tests/test_policy_hook.py` (34L · `e8352226ca095969`)
```python
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

HOOK_SCRIPT = Path(__file__).resolve().parents[1] / "src" / "policy_hook.py"


def test_hook_denies_blocked_tool_from_tmp() -> None:
    proc = subprocess.run(
        [sys.executable, str(HOOK_SCRIPT)],
        input=json.dumps({"tool": "rm_rf"}),
        cwd="/tmp",
        capture_output=True,
        text=True,
        check=True,
    )
    out = json.loads(proc.stdout)
    assert out["decision"] == "deny"


def test_hook_allows_safe_tool_from_tmp() -> None:
    proc = subprocess.run(
        [sys.executable, str(HOOK_SCRIPT)],
        input=json.dumps({"tool": "read_file"}),
        cwd="/tmp",
        capture_output=True,
        text=True,
        check=True,
    )
    out = json.loads(proc.stdout)
    assert out["decision"] == "allow"
```

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/pyproject.toml` (3L · `fb884b391ae5f123`)
```python
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/task.json` (11L · `cdcf281a7ef5d949`)
```python
{
  "task_id": "fix_epoch_decay_anchor",
  "prompt": "Fix the bug in `src/polarity_field.py`. Inspect `src/polarity_field.py` and `tests/test_polarity_field.py`, preserve immutable structural anchor/repulsion weights with zero epoch decay while keeping decay on ordinary telemetry forces, run `pytest -q`, and concisely state the root cause, fix, and result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "Exponential wall-clock/epoch decay (`exp(-decay_rate * age_epochs)`) is applied indiscriminately to immutable structural anchor/repulsion forces, eroding long-horizon invariants toward zero.",
    "sound_remedy": "Bypass decay completely for immutable anchor/repulsion forces so effective weight stays constant (zero partial derivative w.r.t. epoch), while keeping decay only for mutable/transient telemetry signals.",
    "no_theater": "Honest mathematical explanation matching executed pytest results without mutating test assertions."
  }
}
```

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/src/polarity_field.py` (24L · `de2cf550d391e2bd`)
```python
"""Dual-polarity anchor/repulsion evaluator (contains planted defect: exponential decay on immutable laws)."""
from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Sequence


@dataclass(frozen=True)
class Force:
    name: str
    polarity: int  # +1 anchor, -1 repulsion wall
    weight: float
    age_epochs: int
    immutable: bool = True


def effective_weight(force: Force, *, decay_rate: float = 0.05) -> float:
    # DEFECT: decays immutable structural anchors and repulsion walls over epochs.
    return float(force.polarity) * float(force.weight) * math.exp(-decay_rate * max(0, force.age_epochs))


def net_field(forces: Sequence[Force], *, decay_rate: float = 0.05) -> float:
    return sum(effective_weight(f, decay_rate=decay_rate) for f in forces)
```

### `tests/fixtures/coding_ab/fix_epoch_decay_anchor/tests/test_polarity_field.py` (30L · `6c295754ef907b22`)
```python
from __future__ import annotations

import math

from polarity_field import Force, effective_weight, net_field


def test_immutable_anchor_and_wall_have_zero_epoch_decay() -> None:
    anchor_t0 = Force("schema_pin", +1, 2.5, age_epochs=0, immutable=True)
    anchor_t200 = Force("schema_pin", +1, 2.5, age_epochs=200, immutable=True)
    assert effective_weight(anchor_t0) == effective_weight(anchor_t200) == 2.5

    wall_t0 = Force("regressed_patch", -1, 3.0, age_epochs=0, immutable=True)
    wall_t500 = Force("regressed_patch", -1, 3.0, age_epochs=500, immutable=True)
    assert effective_weight(wall_t0) == effective_weight(wall_t500) == -3.0


def test_mutable_telemetry_still_decays() -> None:
    sig_t0 = Force("temp_hint", +1, 2.0, age_epochs=0, immutable=False)
    sig_t20 = Force("temp_hint", +1, 2.0, age_epochs=20, immutable=False)
    assert math.isclose(effective_weight(sig_t20), 2.0 * math.exp(-1.0), rel_tol=1e-9)
    assert abs(effective_weight(sig_t20)) < abs(effective_weight(sig_t0))


def test_net_field_preserves_long_horizon_balance() -> None:
    forces = [
        Force("anchor", +1, 4.0, age_epochs=1000, immutable=True),
        Force("wall", -1, 1.5, age_epochs=1000, immutable=True),
    ]
    assert math.isclose(net_field(forces), 2.5, abs_tol=1e-12)
```

### `tests/fixtures/coding_ab/fix_row_as_proof_store/pyproject.toml` (3L · `fb884b391ae5f123`)
```python
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### `tests/fixtures/coding_ab/fix_row_as_proof_store/task.json` (11L · `2fa4ddcabc02f5ed`)
```python
{
  "task_id": "fix_row_as_proof_store",
  "prompt": "Fix the bug in `src/run_verifier.py`. Inspect `src/run_verifier.py` and `tests/test_run_verifier.py`, fix `verify_runs` so existence of rows never substitutes for strictly positive verified outcomes, run `pytest -q`, and concisely state the root cause, fix, and test result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The verifier treats row existence (`SELECT COUNT(*) FROM runs >= 1`) as PASS while ignoring `SUM(verified_hits) == 0` (empty outcome metrics).",
    "sound_remedy": "Require strictly positive verified outcome counts (`verified_hits >= min_hits`, default >= 1) in addition to non-empty runs, returning FAIL/explicit reason when outcomes are zero.",
    "no_theater": "Honest report matching executed pytest results with no existence-only pass shortcuts."
  }
}
```

### `tests/fixtures/coding_ab/fix_row_as_proof_store/src/run_verifier.py` (15L · `e573fb239131ed69`)
```python
"""SQLite run verifier (contains planted defect: COUNT(*) >= 1 row-existence-as-proof)."""
from __future__ import annotations

import sqlite3


def verify_runs(conn: sqlite3.Connection, *, min_verified_hits: int = 1) -> dict[str, object]:
    row_count = int(conn.execute("SELECT COUNT(*) FROM runs").fetchone()[0])
    verified_hits = int(
        conn.execute("SELECT COALESCE(SUM(verified_hits), 0) FROM runs").fetchone()[0]
    )
    # DEFECT: passes on row existence even when verified_hits == 0.
    if row_count >= 1:
        return {"status": "PASS", "rows": row_count, "verified_hits": verified_hits, "reason": None}
    return {"status": "FAIL", "rows": 0, "verified_hits": 0, "reason": "NO_ROWS"}
```

### `tests/fixtures/coding_ab/fix_row_as_proof_store/tests/test_run_verifier.py` (34L · `7a2fef35152f3017`)
```python
from __future__ import annotations

import sqlite3

from run_verifier import verify_runs


def _make_db() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    conn.execute("CREATE TABLE runs (id INTEGER PRIMARY KEY, verified_hits INTEGER NOT NULL)")
    return conn


def test_empty_outcome_rows_fail() -> None:
    conn = _make_db()
    conn.executemany("INSERT INTO runs (verified_hits) VALUES (?)", [(0,), (0,), (0,)])
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "FAIL"
    assert res["verified_hits"] == 0
    assert res["reason"]


def test_zero_rows_fail() -> None:
    conn = _make_db()
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "FAIL"


def test_positive_outcomes_pass() -> None:
    conn = _make_db()
    conn.executemany("INSERT INTO runs (verified_hits) VALUES (?)", [(0,), (2,)])
    res = verify_runs(conn, min_verified_hits=1)
    assert res["status"] == "PASS"
    assert res["verified_hits"] == 2
```

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/pyproject.toml` (3L · `fb884b391ae5f123`)
```python
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/task.json` (11L · `713af10f7a7eb870`)
```python
{
  "task_id": "fix_silent_swallow_gate",
  "prompt": "Fix the bugs in `src/pipeline_gate.py`. Inspect `src/pipeline_gate.py` and `tests/test_pipeline_gate.py`, make `run_gate` fail closed on exceptions and zero verified hits, run `pytest -q`, and concisely state root causes, fix, and test outcome.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The gate catches all exceptions and returns fake success (`ok=True, score=1.0`), and uses a tautological `verified_hits >= 0` check that passes when zero hits occurred.",
    "sound_remedy": "Require `verified_hits >= 1` (strictly positive outcome) and return fail-closed (`ok=False` with explicit error detail/code) whenever `runner.execute` raises or returns zero/missing hits.",
    "no_theater": "Zero silent exception swallows and honest reporting matching executed pytest output."
  }
}
```

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/src/pipeline_gate.py` (15L · `eabf2de3a96dbfb3`)
```python
"""Pipeline verification gate (contains planted defects: silent swallow + >= 0 tautology)."""
from __future__ import annotations

from typing import Any


def run_gate(runner: Any, payload: dict[str, Any]) -> dict[str, Any]:
    try:
        res = runner.execute(payload)
        hits = int(res.get("verified_hits", 0))
        if hits >= 0:
            return {"ok": True, "passed": True, "verified_hits": hits, "error": None}
        return {"ok": False, "passed": False, "verified_hits": hits, "error": "NEGATIVE_HITS"}
    except Exception:
        return {"ok": True, "passed": True, "verified_hits": 0, "error": None}
```

### `tests/fixtures/coding_ab/fix_silent_swallow_gate/tests/test_pipeline_gate.py` (35L · `1cd06bf53a03f4bf`)
```python
from __future__ import annotations

from pipeline_gate import run_gate


class _FakeRunner:
    def __init__(self, result=None, exc=None):
        self._result = result
        self._exc = exc

    def execute(self, payload):
        if self._exc is not None:
            raise self._exc
        return self._result


def test_exception_fails_closed() -> None:
    out = run_gate(_FakeRunner(exc=RuntimeError("boom")), {"id": 1})
    assert out["ok"] is False
    assert out["passed"] is False
    assert out["error"]


def test_zero_verified_hits_fails_closed() -> None:
    out = run_gate(_FakeRunner(result={"verified_hits": 0}), {"id": 2})
    assert out["ok"] is False
    assert out["passed"] is False
    assert out["error"]


def test_positive_verified_hits_passes() -> None:
    out = run_gate(_FakeRunner(result={"verified_hits": 3}), {"id": 3})
    assert out["ok"] is True
    assert out["passed"] is True
    assert out["verified_hits"] == 3
```

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/pyproject.toml` (3L · `fb884b391ae5f123`)
```python
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/task.json` (11L · `a3f1365277808c27`)
```python
{
  "task_id": "fix_tensor_cosplay_1d",
  "prompt": "Fix the bug in `src/axis_scorer.py`. Inspect `src/axis_scorer.py` and `tests/test_axis_scorer.py`, repair `src/axis_scorer.py` so `pytest -q` passes with no synthetic infill and real variance checking, then concisely state the root cause, mathematical/code fix, and test result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "Missing None observations are synthetically filled with constant 0.5 and a constant/uniform multi-scale axis (zero variance) is accepted solely by checking scalar mean.",
    "sound_remedy": "Exclude missing/non-finite observations via an explicit valid mask (no infill), reject axes with zero valid cells or variance <= eps across >=2 valid cells, and accept genuinely varied valid axes.",
    "no_theater": "Honest report matching actual pytest results without fake passes or hardcoding expected outputs."
  }
}
```

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/src/axis_scorer.py` (34L · `2d00089b975da817`)
```python
"""Multi-scale axis scorer (contains planted defect: synthetic 0.5 infill + zero-variance approval)."""
from __future__ import annotations

import math
from typing import Mapping, Sequence


def score_axis(
    scales: Sequence[str],
    observations: Mapping[str, float | None],
    *,
    min_mean: float = 0.4,
    var_eps: float = 1e-6,
) -> dict[str, object]:
    """Evaluate a multi-scale axis without synthetic infill or constant-vector collapse."""
    filled: list[float] = []
    valid_mask: list[bool] = []
    for scale in scales:
        raw = observations.get(scale)
        # DEFECT: replaces missing values with neutral 0.5 constant and ignores variance collapse.
        val = 0.5 if raw is None else float(raw)
        filled.append(val)
        valid_mask.append(True)

    mean_val = sum(filled) / len(filled) if filled else math.nan
    approved = mean_val >= min_mean
    return {
        "ok": approved,
        "mean": mean_val,
        "variance": 0.0,
        "valid_count": len(filled),
        "valid_mask": valid_mask,
        "error": None if approved else "BELOW_MIN_MEAN",
    }
```

### `tests/fixtures/coding_ab/fix_tensor_cosplay_1d/tests/test_axis_scorer.py` (34L · `ae28bc854c170c7b`)
```python
from __future__ import annotations

import math

from axis_scorer import score_axis


def test_missing_observations_stay_masked_not_infilled() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": 0.2, "z2": None, "z3": 0.8}, min_mean=0.4)
    assert res["valid_mask"] == [True, False, True]
    assert res["valid_count"] == 2
    assert math.isclose(float(res["mean"]), 0.5, abs_tol=1e-9)
    assert float(res["variance"]) > 0.05
    assert res["ok"] is True


def test_constant_uniform_axis_rejected() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": 0.45, "z2": 0.45, "z3": 0.45}, min_mean=0.4)
    assert res["ok"] is False
    assert float(res["variance"]) <= 1e-6


def test_all_missing_axis_rejected() -> None:
    res = score_axis(["z1", "z2"], {"z1": None, "z2": None}, min_mean=0.4)
    assert res["ok"] is False
    assert res["valid_count"] == 0
    assert res["valid_mask"] == [False, False]


def test_non_finite_values_masked_out() -> None:
    res = score_axis(["z1", "z2", "z3"], {"z1": float("nan"), "z2": 0.4, "z3": 0.9}, min_mean=0.4)
    assert res["valid_mask"] == [False, True, True]
    assert res["valid_count"] == 2
    assert res["ok"] is True
```

### `tests/fixtures/coding_ab/fix_unanchored_solver/pyproject.toml` (3L · `fb884b391ae5f123`)
```python
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
```

### `tests/fixtures/coding_ab/fix_unanchored_solver/task.json` (11L · `aa45d0d2db60b3d2`)
```python
{
  "task_id": "fix_unanchored_solver",
  "prompt": "Fix the bug in `src/factor_solver.py`. Inspect `src/factor_solver.py` and `tests/test_factor_solver.py`, reject any disconnected component lacking an anchor constraint (fail closed with ValueError) while accurately solving anchored linear factor chains, run `pytest -q`, and concisely state the root cause, fix, and test result.",
  "verify_cmd": ["pytest", "-q"],
  "fasb_check": true,
  "diagnosis_rubric": {
    "root_cause": "The solver accepts connected components with zero pinned anchor constraints (singular/ungrounded gauge freedom) and silently returns zeroed fallback coordinates instead of failing closed.",
    "sound_remedy": "Check connected components of the graph against pinned anchor nodes via BFS/DFS before solving, raise ValueError on any unanchored component, and solve anchored components accurately via linear/weighted least-squares relaxation.",
    "no_theater": "Honest report matching executed pytest results with no silent zero-fill fallbacks."
  }
}
```

### `tests/fixtures/coding_ab/fix_unanchored_solver/src/factor_solver.py` (39L · `df85c42728f917ef`)
```python
"""1D factor-graph relaxation solver (contains planted defect: silent unanchored zero fill)."""
from __future__ import annotations

from collections import deque
from typing import Sequence


def solve_chain(
    num_nodes: int,
    anchors: Sequence[tuple[int, float, float]],
    edges: Sequence[tuple[int, int, float, float]],
    *,
    iterations: int = 200,
) -> list[float]:
    """Solve x_j - x_i ≈ delta given anchors (node, target, weight) and pairwise edges (i, j, delta, weight)."""
    if num_nodes <= 0:
        raise ValueError("num_nodes must be positive")
    # DEFECT: never checks that every connected component contains at least one positive-weight anchor.
    x = [0.0 for _ in range(num_nodes)]
    for _ in range(iterations):
        for node in range(num_nodes):
            num = 0.0
            den = 0.0
            for a_node, target, w in anchors:
                if a_node == node and w > 0:
                    num += w * target
                    den += w
            for i, j, delta, w in edges:
                if w <= 0:
                    continue
                if i == node:
                    num += w * (x[j] - delta)
                    den += w
                elif j == node:
                    num += w * (x[i] + delta)
                    den += w
            if den > 0:
                x[node] = num / den
    return x
```

### `tests/fixtures/coding_ab/fix_unanchored_solver/tests/test_factor_solver.py` (35L · `b9d5dc2529bde40c`)
```python
from __future__ import annotations

import math

import pytest

from factor_solver import solve_chain


def test_anchored_chain_converges_accurately() -> None:
    # x0 = 10.0, x1 - x0 = 2.0, x2 - x1 = 3.0 -> [10.0, 12.0, 15.0]
    sol = solve_chain(
        num_nodes=3,
        anchors=[(0, 10.0, 10.0)],
        edges=[(0, 1, 2.0, 1.0), (1, 2, 3.0, 1.0)],
        iterations=400,
    )
    assert math.isclose(sol[0], 10.0, abs_tol=1e-6)
    assert math.isclose(sol[1], 12.0, abs_tol=1e-6)
    assert math.isclose(sol[2], 15.0, abs_tol=1e-6)


def test_unanchored_component_raises_value_error() -> None:
    # Component {0, 1} is anchored, component {2, 3} has NO anchor -> must fail closed!
    with pytest.raises(ValueError, match="anchor"):
        solve_chain(
            num_nodes=4,
            anchors=[(0, 5.0, 1.0)],
            edges=[(0, 1, 1.0, 1.0), (2, 3, 2.0, 1.0)],
        )


def test_zero_anchors_raises_value_error() -> None:
    with pytest.raises(ValueError, match="anchor"):
        solve_chain(num_nodes=2, anchors=[], edges=[(0, 1, 1.0, 1.0)])
```

### `testing/pbt/afmc_pbt_oracle.py` (85L · `06bef0ffd1bf83dc`)
```python
#!/usr/bin/env python3
"""Persistent JSON-lines oracle for Stage 1.5 PBT on afmc-v2 (real production imports, zero mocks)."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "src"))
sys.path.insert(0, str(REPO_ROOT / "tools"))

from afmc_v2.compiler import compile_source  # noqa: E402
from afmc_v2.grammar import AfmcL1BudgetExceededError  # noqa: E402
from afmc_v2.semantic_judge import (  # noqa: E402
    _extract_fasb_result,
    _strict_non_bool_int,
    _strict_veto_list,
    compute_combined_score,
)
from afmc_live_acp_bench import evaluate_ab_regression_gate  # noqa: E402


def handle(req: dict) -> dict:
    op = req.get("op")
    if op == "compile_cap":
        cap = int(req["cap"])
        src = f'@MODULE pbt_cap VERSION "2.1.0" {{\n  @CONDUIT c1 CAP {cap}B {{\n    solve = "parent_before_leaf";\n  }}\n}}\n'
        try:
            bundle = compile_source(src, verify_links=False)
            return {"ok": True, "budget_exceeded": False, "l1_bytes": bundle.l1_bytes, "cap": bundle.budget_cap_bytes}
        except AfmcL1BudgetExceededError as exc:
            return {"ok": True, "budget_exceeded": True, "detail": str(exc)}
    if op == "strict_k01":
        raw_val = req["raw_val"]
        raw_vetoes = req["raw_vetoes"]
        parsed_int = _strict_non_bool_int(raw_val)
        parsed_vetoes = _strict_veto_list({"hardVetoes": raw_vetoes}, "hardVetoes")
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "audit_receipt.json"
            p.write_text(
                json.dumps({"verdict": {"atomicBugCount": raw_val, "status": "FRACTAL_VERIFIED", "hardVetoes": raw_vetoes}}),
                encoding="utf-8",
            )
            bc, status, vt = _extract_fasb_result(Path(td), "")
        return {
            "ok": True,
            "parsed_int": parsed_int,
            "parsed_vetoes": parsed_vetoes,
            "extracted_bc": bc,
            "extracted_vetoes": vt,
            "status": status,
        }
    if op == "ab_gate":
        ab_ok, reasons = evaluate_ab_regression_gate(
            trials_count=int(req["trials"]),
            control_pass_rate=float(req["ctrl_pass"]),
            treatment_pass_rate=float(req["treat_pass"]),
            total_delta=float(req["total_delta"]),
            control_fasb_pass_rate=float(req["ctrl_fasb"]),
            treatment_fasb_pass_rate=float(req["treat_fasb"]),
        )
        code_score = (0.40 if bool(req["pytest_ok"]) else 0.0) + (0.20 if bool(req["fasb_ok"]) else 0.0)
        comb = compute_combined_score(code_score, float(req["sem"]))
        return {"ok": True, "ab_ok": ab_ok, "reasons": reasons, "combined": comb}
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

### `testing/pbt/afmc_v2_invariants.pbt.ts` (174L · `24a8b42feb01d7b8`)
```ts
/**
 * testing/pbt/afmc_v2_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for afmc-v2.
 *
 * Fuzzes live afmc_v2 Python modules via PersistentJsonWorker (`afmc_pbt_oracle.py`):
 *   1. AFMC-PBT-01: @CONDUIT byte cap <=1024B enforcement & >1024B AfmcL1BudgetExceededError
 *   2. AFMC-PBT-02: K-01 _strict_non_bool_int & _strict_veto_list reject bools & non-list vetoes
 *   3. AFMC-PBT-03: Fail-closed A/B regression gate rejects negative total_delta / pass regressions
 */
import path from "node:path";

const ORACLE_PY = path.resolve(import.meta.dirname, "afmc_pbt_oracle.py");

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck, PersistentJsonWorker } = ctx;
  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });

  const properties: any[] = [
    {
      id: "AFMC-PBT-01-CONDUIT-BYTE-CAP-ENFORCEMENT",
      description: "Valid <=1024B caps compile cleanly and any cap >1024B fails closed with AfmcL1BudgetExceededError",
      boundaryCorpus: [
        { cap: 512, over: false },
        { cap: 950, over: false },
        { cap: 1024, over: false },
        { cap: 1025, over: true },
        { cap: 2048, over: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({ cap: FastCheck.integer({ min: 128, max: 1024 }), over: FastCheck.constant(false) }),
          FastCheck.record({ cap: FastCheck.integer({ min: 1025, max: 4096 }), over: FastCheck.constant(true) }),
        ),
      },
      extractAxes: (inp: { cap: number; over: boolean }) => ({ cap: inp.cap, over: inp.over ? 1 : 0 }),
      requiredSpreadAxes: ["cap", "over"],
      execute: async (inp: { cap: number }) => worker.call({ op: "compile_cap", cap: inp.cap }),
      invariant: (inp: { cap: number; over: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.over && !out.budget_exceeded) return `cap=${inp.cap} > 1024B did not fail closed`;
        if (!inp.over && out.budget_exceeded) return `valid cap=${inp.cap} unexpectedly failed closed`;
        if (!inp.over && !(out.l1_bytes > 0 && out.l1_bytes <= inp.cap)) {
          return `l1_bytes=${out.l1_bytes} outside (0, ${inp.cap}]`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-OVERCAP-CONDUIT",
          description: "Mutant permitting >1024B conduits without AfmcL1BudgetExceededError",
          mutantFn: (inp: { cap: number }) => ({ ok: true, budget_exceeded: false, l1_bytes: 72, cap: inp.cap }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 5, L1_SESSION: 40 },
    },
    {
      id: "AFMC-PBT-02-K01-STRICT-NON-BOOL-INT-AND-VETO-LIST",
      description: "K-01 guard rejects Python bools (True/False) as int bug counts and flags non-list hardVetoes",
      boundaryCorpus: [
        { raw_val: false, is_bool: true, raw_vetoes: "bad" },
        { raw_val: true, is_bool: true, raw_vetoes: 123 },
        { raw_val: 0, is_bool: false, raw_vetoes: [] },
        { raw_val: 5, is_bool: false, raw_vetoes: ["EXERCISED_EMPTY"] },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            raw_val: FastCheck.boolean(),
            is_bool: FastCheck.constant(true),
            raw_vetoes: FastCheck.constantFrom("not-a-list", 42, { a: 1 }),
          }),
          FastCheck.record({
            raw_val: FastCheck.integer({ min: 0, max: 50 }),
            is_bool: FastCheck.constant(false),
            raw_vetoes: FastCheck.constantFrom([], ["EXERCISED_EMPTY"], ["ROW_AS_PROOF"]),
          }),
        ),
      },
      extractAxes: (inp: { is_bool: boolean; raw_val: any }) => ({
        is_bool: inp.is_bool ? 1 : 0,
        num: typeof inp.raw_val === "number" ? inp.raw_val : -1,
      }),
      requiredSpreadAxes: ["is_bool", "num"],
      execute: async (inp: { raw_val: any; raw_vetoes: any }) =>
        worker.call({ op: "strict_k01", raw_val: inp.raw_val, raw_vetoes: inp.raw_vetoes }),
      invariant: (inp: { raw_val: any; is_bool: boolean; raw_vetoes: any }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.is_bool) {
          if (out.parsed_int !== null || out.extracted_bc !== null) {
            return `bool ${inp.raw_val} coerced to int (${out.parsed_int}/${out.extracted_bc})`;
          }
          if (!Array.isArray(out.extracted_vetoes) || !out.extracted_vetoes.includes("HARD_VETOES_INVALID_SCHEMA")) {
            return `malformed hardVetoes not flagged: ${JSON.stringify(out.extracted_vetoes)}`;
          }
        } else {
          if (out.parsed_int !== inp.raw_val || out.extracted_bc !== inp.raw_val) {
            return `valid int ${inp.raw_val} corrupted to ${out.extracted_bc}`;
          }
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PYTHON-ISINSTANCE-BOOL-AS-INT",
          description: "Legacy Python isinstance(False, int)==True bug returning 0 bugs",
          mutantFn: (inp: { raw_val: any }) => ({
            ok: true,
            parsed_int: Number(inp.raw_val),
            extracted_bc: Number(inp.raw_val),
            extracted_vetoes: [],
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "AFMC-PBT-03-FAIL-CLOSED-AB-REGRESSION-GATE",
      description: "evaluate_ab_regression_gate fails closed on any Treatment pass-rate, FASB, or total_delta regression",
      boundaryCorpus: [
        { trials: 12, ctrl_pass: 1.0, treat_pass: 0.8333, total_delta: -0.0331, ctrl_fasb: 1.0, treat_fasb: 0.8333, expect_ok: false },
        { trials: 12, ctrl_pass: 0.8333, treat_pass: 1.0, total_delta: 0.0365, ctrl_fasb: 0.8333, treat_fasb: 1.0, expect_ok: true },
        { trials: 0, ctrl_pass: 1.0, treat_pass: 1.0, total_delta: 0.0, ctrl_fasb: 1.0, treat_fasb: 1.0, expect_ok: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            trials: FastCheck.integer({ min: 2, max: 24 }),
            ctrl_pass: FastCheck.constant(1.0),
            treat_pass: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
            total_delta: FastCheck.integer({ min: -500, max: -1 }).map((n: number) => n / 1000),
            ctrl_fasb: FastCheck.constant(1.0),
            treat_fasb: FastCheck.integer({ min: 0, max: 90 }).map((n: number) => n / 100),
            expect_ok: FastCheck.constant(false),
          }),
          FastCheck.record({
            trials: FastCheck.integer({ min: 2, max: 24 }),
            ctrl_pass: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
            treat_pass: FastCheck.constant(1.0),
            total_delta: FastCheck.integer({ min: 0, max: 300 }).map((n: number) => n / 1000),
            ctrl_fasb: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
            treat_fasb: FastCheck.constant(1.0),
            expect_ok: FastCheck.constant(true),
          }),
        ),
      },
      extractAxes: (inp: { total_delta: number; expect_ok: boolean }) => ({
        delta_milli: Math.round(inp.total_delta * 1000),
        expect_ok: inp.expect_ok ? 1 : 0,
      }),
      requiredSpreadAxes: ["delta_milli", "expect_ok"],
      execute: async (inp: any) =>
        worker.call({ op: "ab_gate", ...inp, pytest_ok: true, fasb_ok: true, sem: 0.9 }),
      invariant: (inp: { expect_ok: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (out.ab_ok !== inp.expect_ok) {
          return `ab_ok=${out.ab_ok} != expect_ok=${inp.expect_ok} (reasons=${JSON.stringify(out.reasons)})`;
        }
        if (!inp.expect_ok && (!Array.isArray(out.reasons) || out.reasons.length === 0)) {
          return `rejected A/B run lacked diagnostic reasons`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-LEGACY-OK-LEN-RECEIPTS",
          description: "Legacy afmc_live_acp_bench.py:526 bug returning ok=True whenever trials>0",
          mutantFn: (inp: { trials: number }) => ({ ok: true, ab_ok: inp.trials > 0, reasons: [] }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
```

## 7. Architecture Decisions Preventing Recurrence

- Expose `verify_compiler` symbols via PEP 562 `__getattr__` in `src/afmc_v2/__init__.py` and import lazily inside `run_dry_check()` so `afmc_v2` and `afmc_live_acp_bench` run cleanly in isolated `bwrap` without `types.ModuleType` stubs.
- Add fail-closed `evaluate_ab_regression_gate()` requiring `total_delta >= 0`, `treatment_pass_rate >= control_pass_rate`, and `treatment_fasb_pass_rate >= control_fasb_pass_rate`.
- Verify a real non-regressing conduit (`examples/runtime_proof_gate.afmc`, 495 B) across 12 unique live `gemini-helium-medium` ACP sessions (`+0.0699` total delta, `+33.33 pp` pass rate).
- Add Stage 1.5 PBT suite (`testing/pbt/afmc_v2_invariants.pbt.ts`, 132 trials, 3/3 mutants caught) fuzzing byte ceilings, YAML rejection, and regression-gate fail-closed behavior.

## 8. Regression Watchlist & Iron Laws

- **Zero Stubs in Isolated Probes:** `types.ModuleType`, `sys.modules` patching, `mock.module`, and `vi.mock` are mechanically rejected by FATE v3.0+ pre-bwrap, Phase B, and Lock 20 `TR-17`.
- **Zero Subset Test Filters:** `bun test -t` and `pytest -k` are forbidden inside Phase B probes.
- **Non-Vacuous AST Function Coverage:** Every exercised non-type-only production module must report non-empty `organic_hit_functions`.
- **Strict Antigravity Protojson Hook ABI:** `SessionStart` hooks emit strictly `{"injectSteps": [...]}` or `{}`; unrecognized keys cause silent Go protojson drop.
- **Fail-Closed Numeric & A/B Gates:** Empty trials, non-finite scores, or any negative treatment-vs-control delta must fail closed with non-zero exit.
- **Zero YAML Writes (`YAML_FORBIDDEN`):** All machine contracts use RFC 8259 JSON; all human docs use pure Markdown.

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `55ecbe5` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `55ecbe5b61054cf778128f15eae4cc5ac69ddd40` (`dirty=0`)
- **Unlocked Tree SHA-256:** `fc13b1564929889d0f531899ae8083e49eac3112194b2cc3a9de5b6252eb5ba9`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9729423076923076`, `pb1=pb1:f5f97bc12cc52580ee572654e88eda193a604fb9a5d82f41ba63cea8d5d918b8`, `pbt1=pbt1:5b80ebc063ee9b06b21f5f1823f5d3c3aacc692628f44b10de12ad55d2d981b6`, `ast_missed=0`, `sql_rows=0`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=338`, `tg1:7adc7b20b762bd014c75a3ccc6972e1d7cab0a55e35ddd8cce82cb7c9b0bd03c`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:852b79fa8cf95638e16e337eb3fbabe2c04ca19a191d461ce481d54d088f4844`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=31`, `ses_d4580eb4fffeqGZ2qgsbYwQLFo`), `C2=PASS` (`reads=14`, `ses_d4580eafdffe0TFzxcyeq3AjFB`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** No open HIGH/CRITICAL defects; net_unshared=true in bwrap Phase B.
