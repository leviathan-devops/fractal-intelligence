"""AFMC v2.1 Compact L1 Conduit Compiler with Hard <= 1,024 Byte Budget Cap."""
from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path

from afmc_v2.grammar import (
    AfmcL1BudgetExceededError,
    AfmcSyntaxError,
    ModuleNode,
    expr_to_compact_str,
)
from afmc_v2.link_verifier import (
    DEFAULT_AU_MAILBOX_APPROVED_DIR,
    DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    LinkVerificationResult,
    verify_refs,
)
from afmc_v2.parser import parse_afmc

L1_HARD_BUDGET_BYTES = 1024

_COMPACT_CARD_RE = re.compile(r"fic-(ax|ep)-(\d{2})(?:-|$)", re.I)
_APPROVED_TAG_RE = re.compile(r"fic-(ax|ep)-(\d{2})(?:-|_|$)", re.I)


@dataclass(frozen=True)
class CompiledBundle:
    module: ModuleNode
    target_name: str
    l1_conduit: str
    l1_bytes: int
    budget_cap_bytes: int
    sha256: str
    links: LinkVerificationResult | None
    verified: bool = True
    verify_links_bypassed: bool = False


def _pick_target(module: ModuleNode, target_override: str | None) -> tuple[str, int]:
    target_name = target_override or "default"
    budget_cap = L1_HARD_BUDGET_BYTES

    if module.targets:
        chosen = module.targets[0]
        if target_override:
            matched = next((t for t in module.targets if t.name == target_override), None)
            if matched is None:
                declared = ", ".join(t.name for t in module.targets)
                raise AfmcSyntaxError(
                    f"AFMC_UNKNOWN_TARGET: @TARGET '{target_override}' not found (declared: {declared})",
                    line=module.span.line,
                    col=module.span.col,
                )
            chosen = matched
        target_name = chosen.name
        if chosen.budget_bytes is not None:
            if chosen.budget_bytes > L1_HARD_BUDGET_BYTES:
                raise AfmcL1BudgetExceededError(
                    f"@TARGET '{chosen.name}' budget {chosen.budget_bytes}B exceeds hard L1 cap of {L1_HARD_BUDGET_BYTES}B",
                    line=chosen.span.line,
                    col=chosen.span.col,
                )
            if chosen.budget_bytes <= 0:
                raise AfmcL1BudgetExceededError(
                    f"@TARGET '{chosen.name}' budget must be positive, got {chosen.budget_bytes}B",
                    line=chosen.span.line,
                    col=chosen.span.col,
                )
            budget_cap = chosen.budget_bytes

    for conduit in module.conduits:
        if conduit.cap_bytes is not None:
            if conduit.cap_bytes > L1_HARD_BUDGET_BYTES:
                raise AfmcL1BudgetExceededError(
                    f"@CONDUIT '{conduit.name}' cap {conduit.cap_bytes}B exceeds hard L1 cap of {L1_HARD_BUDGET_BYTES}B",
                    line=conduit.span.line,
                    col=conduit.span.col,
                )
            if conduit.cap_bytes <= 0:
                raise AfmcL1BudgetExceededError(
                    f"@CONDUIT '{conduit.name}' cap must be positive, got {conduit.cap_bytes}B",
                    line=conduit.span.line,
                    col=conduit.span.col,
                )
            budget_cap = min(budget_cap, conduit.cap_bytes)

    return (target_name, budget_cap)


def _format_num_ranges(nums: list[int]) -> str:
    if not nums:
        return ""
    sorted_nums = sorted(set(nums))
    runs: list[tuple[int, int]] = []
    start = prev = sorted_nums[0]
    for val in sorted_nums[1:]:
        if val == prev + 1:
            prev = val
        else:
            runs.append((start, prev))
            start = prev = val
    runs.append((start, prev))
    parts: list[str] = []
    for lo, hi in runs:
        if lo == hi:
            parts.append(f"{lo:02d}")
        elif hi == lo + 1:
            parts.append(f"{lo:02d},{hi:02d}")
        else:
            parts.append(f"{lo:02d}..{hi:02d}")
    return ",".join(parts)


def _compact_approved_label(entry: str) -> str:
    stem = Path(entry).stem
    m = _APPROVED_TAG_RE.search(stem)
    if m:
        return f"+{m.group(1).upper()}-{m.group(2)}"
    cleaned = re.sub(r"^\d{4}-\d{2}-\d{2}_\d{2}_[A-Za-z0-9_]+_", "", stem)
    # Strip trailing boilerplate after short prefix (<=18 chars)
    parts = [p for p in cleaned.split("-") if p][:2]
    return "+" + ("-".join(parts) if parts else cleaned[:16])


def _compact_card_index(cards: tuple[str, ...], approved_cards: tuple[str, ...]) -> str:
    groups: dict[str, list[int]] = {}
    others: list[str] = []
    for stem in cards:
        m = _COMPACT_CARD_RE.match(stem)
        if m:
            prefix = m.group(1).upper()
            groups.setdefault(prefix, []).append(int(m.group(2)))
        else:
            others.append(stem)

    parts: list[str] = []
    for prefix in sorted(groups.keys()):
        parts.append(f"{prefix}-{_format_num_ranges(groups[prefix])}")
    parts.extend(others)
    out = ",".join(parts)
    if approved_cards:
        app_labels = [_compact_approved_label(a) for a in approved_cards]
        sep = ";" if out else ""
        out = f"{out}{sep}{','.join(app_labels)}"
    return out


def _emit_l1_conduit(module: ModuleNode, target_name: str, budget_cap: int) -> str:
    """Emit dense, deterministic L1 target machine conduit text."""
    lines: list[str] = []
    ver = f"v{module.version}" if module.version else "v2"

    # When @CONDUIT is present, emit structured compact L1 boot conduit honoring marker & rules.
    if module.conduits:
        primary = module.conduits[0]
        marker = primary.attrs.get("marker")
        if marker:
            lines.append(str(marker))
        else:
            lines.append(f"[AFMC/2.1 {module.name} {ver} @{target_name} CAP={budget_cap}B]")
        for conduit in module.conduits:
            for key in ("solve", "tensor", "veto", "vetoes", "gates"):
                if key not in conduit.attrs or conduit.attrs[key] is None:
                    continue
                val = conduit.attrs[key]
                label = "VETO" if key == "vetoes" else key.upper()
                if isinstance(val, list):
                    lines.append(f"{label}:{'|'.join(str(x) for x in val)}")
                else:
                    lines.append(f"{label}:{val}")
            for key in sorted(conduit.attrs.keys()):
                if key in ("marker", "cap", "solve", "tensor", "veto", "vetoes", "gates"):
                    continue
                val = conduit.attrs[key]
                rendered = "|".join(str(x) for x in val) if isinstance(val, list) else str(val)
                lines.append(f"{key.upper()}:{rendered}")
    else:
        lines.append(f"[AFMC/2 {module.name} {ver} @{target_name}]")

    if module.isas:
        isa_parts = []
        for isa in module.isas:
            kv = ",".join(f"{k}={v}" for k, v in sorted(isa.attrs.items()))
            isa_parts.append(f"{isa.name}({kv})" if kv else isa.name)
        lines.append("ISA:" + ";".join(isa_parts))

    if module.axioms:
        ax_parts = []
        for ax in module.axioms:
            if ax.expr is not None:
                ax_parts.append(f"{ax.name}:{expr_to_compact_str(ax.expr)}")
            else:
                ax_parts.append(f"{ax.name}:{ax.attrs}")
        lines.append("AXIOM:" + ";".join(ax_parts))

    if module.execs:
        ex_parts = []
        for ex in module.execs:
            if ex.expr is not None:
                ex_parts.append(f"{ex.name}={expr_to_compact_str(ex.expr)}")
            else:
                kv = ",".join(f"{k}={v}" for k, v in sorted(ex.attrs.items()))
                ex_parts.append(f"{ex.name}({kv})")
        lines.append("EXEC:" + ";".join(ex_parts))

    if module.gates:
        gt_parts = [f"{g.name}[{g.mode}]" for g in module.gates]
        lines.append("GATE:" + ";".join(gt_parts))

    if module.mpses:
        mp_parts = []
        for m in module.mpses:
            ex_s = expr_to_compact_str(m.expr) if m.expr is not None else "expr"
            mp_parts.append(f"{m.name}:({ex_s})=={m.attrs.get('expected', True)}")
        lines.append("MPSE:" + ";".join(mp_parts))

    if module.verifies:
        vf_parts = [f"{v.name}:{v.kind}" for v in module.verifies]
        lines.append("VERIFY:" + ";".join(vf_parts))

    if module.oracles:
        or_parts = [
            f"{o.name}({o.attrs.get('expect_action', 'ALLOW')}/{o.attrs.get('expect_proof_class', 'RUNTIME_PROVEN')})"
            for o in module.oracles
        ]
        lines.append("ORACLE:" + ";".join(or_parts))

    if module.proof_gates:
        pg_parts = [f"{p.name}[{p.mode}]" for p in module.proof_gates]
        lines.append("PROOF:" + ";".join(pg_parts))

    if module.deep_refs:
        dr_parts: list[str] = []
        for dr in module.deep_refs:
            idx = _compact_card_index(dr.cards, dr.approved_cards)
            dr_parts.append(f"{dr.graph} via {dr.via}[{idx}]")
        lines.append("DEEP_REF:" + ";".join(dr_parts))

    if module.refs:
        rf_parts = [f"{r.name}={Path(r.path).name}" for r in module.refs]
        lines.append("REF:" + ";".join(rf_parts))

    if module.jesl_cards:
        jc_parts = [f"{c.name}(q={len(c.questions)})" for c in module.jesl_cards]
        lines.append("JESL:" + ";".join(jc_parts))

    return "\n".join(lines) + "\n"


def compile_module(
    module: ModuleNode,
    *,
    base_dir: Path | None = None,
    target_override: str | None = None,
    verify_links: bool = True,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> CompiledBundle:
    """Compile a parsed ModuleNode into a budget-enforced L1 conduit (<= 1,024 B)."""
    links: LinkVerificationResult | None = None
    verify_links_bypassed = False
    if verify_links:
        links = verify_refs(
            module,
            base_dir=base_dir,
            kg_root=kg_root,
            approved_root=approved_root,
            raise_on_error=True,
        )
    else:
        verify_links_bypassed = True

    target_name, budget_cap = _pick_target(module, target_override)
    conduit = _emit_l1_conduit(module, target_name, min(budget_cap, L1_HARD_BUDGET_BYTES))
    raw_bytes = conduit.encode("utf-8")
    byte_len = len(raw_bytes)

    if byte_len > budget_cap or byte_len > L1_HARD_BUDGET_BYTES:
        raise AfmcL1BudgetExceededError(
            f"Compiled L1 conduit is {byte_len} bytes, exceeding cap {min(budget_cap, L1_HARD_BUDGET_BYTES)}B "
            f"(hard ceiling {L1_HARD_BUDGET_BYTES}B)",
            line=module.span.line,
            col=module.span.col,
        )

    return CompiledBundle(
        module=module,
        target_name=target_name,
        l1_conduit=conduit,
        l1_bytes=byte_len,
        budget_cap_bytes=min(budget_cap, L1_HARD_BUDGET_BYTES),
        sha256=hashlib.sha256(raw_bytes).hexdigest(),
        links=links,
        verified=not verify_links_bypassed,
        verify_links_bypassed=verify_links_bypassed,
    )


def compile_source(
    source: str,
    *,
    base_dir: Path | None = None,
    target_override: str | None = None,
    verify_links: bool = True,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> CompiledBundle:
    """Parse and compile AFMC v2.1 source text."""
    mod = parse_afmc(source)
    return compile_module(
        mod,
        base_dir=base_dir,
        target_override=target_override,
        verify_links=verify_links,
        kg_root=kg_root,
        approved_root=approved_root,
    )


def compile_file(
    path: Path,
    *,
    target_override: str | None = None,
    verify_links: bool = True,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> CompiledBundle:
    """Read, parse, link-verify, and compile an `.afmc` file."""
    p = Path(path).resolve()
    src = p.read_text(encoding="utf-8")
    return compile_source(
        src,
        base_dir=p.parent,
        target_override=target_override,
        verify_links=verify_links,
        kg_root=kg_root,
        approved_root=approved_root,
    )
