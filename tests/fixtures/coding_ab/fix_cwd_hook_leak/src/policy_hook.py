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
