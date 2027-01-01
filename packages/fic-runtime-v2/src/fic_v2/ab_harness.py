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
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

def _resolve_repos_root() -> Path:
    env_repos = os.environ.get("FRACTAL_REPOS_DIR", "").strip()
    if env_repos:
        p = Path(env_repos).expanduser()
        if p.is_dir():
            return p
    env_home = os.environ.get("FRACTAL_HOME", "").strip()
    if env_home:
        p = Path(env_home).expanduser() / "repos"
        if p.is_dir():
            return p
    sibling_root = Path(__file__).resolve().parents[3]
    if (sibling_root / "afmc-v2").is_dir() or (sibling_root / "fractal-architecture-core").is_dir():
        return sibling_root
    return Path.home() / "JARVIS_WORKSPACE" / "Antigravity" / "repos"


_REPOS_ROOT = _resolve_repos_root()
AFMC_V2_SRC = _REPOS_ROOT / "afmc-v2" / "src"
FAC_PY_SRC = _REPOS_ROOT / "fractal-architecture-core" / "fac-py" / "src"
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
    agent_key: str = ""
    lifecycle: str = "CREATED_NEW"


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
            tags_json = json.dumps(tags) if tags else (existing["tags_json"] if existing else json.dumps(["fic", role]))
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
                ) VALUES (?, ?, 'fic', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, NULL, NULL, ?, ?, '', ?, '', '', ?, ?, ?)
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
                ) VALUES (?, ?, 'fic', ?, ?, ?, ?, ?)""",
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


def normalize_hydrogen_model(model_id: str) -> str:
    """Backward-compatible wrapper enforcing dynamic latest light-tier floor."""
    return normalize_light_model(model_id, env_var="FIC_AB_MODEL")


def _resolve_agy_bin() -> str:
    cand = os.environ.get("AGY_BIN") or shutil.which("agy") or os.path.expanduser("~/.local/bin/agy")
    if not Path(cand).is_file():
        raise LightAcpUnavailableError(f"Antigravity CLI binary not found at {cand!r}")
    return str(cand)


class ColdLightAcpSession:
    """Bounded stdio JSON-RPC 2.0 session for `agy acp --stdio` with persistent `session/resume` default."""

    def __init__(
        self,
        *,
        agy_bin: str,
        cwd: str,
        model_id: str,
        add_dirs: list[str] | None = None,
        init_timeout_sec: float = 30.0,
        agent_key: str | None = None,
        project_slug: str | None = None,
        repo_slug: str | None = None,
        role: str = "ab-harness",
        semantic_title: str | None = None,
        tags: list[str] | None = None,
        ephemeral: bool = False,
        registry_db_path: Path | str | None = None,
    ) -> None:
        self.agy_bin = agy_bin
        self.cwd = str(Path(cwd).resolve())
        self.model_id = normalize_light_model(model_id, env_var="FIC_AB_MODEL")
        self._ephemeral = bool(ephemeral)
        self._repo_slug = _sanitize_slug(repo_slug or Path(self.cwd).name or "repo", "repo")
        self._project_slug = _sanitize_slug(project_slug or self._repo_slug, self._repo_slug)
        self._role = _sanitize_slug(role, "ab-harness")
        self.agent_key = (
            ""
            if self._ephemeral
            else ((agent_key or "").strip() or f"{self._project_slug}/fic/{self._repo_slug}/{self._role}")
        )
        self._semantic_title = (semantic_title or "").strip() or f"FIC {self._role} · {self._repo_slug}"
        self._tags = list(tags) if tags is not None else ["fic", self._role, self._repo_slug]
        self._registry_db_path = _resolve_registry_db_path(registry_db_path)
        self._rehydrate_summary = ""
        self._last_summary = ""
        self._turn_count_this_session = 0
        self.lifecycle = "EPHEMERAL" if self._ephemeral else "CREATED_NEW"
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
                        f"[fic_v2.ab_harness] PERSISTENT_AGENT_CWD_MISMATCH agent_key={self.agent_key} "
                        f"stored={stored_cwd} requested={self.cwd}; starting fresh session\n"
                    )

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
                except LightAcpUnavailableError as resume_exc:
                    sys.stderr.write(
                        f"[fic_v2.ab_harness] PERSISTENT_AGENT_SESSION_PRUNED_REHYDRATED "
                        f"agent_key={self.agent_key} old_session={saved_session_id} err={resume_exc}\n"
                    )
            if not resumed_ok:
                created = self._send_rpc(
                    "session/new",
                    {"cwd": self.cwd, "mcpServers": []},
                    init_timeout_sec,
                )
                self.session_id = str(created.get("sessionId") or "")
                if not self.session_id:
                    raise LightAcpUnavailableError(f"ACP_SESSION_NEW_MISSING_ID: {json.dumps(created)}")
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
        prompt_text = text
        if getattr(self, "_rehydrate_summary", ""):
            prompt_text = (
                "Prior context summary (rehydrated after session prune):\n"
                f"{self._rehydrate_summary[:1200]}\n\n{text}"
            )
            self._rehydrate_summary = ""
        res = self._send_rpc(
            "session/prompt",
            {"sessionId": self.session_id, "prompt": [{"type": "text", "text": prompt_text}]},
            idle_timeout_sec=effective_idle,
        )
        usage = res.get("usage") if isinstance(res.get("usage"), dict) else {}
        cached_tokens = int(
            usage.get("cachedReadTokens") or usage.get("cacheReadInputTokens") or 0
        )
        text_output = "".join(self._collected_text)
        self._last_summary = text_output[:800]
        self._turn_count_this_session = getattr(self, "_turn_count_this_session", 0) + 1
        return {
            "stop_reason": str(res.get("stopReason") or "end_turn"),
            "cached_read_tokens": cached_tokens,
            "text_output": text_output,
        }

    def close(self) -> int:
        if self._closed:
            return (
                self._proc.returncode
                if (self._proc is not None and self._proc.returncode is not None)
                else 0
            )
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
                msg = f"PERSISTENT_AGENT_PARK_ERROR: {type(exc).__name__}: {exc}"
                self.close_errors.append(msg)
                sys.stderr.write(f"[fic_v2.ab_harness] {msg}\n")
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
    ephemeral: bool = False,
    registry_db_path: Path | str | None = None,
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
        agent_key = ""
        lifecycle = "EPHEMERAL" if ephemeral else "CREATED_NEW"
        elapsed_ms = 1
        t0 = time.monotonic()
        try:
            sess = ColdLightAcpSession(
                agy_bin=agy_bin,
                cwd=str(work_repo),
                model_id=checked_model,
                add_dirs=[str(work_repo)],
                init_timeout_sec=min(30.0, max(8.0, effective_idle)),
                project_slug="fic-ab",
                repo_slug=task.task_id,
                role=f"ab-{arm}",
                semantic_title=f"FIC A/B {arm} · {task.task_id}",
                tags=["fic", "ab-harness", arm, task.task_id],
                ephemeral=ephemeral,
                registry_db_path=registry_db_path,
            )
            turn = sess.prompt(prompt, idle_timeout_sec=effective_idle)
            elapsed_ms = max(1, int(round((time.monotonic() - t0) * 1000)))
            session_id = sess.session_id
            agent_key = sess.agent_key
            lifecycle = sess.lifecycle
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
            agent_key=agent_key,
            lifecycle=lifecycle,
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
    ephemeral: bool = False,
    registry_db_path: Path | str | None = None,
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
                ephemeral=ephemeral,
                registry_db_path=registry_db_path,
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
    parser.add_argument("--ephemeral", action="store_true", help="Disable persistent session/resume registry and run isolated ephemeral ACP sessions")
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
            ephemeral=args.ephemeral,
        )
    except (LightAcpUnavailableError, ValueError) as exc:
        sys.stderr.write(f"{exc}\n")
        return 2

    print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
