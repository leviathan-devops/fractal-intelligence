"""Mechanical MPSE card validator implementing G1..G5 + YAML_FORBIDDEN (Pure JSON + Pure MD)."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

YAML_BANNED_MESSAGE: str = (
    "YAML is BANNED. Write the output in either JSON or MD format - whichever is better suited for this task"
)

REQUIRED_METADATA_KEYS: tuple[str, ...] = (
    "type",
    "id",
    "name",
    "weight_tier",
    "importance_weight",
    "relevance_score",
    "memory_layer",
    "fcp_axis",
    "jesl_guard",
    "csa_ref",
    "tldr",
    "impulse_root_cured",
    "anchor",
)

# Backward-compatible alias pointing to REQUIRED_METADATA_KEYS (JSON sidecar keys).
REQUIRED_FRONTMATTER_KEYS: tuple[str, ...] = REQUIRED_METADATA_KEYS

_BOX_CHARS_RE = re.compile(r"[┌┐└┘│─├┤┬┴┼═║╔╗╚╝▼▲►◄]")
_ASCII_BOX_SLOP_RE = re.compile(r"\+[-=]{2,}\+")
_DISPLAY_MATH_RE = re.compile(r"\$\$(.+?)\$\$", re.DOTALL)
_INLINE_MATH_RE = re.compile(r"(?<!\$)\$(?!\$)([^\n$]+?)(?<!\$)\$(?!\$)")
_MATH_OP_RE = re.compile(
    r"(?:=|<=|>=|!=|<|>|\\le|\\ge|\\neq|\\equiv|\\approx|\\in|\\implies|\\sum|\\forall|\\exists|\\arg|\\max|\\min|\\cdot|\\times|\+|-|/)"
)
_COUNTEREXAMPLE_HDR_RE = re.compile(r"(?im)^#+\s*.*(?:counterexample|failure|broken|violation|gate)")
_GATE_CODE_FENCES: tuple[str, ...] = ("```bash", "```sh", "```shell", "```python", "```ts", "```typescript", "```json")
_GATE_CONTRACT_TOKENS: tuple[str, ...] = (
    "exit 0", "exit 1", "exit 2", "assert ", "assert(", "fac-ctl", "jesl", "fasb", "fisb", "hard_deny", "-infinity", "veto",
)
_YAML_KV_LINE_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_-]*\s*:")


def _has_structural_verification_gate(lines: list[str], body_text: str) -> bool:
    for ln in lines:
        low = ln.strip().lower()
        if any(low.startswith(f) for f in _GATE_CODE_FENCES):
            return True
    low_body = body_text.lower()
    return any(tok in low_body for tok in _GATE_CONTRACT_TOKENS)


@dataclass(frozen=True, slots=True)
class MpseCardCheckResult:
    """Per-card G1..G5 + YAML_FORBIDDEN validation result."""

    file: str
    passed: bool
    line_count: int
    equations_count: int
    missing_frontmatter_keys: tuple[str, ...]
    schematic_max_width: int
    errors: tuple[str, ...]

    def to_dict(self) -> dict[str, Any]:
        return {
            "file": self.file,
            "passed": self.passed,
            "line_count": self.line_count,
            "equations_count": self.equations_count,
            "missing_frontmatter_keys": list(self.missing_frontmatter_keys),
            "schematic_max_width": self.schematic_max_width,
            "errors": list(self.errors),
        }


@dataclass(frozen=True, slots=True)
class MpseDirReport:
    """Directory validation summary across all Mode A MPSE cards."""

    directory: str
    passed: bool
    total_cards: int
    passed_cards: int
    failed_cards: int
    cards: tuple[MpseCardCheckResult, ...]

    def to_dict(self) -> dict[str, Any]:
        return {
            "directory": self.directory,
            "passed": self.passed,
            "total_cards": self.total_cards,
            "passed_cards": self.passed_cards,
            "failed_cards": self.failed_cards,
            "cards": [c.to_dict() for c in self.cards],
        }


def is_yaml_path(file_path: str | Path) -> bool:
    lower = str(file_path).strip().lower()
    return lower.endswith(".yaml") or lower.endswith(".yml")


def has_yaml_frontmatter(text: str) -> bool:
    lines = text.splitlines()
    if len(lines) < 3 or lines[0].strip() != "---":
        return False
    has_kv = False
    for raw in lines[1 : min(len(lines), 80)]:
        trimmed = raw.strip()
        if trimmed == "---":
            return has_kv
        if _YAML_KV_LINE_RE.match(trimmed):
            has_kv = True
    return False


def _parse_json_metadata(
    meta_json_or_dict: str | dict[str, Any] | None,
) -> tuple[dict[str, str], str | None]:
    if meta_json_or_dict is None:
        return {}, None
    raw_obj: Any = meta_json_or_dict
    if isinstance(meta_json_or_dict, str):
        try:
            raw_obj = json.loads(meta_json_or_dict)
        except Exception as exc:  # noqa: BLE001
            return {}, f"invalid JSON metadata ({exc})"
    if not isinstance(raw_obj, dict):
        return {}, "companion metadata must be a JSON object"
    out: dict[str, str] = {}
    for k, v in raw_obj.items():
        if isinstance(v, str):
            out[str(k)] = v.strip()
        elif isinstance(v, (int, float, bool)):
            out[str(k)] = str(v)
    return out, None


def _extract_schematic_blocks(lines: list[str]) -> tuple[list[list[str]], bool]:
    """Return (unicode_box_blocks, has_ascii_slop)."""
    blocks: list[list[str]] = []
    cur: list[str] = []
    has_ascii_slop = False
    for line in lines:
        if _ASCII_BOX_SLOP_RE.search(line):
            has_ascii_slop = True
        if _BOX_CHARS_RE.search(line):
            cur.append(line)
        else:
            if cur:
                blocks.append(cur)
                cur = []
    if cur:
        blocks.append(cur)
    return blocks, has_ascii_slop


def validate_mpse_card_pair(
    md_text: str,
    meta_json_or_dict: str | dict[str, Any] | None,
    *,
    filename: str = "<card>",
) -> MpseCardCheckResult:
    """Validate a paired Mode A MPSE `.md` body + `.json` metadata object against G1..G5 + YAML_FORBIDDEN."""
    lines = md_text.splitlines()
    line_count = len(lines)
    errors: list[str] = []

    if is_yaml_path(filename) or has_yaml_frontmatter(md_text):
        errors.append(f"YAML_FORBIDDEN: {YAML_BANNED_MESSAGE}")

    # G1: Line density window 80 <= lines <= 350
    if line_count < 80 or line_count > 350:
        errors.append(f"MPSE_CARD_DENSITY_OUT_OF_RANGE: line_count={line_count} outside [80, 350]")

    # G3: Pure JSON metadata completeness
    meta, parse_err = _parse_json_metadata(meta_json_or_dict)
    missing_keys = tuple(k for k in REQUIRED_METADATA_KEYS if not meta.get(k, "").strip())
    if parse_err:
        errors.append(f"MPSE_CARD_SCHEMA_INCOMPLETE: {parse_err}")
    elif meta_json_or_dict is None or missing_keys:
        errors.append(
            f"MPSE_CARD_SCHEMA_INCOMPLETE: missing/empty JSON metadata keys {list(missing_keys) if meta_json_or_dict is not None else 'ALL (missing companion .json metadata)'}"
        )

    body_text = "\n".join(lines)

    # G2: Formal math presence
    display_eqs = [m.group(1) for m in _DISPLAY_MATH_RE.finditer(body_text) if _MATH_OP_RE.search(m.group(1))]
    inline_eqs = [m.group(1) for m in _INLINE_MATH_RE.finditer(body_text) if _MATH_OP_RE.search(m.group(1))]
    eq_count = len(display_eqs) + len(inline_eqs)
    if eq_count < 1:
        errors.append("MPSE_CARD_NO_FORMAL_EQUATION: 0 formal equations with explicit operators found")

    # G4: <=76-col Unicode box-drawing schematic, zero +---+
    blocks, has_ascii_slop = _extract_schematic_blocks(lines)
    max_width = max((len(line) for blk in blocks for line in blk), default=0)
    if has_ascii_slop:
        errors.append("MPSE_CARD_SCHEMATIC_INVALID: prohibited +---+ ASCII-hyphen box detected")
    elif not blocks:
        errors.append("MPSE_CARD_SCHEMATIC_INVALID: 0 Unicode box-drawing schematics found")
    elif max_width > 76:
        errors.append(f"MPSE_CARD_SCHEMATIC_INVALID: schematic width {max_width} exceeds 76 cols")

    # G5: Falsifiable counterexample + verification gate
    has_counterexample = bool(_COUNTEREXAMPLE_HDR_RE.search(body_text))
    has_gate = _has_structural_verification_gate(lines, body_text)
    if not (has_counterexample and has_gate):
        errors.append("MPSE_CARD_UNFALSIFIABLE: missing concrete failure counterexample or verification gate")

    return MpseCardCheckResult(
        file=filename,
        passed=len(errors) == 0,
        line_count=line_count,
        equations_count=eq_count,
        missing_frontmatter_keys=missing_keys,
        schematic_max_width=max_width,
        errors=tuple(errors),
    )


def companion_json_path_for_md(md_file_path: str | Path) -> Path:
    p = Path(md_file_path)
    return p.with_suffix(".json")


def validate_mpse_card(
    path_or_text: str | Path,
    *,
    filename: str | None = None,
    is_raw_text: bool = False,
    metadata: str | dict[str, Any] | None = None,
) -> MpseCardCheckResult:
    """Validate a Mode A MPSE markdown card + companion JSON metadata against G1..G5 + YAML_FORBIDDEN."""
    if is_raw_text:
        text = str(path_or_text)
        fname = filename or "<card>"
        return validate_mpse_card_pair(text, metadata, filename=fname)

    p = Path(path_or_text)
    if is_yaml_path(p):
        return MpseCardCheckResult(
            file=filename or str(p),
            passed=False,
            line_count=0,
            equations_count=0,
            missing_frontmatter_keys=REQUIRED_METADATA_KEYS,
            schematic_max_width=0,
            errors=(f"YAML_FORBIDDEN: {YAML_BANNED_MESSAGE}",),
        )
    text = p.read_text(encoding="utf-8")
    fname = filename or str(p)
    meta_arg: str | dict[str, Any] | None = metadata
    if meta_arg is None:
        companion = companion_json_path_for_md(p)
        if companion.is_file():
            meta_arg = companion.read_text(encoding="utf-8")
    return validate_mpse_card_pair(text, meta_arg, filename=fname)


def validate_mpse_dir(dir_path: str | Path) -> MpseDirReport:
    """Validate all `.md` cards (with sibling `.json` metadata) and ban `.yaml`/`.yml` in a directory."""
    root = Path(dir_path)
    if not root.is_dir():
        return MpseDirReport(
            directory=str(root),
            passed=False,
            total_cards=0,
            passed_cards=0,
            failed_cards=1,
            cards=(),
        )
    yaml_files = sorted(p for p in root.iterdir() if p.is_file() and is_yaml_path(p))
    md_files = sorted(p for p in root.glob("*.md") if p.is_file())
    if not md_files and not yaml_files:
        return MpseDirReport(
            directory=str(root),
            passed=False,
            total_cards=0,
            passed_cards=0,
            failed_cards=1,
            cards=(),
        )
    results = tuple(validate_mpse_card(p) for p in (*yaml_files, *md_files))
    passed_cnt = sum(1 for r in results if r.passed)
    failed_cnt = len(results) - passed_cnt
    return MpseDirReport(
        directory=str(root),
        passed=(failed_cnt == 0 and len(md_files) > 0 and len(yaml_files) == 0),
        total_cards=len(results),
        passed_cards=passed_cnt,
        failed_cards=failed_cnt,
        cards=results,
    )
