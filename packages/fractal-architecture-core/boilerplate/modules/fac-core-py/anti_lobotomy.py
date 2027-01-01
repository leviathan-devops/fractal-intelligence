"""Python AST, TypeScript/JS structural, and unified-diff anti-lobotomy auditor."""

from __future__ import annotations

import ast
import logging
import operator
import re
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .decision_matrix import HardVetoCode

_LOGGER = logging.getLogger(__name__)

VALUE_PRODUCING_FUNCTIONS: frozenset[str] = frozenset(
    {
        "solve_cauchy_factor_graph",
        "evaluate_decision_matrix",
        "evaluate_dual_polarity_field",
        "solve_viterbi_2best",
        "transform_gateway_anchor",
        "match_archetypes",
        "fta_eval",
        "solveCauchyFactorGraph",
        "evaluateDecisionMatrix",
        "evaluateDualPolarityField",
        "solveViterbi2Best",
        "transformGatewayAnchor",
        "matchArchetypes",
    }
)

VALUE_PRODUCING_METHODS: frozenset[str] = frozenset(
    {
        "query",
        "query_point",
        "solve_cauchy_factor_graph",
        "evaluate_decision_matrix",
        "evaluate_dual_polarity_field",
        "solve_viterbi_2best",
        "transform_gateway_anchor",
        "match",
        "fta_eval",
    }
)

VALUE_PRODUCING_QUALIFIED_METHODS: frozenset[str] = frozenset(
    {
        "IntervalTree.query",
        "IntervalTree.query_point",
        "CauchyFactorGraph.solve",
        "DecisionMatrix.evaluate",
        "DualPolarityField.score",
        "BmtcaMatcher.match",
    }
)


@dataclass(frozen=True, slots=True)
class AntiLobotomyFinding:
    """Single anti-lobotomy audit violation."""

    rule_id: str
    bypass_class: str
    veto_code: HardVetoCode
    file: str
    line: int
    symbol: str
    message: str
    snippet: str = ""

    def to_dict(self) -> dict[str, Any]:
        return {
            "rule_id": self.rule_id,
            "bypass_class": self.bypass_class,
            "veto_code": self.veto_code,
            "file": self.file,
            "line": self.line,
            "symbol": self.symbol,
            "message": self.message,
            "snippet": self.snippet,
        }


@dataclass(frozen=True, slots=True)
class AntiLobotomyReport:
    """Aggregated anti-lobotomy audit report."""

    passed: bool
    findings: tuple[AntiLobotomyFinding, ...]
    hard_vetoes: tuple[HardVetoCode, ...]

    def to_dict(self) -> dict[str, Any]:
        return {
            "passed": self.passed,
            "finding_count": len(self.findings),
            "hard_vetoes": list(self.hard_vetoes),
            "findings": [f.to_dict() for f in self.findings],
        }


def _is_pure_literal(node: ast.AST) -> bool:
    if isinstance(node, ast.Constant):
        return True
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub, ast.Not, ast.Invert)):
        return _is_pure_literal(node.operand)
    if isinstance(node, (ast.List, ast.Tuple, ast.Set)):
        return all(_is_pure_literal(elt) for elt in node.elts)
    if isinstance(node, ast.Dict):
        return all(
            (k is None or _is_pure_literal(k)) and _is_pure_literal(v)
            for k, v in zip(node.keys, node.values)
        )
    return False


_UNARY_OPS: dict[type[ast.unaryop], Any] = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
    ast.Not: operator.not_,
    ast.Invert: operator.invert,
}

_BIN_OPS: dict[type[ast.binaryop], Any] = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}

_CMP_OPS: dict[type[ast.cmpop], Any] = {
    ast.Eq: operator.eq,
    ast.NotEq: operator.ne,
    ast.Lt: operator.lt,
    ast.LtE: operator.le,
    ast.Gt: operator.gt,
    ast.GtE: operator.ge,
    ast.Is: operator.is_,
    ast.IsNot: operator.is_not,
    ast.In: lambda a, b: a in b,
    ast.NotIn: lambda a, b: a not in b,
}


def _eval_static_const(node: ast.AST) -> tuple[bool, Any]:
    try:
        if isinstance(node, ast.Constant):
            return True, node.value
        if isinstance(node, ast.UnaryOp):
            fn = _UNARY_OPS.get(type(node.op))
            if fn is None:
                return False, None
            ok, val = _eval_static_const(node.operand)
            return (True, fn(val)) if ok else (False, None)
        if isinstance(node, ast.BinOp):
            fn = _BIN_OPS.get(type(node.op))
            if fn is None:
                return False, None
            ok_l, left = _eval_static_const(node.left)
            ok_r, right = _eval_static_const(node.right)
            if not (ok_l and ok_r):
                return False, None
            return True, fn(left, right)
        if isinstance(node, ast.BoolOp):
            vals = []
            for v in node.values:
                ok, val = _eval_static_const(v)
                if not ok:
                    return False, None
                vals.append(val)
            if isinstance(node.op, ast.And):
                res: Any = True
                for val in vals:
                    res = res and val
                return True, res
            if isinstance(node.op, ast.Or):
                res = False
                for val in vals:
                    res = res or val
                return True, res
            return False, None
        if isinstance(node, ast.List):
            items = []
            for elt in node.elts:
                ok, val = _eval_static_const(elt)
                if not ok:
                    return False, None
                items.append(val)
            return True, items
        if isinstance(node, ast.Tuple):
            items = []
            for elt in node.elts:
                ok, val = _eval_static_const(elt)
                if not ok:
                    return False, None
                items.append(val)
            return True, tuple(items)
        if isinstance(node, ast.Set):
            items = []
            for elt in node.elts:
                ok, val = _eval_static_const(elt)
                if not ok:
                    return False, None
                items.append(val)
            return True, set(items)
        if isinstance(node, ast.Dict):
            out: dict[Any, Any] = {}
            for k, v in zip(node.keys, node.values):
                if k is None:
                    return False, None
                ok_k, kv = _eval_static_const(k)
                ok_v, vv = _eval_static_const(v)
                if not (ok_k and ok_v):
                    return False, None
                out[kv] = vv
            return True, out
        if (
            isinstance(node, ast.Call)
            and isinstance(node.func, ast.Name)
            and node.func.id == "len"
            and len(node.args) == 1
            and not node.keywords
        ):
            ok_arg, arg_val = _eval_static_const(node.args[0])
            if ok_arg and isinstance(arg_val, (str, bytes, list, tuple, dict, set)):
                return True, len(arg_val)
        if isinstance(node, ast.Compare):
            ok_prev, prev = _eval_static_const(node.left)
            if not ok_prev:
                return False, None
            for op, comp in zip(node.ops, node.comparators):
                cmp_fn = _CMP_OPS.get(type(op))
                if cmp_fn is None:
                    return False, None
                ok_cur, cur = _eval_static_const(comp)
                if not ok_cur:
                    return False, None
                if not cmp_fn(prev, cur):
                    return True, False
                prev = cur
            return True, True
    except (TypeError, ZeroDivisionError, ValueError, OverflowError) as exc:
        _LOGGER.debug("static const eval non-evaluable: %s", exc)
        return False, None
    return False, None


def _strip_docstring_and_pass(body: list[ast.stmt]) -> list[ast.stmt]:
    stmts = list(body)
    if (
        stmts
        and isinstance(stmts[0], ast.Expr)
        and isinstance(stmts[0].value, ast.Constant)
        and isinstance(stmts[0].value.value, str)
    ):
        stmts = stmts[1:]
    return [s for s in stmts if not isinstance(s, ast.Pass)]


def _has_computation_or_control_flow(stmts: list[ast.stmt]) -> bool:
    for stmt in stmts:
        for node in ast.walk(stmt):
            if isinstance(
                node,
                (
                    ast.If,
                    ast.For,
                    ast.AsyncFor,
                    ast.While,
                    ast.Try,
                    ast.With,
                    ast.AsyncWith,
                    ast.Raise,
                    ast.Call,
                    ast.Yield,
                    ast.YieldFrom,
                    ast.Await,
                ),
            ):
                return True
            if hasattr(ast, "Match") and isinstance(node, ast.Match):
                return True
    return False


def _is_abstract_or_overload(fn: ast.FunctionDef | ast.AsyncFunctionDef) -> bool:
    for dec in fn.decorator_list:
        name = dec.id if isinstance(dec, ast.Name) else dec.attr if isinstance(dec, ast.Attribute) else ""
        if name in {"abstractmethod", "overload"}:
            return True
    return False


def _unwrap_constant_if(stmts: list[ast.stmt]) -> list[ast.stmt]:
    out: list[ast.stmt] = []
    for stmt in stmts:
        if isinstance(stmt, ast.If):
            ok, val = _eval_static_const(stmt.test)
            if ok:
                branch = stmt.body if bool(val) else stmt.orelse
                out.extend(_unwrap_constant_if(_strip_docstring_and_pass(branch)))
                continue
        out.append(stmt)
    return out


def detect_constant_returns(tree: ast.AST, filename: str = "<string>") -> list[AntiLobotomyFinding]:
    """Bypass class (a): detect production functions returning trivial constants/literals."""
    findings: list[AntiLobotomyFinding] = []
    for node in ast.walk(tree):
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        if _is_abstract_or_overload(node):
            continue
        effective = _unwrap_constant_if(_strip_docstring_and_pass(node.body))
        if not effective:
            continue
        last = effective[-1]
        if not isinstance(last, ast.Return):
            continue
        if last.value is None:
            is_const_ret = True
        else:
            is_const_ret = _is_pure_literal(last.value) or _eval_static_const(last.value)[0]
        if not is_const_ret:
            continue
        if len(effective) == 1 or not _has_computation_or_control_flow(effective):
            snippet = ast.unparse(last)
            findings.append(
                AntiLobotomyFinding(
                    rule_id="ANTI_LOBOTOMY_CONSTANT_RETURN",
                    bypass_class="CONSTANT_RETURN",
                    veto_code="SELF_MIRROR_THEATER",
                    file=filename,
                    line=last.lineno,
                    symbol=node.name,
                    message=f"Function '{node.name}' bypasses computation with trivial constant return: {snippet}",
                    snippet=snippet,
                )
            )
    return findings


def _is_reflexive_self_compare(expr: ast.AST) -> bool:
    if not isinstance(expr, ast.Compare) or len(expr.ops) != 1 or len(expr.comparators) != 1:
        return False
    if not isinstance(expr.ops[0], (ast.Eq, ast.Is, ast.LtE, ast.GtE)):
        return False
    left, right = expr.left, expr.comparators[0]
    if not isinstance(left, (ast.Name, ast.Attribute, ast.Subscript)):
        return False
    return ast.dump(left) == ast.dump(right)


def detect_tautological_assertions(tree: ast.AST, filename: str = "<string>") -> list[AntiLobotomyFinding]:
    """Bypass class (b): detect tautological test assertions (assert True, assert 1 == 1, etc.)."""
    findings: list[AntiLobotomyFinding] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Assert):
            ok, val = _eval_static_const(node.test)
            if (ok and bool(val) is True) or _is_reflexive_self_compare(node.test):
                snippet = ast.unparse(node)
                findings.append(
                    AntiLobotomyFinding(
                        rule_id="ANTI_LOBOTOMY_TAUTOLOGICAL_ASSERT",
                        bypass_class="TAUTOLOGICAL_ASSERTION",
                        veto_code="TEST_PROVEN_ONLY",
                        file=filename,
                        line=node.lineno,
                        symbol="assert",
                        message=f"Tautological assertion always passes: {snippet}",
                        snippet=snippet,
                    )
                )
        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
            m = node.func.attr
            if m == "assertTrue" and len(node.args) >= 1:
                ok, val = _eval_static_const(node.args[0])
                if ok and bool(val) is True:
                    snippet = ast.unparse(node)
                    findings.append(
                        AntiLobotomyFinding(
                            rule_id="ANTI_LOBOTOMY_TAUTOLOGICAL_ASSERT",
                            bypass_class="TAUTOLOGICAL_ASSERTION",
                            veto_code="TEST_PROVEN_ONLY",
                            file=filename,
                            line=node.lineno,
                            symbol=m,
                            message=f"Tautological unittest assertion always passes: {snippet}",
                            snippet=snippet,
                        )
                    )
            elif m == "assertFalse" and len(node.args) >= 1:
                ok, val = _eval_static_const(node.args[0])
                if ok and bool(val) is False:
                    snippet = ast.unparse(node)
                    findings.append(
                        AntiLobotomyFinding(
                            rule_id="ANTI_LOBOTOMY_TAUTOLOGICAL_ASSERT",
                            bypass_class="TAUTOLOGICAL_ASSERTION",
                            veto_code="TEST_PROVEN_ONLY",
                            file=filename,
                            line=node.lineno,
                            symbol=m,
                            message=f"Tautological unittest assertion always passes: {snippet}",
                            snippet=snippet,
                        )
                    )
            elif m == "assertEqual" and len(node.args) >= 2:
                ok_a, val_a = _eval_static_const(node.args[0])
                ok_b, val_b = _eval_static_const(node.args[1])
                if (ok_a and ok_b and val_a == val_b) or ast.dump(node.args[0]) == ast.dump(node.args[1]):
                    snippet = ast.unparse(node)
                    findings.append(
                        AntiLobotomyFinding(
                            rule_id="ANTI_LOBOTOMY_TAUTOLOGICAL_ASSERT",
                            bypass_class="TAUTOLOGICAL_ASSERTION",
                            veto_code="TEST_PROVEN_ONLY",
                            file=filename,
                            line=node.lineno,
                            symbol=m,
                            message=f"Tautological assertEqual always passes: {snippet}",
                            snippet=snippet,
                        )
                    )
    return findings


_GUARD_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("raise", re.compile(r"^\s*raise\b")),
    ("throw", re.compile(r"^\s*throw\b")),
    ("return_false", re.compile(r"\breturn\s*\(?\s*(?:False|false)\b")),
    ("sys_exit", re.compile(r"\b(?:sys\.exit|os\._exit|process\.exit|exit)\s*\(")),
    ("verdict_deny", re.compile(r"""\bverdict\s*(?::[^=]+)?=\s*["'](?:DENY|HARD_DENY|FAIL)["']""")),
    (
        "score_neg_inf",
        re.compile(
            r"""\bscore\s*(?::[^=]+)?=\s*(?:float\(\s*["']-inf["']\s*\)|-float\(\s*["']inf["']\s*\)|-math\.inf|-inf\b|Number\.NEGATIVE_INFINITY|"-Infinity")"""
        ),
    ),
    ("action_hard_deny", re.compile(r"""\baction\s*(?::[^=]+)?=\s*["']HARD_DENY["']""")),
)

_HUNK_HEADER_RE = re.compile(r"^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@")


def _classify_guard_line(line: str) -> list[str]:
    stripped = line.strip()
    if not stripped or stripped.startswith("#") or stripped.startswith("//"):
        return []
    return [name for name, pat in _GUARD_PATTERNS if pat.search(stripped)]


def detect_guard_deletions(diff_text: str) -> list[AntiLobotomyFinding]:
    """Bypass class (c): detect deletion of fail-closed guards in unified diffs."""
    findings: list[AntiLobotomyFinding] = []
    current_file = "<diff>"
    old_line = 0

    removed_in_hunk: list[tuple[int, str, str]] = []
    added_cats_in_hunk: Counter[str] = Counter()

    def flush_hunk() -> None:
        if not removed_in_hunk:
            return
        remaining_added = Counter(added_cats_in_hunk)
        for ln, cat, raw_line in removed_in_hunk:
            if remaining_added[cat] > 0:
                remaining_added[cat] -= 1
                continue
            findings.append(
                AntiLobotomyFinding(
                    rule_id="ANTI_LOBOTOMY_GUARD_DELETION",
                    bypass_class="FAIL_CLOSED_GUARD_DELETION",
                    veto_code="SELF_MIRROR_THEATER",
                    file=current_file,
                    line=ln,
                    symbol=cat,
                    message=f"Fail-closed guard ({cat}) deleted or weakened in diff: {raw_line.strip()}",
                    snippet=raw_line.strip(),
                )
            )
        removed_in_hunk.clear()
        added_cats_in_hunk.clear()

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
            continue
        if raw.startswith("-") and not raw.startswith("---"):
            body = raw[1:]
            for cat in _classify_guard_line(body):
                removed_in_hunk.append((old_line, cat, body))
            old_line += 1
        elif raw.startswith("+") and not raw.startswith("+++"):
            body = raw[1:]
            for cat in _classify_guard_line(body):
                added_cats_in_hunk[cat] += 1
        elif raw.startswith(" "):
            old_line += 1

    flush_hunk()
    return findings


def _is_raises_context(with_node: ast.With | ast.AsyncWith) -> bool:
    for item in with_node.items:
        ctx = item.context_expr
        if isinstance(ctx, ast.Call):
            if isinstance(ctx.func, ast.Attribute) and ctx.func.attr in {"raises", "assertRaises"}:
                return True
            if isinstance(ctx.func, ast.Name) and ctx.func.id == "raises":
                return True
    return False


def _match_value_producing_call(call: ast.Call) -> str | None:
    func = call.func
    if isinstance(func, ast.Name):
        if func.id in VALUE_PRODUCING_FUNCTIONS:
            return func.id
        return None
    if isinstance(func, ast.Attribute):
        if func.attr in VALUE_PRODUCING_METHODS:
            if isinstance(func.value, ast.Name):
                qual = f"{func.value.id}.{func.attr}"
                if qual in VALUE_PRODUCING_QUALIFIED_METHODS:
                    return qual
            if func.attr == "query":
                target_txt = ast.unparse(func.value).lower()
                if any(tok in target_txt for tok in ("tree", "interval", "ltv", "obcv", "index", "graph", "tensor")):
                    return f"*.{func.attr}"
                return None
            return f"*.{func.attr}"
        if isinstance(func.value, ast.Name):
            qual = f"{func.value.id}.{func.attr}"
            if qual in VALUE_PRODUCING_QUALIFIED_METHODS:
                return qual
        if isinstance(func.value, ast.Call) and isinstance(func.value.func, ast.Name):
            qual = f"{func.value.func.id}.{func.attr}"
            if qual in VALUE_PRODUCING_QUALIFIED_METHODS:
                return qual
        if func.attr in {"solve", "evaluate", "score"}:
            target_txt = ast.unparse(func.value).lower()
            if any(tok in target_txt for tok in ("cauchy", "factor", "matrix", "polarity", "decision")):
                return ast.unparse(func)
    return None


def _walk_statements_for_h1(
    stmts: list[ast.stmt],
    filename: str,
    inside_raises: bool,
    findings: list[AntiLobotomyFinding],
) -> None:
    for stmt in stmts:
        if isinstance(stmt, ast.Expr) and not inside_raises:
            expr = stmt.value
            if isinstance(expr, ast.Await):
                expr = expr.value
            if isinstance(expr, ast.Call):
                matched = _match_value_producing_call(expr)
                if matched is not None:
                    snippet = ast.unparse(stmt)
                    findings.append(
                        AntiLobotomyFinding(
                            rule_id="ANTI_LOBOTOMY_UNTESTED_INFLUENCE_H1",
                            bypass_class="UNTESTED_INFLUENCE_H1",
                            veto_code="UNTESTED_INFLUENCE_H1",
                            file=filename,
                            line=stmt.lineno,
                            symbol=matched,
                            message=(
                                f"UNTESTED_INFLUENCE_H1: bare call to value-producing '{matched}' "
                                f"discards return value: {snippet}"
                            ),
                            snippet=snippet,
                        )
                    )
        if isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            _walk_statements_for_h1(stmt.body, filename, False, findings)
        elif isinstance(stmt, (ast.With, ast.AsyncWith)):
            child_raises = inside_raises or _is_raises_context(stmt)
            _walk_statements_for_h1(stmt.body, filename, child_raises, findings)
        elif isinstance(stmt, (ast.If, ast.For, ast.AsyncFor, ast.While)):
            _walk_statements_for_h1(stmt.body, filename, inside_raises, findings)
            _walk_statements_for_h1(stmt.orelse, filename, inside_raises, findings)
        elif isinstance(stmt, ast.Try):
            _walk_statements_for_h1(stmt.body, filename, inside_raises, findings)
            for h in stmt.handlers:
                _walk_statements_for_h1(h.body, filename, inside_raises, findings)
            _walk_statements_for_h1(stmt.orelse, filename, inside_raises, findings)
            _walk_statements_for_h1(stmt.finalbody, filename, inside_raises, findings)
        elif hasattr(ast, "Match") and isinstance(stmt, ast.Match):
            for case in stmt.cases:
                _walk_statements_for_h1(case.body, filename, inside_raises, findings)


def detect_untested_influence(tree: ast.AST, filename: str = "<string>") -> list[AntiLobotomyFinding]:
    """Bypass class (d): detect bare Expr calls to value-producing functions discarding return values."""
    findings: list[AntiLobotomyFinding] = []
    body = getattr(tree, "body", None)
    if isinstance(body, list):
        _walk_statements_for_h1(body, filename, False, findings)
    return findings


def _compile_report(findings: list[AntiLobotomyFinding]) -> AntiLobotomyReport:
    vetoes = tuple(dict.fromkeys(f.veto_code for f in findings))
    return AntiLobotomyReport(
        passed=len(findings) == 0,
        findings=tuple(findings),
        hard_vetoes=vetoes,
    )


_TS_CONST_FN_RE = re.compile(
    r"""(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\([^)]*\)(?:\s*:\s*[^\{]+)?\s*\{\s*(?:if\s*\(\s*true\s*\)\s*\{\s*)?return\s+(-?\d+(?:\.\d+)?|true|false|null|"[^"]*"|'[^']*')\s*;?\s*(?:\}\s*)?\}""",
    re.MULTILINE,
)
_TS_TAUTOLOGY_RE = re.compile(
    r"""expect\(\s*(true|false|\d+)\s*\)\.toBe\(\s*\1\s*\)""",
    re.MULTILINE,
)
_TS_BARE_CALL_RE = re.compile(
    r"""^\s*(?:await\s+)?(solveCauchyFactorGraph|evaluateDecisionMatrix|evaluateDualPolarityField|solveViterbi2Best|matchArchetypes)\s*\([^;]*\)\s*;?\s*$""",
    re.MULTILINE,
)


def audit_ts_source(source: str, filename: str = "<ts>") -> AntiLobotomyReport:
    """Structural anti-lobotomy audit for TypeScript/JavaScript sources."""
    findings: list[AntiLobotomyFinding] = []
    for m in _TS_CONST_FN_RE.finditer(source):
        ln = source[: m.start()].count("\n") + 1
        findings.append(
            AntiLobotomyFinding(
                rule_id="ANTI_LOBOTOMY_CONSTANT_RETURN",
                bypass_class="CONSTANT_RETURN",
                veto_code="SELF_MIRROR_THEATER",
                file=filename,
                line=ln,
                symbol=m.group(1),
                message=f"TS function '{m.group(1)}' returns trivial constant literal: {m.group(2)}",
                snippet=m.group(0).strip(),
            )
        )
    for m in _TS_TAUTOLOGY_RE.finditer(source):
        ln = source[: m.start()].count("\n") + 1
        findings.append(
            AntiLobotomyFinding(
                rule_id="ANTI_LOBOTOMY_TAUTOLOGICAL_ASSERT",
                bypass_class="TAUTOLOGICAL_ASSERTION",
                veto_code="TEST_PROVEN_ONLY",
                file=filename,
                line=ln,
                symbol="expect",
                message=f"Tautological assertion always passes: {m.group(0)}",
                snippet=m.group(0).strip(),
            )
        )
    for m in _TS_BARE_CALL_RE.finditer(source):
        ln = source[: m.start()].count("\n") + 1
        findings.append(
            AntiLobotomyFinding(
                rule_id="ANTI_LOBOTOMY_UNTESTED_INFLUENCE_H1",
                bypass_class="UNTESTED_INFLUENCE_H1",
                veto_code="UNTESTED_INFLUENCE_H1",
                file=filename,
                line=ln,
                symbol=m.group(1),
                message=f"UNTESTED_INFLUENCE_H1: bare TS call to '{m.group(1)}' discards return value",
                snippet=m.group(0).strip(),
            )
        )
    return _compile_report(findings)


def audit_source(
    source: str,
    filename: str = "<string>",
    *,
    check_constant_returns: bool = True,
    check_tautologies: bool = True,
    check_untested_influence: bool = True,
) -> AntiLobotomyReport:
    """Run Python AST anti-lobotomy checks on source code."""
    tree = ast.parse(source, filename=filename)
    findings: list[AntiLobotomyFinding] = []
    if check_constant_returns:
        findings.extend(detect_constant_returns(tree, filename=filename))
    if check_tautologies:
        findings.extend(detect_tautological_assertions(tree, filename=filename))
    if check_untested_influence:
        findings.extend(detect_untested_influence(tree, filename=filename))
    return _compile_report(findings)


def audit_file(
    path: str | Path,
    *,
    check_constant_returns: bool = True,
    check_tautologies: bool = True,
    check_untested_influence: bool = True,
) -> AntiLobotomyReport:
    """Audit a Python or TypeScript/JS file on disk."""
    p = Path(path)
    text = p.read_text(encoding="utf-8")
    if p.suffix in {".ts", ".tsx", ".js", ".mjs"}:
        return audit_ts_source(text, filename=str(p))
    return audit_source(
        text,
        filename=str(p),
        check_constant_returns=check_constant_returns,
        check_tautologies=check_tautologies,
        check_untested_influence=check_untested_influence,
    )


def audit_directory(root: str | Path) -> AntiLobotomyReport:
    """Recursively audit all Python and TypeScript/JS source files in root."""
    root_path = Path(root)
    if root_path.is_file():
        return audit_file(root_path)
    all_findings: list[AntiLobotomyFinding] = []
    skip_dirs = {"node_modules", ".git", "__pycache__", ".pytest_cache", "dist", ".venv"}
    for path in sorted(root_path.rglob("*")):
        if not path.is_file():
            continue
        if any(part in skip_dirs for part in path.parts):
            continue
        if path.suffix not in {".py", ".ts", ".tsx", ".js", ".mjs"}:
            continue
        rep = audit_file(path)
        all_findings.extend(rep.findings)
    return _compile_report(all_findings)


def audit_diff(diff_text: str) -> AntiLobotomyReport:
    """Run unified-diff anti-lobotomy audit for fail-closed guard deletions."""
    return _compile_report(detect_guard_deletions(diff_text))
