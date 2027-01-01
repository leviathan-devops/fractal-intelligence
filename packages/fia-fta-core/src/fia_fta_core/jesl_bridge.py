"""Fail-closed subprocess bridge to TypeScript jesl-v3-kernel (`fta-eval -`)."""

from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .decision_matrix import DecisionAction, HardVetoCode, ProofClass
from .tensor import FtaKernelError, StratifiedTensor

DEFAULT_JESL_V3_CLI_PATH = os.path.join(os.environ.get("FRACTAL_PACKAGES_DIR", os.path.expanduser("~/.fractal-intelligence/packages")), "jesl-v3-kernel/cli/main.ts")
DEFAULT_JESL_TIMEOUT_SEC: float = 20.0


class JeslBridgeError(FtaKernelError):
    """Raised when the JESL v3 CLI bridge cannot execute or fails closed."""

    def __init__(
        self,
        code: str,
        message: str,
        *,
        returncode: int | None = None,
        stdout: str = "",
        stderr: str = "",
        detail: dict[str, Any] | None = None,
    ) -> None:
        self.returncode = returncode
        self.stdout = stdout
        self.stderr = stderr
        super().__init__(code, message, detail=detail)


@dataclass(frozen=True, slots=True)
class JeslEvalResult:
    """Parsed live response from `bun run <cli/main.ts> fta-eval -`."""

    ok: bool
    action: DecisionAction
    score: float
    proof_class: ProofClass
    hard_vetoes: tuple[HardVetoCode, ...]
    reason: str
    diagnostics: tuple[str, ...]
    tensor: StratifiedTensor
    system_one_8090: dict[str, Any] | None
    exit_code: int
    raw: dict[str, Any]


@dataclass(frozen=True, slots=True)
class TransformedSignal:
    """Gateway anchor signal matching TypeScript TransformedSignal."""

    anchor_id: str
    anchor_kind: str
    proof_class: ProofClass
    hard_vetoes: tuple[HardVetoCode, ...]
    tensor: StratifiedTensor
    diagnostics: tuple[str, ...]


def resolve_jesl_cli_path(cli_path: str | Path | None = None) -> Path:
    """Resolve JESL CLI path from explicit argument or JESL_V3_CLI_PATH env var."""
    raw = str(cli_path) if cli_path is not None else os.environ.get("JESL_V3_CLI_PATH", DEFAULT_JESL_V3_CLI_PATH)
    return Path(raw)


def _resolve_bun_binary(bun_bin: str | None = None) -> str:
    if bun_bin:
        found = shutil.which(bun_bin) or (bun_bin if os.access(bun_bin, os.X_OK) else None)
    else:
        found = shutil.which("bun")
        if not found:
            candidate = Path.home() / ".bun" / "bin" / "bun"
            if candidate.is_file() and os.access(candidate, os.X_OK):
                found = str(candidate)
    if not found:
        raise JeslBridgeError(
            "SCHEMA_MISMATCH",
            "bun executable not found in PATH or ~/.bun/bin/bun",
        )
    return found


def _parse_score(raw_score: Any) -> float:
    if isinstance(raw_score, (int, float)):
        return float(raw_score)
    if raw_score == "-Infinity":
        return -math.inf
    if raw_score == "Infinity":
        return math.inf
    raise JeslBridgeError("SCHEMA_MISMATCH", f"Invalid score value from JESL CLI: {raw_score!r}")


def fta_eval(
    spec: dict[str, Any],
    *,
    cli_path: str | Path | None = None,
    bun_bin: str | None = None,
    timeout_sec: float = DEFAULT_JESL_TIMEOUT_SEC,
) -> JeslEvalResult:
    """Execute `bun run <jesl-v3-kernel/cli/main.ts> fta-eval -` fail-closed over stdin JSON."""
    resolved_cli = resolve_jesl_cli_path(cli_path)
    if not resolved_cli.is_file():
        raise JeslBridgeError(
            "SCHEMA_MISMATCH",
            f"JESL_V3_CLI_PATH does not exist: {resolved_cli}",
            detail={"cli_path": str(resolved_cli)},
        )
    bun_exe = _resolve_bun_binary(bun_bin)
    payload = json.dumps(spec)

    try:
        proc = subprocess.run(
            [bun_exe, "run", str(resolved_cli), "fta-eval", "-"],
            input=payload,
            text=True,
            capture_output=True,
            timeout=timeout_sec,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise JeslBridgeError(
            "POSITIVE_CONTROL_ZERO",
            f"JESL fta-eval timed out after {timeout_sec}s",
            stdout=exc.stdout or "" if isinstance(exc.stdout, str) else "",
            stderr=exc.stderr or "" if isinstance(exc.stderr, str) else "",
        ) from exc
    except OSError as exc:
        raise JeslBridgeError(
            "SCHEMA_MISMATCH",
            f"Failed to launch bun JESL CLI: {exc}",
        ) from exc

    # JESL CLI returns exit code 0 (ALLOW) or 1 (HARD_DENY / ESCALATE); >=2 indicates parse/usage/defect crash.
    if proc.returncode not in (0, 1) or not proc.stdout.strip():
        raise JeslBridgeError(
            "SCHEMA_MISMATCH",
            f"JESL fta-eval failed closed with exit={proc.returncode}: {proc.stderr.strip()}",
            returncode=proc.returncode,
            stdout=proc.stdout,
            stderr=proc.stderr,
        )

    try:
        data = json.loads(proc.stdout)
    except json.JSONDecodeError as exc:
        raise JeslBridgeError(
            "SCHEMA_MISMATCH",
            f"JESL fta-eval emitted invalid JSON: {exc}",
            returncode=proc.returncode,
            stdout=proc.stdout,
            stderr=proc.stderr,
        ) from exc

    required_keys = ("ok", "action", "score", "proofClass", "hardVetoes", "reason", "tensor")
    missing = [k for k in required_keys if k not in data]
    if missing:
        raise JeslBridgeError(
            "SCHEMA_MISMATCH",
            f"JESL fta-eval JSON missing required keys: {missing}",
            returncode=proc.returncode,
            stdout=proc.stdout,
            stderr=proc.stderr,
        )

    tensor = StratifiedTensor.from_dict(data["tensor"])
    return JeslEvalResult(
        ok=bool(data["ok"]),
        action=data["action"],
        score=_parse_score(data["score"]),
        proof_class=data["proofClass"],
        hard_vetoes=tuple(data["hardVetoes"]),
        reason=str(data["reason"]),
        diagnostics=tuple(str(d) for d in data.get("diagnostics", [])),
        tensor=tensor,
        system_one_8090=data.get("systemOne8090"),
        exit_code=proc.returncode,
        raw=data,
    )


def transform_gateway_anchor(
    anchor: dict[str, Any],
    *,
    cli_path: str | Path | None = None,
    bun_bin: str | None = None,
    timeout_sec: float = 20.0,
) -> TransformedSignal:
    """Transform a GatewayAnchorSpec via the live JESL v3 CLI into a Python TransformedSignal."""
    res = fta_eval(
        {"anchor": anchor},
        cli_path=cli_path,
        bun_bin=bun_bin,
        timeout_sec=timeout_sec,
    )
    return TransformedSignal(
        anchor_id=str(anchor.get("id", "unknown")),
        anchor_kind=str(anchor.get("kind", "unknown")),
        proof_class=res.proof_class,
        hard_vetoes=res.hard_vetoes,
        tensor=res.tensor,
        diagnostics=res.diagnostics,
    )
