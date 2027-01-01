"""AFMC v2 Recursive-Descent Parser producing a Typed AST with Fail-Closed line:col Errors."""
from __future__ import annotations

from typing import Any

from afmc_v2.grammar import (
    SUPPORTED_DIRECTIVES,
    AfmcSyntaxError,
    AxiomNode,
    BinaryExpr,
    ConduitNode,
    DeepRefNode,
    DictExpr,
    ExecNode,
    ExprNode,
    GateNode,
    IsaNode,
    JeslCardNode,
    JeslQuestionNode,
    ListExpr,
    LiteralExpr,
    ModuleNode,
    MpseNode,
    OracleNode,
    ProofGateNode,
    RefNode,
    SourceSpan,
    TargetNode,
    UnaryExpr,
    VarExpr,
    VerifyNode,
    expr_to_python,
)
from afmc_v2.lexer import Token, tokenize


class _Parser:
    def __init__(self, tokens: list[Token]) -> None:
        self.tokens = tokens
        self.pos = 0

    def cur(self) -> Token:
        return self.tokens[self.pos]

    def peek(self, offset: int = 1) -> Token:
        idx = min(self.pos + offset, len(self.tokens) - 1)
        return self.tokens[idx]

    def advance(self) -> Token:
        tok = self.tokens[self.pos]
        if tok.kind != "EOF":
            self.pos += 1
        return tok

    def error(self, msg: str, tok: Token | None = None) -> AfmcSyntaxError:
        t = tok or self.cur()
        return AfmcSyntaxError(msg, line=t.line, col=t.col)

    def expect(self, kind: str, value: object | None = None) -> Token:
        tok = self.cur()
        if tok.kind != kind:
            raise self.error(f"Expected {kind}, got {tok.kind} ({tok.lexeme!r})", tok)
        if value is not None and tok.value != value:
            raise self.error(f"Expected {value!r}, got {tok.value!r}", tok)
        return self.advance()

    def expect_ident(self, what: str = "identifier") -> Token:
        tok = self.cur()
        if tok.kind != "IDENT":
            raise self.error(f"Expected {what}, got {tok.kind} ({tok.lexeme!r})", tok)
        return self.advance()

    def match(self, kind: str, value: object | None = None) -> Token | None:
        tok = self.cur()
        if tok.kind != kind:
            return None
        if value is not None and tok.value != value:
            return None
        return self.advance()

    # -----------------------------------------------------------------------
    # Expressions (precedence climbing)
    # -----------------------------------------------------------------------

    def parse_expr(self) -> ExprNode:
        return self._parse_or()

    def _parse_or(self) -> ExprNode:
        left = self._parse_and()
        while self.cur().kind == "OP" and self.cur().value == "||":
            self.advance()
            right = self._parse_and()
            left = BinaryExpr(span=left.span, op="or", left=left, right=right)
        return left

    def _parse_and(self) -> ExprNode:
        left = self._parse_eq()
        while self.cur().kind == "OP" and self.cur().value == "&&":
            self.advance()
            right = self._parse_eq()
            left = BinaryExpr(span=left.span, op="and", left=left, right=right)
        return left

    def _parse_eq(self) -> ExprNode:
        left = self._parse_rel()
        while self.cur().kind == "OP" and self.cur().value in ("==", "!="):
            op = "eq" if self.advance().value == "==" else "neq"
            right = self._parse_rel()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_rel(self) -> ExprNode:
        left = self._parse_add()
        op_map = {"<": "lt", "<=": "lte", ">": "gt", ">=": "gte"}
        while self.cur().kind == "OP" and self.cur().value in op_map:
            op = op_map[str(self.advance().value)]
            right = self._parse_add()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_add(self) -> ExprNode:
        left = self._parse_mul()
        while self.cur().kind == "OP" and self.cur().value in ("+", "-"):
            op = "add" if self.advance().value == "+" else "sub"
            right = self._parse_mul()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_mul(self) -> ExprNode:
        left = self._parse_unary()
        while self.cur().kind == "OP" and self.cur().value in ("*", "/"):
            op = "mul" if self.advance().value == "*" else "div"
            right = self._parse_unary()
            left = BinaryExpr(span=left.span, op=op, left=left, right=right)
        return left

    def _parse_unary(self) -> ExprNode:
        tok = self.cur()
        if tok.kind == "OP" and tok.value == "!":
            self.advance()
            return UnaryExpr(span=SourceSpan(tok.line, tok.col), op="not", operand=self._parse_unary())
        if tok.kind == "OP" and tok.value == "-":
            self.advance()
            return UnaryExpr(span=SourceSpan(tok.line, tok.col), op="neg", operand=self._parse_unary())
        return self._parse_primary()

    def _parse_primary(self) -> ExprNode:
        tok = self.cur()
        span = SourceSpan(tok.line, tok.col)
        if tok.kind in ("STRING", "INT", "FLOAT", "BYTES", "BOOL", "NULL"):
            self.advance()
            return LiteralExpr(span=span, value=tok.value)
        if tok.kind == "LPAREN":
            self.advance()
            inner = self.parse_expr()
            self.expect("RPAREN")
            return inner
        if tok.kind == "LBRACK":
            self.advance()
            elems: list[ExprNode] = []
            while self.cur().kind != "RBRACK":
                if self.cur().kind == "EOF":
                    raise self.error("Unterminated list literal '['", tok)
                elems.append(self.parse_expr())
                if not self.match("COMMA"):
                    break
            self.expect("RBRACK")
            return ListExpr(span=span, elements=tuple(elems))
        if tok.kind == "LBRACE":
            return self._parse_dict_expr()
        if tok.kind == "IDENT":
            self.advance()
            # Support abs(x)
            if tok.value == "abs" and self.match("LPAREN"):
                arg = self.parse_expr()
                self.expect("RPAREN")
                return UnaryExpr(span=span, op="abs", operand=arg)
            return VarExpr(span=span, name=str(tok.value))
        raise self.error(f"Unexpected token in expression: {tok.kind} ({tok.lexeme!r})", tok)

    def _parse_dict_expr(self) -> DictExpr:
        open_tok = self.expect("LBRACE")
        entries: list[tuple[str, ExprNode]] = []
        while self.cur().kind != "RBRACE":
            if self.cur().kind == "EOF":
                raise self.error("Unterminated object literal '{'", open_tok)
            key_tok = self.cur()
            if key_tok.kind in ("STRING", "IDENT"):
                self.advance()
                key = str(key_tok.value)
            else:
                raise self.error(f"Expected object key (string or identifier), got {key_tok.kind}", key_tok)
            if not (self.match("COLON") or self.match("OP", "=")):
                raise self.error("Expected ':' or '=' after object key", self.cur())
            val = self.parse_expr()
            entries.append((key, val))
            if not (self.match("COMMA") or self.match("SEMI")):
                break
        self.expect("RBRACE")
        return DictExpr(span=SourceSpan(open_tok.line, open_tok.col), entries=tuple(entries))

    # -----------------------------------------------------------------------
    # Key-value statement blocks inside directives
    # -----------------------------------------------------------------------

    def _parse_kv_block(self) -> tuple[dict[str, ExprNode], dict[str, Any]]:
        open_tok = self.expect("LBRACE")
        raw: dict[str, ExprNode] = {}
        vals: dict[str, Any] = {}
        while self.cur().kind != "RBRACE":
            if self.cur().kind == "EOF":
                raise self.error("Unterminated block '{'", open_tok)
            k_tok = self.expect_ident("attribute key")
            key = str(k_tok.value).lower()
            if not (self.match("OP", "=") or self.match("COLON")):
                raise self.error(f"Expected '=' or ':' after attribute {key!r}", self.cur())
            expr = self.parse_expr()
            raw[key] = expr
            vals[key] = expr_to_python(expr)
            if not (self.match("SEMI") or self.match("COMMA")):
                if self.cur().kind != "RBRACE":
                    raise self.error(f"Expected ';' or ',' after attribute {key!r}", self.cur())
        self.expect("RBRACE")
        return raw, vals

    # -----------------------------------------------------------------------
    # Top-level module & directives
    # -----------------------------------------------------------------------

    def parse_module(self) -> ModuleNode:
        targets: list[TargetNode] = []
        isas: list[IsaNode] = []
        refs: list[RefNode] = []
        axioms: list[AxiomNode] = []
        execs: list[ExecNode] = []
        gates: list[GateNode] = []
        mpses: list[MpseNode] = []
        jesl_cards: list[JeslCardNode] = []
        verifies: list[VerifyNode] = []
        oracles: list[OracleNode] = []
        proof_gates: list[ProofGateNode] = []
        conduits: list[ConduitNode] = []
        deep_refs: list[DeepRefNode] = []

        if self.cur().kind != "DIRECTIVE" or self.cur().value != "MODULE":
            raise self.error("AFMC v2.1 file must begin with @MODULE <name> [VERSION \"...\"]")

        mod_tok = self.advance()
        mod_name = str(self.expect_ident("module name").value)
        version: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "VERSION":
            self.advance()
            version = str(self.expect("STRING").value)

        def dispatch_directive(target_container_close: str | None = None) -> None:
            while True:
                tok = self.cur()
                if target_container_close and tok.kind == target_container_close:
                    self.advance()
                    return
                if tok.kind == "EOF":
                    if target_container_close:
                        raise self.error(f"Expected closing '}}' for @MODULE {mod_name}", mod_tok)
                    return
                if tok.kind != "DIRECTIVE":
                    raise self.error(f"Expected @DIRECTIVE, got {tok.kind} ({tok.lexeme!r})", tok)
                d_tok = self.advance()
                d_name = str(d_tok.value)
                if d_name not in SUPPORTED_DIRECTIVES:
                    raise self.error(f"Unknown AFMC v2.1 directive @{d_name}", d_tok)
                if d_name == "MODULE":
                    raise self.error("Nested or duplicate @MODULE directive is not allowed", d_tok)
                span = SourceSpan(d_tok.line, d_tok.col)

                if d_name == "TARGET":
                    targets.append(self._parse_target(span))
                elif d_name == "ISA":
                    isas.append(self._parse_isa(span))
                elif d_name == "REF":
                    refs.append(self._parse_ref(span))
                elif d_name == "AXIOM":
                    axioms.append(self._parse_axiom(span))
                elif d_name == "EXEC":
                    execs.append(self._parse_exec(span))
                elif d_name == "GATE":
                    gates.append(self._parse_gate(span))
                elif d_name == "MPSE":
                    mpses.append(self._parse_mpse(span))
                elif d_name == "JESL_CARD":
                    jesl_cards.append(self._parse_jesl_card(span))
                elif d_name == "VERIFY":
                    verifies.append(self._parse_verify(span))
                elif d_name == "ORACLE":
                    oracles.append(self._parse_oracle(span))
                elif d_name == "PROOF_GATE":
                    proof_gates.append(self._parse_proof_gate(span))
                elif d_name == "CONDUIT":
                    conduits.append(self._parse_conduit(span))
                elif d_name == "DEEP_REF":
                    deep_refs.append(self._parse_deep_ref(span))

        if self.match("LBRACE"):
            dispatch_directive("RBRACE")
            if self.cur().kind != "EOF":
                raise self.error(f"Unexpected trailing token outside @MODULE block: {self.cur().lexeme!r}")
        elif self.match("SEMI"):
            dispatch_directive(None)
        else:
            raise self.error("Expected '{' or ';' after @MODULE header", self.cur())

        return ModuleNode(
            name=mod_name,
            version=version,
            span=SourceSpan(mod_tok.line, mod_tok.col),
            targets=tuple(targets),
            isas=tuple(isas),
            refs=tuple(refs),
            axioms=tuple(axioms),
            execs=tuple(execs),
            gates=tuple(gates),
            mpses=tuple(mpses),
            jesl_cards=tuple(jesl_cards),
            verifies=tuple(verifies),
            oracles=tuple(oracles),
            proof_gates=tuple(proof_gates),
            conduits=tuple(conduits),
            deep_refs=tuple(deep_refs),
        )

    def _parse_target(self, span: SourceSpan) -> TargetNode:
        name = str(self.expect_ident("target name").value)
        budget: int | None = None
        model: str | None = None
        tier: int | None = None
        attrs: dict[str, Any] = {}

        while self.cur().kind == "IDENT":
            kw = str(self.cur().value).upper()
            if kw == "BUDGET":
                self.advance()
                btok = self.cur()
                if btok.kind not in ("INT", "BYTES"):
                    raise self.error("Expected integer byte budget after BUDGET", btok)
                self.advance()
                budget = int(btok.value)
            elif kw == "MODEL":
                self.advance()
                model = str(self.expect("STRING").value)
            elif kw == "TIER":
                self.advance()
                tier = int(self.expect("INT").value)
            else:
                raise self.error(f"Unexpected keyword {kw!r} in @TARGET header", self.cur())

        if self.cur().kind == "LBRACE":
            _, attrs = self._parse_kv_block()
            if "budget" in attrs and budget is None:
                budget = int(attrs["budget"])
            if "model" in attrs and model is None:
                model = str(attrs["model"])
            if "tier" in attrs and tier is None:
                tier = int(attrs["tier"])
        else:
            self.expect("SEMI")

        return TargetNode(name=name, budget_bytes=budget, model=model, tier=tier, attrs=attrs, span=span)

    def _parse_isa(self, span: SourceSpan) -> IsaNode:
        name = str(self.expect_ident("ISA name").value)
        attrs: dict[str, Any] = {}
        if self.cur().kind == "LBRACE":
            _, attrs = self._parse_kv_block()
        elif self.match("OP", "=") or self.match("COLON"):
            expr = self.parse_expr()
            attrs["value"] = expr_to_python(expr)
            self.expect("SEMI")
        else:
            self.expect("SEMI")
        return IsaNode(name=name, attrs=attrs, span=span)

    def _parse_ref(self, span: SourceSpan) -> RefNode:
        if self.cur().kind == "STRING":
            path = str(self.advance().value)
            name = path
        else:
            name = str(self.expect_ident("@REF name").value)
            if not (self.match("OP", "=") or self.match("COLON")):
                raise self.error("Expected '=' or ':' after @REF name", self.cur())
            path = str(self.expect("STRING").value)
        kind: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "KIND":
            self.advance()
            ktok = self.cur()
            if ktok.kind in ("IDENT", "STRING"):
                self.advance()
                kind = str(ktok.value)
            else:
                raise self.error("Expected KIND identifier or string", ktok)
        self.expect("SEMI")
        return RefNode(name=name, path=path, kind=kind, span=span)

    def _parse_axiom(self, span: SourceSpan) -> AxiomNode:
        name = str(self.expect_ident("axiom name").value)
        expr: ExprNode | None = None
        attrs: dict[str, Any] = {}
        if self.cur().kind == "LBRACE":
            raw, attrs = self._parse_kv_block()
            if "expr" in raw:
                expr = raw["expr"]
        elif self.match("COLON") or self.match("OP", "="):
            expr = self.parse_expr()
            self.expect("SEMI")
        else:
            raise self.error("Expected '{', ':', or '=' after @AXIOM name", self.cur())
        return AxiomNode(name=name, expr=expr, attrs=attrs, span=span)

    def _parse_exec(self, span: SourceSpan) -> ExecNode:
        name = str(self.expect_ident("exec name").value)
        expr: ExprNode | None = None
        attrs: dict[str, Any] = {}
        if self.cur().kind == "LBRACE":
            raw, attrs = self._parse_kv_block()
            if "expr" in raw:
                expr = raw["expr"]
        elif self.match("COLON") or self.match("OP", "="):
            expr = self.parse_expr()
            self.expect("SEMI")
        else:
            raise self.error("Expected '{', ':', or '=' after @EXEC name", self.cur())
        return ExecNode(name=name, expr=expr, attrs=attrs, span=span)

    def _parse_gate(self, span: SourceSpan) -> GateNode:
        name = str(self.expect_ident("gate name").value)
        mode = "FAIL_CLOSED"
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "MODE":
            self.advance()
            mode = str(self.expect_ident("gate mode").value).upper()
        _, attrs = self._parse_kv_block()
        if "mode" in attrs:
            mode = str(attrs["mode"]).upper()
        return GateNode(name=name, mode=mode, attrs=attrs, span=span)

    def _parse_mpse(self, span: SourceSpan) -> MpseNode:
        name = str(self.expect_ident("MPSE block name").value)
        raw, attrs = self._parse_kv_block()
        expr = raw.get("expr") or raw.get("invariant")
        return MpseNode(name=name, expr=expr, raw_attrs=raw, attrs=attrs, span=span)

    def _parse_jesl_card(self, span: SourceSpan) -> JeslCardNode:
        name = str(self.expect_ident("JESL card name").value)
        open_tok = self.expect("LBRACE")
        questions: list[JeslQuestionNode] = []
        attrs: dict[str, Any] = {}

        while self.cur().kind != "RBRACE":
            if self.cur().kind == "EOF":
                raise self.error("Unterminated @JESL_CARD block '{'", open_tok)
            k_tok = self.expect_ident("JESL_CARD directive or key")
            kw = str(k_tok.value).upper()
            if kw == "QUESTION":
                qid = str(self.expect_ident("question id").value)
                instructions = str(self.expect("STRING").value)
                expect_val = "YES"
                true_crit: str | None = None
                false_crit: str | None = None
                if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "EXPECT":
                    self.advance()
                    etok = self.cur()
                    if etok.kind in ("IDENT", "STRING", "BOOL"):
                        self.advance()
                        expect_val = str(etok.value).upper()
                    else:
                        raise self.error("Expected YES/NO/string after EXPECT", etok)
                if (self.cur().kind == "BOOL" and self.cur().value is True) or (
                    self.cur().kind == "IDENT" and str(self.cur().value).upper() == "TRUE"
                ):
                    self.advance()
                    true_crit = str(self.expect("STRING").value)
                if (self.cur().kind == "BOOL" and self.cur().value is False) or (
                    self.cur().kind == "IDENT" and str(self.cur().value).upper() == "FALSE"
                ):
                    self.advance()
                    false_crit = str(self.expect("STRING").value)
                self.expect("SEMI")
                questions.append(
                    JeslQuestionNode(
                        qid=qid,
                        instructions=instructions,
                        expect=expect_val,
                        true_criteria=true_crit,
                        false_criteria=false_crit,
                        span=SourceSpan(k_tok.line, k_tok.col),
                    )
                )
            else:
                key = str(k_tok.value).lower()
                if not (self.match("OP", "=") or self.match("COLON")):
                    raise self.error(f"Expected '=' or ':' after @JESL_CARD key {key!r}", self.cur())
                attrs[key] = expr_to_python(self.parse_expr())
                if not (self.match("SEMI") or self.match("COMMA")):
                    if self.cur().kind != "RBRACE":
                        raise self.error(f"Expected ';' after @JESL_CARD key {key!r}", self.cur())

        self.expect("RBRACE")
        return JeslCardNode(name=name, questions=tuple(questions), attrs=attrs, span=span)

    def _parse_verify(self, span: SourceSpan) -> VerifyNode:
        name = str(self.expect_ident("verify anchor name").value)
        kind: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "KIND":
            self.advance()
            ktok = self.cur()
            if ktok.kind in ("IDENT", "STRING"):
                self.advance()
                kind = str(ktok.value).lower()
            else:
                raise self.error("Expected anchor kind after KIND", ktok)
        raw, attrs = self._parse_kv_block()
        if kind is None and "kind" in attrs:
            kind = str(attrs["kind"]).lower()
        if not kind:
            raise self.error(f"@VERIFY '{name}' must specify KIND (mpse|afmc|stdout|sqlite_outcome|report_gate|hook_cwd|composite)", self.cur())
        return VerifyNode(name=name, kind=kind, raw_attrs=raw, attrs=attrs, span=span)

    def _parse_oracle(self, span: SourceSpan) -> OracleNode:
        name = str(self.expect_ident("oracle name").value)
        _, attrs = self._parse_kv_block()
        return OracleNode(name=name, attrs=attrs, span=span)

    def _parse_proof_gate(self, span: SourceSpan) -> ProofGateNode:
        name = str(self.expect_ident("proof gate name").value)
        mode = "FAIL_CLOSED"
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "MODE":
            self.advance()
            mode = str(self.expect_ident("proof gate mode").value).upper()
        _, attrs = self._parse_kv_block()
        if "mode" in attrs:
            mode = str(attrs["mode"]).upper()
        return ProofGateNode(name=name, mode=mode, attrs=attrs, span=span)

    def _parse_conduit(self, span: SourceSpan) -> ConduitNode:
        name = str(self.expect_ident("conduit name").value)
        cap_bytes: int | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "CAP":
            self.advance()
            btok = self.cur()
            if btok.kind not in ("INT", "BYTES"):
                raise self.error("Expected integer byte cap (e.g. 950B) after CAP", btok)
            self.advance()
            cap_bytes = int(btok.value)
        _, attrs = self._parse_kv_block()
        if "cap" in attrs and cap_bytes is None:
            raw_cap = attrs["cap"]
            if isinstance(raw_cap, bool) or not isinstance(raw_cap, int):
                raise self.error(f"@CONDUIT '{name}' attribute 'cap' must be an integer byte count", self.cur())
            cap_bytes = int(raw_cap)
        return ConduitNode(name=name, cap_bytes=cap_bytes, attrs=attrs, span=span)

    def _parse_deep_ref(self, span: SourceSpan) -> DeepRefNode:
        gtok = self.cur()
        if gtok.kind in ("IDENT", "STRING"):
            self.advance()
            graph = str(gtok.value)
        else:
            raise self.error("Expected graph name after @DEEP_REF", gtok)
        via: str | None = None
        if self.cur().kind == "IDENT" and str(self.cur().value).upper() == "VIA":
            self.advance()
            vtok = self.cur()
            if vtok.kind in ("IDENT", "STRING"):
                self.advance()
                via = str(vtok.value)
            else:
                raise self.error("Expected tool identifier or string after VIA", vtok)
        _, attrs = self._parse_kv_block()
        if via is None and "via" in attrs:
            via = str(attrs["via"])
        if not via:
            raise self.error(f"@DEEP_REF '{graph}' must specify VIA <tool>", self.cur())
        raw_cards = attrs.get("cards", [])
        if not isinstance(raw_cards, list) or not all(isinstance(c, str) and c.strip() for c in raw_cards):
            raise self.error(f"@DEEP_REF '{graph}' attribute 'cards' must be a list of non-empty string stems", self.cur())
        raw_approved = attrs.get("approved_cards", [])
        if not isinstance(raw_approved, list) or not all(isinstance(c, str) and c.strip() for c in raw_approved):
            raise self.error(
                f"@DEEP_REF '{graph}' attribute 'approved_cards' must be a list of non-empty strings",
                self.cur(),
            )
        return DeepRefNode(
            graph=graph,
            via=via,
            cards=tuple(c.strip() for c in raw_cards),
            approved_cards=tuple(c.strip() for c in raw_approved),
            attrs=attrs,
            span=span,
        )


def parse_afmc(source: str) -> ModuleNode:
    """Lex and parse AFMC v2 source text into a typed ModuleNode AST."""
    tokens = tokenize(source)
    parser = _Parser(tokens)
    return parser.parse_module()
