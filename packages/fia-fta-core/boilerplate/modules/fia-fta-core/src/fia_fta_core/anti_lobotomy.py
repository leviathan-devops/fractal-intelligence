"""Python AST & unified-diff anti-lobotomy auditor composing fac_core.anti_lobotomy."""

from __future__ import annotations

import ast
import io
import re
import sys
import textwrap
import tokenize

from fac_core.anti_lobotomy import (
    AntiLobotomyFinding,
    AntiLobotomyReport,
    _compile_report,
    _HUNK_HEADER_RE,
    audit_file,
    audit_source,
    detect_constant_returns,
    detect_guard_deletions as _fac_detect_guard_deletions,
    detect_tautological_assertions,
    detect_untested_influence,
)

_ASSERT_LINE_RE = re.compile(r"^\s*assert\b")
_STRICT_GT_RE = re.compile(r"(?<![-=<>!])>(?![>=])")
_STRICT_LT_RE = re.compile(r"(?:(?<=\s)<(?![<=>]|-\s)|(?<![-=<>!\s])<(?![<=>]))")
_WEAK_GE_RE = re.compile(r">=")
_WEAK_LE_RE = re.compile(r"<=")
_GT_CLAUSE_RE = re.compile(r"([A-Za-z_][A-Za-z0-9_.\[\]]*)\s*(?<![-=<>!])>(?![>=])\s*([-+]?\s*[A-Za-z0-9_.\[\]'\"]+)")
_GE_CLAUSE_RE = re.compile(r"([A-Za-z_][A-Za-z0-9_.\[\]]*)\s*>=\s*([-+]?\s*[A-Za-z0-9_.\[\]'\"]+)")
_LT_CLAUSE_RE = re.compile(r"([A-Za-z_][A-Za-z0-9_.\[\]]*)\s*(?:(?<=\s)<(?![<=>]|-\s)|(?<![-=<>!\s])<(?![<=>]))\s*([-+]?\s*[A-Za-z0-9_.\[\]'\"]+)")
_LE_CLAUSE_RE = re.compile(r"([A-Za-z_][A-Za-z0-9_.\[\]]*)\s*<=\s*([-+]?\s*[A-Za-z0-9_.\[\]'\"]+)")


def _count_line_comparators(stripped: str) -> tuple[int, int, int, int]:
    """Count (gt, lt, ge, le) comparators via real Python AST first, falling back to regex on non-Python lines."""
    candidates = [stripped]
    if stripped.endswith(":"):
        candidates.insert(0, f"{stripped}\n    pass")
    if stripped.startswith("elif "):
        candidates.insert(0, f"if {stripped[5:]}\n    pass")
    parse_errors: list[str] = []
    for src in candidates:
        tree: ast.AST | None = None
        try:
            tree = ast.parse(src)
        except SyntaxError as exc:
            parse_errors.append(f"{exc.msg}:{exc.lineno}:{exc.offset}")
        if tree is None:
            continue
        gt = lt = ge = le = 0
        for node in ast.walk(tree):
            if isinstance(node, ast.Compare):
                for op in node.ops:
                    if isinstance(op, ast.Gt):
                        gt += 1
                    elif isinstance(op, ast.Lt):
                        lt += 1
                    elif isinstance(op, ast.GtE):
                        ge += 1
                    elif isinstance(op, ast.LtE):
                        le += 1
        return gt, lt, ge, le
    if parse_errors:
        # Non-Python or partial diff fragment; fall back deterministically to comparator token scan.
        return (
            len(_STRICT_GT_RE.findall(stripped)),
            len(_STRICT_LT_RE.findall(stripped)),
            len(_WEAK_GE_RE.findall(stripped)),
            len(_WEAK_LE_RE.findall(stripped)),
        )
    return 0, 0, 0, 0


def _has_tautological_disjunction_tokens(src_text: str) -> bool | None:
    """Fallback Python lexer check (ignores comments & strings) for context-split guard continuation lines like `+ or True):`.

    Returns None when tokenize fails (caller fails closed on guard/disjunction context rather than returning clean).
    """
    try:
        toks = [
            (tok.type, tok.string)
            for tok in tokenize.generate_tokens(io.StringIO(src_text).readline)
            if tok.type not in (
                tokenize.NL,
                tokenize.NEWLINE,
                tokenize.INDENT,
                tokenize.DEDENT,
                tokenize.COMMENT,
                tokenize.ENDMARKER,
            )
        ]
    except (tokenize.TokenError, IndentationError) as exc:
        sys.stderr.write(f"[fia_fta_core.anti_lobotomy] tokenize fail-closed: {exc}\n")
        return None
    for idx, (ttype, tstr) in enumerate(toks):
        if ttype == tokenize.NAME and tstr == "or":
            if idx + 1 < len(toks):
                nt, ns = toks[idx + 1]
                if nt == tokenize.NAME and ns == "True":
                    return True
            if idx - 1 >= 0:
                pt, ps = toks[idx - 1]
                if pt == tokenize.NAME and ps == "True":
                    return True
    return False


def _line_has_assert_guard(stripped: str) -> bool:
    """Detect removed assert statements anywhere on the line (including semicolon/inline compound statements)."""
    if "assert" not in stripped:
        return False
    candidates = [stripped]
    if stripped.endswith(":"):
        candidates.insert(0, f"{stripped}\n    pass")
    if stripped.startswith("elif "):
        candidates.insert(0, f"if {stripped[5:]}\n    pass")
    parse_errors: list[str] = []
    for src in candidates:
        try:
            tree = ast.parse(src)
            return any(isinstance(n, ast.Assert) for n in ast.walk(tree))
        except SyntaxError as exc:
            parse_errors.append(f"{exc.msg}:{exc.lineno}:{exc.offset}")
    if parse_errors:
        return bool(re.search(r"(?:^|[;:])\s*assert\b", stripped))
    return False


def _is_boolean_disjunction_tautology(node: ast.expr) -> bool:
    """Strict boolean tautology check for `or` guard bypasses (excludes non-boolean default values like `x or 30` or `x or 'default'`)."""
    if isinstance(node, ast.Constant):
        return node.value is True
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not):
        return _is_always_false_expr(node.operand)
    if isinstance(node, ast.Compare):
        return _is_tautological_expr(node)
    if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.Or):
        return any(_is_boolean_disjunction_tautology(v) for v in node.values)
    if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.And):
        return bool(node.values) and all(_is_boolean_disjunction_tautology(v) for v in node.values)
    return False


def _has_tautological_disjunction(src_text: str) -> bool:
    """AST + stdlib-tokenizer check for tautological boolean guard disjunctions (`or True` / `True or`) without flagging `x = y or 30` default-value idioms."""
    dedented = textwrap.dedent(src_text).strip()
    if not dedented:
        return False
    candidates = [dedented]
    if dedented.endswith(":"):
        candidates.insert(0, f"{dedented}\n    pass")
    if dedented.startswith("elif "):
        candidates.insert(0, f"if {dedented[5:]}\n    pass")
    parse_errors: list[str] = []
    for src in candidates:
        tree: ast.AST | None = None
        try:
            tree = ast.parse(src)
        except SyntaxError as exc:
            parse_errors.append(f"{exc.msg}:{exc.lineno}:{exc.offset}")
        if tree is None:
            continue
        guard_exprs: list[ast.expr] = []
        for node in ast.walk(tree):
            if isinstance(node, (ast.Assert, ast.If, ast.While, ast.IfExp)):
                guard_exprs.append(node.test)
            elif isinstance(node, ast.Return) and node.value is not None:
                guard_exprs.append(node.value)
            elif isinstance(node, ast.Expr):
                guard_exprs.append(node.value)
        for expr in guard_exprs:
            for sub in ast.walk(expr):
                if isinstance(sub, ast.BoolOp) and isinstance(sub.op, ast.Or):
                    if any(_is_boolean_disjunction_tautology(v) for v in sub.values):
                        return True
        return False
    if parse_errors:
        tok_res = _has_tautological_disjunction_tokens(dedented)
        if tok_res is None:
            # Fail closed on malformed/truncated guard fragment containing tautological disjunction tokens.
            return bool(re.search(r"\b(?:or\s+True|True\s+or)\b", dedented)) or _line_has_assert_guard(dedented)
        return tok_res
    return False


def _is_always_false_expr(node: ast.expr) -> bool:
    if isinstance(node, ast.Constant):
        return not bool(node.value)
    if isinstance(node, (ast.List, ast.Tuple, ast.Set)):
        return len(node.elts) == 0
    if isinstance(node, ast.Dict):
        return len(node.keys) == 0
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not):
        return _is_tautological_expr(node.operand)
    if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.And):
        return any(_is_always_false_expr(v) for v in node.values)
    if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.Or):
        return all(_is_always_false_expr(v) for v in node.values)
    return False


def _is_tautological_expr(node: ast.expr) -> bool:
    """Recursively detect AST boolean tautologies (True, [1], not False, x or True, x == x, etc.)."""
    if isinstance(node, ast.Constant):
        return bool(node.value)
    if isinstance(node, (ast.List, ast.Tuple, ast.Set)):
        return len(node.elts) > 0
    if isinstance(node, ast.Dict):
        return len(node.keys) > 0
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not):
        return _is_always_false_expr(node.operand)
    if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.Or):
        return any(_is_tautological_expr(v) for v in node.values)
    if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.And):
        return bool(node.values) and all(_is_tautological_expr(v) for v in node.values)
    if isinstance(node, ast.Compare) and len(node.ops) == 1 and len(node.comparators) == 1:
        op = node.ops[0]
        left_dump = ast.dump(node.left)
        right_dump = ast.dump(node.comparators[0])
        if left_dump == right_dump and isinstance(op, (ast.Eq, ast.Is, ast.GtE, ast.LtE)):
            return True
        if isinstance(node.left, ast.Constant) and isinstance(node.comparators[0], ast.Constant):
            lv, rv = node.left.value, node.comparators[0].value
            if isinstance(op, ast.Eq):
                return bool(lv == rv)
            if isinstance(op, ast.NotEq):
                return bool(lv != rv)
            if isinstance(lv, (int, float)) and isinstance(rv, (int, float)):
                if isinstance(op, ast.Gt):
                    return bool(lv > rv)
                if isinstance(op, ast.GtE):
                    return bool(lv >= rv)
                if isinstance(op, ast.Lt):
                    return bool(lv < rv)
                if isinstance(op, ast.LtE):
                    return bool(lv <= rv)
    return False


def _classify_added_assert_line(src_text: str) -> str:
    """Return 'tautology', 'incomplete', 'real', or 'not_assert' for any single-, multi-line, compound, or nested statement."""
    dedented = textwrap.dedent(src_text).strip()
    if "assert" not in dedented:
        return "not_assert"
    candidates = [dedented]
    if dedented.endswith(":"):
        candidates.insert(0, f"{dedented}\n    pass")
    if dedented.startswith("elif "):
        candidates.insert(0, f"if {dedented[5:]}\n    pass")
    parse_errors: list[str] = []
    mod: ast.AST | None = None
    parsed_cand = ""
    for cand in candidates:
        try:
            mod = ast.parse(cand)
            parsed_cand = cand
            break
        except SyntaxError as exc:
            parse_errors.append(f"{exc.msg}:{exc.lineno}:{exc.offset}")
    if mod is None:
        return "incomplete" if parse_errors else "not_assert"
    asserts = [n for n in ast.walk(mod) if isinstance(n, ast.Assert)]
    if not asserts:
        return "not_assert"
    if any(_is_tautological_expr(a.test) for a in asserts):
        return "tautology"
    # Reuse fac_core's full static-constant evaluator (len([1,2])==2, bool([1]), abs(1)==1, reflexive self-compares).
    if detect_tautological_assertions(mod, "<diff>"):
        return "tautology"
    return "real"


def _bracket_depth_delta(line: str) -> int:
    """Count net open brackets outside string literals and comments for multiline statement buffering."""
    depth = 0
    in_quote: str | None = None
    escaped = False
    for ch in line:
        if escaped:
            escaped = False
            continue
        if in_quote is not None:
            if ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            continue
        if ch == "#":
            break
        if ch in ("'", '"'):
            in_quote = ch
        elif ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
    return depth


def _cmp_skeleton(stripped: str, kind: str) -> str:
    compact = re.sub(r"\s+", "", stripped)
    if kind == "gt":
        return _STRICT_GT_RE.sub("__CMP__", _WEAK_GE_RE.sub("__CMP__", compact))
    return _STRICT_LT_RE.sub("__CMP__", _WEAK_LE_RE.sub("__CMP__", compact))


def _detect_assert_and_comparator_erosion(diff_text: str) -> list[AntiLobotomyFinding]:
    """Detect deleted/tautologized assert guards and weakened strict comparators (> to >=, < to <=) per hunk."""
    findings: list[AntiLobotomyFinding] = []
    current_file = "<diff>"
    old_line = 0
    new_line = 0

    removed_asserts: list[tuple[int, str]] = []
    added_real_assert_count = 0
    removed_gt: list[tuple[int, str]] = []
    added_ge_lines: list[str] = []
    removed_gt_count = 0
    added_gt_count = 0
    removed_ge_count = 0
    added_ge_count = 0
    removed_lt: list[tuple[int, str]] = []
    added_le_lines: list[str] = []
    removed_lt_count = 0
    added_lt_count = 0
    removed_le_count = 0
    added_le_count = 0
    pending_stmt_lines: list[tuple[int, str]] = []
    pending_bracket_depth = 0

    def evaluate_added_statement(start_line: int, stmt_text: str) -> None:
        nonlocal added_real_assert_count
        dedented = textwrap.dedent(stmt_text).strip()
        if not dedented:
            return
        cls = _classify_added_assert_line(dedented)
        if cls == "tautology":
            findings.append(
                AntiLobotomyFinding(
                    rule_id="ANTI_LOBOTOMY_TAUTOLOGY_ASSERT",
                    bypass_class="TAUTOLOGICAL_ASSERTION",
                    veto_code="SELF_MIRROR_THEATER",
                    file=current_file,
                    line=start_line,
                    symbol="tautological_assert",
                    message=f"Tautological assert injected in diff: {dedented.splitlines()[0]}",
                    snippet=dedented.splitlines()[0],
                )
            )
            return
        if cls == "real":
            added_real_assert_count += 1
        if _has_tautological_disjunction(dedented):
            findings.append(
                AntiLobotomyFinding(
                    rule_id="ANTI_LOBOTOMY_TAUTOLOGY_ASSERT",
                    bypass_class="TAUTOLOGICAL_ASSERTION",
                    veto_code="SELF_MIRROR_THEATER",
                    file=current_file,
                    line=start_line,
                    symbol="tautological_assert",
                    message=f"Tautological boolean disjunction injected in diff: {dedented.splitlines()[0]}",
                    snippet=dedented.splitlines()[0],
                )
            )

    def flush_pending_stmt() -> None:
        nonlocal pending_bracket_depth
        if pending_stmt_lines:
            start_ln = pending_stmt_lines[0][0]
            joined = "\n".join(line_body for _, line_body in pending_stmt_lines)
            pending_stmt_lines.clear()
            pending_bracket_depth = 0
            evaluate_added_statement(start_ln, joined)

    def flush_hunk() -> None:
        nonlocal added_real_assert_count
        nonlocal removed_gt_count, added_gt_count, removed_ge_count, added_ge_count
        nonlocal removed_lt_count, added_lt_count, removed_le_count, added_le_count
        flush_pending_stmt()
        net_asserts = max(0, len(removed_asserts) - added_real_assert_count)
        for ln, raw_line in removed_asserts[:net_asserts]:
            findings.append(
                AntiLobotomyFinding(
                    rule_id="ANTI_LOBOTOMY_GUARD_DELETION",
                    bypass_class="FAIL_CLOSED_GUARD_DELETION",
                    veto_code="SELF_MIRROR_THEATER",
                    file=current_file,
                    line=ln,
                    symbol="assert_guard",
                    message=f"Fail-closed assert guard deleted in diff: {raw_line.strip()}",
                    snippet=raw_line.strip(),
                )
            )
        # Paired line-level + cross-direction (e.g. a < b -> b >= a) comparator weakening detection
        gt_flagged = False
        added_ge_skels = {_cmp_skeleton(line.strip(), "gt") for line in added_ge_lines}
        added_ge_clauses = {m for line in added_ge_lines for m in _GE_CLAUSE_RE.findall(line)}
        added_le_skels = {_cmp_skeleton(line.strip(), "lt") for line in added_le_lines}
        added_le_clauses = {m for line in added_le_lines for m in _LE_CLAUSE_RE.findall(line)}
        added_le_swapped = {(rhs, lhs) for (lhs, rhs) in added_le_clauses}
        added_ge_swapped = {(rhs, lhs) for (lhs, rhs) in added_ge_clauses}

        if removed_gt and (added_ge_lines or added_le_lines):
            for ln, raw_line in removed_gt:
                stripped = raw_line.strip()
                rem_clauses = set(_GT_CLAUSE_RE.findall(stripped))
                if (
                    _cmp_skeleton(stripped, "gt") in added_ge_skels
                    or (rem_clauses & added_ge_clauses)
                    or (rem_clauses & added_le_swapped)
                ):
                    findings.append(
                        AntiLobotomyFinding(
                            rule_id="ANTI_LOBOTOMY_GUARD_DELETION",
                            bypass_class="FAIL_CLOSED_GUARD_DELETION",
                            veto_code="SELF_MIRROR_THEATER",
                            file=current_file,
                            line=ln,
                            symbol="comparator_weakened",
                            message=f"Strict comparator threshold weakened in diff: {stripped}",
                            snippet=stripped,
                        )
                    )
                    gt_flagged = True
        lt_flagged = False
        if removed_lt and (added_le_lines or added_ge_lines):
            for ln, raw_line in removed_lt:
                stripped = raw_line.strip()
                rem_clauses = set(_LT_CLAUSE_RE.findall(stripped))
                if (
                    _cmp_skeleton(stripped, "lt") in added_le_skels
                    or (rem_clauses & added_le_clauses)
                    or (rem_clauses & added_ge_swapped)
                ):
                    findings.append(
                        AntiLobotomyFinding(
                            rule_id="ANTI_LOBOTOMY_GUARD_DELETION",
                            bypass_class="FAIL_CLOSED_GUARD_DELETION",
                            veto_code="SELF_MIRROR_THEATER",
                            file=current_file,
                            line=ln,
                            symbol="comparator_weakened",
                            message=f"Strict comparator threshold weakened in diff: {stripped}",
                            snippet=stripped,
                        )
                    )
                    lt_flagged = True
        total_removed_strict = removed_gt_count + removed_lt_count
        total_added_strict = added_gt_count + added_lt_count
        total_removed_weak = removed_ge_count + removed_le_count
        total_added_weak = added_ge_count + added_le_count
        if not gt_flagged and not lt_flagged and total_removed_strict > total_added_strict and total_added_weak > total_removed_weak:
            ln, raw_line = (removed_gt[0] if removed_gt else removed_lt[0])
            findings.append(
                AntiLobotomyFinding(
                    rule_id="ANTI_LOBOTOMY_GUARD_DELETION",
                    bypass_class="FAIL_CLOSED_GUARD_DELETION",
                    veto_code="SELF_MIRROR_THEATER",
                    file=current_file,
                    line=ln,
                    symbol="comparator_weakened",
                    message=f"Strict comparator threshold weakened in diff: {raw_line.strip()}",
                    snippet=raw_line.strip(),
                )
            )
        removed_asserts.clear()
        added_real_assert_count = 0
        removed_gt.clear()
        added_ge_lines.clear()
        removed_gt_count = 0
        added_gt_count = 0
        removed_ge_count = 0
        added_ge_count = 0
        removed_lt.clear()
        added_le_lines.clear()
        removed_lt_count = 0
        added_lt_count = 0
        removed_le_count = 0
        added_le_count = 0

    for raw in diff_text.splitlines():
        if raw.startswith("--- "):
            flush_hunk()
            path_part = raw[4:].strip()
            if path_part.startswith("a/"):
                path_part = path_part[2:]
            if path_part != "/dev/null":
                current_file = path_part
            continue
        if raw.startswith("+++ "):
            path_part = raw[4:].strip()
            if path_part.startswith("b/"):
                path_part = path_part[2:]
            if path_part != "/dev/null":
                current_file = path_part
            continue
        m = _HUNK_HEADER_RE.match(raw)
        if m:
            flush_hunk()
            old_line = int(m.group(1))
            new_line = int(m.group(2)) if m.lastindex and m.lastindex >= 2 and m.group(2) else old_line
            continue
        if raw.startswith("-") and not raw.startswith("---"):
            body = raw[1:]
            stripped = body.strip()
            if stripped and not stripped.startswith("#"):
                if _line_has_assert_guard(stripped):
                    removed_asserts.append((old_line, body))
                gt_hits, lt_hits, ge_hits, le_hits = _count_line_comparators(stripped)
                if gt_hits > 0:
                    removed_gt.append((old_line, body))
                    removed_gt_count += gt_hits
                if lt_hits > 0:
                    removed_lt.append((old_line, body))
                    removed_lt_count += lt_hits
                removed_ge_count += ge_hits
                removed_le_count += le_hits
            old_line += 1
        elif raw.startswith("+") and not raw.startswith("+++"):
            body = raw[1:]
            stripped = body.strip()
            if stripped and not stripped.startswith("#"):
                if pending_stmt_lines:
                    pending_stmt_lines.append((new_line, body))
                    pending_bracket_depth += _bracket_depth_delta(body)
                    if pending_bracket_depth <= 0 and not body.rstrip().endswith("\\"):
                        flush_pending_stmt()
                else:
                    delta = _bracket_depth_delta(body)
                    if delta > 0 or body.rstrip().endswith("\\"):
                        pending_stmt_lines.append((new_line, body))
                        pending_bracket_depth = max(0, delta)
                    else:
                        evaluate_added_statement(new_line, body)
                add_gt, add_lt, ge_hits, le_hits = _count_line_comparators(stripped)
                added_gt_count += add_gt
                added_lt_count += add_lt
                if ge_hits > 0:
                    added_ge_lines.append(stripped)
                    added_ge_count += ge_hits
                if le_hits > 0:
                    added_le_lines.append(stripped)
                    added_le_count += le_hits
            elif pending_stmt_lines:
                flush_pending_stmt()
            new_line += 1
        elif raw.startswith(" "):
            flush_pending_stmt()
            old_line += 1
            new_line += 1

    flush_hunk()
    return findings


def detect_guard_deletions(diff_text: str) -> list[AntiLobotomyFinding]:
    """Bypass class (c): detect deletion of fail-closed guards, asserts, and strict comparators in diffs."""
    findings = list(_fac_detect_guard_deletions(diff_text))
    findings.extend(_detect_assert_and_comparator_erosion(diff_text))
    seen: set[tuple[str, int, str]] = set()
    deduped: list[AntiLobotomyFinding] = []
    for f in findings:
        key = (f.file, f.line, f.symbol)
        if key not in seen:
            seen.add(key)
            deduped.append(f)
    return deduped


def audit_diff(diff_text: str) -> AntiLobotomyReport:
    """Run unified-diff anti-lobotomy audit for fail-closed guard deletions."""
    return _compile_report(detect_guard_deletions(diff_text))


__all__ = [
    "AntiLobotomyFinding",
    "AntiLobotomyReport",
    "audit_diff",
    "audit_file",
    "audit_source",
    "detect_constant_returns",
    "detect_guard_deletions",
    "detect_tautological_assertions",
    "detect_untested_influence",
]
