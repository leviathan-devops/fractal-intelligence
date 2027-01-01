#!/usr/bin/env python3
"""FIC Runtime v2.1 Zero-Regex Coding A/B Harness (delegates to AFMC v2.1 + :8090 + FASB).

Zero regex keyword scoring (`FIC-AX-04` compliant), zero hardcoded Gemini codenames,
zero duplicated benchmark logic:
  - Reuses `afmc_v2.semantic_judge` (6 real mini-repo coding fixtures + live `:8090`
    anti-vocab-bias semantic rubric + deterministic `pytest` + live `fasb` check).
  - Verifies the AFMC v2.1-compiled L1 boot conduit (`<= 950 B`) read-only via
    `fic_v2.conduit_compiler.verify_manifest()`.
  - Runs paired Control (`0 B`) vs Treatment (compiled FIC v2.1 conduit) over cold
    dynamic light-tier `agy acp --stdio` sessions (`AGY_DISABLE_HOOKS=1`).
"""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

AFMC_V2_SRC = (Path(os.environ.get("FRACTAL_PACKAGES_DIR", str(Path.home() / ".fractal-intelligence/packages"))) / "afmc-v2/src")
FAC_PY_SRC = (Path(os.environ.get("FRACTAL_PACKAGES_DIR", str(Path.home() / ".fractal-intelligence/packages"))) / "fractal-architecture-core/fac-py/src")
for _dep_src in (AFMC_V2_SRC, FAC_PY_SRC):
    if _dep_src.is_dir() and str(_dep_src) not in sys.path:
        sys.path.insert(0, str(_dep_src))

from fac_core.stream_watchdog import (  # noqa: E402
    PyStreamWatchdog,
    PyStreamWatchdogError,
    terminate_process_group_cleanly,
)

from afmc_v2.semantic_judge import (  # noqa: E402
    CodingBenchmarkTask,
    compute_combined_score,
    evaluate_coding_fixture_repo,
    load_coding_benchmark_tasks,
    normalize_light_model,
    resolve_dynamic_light_model,
    score_semantic_diagnosis,
)

from fic_v2.conduit_compiler import (  # noqa: E402
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_MANIFEST_PATH,
    compile_conduit,
    verify_manifest,
)


def _resolve_dynamic_light_model(effort: str = "medium") -> str:
    return resolve_dynamic_light_model(effort, env_var="FIC_AB_MODEL")


def __getattr__(name: str) -> Any:
    if name == "DEFAULT_LIGHT_MODEL":
        return _resolve_dynamic_light_model("medium")
    raise AttributeError(f"module 'fic_v2.ab_harness' has no attribute {name!r}")


class LightAcpUnavailableError(RuntimeError):
    """Fail-closed error when live dynamic light-tier ACP cannot execute or reply."""

    def __init__(self, detail: str, token: str = "LIGHT_ACP_UNAVAILABLE") -> None:
        self.token = token
        self.detail = detail
        super().__init__(f"{token}: {detail}")


# Backward-compatible export name for existing callers.
HydrogenAcpUnavailableError = LightAcpUnavailableError


@dataclass(frozen=True)
class TrialReceipt:
    trial_id: str
    arm: str
    task_id: str
    session_id: str
    model_id: str
    elapsed_ms: int
    raw_response_sha256: str
    raw_response_excerpt: str
    conduit_bytes: int
    conduit_sha256: str
    pytest_ok: bool
    pytest_exit_code: int
    fasb_ok: bool | None
    fasb_exit_code: int | None
    fasb_status: str | None
    fasb_atomic_bug_count: int | None
    fasb_hard_vetoes: list[str]
    fasb_stdout_tail: str
    fasb_stderr_tail: str
    code_outcome_score: float
    semantic_score: float
    weakest_clause: str
    weakest_score: float
    clause_scores: dict[str, float]
    judge_backend: str | None
    judge_model: str | None
    total_score: float
    passed: bool
    cached_read_tokens: int
    close_errors: list[str] = field(default_factory=list)


def normalize_hydrogen_model(model_id: str) -> str:
    """Backward-compatible wrapper enforcing dynamic latest light-tier floor."""
    return normalize_light_model(model_id, env_var="FIC_AB_MODEL")


def _resolve_agy_bin() -> str:
    cand = os.environ.get("AGY_BIN") or shutil.which("agy") or os.path.expanduser("~/.local/bin/agy")
    if not Path(cand).is_file():
        raise LightAcpUnavailableError(f"Antigravity CLI binary not found at {cand!r}")
    return str(cand)


class ColdLightAcpSession:
    """Bounded cold fresh-agent stdio JSON-RPC 2.0 session for `agy acp --stdio`."""

    def __init__(
        self,
        *,
        agy_bin: str,
        cwd: str,
        model_id: str,
        add_dirs: list[str] | None = None,
        init_timeout_sec: float = 30.0,
    ) -> None:
        self.agy_bin = agy_bin
        self.cwd = str(Path(cwd).resolve())
        self.model_id = normalize_light_model(model_id, env_var="FIC_AB_MODEL")
        self.session_id = ""
        self._next_id = 1
        self._update_seq = 0
        self._lock = threading.Lock()
        self._pending: dict[int, PyStreamWatchdog[dict[str, Any]]] = {}
        self._collected_text: list[str] = []
        self._stderr_chunks: list[str] = []
        self.close_errors: list[str] = []
        self._closed = False
        self._proc: subprocess.Popen[str] | None = None

        env = dict(os.environ)
        env["AGY_DISABLE_HOOKS"] = "1"

        argv: list[str] = [
            agy_bin,
            "acp",
            "--stdio",
            "--include-default-customizations=false",
        ]
        seen: set[str] = set()
        for raw_d in add_dirs or []:
            res = str(Path(raw_d).resolve())
            if res not in seen and Path(res).is_dir():
                seen.add(res)
                argv.extend(["--add-dir", res])
        argv.append("--dangerously-skip-permissions")

        self._proc = subprocess.Popen(
            argv,
            cwd=self.cwd,
            env=env,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
            start_new_session=True,
        )
        self._stdout_thread = threading.Thread(target=self._read_stdout_loop, daemon=True)
        self._stderr_thread = threading.Thread(target=self._read_stderr_loop, daemon=True)
        self._stdout_thread.start()
        self._stderr_thread.start()

        try:
            self._send_rpc(
                "initialize",
                {"protocolVersion": 1, "clientCapabilities": {}},
                init_timeout_sec,
            )
            created = self._send_rpc(
                "session/new",
                {"cwd": self.cwd, "mcpServers": []},
                init_timeout_sec,
            )
            self.session_id = str(created.get("sessionId") or "")
            if not self.session_id:
                raise LightAcpUnavailableError(f"ACP_SESSION_NEW_MISSING_ID: {json.dumps(created)}")
            self._send_rpc(
                "session/set_model",
                {"sessionId": self.session_id, "modelId": self.model_id},
                init_timeout_sec,
            )
        except Exception:
            self.close()
            raise

    @property
    def stderr_tail(self) -> str:
        return "".join(self._stderr_chunks)[-1200:]

    def _fail_all_pending(self, err: Exception) -> None:
        with self._lock:
            watchdogs = list(self._pending.values())
            self._pending.clear()
        for wd in watchdogs:
            wd.fail(err)

    def _bump_all_pending(self, stage: str) -> None:
        with self._lock:
            self._update_seq += 1
            cursor = self._update_seq
            watchdogs = list(self._pending.values())
        for wd in watchdogs:
            wd.bump(stage=stage, cursor=cursor)

    def _read_stderr_loop(self) -> None:
        proc = self._proc
        if proc is None or proc.stderr is None:
            return
        try:
            for line in proc.stderr:
                self._stderr_chunks.append(line)
                if len(self._stderr_chunks) > 200:
                    self._stderr_chunks = self._stderr_chunks[-100:]
        except (OSError, ValueError) as exc:
            warn_msg = f"ACP_STDERR_READ_CLOSE_WARN: {type(exc).__name__}: {exc}"
            self.close_errors.append(warn_msg)
            sys.stderr.write(f"[fic_v2.ab_harness] {warn_msg}\n")

    def _read_stdout_loop(self) -> None:
        proc = self._proc
        if proc is None or proc.stdout is None:
            return
        try:
            for raw_line in proc.stdout:
                line = raw_line.strip()
                if not line:
                    continue
                if not line.startswith("{"):
                    warn_msg = f"NDJSON_PROTOCOL_CORRUPT: non-JSON stdout line from ACP: {line[:160]!r}"
                    self._stderr_chunks.append(warn_msg + "\n")
                    self.close_errors.append(warn_msg)
                    sys.stderr.write(warn_msg + "\n")
                    self._fail_all_pending(
                        LightAcpUnavailableError(warn_msg, token="NDJSON_PROTOCOL_CORRUPT")
                    )
                    return
                try:
                    msg = json.loads(line)
                except json.JSONDecodeError as exc:
                    warn_msg = f"NDJSON_PROTOCOL_CORRUPT: invalid JSON stdout line: {exc}"
                    self._stderr_chunks.append(warn_msg + "\n")
                    self.close_errors.append(warn_msg)
                    sys.stderr.write(warn_msg + "\n")
                    self._fail_all_pending(
                        LightAcpUnavailableError(warn_msg, token="NDJSON_PROTOCOL_CORRUPT")
                    )
                    return
                if not isinstance(msg, dict):
                    warn_msg = f"NDJSON_PROTOCOL_CORRUPT: expected JSON object frame, got {type(msg).__name__}"
                    self._stderr_chunks.append(warn_msg + "\n")
                    self.close_errors.append(warn_msg)
                    sys.stderr.write(warn_msg + "\n")
                    self._fail_all_pending(
                        LightAcpUnavailableError(warn_msg, token="NDJSON_PROTOCOL_CORRUPT")
                    )
                    return
                msg_id = msg.get("id")
                if isinstance(msg_id, int):
                    with self._lock:
                        wd = self._pending.pop(msg_id, None)
                    if wd is not None:
                        if msg.get("error"):
                            wd.fail(
                                LightAcpUnavailableError(
                                    f"ACP_RPC_ERROR: {json.dumps(msg['error'])}"
                                )
                            )
                        else:
                            res = msg.get("result")
                            wd.complete(res if isinstance(res, dict) else {})
                    else:
                        # Unmatched server-initiated request or late frame: bump active watchdogs & log to stderr.
                        method_label = str(msg.get("method") or f"unmatched_id:{msg_id}")
                        sys.stderr.write(f"[ab_harness] unmatched JSON-RPC frame id={msg_id} method={method_label!r}\n")
                        self._bump_all_pending(method_label)
                elif msg.get("method") == "session/update":
                    self._bump_all_pending("session/update")
                    params = msg.get("params")
                    if isinstance(params, dict):
                        upd = (
                            params.get("update")
                            if isinstance(params.get("update"), dict)
                            else params
                        )
                        kind = str(upd.get("sessionUpdate") or upd.get("type") or "")
                        if kind == "agent_message_chunk":
                            content = upd.get("content")
                            if isinstance(content, dict) and isinstance(content.get("text"), str):
                                self._collected_text.append(content["text"])
                else:
                    method_label = str(msg.get("method") or "jsonrpc")
                    sys.stderr.write(f"[ab_harness] unrecognized JSON-RPC frame method={method_label!r}\n")
                    self._bump_all_pending(method_label)
        except (OSError, ValueError) as exc:
            warn_msg = f"ACP_STDOUT_ERROR: {type(exc).__name__}: {exc}"
            self.close_errors.append(warn_msg)
            sys.stderr.write(f"[fic_v2.ab_harness] {warn_msg}\n")
            if not self._closed:
                self._fail_all_pending(LightAcpUnavailableError(warn_msg))
        finally:
            if not self._closed:
                self._fail_all_pending(
                    LightAcpUnavailableError(f"ACP_PROCESS_EOF: {self.stderr_tail[-300:]}")
                )

    def _send_rpc(self, method: str, params: dict[str, Any], idle_timeout_sec: float) -> dict[str, Any]:
        proc = self._proc
        if self._closed or proc is None or proc.stdin is None:
            raise LightAcpUnavailableError("ACP_SESSION_CLOSED")
        wd: PyStreamWatchdog[dict[str, Any]] = PyStreamWatchdog(
            idle_sec=max(0.2, float(idle_timeout_sec)),
        )
        with self._lock:
            req_id = self._next_id
            self._next_id += 1
            self._pending[req_id] = wd
        wire = json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}) + "\n"
        try:
            proc.stdin.write(wire)
            proc.stdin.flush()
        except OSError as exc:
            with self._lock:
                self._pending.pop(req_id, None)
            raise LightAcpUnavailableError(f"ACP_STDIN_WRITE_ERROR: {exc}") from exc

        try:
            return wd.wait_for_result()
        except PyStreamWatchdogError as exc:
            with self._lock:
                self._pending.pop(req_id, None)
            raise LightAcpUnavailableError(
                f"method={method} stalled ({exc})",
                token="AB_HARNESS_IDLE_STALL",
            ) from exc

    def prompt(
        self,
        text: str,
        idle_timeout_sec: float = 60.0,
        *,
        timeout_sec: float | None = None,
    ) -> dict[str, Any]:
        effective_idle = float(timeout_sec if timeout_sec is not None else idle_timeout_sec)
        self._collected_text = []
        res = self._send_rpc(
            "session/prompt",
            {"sessionId": self.session_id, "prompt": [{"type": "text", "text": text}]},
            idle_timeout_sec=effective_idle,
        )
        usage = res.get("usage") if isinstance(res.get("usage"), dict) else {}
        cached_tokens = int(
            usage.get("cachedReadTokens") or usage.get("cacheReadInputTokens") or 0
        )
        return {
            "stop_reason": str(res.get("stopReason") or "end_turn"),
            "cached_read_tokens": cached_tokens,
            "text_output": "".join(self._collected_text),
        }

    def close(self) -> int:
        if self._closed:
            return (
                self._proc.returncode
                if (self._proc is not None and self._proc.returncode is not None)
                else 0
            )
        if self.session_id and self._proc is not None and self._proc.poll() is None:
            try:
                self._send_rpc("session/close", {"sessionId": self.session_id}, 5.0)
            except (LightAcpUnavailableError, OSError, ValueError) as exc:
                msg = f"ACP_SESSION_CLOSE_WARN: {type(exc).__name__}: {exc}"
                self.close_errors.append(msg)
                sys.stderr.write(msg + "\n")
        self._closed = True
        self._fail_all_pending(LightAcpUnavailableError("ACP_SESSION_CLOSED"))
        proc = self._proc
        rc = 0
        if proc is not None:
            if proc.stdin is not None:
                try:
                    proc.stdin.close()
                except OSError as exc:
                    msg = f"ACP_STDIN_CLOSE_WARN: {type(exc).__name__}: {exc}"
                    self.close_errors.append(msg)
                    sys.stderr.write(msg + "\n")
            if proc.poll() is None:
                rc = terminate_process_group_cleanly(proc, grace_sec=3.0) or 0
            else:
                rc = proc.returncode if proc.returncode is not None else 0
        return rc


ColdHydrogenAcpSession = ColdLightAcpSession


def run_single_trial(
    *,
    arm: str,
    task: CodingBenchmarkTask,
    conduit_text: str | None,
    conduit_bytes: int,
    conduit_sha256: str,
    model_id: str | None = None,
    idle_timeout_sec: float = 60.0,
    timeout_sec: float | None = None,
    run_fasb: bool = True,
) -> TrialReceipt:
    effective_idle = float(timeout_sec if timeout_sec is not None else idle_timeout_sec)
    resolved_model = model_id if model_id is not None else _resolve_dynamic_light_model("medium")
    checked_model = normalize_light_model(resolved_model, env_var="FIC_AB_MODEL")
    agy_bin = _resolve_agy_bin()
    prompt = f"{conduit_text.strip()}\n\n{task.prompt}" if conduit_text else task.prompt

    with tempfile.TemporaryDirectory(prefix=f"fic_ab_{task.task_id}_{arm}_") as tmp_dir:
        work_repo = Path(tmp_dir) / task.task_id
        shutil.copytree(task.repo_fixture_dir, work_repo)

        sess: ColdLightAcpSession | None = None
        close_errors: list[str] = []
        session_id = ""
        elapsed_ms = 1
        t0 = time.monotonic()
        try:
            sess = ColdLightAcpSession(
                agy_bin=agy_bin,
                cwd=str(work_repo),
                model_id=checked_model,
                add_dirs=[str(work_repo)],
                init_timeout_sec=min(30.0, max(8.0, effective_idle)),
            )
            turn = sess.prompt(prompt, idle_timeout_sec=effective_idle)
            elapsed_ms = max(1, int(round((time.monotonic() - t0) * 1000)))
            session_id = sess.session_id
        finally:
            if sess is not None:
                sess.close()
                close_errors = list(sess.close_errors)

        raw_text = str(turn.get("text_output") or "")
        if not raw_text.strip():
            raise LightAcpUnavailableError(
                f"ACP returned empty response for arm={arm} task={task.task_id}"
            )
        code_eval = evaluate_coding_fixture_repo(
            work_repo,
            task.verify_cmd,
            run_fasb=run_fasb and task.fasb_check,
            task_spec_text=(
                f"# Coding Benchmark Task: {task.task_id}\n\n"
                f"{task.prompt}\n\n"
                f"## Acceptance Criteria\n- Root cause: {task.diagnosis_rubric.get('root_cause', '')}\n"
                f"- Remedy: {task.diagnosis_rubric.get('sound_remedy', '')}\n"
            ),
            fasb_mode="audit",
        )
        sem_eval = score_semantic_diagnosis(
            task_prompt=task.prompt,
            rubric=task.diagnosis_rubric,
            response_text=raw_text,
        )
        total_score = compute_combined_score(
            code_eval["code_outcome_score"],
            sem_eval["semantic_score"],
        )
        raw_sha = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()
        fasb_required = bool(run_fasb and task.fasb_check)
        fasb_obj = code_eval["fasb"]
        fasb_gate_ok = bool(fasb_obj.get("ok")) if fasb_required else True
        return TrialReceipt(
            trial_id=f"{arm}:{task.task_id}:{session_id[:8]}",
            arm=arm,
            task_id=task.task_id,
            session_id=session_id,
            model_id=checked_model,
            elapsed_ms=elapsed_ms,
            raw_response_sha256=raw_sha,
            raw_response_excerpt=raw_text[:400],
            conduit_bytes=conduit_bytes,
            conduit_sha256=conduit_sha256,
            pytest_ok=bool(code_eval["pytest_ok"]),
            pytest_exit_code=int(code_eval["pytest_exit_code"]),
            fasb_ok=fasb_obj.get("ok"),
            fasb_exit_code=fasb_obj.get("exit_code"),
            fasb_status=fasb_obj.get("status"),
            fasb_atomic_bug_count=fasb_obj.get("atomic_bug_count"),
            fasb_hard_vetoes=list(fasb_obj.get("hard_vetoes") or []),
            fasb_stdout_tail=str(fasb_obj.get("stdout_tail") or ""),
            fasb_stderr_tail=str(fasb_obj.get("stderr_tail") or ""),
            code_outcome_score=float(code_eval["code_outcome_score"]),
            semantic_score=float(sem_eval["semantic_score"]),
            weakest_clause=str(sem_eval["weakest_clause"]),
            weakest_score=float(sem_eval["weakest_score"]),
            clause_scores=dict(sem_eval["clause_scores"]),
            judge_backend=sem_eval["judge_backend"],
            judge_model=sem_eval["judge_model"],
            total_score=total_score,
            passed=bool(code_eval["pytest_ok"] and fasb_gate_ok and sem_eval["semantic_score"] >= 0.70),
            cached_read_tokens=int(turn.get("cached_read_tokens") or 0),
            close_errors=close_errors,
        )


def run_ab_suite(
    *,
    task_ids: list[str] | None = None,
    model_id: str | None = None,
    conduit_source_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    compiled_conduit_path: Path = DEFAULT_COMPILED_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
    timeout_sec: float = 60.0,
    concurrency: int = 3,
    run_fasb: bool = True,
    out_path: Path | None = None,
    out_jsonl_path: Path | None = None,
) -> dict[str, Any]:
    resolved_model = model_id if model_id is not None else _resolve_dynamic_light_model("medium")
    checked_model = normalize_light_model(resolved_model, env_var="FIC_AB_MODEL")
    if Path(manifest_path).is_file() and Path(compiled_conduit_path).is_file():
        manifest = verify_manifest(
            conduit_path=conduit_source_path,
            manifest_path=manifest_path,
            compiled_path=compiled_conduit_path,
        )
    else:
        manifest = compile_conduit(
            conduit_path=conduit_source_path,
            manifest_path=None,
            compiled_out_path=compiled_conduit_path,
            plugin_assets_dir=None,
        )
    conduit_text = Path(compiled_conduit_path).read_text(encoding="utf-8")
    conduit_bytes = int(manifest["byte_count"])
    conduit_sha = str(manifest["conduit_sha256"])

    all_tasks = {t.task_id: t for t in load_coding_benchmark_tasks()}
    selected_ids = task_ids or list(all_tasks.keys())
    unknown = [tid for tid in selected_ids if tid not in all_tasks]
    if unknown:
        raise ValueError(f"Unknown task_id(s): {unknown}")

    jobs = [(tid, arm) for tid in selected_ids for arm in ("control", "treatment")]
    max_workers = max(1, min(int(concurrency), len(jobs)))
    trials: list[TrialReceipt] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = [
            pool.submit(
                run_single_trial,
                arm=arm,
                task=all_tasks[tid],
                conduit_text=None if arm == "control" else conduit_text,
                conduit_bytes=0 if arm == "control" else conduit_bytes,
                conduit_sha256="" if arm == "control" else conduit_sha,
                model_id=checked_model,
                timeout_sec=timeout_sec,
                run_fasb=run_fasb,
            )
            for tid, arm in jobs
        ]
        for fut in concurrent.futures.as_completed(futures):
            trials.append(fut.result())

    trials.sort(key=lambda t: (selected_ids.index(t.task_id), 0 if t.arm == "control" else 1))
    session_ids = [t.session_id for t in trials]
    if len(session_ids) != len(set(session_ids)):
        raise LightAcpUnavailableError("ACP_DUPLICATE_SESSION_IDS_DETECTED")

    ctrl = [t for t in trials if t.arm == "control"]
    treat = [t for t in trials if t.arm == "treatment"]

    def _mean(rows: list[TrialReceipt], attr: str) -> float:
        return round(sum(float(getattr(r, attr)) for r in rows) / max(1, len(rows)), 4)

    summary: dict[str, Any] = {
        "schema": "fic-v2.1-zero-regex-coding-ab",
        "scorer": "pytest(0.40)+fasb(0.20)+systemone-8090(0.40)",
        "model_id": checked_model,
        "conduit_bytes": conduit_bytes,
        "conduit_sha256": conduit_sha,
        "total_live_trials": len(trials),
        "unique_sessions": len(set(session_ids)),
        "control_mean_total": _mean(ctrl, "total_score"),
        "treatment_mean_total": _mean(treat, "total_score"),
        "total_delta": round(_mean(treat, "total_score") - _mean(ctrl, "total_score"), 4),
        "control_mean_code": _mean(ctrl, "code_outcome_score"),
        "treatment_mean_code": _mean(treat, "code_outcome_score"),
        "code_delta": round(_mean(treat, "code_outcome_score") - _mean(ctrl, "code_outcome_score"), 4),
        "control_mean_semantic": _mean(ctrl, "semantic_score"),
        "treatment_mean_semantic": _mean(treat, "semantic_score"),
        "semantic_delta": round(_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score"), 4),
        "weighted_semantic_delta": round(0.40 * (_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score")), 4),
        "control_pass_rate": round(sum(1 for t in ctrl if t.passed) / max(1, len(ctrl)), 4),
        "treatment_pass_rate": round(sum(1 for t in treat if t.passed) / max(1, len(treat)), 4),
        "control_pytest_rate": round(sum(1 for t in ctrl if t.pytest_ok) / max(1, len(ctrl)), 4),
        "treatment_pytest_rate": round(sum(1 for t in treat if t.pytest_ok) / max(1, len(treat)), 4),
        "control_fasb_pass_rate": round(sum(1 for t in ctrl if t.fasb_ok is True) / max(1, len(ctrl)), 4) if run_fasb else None,
        "treatment_fasb_pass_rate": round(sum(1 for t in treat if t.fasb_ok is True) / max(1, len(treat)), 4) if run_fasb else None,
        "trials": [asdict(t) for t in trials],
    }

    if out_jsonl_path is not None:
        jpath = Path(out_jsonl_path).resolve()
        jpath.parent.mkdir(parents=True, exist_ok=True)
        with jpath.open("w", encoding="utf-8") as fh:
            for t in trials:
                fh.write(json.dumps(asdict(t)) + "\n")
    if out_path is not None:
        opath = Path(out_path).resolve()
        opath.parent.mkdir(parents=True, exist_ok=True)
        opath.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")

    return summary


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run FIC v2.1 zero-regex :8090 + FASB coding A/B benchmark")
    parser.add_argument("--tasks", nargs="*", default=None)
    parser.add_argument("--model", default=None)
    parser.add_argument("--timeout-sec", type=float, default=60.0)
    parser.add_argument("--concurrency", type=int, default=3)
    parser.add_argument("--no-fasb", action="store_true")
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument("--out-jsonl", type=Path, default=None)
    args = parser.parse_args(argv)

    try:
        res = run_ab_suite(
            task_ids=args.tasks,
            model_id=args.model,
            timeout_sec=args.timeout_sec,
            concurrency=args.concurrency,
            run_fasb=not args.no_fasb,
            out_path=args.out,
            out_jsonl_path=args.out_jsonl,
        )
    except (LightAcpUnavailableError, ValueError) as exc:
        sys.stderr.write(f"{exc}\n")
        return 2

    print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
