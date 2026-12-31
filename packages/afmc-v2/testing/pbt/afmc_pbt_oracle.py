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
            total_delta=float(req["delta_val"] if "delta_val" in req else req["total_delta"]),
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
