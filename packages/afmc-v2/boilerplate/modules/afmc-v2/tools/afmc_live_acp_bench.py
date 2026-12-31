#!/usr/bin/env python3
"""Zero-Regex Real Multi-Turn Coding A/B Benchmark for AFMC v2.1.

Compares paired Control (0 B conduit) vs Treatment (compiled <= 1,024 B AFMC v2.1
L1 conduit) over real `agy acp --stdio` JSON-RPC 2.0 sessions on 6 real mini-repo
coding/bugfix fixtures with planted defects.

Hard invariants:
  - FIC-AX-04 compliant: ZERO regex/keyword scoring of LLM responses!
  - Grading = 60% deterministic outcome (`pytest` + live `fasb`) + 40% live `:8090`
    `gemini-decision-2` anti-vocab-bias semantic diagnosis judge.
  - Dynamic latest light-tier model via `agy-resolve-model` (ZERO hardcoded codenames!).
  - AGY_DISABLE_HOOKS=1 for clean benchmark isolation.
  - Zero self-mirroring or null-receipt spoofing; outputs verifiable JSONL receipts.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import ast
import hashlib
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = REPO_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from afmc_v2.compiler import compile_file  # noqa: E402
from afmc_v2.semantic_judge import (  # noqa: E402
    BANNED_MODEL_RE,
    CodingBenchmarkTask,
    compute_combined_score,
    evaluate_coding_fixture_repo,
    load_coding_benchmark_tasks,
    normalize_light_model,
    resolve_dynamic_light_model,
    score_semantic_diagnosis,
)

DEFAULT_AFMC_EXAMPLE = REPO_ROOT / "examples" / "runtime_proof_gate.afmc"


def _resolve_dynamic_light_model(effort: str = "medium") -> str:
    return resolve_dynamic_light_model(effort, env_var="AFMC_BENCH_MODEL")


def normalize_hydrogen_model(model_id: str) -> str:
    """Backward-compatible alias delegating strictly to dynamic `normalize_light_model`."""
    return normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")


def __getattr__(name: str):
    if name == "DEFAULT_LIGHT_MODEL":
        return _resolve_dynamic_light_model("medium")
    raise AttributeError(f"module 'afmc_live_acp_bench' has no attribute {name!r}")


class AcpBenchmarkError(RuntimeError):
    """Fail-closed error when live dynamic light-tier ACP execution fails."""


def resolve_agy_bin() -> str:
    cand = os.environ.get("AGY_BIN") or shutil.which("agy") or os.path.expanduser("~/.local/bin/agy")
    if not Path(cand).is_file():
        raise AcpBenchmarkError(f"LIGHT_ACP_UNAVAILABLE: agy binary not found at {cand!r}")
    return str(cand)


def _load_py_stream_watchdog():
    """Lazy-load PyStreamWatchdog from fac_core (standalone repo isolation safe)."""
    fac_src = (Path(os.environ.get("FRACTAL_PACKAGES_DIR", str(Path.home() / ".fractal-intelligence/packages"))) / "fractal-architecture-core/fac-py/src")
    if fac_src.is_dir() and str(fac_src) not in sys.path:
        sys.path.insert(0, str(fac_src))
    from fac_core.stream_watchdog import PyStreamWatchdog, PyStreamWatchdogError
    return PyStreamWatchdog, PyStreamWatchdogError


class LiveAcpSession:
    """Minimal JSON-RPC 2.0 stdio client for `agy acp --stdio` governed by PyStreamWatchdog."""

    def __init__(
        self,
        *,
        agy_bin: str,
        cwd: Path,
        model_id: str,
        init_timeout_sec: float = 30.0,
    ) -> None:
        self.agy_bin = agy_bin
        self.cwd = str(cwd.resolve())
        self.model_id = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
        self.session_id = ""
        self._next_id = 1
        self._lock = threading.Lock()
        self._pending: dict[int, Any] = {}
        self._collected_text: list[str] = []
        self._stderr_chunks: list[str] = []
        self._close_errors: list[str] = []
        self._closed = False

        env = dict(os.environ)
        env["AGY_DISABLE_HOOKS"] = "1"

        argv = [
            self.agy_bin,
            "acp",
            "--stdio",
            "--add-dir",
            self.cwd,
            "--include-default-customizations=false",
            "--dangerously-skip-permissions",
        ]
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
            self._send_rpc("initialize", {"protocolVersion": 1, "clientCapabilities": {}}, init_timeout_sec)
            created = self._send_rpc("session/new", {"cwd": self.cwd, "mcpServers": []}, init_timeout_sec)
            self.session_id = str(created.get("sessionId") or "")
            if not self.session_id:
                raise AcpBenchmarkError(f"ACP_SESSION_NEW_MISSING_ID: {json.dumps(created)}")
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

    @property
    def close_errors(self) -> tuple[str, ...]:
        return tuple(self._close_errors)

    def _fail_all_pending(self, err: Exception) -> None:
        with self._lock:
            items = list(self._pending.values())
            self._pending.clear()
        for wd in items:
            wd.fail(err)

    def _bump_all_pending(self, stage: str) -> None:
        with self._lock:
            items = list(self._pending.values())
        for wd in items:
            wd.bump(stage=stage)

    def _read_stderr_loop(self) -> None:
        if self._proc.stderr is None:
            return
        try:
            for line in self._proc.stderr:
                self._stderr_chunks.append(line)
                if len(self._stderr_chunks) > 200:
                    self._stderr_chunks = self._stderr_chunks[-100:]
        except OSError as exc:
            warn_msg = f"ACP_STDERR_READ_CLOSE_WARN: {type(exc).__name__}: {exc}"
            self._close_errors.append(warn_msg)
            self._stderr_chunks.append(warn_msg + "\n")
            sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")

    def _read_stdout_loop(self) -> None:
        if self._proc.stdout is None:
            return
        try:
            for raw_line in self._proc.stdout:
                line = raw_line.strip()
                if not line:
                    continue
                if not line.startswith("{"):
                    warn_msg = f"NDJSON_PROTOCOL_CORRUPT: non-JSON stdout line from ACP: {line[:120]!r}"
                    self._close_errors.append(warn_msg)
                    self._stderr_chunks.append(warn_msg + "\n")
                    sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")
                    if not self._closed:
                        self._fail_all_pending(AcpBenchmarkError(warn_msg))
                    return
                try:
                    msg = json.loads(line)
                except json.JSONDecodeError as exc:
                    warn_msg = f"NDJSON_PROTOCOL_CORRUPT: {exc}: {line[:120]}"
                    self._close_errors.append(warn_msg)
                    self._stderr_chunks.append(warn_msg + "\n")
                    sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")
                    if not self._closed:
                        self._fail_all_pending(AcpBenchmarkError(warn_msg))
                    return
                if not isinstance(msg, dict):
                    warn_msg = f"NDJSON_PROTOCOL_CORRUPT: expected JSON object frame, got {type(msg).__name__}"
                    self._close_errors.append(warn_msg)
                    self._stderr_chunks.append(warn_msg + "\n")
                    sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")
                    if not self._closed:
                        self._fail_all_pending(AcpBenchmarkError(warn_msg))
                    return
                msg_id = msg.get("id")
                if isinstance(msg_id, int):
                    with self._lock:
                        wd = self._pending.pop(msg_id, None)
                    if wd is not None:
                        if msg.get("error"):
                            wd.fail(AcpBenchmarkError(f"ACP_RPC_ERROR: {json.dumps(msg['error'])}"))
                        else:
                            res = msg.get("result")
                            wd.complete(res if isinstance(res, dict) else {})
                elif msg.get("method") == "session/update":
                    self._bump_all_pending("session/update")
                    params = msg.get("params")
                    if isinstance(params, dict):
                        upd = params.get("update") if isinstance(params.get("update"), dict) else params
                        kind = str(upd.get("sessionUpdate") or upd.get("type") or "")
                        if kind == "agent_message_chunk":
                            content = upd.get("content")
                            if isinstance(content, dict) and isinstance(content.get("text"), str):
                                self._collected_text.append(content["text"])
                else:
                    self._bump_all_pending(str(msg.get("method") or "jsonrpc"))
        except (OSError, ValueError) as exc:
            warn_msg = f"ACP_STDOUT_ERROR: {type(exc).__name__}: {exc}"
            self._close_errors.append(warn_msg)
            self._stderr_chunks.append(warn_msg + "\n")
            sys.stderr.write(f"[afmc_live_acp_bench] {warn_msg}\n")
            if not self._closed:
                self._fail_all_pending(AcpBenchmarkError(warn_msg))
        finally:
            if not self._closed:
                self._fail_all_pending(AcpBenchmarkError(f"ACP_PROCESS_EOF: {self.stderr_tail[-300:]}"))

    def _send_rpc(self, method: str, params: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
        if self._closed or self._proc.stdin is None:
            raise AcpBenchmarkError("ACP_SESSION_CLOSED")
        PyStreamWatchdog, PyStreamWatchdogError = _load_py_stream_watchdog()
        wd = PyStreamWatchdog(idle_sec=max(1.0, float(timeout_sec)))
        with self._lock:
            req_id = self._next_id
            self._next_id += 1
            self._pending[req_id] = wd
        wire = json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}) + "\n"
        self._proc.stdin.write(wire)
        self._proc.stdin.flush()
        try:
            res = wd.wait_for_result()
        except PyStreamWatchdogError as exc:
            with self._lock:
                self._pending.pop(req_id, None)
            raise AcpBenchmarkError(f"ACP_STREAM_IDLE_STALL: {method} ({exc})") from exc
        return res if isinstance(res, dict) else {}

    def prompt(self, text: str, timeout_sec: float = 60.0) -> dict[str, Any]:
        self._collected_text = []
        t0 = time.monotonic()
        res = self._send_rpc(
            "session/prompt",
            {"sessionId": self.session_id, "prompt": [{"type": "text", "text": text}]},
            timeout_sec,
        )
        elapsed_ms = round((time.monotonic() - t0) * 1000.0, 2)
        return {
            "stop_reason": str(res.get("stopReason") or "end_turn"),
            "elapsed_ms": elapsed_ms,
            "text_output": "".join(self._collected_text),
        }

    def close(self) -> None:
        if self._closed:
            return
        if self.session_id and self._proc.poll() is None:
            try:
                self._send_rpc("session/close", {"sessionId": self.session_id}, 5.0)
            except (AcpBenchmarkError, OSError, ValueError) as exc:
                err_msg = f"ACP_SESSION_CLOSE_FAILED: {type(exc).__name__}: {exc}"
                self._close_errors.append(err_msg)
                self._stderr_chunks.append(err_msg + "\n")
                sys.stderr.write(f"[afmc_live_acp_bench] {err_msg}\n")
        self._closed = True
        self._fail_all_pending(AcpBenchmarkError("ACP_SESSION_CLOSED"))
        if self._proc.stdin is not None:
            try:
                self._proc.stdin.close()
            except OSError as exc:
                err_msg = f"ACP_STDIN_CLOSE_FAILED: {type(exc).__name__}: {exc}"
                self._close_errors.append(err_msg)
                self._stderr_chunks.append(err_msg + "\n")
                sys.stderr.write(f"[afmc_live_acp_bench] {err_msg}\n")
        if self._proc.poll() is None:
            pgid: int | None = None
            pid = getattr(self._proc, "pid", None)
            if isinstance(pid, int) and pid > 0:
                try:
                    pgid = os.getpgid(pid)
                except OSError as exc:
                    sys.stderr.write(f"[afmc_live_acp_bench] ACP_GETPGID_NOTE: {type(exc).__name__}: {exc}\n")
                    pgid = None
            try:
                if pgid is not None and pgid > 0:
                    os.killpg(pgid, signal.SIGTERM)
                else:
                    self._proc.terminate()
            except ProcessLookupError as exc:
                sys.stderr.write(f"[afmc_live_acp_bench] ACP_SIGTERM_EXITED: {exc}\n")
            except OSError as exc:
                self._close_errors.append(f"ACP_SIGTERM_WARN: {type(exc).__name__}: {exc}")
            try:
                self._proc.wait(timeout=3.0)
            except subprocess.TimeoutExpired:
                try:
                    if pgid is not None and pgid > 0:
                        os.killpg(pgid, signal.SIGKILL)
                    else:
                        self._proc.kill()
                except ProcessLookupError as exc:
                    sys.stderr.write(f"[afmc_live_acp_bench] ACP_SIGKILL_EXITED: {exc}\n")
                except OSError as exc:
                    self._close_errors.append(f"ACP_SIGKILL_WARN: {type(exc).__name__}: {exc}")
                self._proc.wait(timeout=3.0)


def _run_one_trial(
    *,
    idx: int,
    arm: str,
    task: CodingBenchmarkTask,
    conduit_text: str,
    conduit_bytes: int,
    conduit_sha256: str,
    agy_bin: str,
    checked_model: str,
    timeout_sec: float,
    run_fasb: bool,
) -> dict[str, Any]:
    with tempfile.TemporaryDirectory(prefix=f"afmc_ab_{task.task_id}_{arm}_") as tmp_dir:
        work_repo = Path(tmp_dir) / task.task_id
        shutil.copytree(task.repo_fixture_dir, work_repo)

        if arm == "control":
            prompt_text = task.prompt
            sent_bytes = 0
            sent_sha = ""
        else:
            prompt_text = (
                "Active AFMC v2.1 L1 Conduit:\n"
                f"{conduit_text.strip()}\n\n"
                f"{task.prompt}"
            )
            sent_bytes = conduit_bytes
            sent_sha = conduit_sha256

        sess = LiveAcpSession(
            agy_bin=agy_bin,
            cwd=work_repo,
            model_id=checked_model,
            init_timeout_sec=min(30.0, timeout_sec),
        )
        try:
            turn = sess.prompt(prompt_text, timeout_sec=timeout_sec)
            session_id = sess.session_id
        finally:
            sess.close()

        raw_text = str(turn["text_output"] or "")
        if not raw_text.strip():
            raise AcpBenchmarkError(f"ACP_EMPTY_RESPONSE: task={task.task_id} arm={arm}")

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
        digest = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()
        fasb_required = bool(run_fasb and task.fasb_check)
        fasb_obj = code_eval["fasb"]
        fasb_gate_ok = bool(fasb_obj.get("ok")) if fasb_required else True
        row: dict[str, Any] = {
            "trial_index": idx,
            "arm": arm,
            "task_id": task.task_id,
            "session_id": session_id,
            "model_id": checked_model,
            "elapsed_ms": turn["elapsed_ms"],
            "l1_conduit_bytes": sent_bytes,
            "conduit_sha256": sent_sha,
            "pytest_ok": code_eval["pytest_ok"],
            "pytest_exit_code": code_eval["pytest_exit_code"],
            "fasb_ok": fasb_obj.get("ok"),
            "fasb_exit_code": fasb_obj.get("exit_code"),
            "fasb_status": fasb_obj.get("status"),
            "fasb_atomic_bug_count": fasb_obj.get("atomic_bug_count"),
            "fasb_hard_vetoes": list(fasb_obj.get("hard_vetoes") or []),
            "fasb_stdout_tail": str(fasb_obj.get("stdout_tail") or ""),
            "fasb_stderr_tail": str(fasb_obj.get("stderr_tail") or ""),
            "code_outcome_score": code_eval["code_outcome_score"],
            "semantic_score": sem_eval["semantic_score"],
            "weakest_clause": sem_eval["weakest_clause"],
            "weakest_score": sem_eval["weakest_score"],
            "clause_scores": sem_eval["clause_scores"],
            "judge_backend": sem_eval["judge_backend"],
            "judge_model": sem_eval["judge_model"],
            "total_score": total_score,
            "passed": bool(code_eval["pytest_ok"] and fasb_gate_ok and sem_eval["semantic_score"] >= 0.70),
            "raw_response_sha256": digest,
            "raw_response_excerpt": raw_text[:400],
        }
        if sess.close_errors:
            row["close_errors"] = list(sess.close_errors)
        return row


def _scan_rubric_regex_scorers_removed() -> tuple[bool, list[str]]:
    """Mechanically inspect semantic_judge.py and this harness via Python AST for legacy regex rubric scorers."""
    repo_root = Path(__file__).resolve().parents[1]
    targets = [
        repo_root / "src" / "afmc_v2" / "semantic_judge.py",
        Path(__file__).resolve(),
    ]
    banned_names = {"rubric_groups", "score_by_regex", "regex_rubric_score"}
    hits: list[str] = []
    for path in targets:
        if not path.is_file():
            hits.append(f"MISSING_SCAN_TARGET:{path}")
            continue
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        for node in ast.walk(tree):
            if isinstance(node, ast.Name) and node.id in banned_names:
                hits.append(f"{path.name}:{node.lineno}:name:{node.id}")
            elif isinstance(node, ast.FunctionDef) and node.name.startswith("grade_diagnosis"):
                for sub in ast.walk(node):
                    if isinstance(sub, ast.Attribute) and isinstance(sub.value, ast.Name) and sub.value.id == "re":
                        hits.append(f"{path.name}:{sub.lineno}:regex_in_{node.name}")
    return len(hits) == 0, hits


def run_dry_check(afmc_path: Path, model_id: str) -> dict[str, Any]:
    """Validate AFMC compilation, FAC DecisionMatrix, JESL contracts, fixtures, and AfmcAnchor self-audit."""
    from afmc_v2.verify_compiler import (
        compile_fta_payload,
        compile_workflow_doc,
        eval_jesl_fta,
        evaluate_bundle_with_fac,
        validate_jesl_workflow,
    )

    checked_model = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
    agy_bin = resolve_agy_bin()
    bundle = compile_file(afmc_path, verify_links=True)
    fac_eval = evaluate_bundle_with_fac(bundle)
    tasks = load_coding_benchmark_tasks()

    fta_res = None
    wf_res = None
    if bundle.module.verifies or bundle.module.mpses or bundle.module.proof_gates:
        fta_payload = compile_fta_payload(bundle.module, base_dir=afmc_path.parent)
        wf_doc = compile_workflow_doc(bundle.module, base_dir=afmc_path.parent)
        fta_res = eval_jesl_fta(fta_payload)
        wf_res = validate_jesl_workflow(wf_doc)

    self_audit_res = eval_jesl_fta(
        {
            "anchor": {
                "kind": "afmc",
                "id": "self-audit-bench",
                "sourcePath": str(Path(__file__).resolve()),
                "requireExternalLinksVerified": True,
            }
        }
    )

    ok = (
        fac_eval["decision"]["action"] == "ALLOW"
        and (fta_res.ok if fta_res is not None else True)
        and (wf_res.ok if wf_res is not None else True)
        and self_audit_res.ok
        and len(tasks) >= 6
    )
    regex_removed, regex_hits = _scan_rubric_regex_scorers_removed()
    return {
        "ok": ok and regex_removed,
        "mode": "dry-check",
        "scorer": "pytest+fasb+systemone-8090-zero-regex",
        "model_id": checked_model,
        "agy_bin": agy_bin,
        "l1_bytes": bundle.l1_bytes,
        "l1_budget_cap": bundle.budget_cap_bytes,
        "fac_decision": fac_eval["decision"],
        "fta_eval_ok": fta_res.ok if fta_res is not None else None,
        "workflow_validate_ok": wf_res.ok if wf_res is not None else None,
        "afmc_anchor_self_audit": {
            "ok": self_audit_res.ok,
            "proofClass": (self_audit_res.payload or {}).get("proofClass"),
            "hardVetoes": (self_audit_res.payload or {}).get("hardVetoes"),
        },
        "tasks_configured": [t.task_id for t in tasks],
        "regex_scorers_removed": regex_removed,
        "regex_scorer_ast_hits": regex_hits,
    }


def evaluate_ab_regression_gate(
    *,
    trials_count: int,
    control_pass_rate: float,
    treatment_pass_rate: float,
    total_delta: float,
    control_fasb_pass_rate: float | None,
    treatment_fasb_pass_rate: float | None,
) -> tuple[bool, list[str]]:
    """Fail-closed A/B benchmark gate: rejects empty runs and any Treatment regression vs Control."""
    reasons: list[str] = []
    if trials_count <= 0:
        reasons.append("AB_EMPTY_TRIALS")
    if treatment_pass_rate < control_pass_rate:
        reasons.append(f"AB_PASS_RATE_REGRESSION:{control_pass_rate}->{treatment_pass_rate}")
    if total_delta < 0.0:
        reasons.append(f"AB_TOTAL_SCORE_REGRESSION:{total_delta}")
    if (
        control_fasb_pass_rate is not None
        and treatment_fasb_pass_rate is not None
        and treatment_fasb_pass_rate < control_fasb_pass_rate
    ):
        reasons.append(f"AB_FASB_PASS_REGRESSION:{control_fasb_pass_rate}->{treatment_fasb_pass_rate}")
    return len(reasons) == 0, reasons


def run_live_benchmark(
    afmc_path: Path,
    *,
    trials: int,
    out_jsonl: Path,
    model_id: str,
    timeout_sec: float = 60.0,
    concurrency: int = 3,
    run_fasb: bool = True,
    precompiled_conduit_path: Path | None = None,
) -> dict[str, Any]:
    """Execute paired Control vs Treatment coding trials over real `agy acp --stdio`."""
    checked_model = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
    agy_bin = resolve_agy_bin()
    bundle = compile_file(afmc_path, verify_links=True)
    if precompiled_conduit_path is not None:
        conduit_text = Path(precompiled_conduit_path).read_text(encoding="utf-8")
        conduit_bytes = len(conduit_text.encode("utf-8"))
        conduit_sha = hashlib.sha256(conduit_text.encode("utf-8")).hexdigest()
    else:
        conduit_text = bundle.l1_conduit
        conduit_bytes = bundle.l1_bytes
        conduit_sha = bundle.sha256

    all_tasks = load_coding_benchmark_tasks()
    selected_tasks = [all_tasks[i % len(all_tasks)] for i in range(max(1, trials))]
    seen_task_ids: set[str] = set()
    for task in selected_tasks:
        if task.task_id in seen_task_ids:
            continue
        seen_task_ids.add(task.task_id)
        with tempfile.TemporaryDirectory(prefix=f"afmc_baseline_{task.task_id}_") as base_td:
            baseline_work = Path(base_td) / task.task_id
            shutil.copytree(task.repo_fixture_dir, baseline_work)
            baseline_eval = evaluate_coding_fixture_repo(
                baseline_work,
                task.verify_cmd,
                run_fasb=False,
                pytest_timeout_sec=min(timeout_sec, 30.0),
            )
            if baseline_eval.get("pytest_ok"):
                raise AcpBenchmarkError(
                    f"AFMC_BASELINE_NOT_FAILING: fixture '{task.task_id}' unexpectedly passed before agent execution"
                )
    jobs = [(idx, arm, task) for idx, task in enumerate(selected_tasks) for arm in ("control", "treatment")]

    out_jsonl.parent.mkdir(parents=True, exist_ok=True)
    receipts: list[dict[str, Any]] = []
    max_workers = max(1, min(int(concurrency), len(jobs)))

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        future_map = {
            pool.submit(
                _run_one_trial,
                idx=idx,
                arm=arm,
                task=task,
                conduit_text=conduit_text,
                conduit_bytes=conduit_bytes,
                conduit_sha256=conduit_sha,
                agy_bin=agy_bin,
                checked_model=checked_model,
                timeout_sec=timeout_sec,
                run_fasb=run_fasb,
            ): (idx, arm, task.task_id)
            for idx, arm, task in jobs
        }
        for fut in concurrent.futures.as_completed(future_map):
            receipts.append(fut.result())

    receipts.sort(key=lambda r: (int(r["trial_index"]), 0 if r["arm"] == "control" else 1))
    with out_jsonl.open("w", encoding="utf-8") as fh:
        for row in receipts:
            fh.write(json.dumps(row) + "\n")

    session_ids = [r["session_id"] for r in receipts]
    if len(session_ids) != len(set(session_ids)):
        raise AcpBenchmarkError("ACP_DUPLICATE_SESSION_IDS_DETECTED")

    ctrl = [r for r in receipts if r["arm"] == "control"]
    treat = [r for r in receipts if r["arm"] == "treatment"]

    def _mean(rows: list[dict[str, Any]], key: str) -> float:
        return round(sum(float(r[key]) for r in rows) / max(1, len(rows)), 4)

    ctrl_pass = round(sum(1 for r in ctrl if r["passed"]) / max(1, len(ctrl)), 4)
    treat_pass = round(sum(1 for r in treat if r["passed"]) / max(1, len(treat)), 4)
    total_delta = round(_mean(treat, "total_score") - _mean(ctrl, "total_score"), 4)
    ctrl_fasb = round(sum(1 for r in ctrl if r["fasb_ok"] is True) / max(1, len(ctrl)), 4) if run_fasb else None
    treat_fasb = round(sum(1 for r in treat if r["fasb_ok"] is True) / max(1, len(treat)), 4) if run_fasb else None
    ab_ok, ab_reject_reasons = evaluate_ab_regression_gate(
        trials_count=len(receipts),
        control_pass_rate=ctrl_pass,
        treatment_pass_rate=treat_pass,
        total_delta=total_delta,
        control_fasb_pass_rate=ctrl_fasb,
        treatment_fasb_pass_rate=treat_fasb,
    )

    verify_external = bool(
        out_jsonl.is_file()
        and len(receipts) > 0
        and all(
            isinstance(r.get("pytest_ok"), bool)
            and isinstance(r.get("semantic_score"), (int, float))
            for r in receipts
        )
    )
    if not verify_external:
        ab_ok = False
        ab_reject_reasons.append("AB_EXTERNAL_VERIFICATION_INCOMPLETE")

    return {
        "schema": "afmc-v2.1-zero-regex-coding-ab",
        "ok": ab_ok,
        "gate_reject_reasons": ab_reject_reasons,
        "scorer": "pytest(0.40)+fasb(0.20)+systemone-8090(0.40)",
        "model_id": checked_model,
        "l1_conduit_bytes": conduit_bytes,
        "conduit_sha256": conduit_sha,
        "verify_external": verify_external,
        "llm_trials": len(receipts),
        "unique_sessions": len(set(session_ids)),
        "control_pass_rate": ctrl_pass,
        "treatment_pass_rate": treat_pass,
        "control_mean_total": _mean(ctrl, "total_score"),
        "treatment_mean_total": _mean(treat, "total_score"),
        "total_delta": total_delta,
        "control_mean_code": _mean(ctrl, "code_outcome_score"),
        "treatment_mean_code": _mean(treat, "code_outcome_score"),
        "code_delta": round(_mean(treat, "code_outcome_score") - _mean(ctrl, "code_outcome_score"), 4),
        "control_mean_semantic": _mean(ctrl, "semantic_score"),
        "treatment_mean_semantic": _mean(treat, "semantic_score"),
        "semantic_delta": round(_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score"), 4),
        "weighted_semantic_delta": round(0.40 * (_mean(treat, "semantic_score") - _mean(ctrl, "semantic_score")), 4),
        "control_pytest_rate": round(sum(1 for r in ctrl if r["pytest_ok"]) / max(1, len(ctrl)), 4),
        "treatment_pytest_rate": round(sum(1 for r in treat if r["pytest_ok"]) / max(1, len(treat)), 4),
        "control_fasb_pass_rate": ctrl_fasb,
        "treatment_fasb_pass_rate": treat_fasb,
        "acp_receipt": {
            "jsonl_path": str(out_jsonl),
            "trials_executed": len(receipts),
            "sessions": session_ids,
            "model_id": checked_model,
        },
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="AFMC v2.1 Zero-Regex :8090 + FASB Coding A/B Benchmark")
    ap.add_argument("--afmc", type=Path, default=DEFAULT_AFMC_EXAMPLE)
    ap.add_argument("--model", type=str, default=None)
    ap.add_argument("--trials", type=int, default=6, help="Number of tasks (paired control+treatment = 2*trials sessions)")
    ap.add_argument("--timeout", type=float, default=120.0)
    ap.add_argument("--concurrency", type=int, default=3)
    ap.add_argument("--no-fasb", action="store_true")
    ap.add_argument("--out", type=Path, default=REPO_ROOT / "out" / "afmc_v2_1_coding_ab_receipts.jsonl")
    ap.add_argument("--dry-check", action="store_true")
    args = ap.parse_args(argv)
    model_id = args.model or _resolve_dynamic_light_model("medium")

    if args.dry_check:
        res = run_dry_check(args.afmc, model_id)
        print(json.dumps(res, indent=2))
        return 0 if res["ok"] else 1

    res = run_live_benchmark(
        args.afmc,
        trials=args.trials,
        out_jsonl=args.out,
        model_id=model_id,
        timeout_sec=args.timeout,
        concurrency=args.concurrency,
        run_fasb=not args.no_fasb,
    )
    print(json.dumps(res, indent=2))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
