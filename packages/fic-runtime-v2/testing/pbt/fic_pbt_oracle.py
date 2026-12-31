#!/usr/bin/env python3
"""Persistent JSON-lines oracle for Stage 1.5 PBT on fic-runtime-v2 (real production imports, zero mocks)."""
from __future__ import annotations

import io
import json
import os
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "src"))

from fic_v2 import boot_injector, conduit_compiler  # noqa: E402
from fic_v2.conduit_compiler import ConduitCompileError  # noqa: E402

MANIFEST_PATH = REPO_ROOT / "conduits" / "fic_l1_conduit_manifest.json"
PLUGIN_CONDUIT = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_boot_conduit.compiled.txt"
PLUGIN_MANIFEST = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_conduit_manifest.json"
EXPECTED_TAMPER_CODES = frozenset({
    "MANIFEST_SCHEMA_MISMATCH",
    "MANIFEST_SHA_MISMATCH",
    "MANIFEST_SIZE_MISMATCH",
    "MANIFEST_SOURCE_SHA_MISMATCH",
    "MANIFEST_CARD_INVENTORY_MISMATCH",
    "MANIFEST_CARD_INVALID",
    "MANIFEST_CARD_STEM_MISSING",
    "MANIFEST_CAP_MISMATCH",
    "FIC_CARD_NOT_FOUND",
    "CARD_SHA_DRIFT",
    "MANIFEST_INVALID_JSON",
    "MANIFEST_NOT_OBJECT",
})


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
                    # Exercise the real _read_stdin_payload() JSON-decode/type-guard path (zero synthetic flag shortcuts).
                    old_stdin = sys.stdin
                    try:
                        sys.stdin = io.StringIO("{not-valid-json:" + conv_id)
                        payload = boot_injector._read_stdin_payload()
                    finally:
                        sys.stdin = old_stdin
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
            except ConduitCompileError as exc:
                return {
                    "ok": True,
                    "rejected": exc.code in EXPECTED_TAMPER_CODES,
                    "code": exc.code,
                    "detail": f"{exc.code}: {exc}",
                }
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
