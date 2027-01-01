"""AFMC v2 Fail-Closed Lexer with Exact line:col Span Tracking."""
from __future__ import annotations

from dataclasses import dataclass

from afmc_v2.grammar import AfmcSyntaxError


@dataclass(frozen=True)
class Token:
    kind: str  # DIRECTIVE, IDENT, STRING, INT, FLOAT, BOOL, OP, LBRACE, RBRACE, LBRACK, RBRACK, LPAREN, RPAREN, SEMI, COLON, COMMA, EOF
    value: object
    lexeme: str
    line: int
    col: int


_TWO_CHAR_OPS = {"==", "!=", "<=", ">=", "&&", "||", "->"}
_ONE_CHAR_OPS = set("+-*/<>!=")
_PUNCT_MAP = {
    "{": "LBRACE",
    "}": "RBRACE",
    "[": "LBRACK",
    "]": "RBRACK",
    "(": "LPAREN",
    ")": "RPAREN",
    ";": "SEMI",
    ":": "COLON",
    ",": "COMMA",
}


def tokenize(source: str) -> list[Token]:
    """Tokenize AFMC v2 source into a token stream ending with EOF."""
    tokens: list[Token] = []
    n = len(source)
    i = 0
    line = 1
    col = 1

    def advance(count: int = 1) -> None:
        nonlocal i, line, col
        for _ in range(count):
            if i >= n:
                return
            ch = source[i]
            i += 1
            if ch == "\n":
                line += 1
                col = 1
            else:
                col += 1

    while i < n:
        ch = source[i]

        # Whitespace
        if ch in " \t\r\n":
            advance(1)
            continue

        # Single-line comment // or #
        if source.startswith("//", i) or ch == "#":
            while i < n and source[i] != "\n":
                advance(1)
            continue

        # Block comment /* ... */
        if source.startswith("/*", i):
            start_line, start_col = line, col
            advance(2)
            closed = False
            while i < n:
                if source.startswith("*/", i):
                    advance(2)
                    closed = True
                    break
                advance(1)
            if not closed:
                raise AfmcSyntaxError("Unterminated block comment '/*'", line=start_line, col=start_col)
            continue

        # Directive @NAME
        if ch == "@":
            start_line, start_col = line, col
            advance(1)
            if i >= n or not (source[i].isalpha() or source[i] == "_"):
                raise AfmcSyntaxError("Expected directive identifier after '@'", line=start_line, col=start_col)
            buf: list[str] = []
            while i < n and (source[i].isalnum() or source[i] == "_"):
                buf.append(source[i])
                advance(1)
            name = "".join(buf)
            tokens.append(Token("DIRECTIVE", name.upper(), "@" + name, start_line, start_col))
            continue

        # String literal "..." or '...'
        if ch in ('"', "'"):
            quote = ch
            start_line, start_col = line, col
            advance(1)
            chars: list[str] = []
            closed = False
            while i < n:
                c = source[i]
                if c == "\\":
                    advance(1)
                    if i >= n:
                        raise AfmcSyntaxError("Unterminated escape in string literal", line=start_line, col=start_col)
                    esc = source[i]
                    esc_map = {"n": "\n", "t": "\t", "r": "\r", "\\": "\\", '"': '"', "'": "'"}
                    chars.append(esc_map.get(esc, esc))
                    advance(1)
                    continue
                if c == quote:
                    advance(1)
                    closed = True
                    break
                chars.append(c)
                advance(1)
            if not closed:
                raise AfmcSyntaxError(f"Unterminated string literal ({quote})", line=start_line, col=start_col)
            val = "".join(chars)
            tokens.append(Token("STRING", val, quote + val + quote, start_line, start_col))
            continue

        # Number literal (INT or FLOAT)
        if ch.isdigit():
            start_line, start_col = line, col
            num_chars: list[str] = []
            is_float = False
            while i < n and source[i].isdigit():
                num_chars.append(source[i])
                advance(1)
            if i < n and source[i] == "." and i + 1 < n and source[i + 1].isdigit():
                is_float = True
                num_chars.append(".")
                advance(1)
                while i < n and source[i].isdigit():
                    num_chars.append(source[i])
                    advance(1)
            if i < n and source[i] in ("e", "E"):
                is_float = True
                num_chars.append(source[i])
                advance(1)
                if i < n and source[i] in ("+", "-"):
                    num_chars.append(source[i])
                    advance(1)
                if i >= n or not source[i].isdigit():
                    raise AfmcSyntaxError("Invalid exponent in numeric literal", line=start_line, col=start_col)
                while i < n and source[i].isdigit():
                    num_chars.append(source[i])
                    advance(1)
            # Optional B suffix on integer budget like 1024B
            if not is_float and i < n and source[i] in ("B", "b") and (i + 1 >= n or not (source[i + 1].isalnum() or source[i + 1] == "_")):
                lex_num = "".join(num_chars)
                b_char = source[i]
                advance(1)
                tokens.append(Token("BYTES", int(lex_num), lex_num + b_char, start_line, start_col))
                continue
            if i < n and (source[i].isalpha() or source[i] == "_"):
                raise AfmcSyntaxError(f"Invalid numeric literal suffix starting with {source[i]!r}", line=start_line, col=start_col)
            lex = "".join(num_chars)
            if is_float:
                tokens.append(Token("FLOAT", float(lex), lex, start_line, start_col))
            else:
                tokens.append(Token("INT", int(lex), lex, start_line, start_col))
            continue

        # Identifier / Keyword / Bool / null
        if ch.isalpha() or ch == "_":
            start_line, start_col = line, col
            id_chars: list[str] = []
            while i < n and (source[i].isalnum() or source[i] in ("_", ".")):
                # Do not swallow trailing dot
                if source[i] == "." and (i + 1 >= n or not (source[i + 1].isalnum() or source[i + 1] == "_")):
                    break
                id_chars.append(source[i])
                advance(1)
            lex = "".join(id_chars)
            low = lex.lower()
            if low == "true":
                tokens.append(Token("BOOL", True, lex, start_line, start_col))
            elif low == "false":
                tokens.append(Token("BOOL", False, lex, start_line, start_col))
            elif low in ("null", "none"):
                tokens.append(Token("NULL", None, lex, start_line, start_col))
            else:
                tokens.append(Token("IDENT", lex, lex, start_line, start_col))
            continue

        # Two-char operators
        if i + 1 < n and source[i : i + 2] in _TWO_CHAR_OPS:
            op = source[i : i + 2]
            tokens.append(Token("OP", op, op, line, col))
            advance(2)
            continue

        # Single-char operators
        if ch in _ONE_CHAR_OPS:
            tokens.append(Token("OP", ch, ch, line, col))
            advance(1)
            continue

        # Punctuation
        if ch in _PUNCT_MAP:
            tokens.append(Token(_PUNCT_MAP[ch], ch, ch, line, col))
            advance(1)
            continue

        raise AfmcSyntaxError(f"Unexpected character {ch!r}", line=line, col=col)

    tokens.append(Token("EOF", None, "", line, col))
    return tokens
