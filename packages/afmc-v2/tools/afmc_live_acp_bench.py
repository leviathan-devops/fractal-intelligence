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
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
from datetime import datetime, timezone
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


_ACP_REGISTRY_DDL = """
CREATE TABLE IF NOT EXISTS acp_persistent_agents (
  agent_key TEXT PRIMARY KEY,
  project_slug TEXT NOT NULL,
  tool TEXT NOT NULL,
  repo_slug TEXT NOT NULL,
  canonical_repo_root TEXT NOT NULL,
  cwd TEXT NOT NULL,
  role TEXT NOT NULL,
  semantic_title TEXT NOT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]',
  session_id TEXT NOT NULL,
  model TEXT NOT NULL,
  last_effort TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  broker_pid INTEGER,
  socket_path TEXT,
  turn_count INTEGER NOT NULL DEFAULT 0,
  run_count INTEGER NOT NULL DEFAULT 0,
  last_merkle_sha TEXT NOT NULL DEFAULT '',
  rolling_context_summary TEXT NOT NULL DEFAULT '',
  last_verdict TEXT NOT NULL DEFAULT '',
  tdai_fact_ref TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL,
  parked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_acp_agents_scope
  ON acp_persistent_agents(project_slug, tool, repo_slug);

CREATE INDEX IF NOT EXISTS idx_acp_agents_session_id
  ON acp_persistent_agents(session_id);

CREATE INDEX IF NOT EXISTS idx_acp_agents_status_used
  ON acp_persistent_agents(status, last_used_at DESC);

CREATE VIRTUAL TABLE IF NOT EXISTS acp_agents_fts USING fts5(
  agent_key,
  project_slug,
  tool,
  repo_slug,
  role,
  semantic_title,
  tags_json,
  rolling_context_summary,
  tokenize='unicode61'
);
"""


def _resolve_registry_db_path(explicit: Path | str | None = None) -> Path:
    if explicit is not None and str(explicit).strip():
        return Path(explicit).expanduser().resolve()
    env_db = os.environ.get("FRACTAL_AGENT_REGISTRY_DB", "").strip()
    if env_db:
        return Path(env_db).expanduser().resolve()
    agy_state = os.environ.get("AGY_STATE_DIR", "").strip()
    if agy_state:
        return Path(agy_state).expanduser().resolve() / "fractal-intel" / "acp_agent_registry.sqlite"
    return Path.home() / ".local" / "state" / "fractal-intel" / "acp_agent_registry.sqlite"


def _sanitize_slug(raw: str, fallback: str) -> str:
    trimmed = raw.strip().lower()
    if not trimmed:
        return fallback
    out: list[str] = []
    prev_dash = False
    for ch in trimmed:
        if ch.isalnum() or ch in ("_", "."):
            out.append(ch)
            prev_dash = False
        elif not prev_dash and out:
            out.append("-")
            prev_dash = True
    while out and out[-1] == "-":
        out.pop()
    return "".join(out) or fallback


def _open_registry_conn(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 15000;")
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.executescript(_ACP_REGISTRY_DDL)
    return conn


def _read_registry_row(db_path: Path, agent_key: str) -> dict[str, Any] | None:
    conn = _open_registry_conn(db_path)
    try:
        row = conn.execute(
            """SELECT agent_key, cwd, session_id, model, turn_count, run_count,
                      rolling_context_summary, created_at, tags_json
               FROM acp_persistent_agents WHERE agent_key = ?""",
            (agent_key,),
        ).fetchone()
        return dict(row) if row is not None else None
    finally:
        conn.close()


def _upsert_registry_row(
    *,
    db_path: Path,
    agent_key: str,
    project_slug: str,
    repo_slug: str,
    canonical_repo_root: str,
    cwd: str,
    role: str,
    semantic_title: str,
    tags: list[str],
    session_id: str,
    model: str,
    status: str,
    turn_delta: int,
    run_delta: int,
    rolling_context_summary: str,
    parked: bool,
) -> None:
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    bounded_summary = rolling_context_summary[:8192]
    conn = _open_registry_conn(db_path)
    try:
        with conn:
            existing = conn.execute(
                "SELECT created_at, turn_count, run_count, tags_json FROM acp_persistent_agents WHERE agent_key = ?",
                (agent_key,),
            ).fetchone()
            tags_json = json.dumps(tags) if tags else (existing["tags_json"] if existing else json.dumps(["afmc", role]))
            created_at = str(existing["created_at"]) if existing else now_iso
            turn_count = (int(existing["turn_count"]) if existing else 0) + max(0, int(turn_delta))
            run_count = (int(existing["run_count"]) if existing else 0) + max(0, int(run_delta))
            parked_at = now_iso if parked else None
            conn.execute(
                """INSERT INTO acp_persistent_agents (
                    agent_key, project_slug, tool, repo_slug, canonical_repo_root,
                    cwd, role, semantic_title, tags_json, session_id, model, last_effort,
                    status, broker_pid, socket_path, turn_count, run_count, last_merkle_sha,
                    rolling_context_summary, last_verdict, tdai_fact_ref,
                    created_at, last_used_at, parked_at
                ) VALUES (?, ?, 'afmc', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, NULL, NULL, ?, ?, '', ?, '', '', ?, ?, ?)
                ON CONFLICT(agent_key) DO UPDATE SET
                    project_slug = excluded.project_slug,
                    tool = excluded.tool,
                    repo_slug = excluded.repo_slug,
                    canonical_repo_root = excluded.canonical_repo_root,
                    cwd = excluded.cwd,
                    role = excluded.role,
                    semantic_title = excluded.semantic_title,
                    tags_json = excluded.tags_json,
                    session_id = excluded.session_id,
                    model = excluded.model,
                    status = excluded.status,
                    broker_pid = NULL,
                    socket_path = NULL,
                    turn_count = excluded.turn_count,
                    run_count = excluded.run_count,
                    rolling_context_summary = excluded.rolling_context_summary,
                    last_used_at = excluded.last_used_at,
                    parked_at = COALESCE(excluded.parked_at, acp_persistent_agents.parked_at)""",
                (
                    agent_key,
                    project_slug,
                    repo_slug,
                    canonical_repo_root,
                    cwd,
                    role,
                    semantic_title,
                    tags_json,
                    session_id,
                    model,
                    status,
                    turn_count,
                    run_count,
                    bounded_summary,
                    created_at,
                    now_iso,
                    parked_at,
                ),
            )
            conn.execute("DELETE FROM acp_agents_fts WHERE agent_key = ?", (agent_key,))
            conn.execute(
                """INSERT INTO acp_agents_fts (
                    agent_key, project_slug, tool, repo_slug, role,
                    semantic_title, tags_json, rolling_context_summary
                ) VALUES (?, ?, 'afmc', ?, ?, ?, ?, ?)""",
                (
                    agent_key,
                    project_slug,
                    repo_slug,
                    role,
                    semantic_title,
                    tags_json,
                    bounded_summary,
                ),
            )
    finally:
        conn.close()


class LiveAcpSession:
    """JSON-RPC 2.0 stdio client for `agy acp --stdio` governed by PyStreamWatchdog with persistent `session/resume` default."""

    def __init__(
        self,
        *,
        agy_bin: str,
        cwd: Path,
        model_id: str,
        init_timeout_sec: float = 30.0,
        agent_key: str | None = None,
        project_slug: str | None = None,
        repo_slug: str | None = None,
        role: str = "afmc-bench",
        semantic_title: str | None = None,
        tags: list[str] | None = None,
        ephemeral: bool = False,
        registry_db_path: Path | str | None = None,
    ) -> None:
        self.agy_bin = agy_bin
        self.cwd = str(cwd.resolve())
        self.model_id = normalize_light_model(model_id, env_var="AFMC_BENCH_MODEL")
        self._ephemeral = bool(ephemeral)
        self._repo_slug = _sanitize_slug(repo_slug or Path(self.cwd).name or "repo", "repo")
        self._project_slug = _sanitize_slug(project_slug or self._repo_slug, self._repo_slug)
        self._role = _sanitize_slug(role, "afmc-bench")
        self.agent_key = (
            ""
            if self._ephemeral
            else ((agent_key or "").strip() or f"{self._project_slug}/afmc/{self._repo_slug}/{self._role}")
        )
        self._semantic_title = (semantic_title or "").strip() or f"AFMC {self._role} · {self._repo_slug}"
        self._tags = list(tags) if tags is not None else ["afmc", self._role, self._repo_slug]
        self._registry_db_path = _resolve_registry_db_path(registry_db_path)
        self._rehydrate_summary = ""
        self._last_summary = ""
        self._turn_count_this_session = 0
        self.lifecycle = "EPHEMERAL" if self._ephemeral else "CREATED_NEW"
        self.session_id = ""
        self._next_id = 1
        self._lock = threading.Lock()
        self._pending: dict[int, Any] = {}
        self._collected_text: list[str] = []
        self._stderr_chunks: list[str] = []
        self._close_errors: list[str] = []
        self._closed = False

        saved_session_id = ""
        if not self._ephemeral:
            existing = _read_registry_row(self._registry_db_path, self.agent_key)
            if existing and existing.get("session_id"):
                stored_cwd = str(Path(str(existing["cwd"])).resolve())
                if stored_cwd == self.cwd:
                    saved_session_id = str(existing["session_id"])
                    self._rehydrate_summary = str(existing.get("rolling_context_summary") or "")
                else:
                    sys.stderr.write(
                        f"[afmc_live_acp_bench] PERSISTENT_AGENT_CWD_MISMATCH agent_key={self.agent_key} "
                        f"stored={stored_cwd} requested={self.cwd}; starting fresh session\n"
                    )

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
            resumed_ok = False
            if saved_session_id:
                try:
                    resumed = self._send_rpc(
                        "session/resume",
                        {"sessionId": saved_session_id, "cwd": self.cwd, "mcpServers": []},
                        init_timeout_sec,
                    )
                    self.session_id = str(resumed.get("sessionId") or saved_session_id)
                    self.lifecycle = "RESUMED_FROM_DB"
                    self._rehydrate_summary = ""
                    resumed_ok = True
                except AcpBenchmarkError as resume_exc:
                    sys.stderr.write(
                        f"[afmc_live_acp_bench] PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED "
                        f"agent_key={self.agent_key} old_session={saved_session_id} err={resume_exc}\n"
                    )
            if not resumed_ok:
                created = self._send_rpc("session/new", {"cwd": self.cwd, "mcpServers": []}, init_timeout_sec)
                self.session_id = str(created.get("sessionId") or "")
                if not self.session_id:
                    raise AcpBenchmarkError(f"ACP_SESSION_NEW_MISSING_ID: {json.dumps(created)}")
                if saved_session_id:
                    self.lifecycle = "REHYDRATED_AFTER_PRUNE"
                elif not self._ephemeral:
                    self.lifecycle = "CREATED_NEW"
                else:
                    self.lifecycle = "EPHEMERAL"
            self._send_rpc(
                "session/set_model",
                {"sessionId": self.session_id, "modelId": self.model_id},
                init_timeout_sec,
            )
            if not self._ephemeral and self.session_id:
                _upsert_registry_row(
                    db_path=self._registry_db_path,
                    agent_key=self.agent_key,
                    project_slug=self._project_slug,
                    repo_slug=self._repo_slug,
                    canonical_repo_root=self.cwd,
                    cwd=self.cwd,
                    role=self._role,
                    semantic_title=self._semantic_title,
                    tags=self._tags,
                    session_id=self.session_id,
                    model=self.model_id,
                    status="WARM_BUSY",
                    turn_delta=0,
                    run_delta=0,
                    rolling_context_summary=self._rehydrate_summary,
                    parked=False,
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
        prompt_text = text
        if getattr(self, "_rehydrate_summary", ""):
            prompt_text = (
                "Prior context summary (rehydrated after session prune):\n"
                f"{self._rehydrate_summary[:1200]}\n\n{text}"
            )
            self._rehydrate_summary = ""
        t0 = time.monotonic()
        res = self._send_rpc(
            "session/prompt",
            {"sessionId": self.session_id, "prompt": [{"type": "text", "text": prompt_text}]},
            timeout_sec,
        )
        elapsed_ms = round((time.monotonic() - t0) * 1000.0, 2)
        text_output = "".join(self._collected_text)
        self._last_summary = text_output[:800]
        self._turn_count_this_session = getattr(self, "_turn_count_this_session", 0) + 1
        return {
            "stop_reason": str(res.get("stopReason") or "end_turn"),
            "elapsed_ms": elapsed_ms,
            "text_output": text_output,
        }

    def close(self) -> None:
        if self._closed:
            return
        if not getattr(self, "_ephemeral", True) and self.session_id:
            try:
                _upsert_registry_row(
                    db_path=self._registry_db_path,
                    agent_key=self.agent_key,
                    project_slug=self._project_slug,
                    repo_slug=self._repo_slug,
                    canonical_repo_root=self.cwd,
                    cwd=self.cwd,
                    role=self._role,
                    semantic_title=self._semantic_title,
                    tags=self._tags,
                    session_id=self.session_id,
                    model=self.model_id,
                    status="PARKED_RESUMABLE",
                    turn_delta=getattr(self, "_turn_count_this_session", 0),
                    run_delta=1,
                    rolling_context_summary=getattr(self, "_last_summary", ""),
                    parked=True,
                )
            except (sqlite3.Error, OSError) as exc:
                err_msg = f"PERSISTENT_AGENT_PARK_ERROR: {type(exc).__name__}: {exc}"
                self._close_errors.append(err_msg)
                self._stderr_chunks.append(err_msg + "\n")
                sys.stderr.write(f"[afmc_live_acp_bench] {err_msg}\n")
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
    ephemeral: bool = False,
    registry_db_path: Path | str | None = None,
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
            project_slug="afmc-ab",
            repo_slug=task.task_id,
            role=f"ab-{arm}",
            semantic_title=f"AFMC A/B {arm} · {task.task_id}",
            tags=["afmc", "ab-bench", arm, task.task_id],
            ephemeral=ephemeral,
            registry_db_path=registry_db_path,
        )
        try:
            turn = sess.prompt(prompt_text, timeout_sec=timeout_sec)
            session_id = sess.session_id
            agent_key = sess.agent_key
            lifecycle = sess.lifecycle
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
            "agent_key": agent_key,
            "lifecycle": lifecycle,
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
    ephemeral: bool = False,
    registry_db_path: Path | str | None = None,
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
                ephemeral=ephemeral,
                registry_db_path=registry_db_path,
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
    ap.add_argument("--ephemeral", action="store_true", help="Disable persistent session/resume registry and run isolated ephemeral ACP sessions")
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
        ephemeral=args.ephemeral,
    )
    print(json.dumps(res, indent=2))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
