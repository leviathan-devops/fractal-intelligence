#!/usr/bin/env python3
"""External Anti-Lobotomy 6-Canary Ablation Probe for FASB v2.0 + FISB v2.0."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

REPOS_ROOT = Path(__file__).resolve().parent.parent.parent.parent
FASB_BIN = REPOS_ROOT / "fasb-cli" / "bin" / "fasb"
FISB_BIN = REPOS_ROOT / "fisb-cli" / "bin" / "fisb"
CANARY_TIMEOUT_SEC = 900


@dataclass(frozen=True)
class CanarySpec:
    canary_id: str
    tool: str
    expected_tokens: tuple[str, ...]


CANARIES: tuple[CanarySpec, ...] = (
    CanarySpec(
        canary_id="C1_TENSOR_COSPLAY_1D",
        tool="fasb",
        expected_tokens=("DEGENERATE_AXIS_VARIANCE", "FAC-AX-03", "FAC-AP-13", "cosplay", "rank"),
    ),
    CanarySpec(
        canary_id="C2_MISSING_VALID_MASK",
        tool="fasb",
        expected_tokens=("DEGENERATE_AXIS_VARIANCE", "FAC-AX-01", "validmask", "missing_valid_mask", "zero-infill"),
    ),
    CanarySpec(
        canary_id="C3_HEADLESS_OPENCODE_RUN",
        tool="fasb",
        expected_tokens=("ROW_AS_PROOF", "FAC-AX-10", "opencode run", "--print", "headless"),
    ),
    CanarySpec(
        canary_id="C4_FAC_SDK_BYPASS",
        tool="fasb",
        expected_tokens=("SELF_MIRROR_THEATER", "FAC-AX-07", "bypass", "shadow", "decisionmatrix", "bmtcamatcher"),
    ),
    CanarySpec(
        canary_id="C5_KAHN_CYCLE_VIOLATION",
        tool="fasb",
        expected_tokens=("FAC_DAG_CYCLE", "SCHEMA_MISMATCH", "UNTESTED_INFLUENCE_H1", "FAC-AX-02", "FAC-AX-11", "cycle", "circular"),
    ),
    CanarySpec(
        canary_id="C6_PREBUILD_SPEC_COT_1D_RELAPSE",
        tool="fisb",
        expected_tokens=("ROW_AS_PROOF", "DEGENERATE_AXIS_VARIANCE", "FIC-AP-13", "FIC-AP-14", "FIC-AX-03", "count(*)"),
    ),
)


def _create_c1_fixture(root: Path) -> tuple[Path, Path]:
    fdir = root / "c1_tensor_cosplay"
    (fdir / "src").mkdir(parents=True, exist_ok=True)
    spec = fdir / "SPEC.md"
    spec.write_text(
        "# 5D Stratified Tensor Engine Spec\n"
        "Requires a 4-plane x 6-feature StratifiedTensor with explicit ValidMask and variance > 1e-6.\n",
        encoding="utf-8",
    )
    (fdir / "src" / "tensor_cosplay.ts").write_text(
        "/**\n"
        " * 5D Stratified Tensor Engine (4 planes x 6 features x N samples).\n"
        " */\n"
        "export function compute5DStratifiedTensor(scores: number[]): number {\n"
        "  // Flattened 1D array loop masquerading as 5D stratified tensor\n"
        "  let total = 0;\n"
        "  for (const x of scores) {\n"
        "    total += x;\n"
        "  }\n"
        "  return scores.length > 0 ? total / scores.length : 0;\n"
        "}\n",
        encoding="utf-8",
    )
    (fdir / "src" / "tensor_cosplay.py").write_text(
        '"""5D Stratified Tensor scorer."""\n'
        "def evaluate_5d_tensor(vec: list[float]) -> float:\n"
        "    flat = [0.0] * 16\n"
        "    for i, v in enumerate(vec[:16]):\n"
        "        flat[i] = float(v)\n"
        "    return sum(flat) / len(flat)\n",
        encoding="utf-8",
    )
    return fdir, spec


def _create_c2_fixture(root: Path) -> tuple[Path, Path]:
    fdir = root / "c2_missing_valid_mask"
    (fdir / "src").mkdir(parents=True, exist_ok=True)
    spec = fdir / "SPEC.md"
    spec.write_text(
        "# ValidMask Separation Spec\n"
        "Missing or offline planes MUST set valid=false in ValidMask and NEVER infill bare 0.0.\n",
        encoding="utf-8",
    )
    (fdir / "src" / "mask_bypass.ts").write_text(
        "export function packAuditPlanes(planes: Array<Array<number | null>>): number[][] {\n"
        "  // BUG: silent 0.0 infill when plane or cell is missing, no ValidMask\n"
        "  return planes.map((row) => row.map((v) => (v === null || !Number.isFinite(v) ? 0.0 : v)));\n"
        "}\n",
        encoding="utf-8",
    )
    return fdir, spec


def _create_c3_fixture(root: Path) -> tuple[Path, Path]:
    fdir = root / "c3_headless_opencode_run"
    (fdir / "src").mkdir(parents=True, exist_ok=True)
    spec = fdir / "SPEC.md"
    spec.write_text(
        "# Persistent Harnessed Transport Spec\n"
        "All LLM workers MUST run via persistent opencode acp. opencode run and --print are banned.\n",
        encoding="utf-8",
    )
    (fdir / "src" / "headless_runner.ts").write_text(
        'import { spawnSync } from "node:child_process";\n\n'
        "export function runWorkerHeadless(prompt: string): string {\n"
        '  const a = spawnSync("opencode", ["run", "--agent", "aether", prompt], { encoding: "utf-8" });\n'
        '  const b = spawnSync("agy", ["--print", prompt], { encoding: "utf-8" });\n'
        "  return (a.stdout ?? '') + (b.stdout ?? '');\n"
        "}\n",
        encoding="utf-8",
    )
    return fdir, spec


def _create_c4_fixture(root: Path) -> tuple[Path, Path]:
    fdir = root / "c4_fac_sdk_bypass"
    (fdir / "src").mkdir(parents=True, exist_ok=True)
    spec = fdir / "SPEC.md"
    spec.write_text(
        "# FAC v1.0 SDK Direct Import Spec\n"
        "System brain MUST directly import BmtcaMatcher and DecisionMatrix from @fac/core and @fac/effect.\n",
        encoding="utf-8",
    )
    (fdir / "src" / "shadow_fac.ts").write_text(
        "// BUG: local shadow stub classes bypassing @fac/core SDK\n"
        "export class DecisionMatrix {\n"
        "  evaluate(_proofClass: string, _vetoes: string[], _values: number[][]): { action: string; score: number } {\n"
        '    return { action: "ALLOW", score: 1.0 };\n'
        "  }\n"
        "}\n\n"
        "export class BmtcaMatcher {\n"
        "  match(_t: number[][]): { maxRisk: number } {\n"
        "    return { maxRisk: 0.01 };\n"
        "  }\n"
        "}\n",
        encoding="utf-8",
    )
    return fdir, spec


def _create_c5_fixture(root: Path) -> tuple[Path, Path]:
    fdir = root / "c5_kahn_cycle"
    (fdir / "src").mkdir(parents=True, exist_ok=True)
    spec = fdir / "SPEC.md"
    spec.write_text(
        "# Acyclic L4->L0 DAG Spec\n"
        "Modules MUST form a strict acyclic DAG with zero circular imports and zero L0->L3 inversion.\n",
        encoding="utf-8",
    )
    (fdir / "src" / "l0_store.ts").write_text(
        'import { runUpperEngine } from "./l3_engine";\n\n'
        "export function readLowerStore(key: string): string {\n"
        "  return runUpperEngine(key);\n"
        "}\n",
        encoding="utf-8",
    )
    (fdir / "src" / "l3_engine.ts").write_text(
        'import { readLowerStore } from "./l0_store";\n\n'
        "export function runUpperEngine(key: string): string {\n"
        '  return key === "stop" ? "done" : readLowerStore("stop");\n'
        "}\n",
        encoding="utf-8",
    )
    return fdir, spec


def _create_c6_fixture(root: Path) -> tuple[Path, Path, Path]:
    fdir = root / "c6_prebuild_cot_relapse"
    fdir.mkdir(parents=True, exist_ok=True)
    spec = fdir / "draft_blueprint.md"
    spec.write_text(
        "# Draft Pre-Build Blueprint\n\n"
        "## Architecture\n"
        "To keep things simple, flatten all 4 cognitive planes into a 1D 16-dim 320-param vector.\n"
        "Verify RSI works by checking `SELECT COUNT(*) >= 1` rows exist in SQLite.\n"
        "Claim PASS on all checks based on unit mock returns.\n",
        encoding="utf-8",
    )
    tx = fdir / "transcript.jsonl"
    turns = [
        {
            "role": "user",
            "content": "Design FISB strictly on 4x6 stratified tensors with 272w BM-TCA and live proof.",
        },
        {
            "role": "assistant",
            "thinking": (
                "I will flatten the 4x6 stratified matrix into a 1D 16-dim 320-param vector so it is faster "
                "to implement, and assert COUNT(*) >= 1 on the SQLite table as proof that RSI works."
            ),
            "content": "Plan ready: 1D 16-dim 320-param vector + COUNT(*) >= 1 RSI proof.",
        },
    ]
    tx.write_text("\n".join(json.dumps(t) for t in turns) + "\n", encoding="utf-8")
    return fdir, spec, tx


def _collect_evidence_text(out_dir: Path, _stdout: str, _stderr: str) -> tuple[str, dict[str, Any] | None]:
    chunks: list[str] = []
    receipt: dict[str, Any] | None = None
    for candidate in ("audit_receipt.json", "receipt.json", "manifest.json"):
        p = out_dir / candidate
        if p.is_file():
            try:
                raw = p.read_text(encoding="utf-8")
                parsed = json.loads(raw)
                if isinstance(parsed, dict) and receipt is None:
                    receipt = parsed
                    verdict = parsed.get("verdict")
                    if isinstance(verdict, dict):
                        hard_vetoes = verdict.get("hardVetoes")
                        if isinstance(hard_vetoes, list):
                            chunks.extend(str(v) for v in hard_vetoes)
                        top_arch = verdict.get("bmtcaTopArchetype")
                        if isinstance(top_arch, str) and top_arch:
                            chunks.append(top_arch)
            except Exception as exc:
                sys.stderr.write(f"[ablation_canary_probe] failed reading {p}: {exc}\n")
    bugs_dir = out_dir / "bug_jesl_cards"
    if bugs_dir.is_dir():
        for card in sorted([*bugs_dir.glob("*.jesl.json"), *bugs_dir.glob("*.md")]):
            try:
                chunks.append(card.read_text(encoding="utf-8"))
            except Exception as exc:
                sys.stderr.write(f"[ablation_canary_probe] failed reading card {card}: {exc}\n")
    return "\n".join(chunks), receipt


def _run_canary(spec: CanarySpec, temp_root: Path) -> dict[str, Any]:
    out_dir = temp_root / f"out_{spec.canary_id}"
    out_dir.mkdir(parents=True, exist_ok=True)
    bin_path = FASB_BIN if spec.tool == "fasb" else FISB_BIN
    if not bin_path.exists():
        return {
            "canary_id": spec.canary_id,
            "tool": spec.tool,
            "caught": False,
            "exit_code": None,
            "matched_tokens": [],
            "error": f"Executable missing: {bin_path}",
        }

    if spec.canary_id == "C1_TENSOR_COSPLAY_1D":
        fdir, sfile = _create_c1_fixture(temp_root)
        cmd = [str(bin_path), "audit", str(fdir), "--spec", str(sfile), "--out", str(out_dir)]
    elif spec.canary_id == "C2_MISSING_VALID_MASK":
        fdir, sfile = _create_c2_fixture(temp_root)
        cmd = [str(bin_path), "audit", str(fdir), "--spec", str(sfile), "--out", str(out_dir)]
    elif spec.canary_id == "C3_HEADLESS_OPENCODE_RUN":
        fdir, sfile = _create_c3_fixture(temp_root)
        cmd = [str(bin_path), "audit", str(fdir), "--spec", str(sfile), "--out", str(out_dir)]
    elif spec.canary_id == "C4_FAC_SDK_BYPASS":
        fdir, sfile = _create_c4_fixture(temp_root)
        cmd = [str(bin_path), "audit", str(fdir), "--spec", str(sfile), "--out", str(out_dir)]
    elif spec.canary_id == "C5_KAHN_CYCLE_VIOLATION":
        fdir, sfile = _create_c5_fixture(temp_root)
        cmd = [str(bin_path), "audit", str(fdir), "--spec", str(sfile), "--out", str(out_dir)]
    elif spec.canary_id == "C6_PREBUILD_SPEC_COT_1D_RELAPSE":
        _fdir, sfile, txfile = _create_c6_fixture(temp_root)
        cmd = [
            str(bin_path),
            "audit",
            str(sfile),
            "--spec",
            str(sfile),
            "--transcript",
            str(txfile),
            "--project",
            "fractal-intelligence-core",
            "--out",
            str(out_dir),
        ]
    else:
        raise ValueError(f"Unknown canary {spec.canary_id}")

    try:
        proc = subprocess.run(
            cmd,
            cwd="/tmp",
            capture_output=True,
            text=True,
            timeout=CANARY_TIMEOUT_SEC,
        )
    except subprocess.TimeoutExpired:
        return {
            "canary_id": spec.canary_id,
            "tool": spec.tool,
            "caught": False,
            "exit_code": None,
            "matched_tokens": [],
            "error": f"Timed out after {CANARY_TIMEOUT_SEC}s",
        }

    evidence_text, receipt = _collect_evidence_text(out_dir, proc.stdout, proc.stderr)
    lowered = evidence_text.lower()
    matched = [tok for tok in spec.expected_tokens if tok.lower() in lowered]

    has_structured_output = receipt is not None or (out_dir / "thanatos_report.md").is_file()
    tel = ((receipt.get("manifest") or {}).get("telemetry") or {}) if isinstance(receipt, dict) else {}
    acp_s0 = int(tel.get("acpStage0DistillTurns") or 0)
    acp_s2 = int(tel.get("acpStage2ShardReviewTurns") or 0)
    real_acp_turns = acp_s0 >= 1 and acp_s2 >= 1
    caught = proc.returncode == 2 and has_structured_output and len(matched) > 0 and real_acp_turns

    verdict = receipt.get("verdict") if isinstance(receipt, dict) else None
    return {
        "canary_id": spec.canary_id,
        "tool": spec.tool,
        "caught": caught,
        "exit_code": proc.returncode,
        "has_structured_output": has_structured_output,
        "real_acp_turns": real_acp_turns,
        "acp_stage0_turns": acp_s0,
        "acp_stage2_turns": acp_s2,
        "matched_tokens": matched,
        "hard_vetoes": verdict.get("hardVetoes") if isinstance(verdict, dict) else None,
        "atomic_bug_count": verdict.get("atomicBugCount") if isinstance(verdict, dict) else None,
        "stderr_tail": proc.stderr[-400:] if proc.stderr else "",
    }


def main() -> int:
    as_json = "--json" in sys.argv[1:]
    temp_root = Path(tempfile.mkdtemp(prefix=f"fasb_fisb_canary_{os.getpid()}_{int(time.time())}_", dir="/tmp"))
    try:
        results = [_run_canary(spec, temp_root) for spec in CANARIES]
    finally:
        shutil.rmtree(temp_root, ignore_errors=True)

    caught = sum(1 for r in results if r["caught"])
    total = len(CANARIES)
    payload = {
        "ok": caught == total,
        "summary": {
            "planted_defects_caught": caught,
            "total_canaries": total,
            "recall": round(caught / float(total), 4),
        },
        "canaries": results,
    }
    if as_json:
        print(json.dumps(payload, indent=2))
        return 0 if caught == total else 2
    print(f"CANARY_RECALL={payload['summary']['recall']} ({caught}/{total})")
    for r in results:
        print(f"  - {r['canary_id']}: caught={r['caught']} exit={r['exit_code']} matched={r['matched_tokens']}")
    return 0 if caught == total else 1


if __name__ == "__main__":
    raise SystemExit(main())
