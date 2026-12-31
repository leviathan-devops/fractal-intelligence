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
