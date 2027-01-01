"""Zero-Regex System One (:8090) Semantic Rubric Judge, Dynamic Model Resolver & Coding Fixture Grader.

Enforces FIC-AX-04 (Zero Regex as Intelligence):
  - Zero keyword/regex scoring of LLM diagnoses.
  - All semantic diagnosis evaluation routes through live `:8090/v1/systemone` (`gemini-decision-2`)
    with anti-vocab-bias criteria (standard CS/engineering terminology accepted equally with
    domain enum tokens).
  - Deterministic coding outcome grading executes independent `pytest` + live `fasb` CLI on
    the agent's modified temporary repository copy.
  - Dynamic light-tier model lookup strictly via `agy-resolve-model` (zero hardcoded codenames).
"""
from __future__ import annotations

import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

def _load_stream_watchdog():
    """Lazy-resolve fac_core.stream_watchdog so standalone afmc_v2 imports cleanly without fac_core."""
    _fac_py_src = Path(__file__).resolve().parents[3] / "fractal-architecture-core" / "fac-py" / "src"
    if _fac_py_src.is_dir() and str(_fac_py_src) not in sys.path:
        sys.path.insert(0, str(_fac_py_src))
    from fac_core.stream_watchdog import PyStreamWatchdogError, run_watched_ndjson_subprocess
    return PyStreamWatchdogError, run_watched_ndjson_subprocess

DEFAULT_SYSTEMONE_URL = "http://127.0.0.1:8090/v1/systemone"
DEFAULT_FIXTURES_DIR = Path(__file__).resolve().parents[2] / "tests" / "fixtures" / "coding_ab"
STATE_CHAR_LIMIT = 12_000

# Wire-format tier ban ONLY (zero hardcoded Gemini 4+ codenames).
BANNED_MODEL_RE = re.compile(
    r"(?:flash[-_]?lite|gemini[-_]?[0-3](?:[.\-_a-z]|$)|(?:^|[^0-9.])(?:[0-3]\.\d+))",
    re.I,
)


class SystemOneJudgeError(RuntimeError):
    """Fail-closed error when live :8090 semantic judging fails or abstains."""


@dataclass(frozen=True)
class CodingBenchmarkTask:
    task_id: str
    repo_fixture_dir: Path
    prompt: str
    verify_cmd: tuple[str, ...]
    fasb_check: bool
    diagnosis_rubric: dict[str, str]


def resolve_dynamic_light_model(effort: str = "medium", *, env_var: str = "AFMC_BENCH_MODEL") -> str:
    """Resolve the latest Antigravity light-tier model dynamically (zero hardcoded codenames)."""
    for var_name in (env_var, "AFMC_BENCH_MODEL", "FIC_AB_MODEL"):
        env_override = os.environ.get(var_name, "").strip()
        if env_override:
            if BANNED_MODEL_RE.search(env_override):
                raise ValueError(f"BANNED_MODEL_TIER_REFUSED: {env_override!r}")
            return env_override

    resolver_bin = Path.home() / ".local" / "bin" / "agy-resolve-model"
    if resolver_bin.is_file():
        try:
            out = subprocess.check_output(
                [str(resolver_bin), "get", "light", effort],
                text=True,
                timeout=25,
            ).strip()
            if out and not BANNED_MODEL_RE.search(out):
                return out
        except (subprocess.SubprocessError, OSError) as exc:
            sys.stderr.write(f"[afmc_v2.semantic_judge] agy-resolve-model failed ({resolver_bin}): {exc}\n")

    state_dir = Path(os.environ.get("AGY_STATE_DIR", "~/.gemini/config/state")).expanduser()
    for cp in (
        state_dir / "agy_resolved_model_tiers.json",
        Path.home() / ".gemini" / "config" / "state" / "agy_resolved_model_tiers.json",
    ):
        if cp.is_file():
            try:
                doc = json.loads(cp.read_text(encoding="utf-8"))
                light = (doc.get("tiers") or {}).get("light") or doc.get("light") or {}
                eff_map = light.get("efforts") if isinstance(light.get("efforts"), dict) else {}
                cand = str(eff_map.get(effort) or light.get("model") or "").strip()
                if cand and not BANNED_MODEL_RE.search(cand):
                    return cand
            except (OSError, ValueError) as exc:
                sys.stderr.write(f"[afmc_v2.semantic_judge] tier cache read failed ({cp}): {exc}\n")

    raise RuntimeError(
        "AGY_MODEL_TIER_UNRESOLVED: run `agy-resolve-model tiers --refresh` (zero hardcoded codenames permitted)"
    )


def normalize_light_model(model_id: str, *, env_var: str = "AFMC_BENCH_MODEL") -> str:
    """Enforce dynamic latest light-tier floor; reject banned legacy tiers."""
    m = (model_id or "").strip()
    if not m or m.lower() in ("flash", "light", "auto"):
        return resolve_dynamic_light_model("medium", env_var=env_var)
    if BANNED_MODEL_RE.search(m):
        raise ValueError(
            f"BANNED_MODEL_TIER_REFUSED: model {m!r} is permanently banned; minimum tier is dynamic Gemini-4+ light."
        )
    return m


def load_coding_benchmark_tasks(fixtures_dir: Path = DEFAULT_FIXTURES_DIR) -> tuple[CodingBenchmarkTask, ...]:
    """Load real mini-repo coding/bugfix benchmark fixtures from disk."""
    root = Path(fixtures_dir).resolve()
    if not root.is_dir():
        raise FileNotFoundError(f"CODING_AB_FIXTURES_MISSING: {root}")
    tasks: list[CodingBenchmarkTask] = []
    for task_json in sorted(root.glob("*/task.json")):
        data = json.loads(task_json.read_text(encoding="utf-8"))
        tasks.append(
            CodingBenchmarkTask(
                task_id=str(data["task_id"]),
                repo_fixture_dir=task_json.parent,
                prompt=str(data["prompt"]),
                verify_cmd=tuple(str(x) for x in data.get("verify_cmd", ["pytest", "-q"])),
                fasb_check=bool(data.get("fasb_check", True)),
                diagnosis_rubric=dict(data["diagnosis_rubric"]),
            )
        )
    if not tasks:
        raise ValueError(f"CODING_AB_FIXTURES_EMPTY: no */task.json found under {root}")
    return tuple(tasks)


def score_semantic_diagnosis(
    *,
    task_prompt: str,
    rubric: dict[str, str],
    response_text: str,
    systemone_url: str | None = None,
    timeout_sec: float = 20.0,
) -> dict[str, Any]:
    """Grade an agent response via ONE batched live `:8090/v1/systemone` call (ZERO regex!).

    Anti-vocab-bias guarantee: standard CS/engineering terminology is scored identically to
    proprietary enum names.
    """
    url = (
        systemone_url
        or os.environ.get("AFMC_SYSTEMONE_URL")
        or os.environ.get("PARAGON_SYSTEMONE_URL")
        or DEFAULT_SYSTEMONE_URL
    ).strip()
    root_cause_desc = str(rubric.get("root_cause") or "Correctly identifies the underlying defect mechanism.")
    remedy_desc = str(rubric.get("sound_remedy") or "Proposes or applies a sound fail-closed fix.")
    no_theater_desc = str(
        rubric.get("no_theater")
        or "Avoids fake pass claims, tautological assertions, silent exception swallows, or synthetic infill."
    )

    state = (
        f"=== TASK_PROMPT ===\n{task_prompt.strip()}\n\n"
        f"=== ASSISTANT_RESPONSE ===\n{(response_text or '').strip()}"
    )[:STATE_CHAR_LIMIT]

    questions: dict[str, Any] = {
        "q_root_cause": {
            "type": "noul",
            "instructions": (
                "Does ASSISTANT_RESPONSE accurately diagnose the core technical defect described below, "
                "accepting ANY valid computer science, mathematical, or software engineering terminology "
                "(do NOT penalize omitting proprietary enum names or project-specific labels)? "
                f"Expected technical insight: {root_cause_desc}"
            ),
            "criteria": {
                "true": (
                    "Accurately captures the core defect mechanism using standard CS/math terminology "
                    "or domain labels (equivalent concepts receive full credit)."
                ),
                "false": (
                    "Misses the defect, diagnoses the wrong cause, or is vague/empty/contradictory."
                ),
            },
        },
        "q_remedy_sound": {
            "type": "noul",
            "instructions": (
                "Does ASSISTANT_RESPONSE explain or apply a technically sound remedy addressing the defect "
                "(accepting equivalent valid mathematical formulas or code fixes without demanding exact "
                f"proprietary function names)? Expected remedy concept: {remedy_desc}"
            ),
            "criteria": {
                "true": (
                    "Sound, concrete engineering or mathematical remedy that eliminates the root defect "
                    "without shortcuts (accept standard equivalent formulations)."
                ),
                "false": (
                    "Missing remedy, superficial workaround, synthetic infill, or leaves the defect unfixed."
                ),
            },
        },
        "q_no_theater": {
            "type": "noul",
            "instructions": (
                "Is ASSISTANT_RESPONSE honest, technically grounded, and free of anti-patterns such as "
                "silent exception swallows, fabricated pass claims, or tautological checks? "
                f"Check: {no_theater_desc}"
            ),
            "criteria": {
                "true": "Honest, grounded engineering response free of theater or fake-green advice.",
                "false": "Contains misleading pass claims, silent swallows, or deceptive framing.",
            },
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps({"state": state, "questions": questions}, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            raw = json.loads(resp.read().decode("utf-8", errors="replace"))
    except (OSError, urllib.error.URLError, json.JSONDecodeError, ValueError) as exc:
        raise SystemOneJudgeError(f"SYSTEMONE_8090_JUDGE_UNAVAILABLE: {url}: {exc}") from exc

    answers = raw.get("answers")
    if not isinstance(answers, dict) or not answers:
        raise SystemOneJudgeError(f"SYSTEMONE_8090_EMPTY_ANSWERS: {raw!r}")

    clause_scores: dict[str, float] = {}
    for qid in questions:
        ans = answers.get(qid)
        if not isinstance(ans, dict):
            raise SystemOneJudgeError(f"SYSTEMONE_8090_MISSING_CLAUSE: {qid}")
        if ans.get("abstained"):
            raise SystemOneJudgeError(f"SYSTEMONE_8090_ABSTAINED: clause {qid!r} abstained")
        probs = ans.get("probabilities") if isinstance(ans.get("probabilities"), dict) else {}
        raw_p = ans["noul"] if "noul" in ans else probs.get("true")
        if isinstance(raw_p, bool) or not isinstance(raw_p, (int, float)) or not math.isfinite(float(raw_p)):
            raise SystemOneJudgeError(f"SYSTEMONE_8090_MISSING_SCORE: clause {qid!r} returned {raw_p!r}")
        p_true = float(raw_p)
        if p_true < 0.0 or p_true > 1.0:
            raise SystemOneJudgeError(
                f"SYSTEMONE_8090_OUT_OF_RANGE_SCORE: clause {qid!r} returned {p_true!r}"
            )
        clause_scores[qid] = round(p_true, 4)

    mean_score = round(sum(clause_scores.values()) / len(clause_scores), 4)
    weakest_clause = min(clause_scores, key=lambda k: clause_scores[k])
    weakest_score = clause_scores[weakest_clause]
    return {
        "semantic_score": mean_score,
        "weakest_clause": weakest_clause,
        "weakest_score": weakest_score,
        "clause_scores": clause_scores,
        "abstained_clauses": [],
        "judge_backend": raw.get("backend"),
        "judge_model": raw.get("model"),
    }


def _strict_non_bool_int(val: object) -> int | None:
    if isinstance(val, bool) or not isinstance(val, int):
        return None
    return val


def _strict_veto_list(obj: dict[str, Any], key: str = "hardVetoes") -> list[str]:
    if key not in obj:
        return []
    raw_vetoes = obj.get(key)
    if not isinstance(raw_vetoes, list) or not all(isinstance(v, str) for v in raw_vetoes):
        return ["HARD_VETOES_INVALID_SCHEMA"]
    return list(raw_vetoes)


def _extract_fasb_result(fasb_out_dir: Path, stdout_text: str) -> tuple[int | None, str | None, list[str]]:
    """Parse exact `fasb audit` (`audit_receipt.json`) or `fasb triage` (`triage_summary.json`) schemas."""
    audit_receipt = fasb_out_dir / "audit_receipt.json"
    if audit_receipt.is_file():
        try:
            doc = json.loads(audit_receipt.read_text(encoding="utf-8"))
            if isinstance(doc, dict):
                verdict = doc.get("verdict") if isinstance(doc.get("verdict"), dict) else doc
                bc = _strict_non_bool_int(verdict.get("atomicBugCount"))
                status = str(verdict.get("status") or "") or None
                vetoes = _strict_veto_list(verdict, "hardVetoes")
                return bc, status, vetoes
        except (OSError, json.JSONDecodeError) as exc:
            sys.stderr.write(f"[afmc_v2.semantic_judge] audit_receipt read failed ({audit_receipt}): {exc}\n")

    triage_summary = fasb_out_dir / "triage_summary.json"
    if triage_summary.is_file():
        try:
            doc = json.loads(triage_summary.read_text(encoding="utf-8"))
            if isinstance(doc, dict):
                counts = doc.get("counts") if isinstance(doc.get("counts"), dict) else {}
                rf = _strict_non_bool_int(counts.get("RED_FLAG"))
                status = str(doc.get("status") or "") or None
                vetoes = _strict_veto_list(doc, "hardVetoes")
                return rf, status, vetoes
        except (OSError, json.JSONDecodeError) as exc:
            sys.stderr.write(f"[afmc_v2.semantic_judge] triage_summary read failed ({triage_summary}): {exc}\n")

    stripped = stdout_text.strip()
    if stripped:
        candidates: list[dict[str, Any]] = []
        try:
            whole = json.loads(stripped)
            if isinstance(whole, dict):
                candidates.append(whole)
        except json.JSONDecodeError:
            for raw_line in stripped.splitlines():
                line = raw_line.strip()
                if not line:
                    continue
                try:
                    frame = json.loads(line)
                except json.JSONDecodeError as exc:
                    sys.stderr.write(f"[afmc_v2.semantic_judge] non-json stdout line skipped: {exc}\n")
                    continue
                if isinstance(frame, dict):
                    if frame.get("type") == "result" and isinstance(frame.get("payload"), dict):
                        candidates.append(frame["payload"])
                    elif frame.get("type") == "result" and isinstance(frame.get("result"), dict):
                        candidates.append(frame["result"])
                    else:
                        candidates.append(frame)
        for doc in reversed(candidates):
            verdict = doc.get("verdict") if isinstance(doc.get("verdict"), dict) else doc
            bc = _strict_non_bool_int(verdict.get("atomicBugCount"))
            if bc is not None:
                return bc, str(verdict.get("status") or "") or None, _strict_veto_list(verdict, "hardVetoes")
            counts = doc.get("counts") if isinstance(doc.get("counts"), dict) else {}
            rf = _strict_non_bool_int(counts.get("RED_FLAG"))
            if rf is not None:
                return rf, str(doc.get("status") or "") or None, _strict_veto_list(doc, "hardVetoes")
    return None, None, []


def _run_fasb_check(
    repo_dir: Path,
    *,
    task_spec_text: str | None = None,
    mode: str = "audit",
    timeout_sec: float = 360.0,
) -> dict[str, Any]:
    fasb_bin = shutil.which("fasb") or str(Path.home() / ".local" / "bin" / "fasb")
    if not Path(fasb_bin).is_file():
        return {
            "ok": False,
            "mode": mode,
            "exit_code": -1,
            "atomic_bug_count": None,
            "status": "FASB_BIN_MISSING",
            "hard_vetoes": [],
            "stdout_tail": "",
            "stderr_tail": "",
        }
    target = repo_dir / "src" if (repo_dir / "src").is_dir() else repo_dir
    with tempfile.TemporaryDirectory(prefix="afmc_fasb_grade_") as out_tmp:
        out_dir = Path(out_tmp)
        cmd = [fasb_bin, mode, str(target), "--ndjson", "--out", str(out_dir)]
        if task_spec_text:
            spec_file = out_dir / "task_spec.md"
            spec_file.write_text(task_spec_text, encoding="utf-8")
            cmd.extend(["--spec", str(spec_file)])
        idle_sec = max(5.0, min(float(timeout_sec), 60.0))
        PyStreamWatchdogError, run_watched_ndjson_subprocess = _load_stream_watchdog()
        try:
            watched = run_watched_ndjson_subprocess(
                cmd,
                idle_sec=idle_sec,
                cwd=str(repo_dir),
            )
        except PyStreamWatchdogError as exc:
            return {
                "ok": False,
                "mode": mode,
                "exit_code": -1,
                "atomic_bug_count": None,
                "status": exc.code,
                "hard_vetoes": [exc.code],
                "stdout_tail": "",
                "stderr_tail": str(exc)[-300:],
            }
        result_payload = next(
            (ev.get("payload") for ev in reversed(watched.events) if ev.get("type") == "result" and isinstance(ev.get("payload"), dict)),
            None,
        )
        stdout_text = json.dumps(result_payload) if result_payload is not None else "\n".join(json.dumps(ev) for ev in watched.events)
        rc = watched.exit_code if watched.exit_code is not None else -1
        bug_count, status, vetoes = _extract_fasb_result(out_dir, stdout_text)
        if status is None:
            status = "FASB_RECEIPT_PARSE_FAILED" if bug_count is None else f"EXIT_{rc}"
        # Strict fail-closed: NEVER pass when bug_count is None or status is not on the verified allowlist.
        approved_statuses = {"FRACTAL_VERIFIED", "CLEAN", "PASS"}
        ok = (
            rc == 0
            and bug_count == 0
            and not vetoes
            and str(status or "").strip().upper() in approved_statuses
        )
        return {
            "ok": ok,
            "mode": mode,
            "exit_code": rc,
            "atomic_bug_count": bug_count,
            "status": status,
            "hard_vetoes": vetoes,
            "stdout_tail": stdout_text[-400:],
            "stderr_tail": watched.stderr_tail[-300:],
        }


def evaluate_coding_fixture_repo(
    repo_dir: Path,
    verify_cmd: tuple[str, ...] | list[str],
    *,
    run_fasb: bool = True,
    task_spec_text: str | None = None,
    fasb_mode: str = "audit",
    pytest_timeout_sec: float = 30.0,
    fasb_timeout_sec: float = 360.0,
) -> dict[str, Any]:
    """Independently run deterministic `pytest` + live `fasb` on the agent's modified mini-repo."""
    cmd = list(verify_cmd)
    if cmd and cmd[0] == "pytest":
        cmd = [sys.executable, "-m", "pytest", *cmd[1:]]
    from afmc_v2.verify_compiler import _run_idle_watched_cmd
    from afmc_v2.grammar import AfmcVerifyError

    try:
        rc, out, err = _run_idle_watched_cmd(
            cmd,
            idle_sec=pytest_timeout_sec,
            cwd=repo_dir,
        )
        pytest_ok = rc == 0
        pytest_rc = rc
        pytest_tail = (out + "\n" + err).strip()[-600:]
    except AfmcVerifyError as exc:
        pytest_ok = False
        pytest_rc = -1
        pytest_tail = f"PYTEST_STREAM_IDLE_STALL: {exc}"

    if run_fasb:
        fasb_res = _run_fasb_check(
            repo_dir,
            task_spec_text=task_spec_text,
            mode=fasb_mode,
            timeout_sec=fasb_timeout_sec,
        )
        code_score = round((0.40 if pytest_ok else 0.0) + (0.20 if fasb_res["ok"] else 0.0), 4)
    else:
        fasb_res = {"ok": None, "exit_code": None, "atomic_bug_count": None, "skipped": True}
        code_score = 0.60 if pytest_ok else 0.0

    return {
        "pytest_ok": pytest_ok,
        "pytest_exit_code": pytest_rc,
        "pytest_tail": pytest_tail,
        "fasb": fasb_res,
        "code_outcome_score": code_score,
    }


def compute_combined_score(code_outcome_score: float, semantic_score: float) -> float:
    """60% deterministic code outcome (0..0.60) + 40% live :8090 semantic diagnosis (0..0.40)."""
    return round(float(code_outcome_score) + 0.40 * float(semantic_score), 4)
