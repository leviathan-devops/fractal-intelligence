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
DEFAULT_CANON_GRAPH_DIR = Path.home() / "JARVIS_WORKSPACE" / "Shared_Workspace" / "KNOWLEDGE_GRAPHS" / "Fractal_Intelligence_Core"
HARD_CAP_BYTES = 1024
CONDUIT_MARKER = "[FIC-V2-L1"
PORTABLE_VAR_PREFIXES = ("$FRACTAL_HOME/", "${FRACTAL_HOME}/")
PORTABLE_GRAPH_SUFFIXES = (
    "brains/ars-umbris/Fractal_Intelligence_Core",
    "brains/arsumbris/Fractal_Intelligence_Core",
)


def _strip_portable_prefix(raw_path: str) -> str | None:
    for prefix in PORTABLE_VAR_PREFIXES:
        if raw_path.startswith(prefix):
            return raw_path[len(prefix):]
    return None


def _manifest_uses_portable_root(
    manifest: dict[str, Any],
    verified_cards: list[Any],
    approved_cards: list[Any],
) -> bool:
    graph_dir_raw = manifest.get("graph_dir")
    if isinstance(graph_dir_raw, str) and _strip_portable_prefix(graph_dir_raw.strip()) is not None:
        return True
    for entry in (*verified_cards, *approved_cards):
        if isinstance(entry, dict):
            abs_raw = entry.get("abs_path")
            if isinstance(abs_raw, str) and _strip_portable_prefix(abs_raw.strip()) is not None:
                return True
    return False


def _resolve_portable_card_path(
    abs_path_raw: str,
    canonical_graph_root: Path,
    fractal_home_root: Path | None,
) -> Path | None:
    suffix = _strip_portable_prefix(abs_path_raw.strip())
    if suffix is None or not suffix:
        return None
    if Path(suffix).is_absolute():
        return None
    if fractal_home_root is not None:
        resolved = (fractal_home_root / suffix).resolve()
        if not resolved.is_relative_to(fractal_home_root):
            return None
        return resolved
    for graph_suffix in PORTABLE_GRAPH_SUFFIXES:
        marker = f"{graph_suffix}/"
        if suffix.startswith(marker):
            rel_part = suffix[len(marker):]
            if not rel_part or Path(rel_part).is_absolute():
                return None
            resolved = (canonical_graph_root / rel_part).resolve()
            if not resolved.is_relative_to(canonical_graph_root):
                return None
            return resolved
    return None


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
                    except json.JSONDecodeError as exc:
                        sys.stderr.write(f"FIC_BOOT_JSONL_LINE_SKIP: {exc}\n")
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
        sys.stderr.write("FIC_BOOT_MISSING_CONV_ID: refusing un-dedupable injection without conversationId\n")
        return False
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
    if (
        manifest.get("schema") != "fic-v2.1-l1-manifest"
        or manifest.get("compiler") != "afmc_v2.compiler.compile_file"
    ):
        sys.stderr.write(
            f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: schema={manifest.get('schema')!r} compiler={manifest.get('compiler')!r}\n"
        )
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
    raw_graph_override = os.environ.get("FIC_GRAPH_DIR", "").strip()
    sandbox_mode = os.environ.get("AGY_CT_SANDBOX", "").strip() == "1"
    graph_override = ""
    if raw_graph_override:
        cand_root = Path(raw_graph_override).resolve()
        if sandbox_mode and cand_root.is_relative_to(Path("/fate-data").resolve()):
            graph_override = str(cand_root)
        else:
            sys.stderr.write(
                "FIC_BOOT_GRAPH_OVERRIDE_IGNORED: FIC_GRAPH_DIR is permitted only under AGY_CT_SANDBOX=1 /fate-data\n"
            )
    canonical_graph_root = Path(graph_override).resolve() if graph_override else DEFAULT_CANON_GRAPH_DIR.resolve()
    fractal_home_root: Path | None = None
    manifest_portable = _manifest_uses_portable_root(manifest, verified_cards, approved_cards)
    raw_fractal_home = os.environ.get("FRACTAL_HOME", "").strip()
    if raw_fractal_home and (manifest_portable or not DEFAULT_CANON_GRAPH_DIR.is_dir()):
        cand_home = Path(raw_fractal_home)
        if not cand_home.is_absolute():
            sys.stderr.write(
                f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: FRACTAL_HOME must be absolute (got {raw_fractal_home!r})\n"
            )
            return None
        fractal_home_root = cand_home.resolve()
        if not graph_override:
            portable_graph_dir: Path | None = None
            manifest_graph_raw = manifest.get("graph_dir")
            if isinstance(manifest_graph_raw, str):
                graph_suffix = _strip_portable_prefix(manifest_graph_raw.strip())
                if graph_suffix is not None:
                    norm_suffix = graph_suffix.rstrip("/")
                    if norm_suffix not in PORTABLE_GRAPH_SUFFIXES:
                        sys.stderr.write(
                            f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: disallowed portable graph_dir {manifest_graph_raw!r}\n"
                        )
                        return None
                    cand_dir = (fractal_home_root / norm_suffix).resolve()
                    if not cand_dir.is_relative_to(fractal_home_root):
                        sys.stderr.write(
                            f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: portable graph_dir escapes FRACTAL_HOME\n"
                        )
                        return None
                    portable_graph_dir = cand_dir
            if portable_graph_dir is None:
                for known_suffix in PORTABLE_GRAPH_SUFFIXES:
                    cand_dir = (fractal_home_root / known_suffix).resolve()
                    if cand_dir.is_relative_to(fractal_home_root) and cand_dir.is_dir():
                        portable_graph_dir = cand_dir
                        break
            if portable_graph_dir is None:
                sys.stderr.write(
                    f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: Fractal_Intelligence_Core not found under FRACTAL_HOME={str(fractal_home_root)!r}\n"
                )
                return None
            canonical_graph_root = portable_graph_dir
    seen_stems: set[str] = set()
    for label, entries in (("verified_cards", verified_cards), ("approved_mailbox_cards", approved_cards)):
        for entry in entries:
            if not isinstance(entry, dict):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_INVALID: {label}\n")
                return None
            stem = entry.get("stem")
            card_sha = entry.get("sha256")
            relpath = entry.get("relpath")
            abs_path_raw = entry.get("abs_path")
            if (
                not isinstance(stem, str)
                or not stem.strip()
                or not _is_valid_sha256_hex(card_sha)
                or not isinstance(relpath, str)
                or not relpath.strip()
                or Path(relpath).is_absolute()
                or not isinstance(abs_path_raw, str)
                or not abs_path_raw.strip()
            ):
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: {label}\n")
                return None
            # Anchor disk card verification strictly inside canonical Fractal_Intelligence_Core root (never untrusted abs_path).
            candidate_rel = (canonical_graph_root / relpath).resolve()
            if not candidate_rel.is_relative_to(canonical_graph_root) or not candidate_rel.is_file():
                sys.stderr.write(
                    f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: card file unreachable under canonical graph root for {stem} "
                    f"(relpath={relpath!r} root={str(canonical_graph_root)!r})\n"
                )
                return None
            if _strip_portable_prefix(abs_path_raw.strip()) is not None:
                candidate_abs = _resolve_portable_card_path(abs_path_raw, canonical_graph_root, fractal_home_root)
                if (
                    candidate_abs is None
                    or not candidate_abs.is_relative_to(canonical_graph_root)
                    or candidate_abs != candidate_rel
                ):
                    sys.stderr.write(
                        f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: portable abs_path rejected for {stem} "
                        f"(abs_path={abs_path_raw!r} root={str(canonical_graph_root)!r})\n"
                    )
                    return None
            elif not graph_override:
                candidate_abs = Path(abs_path_raw).resolve()
                if not candidate_abs.is_relative_to(canonical_graph_root) or candidate_abs != candidate_rel:
                    sys.stderr.write(
                        f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: abs_path mismatch against canonical graph root for {stem}\n"
                    )
                    return None
            try:
                actual_card_sha = hashlib.sha256(candidate_rel.read_bytes()).hexdigest()
            except OSError as exc:
                sys.stderr.write(f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: {stem}: {exc}\n")
                return None
            if actual_card_sha != card_sha:
                sys.stderr.write(
                    f"FIC_BOOT_MANIFEST_CARD_FIELD_INVALID: sha256 mismatch for {stem} "
                    f"(expected={card_sha} actual={actual_card_sha})\n"
                )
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
        len(verified_cards) != 22
        or len(approved_cards) != 0
        or len(seen_stems) != 22
        or isinstance(declared_canon, bool)
        or declared_canon != 22
        or isinstance(declared_approved, bool)
        or declared_approved != 0
        or isinstance(declared_total, bool)
        or declared_total != 22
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
