"""Cross-verification pytest suite binding Python fac_core against TypeScript FASB/FISB."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import json
import os
import select
import subprocess
import sys
import tempfile
import time
from pathlib import Path

REPOS_ROOT = Path(__file__).resolve().parents[2]
FAC_PY_SRC = REPOS_ROOT / "fractal-architecture-core" / "fac-py" / "src"
if str(FAC_PY_SRC) not in sys.path:
    sys.path.insert(0, str(FAC_PY_SRC))

from fac_core import anti_lobotomy, bmtca_matcher, fcp_dag  # noqa: E402


def _run_idle_watched(cmd: list[str], cwd: str, idle_sec: float = 180.0) -> subprocess.CompletedProcess[str]:
    """Event-driven select() activity-reset idle watchdog (zero fixed wall-clock timeout)."""
    proc = subprocess.Popen(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdout is not None and proc.stderr is not None
    os.set_blocking(proc.stdout.fileno(), False)
    os.set_blocking(proc.stderr.fileno(), False)
    out_chunks: list[bytes] = []
    err_chunks: list[bytes] = []
    open_fds = {proc.stdout.fileno(): "out", proc.stderr.fileno(): "err"}
    last_activity = time.monotonic()
    while open_fds:
        remaining = idle_sec - (time.monotonic() - last_activity)
        if remaining <= 0:
            proc.kill()
            break
        ready, _, _ = select.select(list(open_fds.keys()), [], [], min(remaining, 1.0))
        if not ready:
            if proc.poll() is not None:
                break
            continue
        last_activity = time.monotonic()
        for fd in ready:
            chunk = os.read(fd, 65536)
            if not chunk:
                del open_fds[fd]
            elif open_fds[fd] == "out":
                out_chunks.append(chunk)
            else:
                err_chunks.append(chunk)
    rc = proc.wait()
    return subprocess.CompletedProcess(
        cmd,
        rc,
        b"".join(out_chunks).decode("utf-8", errors="replace"),
        b"".join(err_chunks).decode("utf-8", errors="replace"),
    )

FASB_REPO = REPOS_ROOT / "fasb-cli"
FISB_REPO = REPOS_ROOT / "fisb-cli"
FASB_BIN = FASB_REPO / "bin" / "fasb"
FISB_BIN = FISB_REPO / "bin" / "fisb"
FIC_ARCHETYPES = FISB_REPO / "dataset" / "fic_archetypes.json"
FIC_WEIGHTS = FISB_REPO / "dataset" / "fic_matcher_272w.json"
FASB_BP = "$FRACTAL_HOME/docs/FASB_FISB_V22_E2E_DOGFOOD_AND_SEMANTIC_OVERHAUL_CAD_BLUEPRINT_v1.md"
FISB_BP = "$FRACTAL_HOME/docs/FISB_RIPGREP_TOOL_THANATOS_FCP_CAD_BLUEPRINT_v2.md"


def test_fac_core_anti_lobotomy_on_src_and_planted_defects() -> None:
    fasb_report = anti_lobotomy.audit_directory(FASB_REPO / "src")
    fisb_report = anti_lobotomy.audit_directory(FISB_REPO / "src")

    assert fasb_report.passed is True, f"FASB src failed anti_lobotomy: {fasb_report.to_dict()}"
    assert fisb_report.passed is True, f"FISB src failed anti_lobotomy: {fisb_report.to_dict()}"

    bad_ts = "export function fakeGate(x: number): number { return 0.99; }\n"
    ts_rep = anti_lobotomy.audit_ts_source(bad_ts, filename="planted_bad.ts")
    assert ts_rep.passed is False
    assert "SELF_MIRROR_THEATER" in ts_rep.hard_vetoes

    bad_diff = (
        "--- a/guard.py\n"
        "+++ b/guard.py\n"
        "@@ -1,3 +1,2 @@\n"
        "-if not valid:\n"
        "-    raise ValueError('blocked')\n"
        "+pass\n"
    )
    diff_rep = anti_lobotomy.audit_diff(bad_diff)
    assert diff_rep.passed is False
    assert len(diff_rep.findings) >= 1

    bad_py = "def run():\n    evaluate_decision_matrix(None)\n"
    py_rep = anti_lobotomy.audit_source(bad_py, filename="planted_h1.py")
    assert py_rep.passed is False
    assert "UNTESTED_INFLUENCE_H1" in py_rep.hard_vetoes


def test_py_and_ts_fic_bmtca_matcher_numerical_parity() -> None:
    py_matcher = bmtca_matcher.BmtcaMatcher.from_files(FIC_ARCHETYPES, FIC_WEIGHTS)
    assert py_matcher.total_params == 272

    dataset = json.loads(FIC_ARCHETYPES.read_text(encoding="utf-8"))
    assert bmtca_matcher.compute_dataset_sha256(dataset) == py_matcher.dataset_sha256

    clean_tensor = [
        [0.02, 0.01, 0.03, 0.02, 0.01, 0.02],
        [0.01, 0.02, 0.01, 0.03, 0.02, 0.01],
        [0.02, 0.01, 0.02, 0.01, 0.02, 0.01],
        [0.01, 0.03, 0.01, 0.02, 0.01, 0.02],
    ]
    prebuild_1d = next(a["matrix"] for a in dataset["archetypes"] if a["id"] == "FIC-AP-14_PREBUILD_1D_COLLAPSE")
    row_as_proof = next(a["matrix"] for a in dataset["archetypes"] if a["id"] == "FIC-AP-13_ROW_AS_PROOF")

    py_clean = py_matcher.match(clean_tensor)
    py_prebuild = py_matcher.match(prebuild_1d)
    py_row = py_matcher.match(row_as_proof)

    ts_script = """
import { BmtcaMatcher, computeDatasetSha256 } from "@fac/core";
import fs from "node:fs";
const [archPath, wtPath, cleanJson, prebuildJson, rowJson] = process.argv.slice(1);
const ds = JSON.parse(fs.readFileSync(archPath, "utf-8"));
const m = BmtcaMatcher.fromFiles(archPath, wtPath);
const out = {
  totalParams: m.totalParams,
  datasetSha256: computeDatasetSha256(ds),
  clean: m.match(JSON.parse(cleanJson)),
  prebuild: m.match(JSON.parse(prebuildJson)),
  row: m.match(JSON.parse(rowJson)),
};
console.log(JSON.stringify(out));
"""
    proc = _run_idle_watched(
        [
            "bun",
            "-e",
            ts_script,
            str(FIC_ARCHETYPES),
            str(FIC_WEIGHTS),
            json.dumps(clean_tensor),
            json.dumps(prebuild_1d),
            json.dumps(row_as_proof),
        ],
        cwd=str(FISB_REPO),
        idle_sec=30.0,
    )
    assert proc.returncode == 0, f"bun parity probe failed: {proc.stderr}"
    ts_out = json.loads(proc.stdout)

    assert ts_out["totalParams"] == py_matcher.total_params == 272
    assert ts_out["datasetSha256"] == py_matcher.dataset_sha256

    for py_res, ts_res in [
        (py_clean, ts_out["clean"]),
        (py_prebuild, ts_out["prebuild"]),
        (py_row, ts_out["row"]),
    ]:
        assert py_res.top_archetype.id == ts_res["topArchetype"]["id"]
        assert abs(py_res.max_risk - ts_res["maxRisk"]) < 1e-12
        for aid, p_py in py_res.probabilities.items():
            p_ts = ts_res["probabilities"][aid]
            assert abs(p_py - p_ts) < 1e-12


def test_fcp_dag_python_and_live_cli_receipts_from_tmp() -> None:
    dag = fcp_dag.FcpDag(
        ["L3", "L2", "L1", "L0"],
        [("L3", "L2"), ("L2", "L1"), ("L1", "L0")],
        entrypoints=["L3"],
    )
    blast = dag.propagate_blast(["L3"], max_hops=3)
    assert blast.topological_order == ("L3", "L2", "L1", "L0")
    assert blast.h1 == ("L2",)
    assert blast.h2 == ("L1",)
    assert blast.h3 == ("L0",)

    with tempfile.TemporaryDirectory(prefix="fac_py_cli_xverify_", dir="/tmp") as tmp_dir:
        fasb_out = Path(tmp_dir) / "fasb_out"
        fisb_out = Path(tmp_dir) / "fisb_out"

        with ThreadPoolExecutor(max_workers=2) as pool:
            fasb_fut = pool.submit(
                _run_idle_watched,
                [str(FASB_BIN), "audit", str(FASB_REPO), "--spec", FASB_BP, "--ndjson", "--out", str(fasb_out)],
                "/tmp",
                180.0,
            )
            fisb_fut = pool.submit(
                _run_idle_watched,
                [
                    str(FISB_BIN),
                    "audit",
                    str(FISB_REPO),
                    "--spec",
                    FISB_BP,
                    "--project",
                    "fractal-intelligence-core",
                    "--ndjson",
                    "--out",
                    str(fisb_out),
                ],
                "/tmp",
                180.0,
            )
            fasb_proc = fasb_fut.result()
            fisb_proc = fisb_fut.result()

        assert fasb_proc.returncode == 0, f"fasb failed: {fasb_proc.stderr}"
        fasb_receipt = json.loads((fasb_out / "audit_receipt.json").read_text(encoding="utf-8"))
        assert fasb_receipt["exitCode"] == 0
        assert fasb_receipt["manifest"]["pass2Annotated"] is True
        assert fasb_receipt["manifest"]["telemetry"]["ripwireCalls"] >= 1
        assert fasb_receipt["manifest"]["telemetry"]["sopk8090Calls"] >= 1
        assert fasb_receipt["manifest"]["telemetry"]["acpStage0DistillTurns"] >= 1
        assert fasb_receipt["manifest"]["telemetry"]["acpStage2ShardReviewTurns"] >= 1
        assert fasb_receipt["manifest"]["telemetry"]["acpPersistentSessionReuses"] >= 1

        assert fisb_proc.returncode == 0, f"fisb failed: {fisb_proc.stderr}"
        fisb_receipt = json.loads((fisb_out / "audit_receipt.json").read_text(encoding="utf-8"))
        assert fisb_receipt["exitCode"] == 0
        assert fisb_receipt["manifest"]["pass2Annotated"] is True
        assert fisb_receipt["manifest"]["telemetry"]["ripwireCalls"] >= 1
        assert fisb_receipt["manifest"]["telemetry"]["sopk8090Calls"] >= 1
        assert fisb_receipt["manifest"]["telemetry"]["arsumbrisCardsLoaded"] >= 12
        assert fisb_receipt["manifest"]["telemetry"]["acpStage0DistillTurns"] >= 1
        assert fisb_receipt["manifest"]["telemetry"]["acpStage2ShardReviewTurns"] >= 1
        assert fisb_receipt["manifest"]["telemetry"]["acpPersistentSessionReuses"] >= 1
