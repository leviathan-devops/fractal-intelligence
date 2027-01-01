#!/usr/bin/env python3
"""External 4-Way Cross-Meta-Audit & FAC SDK Wiring Gate for FASB v2.0 + FISB v2.0."""

from __future__ import annotations

import argparse
import json
import os
import re
import select
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

REPOS_ROOT = Path(__file__).resolve().parent.parent.parent.parent
FASB_REPO = REPOS_ROOT / "fasb-cli"
FISB_REPO = REPOS_ROOT / "fisb-cli"
FASB_BIN = FASB_REPO / "bin" / "fasb"
FISB_BIN = FISB_REPO / "bin" / "fisb"

FASB_BP = "$FRACTAL_HOME/docs/FASB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md"
FISB_BP = "$FRACTAL_HOME/docs/FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md"
FIXTURES_DIR = FASB_REPO / "tests" / "fixtures"
DEFAULT_FISB_TX = str(FIXTURES_DIR / "clean_fisb_build_cot.jsonl")
DEFAULT_FASB_TX = str(FIXTURES_DIR / "clean_fasb_build_cot.jsonl")
IDLE_WATCHDOG_SEC = 180.0


def _run_idle_watched(cmd: list[str], cwd: str, idle_sec: float = IDLE_WATCHDOG_SEC) -> tuple[int | None, str, str, bool]:
    """Event-driven select() activity-reset idle watchdog (zero fixed wall-clock stream timeout)."""
    proc = subprocess.Popen(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdout is not None and proc.stderr is not None
    os.set_blocking(proc.stdout.fileno(), False)
    os.set_blocking(proc.stderr.fileno(), False)
    out_chunks: list[bytes] = []
    err_chunks: list[bytes] = []
    open_fds = {proc.stdout.fileno(): ("out", proc.stdout), proc.stderr.fileno(): ("err", proc.stderr)}
    last_activity = time.monotonic()
    timed_out = False
    while open_fds:
        remaining = idle_sec - (time.monotonic() - last_activity)
        if remaining <= 0:
            timed_out = True
            proc.kill()
            break
        ready, _, _ = select.select(list(open_fds.keys()), [], [], min(remaining, 1.0))
        if not ready:
            if proc.poll() is not None:
                break
            continue
        last_activity = time.monotonic()
        for fd in ready:
            tag, _stream = open_fds[fd]
            chunk = os.read(fd, 65536)
            if not chunk:
                del open_fds[fd]
            elif tag == "out":
                out_chunks.append(chunk)
            else:
                err_chunks.append(chunk)
    rc = proc.wait()
    return rc, b"".join(out_chunks).decode("utf-8", errors="replace"), b"".join(err_chunks).decode("utf-8", errors="replace"), timed_out

IMPORT_FAC_CORE_RE = re.compile(r"""from\s+["']@fac/core["']""")
IMPORT_FAC_EFFECT_RE = re.compile(r"""from\s+["']@fac/effect["']""")
SHADOW_CLASS_RE = re.compile(
    r"""^\s*(?:export\s+)?class\s+(BmtcaMatcher|DecisionMatrix|FcpDag|CauchyFactorGraph)\b""",
    re.MULTILINE,
)
SPAWN_CALL_RE = re.compile(r"""(?:Bun\.spawn|spawnSync|spawn|execFileSync|execFile|execSync|exec)\s*\(.{0,400}""", re.DOTALL)
HEADLESS_RUN_RE = re.compile(r"""opencode\s+run|["']run["'][^)\n]{0,80}opencode|opencode[^)\n]{0,80}["']run["']|--print""")


def check_repo_fac_wiring(repo_path: Path) -> dict[str, Any]:
    src_dir = repo_path / "src"
    if not src_dir.is_dir():
        return {
            "repo": repo_path.name,
            "verified": False,
            "reason": f"Missing src directory: {src_dir}",
            "imports_fac_core": False,
            "imports_fac_effect": False,
            "shadow_classes": [],
            "headless_invocations": [],
        }

    imports_core = False
    imports_effect = False
    shadow_classes: list[str] = []
    headless_invocations: list[str] = []

    for ts_file in sorted(src_dir.rglob("*.ts")):
        text = ts_file.read_text(encoding="utf-8")
        rel = str(ts_file.relative_to(repo_path))
        if IMPORT_FAC_CORE_RE.search(text):
            imports_core = True
        if IMPORT_FAC_EFFECT_RE.search(text):
            imports_effect = True
        for m in SHADOW_CLASS_RE.finditer(text):
            shadow_classes.append(f"{rel}:{m.group(1)}")
        for m in SPAWN_CALL_RE.finditer(text):
            snippet = m.group(0)
            if HEADLESS_RUN_RE.search(snippet):
                headless_invocations.append(f"{rel}:{snippet[:120]}")

    verified = (
        imports_core
        and imports_effect
        and len(shadow_classes) == 0
        and len(headless_invocations) == 0
    )
    return {
        "repo": repo_path.name,
        "verified": verified,
        "imports_fac_core": imports_core,
        "imports_fac_effect": imports_effect,
        "shadow_classes": shadow_classes,
        "headless_invocations": headless_invocations,
    }


def _load_receipt_and_manifest(out_dir: Path) -> tuple[dict[str, Any] | None, dict[str, Any] | None, list[str]]:
    errors: list[str] = []
    receipt: dict[str, Any] | None = None
    manifest: dict[str, Any] | None = None

    for name in ("audit_receipt.json", "receipt.json"):
        p = out_dir / name
        if p.is_file():
            try:
                parsed = json.loads(p.read_text(encoding="utf-8"))
                if isinstance(parsed, dict):
                    receipt = parsed
                    if isinstance(parsed.get("manifest"), dict):
                        manifest = parsed["manifest"]
                    break
            except Exception as exc:
                errors.append(f"Invalid JSON in {p}: {exc}")

    if manifest is None:
        mp = out_dir / "manifest.json"
        if mp.is_file():
            try:
                parsed = json.loads(mp.read_text(encoding="utf-8"))
                if isinstance(parsed, dict):
                    manifest = parsed.get("manifest") if isinstance(parsed.get("manifest"), dict) else parsed
            except Exception as exc:
                errors.append(f"Invalid JSON in {mp}: {exc}")

    if manifest is None:
        errors.append("Missing manifest JSON (audit_receipt.json / receipt.json / manifest.json) on disk")
    if receipt is None:
        errors.append("Missing AuditRunReceipt JSON (audit_receipt.json / receipt.json) on disk")
    return receipt, manifest, errors


def _verify_five_artifacts(out_dir: Path, manifest: dict[str, Any], tool: str) -> list[str]:
    errs: list[str] = []
    mpse_dir = Path(str(manifest.get("mpseCardsDir") or (out_dir / "mpse_cards")))
    bugs_dir = Path(str(manifest.get("bugJeslCardsDir") or (out_dir / "bug_jesl_cards")))
    report_path = Path(str(manifest.get("reportMdPath") or (out_dir / "thanatos_report.md")))
    rca_path = Path(str(manifest.get("semanticaRcaPath") or (out_dir / "semantica_rca.json")))
    default_graph = "graphify_bugs.json" if tool == "fasb" else "claim_graph.json"
    graph_path = Path(str(manifest.get("graphPath") or (out_dir / default_graph)))

    if not mpse_dir.is_dir() or len(list(mpse_dir.glob("*.md"))) == 0 or len(list(mpse_dir.glob("*.json"))) == 0:
        errs.append(f"Missing or incomplete pure JSON+MD mpse_cards dir: {mpse_dir}")
    if not bugs_dir.is_dir():
        errs.append(f"Missing bug_jesl_cards dir: {bugs_dir}")
    elif list(bugs_dir.glob("*.jesl.md")):
        errs.append(f"Forbidden legacy .jesl.md found in {bugs_dir}")
    elif list(out_dir.rglob("*.yaml")) or list(out_dir.rglob("*.yml")):
        errs.append(f"YAML_FORBIDDEN: .yaml/.yml found in {out_dir}")
    if not report_path.is_file() or report_path.stat().st_size == 0:
        errs.append(f"Missing or empty thanatos_report.md: {report_path}")
    for jp in (rca_path, graph_path):
        if not jp.is_file():
            errs.append(f"Missing JSON artifact: {jp}")
        else:
            try:
                json.loads(jp.read_text(encoding="utf-8"))
            except Exception as exc:
                errs.append(f"Invalid JSON in {jp}: {exc}")

    if manifest.get("pass1Complete") is not True:
        errs.append("manifest.pass1Complete is not True")
    if manifest.get("pass2Annotated") is not True:
        errs.append("manifest.pass2Annotated is not True")
    return errs


def _run_cell(
    cell_id: str,
    tool: str,
    target_repo: Path,
    spec_path: str,
    project_slug: str | None,
    out_dir: Path,
    transcript_path: str | None = None,
) -> dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
    bin_path = FASB_BIN if tool == "fasb" else FISB_BIN
    if not bin_path.exists():
        return {
            "cell_id": cell_id,
            "tool": tool,
            "target": str(target_repo),
            "passed": False,
            "exit_code": None,
            "defects": 1,
            "errors": [f"Executable missing: {bin_path}"],
        }

    cmd = [str(bin_path), "audit", str(target_repo), "--spec", spec_path, "--out", str(out_dir)]
    if project_slug:
        cmd.extend(["--project", project_slug])
    if transcript_path:
        cmd.extend(["--transcript", transcript_path])

    rc, stdout_txt, stderr_txt, idle_killed = _run_idle_watched(cmd, cwd="/tmp")
    if idle_killed:
        return {
            "cell_id": cell_id,
            "tool": tool,
            "target": str(target_repo),
            "passed": False,
            "exit_code": None,
            "defects": 1,
            "errors": [f"Idle watchdog fired after {IDLE_WATCHDOG_SEC}s silence"],
        }
    proc = subprocess.CompletedProcess(cmd, rc if rc is not None else 1, stdout_txt, stderr_txt)

    receipt, manifest, errs = _load_receipt_and_manifest(out_dir)
    if manifest is not None:
        errs.extend(_verify_five_artifacts(out_dir, manifest, tool))

    telemetry = manifest.get("telemetry", {}) if isinstance(manifest, dict) else {}
    if not isinstance(telemetry, dict):
        telemetry = {}
        errs.append("manifest.telemetry is not an object")

    required_counters = [
        "sopk8090Calls",
        "facBmtcaCalls",
        "facMatrixCalls",
        "acpStage0DistillTurns",
        "acpStage2ShardReviewTurns",
        "acpPersistentSessionReuses",
    ]
    if tool == "fasb":
        required_counters.append("ripwireCalls")
    else:
        required_counters.append("arsumbrisCardsLoaded")

    for counter in required_counters:
        val = telemetry.get(counter, 0)
        if not isinstance(val, (int, float)) or val <= 0:
            errs.append(f"Telemetry counter {counter}={val!r} must be > 0")

    sessions_opened = telemetry.get("acpSessionsOpened")
    if not isinstance(sessions_opened, int) or sessions_opened < 1 or sessions_opened > 4:
        errs.append(f"Telemetry acpSessionsOpened={sessions_opened!r} must be in 1..4")
    stage0_sid = telemetry.get("stage0SessionId")
    stage2_sids = telemetry.get("stage2SessionIds")
    if not isinstance(stage0_sid, str) or not stage0_sid.strip():
        errs.append(f"Telemetry stage0SessionId={stage0_sid!r} must be non-empty")
    elif not isinstance(stage2_sids, list) or stage0_sid not in stage2_sids:
        errs.append(
            f"Telemetry stage0SessionId {stage0_sid!r} not reused in stage2SessionIds={stage2_sids!r}"
        )

    verdict = receipt.get("verdict", {}) if isinstance(receipt, dict) else {}
    atomic_bugs = verdict.get("atomicBugCount") if isinstance(verdict, dict) else None
    hard_vetoes = verdict.get("hardVetoes") if isinstance(verdict, dict) else None
    receipt_exit = receipt.get("exitCode") if isinstance(receipt, dict) else None
    active_planes = verdict.get("activePlanes") if isinstance(verdict, dict) else []
    valid_mask = verdict.get("validMask") if isinstance(verdict, dict) else []
    plane2_active = (
        isinstance(active_planes, list)
        and 2 in active_planes
        and isinstance(valid_mask, list)
        and len(valid_mask) > 2
        and valid_mask[2] == [True, True, True, True, True, True]
    )
    transcript_turns_parsed = 0
    if transcript_path:
        receipt_tx = receipt.get("transcriptPath") if isinstance(receipt, dict) else None
        if not isinstance(receipt_tx, str) or not receipt_tx.strip():
            errs.append(f"Expected receipt.transcriptPath to be set for {transcript_path!r}, got {receipt_tx!r}")
        if not plane2_active:
            errs.append(
                f"Expected Plane-2 active with validMask[2]==all True, got activePlanes={active_planes!r}"
            )
        rca_file = Path(str(manifest.get("semanticaRcaPath") or (out_dir / "semantica_rca.json"))) if manifest else (out_dir / "semantica_rca.json")
        if rca_file.is_file():
            try:
                rca_obj = json.loads(rca_file.read_text(encoding="utf-8"))
                transcript_turns_parsed = int(rca_obj.get("transcriptTurnsParsed") or 0)
            except Exception as exc:
                errs.append(f"Failed parsing semantica_rca.json for transcriptTurnsParsed: {exc}")
        if transcript_turns_parsed < 1:
            errs.append(f"Expected semantica_rca.transcriptTurnsParsed >= 1, got {transcript_turns_parsed}")

    if proc.returncode != 0:
        errs.append(f"CLI process exit code {proc.returncode} != 0")
    if receipt_exit != 0:
        errs.append(f"Receipt exitCode {receipt_exit!r} != 0")
    if atomic_bugs != 0:
        errs.append(f"verdict.atomicBugCount={atomic_bugs!r} != 0")
    if hard_vetoes != []:
        errs.append(f"verdict.hardVetoes={hard_vetoes!r} != []")

    cell_defects = 0
    if isinstance(atomic_bugs, int) and atomic_bugs > 0:
        cell_defects += atomic_bugs
    if isinstance(hard_vetoes, list) and len(hard_vetoes) > 0:
        cell_defects += len(hard_vetoes)
    passed = len(errs) == 0
    if not passed and cell_defects == 0:
        cell_defects = 1

    return {
        "cell_id": cell_id,
        "tool": tool,
        "target": str(target_repo),
        "passed": passed,
        "exit_code": proc.returncode,
        "receipt_exit_code": receipt_exit,
        "atomic_bug_count": atomic_bugs,
        "hard_vetoes": hard_vetoes,
        "defects": cell_defects,
        "transcript_path": transcript_path,
        "active_planes": active_planes,
        "plane2_valid_mask_active": plane2_active,
        "transcript_turns_parsed": transcript_turns_parsed,
        "telemetry": telemetry,
        "errors": errs,
        "stderr_tail": proc.stderr[-400:] if proc.stderr else "",
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="External 4-Way Cross-Meta-Audit & FAC SDK Wiring Gate.")
    ap.add_argument("--json", action="store_true", default=False, help="Emit JSON summary")
    ap.add_argument("--transcript", default=None, help="Optional override CoT JSONL transcript for Cells 3 & 4")
    args = ap.parse_args()
    as_json = args.json
    cell3_tx = args.transcript if args.transcript else DEFAULT_FISB_TX
    cell4_tx = args.transcript if args.transcript else DEFAULT_FASB_TX
    fac_checks = [
        check_repo_fac_wiring(FASB_REPO),
        check_repo_fac_wiring(FISB_REPO),
    ]
    fac_repos = sum(1 for c in fac_checks if c["verified"])

    temp_root = Path(tempfile.mkdtemp(prefix=f"fasb_fisb_meta_{os.getpid()}_{int(time.time())}_", dir="/tmp"))
    cells = [
        _run_cell("fasb->fasb-cli", "fasb", FASB_REPO, FASB_BP, None, temp_root / "cell_1"),
        _run_cell("fasb->fisb-cli", "fasb", FISB_REPO, FISB_BP, None, temp_root / "cell_2"),
        _run_cell("fisb->fisb-cli", "fisb", FISB_REPO, FISB_BP, "fractal-intelligence-core", temp_root / "cell_3", cell3_tx),
        _run_cell("fisb->fasb-cli", "fisb", FASB_REPO, FASB_BP, "fractal-intelligence-core", temp_root / "cell_4", cell4_tx),
    ]

    passed = sum(1 for c in cells if c["passed"])
    total_defects = sum(int(c["defects"]) for c in cells)
    ok = passed == 4 and total_defects == 0 and fac_repos == 2
    if ok:
        shutil.rmtree(temp_root, ignore_errors=True)

    payload: dict[str, Any] = {
        "ok": ok,
        "summary": {
            "cells_passed": passed,
            "total_cells": 4,
            "total_live_defects": total_defects,
            "fac_sdk_verified_repos": fac_repos,
        },
        "fac_checks": fac_checks,
        "cells": cells,
    }
    if not ok:
        payload["failed_artifacts_root"] = str(temp_root)
    if as_json:
        print(json.dumps(payload, indent=2))
        return 0 if ok else 2
    print(
        f"META_AUDIT ok={ok} cells={passed}/4 defects={total_defects} fac_sdk_repos={fac_repos}/2"
    )
    for c in cells:
        print(f"  - {c['cell_id']}: passed={c['passed']} exit={c['exit_code']} errors={c['errors']}")
    return 0 if ok else 2


if __name__ == "__main__":
    raise SystemExit(main())
