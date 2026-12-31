"""AFMC v2.1 Fail-Closed @REF and @DEEP_REF Disk Link Verifier."""
from __future__ import annotations

import os
import hashlib
import re
from dataclasses import dataclass
from pathlib import Path

from afmc_v2.grammar import AfmcBrokenRefError, DeepRefNode, ModuleNode

_LINE_ANCHOR_RE = re.compile(r"#L\d+(?:-L?\d+)?$")

DEFAULT_KNOWLEDGE_GRAPHS_DIR = Path(
    os.environ.get("FRACTAL_AU_DIR", os.path.expanduser("~/.fractal-intelligence/brains/ars-umbris"))
)
DEFAULT_AU_MAILBOX_APPROVED_DIR = Path(
    os.path.join(os.environ.get("FRACTAL_AU_MAILBOX", os.path.expanduser("~/.fractal-intelligence/state/au-mailbox")), "approved")
)


@dataclass(frozen=True)
class ResolvedRef:
    name: str
    raw_path: str
    resolved_path: Path
    exists: bool
    kind: str | None
    line: int
    col: int


@dataclass(frozen=True)
class VerifiedDeepRefCard:
    graph: str
    via: str
    stem: str
    layer: str
    relpath: str
    abs_path: str
    bytes: int
    sha256: str
    status: str  # "CANON_DISK" | "APPROVED_MAILBOX"
    line: int
    col: int

    def to_dict(self) -> dict[str, object]:
        return {
            "graph": self.graph,
            "via": self.via,
            "stem": self.stem,
            "layer": self.layer,
            "relpath": self.relpath,
            "abs_path": self.abs_path,
            "bytes": self.bytes,
            "sha256": self.sha256,
            "status": self.status,
        }


@dataclass(frozen=True)
class LinkVerificationResult:
    ok: bool
    resolved: dict[str, Path]
    details: tuple[ResolvedRef, ...]
    broken: tuple[ResolvedRef, ...]
    deep_ref_cards: tuple[VerifiedDeepRefCard, ...] = ()
    approved_mailbox_cards: tuple[VerifiedDeepRefCard, ...] = ()


def resolve_ref_path(raw_path: str, *, base_dir: Path | None = None) -> Path:
    """Resolve a raw @REF path (supporting file:// URIs, #L line anchors, ~, and relative paths)."""
    cleaned = raw_path.strip()
    if cleaned.startswith("file://"):
        cleaned = cleaned[len("file://") :]
    cleaned = _LINE_ANCHOR_RE.sub("", cleaned)
    p = Path(cleaned).expanduser()
    if not p.is_absolute() and base_dir is not None:
        p = base_dir / p
    return p.resolve(strict=False)


def _sha256_file(path: Path) -> tuple[int, str]:
    raw = path.read_bytes()
    return len(raw), hashlib.sha256(raw).hexdigest()


def _resolve_graph_dir(dr: DeepRefNode, *, base_dir: Path | None, kg_root: Path) -> Path:
    raw_dir = dr.attrs.get("graph_dir")
    if raw_dir:
        return resolve_ref_path(str(raw_dir), base_dir=base_dir)
    return (kg_root / dr.graph).resolve(strict=False)


def _resolve_approved_dir(dr: DeepRefNode, *, base_dir: Path | None, approved_root: Path) -> Path:
    raw_dir = dr.attrs.get("approved_dir")
    if raw_dir:
        return resolve_ref_path(str(raw_dir), base_dir=base_dir)
    return approved_root.resolve(strict=False)


def _verify_deep_ref_card(
    dr: DeepRefNode,
    stem: str,
    graph_dir: Path,
) -> VerifiedDeepRefCard | None:
    for sub in ("cards", "episodes", "sources"):
        cand = graph_dir / sub / f"{stem}.md"
        if cand.is_file():
            nbytes, digest = _sha256_file(cand)
            return VerifiedDeepRefCard(
                graph=dr.graph,
                via=dr.via,
                stem=stem,
                layer=sub,
                relpath=f"{sub}/{stem}.md",
                abs_path=str(cand),
                bytes=nbytes,
                sha256=digest,
                status="CANON_DISK",
                line=dr.span.line,
                col=dr.span.col,
            )
    root_cand = graph_dir / f"{stem}.md"
    if root_cand.is_file():
        nbytes, digest = _sha256_file(root_cand)
        return VerifiedDeepRefCard(
            graph=dr.graph,
            via=dr.via,
            stem=stem,
            layer="root",
            relpath=f"{stem}.md",
            abs_path=str(root_cand),
            bytes=nbytes,
            sha256=digest,
            status="CANON_DISK",
            line=dr.span.line,
            col=dr.span.col,
        )
    return None


def _verify_approved_mailbox_card(
    dr: DeepRefNode,
    entry: str,
    approved_dir: Path,
) -> VerifiedDeepRefCard | None:
    if not approved_dir.is_dir():
        return None
    exact = approved_dir / entry
    if not exact.is_file() and not entry.endswith(".md"):
        exact = approved_dir / f"{entry}.md"
    if exact.is_file():
        nbytes, digest = _sha256_file(exact)
        return VerifiedDeepRefCard(
            graph=dr.graph,
            via=dr.via,
            stem=exact.stem,
            layer="au_mailbox_approved",
            relpath=exact.name,
            abs_path=str(exact),
            bytes=nbytes,
            sha256=digest,
            status="APPROVED_MAILBOX",
            line=dr.span.line,
            col=dr.span.col,
        )
    # Strict exact stem equality only (zero substring fallback matching).
    matches = [p for p in approved_dir.glob("*.md") if p.stem == entry]
    if len(matches) == 1:
        matched = matches[0]
        nbytes, digest = _sha256_file(matched)
        return VerifiedDeepRefCard(
            graph=dr.graph,
            via=dr.via,
            stem=matched.stem,
            layer="au_mailbox_approved",
            relpath=matched.name,
            abs_path=str(matched),
            bytes=nbytes,
            sha256=digest,
            status="APPROVED_MAILBOX",
            line=dr.span.line,
            col=dr.span.col,
        )
    return None


def verify_deep_refs(
    module: ModuleNode,
    *,
    base_dir: Path | None = None,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
    raise_on_error: bool = True,
) -> tuple[tuple[VerifiedDeepRefCard, ...], tuple[VerifiedDeepRefCard, ...], list[ResolvedRef]]:
    """Verify every @DEEP_REF card stem (and optional au-mailbox/approved/ card) on disk."""
    canon_cards: list[VerifiedDeepRefCard] = []
    approved_cards: list[VerifiedDeepRefCard] = []
    broken: list[ResolvedRef] = []

    for dr in module.deep_refs:
        graph_dir = _resolve_graph_dir(dr, base_dir=base_dir, kg_root=kg_root)
        if not graph_dir.is_dir():
            item = ResolvedRef(
                name=f"{dr.graph}",
                raw_path=str(graph_dir),
                resolved_path=graph_dir,
                exists=False,
                kind="deep_ref_graph",
                line=dr.span.line,
                col=dr.span.col,
            )
            broken.append(item)
            if raise_on_error:
                raise AfmcBrokenRefError(
                    f"deep_ref:{dr.graph}",
                    dr.graph,
                    str(graph_dir),
                    line=dr.span.line,
                    col=dr.span.col,
                )
            continue

        for stem in dr.cards:
            verified = _verify_deep_ref_card(dr, stem, graph_dir)
            if verified is not None:
                canon_cards.append(verified)
            else:
                expected_loc = str(graph_dir / "cards" / f"{stem}.md")
                broken.append(
                    ResolvedRef(
                        name=f"{dr.graph}:{stem}",
                        raw_path=stem,
                        resolved_path=Path(expected_loc),
                        exists=False,
                        kind="deep_ref_card",
                        line=dr.span.line,
                        col=dr.span.col,
                    )
                )
                if raise_on_error:
                    raise AfmcBrokenRefError(
                        f"deep_ref:{dr.graph}:{stem}",
                        stem,
                        expected_loc,
                        line=dr.span.line,
                        col=dr.span.col,
                    )

        if dr.approved_cards:
            approved_dir = _resolve_approved_dir(dr, base_dir=base_dir, approved_root=approved_root)
            for entry in dr.approved_cards:
                verified_app = _verify_approved_mailbox_card(dr, entry, approved_dir)
                if verified_app is not None:
                    approved_cards.append(verified_app)
                else:
                    expected_loc = str(approved_dir / entry)
                    broken.append(
                        ResolvedRef(
                            name=f"{dr.graph}:approved:{entry}",
                            raw_path=entry,
                            resolved_path=Path(expected_loc),
                            exists=False,
                            kind="deep_ref_approved",
                            line=dr.span.line,
                            col=dr.span.col,
                        )
                    )
                    if raise_on_error:
                        raise AfmcBrokenRefError(
                            f"deep_ref_approved:{dr.graph}:{entry}",
                            entry,
                            expected_loc,
                            line=dr.span.line,
                            col=dr.span.col,
                        )

    return tuple(canon_cards), tuple(approved_cards), broken


def verify_refs(
    module: ModuleNode,
    *,
    base_dir: Path | None = None,
    kg_root: Path = DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    approved_root: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
    raise_on_error: bool = True,
) -> LinkVerificationResult:
    """Verify every @REF path and every @DEEP_REF disk card in a parsed ModuleNode."""
    resolved_map: dict[str, Path] = {}
    details: list[ResolvedRef] = []
    broken: list[ResolvedRef] = []

    for ref in module.refs:
        resolved = resolve_ref_path(ref.path, base_dir=base_dir)
        exists = resolved.is_file()
        item = ResolvedRef(
            name=ref.name,
            raw_path=ref.path,
            resolved_path=resolved,
            exists=exists,
            kind=ref.kind,
            line=ref.span.line,
            col=ref.span.col,
        )
        details.append(item)
        if exists:
            resolved_map[ref.name] = resolved
        else:
            broken.append(item)
            if raise_on_error:
                raise AfmcBrokenRefError(
                    ref.name,
                    ref.path,
                    str(resolved),
                    line=ref.span.line,
                    col=ref.span.col,
                )

    canon_cards, approved_cards, deep_broken = verify_deep_refs(
        module,
        base_dir=base_dir,
        kg_root=kg_root,
        approved_root=approved_root,
        raise_on_error=raise_on_error,
    )
    for card in (*canon_cards, *approved_cards):
        key = f"{card.graph}:{card.stem}"
        card_path = Path(card.abs_path)
        resolved_map[key] = card_path
        details.append(
            ResolvedRef(
                name=key,
                raw_path=card.stem,
                resolved_path=card_path,
                exists=True,
                kind="deep_ref_card" if card.status == "CANON_DISK" else "deep_ref_approved",
                line=card.line,
                col=card.col,
            )
        )
    broken.extend(deep_broken)

    return LinkVerificationResult(
        ok=len(broken) == 0,
        resolved=resolved_map,
        details=tuple(details),
        broken=tuple(broken),
        deep_ref_cards=canon_cards,
        approved_mailbox_cards=approved_cards,
    )
