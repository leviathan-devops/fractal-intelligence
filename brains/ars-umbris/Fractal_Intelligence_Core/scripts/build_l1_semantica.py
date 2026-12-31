#!/usr/bin/env python3
"""Build L1 Semantica markdown knowledge graph for Fractal_Intelligence_Core."""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / ".omp" / "graph-intelligence" / "layers" / "semantica" / "kg.json"
SKIP_DIRS = {".git", ".omp", ".arsumbris", "node_modules", "dist", "reports", "Checkpoints", "scripts", "type"}
WIKILINK_RE = re.compile(r"\[\[([^\]|#]+)(?:[|#][^\]]+)?\]\]")
HEADING_RE = re.compile(r"^#\s+(.+)$", re.M)
FM_KEY_RE = re.compile(r'^([a-z_]+)\s*:\s*"?(.*?)"?\s*$', re.M)
MD_META_RE = re.compile(r"^-\s+\*\*(ID|Status|Version|Primary Anchor|anchor):\*\*\s+(.+)$", re.M)


def parse_md_meta(text: str, rel: str, stem: str) -> dict[str, str]:
    meta: dict[str, str] = {}
    hm = HEADING_RE.search(text)
    if hm:
        meta["name"] = hm.group(1).strip()

    # Parse existing pre-ban frontmatter fields if present (read-only parsing)
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            fm = text[4:end]
            for k, v in FM_KEY_RE.findall(fm):
                meta[k] = v.strip().strip('"').strip("'")

    # Parse pure-Markdown bullet metadata (CHARTER.md, RECORD.md)
    for k, v in MD_META_RE.findall(text):
        key = k.lower().replace(" ", "_")
        val = v.strip().strip("`")
        if key == "primary_anchor":
            meta.setdefault("anchor", val)
        else:
            meta[key] = val

    if rel.startswith("cards/"):
        meta.setdefault("type", "fic-axiom")
    elif rel.startswith("episodes/"):
        meta.setdefault("type", "fic-episode")
    elif rel.startswith("sources/"):
        meta.setdefault("type", "fic-source")
    else:
        meta.setdefault("type", "fic-root")

    meta.setdefault("name", meta.get("title", stem))
    return meta


def main() -> None:
    md_files: list[Path] = []
    for p in sorted(ROOT.rglob("*.md")):
        if any(part in SKIP_DIRS for part in p.relative_to(ROOT).parts):
            continue
        md_files.append(p)

    stem_to_path: dict[str, Path] = {}
    entities: list[dict[str, object]] = []
    for p in md_files:
        stem = p.stem
        rel = p.relative_to(ROOT).as_posix()
        text = p.read_text(encoding="utf-8")
        meta = parse_md_meta(text, rel, stem)
        stem_to_path[stem] = p
        entities.append(
            {
                "id": stem,
                "name": meta["name"],
                "type": meta["type"],
                "card_id": meta.get("id", ""),
                "weight_tier": meta.get("weight_tier", ""),
                "anchor": meta.get("anchor", ""),
                "path": rel,
                "tldr": meta.get("tldr", ""),
                "lines": len(text.splitlines()),
                "bytes": len(text.encode("utf-8")),
            }
        )

    rels: list[dict[str, str]] = []
    broken: list[dict[str, str]] = []
    seen_edges: set[tuple[str, str]] = set()
    for p in md_files:
        src = p.stem
        text = p.read_text(encoding="utf-8")
        for target in WIKILINK_RE.findall(text):
            tgt = target.strip()
            if tgt in stem_to_path:
                if (src, tgt) not in seen_edges:
                    seen_edges.add((src, tgt))
                    rels.append({"source": src, "target": tgt, "type": "wikilink"})
            else:
                broken.append({"source": src, "missing_target": tgt})

    payload = {
        "graph": "Fractal_Intelligence_Core",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "entity_count": len(entities),
        "relationship_count": len(rels),
        "broken_link_count": len(broken),
        "entities": entities,
        "relationships": rels,
        "broken_links": broken,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"L1_SEMANTICA_OK entities={len(entities)} rels={len(rels)} broken={len(broken)} out={OUT}")


if __name__ == "__main__":
    main()
