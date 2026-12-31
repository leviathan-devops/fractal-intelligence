"""AFMC v2 Typed AST Grammar, Error Hierarchy, and MPSE MathExpr Lowering."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class SourceSpan:
    """Exact 1-based source location span."""

    line: int
    col: int
    end_line: int | None = None
    end_col: int | None = None

    def format(self) -> str:
        return f"{self.line}:{self.col}"


class AfmcError(Exception):
    """Base fail-closed error for AFMC v2."""

    code: str = "AFMC_ERROR"

    def __init__(self, message: str, *, line: int = 1, col: int = 1, code: str | None = None) -> None:
        if code is not None:
            self.code = code
        self.line = line
        self.col = col
        self.detail = message
        super().__init__(f"{self.code} [{line}:{col}]: {message}")


class AfmcSyntaxError(AfmcError):
    """Fail-closed lexer/parser error with exact line:col diagnostics."""

    code = "AFMC_SYNTAX_ERROR"


class AfmcBrokenRefError(AfmcError):
    """Raised when an @REF target path does not exist on disk."""

    code = "AFMC_BROKEN_REF"

    def __init__(
        self,
        ref_name: str,
        raw_path: str,
        resolved_path: str,
        *,
        line: int = 1,
        col: int = 1,
    ) -> None:
        self.ref_name = ref_name
        self.raw_path = raw_path
        self.resolved_path = resolved_path
        super().__init__(
            f"@REF '{ref_name}' path does not exist on disk: raw={raw_path!r} resolved={resolved_path!r}",
            line=line,
            col=col,
        )


class AfmcL1BudgetExceededError(AfmcError):
    """Raised when compiled L1 target conduit or @TARGET budget exceeds 1,024 bytes."""

    code = "AFMC_L1_BUDGET_EXCEEDED"


class AfmcVerifyError(AfmcError):
    """Raised when @VERIFY / @ORACLE / @PROOF_GATE compilation or execution fails."""

    code = "AFMC_VERIFY_ERROR"


# ---------------------------------------------------------------------------
# Expression AST (for @AXIOM, @MPSE, @VERIFY(kind="mpse"))
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class ExprNode:
    """Base typed expression AST node."""

    span: SourceSpan


@dataclass(frozen=True)
class LiteralExpr(ExprNode):
    value: Any


@dataclass(frozen=True)
class VarExpr(ExprNode):
    name: str


@dataclass(frozen=True)
class UnaryExpr(ExprNode):
    op: str  # "not" | "neg" | "abs"
    operand: ExprNode


@dataclass(frozen=True)
class BinaryExpr(ExprNode):
    op: str  # "add" | "sub" | "mul" | "div" | "eq" | "neq" | "lt" | "lte" | "gt" | "gte" | "and" | "or"
    left: ExprNode
    right: ExprNode


@dataclass(frozen=True)
class ListExpr(ExprNode):
    elements: tuple[ExprNode, ...]


@dataclass(frozen=True)
class DictExpr(ExprNode):
    entries: tuple[tuple[str, ExprNode], ...]


def expr_to_python(expr: ExprNode) -> Any:
    """Evaluate static literal/container ExprNode into Python values."""
    if isinstance(expr, LiteralExpr):
        return expr.value
    if isinstance(expr, ListExpr):
        return [expr_to_python(e) for e in expr.elements]
    if isinstance(expr, DictExpr):
        return {k: expr_to_python(v) for k, v in expr.entries}
    if isinstance(expr, VarExpr):
        return expr.name
    if isinstance(expr, UnaryExpr) and expr.op == "neg" and isinstance(expr.operand, LiteralExpr):
        if isinstance(expr.operand.value, (int, float)):
            return -expr.operand.value
    return expr_to_mpse_ast(expr)


def expr_to_mpse_ast(expr: ExprNode) -> dict[str, Any]:
    """Lower an AFMC ExprNode into a JESL v3 MathExpr AST dict (`_tag`)."""
    if isinstance(expr, LiteralExpr):
        return {"_tag": "literal", "value": expr.value}
    if isinstance(expr, VarExpr):
        return {"_tag": "var", "name": expr.name}
    if isinstance(expr, DictExpr):
        raw = {k: expr_to_python(v) for k, v in expr.entries}
        if "_tag" in raw:
            return raw
        raise AfmcVerifyError(
            f"Dict expression in MPSE expr must include '_tag' or use infix math syntax, got keys={list(raw.keys())}",
            line=expr.span.line,
            col=expr.span.col,
        )
    if isinstance(expr, UnaryExpr):
        if expr.op == "not":
            return {"_tag": "not", "expr": expr_to_mpse_ast(expr.operand)}
        if expr.op == "abs":
            return {"_tag": "abs", "expr": expr_to_mpse_ast(expr.operand)}
        if expr.op == "neg":
            if isinstance(expr.operand, LiteralExpr) and isinstance(expr.operand.value, (int, float)):
                return {"_tag": "literal", "value": -expr.operand.value}
            return {
                "_tag": "sub",
                "left": {"_tag": "literal", "value": 0},
                "right": expr_to_mpse_ast(expr.operand),
            }
    if isinstance(expr, BinaryExpr):
        return {
            "_tag": expr.op,
            "left": expr_to_mpse_ast(expr.left),
            "right": expr_to_mpse_ast(expr.right),
        }
    raise AfmcVerifyError(
        f"Unsupported expression node in MPSE lowering: {type(expr).__name__}",
        line=expr.span.line,
        col=expr.span.col,
    )


def expr_to_compact_str(expr: ExprNode) -> str:
    """Compact human/L1 representation of an ExprNode."""
    if isinstance(expr, LiteralExpr):
        if isinstance(expr.value, bool):
            return "true" if expr.value else "false"
        return repr(expr.value) if isinstance(expr.value, str) else str(expr.value)
    if isinstance(expr, VarExpr):
        return expr.name
    if isinstance(expr, UnaryExpr):
        if expr.op == "not":
            return f"!({expr_to_compact_str(expr.operand)})"
        if expr.op == "abs":
            return f"abs({expr_to_compact_str(expr.operand)})"
        return f"-{expr_to_compact_str(expr.operand)}"
    if isinstance(expr, BinaryExpr):
        op_map = {
            "add": "+",
            "sub": "-",
            "mul": "*",
            "div": "/",
            "eq": "==",
            "neq": "!=",
            "lt": "<",
            "lte": "<=",
            "gt": ">",
            "gte": ">=",
            "and": "&&",
            "or": "||",
        }
        return f"({expr_to_compact_str(expr.left)}{op_map.get(expr.op, expr.op)}{expr_to_compact_str(expr.right)})"
    if isinstance(expr, ListExpr):
        return "[" + ",".join(expr_to_compact_str(e) for e in expr.elements) + "]"
    if isinstance(expr, DictExpr):
        return "{" + ",".join(f"{k}:{expr_to_compact_str(v)}" for k, v in expr.entries) + "}"
    return str(expr)


# ---------------------------------------------------------------------------
# Directive AST Nodes (14 AFMC v2.1 Directives)
# ---------------------------------------------------------------------------

SUPPORTED_DIRECTIVES: frozenset[str] = frozenset(
    {
        "MODULE",
        "ISA",
        "AXIOM",
        "EXEC",
        "GATE",
        "MPSE",
        "JESL_CARD",
        "VERIFY",
        "ORACLE",
        "PROOF_GATE",
        "REF",
        "TARGET",
        "CONDUIT",
        "DEEP_REF",
    }
)


@dataclass(frozen=True)
class TargetNode:
    name: str
    budget_bytes: int | None
    model: str | None
    tier: int | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ConduitNode:
    name: str
    cap_bytes: int | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class DeepRefNode:
    graph: str
    via: str
    cards: tuple[str, ...]
    approved_cards: tuple[str, ...]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class IsaNode:
    name: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class RefNode:
    name: str
    path: str
    kind: str | None
    span: SourceSpan


@dataclass(frozen=True)
class AxiomNode:
    name: str
    expr: ExprNode | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ExecNode:
    name: str
    expr: ExprNode | None
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class GateNode:
    name: str
    mode: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class MpseNode:
    name: str
    expr: ExprNode | None
    raw_attrs: dict[str, ExprNode]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class JeslQuestionNode:
    qid: str
    instructions: str
    expect: str
    true_criteria: str | None
    false_criteria: str | None
    span: SourceSpan


@dataclass(frozen=True)
class JeslCardNode:
    name: str
    questions: tuple[JeslQuestionNode, ...]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class VerifyNode:
    name: str
    kind: str | None
    raw_attrs: dict[str, ExprNode]
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class OracleNode:
    name: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ProofGateNode:
    name: str
    mode: str
    attrs: dict[str, Any]
    span: SourceSpan


@dataclass(frozen=True)
class ModuleNode:
    name: str
    version: str | None
    span: SourceSpan
    targets: tuple[TargetNode, ...] = field(default_factory=tuple)
    isas: tuple[IsaNode, ...] = field(default_factory=tuple)
    refs: tuple[RefNode, ...] = field(default_factory=tuple)
    axioms: tuple[AxiomNode, ...] = field(default_factory=tuple)
    execs: tuple[ExecNode, ...] = field(default_factory=tuple)
    gates: tuple[GateNode, ...] = field(default_factory=tuple)
    mpses: tuple[MpseNode, ...] = field(default_factory=tuple)
    jesl_cards: tuple[JeslCardNode, ...] = field(default_factory=tuple)
    verifies: tuple[VerifyNode, ...] = field(default_factory=tuple)
    oracles: tuple[OracleNode, ...] = field(default_factory=tuple)
    proof_gates: tuple[ProofGateNode, ...] = field(default_factory=tuple)
    conduits: tuple[ConduitNode, ...] = field(default_factory=tuple)
    deep_refs: tuple[DeepRefNode, ...] = field(default_factory=tuple)
