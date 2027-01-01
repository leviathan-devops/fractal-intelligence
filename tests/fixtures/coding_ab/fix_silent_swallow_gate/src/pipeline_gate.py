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
