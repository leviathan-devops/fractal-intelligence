"""Event-driven PyStreamWatchdog using threading.Condition (zero fixed wall-clock kill).

Resets the idle countdown on every incoming stream/update event so healthy slow
streaming runs survive indefinitely, raises PY_STREAM_IDLE_STALL_DETECTED
(carrying STREAM_IDLE_STALL_DETECTED) on silent stalls, and raises
PY_STREAM_PROGRESS_STALL (carrying STREAM_PROGRESS_STALL) if identical
(stage, cursor) heartbeats (normalizing missing cursor on ``heartbeat`` frames
to ``"__NO_CURSOR__"``) repeat more than ``max_repeated_cursor`` consecutive
beats (default > 12).
"""

from __future__ import annotations

import json
import math
import os
import shutil
import signal
import subprocess
import sys
import threading
import time
from dataclasses import dataclass
from typing import Any, Callable, Generic, Mapping, Sequence, TypeVar

T = TypeVar("T")

STREAM_IDLE_TIMEOUT_MS = 60_000
HEARTBEAT_INTERVAL_MS = 5_000
MAX_STALLED_CURSOR_REPEATS = 12
DEFAULT_TERM_GRACE_SEC = 3.0
FRACTAL_STREAM_SCHEMA = "fractal.stream.v1"
FRACTAL_STREAM_TYPES: frozenset[str] = frozenset(
    {"heartbeat", "progress", "chunk", "result", "error"}
)


class PyStreamWatchdogError(RuntimeError):
    """Raised when an event-driven stream stalls, loops without progress, or emits corrupt NDJSON."""

    def __init__(self, code: str, message: str, detail: dict[str, Any] | None = None) -> None:
        super().__init__(f"{code}: {message}")
        self.code = code
        self.detail = detail or {}


class PyStreamWatchdog(Generic[T]):
    """Activity-reset idle watchdog backed by ``threading.Condition``.

    Unlike a fixed ``threading.Event.wait(timeout)`` guillotine, every call to
    ``bump()`` resets the idle window so active streams run to completion regardless
    of total wall-clock duration.
    """

    def __init__(
        self,
        idle_sec: float = STREAM_IDLE_TIMEOUT_MS / 1000.0,
        max_repeated_cursor: int = MAX_STALLED_CURSOR_REPEATS,
    ) -> None:
        if idle_sec <= 0:
            raise ValueError(f"idle_sec must be positive, got {idle_sec!r}")
        if max_repeated_cursor < 1:
            raise ValueError(f"max_repeated_cursor must be >= 1, got {max_repeated_cursor!r}")
        self.idle_sec = float(idle_sec)
        self.max_repeated_cursor = int(max_repeated_cursor)
        self._cond = threading.Condition()
        self._started_at = time.monotonic()
        self._last_activity = self._started_at
        self._done = False
        self._has_result = False
        self._result: T | None = None
        self._error: BaseException | None = None
        self._frames_seen = 0
        self._last_progress_key: tuple[str, str] | None = None
        self._repeated_cursor_count = 0

    @property
    def frames_seen(self) -> int:
        with self._cond:
            return self._frames_seen

    @property
    def elapsed_sec(self) -> float:
        return time.monotonic() - self._started_at

    def bump(
        self,
        stage: str = "stream",
        cursor: int | str | None = None,
        event_type: str | None = None,
    ) -> None:
        """Reset the idle countdown on an advancing stream/update event."""
        with self._cond:
            if self._done:
                return
            self._frames_seen += 1
            self._last_activity = time.monotonic()
            if cursor is not None or event_type == "heartbeat":
                cursor_token = str(cursor) if cursor is not None else "__NO_CURSOR__"
                key = (str(stage), cursor_token)
                if key == self._last_progress_key:
                    self._repeated_cursor_count += 1
                    if self._repeated_cursor_count > self.max_repeated_cursor:
                        self._error = PyStreamWatchdogError(
                            "PY_STREAM_PROGRESS_STALL",
                            (
                                f"STREAM_PROGRESS_STALL: (stage='{stage}', cursor='{cursor_token}') "
                                f"repeated {self._repeated_cursor_count} consecutive beats "
                                f"(> {self.max_repeated_cursor})"
                            ),
                            {
                                "stage": stage,
                                "cursor": cursor_token,
                                "repeats": self._repeated_cursor_count,
                                "max_repeated_cursor": self.max_repeated_cursor,
                            },
                        )
                        self._done = True
                else:
                    self._last_progress_key = key
                    self._repeated_cursor_count = 1
            elif event_type != "stderr" and stage != "stderr":
                self._last_progress_key = None
                self._repeated_cursor_count = 0
            self._cond.notify_all()

    def complete(self, result: T) -> None:
        """Mark the stream completed with a typed result and wake all waiters."""
        with self._cond:
            if self._done:
                return
            self._result = result
            self._has_result = True
            self._done = True
            self._last_activity = time.monotonic()
            self._cond.notify_all()

    def fail(self, exc: BaseException) -> None:
        """Mark the stream failed with ``exc`` and wake all waiters."""
        with self._cond:
            if self._done:
                return
            self._error = exc
            self._done = True
            self._last_activity = time.monotonic()
            self._cond.notify_all()

    def wait_for_result(self) -> T:
        """Block until completion, error, progress stall, or silent idle stall.

        Never enforces a fixed wall-clock cap over an actively bumping stream.
        """
        with self._cond:
            while not self._done:
                idle_elapsed = time.monotonic() - self._last_activity
                remaining = self.idle_sec - idle_elapsed
                if remaining <= 0:
                    err = PyStreamWatchdogError(
                        "PY_STREAM_IDLE_STALL_DETECTED",
                        (
                            f"STREAM_IDLE_STALL_DETECTED: no advancing frame received "
                            f"for {idle_elapsed:.3f}s (idle_sec={self.idle_sec:.3f})"
                        ),
                        {
                            "idle_sec": self.idle_sec,
                            "idle_elapsed_sec": idle_elapsed,
                            "frames_seen": self._frames_seen,
                            "elapsed_sec": time.monotonic() - self._started_at,
                        },
                    )
                    self._error = err
                    self._done = True
                    self._cond.notify_all()
                    raise err
                self._cond.wait(timeout=remaining)

            if self._error is not None:
                raise self._error
            if self._has_result:
                return self._result  # type: ignore[return-value]
            raise PyStreamWatchdogError(
                "PY_STREAM_IDLE_STALL_DETECTED",
                "STREAM_IDLE_STALL_DETECTED: watchdog exited without result",
            )


def _reject_non_rfc8259_constant(token: str) -> Any:
    raise ValueError(f"Non-RFC-8259 JSON constant: {token}")


def parse_fractal_stream_event_line(line: str) -> dict[str, Any]:
    """Strictly parse a single line-delimited FractalStreamEvent.v1 JSON frame (0 brace-scrape)."""
    stripped = line.strip()
    if not stripped:
        raise PyStreamWatchdogError("NDJSON_PROTOCOL_CORRUPT", "empty NDJSON line")
    try:
        obj = json.loads(stripped, parse_constant=_reject_non_rfc8259_constant)
    except (json.JSONDecodeError, ValueError) as exc:
        raise PyStreamWatchdogError(
            "NDJSON_PROTOCOL_CORRUPT",
            f"RFC 8259 parse failed: {exc}",
            {"raw_line": stripped[:512]},
        ) from exc
    if not isinstance(obj, dict):
        raise PyStreamWatchdogError(
            "NDJSON_PROTOCOL_CORRUPT",
            "NDJSON frame root must be a JSON object",
            {"raw_line": stripped[:512]},
        )
    if obj.get("schema") != FRACTAL_STREAM_SCHEMA:
        raise PyStreamWatchdogError(
            "NDJSON_PROTOCOL_CORRUPT",
            f"expected schema='{FRACTAL_STREAM_SCHEMA}', got {obj.get('schema')!r}",
            {"raw_line": stripped[:512]},
        )
    ev_type = obj.get("type")
    if not isinstance(ev_type, str) or ev_type not in FRACTAL_STREAM_TYPES:
        raise PyStreamWatchdogError(
            "NDJSON_PROTOCOL_CORRUPT",
            f"invalid event type {ev_type!r}",
            {"raw_line": stripped[:512]},
        )
    ts_ms = obj.get("tsMs")
    if (
        not isinstance(ts_ms, (int, float))
        or isinstance(ts_ms, bool)
        or not math.isfinite(ts_ms)
        or ts_ms < 0
    ):
        raise PyStreamWatchdogError(
            "NDJSON_PROTOCOL_CORRUPT",
            f"invalid tsMs {ts_ms!r}",
            {"raw_line": stripped[:512]},
        )
    stage = obj.get("stage")
    if not isinstance(stage, str) or not stage:
        raise PyStreamWatchdogError(
            "NDJSON_PROTOCOL_CORRUPT",
            "stage must be a non-empty string",
            {"raw_line": stripped[:512]},
        )
    if "cursor" in obj and obj["cursor"] is not None:
        cur = obj["cursor"]
        if (
            isinstance(cur, bool)
            or not isinstance(cur, (int, float, str))
            or (isinstance(cur, float) and not math.isfinite(cur))
        ):
            raise PyStreamWatchdogError(
                "NDJSON_PROTOCOL_CORRUPT",
                f"cursor must be finite number or string, got {cur!r}",
                {"raw_line": stripped[:512]},
            )
    payload = obj.get("payload")
    if not isinstance(payload, dict):
        raise PyStreamWatchdogError(
            "NDJSON_PROTOCOL_CORRUPT",
            "payload must be a JSON object",
            {"raw_line": stripped[:512]},
        )
    return obj


def _signal_proc_group(proc: subprocess.Popen[Any], sig: int) -> None:
    if proc.poll() is not None:
        return
    try:
        os.killpg(os.getpgid(proc.pid), sig)
    except (ProcessLookupError, PermissionError, OSError):
        try:
            proc.send_signal(sig)
        except OSError as exc:
            sys.stderr.write(f"[stream_watchdog] signal {sig} fallback skipped (pid={proc.pid}): {exc}\n")


def terminate_process_group_cleanly(
    proc: subprocess.Popen[Any],
    grace_sec: float = DEFAULT_TERM_GRACE_SEC,
) -> int | None:
    """Terminate a child process group cleanly (SIGTERM -> grace -> SIGKILL -> reap)."""
    if proc.poll() is None:
        _signal_proc_group(proc, signal.SIGTERM)
        try:
            return proc.wait(timeout=grace_sec)
        except subprocess.TimeoutExpired:
            _signal_proc_group(proc, signal.SIGKILL)
            try:
                return proc.wait(timeout=2.0)
            except subprocess.TimeoutExpired:
                return proc.poll()
    return proc.poll()


@dataclass(frozen=True, slots=True)
class WatchedSubprocessResult:
    """Result from ``run_watched_ndjson_subprocess``."""

    exit_code: int | None
    events: tuple[dict[str, Any], ...]
    stderr_tail: str
    elapsed_sec: float


def run_watched_ndjson_subprocess(
    cmd: Sequence[str],
    *,
    idle_sec: float = STREAM_IDLE_TIMEOUT_MS / 1000.0,
    max_repeated_cursor: int = MAX_STALLED_CURSOR_REPEATS,
    cwd: str | os.PathLike[str] | None = None,
    env: Mapping[str, str] | None = None,
    term_grace_sec: float = DEFAULT_TERM_GRACE_SEC,
    on_event: Callable[[dict[str, Any]], None] | None = None,
    bump_on_stderr: bool = False,
) -> WatchedSubprocessResult:
    """Spawn a child emitting FractalStreamEvent.v1 NDJSON guarded by PyStreamWatchdog."""
    started = time.monotonic()
    watchdog: PyStreamWatchdog[int] = PyStreamWatchdog(
        idle_sec=idle_sec,
        max_repeated_cursor=max_repeated_cursor,
    )
    events: list[dict[str, Any]] = []
    stderr_chunks: list[str] = []

    proc = subprocess.Popen(
        list(cmd),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
        cwd=str(cwd) if cwd is not None else None,
        env=dict(env) if env is not None else None,
        start_new_session=True,
    )

    def _drain_stderr() -> None:
        assert proc.stderr is not None
        for chunk in proc.stderr:
            if chunk and bump_on_stderr:
                watchdog.bump(stage="stderr", cursor=None, event_type="stderr")
            stderr_chunks.append(chunk)
            if len(stderr_chunks) > 256:
                del stderr_chunks[:128]

    def _read_stdout() -> None:
        assert proc.stdout is not None
        try:
            for raw_line in proc.stdout:
                if not raw_line.strip():
                    continue
                ev = parse_fractal_stream_event_line(raw_line)
                events.append(ev)
                cursor = ev.get("cursor")
                if cursor is None:
                    p = ev.get("payload")
                    if isinstance(p, dict) and isinstance(p.get("cursor"), (int, str)):
                        cursor = p["cursor"]
                watchdog.bump(
                    stage=str(ev["stage"]),
                    cursor=cursor,
                    event_type=str(ev["type"]),
                )
                if on_event is not None:
                    on_event(ev)
            code = proc.wait()
            watchdog.complete(code)
        except BaseException as exc:
            watchdog.fail(exc)

    stderr_thread = threading.Thread(target=_drain_stderr, daemon=True)
    stdout_thread = threading.Thread(target=_read_stdout, daemon=True)
    stderr_thread.start()
    stdout_thread.start()

    try:
        exit_code = watchdog.wait_for_result()
    except BaseException:
        terminate_process_group_cleanly(proc, grace_sec=term_grace_sec)
        stdout_thread.join(timeout=1.0)
        stderr_thread.join(timeout=1.0)
        raise
    else:
        stdout_thread.join(timeout=1.0)
        stderr_thread.join(timeout=1.0)

    return WatchedSubprocessResult(
        exit_code=exit_code,
        events=tuple(events),
        stderr_tail="".join(stderr_chunks)[-16_384:],
        elapsed_sec=time.monotonic() - started,
    )
