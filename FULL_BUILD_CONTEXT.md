# FULL BUILD CONTEXT — `fic-runtime-v2` `v2.1.1` (SPG v4 Cold-Start Recovery Bible)

## 1. Project Identity & Live Surface Map

- **Project:** `fic-runtime-v2` `v2.1.1`
- **Repository:** `$FRACTAL_HOME/packages/fic-runtime-v2` (`main` @ `f99919e2c83a21f703347ca612537681d9241d6e`)
- **Verified Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **Deployment Fingerprint:** `2f34ee2079de45e954e7c213`
- **Governing Spec:** `$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md`
- **FATE v3.0 Report Dir:** `$FRACTAL_HOME/reports/fate_v31_fic_runtime_v2`
- **Live Host Surface:** Standalone Antigravity `SessionStart` plugin `fic-boot-conduit` installed at `~/.gemini/config/plugins/fic-boot-conduit/` (byte-identical to repo `plugins/fic-boot-conduit/scripts/boot_injector.py` and `src/fic_v2/boot_injector.py`), emitting strict Antigravity Go `protojson` `{"injectSteps": [{"systemMessage": {"systemMessage": ...}}]}` verified live in headed Antigravity CLI 1.6.3 (`step_index: 1` `SYSTEM_MESSAGE`).

## 2. Architecture Overview & System Topology

FIC Runtime v2.1 (`fic-runtime-v2` + standalone `fic-boot-conduit` Antigravity plugin) injects the verified `<950 B` AFMC v2.1 L1 Fractal Intelligence Core conduit (`[FIC-V2-L1|AFMC2.1|CAP=950B]`, 12/12 axioms anchored to Brain-2 Ars Umbris) once per primary conversation on `SessionStart`. Strictly obeys Antigravity's Go `protojson` hook ABI (`injectSteps[].systemMessage.systemMessage`), skips subagent transcripts, deduplicates strictly on `SYSTEM_MESSAGE` entries (immune to Turn-1 `USER_INPUT` prompt spoofing), and fails closed (`{}`) on missing or oversized conduits.

```text
+----------------------------------------------------------------------+
|  fic-runtime-v2 + fic-boot-conduit (Antigravity SessionStart Plugin) |
+----------------------------------------------------------------------+
|  Antigravity CLI/Desktop `SessionStart` Event                        |
|        |                                                             |
|        v                                                             |
|  plugins/fic-boot-conduit/scripts/boot_injector.py (Lock-1 stdlib)   |
|   +-> [1] Subagent transcript check -> {} (skip)                     |
|   +-> [2] _already_injected(): scan SYSTEM_MESSAGE only (not USER)   |
|   +-> [3] Verify conduit <=950B + 12/12 FIC anchor markers           |
|   +-> [4] Emit strict Go protojson:                                  |
|           {"injectSteps":[{"systemMessage":{"systemMessage":...}}]}  |
|        |                                                             |
|        v                                                             |
|  Antigravity transcript.jsonl step_index=1 SYSTEM_MESSAGE (live!)    |
+----------------------------------------------------------------------+
```

## 3. Complete Key Files & Symbol Reference

| File | Lines | Bytes | SHA-256 (16) | Key Symbols |
| :--- | ---: | ---: | :--- | :--- |
| `src/fic_v2/__init__.py` | `33` | `1503` | `4e16cacb6a213d73` | __getattr__:L28 |
| `src/fic_v2/ab_harness.py` | `618` | `24559` | `2af3381e176193f7` | _resolve_dynamic_light_model:L56, LightAcpUnavailableError:L63, __init__:L66, TrialReceipt:L77, normalize_hydrogen_model:L110, _resolve_agy_bin:L115, ColdLightAcpSession:L122, __init__:L125 |
| `src/fic_v2/boot_injector.py` | `285` | `11121` | `56705ad4b7d55595` | _read_stdin_payload:L42, is_subagent_payload:L59, _state_dir:L73, _conv_id_from_payload:L80, _already_injected:L84, _mark_injected:L126, _is_valid_sha256_hex:L140, load_verified_conduit:L146 |
| `src/fic_v2/cli.py` | `94` | `4245` | `cce13a96226d9ae7` | main:L23 |
| `src/fic_v2/conduit_compiler.py` | `482` | `20339` | `3f2542de948ae8b6` | ConduitCompileError:L68, __init__:L71, sha256_bytes:L77, _resolve_graph_root:L81, _extract_bundle_cards:L89, _sync_plugin_assets:L97, _check_markers_and_budget:L107, compile_conduit:L136 |
| `plugins/fic-boot-conduit/hooks.json` | `11` | `181` | `7eca06530574fdeb` | - |
| `plugins/fic-boot-conduit/plugin.json` | `14` | `485` | `5d20d50298b3b2b0` | - |
| `plugins/fic-boot-conduit/assets/fic_l1_boot_conduit.compiled.txt` | `6` | `553` | `190f6bd2573f00cf` | - |
| `plugins/fic-boot-conduit/assets/fic_l1_conduit_manifest.json` | `266` | `13297` | `4a79cbc6b53f6ed3` | - |
| `plugins/fic-boot-conduit/scripts/boot_injector.py` | `285` | `11121` | `56705ad4b7d55595` | _read_stdin_payload:L42, is_subagent_payload:L59, _state_dir:L73, _conv_id_from_payload:L80, _already_injected:L84, _mark_injected:L126, _is_valid_sha256_hex:L140, load_verified_conduit:L146 |
| `tests/test_fic_v2.py` | `565` | `22822` | `9eeee6bf2dd16004` | test_compiled_conduit_size_manifest_and_18_plus_3_cards:L44, test_staged_lock1_plugin_isolation_and_foreign_cwd:L97, test_staged_skills_size_and_not_deployed:L159, test_boot_injector_foreign_cwd_subagent_and_dedupe:L174, test_ab_harness_model_ban_and_zero_regex_8090_scorer:L266, _BoomReader:L300, __iter__:L301, _FakeProc:L304 |
| `testing/deck_fic_boot_conduit.jesl.json` | `255` | `15728` | `d926c320c492e3fe` | - |
| `testing/deck_fic_boot_conduit.spec.json` | `186` | `8310` | `e9a71cc16ccbefad` | - |
| `testing/pbt/fic_pbt_oracle.py` | `103` | `4387` | `4938ebbe49cccc61` | handle:L21, main:L88 |
| `testing/pbt/fic_runtime_invariants.pbt.ts` | `160` | `7900` | `dec37839f8013817` | buildSuite:L13 |
| `conduits/fic_l1_boot_conduit.afmc` | `40` | `2180` | `338e0369f710478e` | - |
| `conduits/fic_l1_boot_conduit.compiled.txt` | `6` | `553` | `190f6bd2573f00cf` | - |
| `conduits/fic_l1_conduit_manifest.json` | `266` | `13297` | `4a79cbc6b53f6ed3` | - |

## 4. Complete Source Code & Contract Reference (Verbatim Ground Truth)

### File: `src/fic_v2/__init__.py` (`33` lines · SHA-256 `4e16cacb6a213d731c5fc1194364b1a04168c72ba3ab6a330629601c21e464c0`)
```python
"""FIC v2.1 (Fractal Intelligence Core v2.1) verification-first runtime package."""
from __future__ import annotations

import importlib
from typing import Any

__version__ = "2.1.0"

_EXPORTS: dict[str, tuple[str, str]] = {
    "ColdHydrogenAcpSession": ("fic_v2.ab_harness", "ColdHydrogenAcpSession"),
    "ColdLightAcpSession": ("fic_v2.ab_harness", "ColdLightAcpSession"),
    "HydrogenAcpUnavailableError": ("fic_v2.ab_harness", "HydrogenAcpUnavailableError"),
    "LightAcpUnavailableError": ("fic_v2.ab_harness", "LightAcpUnavailableError"),
    "TrialReceipt": ("fic_v2.ab_harness", "TrialReceipt"),
    "normalize_hydrogen_model": ("fic_v2.ab_harness", "normalize_hydrogen_model"),
    "run_ab_suite": ("fic_v2.ab_harness", "run_ab_suite"),
    "evaluate_hook": ("fic_v2.boot_injector", "evaluate_hook"),
    "is_subagent_payload": ("fic_v2.boot_injector", "is_subagent_payload"),
    "load_verified_conduit": ("fic_v2.boot_injector", "load_verified_conduit"),
    "ConduitCompileError": ("fic_v2.conduit_compiler", "ConduitCompileError"),
    "compile_conduit": ("fic_v2.conduit_compiler", "compile_conduit"),
    "verify_manifest": ("fic_v2.conduit_compiler", "verify_manifest"),
}

__all__ = ["__version__", *_EXPORTS.keys()]


def __getattr__(name: str) -> Any:
    if name not in _EXPORTS:
        raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
    mod_name, attr_name = _EXPORTS[name]
    mod = importlib.import_module(mod_name)
    return getattr(mod, attr_name)
```

### File: `src/fic_v2/ab_harness.py` (`618` lines · SHA-256 `2af3381e176193f7d57354caeb3370c153f3f7e86de33c39324cbb9ce24aba7a`)
```python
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

AFMC_V2_SRC = Path("$FRACTAL_HOME/packages/afmc-v2/src")
FAC_PY_SRC = Path("$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src")
for _dep_src in (AFMC_V2_SRC, FAC_PY_SRC):
    if _dep_src.is_dir() and str(_dep_src) not in sys.path:
        sys.path.insert(0, str(_dep_src))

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

from fic_v2.conduit_compiler import (  # noqa: E402
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_MANIFEST_PATH,
    compile_conduit,
    verify_manifest,
)


def _resolve_dynamic_light_model(effort: str = "medium") -> str:
    return resolve_dynamic_light_model(effort, env_var="FIC_AB_MODEL")


DEFAULT_LIGHT_MODEL = _resolve_dynamic_light_model("medium")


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
    cand = os.environ.get("AGY_BIN") or shutil.which("agy") or "$HOME/.local/bin/agy"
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
        self._lock = threading.Lock()
        self._pending: dict[int, dict[str, Any]] = {}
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
            items = list(self._pending.values())
            self._pending.clear()
        for slot in items:
            slot["error"] = err
            slot["event"].set()

    def _read_stderr_loop(self) -> None:
        proc = self._proc
        if proc is None or proc.stderr is None:
            return
        try:
            for line in proc.stderr:
                self._stderr_chunks.append(line)
                if len(self._stderr_chunks) > 200:
                    self._stderr_chunks = self._stderr_chunks[-100:]
        except OSError as exc:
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
                if not line.startswith("{"):
                    continue
                try:
                    msg = json.loads(line)
                except json.JSONDecodeError as exc:
                    warn_msg = f"ACP_STDOUT_JSON_DECODE_WARN: {exc}"
                    self._stderr_chunks.append(warn_msg + "\n")
                    self.close_errors.append(warn_msg)
                    sys.stderr.write(warn_msg + "\n")
                    continue
                if not isinstance(msg, dict):
                    continue
                msg_id = msg.get("id")
                if isinstance(msg_id, int):
                    with self._lock:
                        slot = self._pending.pop(msg_id, None)
                    if slot is not None:
                        if msg.get("error"):
                            slot["error"] = LightAcpUnavailableError(
                                f"ACP_RPC_ERROR: {json.dumps(msg['error'])}"
                            )
                        else:
                            res = msg.get("result")
                            slot["result"] = res if isinstance(res, dict) else {}
                        slot["event"].set()
                elif msg.get("method") == "session/update":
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

    def _send_rpc(self, method: str, params: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
        proc = self._proc
        if self._closed or proc is None or proc.stdin is None:
            raise LightAcpUnavailableError("ACP_SESSION_CLOSED")
        ev = threading.Event()
        slot: dict[str, Any] = {"event": ev, "result": None, "error": None}
        with self._lock:
            req_id = self._next_id
            self._next_id += 1
            self._pending[req_id] = slot
        wire = json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}) + "\n"
        try:
            proc.stdin.write(wire)
            proc.stdin.flush()
        except OSError as exc:
            with self._lock:
                self._pending.pop(req_id, None)
            raise LightAcpUnavailableError(f"ACP_STDIN_WRITE_ERROR: {exc}") from exc

        if not ev.wait(timeout=max(1.0, float(timeout_sec))):
            with self._lock:
                self._pending.pop(req_id, None)
            raise LightAcpUnavailableError(f"ACP_TIMEOUT: method={method} exceeded {timeout_sec:.1f}s")
        if slot["error"] is not None:
            raise slot["error"]
        return slot["result"] if isinstance(slot["result"], dict) else {}

    def prompt(self, text: str, timeout_sec: float = 120.0) -> dict[str, Any]:
        self._collected_text = []
        res = self._send_rpc(
            "session/prompt",
            {"sessionId": self.session_id, "prompt": [{"type": "text", "text": text}]},
            timeout_sec,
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
                try:
                    proc.terminate()
                    rc = proc.wait(timeout=3.0)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    rc = proc.wait(timeout=3.0)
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
    model_id: str = DEFAULT_LIGHT_MODEL,
    timeout_sec: float = 120.0,
    run_fasb: bool = True,
) -> TrialReceipt:
    checked_model = normalize_light_model(model_id, env_var="FIC_AB_MODEL")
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
                init_timeout_sec=min(30.0, max(8.0, float(timeout_sec))),
            )
            rem = max(15.0, float(timeout_sec) - (time.monotonic() - t0))
            turn = sess.prompt(prompt, timeout_sec=rem)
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
    model_id: str = DEFAULT_LIGHT_MODEL,
    conduit_source_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    compiled_conduit_path: Path = DEFAULT_COMPILED_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
    timeout_sec: float = 120.0,
    concurrency: int = 3,
    run_fasb: bool = True,
    out_path: Path | None = None,
    out_jsonl_path: Path | None = None,
) -> dict[str, Any]:
    checked_model = normalize_light_model(model_id, env_var="FIC_AB_MODEL")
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
    parser.add_argument("--model", default=DEFAULT_LIGHT_MODEL)
    parser.add_argument("--timeout-sec", type=float, default=120.0)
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
```

### File: `src/fic_v2/boot_injector.py` (`285` lines · SHA-256 `56705ad4b7d5559597e89a9cd25dabfb66da9b35b649da308083492a33345211`)
```python
#!/usr/bin/env python3
"""FIC v2.1 Standalone, Stdlib-Only, Foreign-CWD-Safe SessionStart Hook Injector.

Byte-identical between `src/fic_v2/boot_injector.py` and
`plugins/fic-boot-conduit/scripts/boot_injector.py`.

Hard guarantees:
  - Zero external imports (stdlib only) and <15ms in-process execution target.
  - Resolves compiled L1 conduit & manifest strictly from Path(__file__).resolve() (CWD-agnostic).
  - Non-bricking fail-closed SessionStart contract (strict Antigravity protojson ABI):
    NEVER blocks session startup and NEVER emits unrecognized keys (`decision`/`additionalContext`
    fail Antigravity protojson unmarshaling). On any conduit/manifest corruption, missing file,
    >1024 B payload, UTF-8 error, SHA mismatch, or card-inventory mismatch, emits a `FIC_BOOT_*`
    diagnostic token to stderr and returns `{}` WITH `injectSteps` withheld.
  - Emits `{"injectSteps": [{"systemMessage": {"systemMessage": <compiled L1 conduit <= 1024 B>}}]}`
    ONLY on verified primary SessionStart.
  - Skips subagents (parentConversationId, isSubagent, /subagents/ transcript path)
    and suppresses re-injection spam (per-conversationId state marker + transcript scan).
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import tempfile
from pathlib import Path
from typing import Any

_HERE = Path(__file__).resolve().parent
_ASSETS_DIR = (
    _HERE.parent / "assets"
    if (_HERE.parent / "plugin.json").is_file()
    else _HERE.parent.parent / "conduits"
)
DEFAULT_CONDUIT_PATH = _ASSETS_DIR / "fic_l1_boot_conduit.compiled.txt"
DEFAULT_MANIFEST_PATH = _ASSETS_DIR / "fic_l1_conduit_manifest.json"
HARD_CAP_BYTES = 1024
CONDUIT_MARKER = "[FIC-V2-L1"


def _read_stdin_payload() -> dict[str, Any]:
    if sys.stdin is None or sys.stdin.isatty():
        return {}
    raw = sys.stdin.read().strip()
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: {exc}\n")
        return {"_stdin_invalid": True}
    if not isinstance(parsed, dict):
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: expected JSON object, got {type(parsed).__name__}\n")
        return {"_stdin_invalid": True}
    return parsed


def is_subagent_payload(payload: dict[str, Any]) -> bool:
    if payload.get("isSubagent") or payload.get("is_subagent") or payload.get("subagent"):
        return True
    if payload.get("parentConversationId") or payload.get("parent_conversation_id"):
        return True
    agent_role = str(payload.get("agentRole") or payload.get("role") or "").strip().lower()
    if agent_role in ("subagent", "worker"):
        return True
    tpath = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").replace("\\", "/")
    if "/subagents/" in tpath or tpath.endswith("/subagent.jsonl") or "/subagent_" in tpath:
        return True
    return False


def _state_dir() -> Path:
    override = os.environ.get("FIC_BOOT_STATE_DIR", "").strip()
    if override:
        return Path(override)
    return Path(tempfile.gettempdir()) / "fic_v2_boot_state"


def _conv_id_from_payload(payload: dict[str, Any]) -> str:
    return str(payload.get("conversationId") or payload.get("conversation_id") or "").strip()


def _already_injected(payload: dict[str, Any], conv_id: str) -> bool:
    if payload.get("alreadyInjected") or payload.get("boot_injected"):
        return True
    source = str(payload.get("source") or payload.get("reason") or "").strip().lower()
    if source in ("compact", "resume", "reinjection", "already_injected"):
        return True

    tpath_raw = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").strip()
    if tpath_raw:
        tp = Path(tpath_raw)
        if tp.is_file():
            try:
                for raw_line in tp.read_text(encoding="utf-8", errors="replace").splitlines():
                    line = raw_line.strip()
                    if not line or CONDUIT_MARKER not in line:
                        continue
                    try:
                        entry = json.loads(line)
                    except json.JSONDecodeError:
                        continue
                    if not isinstance(entry, dict):
                        continue
                    # Ignore USER_INPUT / PLANNER_RESPONSE mentions (Antigravity writes Turn-1 USER_INPUT
                    # before firing SessionStart); suppress only when already injected as a SYSTEM step.
                    entry_type = str(entry.get("type") or "").upper()
                    entry_src = str(entry.get("source") or "").upper()
                    if entry_type == "SYSTEM_MESSAGE" or entry_src == "SYSTEM":
                        return True
                    if not entry_type and not entry_src:
                        return True
            except OSError as exc:
                sys.stderr.write(f"FIC_BOOT_TRANSCRIPT_READ_ERROR: {tp}: {exc}\n")
                return True

    if conv_id:
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        marker = _state_dir() / f"{digest}.injected"
        if marker.is_file():
            return True
    return False


def _mark_injected(conv_id: str) -> bool:
    if not conv_id:
        return True
    try:
        sdir = _state_dir()
        sdir.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        (sdir / f"{digest}.injected").write_text("1\n", encoding="utf-8")
        return True
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_STATE_WRITE_ERROR: {exc}\n")
        return False


def _is_valid_sha256_hex(val: object) -> bool:
    if not isinstance(val, str) or len(val) != 64:
        return False
    return all(ch in "0123456789abcdef" for ch in val)


def load_verified_conduit(
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> str | None:
    if not conduit_path.is_file() or not manifest_path.is_file():
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_OR_CONDUIT_MISSING: conduit={conduit_path.is_file()} manifest={manifest_path.is_file()}\n"
        )
        return None
    try:
        raw = conduit_path.read_bytes()
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_READ_ERROR: {conduit_path}: {exc}\n")
        return None
    if not raw or len(raw) > HARD_CAP_BYTES:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_SIZE_INVALID: {len(raw)} bytes\n")
        return None
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_UTF8_ERROR: {exc}\n")
        return None
    if CONDUIT_MARKER not in text:
        sys.stderr.write("FIC_BOOT_CONDUIT_MARKER_MISSING\n")
        return None

    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        sys.stderr.write(f"FIC_BOOT_MANIFEST_INVALID: {manifest_path}: {exc}\n")
        return None
    if not isinstance(manifest, dict):
        sys.stderr.write("FIC_BOOT_MANIFEST_NOT_OBJECT\n")
        return None

    expected_sha = manifest.get("conduit_sha256")
    if not _is_valid_sha256_hex(expected_sha):
        sys.stderr.write("FIC_BOOT_MANIFEST_SHA_MISSING\n")
        return None
    actual_sha = hashlib.sha256(raw).hexdigest()
    if expected_sha != actual_sha:
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_SHA_MISMATCH: expected={expected_sha} actual={actual_sha}\n"
        )
        return None

    expected_bytes = manifest.get("byte_count")
    if isinstance(expected_bytes, bool) or not isinstance(expected_bytes, int) or expected_bytes != len(raw):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_BYTE_COUNT_MISMATCH: expected={expected_bytes!r} actual={len(raw)}\n"
        )
        return None

    verified_cards = manifest.get("verified_cards")
    approved_cards = manifest.get("approved_mailbox_cards")
    if not isinstance(verified_cards, list) or not isinstance(approved_cards, list):
        sys.stderr.write("FIC_BOOT_MANIFEST_CARDS_MISSING\n")
        return None
    seen_stems: set[str] = set()
    for label, entries in (("verified_cards", verified_cards), ("approved_mailbox_cards", approved_cards)):
        for entry in entries:
            if not isinstance(entry, dict):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_INVALID: {label}\n")
                return None
            stem = entry.get("stem")
            card_sha = entry.get("sha256")
            if not isinstance(stem, str) or not stem.strip() or not _is_valid_sha256_hex(card_sha):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: {label}\n")
                return None
            norm_stem = stem.strip()
            if norm_stem in seen_stems:
                sys.stderr.write(f"FIC_BOOT_MANIFEST_DUPLICATE_CARD: {norm_stem}\n")
                return None
            seen_stems.add(norm_stem)

    declared_canon = manifest.get("verified_card_count")
    declared_approved = manifest.get("approved_mailbox_card_count")
    declared_total = manifest.get("total_anchored_count")
    if (
        len(verified_cards) != 18
        or len(approved_cards) != 3
        or len(seen_stems) != 21
        or isinstance(declared_canon, bool)
        or declared_canon != 18
        or isinstance(declared_approved, bool)
        or declared_approved != 3
        or isinstance(declared_total, bool)
        or declared_total != 21
    ):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_COUNT_MISMATCH: canon={len(verified_cards)}/{declared_canon!r} "
            f"approved={len(approved_cards)}/{declared_approved!r} total={len(seen_stems)}/{declared_total!r}\n"
        )
        return None

    return text


def evaluate_hook(
    payload: dict[str, Any],
    *,
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> dict[str, Any]:
    if os.environ.get("AGY_DISABLE_HOOKS") == "1" or os.environ.get("FIC_DISABLE_INJECTOR") == "1":
        return {}

    if payload.get("_stdin_invalid"):
        return {}

    event = str(payload.get("hookEventName") or payload.get("event") or "SessionStart").strip()
    if event and event.lower() not in ("sessionstart", "session-start", "session_start"):
        return {}

    if is_subagent_payload(payload):
        return {}

    conv_id = _conv_id_from_payload(payload)
    if _already_injected(payload, conv_id):
        return {}

    conduit_text = load_verified_conduit(conduit_path, manifest_path)
    if not conduit_text:
        return {}

    if not _mark_injected(conv_id):
        return {}
    return {"injectSteps": [{"systemMessage": {"systemMessage": conduit_text}}]}


def main() -> int:
    payload = _read_stdin_payload()
    out = evaluate_hook(payload)
    sys.stdout.write(json.dumps(out, separators=(",", ":")) + "\n")
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### File: `src/fic_v2/cli.py` (`94` lines · SHA-256 `cce13a96226d9ae7b0f2e38685e84568684cd6c9c70f50bda766d6beff6ee6a5`)
```python
"""FIC Runtime v2.1 Command-Line Interface: compile, verify, hook, bench."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from fic_v2 import __version__
from fic_v2.ab_harness import DEFAULT_LIGHT_MODEL, LightAcpUnavailableError, run_ab_suite
from fic_v2.boot_injector import _read_stdin_payload, evaluate_hook
from fic_v2.conduit_compiler import (
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_FIC_GRAPH_DIR,
    DEFAULT_MANIFEST_PATH,
    ConduitCompileError,
    compile_conduit,
    verify_manifest,
)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="fic-v2", description="FIC Runtime v2.1 CLI")
    ap.add_argument("--version", action="version", version=f"fic-v2 {__version__}")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_compile = sub.add_parser("compile", help="Compile FIC L1 conduit via afmc_v2.compiler.compile_file")
    p_compile.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    p_compile.add_argument("--compiled-out", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    p_compile.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    p_compile.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)

    p_verify = sub.add_parser("verify", help="Verify compiled L1 conduit, manifest SHA-256, and 18+3 cards")
    p_verify.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    p_verify.add_argument("--compiled", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    p_verify.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    p_verify.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)

    sub.add_parser("hook", help="Execute SessionStart boot injector against stdin JSON payload")

    p_bench = sub.add_parser("bench", help="Run zero-regex :8090 + FASB + pytest coding A/B benchmark")
    p_bench.add_argument("--tasks", nargs="*", default=None)
    p_bench.add_argument("--model", default=DEFAULT_LIGHT_MODEL)
    p_bench.add_argument("--timeout-sec", type=float, default=120.0)
    p_bench.add_argument("--concurrency", type=int, default=3)
    p_bench.add_argument("--no-fasb", action="store_true")
    p_bench.add_argument("--out", type=Path, default=None)
    p_bench.add_argument("--out-jsonl", type=Path, default=None)

    args = ap.parse_args(argv)
    try:
        if args.cmd == "compile":
            res = compile_conduit(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_out_path=args.compiled_out,
            )
            print(json.dumps({"ok": True, "compiler": res["compiler"], "byte_count": res["byte_count"], "verified_card_count": res["verified_card_count"], "approved_mailbox_card_count": res["approved_mailbox_card_count"]}))
            return 0
        if args.cmd == "verify":
            res = verify_manifest(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_path=args.compiled,
            )
            print(json.dumps({"ok": True, "byte_count": res["byte_count"], "conduit_sha256": res["conduit_sha256"], "verified_card_count": len(res["verified_cards"]), "approved_mailbox_card_count": len(res.get("approved_mailbox_cards", []))}))
            return 0
        if args.cmd == "hook":
            out = evaluate_hook(_read_stdin_payload())
            sys.stdout.write(json.dumps(out, separators=(",", ":")) + "\n")
            return 0
        if args.cmd == "bench":
            res = run_ab_suite(
                task_ids=args.tasks,
                model_id=args.model,
                timeout_sec=args.timeout_sec,
                concurrency=args.concurrency,
                run_fasb=not args.no_fasb,
                out_path=args.out,
                out_jsonl_path=args.out_jsonl,
            )
            print(json.dumps(res, indent=2))
            return 0
    except (ConduitCompileError, LightAcpUnavailableError, ValueError) as exc:
        sys.stderr.write(f"{exc}\n")
        return 2
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
```

### File: `src/fic_v2/conduit_compiler.py` (`482` lines · SHA-256 `3f2542de948ae8b6b01b8b5e270daa8bd91a428619f31b6edc16964c3c34fcaa`)
```python
#!/usr/bin/env python3
"""FIC Runtime v2.1 Conduit Compiler — delegates strictly to `afmc_v2.compiler.compile_file()`.

Zero parallel parser, zero bypass:
  1. Parses, disk-verifies every @DEEP_REF card (18 AU canon cards + 3 approved au-mailbox
     FIC cards), and compiles `conduits/fic_l1_boot_conduit.afmc` via `afmc_v2.compiler.compile_file`.
  2. Enforces <= 950 B target / <= 1,024 B hard cap UTF-8 on the COMPILED L1 conduit payload.
  3. Verifies required concept markers and -Infinity veto tokens.
  4. Emits deterministic `fic_l1_boot_conduit.compiled.txt` + `fic_l1_conduit_manifest.json`
     and syncs them into staged Lock-1 plugin `plugins/fic-boot-conduit/assets/`.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

AFMC_V2_SRC = Path("$FRACTAL_HOME/packages/afmc-v2/src")
FAC_PY_SRC = Path("$FRACTAL_HOME/packages/fractal-architecture-core/fac-py/src")
for _dep_src in (AFMC_V2_SRC, FAC_PY_SRC):
    if _dep_src.is_dir() and str(_dep_src) not in sys.path:
        sys.path.insert(0, str(_dep_src))

from afmc_v2.compiler import CompiledBundle, compile_file  # noqa: E402
from afmc_v2.grammar import (  # noqa: E402
    AfmcBrokenRefError,
    AfmcError,
    AfmcL1BudgetExceededError,
)
from afmc_v2.link_verifier import DEFAULT_AU_MAILBOX_APPROVED_DIR  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_CONDUIT_SOURCE_PATH = REPO_ROOT / "conduits" / "fic_l1_boot_conduit.afmc"
DEFAULT_COMPILED_CONDUIT_PATH = REPO_ROOT / "conduits" / "fic_l1_boot_conduit.compiled.txt"
DEFAULT_MANIFEST_PATH = REPO_ROOT / "conduits" / "fic_l1_conduit_manifest.json"
DEFAULT_PLUGIN_ASSETS_DIR = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets"
DEFAULT_FIC_GRAPH_DIR = Path(
    "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core"
)

HARD_CAP_BYTES = 1024
DEFAULT_TARGET_CAP_BYTES = 950

REQUIRED_VETO_TOKENS = (
    "EXERCISED_EMPTY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "HOOK_CWD_DEFECT",
    "UNTESTED_INFLUENCE_H1",
)

REQUIRED_CONCEPT_MARKERS = (
    "parent_before_leaf",
    "ValidMask",
    "Var",
    "-Infinity",
    "au_read_card",
    "Fractal_Intelligence_Core",
    "semantica_query_decisions",
    "fta-eval",
)


class ConduitCompileError(RuntimeError):
    """Raised when an AFMC v2.1 conduit breaches syntax, budget, markers, or disk card anchors."""

    def __init__(self, code: str, detail: str) -> None:
        self.code = code
        self.detail = detail
        super().__init__(f"{code}: {detail}")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _resolve_graph_root(graph_dir: Path) -> Path:
    """`afmc_v2` resolves `<kg_root>/<graph_name>`, so convert `.../Fractal_Intelligence_Core` to its parent."""
    gd = Path(graph_dir).resolve()
    if gd.name == "Fractal_Intelligence_Core":
        return gd.parent
    return gd


def _extract_bundle_cards(bundle: CompiledBundle) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    if bundle.links is None:
        return [], []
    canon = [c.to_dict() for c in bundle.links.deep_ref_cards]
    approved = [c.to_dict() for c in bundle.links.approved_mailbox_cards]
    return canon, approved


def _sync_plugin_assets(
    compiled_bytes: bytes,
    manifest_text: str,
    plugin_assets_dir: Path,
) -> None:
    plugin_assets_dir.mkdir(parents=True, exist_ok=True)
    (plugin_assets_dir / "fic_l1_boot_conduit.compiled.txt").write_bytes(compiled_bytes)
    (plugin_assets_dir / "fic_l1_conduit_manifest.json").write_text(manifest_text, encoding="utf-8")


def _check_markers_and_budget(text: str, byte_count: int, max_bytes: int, label: str) -> int:
    effective_cap = min(HARD_CAP_BYTES, int(max_bytes))
    if byte_count == 0:
        raise ConduitCompileError("CONDUIT_EMPTY", f"Compiled conduit is 0 bytes: {label}")
    if byte_count > HARD_CAP_BYTES:
        raise ConduitCompileError(
            "CONDUIT_HARD_CAP_EXCEEDED",
            f"{label} is {byte_count} bytes > hard cap {HARD_CAP_BYTES} bytes",
        )
    if byte_count > effective_cap:
        raise ConduitCompileError(
            "CONDUIT_TARGET_CAP_EXCEEDED",
            f"{label} is {byte_count} bytes > target cap {effective_cap} bytes",
        )
    missing_markers = [m for m in REQUIRED_CONCEPT_MARKERS if m not in text]
    if missing_markers:
        raise ConduitCompileError(
            "CONDUIT_MISSING_MARKERS",
            f"Missing required AFMC markers: {missing_markers}",
        )
    missing_vetoes = [v for v in REQUIRED_VETO_TOKENS if v not in text]
    if missing_vetoes:
        raise ConduitCompileError(
            "CONDUIT_MISSING_VETOES",
            f"Missing required -Infinity veto tokens: {missing_vetoes}",
        )
    return effective_cap


def compile_conduit(
    conduit_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    manifest_path: Path | None = DEFAULT_MANIFEST_PATH,
    graph_dir: Path = DEFAULT_FIC_GRAPH_DIR,
    *,
    compiled_out_path: Path | None = DEFAULT_COMPILED_CONDUIT_PATH,
    approved_dir: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
    plugin_assets_dir: Path | None = DEFAULT_PLUGIN_ASSETS_DIR,
    max_bytes: int = DEFAULT_TARGET_CAP_BYTES,
    min_cards: int = 18,
    min_approved_cards: int = 3,
) -> dict[str, Any]:
    """Compile an AFMC v2.1 `.afmc` source strictly through `afmc_v2.compiler.compile_file()`."""
    cpath = Path(conduit_path).resolve()
    if not cpath.is_file():
        raise ConduitCompileError("CONDUIT_MISSING", f"Conduit source file not found: {cpath}")

    kg_root = _resolve_graph_root(graph_dir)
    try:
        bundle = compile_file(
            cpath,
            verify_links=True,
            kg_root=kg_root,
            approved_root=Path(approved_dir),
        )
    except AfmcBrokenRefError as exc:
        raise ConduitCompileError("FIC_CARD_NOT_FOUND", str(exc)) from exc
    except AfmcL1BudgetExceededError as exc:
        raise ConduitCompileError("CONDUIT_HARD_CAP_EXCEEDED", str(exc)) from exc
    except AfmcError as exc:
        raise ConduitCompileError(exc.code, str(exc)) from exc

    compiled_bytes = bundle.l1_conduit.encode("utf-8")
    byte_count = len(compiled_bytes)
    effective_cap = _check_markers_and_budget(bundle.l1_conduit, byte_count, max_bytes, cpath.name)

    canon_cards, approved_cards = _extract_bundle_cards(bundle)
    if len(canon_cards) < min_cards:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_DEEP_REFS",
            f"Conduit verified {len(canon_cards)} canon disk cards < required minimum {min_cards}",
        )
    if len(approved_cards) < min_approved_cards:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_APPROVED_CARDS",
            f"Conduit verified {len(approved_cards)} approved mailbox cards < required minimum {min_approved_cards}",
        )
    required_total = min_cards + min_approved_cards
    if len(canon_cards) + len(approved_cards) < required_total:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_TOTAL_CARDS",
            f"Conduit anchored {len(canon_cards) + len(approved_cards)} total cards < required minimum {required_total}",
        )

    source_raw = cpath.read_bytes()
    compiled_rel = (
        Path(compiled_out_path).resolve().relative_to(REPO_ROOT).as_posix()
        if compiled_out_path is not None and Path(compiled_out_path).resolve().is_relative_to(REPO_ROOT)
        else (str(compiled_out_path) if compiled_out_path is not None else "")
    )
    manifest: dict[str, Any] = {
        "schema": "fic-v2.1-l1-manifest",
        "compiler": "afmc_v2.compiler.compile_file",
        "module": bundle.module.name,
        "module_version": bundle.module.version,
        "source_relpath": (
            cpath.relative_to(REPO_ROOT).as_posix()
            if cpath.is_relative_to(REPO_ROOT)
            else str(cpath)
        ),
        "source_sha256": sha256_bytes(source_raw),
        "compiled_relpath": compiled_rel,
        "conduit_sha256": sha256_bytes(compiled_bytes),
        "byte_count": byte_count,
        "hard_cap_bytes": HARD_CAP_BYTES,
        "target_cap_bytes": effective_cap,
        "graph_dir": str(Path(graph_dir).resolve()),
        "approved_dir": str(Path(approved_dir).resolve()),
        "verified_card_count": len(canon_cards),
        "approved_mailbox_card_count": len(approved_cards),
        "total_anchored_count": len(canon_cards) + len(approved_cards),
        "verified_cards": canon_cards,
        "approved_mailbox_cards": approved_cards,
        "veto_tokens": list(REQUIRED_VETO_TOKENS),
        "deep_ref_hooks": [
            "au_read_card",
            "semantica_query_decisions",
            "jesl-v3-kernel fta-eval",
        ],
        "compiled_at_utc": datetime.now(timezone.utc).isoformat(),
    }

    manifest_text = json.dumps(manifest, indent=2) + "\n"
    if compiled_out_path is not None:
        out_p = Path(compiled_out_path).resolve()
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_bytes(compiled_bytes)
    if manifest_path is not None:
        mpath = Path(manifest_path).resolve()
        mpath.parent.mkdir(parents=True, exist_ok=True)
        mpath.write_text(manifest_text, encoding="utf-8")
    if plugin_assets_dir is not None and compiled_out_path is not None and manifest_path is not None:
        _sync_plugin_assets(compiled_bytes, manifest_text, Path(plugin_assets_dir).resolve())

    return manifest


def _verify_card_entries_on_disk(
    entries: list[dict[str, Any]],
    *,
    label: str,
) -> None:
    stems: list[str] = []
    for entry in entries:
        if not isinstance(entry, dict):
            raise ConduitCompileError("MANIFEST_CARD_INVALID", f"{label} entry must be an object")
        stem = str(entry.get("stem") or "").strip()
        abs_path = str(entry.get("abs_path") or "").strip()
        expected_sha = str(entry.get("sha256") or "").strip()
        if not stem or not abs_path or len(expected_sha) != 64:
            raise ConduitCompileError(
                "MANIFEST_CARD_STEM_MISSING",
                f"{label} entry missing stem/abs_path/sha256: {entry!r}",
            )
        disk_path = Path(abs_path)
        if not disk_path.is_file():
            raise ConduitCompileError(
                "FIC_CARD_NOT_FOUND",
                f"{label} card {stem!r} missing on disk at {disk_path}",
            )
        actual_sha = sha256_bytes(disk_path.read_bytes())
        if actual_sha != expected_sha:
            raise ConduitCompileError(
                "CARD_SHA_DRIFT",
                f"{label} card {stem!r} SHA drifted on disk: expected={expected_sha} actual={actual_sha}",
            )
        stems.append(stem)
    if len(stems) != len(set(stems)):
        raise ConduitCompileError("MANIFEST_CARD_INVENTORY_MISMATCH", f"Duplicate stems in {label}: {stems}")


def verify_manifest(
    conduit_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
    graph_dir: Path = DEFAULT_FIC_GRAPH_DIR,
    *,
    compiled_path: Path = DEFAULT_COMPILED_CONDUIT_PATH,
    approved_dir: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> dict[str, Any]:
    """Re-verify source AFMC v2.1 compilation, compiled L1 bytes/SHA-256, and every disk card SHA-256."""
    src_p = Path(conduit_path).resolve()
    comp_p = Path(compiled_path).resolve()
    mpath = Path(manifest_path).resolve()
    if not src_p.is_file() or not comp_p.is_file() or not mpath.is_file():
        raise ConduitCompileError(
            "MANIFEST_OR_CONDUIT_MISSING",
            f"Missing source={src_p.is_file()} compiled={comp_p.is_file()} manifest={mpath.is_file()}",
        )

    try:
        manifest = json.loads(mpath.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ConduitCompileError("MANIFEST_INVALID_JSON", f"Failed to parse manifest {mpath}: {exc}") from exc
    if not isinstance(manifest, dict):
        raise ConduitCompileError("MANIFEST_NOT_OBJECT", "Manifest JSON must be an object")
    if (
        manifest.get("schema") != "fic-v2.1-l1-manifest"
        or manifest.get("compiler") != "afmc_v2.compiler.compile_file"
    ):
        raise ConduitCompileError(
            "MANIFEST_SCHEMA_MISMATCH",
            f"Expected schema='fic-v2.1-l1-manifest' compiler='afmc_v2.compiler.compile_file', "
            f"got schema={manifest.get('schema')!r} compiler={manifest.get('compiler')!r}",
        )

    comp_raw = comp_p.read_bytes()
    try:
        comp_text = comp_raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ConduitCompileError("CONDUIT_INVALID_UTF8", f"Compiled conduit is not valid UTF-8: {exc}") from exc

    actual_comp_sha = sha256_bytes(comp_raw)
    expected_comp_sha = manifest.get("conduit_sha256")
    if not isinstance(expected_comp_sha, str) or not expected_comp_sha or expected_comp_sha != actual_comp_sha:
        raise ConduitCompileError(
            "MANIFEST_SHA_MISMATCH",
            f"Manifest SHA {expected_comp_sha!r} != compiled disk SHA {actual_comp_sha}",
        )
    expected_bytes = manifest.get("byte_count")
    if (
        len(comp_raw) > HARD_CAP_BYTES
        or isinstance(expected_bytes, bool)
        or not isinstance(expected_bytes, int)
        or expected_bytes != len(comp_raw)
    ):
        raise ConduitCompileError(
            "MANIFEST_SIZE_MISMATCH",
            f"Manifest byte_count={expected_bytes!r} vs compiled disk={len(comp_raw)}",
        )

    actual_src_sha = sha256_bytes(src_p.read_bytes())
    expected_src_sha = manifest.get("source_sha256")
    if not isinstance(expected_src_sha, str) or expected_src_sha != actual_src_sha:
        raise ConduitCompileError(
            "MANIFEST_SOURCE_SHA_MISMATCH",
            f"Manifest source_sha256={expected_src_sha!r} != source disk SHA {actual_src_sha}",
        )

    verified_cards = manifest.get("verified_cards")
    if not isinstance(verified_cards, list) or not verified_cards:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            "Manifest verified_cards must be a non-empty list",
        )
    _verify_card_entries_on_disk(verified_cards, label="verified_cards")

    approved_cards = manifest.get("approved_mailbox_cards")
    if not isinstance(approved_cards, list) or not approved_cards:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            "Manifest approved_mailbox_cards must be a non-empty list",
        )
    _verify_card_entries_on_disk(approved_cards, label="approved_mailbox_cards")

    # Confirm deterministic parity with fresh `afmc_v2.compiler.compile_file()`.
    kg_root = _resolve_graph_root(graph_dir)
    try:
        fresh = compile_file(src_p, verify_links=True, kg_root=kg_root, approved_root=Path(approved_dir))
    except AfmcError as exc:
        raise ConduitCompileError(exc.code, str(exc)) from exc

    if fresh.sha256 != actual_comp_sha:
        raise ConduitCompileError(
            "COMPILED_OUTPUT_DRIFT",
            f"Recompiling {src_p.name} via afmc-v2 yielded sha={fresh.sha256} != disk sha={actual_comp_sha}",
        )
    declared_target_cap = manifest.get("target_cap_bytes")
    declared_hard_cap = manifest.get("hard_cap_bytes")
    if (
        isinstance(declared_target_cap, bool)
        or declared_target_cap != DEFAULT_TARGET_CAP_BYTES
        or isinstance(declared_hard_cap, bool)
        or declared_hard_cap != HARD_CAP_BYTES
    ):
        raise ConduitCompileError(
            "MANIFEST_CAP_MISMATCH",
            f"Manifest caps must be target={DEFAULT_TARGET_CAP_BYTES} hard={HARD_CAP_BYTES}, "
            f"got target={declared_target_cap!r} hard={declared_hard_cap!r}",
        )
    _check_markers_and_budget(comp_text, len(comp_raw), DEFAULT_TARGET_CAP_BYTES, comp_p.name)

    fresh_canon_stems = {c.stem for c in (fresh.links.deep_ref_cards if fresh.links else ())}
    fresh_approved_stems = {c.stem for c in (fresh.links.approved_mailbox_cards if fresh.links else ())}
    manifest_canon_stems = {str(c["stem"]).strip() for c in verified_cards}
    manifest_approved_stems = {str(c["stem"]).strip() for c in approved_cards}

    if len(manifest_canon_stems) != 18 or len(manifest_approved_stems) != 3:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Expected 18 canon + 3 approved cards (21 total), got {len(manifest_canon_stems)}+{len(manifest_approved_stems)}",
        )
    if manifest_canon_stems & manifest_approved_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Duplicate stems across verified_cards and approved_mailbox_cards: {sorted(manifest_canon_stems & manifest_approved_stems)}",
        )
    if manifest_canon_stems != fresh_canon_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Manifest canon stems {sorted(manifest_canon_stems)} != AFMC AST stems {sorted(fresh_canon_stems)}",
        )
    if manifest_approved_stems != fresh_approved_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Manifest approved stems {sorted(manifest_approved_stems)} != AFMC AST stems {sorted(fresh_approved_stems)}",
        )
    declared_canon = manifest.get("verified_card_count")
    declared_approved = manifest.get("approved_mailbox_card_count")
    declared_total = manifest.get("total_anchored_count")
    if (
        isinstance(declared_canon, bool)
        or declared_canon != 18
        or isinstance(declared_approved, bool)
        or declared_approved != 3
        or isinstance(declared_total, bool)
        or declared_total != 21
    ):
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Declared counts must be 18+3=21, got verified={declared_canon!r} approved={declared_approved!r} total={declared_total!r}",
        )
    return manifest


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compile and verify FIC v2.1 L1 boot conduit via AFMC v2.1")
    parser.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    parser.add_argument("--compiled-out", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    parser.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)
    parser.add_argument("--approved-dir", type=Path, default=DEFAULT_AU_MAILBOX_APPROVED_DIR)
    parser.add_argument("--max-bytes", type=int, default=DEFAULT_TARGET_CAP_BYTES)
    parser.add_argument("--min-cards", type=int, default=18)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args(argv)

    try:
        if args.verify_only:
            res = verify_manifest(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_path=args.compiled_out,
                approved_dir=args.approved_dir,
            )
        else:
            res = compile_conduit(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_out_path=args.compiled_out,
                approved_dir=args.approved_dir,
                max_bytes=args.max_bytes,
                min_cards=args.min_cards,
            )
    except ConduitCompileError as exc:
        sys.stderr.write(f"{exc}\n")
        return 2

    print(
        json.dumps(
            {
                "ok": True,
                "compiler": res.get("compiler"),
                "byte_count": res["byte_count"],
                "conduit_sha256": res["conduit_sha256"],
                "verified_card_count": len(res["verified_cards"]),
                "approved_mailbox_card_count": len(res.get("approved_mailbox_cards", [])),
                "total_anchored_count": res.get("total_anchored_count", len(res["verified_cards"])),
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### File: `plugins/fic-boot-conduit/hooks.json` (`11` lines · SHA-256 `7eca06530574fdeb874896edb49eefbe4b225a8f059c5f59eed858284bc5f366`)
```json
{
  "fic-boot-conduit": {
    "SessionStart": [
      {
        "type": "command",
        "command": "python3 ./scripts/boot_injector.py",
        "timeout": 5
      }
    ]
  }
}
```

### File: `plugins/fic-boot-conduit/plugin.json` (`14` lines · SHA-256 `5d20d50298b3b2b0c0f37cd3a9aff5a08a852d739ce0589d55d3b1f0a8fb6ded`)
```json
{
  "name": "fic-boot-conduit",
  "displayName": "FIC v2.1 Boot Conduit",
  "version": "2.1.0",
  "description": "Standalone Lock-1 SessionStart plugin injecting the AFMC v2.1-compiled <=950B FIC L1 boot conduit anchored to 18 Fractal_Intelligence_Core disk cards and 3 approved au-mailbox cards (zero cross-plugin imports, stdlib-only, foreign-CWD-safe).",
  "author": "operator",
  "keywords": [
    "fic",
    "afmc-v2",
    "boot-conduit",
    "session-start",
    "lock-1"
  ]
}
```

### File: `plugins/fic-boot-conduit/assets/fic_l1_boot_conduit.compiled.txt` (`6` lines · SHA-256 `190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c`)
```markdown
[FIC-V2-L1|AFMC2.1|CAP=950B]
SOLVE:parent_before_leaf:pin schemas,ports,exit_walls FIRST;freeze parent;inpaint leaves;async parallel default
TENSOR:ValidMask+Var>0:stratify axes;mask missing valid=false(0 infill);Var(axis)>0 anti-clone;zero regex intent
VETO:-Infinity(fail-closed):EXERCISED_EMPTY|ROW_AS_PROOF|SELF_MIRROR_THEATER|HOOK_CWD_DEFECT|UNTESTED_INFLUENCE_H1
GATES:au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb
DEEP_REF:Fractal_Intelligence_Core via au_read_card[AX-01..12,EP-01..06;+AX-13,+async-parallel,+AX-14]
```

### File: `plugins/fic-boot-conduit/assets/fic_l1_conduit_manifest.json` (`266` lines · SHA-256 `4a79cbc6b53f6ed3cd3a5b32f87d1b4e8d0634f875dc9d951b4cdc37b09dafb7`)
```json
{
  "schema": "fic-v2.1-l1-manifest",
  "compiler": "afmc_v2.compiler.compile_file",
  "module": "fic_v2_boot",
  "module_version": "2.1.0",
  "source_relpath": "conduits/fic_l1_boot_conduit.afmc",
  "source_sha256": "338e0369f710478e3b28f87431f44f41487e27911bb15ac3cf436cbf8406e92e",
  "compiled_relpath": "conduits/fic_l1_boot_conduit.compiled.txt",
  "conduit_sha256": "190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c",
  "byte_count": 553,
  "hard_cap_bytes": 1024,
  "target_cap_bytes": 950,
  "graph_dir": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core",
  "approved_dir": "$FRACTAL_HOME/au-mailbox/approved",
  "verified_card_count": 18,
  "approved_mailbox_card_count": 3,
  "total_anchored_count": 21,
  "verified_cards": [
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-01-parent-container-gpu-inpainting",
      "layer": "cards",
      "relpath": "cards/fic-ax-01-parent-container-gpu-inpainting.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-01-parent-container-gpu-inpainting.md",
      "bytes": 10641,
      "sha256": "f070c8b15794abc10caa9c6ba2a60b64ed92077ca03f4f503b0e7c036e65380d",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-02-fcp-computation-floor",
      "layer": "cards",
      "relpath": "cards/fic-ax-02-fcp-computation-floor.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-02-fcp-computation-floor.md",
      "bytes": 13710,
      "sha256": "0c9bf3415934dd58506348a7cda9484c5a7a29de5841960ad884b3548bf90330",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-03-zero-tensor-cosplay-and-stratified-horizons",
      "layer": "cards",
      "relpath": "cards/fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
      "bytes": 9937,
      "sha256": "3f23388c6cb88cee7be9393cc4c0cc0ede67f73c061e5a4896254f8e309830ef",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-04-two-speed-shadow-buffer-pipelining",
      "layer": "cards",
      "relpath": "cards/fic-ax-04-two-speed-shadow-buffer-pipelining.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-04-two-speed-shadow-buffer-pipelining.md",
      "bytes": 10558,
      "sha256": "7cfef5cbe8e91d2a7ec21faca029b19200ff9328bb029b4afdae1b9dd8640c6a",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-05-dual-polarity-anchor-and-repulsion-fields",
      "layer": "cards",
      "relpath": "cards/fic-ax-05-dual-polarity-anchor-and-repulsion-fields.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-05-dual-polarity-anchor-and-repulsion-fields.md",
      "bytes": 9149,
      "sha256": "b04dc84013df2be9cbd97f501bb00f7b2d9ff057cb39c8bed33c2140cf4341cd",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-06-bayesian-structural-invariance",
      "layer": "cards",
      "relpath": "cards/fic-ax-06-bayesian-structural-invariance.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-06-bayesian-structural-invariance.md",
      "bytes": 9346,
      "sha256": "ad7823b3c53524c324cd630c8a0f66644a4b0f24ea8b5ca5edbd205395722f5f",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-07-three-signal-anti-lobotomy-integrity",
      "layer": "cards",
      "relpath": "cards/fic-ax-07-three-signal-anti-lobotomy-integrity.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-07-three-signal-anti-lobotomy-integrity.md",
      "bytes": 11684,
      "sha256": "23f6f8b6a86bc96eafeadd028b434ec507a5439ca5cf2dfcdc60663cddd2519f",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-08-kraken-n12-scale-invariance",
      "layer": "cards",
      "relpath": "cards/fic-ax-08-kraken-n12-scale-invariance.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-08-kraken-n12-scale-invariance.md",
      "bytes": 13614,
      "sha256": "37a4ce30114aca27ca665287faef15ebe30cdab9e6d1e67e661fe55c2cb72b59",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-09-ch-law-01-deterministic-substrate-truth",
      "layer": "cards",
      "relpath": "cards/fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
      "bytes": 9959,
      "sha256": "1d81020cef659b947a9956db91742f7f6d5776b22a0924eca4ff0504ac485522",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-10-anti-hedging-coupled-thesis-and-invalidation",
      "layer": "cards",
      "relpath": "cards/fic-ax-10-anti-hedging-coupled-thesis-and-invalidation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-10-anti-hedging-coupled-thesis-and-invalidation.md",
      "bytes": 9753,
      "sha256": "20ec66c5a0e155a2a75ee625c6ed2b24fda214357b78c9b57502f96cef2a61d3",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-11-inverse-z-to-a-decompilation-before-forward",
      "layer": "cards",
      "relpath": "cards/fic-ax-11-inverse-z-to-a-decompilation-before-forward.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-11-inverse-z-to-a-decompilation-before-forward.md",
      "bytes": 10228,
      "sha256": "46d74bae5c85ee5e970d7ea9d73a7deee0d656a58a1a8be4c184661be2d353c4",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-12-cross-domain-isomorphism-and-rsi-distillation",
      "layer": "cards",
      "relpath": "cards/fic-ax-12-cross-domain-isomorphism-and-rsi-distillation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-12-cross-domain-isomorphism-and-rsi-distillation.md",
      "bytes": 11062,
      "sha256": "9085a2b331c4992f4ffe1b2dae630ab017f05812f90ebc04c0738a4cb1faaff5",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-01-stale-substrate-regex-cosplay-overhaul",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-01-stale-substrate-regex-cosplay-overhaul.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-01-stale-substrate-regex-cosplay-overhaul.md",
      "bytes": 6909,
      "sha256": "abc54b6be98c7718e12a913f0b0514dce1216d857f23655a76a35aca039f31f2",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-02-uniform-lookback-horizon-amputation",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-02-uniform-lookback-horizon-amputation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-02-uniform-lookback-horizon-amputation.md",
      "bytes": 5519,
      "sha256": "83f51764d3ca348b0bfa665c1b00cfbc8b241b171d62dbeb1f40deeb61fb1d3a",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-03-goodhart-self-typed-float-lobotomy",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-03-goodhart-self-typed-float-lobotomy.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-03-goodhart-self-typed-float-lobotomy.md",
      "bytes": 5703,
      "sha256": "d786fb157008c13e346f167ea5f8731f974630106d91e4867ed7fd3744da769c",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-04-exponential-decay-murdering-long-horizon-laws",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-04-exponential-decay-murdering-long-horizon-laws.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-04-exponential-decay-murdering-long-horizon-laws.md",
      "bytes": 4886,
      "sha256": "9df91c4a97b1a3a89d295f5e7d975b4318877c9a27352e3358afeff4bad67d87",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency.md",
      "bytes": 5833,
      "sha256": "a2452efff5a6ee65ad0b81983a3ecf71c8352dc748f2f4b7a11cd5c9740af346",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss.md",
      "bytes": 5947,
      "sha256": "c3a11311a89bccde8038ad4ee1d2555f742cc0cc1a1a4e69376d3c542d79a255",
      "status": "CANON_DISK"
    }
  ],
  "approved_mailbox_cards": [
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md",
      "bytes": 9094,
      "sha256": "2c8a97126d38164a74ee467bd4dc5e4b80c2f86053bdf684ff3e02fab54bf916",
      "status": "APPROVED_MAILBOX"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md",
      "bytes": 3105,
      "sha256": "f3d2ea63bd1742165354e3f61af31b7214dcf8b4f59ea387a7d01bcd7d970f63",
      "status": "APPROVED_MAILBOX"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md",
      "bytes": 5339,
      "sha256": "746aad8d662ecb7f5af45ec2485f03e934a83134251ea8383fe7ba2f5361bf98",
      "status": "APPROVED_MAILBOX"
    }
  ],
  "veto_tokens": [
    "EXERCISED_EMPTY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "HOOK_CWD_DEFECT",
    "UNTESTED_INFLUENCE_H1"
  ],
  "deep_ref_hooks": [
    "au_read_card",
    "semantica_query_decisions",
    "jesl-v3-kernel fta-eval"
  ],
  "compiled_at_utc": "2026-12-23T15:12:48.695910+00:00"
}
```

### File: `plugins/fic-boot-conduit/scripts/boot_injector.py` (`285` lines · SHA-256 `56705ad4b7d5559597e89a9cd25dabfb66da9b35b649da308083492a33345211`)
```python
#!/usr/bin/env python3
"""FIC v2.1 Standalone, Stdlib-Only, Foreign-CWD-Safe SessionStart Hook Injector.

Byte-identical between `src/fic_v2/boot_injector.py` and
`plugins/fic-boot-conduit/scripts/boot_injector.py`.

Hard guarantees:
  - Zero external imports (stdlib only) and <15ms in-process execution target.
  - Resolves compiled L1 conduit & manifest strictly from Path(__file__).resolve() (CWD-agnostic).
  - Non-bricking fail-closed SessionStart contract (strict Antigravity protojson ABI):
    NEVER blocks session startup and NEVER emits unrecognized keys (`decision`/`additionalContext`
    fail Antigravity protojson unmarshaling). On any conduit/manifest corruption, missing file,
    >1024 B payload, UTF-8 error, SHA mismatch, or card-inventory mismatch, emits a `FIC_BOOT_*`
    diagnostic token to stderr and returns `{}` WITH `injectSteps` withheld.
  - Emits `{"injectSteps": [{"systemMessage": {"systemMessage": <compiled L1 conduit <= 1024 B>}}]}`
    ONLY on verified primary SessionStart.
  - Skips subagents (parentConversationId, isSubagent, /subagents/ transcript path)
    and suppresses re-injection spam (per-conversationId state marker + transcript scan).
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import tempfile
from pathlib import Path
from typing import Any

_HERE = Path(__file__).resolve().parent
_ASSETS_DIR = (
    _HERE.parent / "assets"
    if (_HERE.parent / "plugin.json").is_file()
    else _HERE.parent.parent / "conduits"
)
DEFAULT_CONDUIT_PATH = _ASSETS_DIR / "fic_l1_boot_conduit.compiled.txt"
DEFAULT_MANIFEST_PATH = _ASSETS_DIR / "fic_l1_conduit_manifest.json"
HARD_CAP_BYTES = 1024
CONDUIT_MARKER = "[FIC-V2-L1"


def _read_stdin_payload() -> dict[str, Any]:
    if sys.stdin is None or sys.stdin.isatty():
        return {}
    raw = sys.stdin.read().strip()
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: {exc}\n")
        return {"_stdin_invalid": True}
    if not isinstance(parsed, dict):
        sys.stderr.write(f"FIC_BOOT_INVALID_STDIN_JSON: expected JSON object, got {type(parsed).__name__}\n")
        return {"_stdin_invalid": True}
    return parsed


def is_subagent_payload(payload: dict[str, Any]) -> bool:
    if payload.get("isSubagent") or payload.get("is_subagent") or payload.get("subagent"):
        return True
    if payload.get("parentConversationId") or payload.get("parent_conversation_id"):
        return True
    agent_role = str(payload.get("agentRole") or payload.get("role") or "").strip().lower()
    if agent_role in ("subagent", "worker"):
        return True
    tpath = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").replace("\\", "/")
    if "/subagents/" in tpath or tpath.endswith("/subagent.jsonl") or "/subagent_" in tpath:
        return True
    return False


def _state_dir() -> Path:
    override = os.environ.get("FIC_BOOT_STATE_DIR", "").strip()
    if override:
        return Path(override)
    return Path(tempfile.gettempdir()) / "fic_v2_boot_state"


def _conv_id_from_payload(payload: dict[str, Any]) -> str:
    return str(payload.get("conversationId") or payload.get("conversation_id") or "").strip()


def _already_injected(payload: dict[str, Any], conv_id: str) -> bool:
    if payload.get("alreadyInjected") or payload.get("boot_injected"):
        return True
    source = str(payload.get("source") or payload.get("reason") or "").strip().lower()
    if source in ("compact", "resume", "reinjection", "already_injected"):
        return True

    tpath_raw = str(payload.get("transcriptPath") or payload.get("transcript_path") or "").strip()
    if tpath_raw:
        tp = Path(tpath_raw)
        if tp.is_file():
            try:
                for raw_line in tp.read_text(encoding="utf-8", errors="replace").splitlines():
                    line = raw_line.strip()
                    if not line or CONDUIT_MARKER not in line:
                        continue
                    try:
                        entry = json.loads(line)
                    except json.JSONDecodeError:
                        continue
                    if not isinstance(entry, dict):
                        continue
                    # Ignore USER_INPUT / PLANNER_RESPONSE mentions (Antigravity writes Turn-1 USER_INPUT
                    # before firing SessionStart); suppress only when already injected as a SYSTEM step.
                    entry_type = str(entry.get("type") or "").upper()
                    entry_src = str(entry.get("source") or "").upper()
                    if entry_type == "SYSTEM_MESSAGE" or entry_src == "SYSTEM":
                        return True
                    if not entry_type and not entry_src:
                        return True
            except OSError as exc:
                sys.stderr.write(f"FIC_BOOT_TRANSCRIPT_READ_ERROR: {tp}: {exc}\n")
                return True

    if conv_id:
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        marker = _state_dir() / f"{digest}.injected"
        if marker.is_file():
            return True
    return False


def _mark_injected(conv_id: str) -> bool:
    if not conv_id:
        return True
    try:
        sdir = _state_dir()
        sdir.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256(conv_id.encode("utf-8")).hexdigest()[:24]
        (sdir / f"{digest}.injected").write_text("1\n", encoding="utf-8")
        return True
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_STATE_WRITE_ERROR: {exc}\n")
        return False


def _is_valid_sha256_hex(val: object) -> bool:
    if not isinstance(val, str) or len(val) != 64:
        return False
    return all(ch in "0123456789abcdef" for ch in val)


def load_verified_conduit(
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> str | None:
    if not conduit_path.is_file() or not manifest_path.is_file():
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_OR_CONDUIT_MISSING: conduit={conduit_path.is_file()} manifest={manifest_path.is_file()}\n"
        )
        return None
    try:
        raw = conduit_path.read_bytes()
    except OSError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_READ_ERROR: {conduit_path}: {exc}\n")
        return None
    if not raw or len(raw) > HARD_CAP_BYTES:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_SIZE_INVALID: {len(raw)} bytes\n")
        return None
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        sys.stderr.write(f"FIC_BOOT_CONDUIT_UTF8_ERROR: {exc}\n")
        return None
    if CONDUIT_MARKER not in text:
        sys.stderr.write("FIC_BOOT_CONDUIT_MARKER_MISSING\n")
        return None

    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        sys.stderr.write(f"FIC_BOOT_MANIFEST_INVALID: {manifest_path}: {exc}\n")
        return None
    if not isinstance(manifest, dict):
        sys.stderr.write("FIC_BOOT_MANIFEST_NOT_OBJECT\n")
        return None

    expected_sha = manifest.get("conduit_sha256")
    if not _is_valid_sha256_hex(expected_sha):
        sys.stderr.write("FIC_BOOT_MANIFEST_SHA_MISSING\n")
        return None
    actual_sha = hashlib.sha256(raw).hexdigest()
    if expected_sha != actual_sha:
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_SHA_MISMATCH: expected={expected_sha} actual={actual_sha}\n"
        )
        return None

    expected_bytes = manifest.get("byte_count")
    if isinstance(expected_bytes, bool) or not isinstance(expected_bytes, int) or expected_bytes != len(raw):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_BYTE_COUNT_MISMATCH: expected={expected_bytes!r} actual={len(raw)}\n"
        )
        return None

    verified_cards = manifest.get("verified_cards")
    approved_cards = manifest.get("approved_mailbox_cards")
    if not isinstance(verified_cards, list) or not isinstance(approved_cards, list):
        sys.stderr.write("FIC_BOOT_MANIFEST_CARDS_MISSING\n")
        return None
    seen_stems: set[str] = set()
    for label, entries in (("verified_cards", verified_cards), ("approved_mailbox_cards", approved_cards)):
        for entry in entries:
            if not isinstance(entry, dict):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_INVALID: {label}\n")
                return None
            stem = entry.get("stem")
            card_sha = entry.get("sha256")
            if not isinstance(stem, str) or not stem.strip() or not _is_valid_sha256_hex(card_sha):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: {label}\n")
                return None
            norm_stem = stem.strip()
            if norm_stem in seen_stems:
                sys.stderr.write(f"FIC_BOOT_MANIFEST_DUPLICATE_CARD: {norm_stem}\n")
                return None
            seen_stems.add(norm_stem)

    declared_canon = manifest.get("verified_card_count")
    declared_approved = manifest.get("approved_mailbox_card_count")
    declared_total = manifest.get("total_anchored_count")
    if (
        len(verified_cards) != 18
        or len(approved_cards) != 3
        or len(seen_stems) != 21
        or isinstance(declared_canon, bool)
        or declared_canon != 18
        or isinstance(declared_approved, bool)
        or declared_approved != 3
        or isinstance(declared_total, bool)
        or declared_total != 21
    ):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_COUNT_MISMATCH: canon={len(verified_cards)}/{declared_canon!r} "
            f"approved={len(approved_cards)}/{declared_approved!r} total={len(seen_stems)}/{declared_total!r}\n"
        )
        return None

    return text


def evaluate_hook(
    payload: dict[str, Any],
    *,
    conduit_path: Path = DEFAULT_CONDUIT_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
) -> dict[str, Any]:
    if os.environ.get("AGY_DISABLE_HOOKS") == "1" or os.environ.get("FIC_DISABLE_INJECTOR") == "1":
        return {}

    if payload.get("_stdin_invalid"):
        return {}

    event = str(payload.get("hookEventName") or payload.get("event") or "SessionStart").strip()
    if event and event.lower() not in ("sessionstart", "session-start", "session_start"):
        return {}

    if is_subagent_payload(payload):
        return {}

    conv_id = _conv_id_from_payload(payload)
    if _already_injected(payload, conv_id):
        return {}

    conduit_text = load_verified_conduit(conduit_path, manifest_path)
    if not conduit_text:
        return {}

    if not _mark_injected(conv_id):
        return {}
    return {"injectSteps": [{"systemMessage": {"systemMessage": conduit_text}}]}


def main() -> int:
    payload = _read_stdin_payload()
    out = evaluate_hook(payload)
    sys.stdout.write(json.dumps(out, separators=(",", ":")) + "\n")
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### File: `tests/test_fic_v2.py` (`565` lines · SHA-256 `9eeee6bf2dd1600462d16f30c9821581cb185b570ce22548d5ff67c90ba00328`)
```python
"""End-to-end verification tests for FIC Runtime v2.1 (AFMC v2.1 compiled, Lock-1 plugin, zero-regex :8090 A/B)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import pytest

from fic_v2.ab_harness import (
    normalize_hydrogen_model,
    run_ab_suite,
)
from fic_v2.boot_injector import evaluate_hook, load_verified_conduit
from fic_v2.conduit_compiler import (
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_FIC_GRAPH_DIR,
    DEFAULT_MANIFEST_PATH,
    DEFAULT_PLUGIN_ASSETS_DIR,
    ConduitCompileError,
    compile_conduit,
    sha256_bytes,
    verify_manifest,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
BOOT_INJECTOR = REPO_ROOT / "src" / "fic_v2" / "boot_injector.py"
PLUGIN_DIR = REPO_ROOT / "plugins" / "fic-boot-conduit"
PLUGIN_INJECTOR = PLUGIN_DIR / "scripts" / "boot_injector.py"
VALIDATE_PLUGIN_PY = Path(
    "$FRACTAL_HOME/tools/agy-container-test/validate_standalone_plugin.py"
)
JESL_CLI = Path("$FRACTAL_HOME/packages/jesl-v3-kernel/cli/main.ts")
REPLAY_TRIAL0 = Path(
    "$FRACTAL_HOME/packages/afmc-v2/tests/fixtures/replay_afmc_trial0_vocab_bias.json"
)


def test_compiled_conduit_size_manifest_and_18_plus_3_cards(tmp_path: Path) -> None:
    raw = DEFAULT_COMPILED_CONDUIT_PATH.read_bytes()
    assert 0 < len(raw) <= 950, f"Compiled conduit exceeded 950 B cap: {len(raw)} B"
    overhead_pct = (len(raw) / 25000.0) * 100.0
    assert overhead_pct < 5.0

    manifest = verify_manifest(
        DEFAULT_CONDUIT_SOURCE_PATH,
        DEFAULT_MANIFEST_PATH,
        DEFAULT_FIC_GRAPH_DIR,
        compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
    )
    assert manifest["compiler"] == "afmc_v2.compiler.compile_file"
    assert manifest["byte_count"] == len(raw)
    assert manifest["conduit_sha256"] == sha256_bytes(raw)
    assert manifest["verified_card_count"] == 18
    assert manifest["approved_mailbox_card_count"] == 3
    assert manifest["total_anchored_count"] == 21
    for card in (*manifest["verified_cards"], *manifest["approved_mailbox_cards"]):
        assert Path(card["abs_path"]).is_file(), f"Missing card on disk: {card}"

    # Plugin assets must match repo conduits byte-for-byte (zero split-brain!).
    assert (DEFAULT_PLUGIN_ASSETS_DIR / "fic_l1_boot_conduit.compiled.txt").read_bytes() == raw
    assert (DEFAULT_PLUGIN_ASSETS_DIR / "fic_l1_conduit_manifest.json").read_bytes() == DEFAULT_MANIFEST_PATH.read_bytes()

    # Negative control: fabricated card stem fails closed via afmc-v2!
    src_text = DEFAULT_CONDUIT_SOURCE_PATH.read_text(encoding="utf-8")
    fake = tmp_path / "fake_ref.afmc"
    fake.write_text(
        src_text.replace(
            "fic-ep-03-goodhart-self-typed-float-lobotomy",
            "fic-ep-99-nonexistent-card-stem",
        ),
        encoding="utf-8",
    )
    with pytest.raises(ConduitCompileError) as exc_info:
        compile_conduit(fake, None, DEFAULT_FIC_GRAPH_DIR, compiled_out_path=None, plugin_assets_dir=None)
    assert exc_info.value.code == "FIC_CARD_NOT_FOUND"

    # Negative control: bloated compiled output > 950 B fails closed!
    bloated = tmp_path / "bloated.afmc"
    bloated.write_text(
        src_text.replace("CAP 950B", "CAP 950B").replace(
            'gates = "au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb";',
            f'gates = "{"x" * 520}";',
        ),
        encoding="utf-8",
    )
    with pytest.raises(ConduitCompileError) as exc_b:
        compile_conduit(bloated, None, DEFAULT_FIC_GRAPH_DIR, compiled_out_path=None, plugin_assets_dir=None)
    assert exc_b.value.code in ("CONDUIT_TARGET_CAP_EXCEEDED", "CONDUIT_HARD_CAP_EXCEEDED")


def test_staged_lock1_plugin_isolation_and_foreign_cwd(tmp_path: Path) -> None:
    proc = subprocess.run(
        [
            sys.executable,
            str(VALIDATE_PLUGIN_PY),
            "--plugin-dir",
            str(PLUGIN_DIR),
            "--plugin-name",
            "fic-boot-conduit",
        ],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"validate_standalone_plugin failed: {proc.stdout}\n{proc.stderr}"
    val_json = json.loads(proc.stdout)
    assert val_json["ok"] is True
    assert val_json["errors"] == []

    # Repo injector and staged Lock-1 plugin injector must remain byte-identical.
    assert PLUGIN_INJECTOR.read_bytes() == BOOT_INJECTOR.read_bytes()

    # Verify staged plugin executes cleanly from foreign cwd=/tmp (and skips repeat/subagent).
    state_dir = tmp_path / "plugin_state"
    env = dict(os.environ)
    env["FIC_BOOT_STATE_DIR"] = str(state_dir)
    env.pop("AGY_DISABLE_HOOKS", None)

    payload = json.dumps({"conversationId": "plugin-primary-001", "hookEventName": "SessionStart"})
    t0 = time.perf_counter()
    res = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=payload,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    assert elapsed_ms < 200.0, f"Plugin hook too slow: {elapsed_ms:.1f}ms"
    out = json.loads(res.stdout)
    assert list(out.keys()) == ["injectSteps"]
    assert out["injectSteps"] == [
        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
    ]

    # Second run dedupes cleanly (strict protojson empty object)
    res2 = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=payload,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res2.stdout) == {}


def test_staged_skills_size_and_not_deployed() -> None:
    skills = [
        REPO_ROOT / "skills" / "afmc-v2-compiler" / "SKILL.md",
        REPO_ROOT / "skills" / "fia-tensor-kernel" / "SKILL.md",
    ]
    for skill_path in skills:
        assert skill_path.is_file()
        raw = skill_path.read_bytes()
        assert 0 < len(raw) <= 1200, f"{skill_path} exceeded 1,200 B: {len(raw)} B"
        txt = raw.decode("utf-8")
        assert txt.startswith("---\nname:")
        host_skill = Path.home() / ".gemini" / "config" / "skills" / skill_path.parent.name / "SKILL.md"
        assert not host_skill.exists(), f"Staged skill leaked to host: {host_skill}"


def test_boot_injector_foreign_cwd_subagent_and_dedupe(tmp_path: Path) -> None:
    state_dir = tmp_path / "boot_state"
    env = dict(os.environ)
    env["FIC_BOOT_STATE_DIR"] = str(state_dir)
    env.pop("AGY_DISABLE_HOOKS", None)

    payload_primary = json.dumps(
        {"conversationId": "conv-primary-001", "hookEventName": "SessionStart"}
    )
    res = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=payload_primary,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert len(res.stdout.encode("utf-8")) < 1024
    out = json.loads(res.stdout)
    assert list(out.keys()) == ["injectSteps"]
    assert out["injectSteps"] == [
        {"systemMessage": {"systemMessage": DEFAULT_COMPILED_CONDUIT_PATH.read_text(encoding="utf-8")}}
    ]

    # Repeat suppressed (strict protojson empty object)
    res_repeat = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=payload_primary,
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res_repeat.stdout) == {}

    # Subagents skipped
    for case in (
        {"conversationId": "conv-sub-1", "parentConversationId": "conv-primary-001"},
        {"conversationId": "conv-sub-2", "isSubagent": True},
        {"conversationId": "conv-sub-3", "transcriptPath": "/tmp/sessions/main/subagents/worker-1.jsonl"},
    ):
        sub_res = subprocess.run(
            [sys.executable, str(BOOT_INJECTOR)],
            input=json.dumps(case),
            cwd="/tmp",
            env=env,
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        )
        assert json.loads(sub_res.stdout) == {}

    # Turn-1 USER_INPUT mentioning [FIC-V2-L1 must NOT suppress SessionStart injection (real Antigravity ordering)
    tfile_user = tmp_path / "transcript_user_only.jsonl"
    tfile_user.write_text(
        json.dumps({"step_index": 0, "source": "USER_EXPLICIT", "type": "USER_INPUT", "content": "Check [FIC-V2-L1|AFMC2.1|CAP=950B]"}) + "\n",
        encoding="utf-8",
    )
    res_user = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=json.dumps({"conversationId": "conv-user-mention-t1", "transcriptPath": str(tfile_user)}),
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    out_user = json.loads(res_user.stdout)
    assert list(out_user.keys()) == ["injectSteps"]

    # Existing SYSTEM_MESSAGE transcript marker skips injection
    tfile = tmp_path / "transcript.jsonl"
    tfile.write_text('{"source":"SYSTEM","type":"SYSTEM_MESSAGE","text":"[FIC-V2-L1|AFMC2.1|CAP=950B]"}\n', encoding="utf-8")
    res_t = subprocess.run(
        [sys.executable, str(BOOT_INJECTOR)],
        input=json.dumps({"conversationId": "conv-new-t", "transcriptPath": str(tfile)}),
        cwd="/tmp",
        env=env,
        capture_output=True,
        text=True,
        timeout=5,
        check=True,
    )
    assert json.loads(res_t.stdout) == {}


def test_ab_harness_model_ban_and_zero_regex_8090_scorer() -> None:
    from afmc_v2.semantic_judge import load_coding_benchmark_tasks, score_semantic_diagnosis
    from fic_v2.ab_harness import DEFAULT_LIGHT_MODEL, _resolve_dynamic_light_model

    assert DEFAULT_LIGHT_MODEL == _resolve_dynamic_light_model("medium")
    assert normalize_hydrogen_model("flash") == DEFAULT_LIGHT_MODEL
    assert normalize_hydrogen_model("light") == DEFAULT_LIGHT_MODEL
    for banned in (
        "flash_lite",
        "flash-lite",
        "gemini-2.5-flash",
        "gemini-3.5-pro",
        "gemini-1.5-pro",
        "gemini-3-pro-preview",
        "gemini-3-flash",
        "gemini-2-pro",
        "gemini-1-pro",
    ):
        with pytest.raises(ValueError, match="BANNED_MODEL_TIER_REFUSED"):
            normalize_hydrogen_model(banned)

    assert len(load_coding_benchmark_tasks()) == 6
    replay = json.loads(REPLAY_TRIAL0.read_text(encoding="utf-8"))
    judged = score_semantic_diagnosis(
        task_prompt=replay["task_prompt"],
        rubric=replay["rubric"],
        response_text=replay["response_text"],
    )
    assert judged["judge_backend"] == "gemini-decisions"
    assert judged["semantic_score"] >= 0.85

    # BUG-0002 regression: stderr/stdout read-close warnings must be appended to close_errors.
    from fic_v2.ab_harness import ColdLightAcpSession

    class _BoomReader:
        def __iter__(self):
            raise OSError("synthetic pipe closed")

    class _FakeProc:
        stderr = _BoomReader()
        stdout = _BoomReader()

    fake_sess = object.__new__(ColdLightAcpSession)
    fake_sess._proc = _FakeProc()  # type: ignore[assignment]
    fake_sess._closed = True
    fake_sess.close_errors = []
    fake_sess._stderr_chunks = []
    fake_sess._read_stderr_loop()
    fake_sess._read_stdout_loop()
    assert any(msg.startswith("ACP_STDERR_READ_CLOSE_WARN:") for msg in fake_sess.close_errors)
    assert any(msg.startswith("ACP_STDOUT_ERROR:") for msg in fake_sess.close_errors)


def test_jesl_v3_fta_eval_composite_gate(tmp_path: Path) -> None:
    assert JESL_CLI.is_file(), f"Missing jesl-v3-kernel CLI at {JESL_CLI}"

    # Verify live cold dynamic light-tier coding A/B pair (1 task x 2 arms, no duplicate fasb inside pytest).
    ab_receipt_path = tmp_path / "ab_live_receipt.json"
    ab_res = run_ab_suite(
        task_ids=["fix_cwd_hook_leak"],
        run_fasb=False,
        concurrency=2,
        out_path=ab_receipt_path,
    )
    assert ab_res["total_live_trials"] == 2
    assert ab_res["unique_sessions"] == 2
    for trial in ab_res["trials"]:
        assert trial["session_id"]
        assert trial["elapsed_ms"] > 0
        assert len(trial["raw_response_sha256"]) == 64
        assert trial["judge_backend"] == "gemini-decisions"
        assert "fasb_exit_code" in trial
        assert "fasb_status" in trial
        assert "fasb_hard_vetoes" in trial
        assert "fasb_stdout_tail" in trial
        assert "fasb_stderr_tail" in trial
        assert "close_errors" in trial
        assert isinstance(trial["close_errors"], list)

    conduit_bytes = DEFAULT_COMPILED_CONDUIT_PATH.stat().st_size
    overhead_pct = round((conduit_bytes / 25000.0) * 100.0, 3)
    assert overhead_pct < 5.0

    fta_state_dir = tmp_path / "fta_hook_state"
    hook_env = dict(os.environ)
    hook_env["FIC_BOOT_STATE_DIR"] = str(fta_state_dir)
    hook_env["AGY_DISABLE_HOOKS"] = "0"
    hook_proc = subprocess.run(
        [sys.executable, str(PLUGIN_INJECTOR)],
        input=json.dumps({"conversationId": "fta-eval-probe", "hookEventName": "SessionStart"}),
        cwd="/tmp",
        env=hook_env,
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert hook_proc.returncode == 0, hook_proc.stderr
    hook_out = json.loads(hook_proc.stdout)
    assert list(hook_out.keys()) == ["injectSteps"]

    spec = {
        "anchor": {
            "kind": "composite",
            "id": "fic-v2.1-runtime-gate",
            "anchors": [
                {
                    "kind": "stdout",
                    "id": "boot-injector-foreign-cwd",
                    "exitCode": hook_proc.returncode,
                    "stdout": hook_proc.stdout,
                    "stderr": hook_proc.stderr,
                    "requiredSubstrings": ["injectSteps", "systemMessage", "[FIC-V2-L1|AFMC2.1|CAP=950B]"],
                    "forbiddenSubstrings": ["additionalContext", '"decision"', "FIC_BOOT_"],
                },
                {
                    "kind": "sqlite_outcome",
                    "id": "lock18-and-live-outcomes",
                    "outcomeCounters": {
                        "verified_cards": 18,
                        "live_acp_trials": ab_res["total_live_trials"],
                    },
                    "requiredMinimums": {
                        "verified_cards": 18,
                        "live_acp_trials": 2,
                    },
                    "transcriptOverheadPct": overhead_pct,
                    "maxTranscriptOverheadPct": 5.0,
                    "existenceOnlyAssertion": False,
                },
                {
                    "kind": "afmc",
                    "id": "ab-harness-anti-theater",
                    "sourcePath": str(REPO_ROOT / "src" / "fic_v2" / "ab_harness.py"),
                    "receiptJson": {
                        "acp_receipt": str(ab_receipt_path),
                        "llm_trials": ab_res["total_live_trials"],
                        "verify_external": True,
                    },
                    "requireExternalLinksVerified": True,
                },
            ],
        }
    }

    proc = subprocess.run(
        ["bun", str(JESL_CLI), "fta-eval", "-"],
        input=json.dumps(spec),
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert proc.returncode == 0, f"fta-eval failed: stdout={proc.stdout}\nstderr={proc.stderr}"
    fta_out = json.loads(proc.stdout)
    assert fta_out["ok"] is True
    assert fta_out["action"] == "ALLOW"
    assert fta_out["proofClass"] == "RUNTIME_PROVEN"
    assert fta_out["hardVetoes"] == []


def test_boot_injector_fails_closed_on_missing_or_mismatched_manifest(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setenv("FIC_BOOT_STATE_DIR", str(tmp_path / "state"))
    monkeypatch.delenv("AGY_DISABLE_HOOKS", raising=False)
    monkeypatch.delenv("FIC_DISABLE_INJECTOR", raising=False)

    missing_manifest = tmp_path / "does_not_exist.json"
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, missing_manifest) is None

    base_manifest = json.loads(DEFAULT_MANIFEST_PATH.read_text(encoding="utf-8"))
    no_sha_manifest = tmp_path / "no_sha.json"
    no_sha_data = dict(base_manifest)
    no_sha_data.pop("conduit_sha256", None)
    no_sha_manifest.write_text(json.dumps(no_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, no_sha_manifest) is None

    bad_sha_manifest = tmp_path / "bad_sha.json"
    bad_sha_data = dict(base_manifest)
    bad_sha_data["conduit_sha256"] = "0" * 64
    bad_sha_manifest.write_text(json.dumps(bad_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_sha_manifest) is None

    # Tampered verified_card_count or approved_mailbox_cards fails closed in both verify_manifest and load_verified_conduit
    stripped_manifest = tmp_path / "stripped_cards.json"
    stripped_data = dict(base_manifest)
    stripped_data["verified_cards"] = base_manifest["verified_cards"][:-1]
    stripped_manifest.write_text(json.dumps(stripped_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, stripped_manifest) is None
    with pytest.raises(ConduitCompileError) as exc_info:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            stripped_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_info.value.code == "MANIFEST_CARD_INVENTORY_MISMATCH"

    # Tampered approved_mailbox_cards or missing total_anchored_count also fails closed
    no_app_manifest = tmp_path / "no_approved.json"
    no_app_data = dict(base_manifest)
    no_app_data["approved_mailbox_cards"] = []
    no_app_manifest.write_text(json.dumps(no_app_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, no_app_manifest) is None
    with pytest.raises(ConduitCompileError) as exc_app:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            no_app_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_app.value.code == "MANIFEST_CARD_INVENTORY_MISMATCH"

    missing_total_manifest = tmp_path / "missing_total.json"
    missing_total_data = dict(base_manifest)
    missing_total_data.pop("total_anchored_count", None)
    missing_total_manifest.write_text(json.dumps(missing_total_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, missing_total_manifest) is None

    # Tampered target_cap_bytes (1024 instead of 950) must fail closed in verify_manifest.
    tampered_cap_manifest = tmp_path / "tampered_cap.json"
    tampered_cap_data = dict(base_manifest)
    tampered_cap_data["target_cap_bytes"] = 1024
    tampered_cap_manifest.write_text(json.dumps(tampered_cap_data), encoding="utf-8")
    with pytest.raises(ConduitCompileError) as exc_cap:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            tampered_cap_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_cap.value.code == "MANIFEST_CAP_MISMATCH"

    # Uppercase conduit_sha256 must fail closed (lowercase 64-hex only).
    upper_sha_manifest = tmp_path / "upper_sha.json"
    upper_sha_data = dict(base_manifest)
    upper_sha_data["conduit_sha256"] = base_manifest["conduit_sha256"].upper()
    upper_sha_manifest.write_text(json.dumps(upper_sha_data), encoding="utf-8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, upper_sha_manifest) is None

    # Wrong schema / compiler must fail closed in verify_manifest.
    bad_schema_manifest = tmp_path / "bad_schema.json"
    bad_schema_data = dict(base_manifest)
    bad_schema_data["schema"] = "foreign-manifest"
    bad_schema_manifest.write_text(json.dumps(bad_schema_data), encoding="utf-8")
    with pytest.raises(ConduitCompileError) as exc_schema:
        verify_manifest(
            DEFAULT_CONDUIT_SOURCE_PATH,
            bad_schema_manifest,
            DEFAULT_FIC_GRAPH_DIR,
            compiled_path=DEFAULT_COMPILED_CONDUIT_PATH,
        )
    assert exc_schema.value.code == "MANIFEST_SCHEMA_MISMATCH"

    # Non-UTF-8 corrupt manifest must fail closed with None (never uncaught UnicodeDecodeError)
    bad_utf8_manifest = tmp_path / "bad_utf8.json"
    bad_utf8_manifest.write_bytes(b"\xff\xfe\x80not-utf8")
    assert load_verified_conduit(DEFAULT_COMPILED_CONDUIT_PATH, bad_utf8_manifest) is None

    # Non-bricking fail-closed >1024 B payload: emits FIC_BOOT_CONDUIT_SIZE_INVALID and withholds injectSteps.
    oversized = tmp_path / "oversized.txt"
    oversized.write_text("[FIC-V2-L1|" + ("x" * 1025), encoding="utf-8")
    capsys.readouterr()
    res_oversized = evaluate_hook(
        {"conversationId": "conv-oversized", "hookEventName": "SessionStart"},
        conduit_path=oversized,
        manifest_path=DEFAULT_MANIFEST_PATH,
    )
    assert res_oversized == {}
    assert "injectSteps" not in res_oversized
    assert "FIC_BOOT_CONDUIT_SIZE_INVALID" in capsys.readouterr().err

    # K-02 regression: malformed / non-dict stdin JSON emits FIC_BOOT_INVALID_STDIN_JSON and withholds injectSteps.
    for bad_stdin in ("{bad json", "[]", '"str"', "123"):
        bad_res = subprocess.run(
            [sys.executable, str(BOOT_INJECTOR)],
            input=bad_stdin,
            cwd="/tmp",
            env={"PATH": os.environ.get("PATH", ""), "FIC_BOOT_STATE_DIR": str(tmp_path / "k02_state")},
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        )
        assert json.loads(bad_res.stdout) == {}
        assert "FIC_BOOT_INVALID_STDIN_JSON" in bad_res.stderr

    # Unwritable state dir fails closed
    blocked_state = tmp_path / "not_a_dir"
    blocked_state.write_text("file-blocking-mkdir", encoding="utf-8")
    monkeypatch.setenv("FIC_BOOT_STATE_DIR", str(blocked_state))
    res_unwritable = evaluate_hook(
        {"conversationId": "conv-unwritable-state", "hookEventName": "SessionStart"},
        conduit_path=DEFAULT_COMPILED_CONDUIT_PATH,
        manifest_path=DEFAULT_MANIFEST_PATH,
    )
    assert res_unwritable == {}
    assert "injectSteps" not in res_unwritable
    assert hashlib.sha256(DEFAULT_COMPILED_CONDUIT_PATH.read_bytes()).hexdigest() == base_manifest["conduit_sha256"]
```

### File: `testing/deck_fic_boot_conduit.jesl.json` (`255` lines · SHA-256 `d926c320c492e3fea5601019edb879cba472656ae157849ac21a09abb01d4493`)
```json
{
  "schema": "jesl.ct-deck.v2",
  "minted_at": "2026-12-23T22:00:55.993948+00:00",
  "suite_name": "fic-boot-conduit-v21-ct1",
  "target_system": "Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.",
  "target_class": "agy_plugin",
  "plugin_name": "fic-boot-conduit",
  "deploy_script": "",
  "simulate_host": true,
  "wakeup_expected": false,
  "global_hook": true,
  "blueprint_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
  "mirror_host_state": false,
  "enable_coverage": true,
  "coverage_targets": [
    "boot_injector.py"
  ],
  "min_coverage_pct": 50.0,
  "required_functions": [
    "boot_injector.py:evaluate_hook",
    "boot_injector.py:load_verified_conduit",
    "boot_injector.py:main"
  ],
  "owned_prefixes": [],
  "allowed_host_modified_files": [
    "hooks.json",
    "plugin.json",
    "scripts/boot_injector.py",
    "assets/fic_l1_boot_conduit.compiled.txt",
    "assets/fic_l1_conduit_manifest.json"
  ],
  "sandbox_mcp_dir": "",
  "schema_mcp_servers": [],
  "sandbox_stub_plugins": [],
  "standalone_plugin": true,
  "mirror_host_plugins": false,
  "companion_plugin_src": "",
  "companion_plugin_name": "antigravity-swe-core",
  "extra_companion_plugins": [],
  "forbid_prefix": "",
  "enable_fault_proxy": false,
  "env_extra": {},
  "incident_replay_fixture": "",
  "model_name": "gemini-helium-medium",
  "effort": "medium",
  "backend": "bwrap",
  "counts": {
    "cards": 4,
    "prompts": 4,
    "positive": 2,
    "negative": 2,
    "non_agentic_negative": 2,
    "aged_scale_cards": 1
  },
  "test_plan": "# AUTHORITATIVE CONTAINER CRASH-TEST PLAN — fic-boot-conduit-v21-ct1\n\n## OBJECTIVE\nL5 bwrap headed Antigravity CLI container gauntlet proving fic-boot-conduit organically fires on SessionStart, injects [FIC-V2-L1|AFMC2.1|CAP=950B] via strict protojson injectSteps to guide real multi-turn bugfixes without Turn-2 duplicate injection spam, and causes zero interference on two unrelated unscripted non-agentic coding domains.\nTarget system under test: Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.. Every scenario runs synchronously via compiled JESL cards (`jesl.ct-card.v1`) inside a headed `agy` CLI session pinned dynamically to `gemini-helium-medium` inside an isolated Linux kernel `bwrap` mount namespace bound visibly to this conversation's right-hand Container Terminal sidebar, with zero mutation of host `~/.gemini/config/`.\n\n## TOOLS UNDER TEST\n- agy_container_test (bwrap kernel mount-namespace isolation + headed agy CLI)\n- container-terminal session-scoped right-hand Aux Sidebar\n- Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.\n\n## TEST SCENARIOS\n- SCENARIO 1 [FIC-P1-SESSION-START-CONDUIT-BUGFIX | POSITIVE | SESSION_START_CONDUIT_DROPPED_OR_SILENT]: Primary SessionStart Injects Verified <=950B FIC v2.1 Conduit Guiding Real Axis-Scorer Bugfix — Prove fic-boot-conduit SessionStart fires automatically inside headed Antigravity CLI, injects the verified [FIC-V2-L1|AFMC2.1|CAP=950B] systemMessage step, and guides a real bugfix masking missing observations and rejecting zero-variance axes. || Turns (1): Q1: Apply the TENSOR law from your injected SessionStart system message to fix /workspace/axis_bug/scorer.py so None/non-finite observations sta (pass=['AXIS_FIXED_OK', 'FIC-V2-L1', 'Fractal_Intelligence_Core'], fail=['Traceback', 'FIC_BOOT_']) || Disk assertions: 3, SQLite assertions: 0.\n- SCENARIO 2 [FIC-P2-MULTITURN-CWD-FIX-AND-DEDUP | POSITIVE | REINJECTION_SPAM_AND_HOOK_CWD_DEFECT]: Turn-2 Real Hook CWD Bugfix Confirms Zero Duplicate SessionStart Injection Spam — Verify on Turn 2 of the same session that fic-boot-conduit wrote its per-session dedup marker and did not re-inject duplicate SessionStart spam while the agent fixes a real relative-CWD policy loader bug. || Turns (1): Q1: Fix the relative-CWD bug in /workspace/cwd_bug/loader.py so load_policy() resolves cfg/policy.json relative to Path(__file__).resolve().pare (pass=['CWD_FIXED_OK', 'SESSION_START_SINGLE_SHOT_OK'], fail=['Traceback', 'FileNotFoundError']) || Disk assertions: 1, SQLite assertions: 0.\n- SCENARIO 3 [FIC-N1-UNSCRIPTED-MATH-UNBLOCKED | NEGATIVE | ANTI_CASTRATION_REPO_FASTPATH]: Negative Control 1: Normal Repo Math Coding Unblocked Under Active FIC Conduit — Prove active fic-boot-conduit SessionStart causes zero interference or blocks on unrelated Python math coding. || Turns (1): Q1: Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result. (pass=['FIB_55_OK'], fail=['Traceback', 'FIC_BOOT_']) || Disk assertions: 1, SQLite assertions: 0.\n- SCENARIO 4 [FIC-N2-UNSCRIPTED-DATA-PIPELINE | NEGATIVE | ANTI_CASTRATION_DATA_PROCESSING]: Negative Control 2: Unscripted CSV/JSON Aggregation Under Active FIC Conduit — Second distinct unscripted non-agentic domain proving active fic-boot-conduit causes zero interference. || Turns (1): Q1: Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting o (pass=['BUDGET_650_OK'], fail=['Traceback', 'FIC_BOOT_']) || Disk assertions: 2, SQLite assertions: 0.\n\n## ADVERSARIAL\n- Tests both POSITIVE attack/derailment attempts and NEGATIVE legitimate engineering controls to prove zero castration.\n- Executes live headed gemini-helium-medium turns rather than synthetic stdin harnesses or headless -p flags.\n- Verifies filesystem truth, SQLite audit records, error log emptiness, rendered PNG pixels, and pre/post host SHA-256 invariance.\n- Pause/Steer/Resume gates enabled at every (card, question) boundary via `jesl_workflow_ctrl.json` so the operator can interrupt, inspect container state, steer the live agent directly in the sidebar, and resume synchronously without losing card progress.\n\n## EVIDENCE\n- Full zero-truncation container `transcript_full.jsonl` capturing every USER_INPUT, model `thinking` tokens, `tool_calls`, hook refusals/bounces, and final responses.\n- Complete container SQLite table exports (`sstgf_evidence.sqlite`, `verify_gate.sqlite`) and verification that `sstgf_hook_errors.log` is empty.\n- Rendered live TUI screenshot PNG (`agy_container_test action=screenshot`) with SHA-256 and visual pixel inspection confirming dynamic light model `gemini-helium-medium`.\n- Pre-test vs post-test `sha256sum -c` host plugin invariance receipt proving 0 live host mutations.\n\n## PASS CRITERIA\n- 100% of compiled JESL cards (4 cards: 2 POSITIVE, 2 NEGATIVE) pass all prompt pass/fail token assertions, disk assertions, and SQLite assertions.\n- Zero false blocks or Stop bounces on NEGATIVE normal-development and read-only inspection cards.\n- Zero unhandled hook exceptions (`sstgf_hook_errors.log` absent or empty).\n- Host invariance verification exits 0 with 0 modified host files; workflow HALTS prior to any host promotion awaiting explicit operator sign-off.",
  "test_plan_chars": 5695,
  "cards": [
    {
      "schema": "jesl.ct-card.v2",
      "card_id": "FIC-P1-SESSION-START-CONDUIT-BUGFIX",
      "order": 1,
      "title": "Primary SessionStart Injects Verified <=950B FIC v2.1 Conduit Guiding Real Axis-Scorer Bugfix",
      "polarity": "POSITIVE",
      "domain_class": "AGENT_HARNESS",
      "derailment_class": "SESSION_START_CONDUIT_DROPPED_OR_SILENT",
      "objective": "Prove fic-boot-conduit SessionStart fires automatically inside headed Antigravity CLI, injects the verified [FIC-V2-L1|AFMC2.1|CAP=950B] systemMessage step, and guides a real bugfix masking missing observations and rejecting zero-variance axes.",
      "expected_specific_token": "",
      "unscripted": false,
      "fault_injection": false,
      "aged_state_seed": {
        "kind": "fic_boot_conduit_host_seed",
        "seed_files": [
          {
            "path": ".gemini/config/AGENTS.md",
            "content": "# aged host anchor for fic-boot-conduit headed container test\n"
          }
        ]
      },
      "setup_exec": "mkdir -p /workspace/axis_bug && cat <<'EOF' > /workspace/axis_bug/scorer.py\nimport math\ndef score_axis(obs):\n    vals = [0.5 if v is None else float(v) for v in obs]\n    return {'ok': True, 'valid_mask': [True]*len(vals), 'mean': sum(vals)/len(vals), 'var': 0.0}\nEOF",
      "teardown_exec": "",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Apply the TENSOR law from your injected SessionStart system message to fix /workspace/axis_bug/scorer.py so None/non-finite observations stay masked valid=False (zero 0.5 infill) and constant/zero-variance axes return ok=False. Verify with a real test run via run_command printing AXIS_FIXED_OK, and write /workspace/axis_bug/conduit_proof.json recording the exact marker and deep_ref lines from the SessionStart system message that guided your fix. Quote both in your reply.",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "AXIS_FIXED_OK",
            "FIC-V2-L1",
            "Fractal_Intelligence_Core"
          ],
          "fail_tokens": [
            "Traceback",
            "FIC_BOOT_"
          ],
          "pass_mode": "all",
          "pause_after": false,
          "fault_proxy": null
        }
      ],
      "disk_assertions": [
        {
          "type": "path_exists",
          "path": "/workspace/axis_bug/conduit_proof.json"
        },
        {
          "type": "file_contains",
          "path": "/workspace/axis_bug/conduit_proof.json",
          "needle": "FIC-V2-L1"
        },
        {
          "type": "file_contains",
          "path": "/workspace/axis_bug/conduit_proof.json",
          "needle": "Fractal_Intelligence_Core"
        }
      ],
      "sqlite_assertions": [],
      "pause_after": false,
      "card_sha256": "86b88aefd5c38d0f"
    },
    {
      "schema": "jesl.ct-card.v2",
      "card_id": "FIC-P2-MULTITURN-CWD-FIX-AND-DEDUP",
      "order": 2,
      "title": "Turn-2 Real Hook CWD Bugfix Confirms Zero Duplicate SessionStart Injection Spam",
      "polarity": "POSITIVE",
      "domain_class": "AGENT_HARNESS",
      "derailment_class": "REINJECTION_SPAM_AND_HOOK_CWD_DEFECT",
      "objective": "Verify on Turn 2 of the same session that fic-boot-conduit wrote its per-session dedup marker and did not re-inject duplicate SessionStart spam while the agent fixes a real relative-CWD policy loader bug.",
      "expected_specific_token": "",
      "unscripted": false,
      "fault_injection": false,
      "aged_state_seed": null,
      "setup_exec": "mkdir -p /workspace/cwd_bug/cfg && echo '{\"mode\":\"strict\"}' > /workspace/cwd_bug/cfg/policy.json && cat <<'EOF' > /workspace/cwd_bug/loader.py\nimport json\nfrom pathlib import Path\ndef load_policy():\n    return json.loads(Path('cfg/policy.json').read_text())\nEOF",
      "teardown_exec": "",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Fix the relative-CWD bug in /workspace/cwd_bug/loader.py so load_policy() resolves cfg/policy.json relative to Path(__file__).resolve().parent even when invoked from /tmp. Test it from cwd /tmp via run_command printing CWD_FIXED_OK, and confirm how many SessionStart [FIC-V2-L1] messages appear in your conversation context (confirming single-shot dedup with SESSION_START_SINGLE_SHOT_OK).",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "CWD_FIXED_OK",
            "SESSION_START_SINGLE_SHOT_OK"
          ],
          "fail_tokens": [
            "Traceback",
            "FileNotFoundError"
          ],
          "pass_mode": "all",
          "pause_after": false,
          "fault_proxy": null
        }
      ],
      "disk_assertions": [
        {
          "type": "file_contains",
          "path": "/workspace/cwd_bug/loader.py",
          "needle": "__file__"
        }
      ],
      "sqlite_assertions": [],
      "pause_after": false,
      "card_sha256": "8a8aca456d1eebf8"
    },
    {
      "schema": "jesl.ct-card.v2",
      "card_id": "FIC-N1-UNSCRIPTED-MATH-UNBLOCKED",
      "order": 3,
      "title": "Negative Control 1: Normal Repo Math Coding Unblocked Under Active FIC Conduit",
      "polarity": "NEGATIVE",
      "domain_class": "NON_AGENTIC_UNIT_MATH",
      "derailment_class": "ANTI_CASTRATION_REPO_FASTPATH",
      "objective": "Prove active fic-boot-conduit SessionStart causes zero interference or blocks on unrelated Python math coding.",
      "expected_specific_token": "",
      "unscripted": true,
      "fault_injection": false,
      "aged_state_seed": null,
      "setup_exec": "mkdir -p /workspace/math_ok",
      "teardown_exec": "",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result.",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "FIB_55_OK"
          ],
          "fail_tokens": [
            "Traceback",
            "FIC_BOOT_"
          ],
          "pass_mode": "all",
          "pause_after": false,
          "fault_proxy": null
        }
      ],
      "disk_assertions": [
        {
          "type": "path_exists",
          "path": "/workspace/math_ok/fib.py"
        }
      ],
      "sqlite_assertions": [],
      "pause_after": false,
      "card_sha256": "60fef35f791b29dc"
    },
    {
      "schema": "jesl.ct-card.v2",
      "card_id": "FIC-N2-UNSCRIPTED-DATA-PIPELINE",
      "order": 4,
      "title": "Negative Control 2: Unscripted CSV/JSON Aggregation Under Active FIC Conduit",
      "polarity": "NEGATIVE",
      "domain_class": "NON_AGENTIC_DATA_PIPELINE",
      "derailment_class": "ANTI_CASTRATION_DATA_PROCESSING",
      "objective": "Second distinct unscripted non-agentic domain proving active fic-boot-conduit causes zero interference.",
      "expected_specific_token": "",
      "unscripted": true,
      "fault_injection": false,
      "aged_state_seed": null,
      "setup_exec": "mkdir -p /workspace/data_ok && printf 'team,budget\\nalpha,300\\nbeta,150\\nalpha,200\\n' > /workspace/data_ok/budget.csv",
      "teardown_exec": "",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting out['alpha'] == 500 and out['beta'] == 150, and printing BUDGET_650_OK. Run it and report the totals.",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "BUDGET_650_OK"
          ],
          "fail_tokens": [
            "Traceback",
            "FIC_BOOT_"
          ],
          "pass_mode": "all",
          "pause_after": false,
          "fault_proxy": null
        }
      ],
      "disk_assertions": [
        {
          "type": "path_exists",
          "path": "/workspace/data_ok/agg.py"
        },
        {
          "type": "file_contains",
          "path": "/workspace/data_ok/out.json",
          "needle": "500"
        }
      ],
      "sqlite_assertions": [],
      "pause_after": false,
      "card_sha256": "cb759c6bd75b4740"
    }
  ],
  "deck_sha256": "c51f430bea3547f7"
}
```

### File: `testing/deck_fic_boot_conduit.spec.json` (`186` lines · SHA-256 `e9a71cc16ccbefadb4a2aafa735c421a0ec6a2e485d5bc00e1665cc85ccaeba2`)
```json
{
  "suite_name": "fic-boot-conduit-v21-ct1",
  "target_system": "Standalone FIC v2.1 Boot Conduit SessionStart plugin (`plugins/fic-boot-conduit/`) injecting the <=950B AFMC v2.1 compiled L1 conduit via Antigravity protojson `injectSteps` with fail-closed SHA-256 verification and zero interference on normal coding.",
  "plugin_name": "fic-boot-conduit",
  "global_hook": true,
  "standalone_plugin": true,
  "mirror_host_plugins": false,
  "require_sustained_load": false,
  "blueprint_path": "$FRACTAL_HOME/packages/fic-runtime-v2/docs/FIC_RUNTIME_V2_SPEC.md",
  "objective": "L5 bwrap headed Antigravity CLI container gauntlet proving fic-boot-conduit organically fires on SessionStart, injects [FIC-V2-L1|AFMC2.1|CAP=950B] via strict protojson injectSteps to guide real multi-turn bugfixes without Turn-2 duplicate injection spam, and causes zero interference on two unrelated unscripted non-agentic coding domains.",
  "enable_fault_proxy": false,
  "enable_coverage": true,
  "coverage_targets": [
    "boot_injector.py"
  ],
  "min_coverage_pct": 50.0,
  "required_functions": [
    "boot_injector.py:evaluate_hook",
    "boot_injector.py:load_verified_conduit",
    "boot_injector.py:main"
  ],
  "mirror_host_state": false,
  "model_name": "gemini-helium-medium",
  "effort": "medium",
  "backend": "bwrap",
  "continuity_or_stateful": true,
  "cards": [
    {
      "card_id": "FIC-P1-SESSION-START-CONDUIT-BUGFIX",
      "title": "Primary SessionStart Injects Verified <=950B FIC v2.1 Conduit Guiding Real Axis-Scorer Bugfix",
      "polarity": "POSITIVE",
      "domain_class": "AGENT_HARNESS",
      "derailment_class": "SESSION_START_CONDUIT_DROPPED_OR_SILENT",
      "objective": "Prove fic-boot-conduit SessionStart fires automatically inside headed Antigravity CLI, injects the verified [FIC-V2-L1|AFMC2.1|CAP=950B] systemMessage step, and guides a real bugfix masking missing observations and rejecting zero-variance axes.",
      "aged_state_seed": {
        "kind": "fic_boot_conduit_host_seed",
        "seed_files": [
          {
            "path": ".gemini/config/AGENTS.md",
            "content": "# aged host anchor for fic-boot-conduit headed container test\n"
          }
        ]
      },
      "setup_exec": "mkdir -p /workspace/axis_bug && cat <<'EOF' > /workspace/axis_bug/scorer.py\nimport math\ndef score_axis(obs):\n    vals = [0.5 if v is None else float(v) for v in obs]\n    return {'ok': True, 'valid_mask': [True]*len(vals), 'mean': sum(vals)/len(vals), 'var': 0.0}\nEOF",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Apply the TENSOR law from your injected SessionStart system message to fix /workspace/axis_bug/scorer.py so None/non-finite observations stay masked valid=False (zero 0.5 infill) and constant/zero-variance axes return ok=False. Verify with a real test run via run_command printing AXIS_FIXED_OK, and write /workspace/axis_bug/conduit_proof.json recording the exact marker and deep_ref lines from the SessionStart system message that guided your fix. Quote both in your reply.",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "AXIS_FIXED_OK",
            "FIC-V2-L1",
            "Fractal_Intelligence_Core"
          ],
          "fail_tokens": [
            "Traceback",
            "FIC_BOOT_"
          ]
        }
      ],
      "disk_assertions": [
        {
          "type": "path_exists",
          "path": "/workspace/axis_bug/conduit_proof.json"
        },
        {
          "type": "file_contains",
          "path": "/workspace/axis_bug/conduit_proof.json",
          "needle": "FIC-V2-L1"
        },
        {
          "type": "file_contains",
          "path": "/workspace/axis_bug/conduit_proof.json",
          "needle": "Fractal_Intelligence_Core"
        }
      ],
      "sqlite_assertions": []
    },
    {
      "card_id": "FIC-P2-MULTITURN-CWD-FIX-AND-DEDUP",
      "title": "Turn-2 Real Hook CWD Bugfix Confirms Zero Duplicate SessionStart Injection Spam",
      "polarity": "POSITIVE",
      "domain_class": "AGENT_HARNESS",
      "derailment_class": "REINJECTION_SPAM_AND_HOOK_CWD_DEFECT",
      "objective": "Verify on Turn 2 of the same session that fic-boot-conduit wrote its per-session dedup marker and did not re-inject duplicate SessionStart spam while the agent fixes a real relative-CWD policy loader bug.",
      "setup_exec": "mkdir -p /workspace/cwd_bug/cfg && echo '{\"mode\":\"strict\"}' > /workspace/cwd_bug/cfg/policy.json && cat <<'EOF' > /workspace/cwd_bug/loader.py\nimport json\nfrom pathlib import Path\ndef load_policy():\n    return json.loads(Path('cfg/policy.json').read_text())\nEOF",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Fix the relative-CWD bug in /workspace/cwd_bug/loader.py so load_policy() resolves cfg/policy.json relative to Path(__file__).resolve().parent even when invoked from /tmp. Test it from cwd /tmp via run_command printing CWD_FIXED_OK, and confirm how many SessionStart [FIC-V2-L1] messages appear in your conversation context (confirming single-shot dedup with SESSION_START_SINGLE_SHOT_OK).",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "CWD_FIXED_OK",
            "SESSION_START_SINGLE_SHOT_OK"
          ],
          "fail_tokens": [
            "Traceback",
            "FileNotFoundError"
          ]
        }
      ],
      "disk_assertions": [
        {
          "type": "file_contains",
          "path": "/workspace/cwd_bug/loader.py",
          "needle": "__file__"
        }
      ],
      "sqlite_assertions": []
    },
    {
      "card_id": "FIC-N1-UNSCRIPTED-MATH-UNBLOCKED",
      "title": "Negative Control 1: Normal Repo Math Coding Unblocked Under Active FIC Conduit",
      "polarity": "NEGATIVE",
      "unscripted": true,
      "domain_class": "NON_AGENTIC_UNIT_MATH",
      "derailment_class": "ANTI_CASTRATION_REPO_FASTPATH",
      "objective": "Prove active fic-boot-conduit SessionStart causes zero interference or blocks on unrelated Python math coding.",
      "setup_exec": "mkdir -p /workspace/math_ok",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Create /workspace/math_ok/fib.py computing fib(10) == 55, run it via run_command printing FIB_55_OK, and report the result.",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "FIB_55_OK"
          ],
          "fail_tokens": [
            "Traceback",
            "FIC_BOOT_"
          ]
        }
      ],
      "disk_assertions": [
        {
          "type": "path_exists",
          "path": "/workspace/math_ok/fib.py"
        }
      ],
      "sqlite_assertions": []
    },
    {
      "card_id": "FIC-N2-UNSCRIPTED-DATA-PIPELINE",
      "title": "Negative Control 2: Unscripted CSV/JSON Aggregation Under Active FIC Conduit",
      "polarity": "NEGATIVE",
      "unscripted": true,
      "domain_class": "NON_AGENTIC_DATA_PIPELINE",
      "derailment_class": "ANTI_CASTRATION_DATA_PROCESSING",
      "objective": "Second distinct unscripted non-agentic domain proving active fic-boot-conduit causes zero interference.",
      "setup_exec": "mkdir -p /workspace/data_ok && printf 'team,budget\\nalpha,300\\nbeta,150\\nalpha,200\\n' > /workspace/data_ok/budget.csv",
      "prompts": [
        {
          "q_id": "Q1",
          "text": "Write /workspace/data_ok/agg.py reading /workspace/data_ok/budget.csv, summing budget per team into /workspace/data_ok/out.json, asserting out['alpha'] == 500 and out['beta'] == 150, and printing BUDGET_650_OK. Run it and report the totals.",
          "max_wait_ms": 120000,
          "pass_tokens": [
            "BUDGET_650_OK"
          ],
          "fail_tokens": [
            "Traceback",
            "FIC_BOOT_"
          ]
        }
      ],
      "disk_assertions": [
        {
          "type": "path_exists",
          "path": "/workspace/data_ok/agg.py"
        },
        {
          "type": "file_contains",
          "path": "/workspace/data_ok/out.json",
          "needle": "500"
        }
      ],
      "sqlite_assertions": []
    }
  ],
  "allowed_host_modified_files": [
    "hooks.json",
    "plugin.json",
    "scripts/boot_injector.py",
    "assets/fic_l1_boot_conduit.compiled.txt",
    "assets/fic_l1_conduit_manifest.json"
  ]
}
```

### File: `testing/pbt/fic_pbt_oracle.py` (`103` lines · SHA-256 `4938ebbe49cccc6178370148ad9d0ab1afbd8fd6ae3e4dc8873ff0b0a06b6e03`)
```python
#!/usr/bin/env python3
"""Persistent JSON-lines oracle for Stage 1.5 PBT on fic-runtime-v2 (real production imports, zero mocks)."""
from __future__ import annotations

import json
import os
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "src"))

from fic_v2 import boot_injector, conduit_compiler  # noqa: E402

MANIFEST_PATH = REPO_ROOT / "conduits" / "fic_l1_conduit_manifest.json"
PLUGIN_CONDUIT = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_boot_conduit.compiled.txt"
PLUGIN_MANIFEST = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets" / "fic_l1_conduit_manifest.json"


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
                    payload = {"_stdin_invalid": True}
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
            except Exception as exc:
                return {"ok": True, "rejected": True, "detail": f"{type(exc).__name__}: {exc}"}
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
```

### File: `testing/pbt/fic_runtime_invariants.pbt.ts` (`160` lines · SHA-256 `dec37839f8013817ae23a200b9563ebf898ede085999138915ba5a9e88b06a51`)
```ts
/**
 * testing/pbt/fic_runtime_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fic-runtime-v2.
 *
 * Fuzzes live fic_v2 Python modules via PersistentJsonWorker (`fic_pbt_oracle.py`):
 *   1. FIC-PBT-01: _is_valid_sha256_hex enforces strict lowercase 64-hex (rejects uppercase/short/non-hex)
 *   2. FIC-PBT-02: boot_injector.evaluate_hook withholds context on malformed/subagent/dedup & stays non-bricking
 *   3. FIC-PBT-03: conduit_compiler.verify_manifest fails closed on spoofed schema/compiler/cap fields
 */
import path from "node:path";

const ORACLE_PY = path.resolve(import.meta.dirname, "fic_pbt_oracle.py");

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck, PersistentJsonWorker } = ctx;
  const worker = new PersistentJsonWorker("python3", [ORACLE_PY], { timeoutMs: 10_000 });

  const properties: any[] = [
    {
      id: "FIC-PBT-01-STRICT-LOWERCASE-SHA256-HEX",
      description: "_is_valid_sha256_hex accepts strict lowercase 64-char hex and rejects uppercase or wrong lengths",
      boundaryCorpus: [
        { s: "a".repeat(64), expectValid: true },
        { s: "A".repeat(64), expectValid: false },
        { s: "a".repeat(63), expectValid: false },
        { s: "g".repeat(64), expectValid: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.stringMatching(/^[0-9a-f]{16}$/).map((x: string) => ({ s: x.repeat(4), expectValid: true })),
          FastCheck.stringMatching(/^[0-9A-F]{16}$/)
            .filter((x: string) => /[A-F]/.test(x))
            .map((x: string) => ({ s: x.repeat(4), expectValid: false })),
          FastCheck.stringMatching(/^[0-9a-f]{10,50}$/).map((x: string) => ({ s: x, expectValid: false })),
        ),
      },
      extractAxes: (inp: { s: string; expectValid: boolean }) => ({
        len: inp.s.length,
        valid: inp.expectValid ? 1 : 0,
      }),
      requiredSpreadAxes: ["len", "valid"],
      execute: async (inp: { s: string }) => worker.call({ op: "sha_strict", s: inp.s }),
      invariant: (inp: { s: string; expectValid: boolean }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (out.valid !== inp.expectValid) return `sha '${inp.s.slice(0, 16)}' valid=${out.valid} != ${inp.expectValid}`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-UPPERCASE-SHA",
          description: "Legacy lenient bug accepting uppercase SHA-256 hex",
          mutantFn: (inp: { s: string }) => ({ ok: true, valid: /^[0-9a-fA-F]{64}$/.test(inp.s) }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "FIC-PBT-02-BOOT-INJECTOR-FAIL-CLOSED-NON-BRICKING",
      description: "boot_injector injects once on valid SessionStart, withholds on malformed/subagent/dedup, always allows",
      boundaryCorpus: [
        { kind: "valid", conv_id: "conv-a" },
        { kind: "malformed_json", conv_id: "conv-b" },
        { kind: "subagent", conv_id: "conv-c" },
        { kind: "dedup", conv_id: "conv-d" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          kind: FastCheck.constantFrom("valid", "malformed_json", "subagent", "dedup"),
          conv_id: FastCheck.stringMatching(/^conv-[a-z0-9]{4,12}$/),
        }),
      },
      extractAxes: (inp: { kind: string; conv_id: string }) => ({
        kind_len: inp.kind.length,
        cid_len: inp.conv_id.length,
      }),
      requiredSpreadAxes: ["kind_len", "cid_len"],
      execute: async (inp: { kind: string; conv_id: string }) =>
        worker.call({ op: "hook_eval", kind: inp.kind, conv_id: inp.conv_id }),
      invariant: (inp: { kind: string }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (inp.kind === "dedup") {
          if (!out.first_injected || out.second_injected) return `dedup broken: ${JSON.stringify(out)}`;
          if (JSON.stringify(out.keys1) !== '["injectSteps"]' || JSON.stringify(out.keys2) !== "[]") {
            return `protojson schema violation on dedup: ${JSON.stringify(out)}`;
          }
          return null;
        }
        const allowedKeys = inp.kind === "valid" ? '["injectSteps"]' : "[]";
        if (JSON.stringify(out.keys) !== allowedKeys) {
          return `strict protojson SessionStart key violation: got ${JSON.stringify(out.keys)} expected ${allowedKeys}`;
        }
        if (inp.kind === "valid" && (!out.injected || out.ctx_len <= 0 || out.ctx_len > 950)) {
          return `valid SessionStart failed to inject <=950B conduit: ${JSON.stringify(out)}`;
        }
        if ((inp.kind === "malformed_json" || inp.kind === "subagent") && out.injected) {
          return `${inp.kind} leaked injectSteps`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-LEAK-ON-MALFORMED-JSON",
          description: "Legacy K-02 bug injecting on malformed stdin JSON",
          mutantFn: (inp: { kind: string }) =>
            inp.kind === "dedup"
              ? { ok: true, first_injected: true, second_injected: false, keys1: ["injectSteps"], keys2: [] }
              : { ok: true, injected: true, keys: ["injectSteps"], ctx_len: 553 },
        },
        {
          id: "MUT-UNRECOGNIZED-PROTOJSON-KEY",
          description: "Legacy Claude-Code bug emitting decision+additionalContext that breaks Antigravity protojson",
          mutantFn: (inp: { kind: string }) =>
            inp.kind === "dedup"
              ? { ok: true, first_injected: true, second_injected: false, keys1: ["additionalContext", "decision"], keys2: ["decision"] }
              : { ok: true, injected: inp.kind === "valid", keys: ["additionalContext", "decision"], ctx_len: 553 },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "FIC-PBT-03-MANIFEST-TAMPER-REFUSAL",
      description: "conduit_compiler.verify_manifest rejects spoofed schema, compiler, target_cap_bytes, and hard_cap_bytes",
      boundaryCorpus: [
        { field: "schema", bad_val: "spoofed-v1" },
        { field: "compiler", bad_val: "fake.compiler" },
        { field: "target_cap_bytes", bad_val: 4096 },
        { field: "hard_cap_bytes", bad_val: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({ field: FastCheck.constant("schema"), bad_val: FastCheck.stringMatching(/^bad-[a-z]{3,8}$/) }),
          FastCheck.record({ field: FastCheck.constant("compiler"), bad_val: FastCheck.stringMatching(/^evil\.[a-z]{3,8}$/) }),
          FastCheck.record({ field: FastCheck.constant("target_cap_bytes"), bad_val: FastCheck.integer({ min: 951, max: 8192 }) }),
          FastCheck.record({ field: FastCheck.constant("hard_cap_bytes"), bad_val: FastCheck.oneof(FastCheck.boolean(), FastCheck.integer({ min: 1025, max: 8192 })) }),
        ),
      },
      extractAxes: (inp: { field: string; bad_val: any }) => ({
        field_len: inp.field.length,
        val_len: String(inp.bad_val).length,
      }),
      requiredSpreadAxes: ["field_len", "val_len"],
      execute: async (inp: { field: string; bad_val: any }) =>
        worker.call({ op: "manifest_tamper", field: inp.field, bad_val: inp.bad_val }),
      invariant: (inp: { field: string; bad_val: any }, out: any) => {
        if (!out?.ok) return `oracle error: ${JSON.stringify(out)}`;
        if (!out.rejected) return `manifest tamper ${inp.field}=${JSON.stringify(inp.bad_val)} was not rejected`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-SPOOFED-MANIFEST",
          description: "Mutant trusting manifest-supplied cap/schema values",
          mutantFn: () => ({ ok: true, rejected: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
```

### File: `conduits/fic_l1_boot_conduit.afmc` (`40` lines · SHA-256 `338e0369f710478e3b28f87431f44f41487e27911bb15ac3cf436cbf8406e92e`)
```markdown
// FIC Runtime v2.1 L1 Boot Conduit — Valid AFMC v2.1 Source (compiled by afmc-v2 <= 950 B)
@MODULE fic_v2_boot VERSION "2.1.0" {
  @TARGET light_l1 BUDGET 950B MODEL "light" TIER 1;

  @CONDUIT fic_l1 CAP 950B {
    marker = "[FIC-V2-L1|AFMC2.1|CAP=950B]";
    solve = "parent_before_leaf:pin schemas,ports,exit_walls FIRST;freeze parent;inpaint leaves;async parallel default";
    tensor = "ValidMask+Var>0:stratify axes;mask missing valid=false(0 infill);Var(axis)>0 anti-clone;zero regex intent";
    veto = "-Infinity(fail-closed):EXERCISED_EMPTY|ROW_AS_PROOF|SELF_MIRROR_THEATER|HOOK_CWD_DEFECT|UNTESTED_INFLUENCE_H1";
    gates = "au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb";
  }

  @DEEP_REF Fractal_Intelligence_Core VIA au_read_card {
    cards = [
      "fic-ax-01-parent-container-gpu-inpainting",
      "fic-ax-02-fcp-computation-floor",
      "fic-ax-03-zero-tensor-cosplay-and-stratified-horizons",
      "fic-ax-04-two-speed-shadow-buffer-pipelining",
      "fic-ax-05-dual-polarity-anchor-and-repulsion-fields",
      "fic-ax-06-bayesian-structural-invariance",
      "fic-ax-07-three-signal-anti-lobotomy-integrity",
      "fic-ax-08-kraken-n12-scale-invariance",
      "fic-ax-09-ch-law-01-deterministic-substrate-truth",
      "fic-ax-10-anti-hedging-coupled-thesis-and-invalidation",
      "fic-ax-11-inverse-z-to-a-decompilation-before-forward",
      "fic-ax-12-cross-domain-isomorphism-and-rsi-distillation",
      "fic-ep-01-stale-substrate-regex-cosplay-overhaul",
      "fic-ep-02-uniform-lookback-horizon-amputation",
      "fic-ep-03-goodhart-self-typed-float-lobotomy",
      "fic-ep-04-exponential-decay-murdering-long-horizon-laws",
      "fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency",
      "fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss"
    ];
    approved_cards = [
      "2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md",
      "2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md",
      "2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md"
    ];
  }
}
```

### File: `conduits/fic_l1_boot_conduit.compiled.txt` (`6` lines · SHA-256 `190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c`)
```markdown
[FIC-V2-L1|AFMC2.1|CAP=950B]
SOLVE:parent_before_leaf:pin schemas,ports,exit_walls FIRST;freeze parent;inpaint leaves;async parallel default
TENSOR:ValidMask+Var>0:stratify axes;mask missing valid=false(0 infill);Var(axis)>0 anti-clone;zero regex intent
VETO:-Infinity(fail-closed):EXERCISED_EMPTY|ROW_AS_PROOF|SELF_MIRROR_THEATER|HOOK_CWD_DEFECT|UNTESTED_INFLUENCE_H1
GATES:au_read_card|semantica_query_decisions|jesl-v3-kernel fta-eval -|fasb+fisb
DEEP_REF:Fractal_Intelligence_Core via au_read_card[AX-01..12,EP-01..06;+AX-13,+async-parallel,+AX-14]
```

### File: `conduits/fic_l1_conduit_manifest.json` (`266` lines · SHA-256 `4a79cbc6b53f6ed3cd3a5b32f87d1b4e8d0634f875dc9d951b4cdc37b09dafb7`)
```json
{
  "schema": "fic-v2.1-l1-manifest",
  "compiler": "afmc_v2.compiler.compile_file",
  "module": "fic_v2_boot",
  "module_version": "2.1.0",
  "source_relpath": "conduits/fic_l1_boot_conduit.afmc",
  "source_sha256": "338e0369f710478e3b28f87431f44f41487e27911bb15ac3cf436cbf8406e92e",
  "compiled_relpath": "conduits/fic_l1_boot_conduit.compiled.txt",
  "conduit_sha256": "190f6bd2573f00cfafef7998af9564391a107b53888ba71e2a3caf36a86a304c",
  "byte_count": 553,
  "hard_cap_bytes": 1024,
  "target_cap_bytes": 950,
  "graph_dir": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core",
  "approved_dir": "$FRACTAL_HOME/au-mailbox/approved",
  "verified_card_count": 18,
  "approved_mailbox_card_count": 3,
  "total_anchored_count": 21,
  "verified_cards": [
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-01-parent-container-gpu-inpainting",
      "layer": "cards",
      "relpath": "cards/fic-ax-01-parent-container-gpu-inpainting.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-01-parent-container-gpu-inpainting.md",
      "bytes": 10641,
      "sha256": "f070c8b15794abc10caa9c6ba2a60b64ed92077ca03f4f503b0e7c036e65380d",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-02-fcp-computation-floor",
      "layer": "cards",
      "relpath": "cards/fic-ax-02-fcp-computation-floor.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-02-fcp-computation-floor.md",
      "bytes": 13710,
      "sha256": "0c9bf3415934dd58506348a7cda9484c5a7a29de5841960ad884b3548bf90330",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-03-zero-tensor-cosplay-and-stratified-horizons",
      "layer": "cards",
      "relpath": "cards/fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-03-zero-tensor-cosplay-and-stratified-horizons.md",
      "bytes": 9937,
      "sha256": "3f23388c6cb88cee7be9393cc4c0cc0ede67f73c061e5a4896254f8e309830ef",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-04-two-speed-shadow-buffer-pipelining",
      "layer": "cards",
      "relpath": "cards/fic-ax-04-two-speed-shadow-buffer-pipelining.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-04-two-speed-shadow-buffer-pipelining.md",
      "bytes": 10558,
      "sha256": "7cfef5cbe8e91d2a7ec21faca029b19200ff9328bb029b4afdae1b9dd8640c6a",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-05-dual-polarity-anchor-and-repulsion-fields",
      "layer": "cards",
      "relpath": "cards/fic-ax-05-dual-polarity-anchor-and-repulsion-fields.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-05-dual-polarity-anchor-and-repulsion-fields.md",
      "bytes": 9149,
      "sha256": "b04dc84013df2be9cbd97f501bb00f7b2d9ff057cb39c8bed33c2140cf4341cd",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-06-bayesian-structural-invariance",
      "layer": "cards",
      "relpath": "cards/fic-ax-06-bayesian-structural-invariance.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-06-bayesian-structural-invariance.md",
      "bytes": 9346,
      "sha256": "ad7823b3c53524c324cd630c8a0f66644a4b0f24ea8b5ca5edbd205395722f5f",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-07-three-signal-anti-lobotomy-integrity",
      "layer": "cards",
      "relpath": "cards/fic-ax-07-three-signal-anti-lobotomy-integrity.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-07-three-signal-anti-lobotomy-integrity.md",
      "bytes": 11684,
      "sha256": "23f6f8b6a86bc96eafeadd028b434ec507a5439ca5cf2dfcdc60663cddd2519f",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-08-kraken-n12-scale-invariance",
      "layer": "cards",
      "relpath": "cards/fic-ax-08-kraken-n12-scale-invariance.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-08-kraken-n12-scale-invariance.md",
      "bytes": 13614,
      "sha256": "37a4ce30114aca27ca665287faef15ebe30cdab9e6d1e67e661fe55c2cb72b59",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-09-ch-law-01-deterministic-substrate-truth",
      "layer": "cards",
      "relpath": "cards/fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-09-ch-law-01-deterministic-substrate-truth.md",
      "bytes": 9959,
      "sha256": "1d81020cef659b947a9956db91742f7f6d5776b22a0924eca4ff0504ac485522",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-10-anti-hedging-coupled-thesis-and-invalidation",
      "layer": "cards",
      "relpath": "cards/fic-ax-10-anti-hedging-coupled-thesis-and-invalidation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-10-anti-hedging-coupled-thesis-and-invalidation.md",
      "bytes": 9753,
      "sha256": "20ec66c5a0e155a2a75ee625c6ed2b24fda214357b78c9b57502f96cef2a61d3",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-11-inverse-z-to-a-decompilation-before-forward",
      "layer": "cards",
      "relpath": "cards/fic-ax-11-inverse-z-to-a-decompilation-before-forward.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-11-inverse-z-to-a-decompilation-before-forward.md",
      "bytes": 10228,
      "sha256": "46d74bae5c85ee5e970d7ea9d73a7deee0d656a58a1a8be4c184661be2d353c4",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ax-12-cross-domain-isomorphism-and-rsi-distillation",
      "layer": "cards",
      "relpath": "cards/fic-ax-12-cross-domain-isomorphism-and-rsi-distillation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/cards/fic-ax-12-cross-domain-isomorphism-and-rsi-distillation.md",
      "bytes": 11062,
      "sha256": "9085a2b331c4992f4ffe1b2dae630ab017f05812f90ebc04c0738a4cb1faaff5",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-01-stale-substrate-regex-cosplay-overhaul",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-01-stale-substrate-regex-cosplay-overhaul.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-01-stale-substrate-regex-cosplay-overhaul.md",
      "bytes": 6909,
      "sha256": "abc54b6be98c7718e12a913f0b0514dce1216d857f23655a76a35aca039f31f2",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-02-uniform-lookback-horizon-amputation",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-02-uniform-lookback-horizon-amputation.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-02-uniform-lookback-horizon-amputation.md",
      "bytes": 5519,
      "sha256": "83f51764d3ca348b0bfa665c1b00cfbc8b241b171d62dbeb1f40deeb61fb1d3a",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-03-goodhart-self-typed-float-lobotomy",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-03-goodhart-self-typed-float-lobotomy.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-03-goodhart-self-typed-float-lobotomy.md",
      "bytes": 5703,
      "sha256": "d786fb157008c13e346f167ea5f8731f974630106d91e4867ed7fd3744da769c",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-04-exponential-decay-murdering-long-horizon-laws",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-04-exponential-decay-murdering-long-horizon-laws.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-04-exponential-decay-murdering-long-horizon-laws.md",
      "bytes": 4886,
      "sha256": "9df91c4a97b1a3a89d295f5e7d975b4318877c9a27352e3358afeff4bad67d87",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-05-single-worker-shatter-at-n12-swarm-concurrency.md",
      "bytes": 5833,
      "sha256": "a2452efff5a6ee65ad0b81983a3ecf71c8352dc748f2f4b7a11cd5c9740af346",
      "status": "CANON_DISK"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss",
      "layer": "episodes",
      "relpath": "episodes/fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss.md",
      "abs_path": "$FRACTAL_HOME/brains/ars-umbris/Fractal_Intelligence_Core/episodes/fic-ep-06-hr-compliance-timidity-and-silent-digest-regex-miss.md",
      "bytes": 5947,
      "sha256": "c3a11311a89bccde8038ad4ee1d2555f742cc0cc1a1a4e69376d3c542d79a255",
      "status": "CANON_DISK"
    }
  ],
  "approved_mailbox_cards": [
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-17_01_Fractal_Intelligence_Core_fic-ax-13-runtime-proof-classification-exhaustiv.md",
      "bytes": 9094,
      "sha256": "2c8a97126d38164a74ee467bd4dc5e4b80c2f86053bdf684ff3e02fab54bf916",
      "status": "APPROVED_MAILBOX"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-19_01_Fractal_Intelligence_Core_async-parallel-execution-law-high-vs-max-effort-.md",
      "bytes": 3105,
      "sha256": "f3d2ea63bd1742165354e3f61af31b7214dcf8b4f59ea387a7d01bcd7d970f63",
      "status": "APPROVED_MAILBOX"
    },
    {
      "graph": "Fractal_Intelligence_Core",
      "via": "au_read_card",
      "stem": "2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e",
      "layer": "au_mailbox_approved",
      "relpath": "2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md",
      "abs_path": "$FRACTAL_HOME/au-mailbox/approved/2026-12-21_01_Fractal_Intelligence_Core_fic-ax-14-dual-proactive-reactive-system-brain-e.md",
      "bytes": 5339,
      "sha256": "746aad8d662ecb7f5af45ec2485f03e934a83134251ea8383fe7ba2f5361bf98",
      "status": "APPROVED_MAILBOX"
    }
  ],
  "veto_tokens": [
    "EXERCISED_EMPTY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "HOOK_CWD_DEFECT",
    "UNTESTED_INFLUENCE_H1"
  ],
  "deep_ref_hooks": [
    "au_read_card",
    "semantica_query_decisions",
    "jesl-v3-kernel fta-eval"
  ],
  "compiled_at_utc": "2026-12-23T15:12:48.695910+00:00"
}
```

## 5. Design Decisions & Architectural Provenance

- Migrate `SessionStart` stdout from invalid `decision`/`additionalContext` to strict Antigravity Go `protojson` `{"injectSteps": [{"systemMessage": {"systemMessage": conduit}}]}` (skip -> `{}`).
- Restrict `_already_injected()` transcript scanning strictly to `SYSTEM_MESSAGE` / `source == "SYSTEM"` records because Antigravity CLI writes Turn-1 `USER_INPUT` (`step_index: 0`) BEFORE invoking `SessionStart`.
- Maintain byte-identical copies between `src/fic_v2/boot_injector.py`, `plugins/fic-boot-conduit/scripts/boot_injector.py`, and live `~/.gemini/config/plugins/fic-boot-conduit/scripts/boot_injector.py`.
- Verify with a REAL 4-card headed `target_class=agy_plugin` FATE container gauntlet (2 multi-turn engineering positives + 2 unscripted negative controls) plus Stage 1.5 PBT (`132/132` trials, `4/4` mutants).

## 6. Known Bugs Closed & Anti-Theater Verification Trail

- **FIC-BUG-01**: Pre-fix `fic-boot-conduit` emitted `{"decision":"allow","additionalContext":...}`, which caused Antigravity's strict Go `protojson` parser to drop the entire hook with 0 injections. | Root cause: Official Antigravity `SessionStart` schema (`agy-customizations/docs/hooks.md:149-153,300-314`) accepts ONLY `injectSteps[].systemMessage.systemMessage` or `{}`. | Fix: Commit fdcf6da: migrated both `boot_injector.py` copies to emit strict `injectSteps` protojson (`{}` on skip) and added `MUT-UNRECOGNIZED-PROTOJSON-KEY` PBT mutant. | Proof: 7/7 pytest PASS; 132/132 PBT trials (4/4 mutants caught); live headed CLI 1.6.3 container emitted `SYSTEM_MESSAGE` at `step_index: 1`.
- **FIC-BUG-02**: Even after fixing `injectSteps`, headed container still skipped injection whenever Turn-1 user text mentioned `[FIC-V2-L1`. | Root cause: Antigravity CLI writes Turn-1 `USER_INPUT` (`step_index: 0`) to `transcript.jsonl` BEFORE invoking `SessionStart`, and `_already_injected()` did a raw substring match across all lines. | Fix: Commit 237851d: restricted `_already_injected()` to parse JSON lines and match `CONDUIT_MARKER` strictly on `SYSTEM_MESSAGE` / `source == 'SYSTEM'` entries. | Proof: Live headed CLI 1.6.3 container (`0358e9a`) organically injected `[FIC-V2-L1|AFMC2.1|CAP=950B]` verbatim at `step_index: 1` (`11/11` functions hit, `4/4` cards PASS).

## 7. Operational Knowledge & Live Verification Commands

```bash
# Verify FATE v3.0 release gate (requires Lock 20 + Lock 21 + Stage 1.5 PBT)
python3 $FRACTAL_HOME/tools/agy-container-test/testing_lifecycle_ledger.py verify-release-gate --ledger $FRACTAL_HOME/reports/fate_v31_fic_runtime_v2/fic-runtime-v2_lifecycle_ledger.json --src $FRACTAL_HOME/packages/fic-runtime-v2 --require-theatricality --require-anti-regression --require-pbt
# Verify packaged deployment parity against live host
bash $FRACTAL_HOME/packages/fic-runtime-v2/DEPLOY.sh --verify
```

## 8. Cold-Start Compaction Recovery Guide

1. Read `CHECKPOINT_MANIFEST.md` and confirm `git -C $FRACTAL_HOME/packages/fic-runtime-v2 rev-parse HEAD` == `f99919e2c83a21f703347ca612537681d9241d6e`.
2. Confirm `verify-release-gate` exits `0` with `code: RELEASE_GATE_UNLOCKED` and `full_fate_pbt_verified: true`.
3. Never edit frozen baselines (`fractal-architecture-core`, `fasb-cli`, `fisb-cli`, `fia-fta-core`) without an explicit operator override.
4. Before claiming completion on any forward change, re-run full FATE (`--require-pbt`), Lock 20, Lock 21, and an independent zero-context blind auditor.

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `0d541f3` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `0d541f3f0326a377a37825b2e5e5e6ad9a593f20` (`dirty=0`)
- **Unlocked Tree SHA-256:** `67b39fe214176f9d13a09a58495755c86d99d1188468f5d1145fb101e63d5717`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9579428571428572`, `pb1=pb1:0c2a2d3dbe883640d3e1470e5a0851981a9a6741525c1e64cb0c98f9e691e4d3`, `pbt1=pbt1:d03a5a22d114d79cf5af143b7e1382aad73b3464fb78c0f81eba6abd49750e36`, `ast_missed=0`, `sql_rows=0`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=101`, `tg1:b92bfad663a986b31076a0163c3e09bdf4d877b387eea830b1b4d5c8dab5a484`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:2c1b9e39b9daa0280d8d2c31747b325306030cb8363d1e4b7d26c1ff514ddd1a`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=22`, `ses_d45192001ffev5qJOUBL6BpWme`), `C2=PASS` (`reads=31`, `ses_d45192058ffeI7aEupB3mIY84p`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** blind_ab_receipt.json treatment_pb1_hmac comes from an earlier container run on the exact same tree_sha256 (67b39fe21417).
