#!/usr/bin/env python3
"""FIC Runtime v2.1 Conduit Compiler — delegates strictly to `afmc_v2.compiler.compile_file()`.

Zero parallel parser, zero bypass:
  1. Parses, disk-verifies every @DEEP_REF card (22 certified AU canon cards + 0 pending approved
     au-mailbox cards), and compiles `conduits/fic_l1_boot_conduit.afmc` via `afmc_v2.compiler.compile_file`.
  2. Enforces <= 950 B target / <= 1,024 B hard cap UTF-8 on the COMPILED L1 conduit payload.
  3. Verifies required concept markers and -Infinity veto tokens.
  4. Emits deterministic `fic_l1_boot_conduit.compiled.txt` + `fic_l1_conduit_manifest.json`
     and syncs them into staged Lock-1 plugin `plugins/fic-boot-conduit/assets/`.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def _resolve_repos_root() -> Path:
    env_repos = os.environ.get("FRACTAL_REPOS_DIR", "").strip()
    if env_repos:
        p = Path(env_repos).expanduser()
        if p.is_dir():
            return p
    env_home = os.environ.get("FRACTAL_HOME", "").strip()
    if env_home:
        p = Path(env_home).expanduser() / "repos"
        if p.is_dir():
            return p
    sibling_root = Path(__file__).resolve().parents[3]
    if (sibling_root / "afmc-v2").is_dir() or (sibling_root / "fractal-architecture-core").is_dir():
        return sibling_root
    return Path.home() / "JARVIS_WORKSPACE" / "Antigravity" / "repos"


_REPOS_ROOT = _resolve_repos_root()
AFMC_V2_SRC = _REPOS_ROOT / "afmc-v2" / "src"
FAC_PY_SRC = _REPOS_ROOT / "fractal-architecture-core" / "fac-py" / "src"
for _dep_src in (AFMC_V2_SRC, FAC_PY_SRC):
    if _dep_src.is_dir() and str(_dep_src) not in sys.path:
        sys.path.insert(0, str(_dep_src))

from afmc_v2.compiler import CompiledBundle, compile_file  # noqa: E402
from afmc_v2.grammar import (  # noqa: E402
    AfmcBrokenRefError,
    AfmcError,
    AfmcL1BudgetExceededError,
)
from afmc_v2.link_verifier import DEFAULT_AU_MAILBOX_APPROVED_DIR  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_CONDUIT_SOURCE_PATH = REPO_ROOT / "conduits" / "fic_l1_boot_conduit.afmc"
DEFAULT_COMPILED_CONDUIT_PATH = REPO_ROOT / "conduits" / "fic_l1_boot_conduit.compiled.txt"
DEFAULT_MANIFEST_PATH = REPO_ROOT / "conduits" / "fic_l1_conduit_manifest.json"
DEFAULT_PLUGIN_ASSETS_DIR = REPO_ROOT / "plugins" / "fic-boot-conduit" / "assets"
DEFAULT_FIC_GRAPH_DIR = Path(
    os.path.join(os.environ.get("FRACTAL_AU_DIR", os.path.expanduser("~/.fractal-intelligence/brains/ars-umbris")), "Fractal_Intelligence_Core")
)

HARD_CAP_BYTES = 1024
DEFAULT_TARGET_CAP_BYTES = 950

REQUIRED_VETO_TOKENS = (
    "EXERCISED_EMPTY",
    "ROW_AS_PROOF",
    "SELF_MIRROR_THEATER",
    "HOOK_CWD_DEFECT",
    "UNTESTED_INFLUENCE_H1",
)

REQUIRED_CONCEPT_MARKERS = (
    "parent_before_leaf",
    "ValidMask",
    "Var",
    "-Infinity",
    "au_read_card",
    "Fractal_Intelligence_Core",
    "semantica_query_decisions",
    "fta-eval",
)


class ConduitCompileError(RuntimeError):
    """Raised when an AFMC v2.1 conduit breaches syntax, budget, markers, or disk card anchors."""

    def __init__(self, code: str, detail: str) -> None:
        self.code = code
        self.detail = detail
        super().__init__(f"{code}: {detail}")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _resolve_graph_root(graph_dir: Path) -> Path:
    """`afmc_v2` resolves `<kg_root>/<graph_name>`, so convert `.../Fractal_Intelligence_Core` to its parent."""
    gd = Path(graph_dir).resolve()
    if gd.name == "Fractal_Intelligence_Core":
        return gd.parent
    return gd


def _extract_bundle_cards(bundle: CompiledBundle) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    if bundle.links is None:
        return [], []
    canon = [c.to_dict() for c in bundle.links.deep_ref_cards]
    approved = [c.to_dict() for c in bundle.links.approved_mailbox_cards]
    return canon, approved


def _sync_plugin_assets(
    compiled_bytes: bytes,
    manifest_text: str,
    plugin_assets_dir: Path,
) -> None:
    plugin_assets_dir.mkdir(parents=True, exist_ok=True)
    (plugin_assets_dir / "fic_l1_boot_conduit.compiled.txt").write_bytes(compiled_bytes)
    (plugin_assets_dir / "fic_l1_conduit_manifest.json").write_text(manifest_text, encoding="utf-8")


def _check_markers_and_budget(text: str, byte_count: int, max_bytes: int, label: str) -> int:
    effective_cap = min(HARD_CAP_BYTES, int(max_bytes))
    if byte_count == 0:
        raise ConduitCompileError("CONDUIT_EMPTY", f"Compiled conduit is 0 bytes: {label}")
    if byte_count > HARD_CAP_BYTES:
        raise ConduitCompileError(
            "CONDUIT_HARD_CAP_EXCEEDED",
            f"{label} is {byte_count} bytes > hard cap {HARD_CAP_BYTES} bytes",
        )
    if byte_count > effective_cap:
        raise ConduitCompileError(
            "CONDUIT_TARGET_CAP_EXCEEDED",
            f"{label} is {byte_count} bytes > target cap {effective_cap} bytes",
        )
    missing_markers = [m for m in REQUIRED_CONCEPT_MARKERS if m not in text]
    if missing_markers:
        raise ConduitCompileError(
            "CONDUIT_MISSING_MARKERS",
            f"Missing required AFMC markers: {missing_markers}",
        )
    missing_vetoes = [v for v in REQUIRED_VETO_TOKENS if v not in text]
    if missing_vetoes:
        raise ConduitCompileError(
            "CONDUIT_MISSING_VETOES",
            f"Missing required -Infinity veto tokens: {missing_vetoes}",
        )
    return effective_cap


def compile_conduit(
    conduit_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    manifest_path: Path | None = DEFAULT_MANIFEST_PATH,
    graph_dir: Path = DEFAULT_FIC_GRAPH_DIR,
    *,
    compiled_out_path: Path | None = DEFAULT_COMPILED_CONDUIT_PATH,
    approved_dir: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
    plugin_assets_dir: Path | None = DEFAULT_PLUGIN_ASSETS_DIR,
    max_bytes: int = DEFAULT_TARGET_CAP_BYTES,
    min_cards: int = 22,
    min_approved_cards: int = 0,
) -> dict[str, Any]:
    """Compile an AFMC v2.1 `.afmc` source strictly through `afmc_v2.compiler.compile_file()`."""
    cpath = Path(conduit_path).resolve()
    if not cpath.is_file():
        raise ConduitCompileError("CONDUIT_MISSING", f"Conduit source file not found: {cpath}")

    kg_root = _resolve_graph_root(graph_dir)
    try:
        bundle = compile_file(
            cpath,
            verify_links=True,
            kg_root=kg_root,
            approved_root=Path(approved_dir),
        )
    except AfmcBrokenRefError as exc:
        raise ConduitCompileError("FIC_CARD_NOT_FOUND", str(exc)) from exc
    except AfmcL1BudgetExceededError as exc:
        raise ConduitCompileError("CONDUIT_HARD_CAP_EXCEEDED", str(exc)) from exc
    except AfmcError as exc:
        raise ConduitCompileError(exc.code, str(exc)) from exc

    compiled_bytes = bundle.l1_conduit.encode("utf-8")
    byte_count = len(compiled_bytes)
    effective_cap = _check_markers_and_budget(bundle.l1_conduit, byte_count, max_bytes, cpath.name)

    canon_cards, approved_cards = _extract_bundle_cards(bundle)
    if len(canon_cards) < min_cards:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_DEEP_REFS",
            f"Conduit verified {len(canon_cards)} canon disk cards < required minimum {min_cards}",
        )
    if len(approved_cards) < min_approved_cards:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_APPROVED_CARDS",
            f"Conduit verified {len(approved_cards)} approved mailbox cards < required minimum {min_approved_cards}",
        )
    required_total = min_cards + min_approved_cards
    if len(canon_cards) + len(approved_cards) < required_total:
        raise ConduitCompileError(
            "CONDUIT_INSUFFICIENT_TOTAL_CARDS",
            f"Conduit anchored {len(canon_cards) + len(approved_cards)} total cards < required minimum {required_total}",
        )

    source_raw = cpath.read_bytes()
    compiled_rel = (
        Path(compiled_out_path).resolve().relative_to(REPO_ROOT).as_posix()
        if compiled_out_path is not None and Path(compiled_out_path).resolve().is_relative_to(REPO_ROOT)
        else (str(compiled_out_path) if compiled_out_path is not None else "")
    )
    manifest: dict[str, Any] = {
        "schema": "fic-v2.1-l1-manifest",
        "compiler": "afmc_v2.compiler.compile_file",
        "module": bundle.module.name,
        "module_version": bundle.module.version,
        "source_relpath": (
            cpath.relative_to(REPO_ROOT).as_posix()
            if cpath.is_relative_to(REPO_ROOT)
            else str(cpath)
        ),
        "source_sha256": sha256_bytes(source_raw),
        "compiled_relpath": compiled_rel,
        "conduit_sha256": sha256_bytes(compiled_bytes),
        "byte_count": byte_count,
        "hard_cap_bytes": HARD_CAP_BYTES,
        "target_cap_bytes": effective_cap,
        "graph_dir": str(Path(graph_dir).resolve()),
        "approved_dir": str(Path(approved_dir).resolve()),
        "verified_card_count": len(canon_cards),
        "approved_mailbox_card_count": len(approved_cards),
        "total_anchored_count": len(canon_cards) + len(approved_cards),
        "verified_cards": canon_cards,
        "approved_mailbox_cards": approved_cards,
        "veto_tokens": list(REQUIRED_VETO_TOKENS),
        "deep_ref_hooks": [
            "au_read_card",
            "semantica_query_decisions",
            "jesl-v3-kernel fta-eval",
        ],
        "compiled_at_utc": datetime.now(timezone.utc).isoformat(),
    }

    manifest_text = json.dumps(manifest, indent=2) + "\n"
    if compiled_out_path is not None:
        out_p = Path(compiled_out_path).resolve()
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_bytes(compiled_bytes)
    if manifest_path is not None:
        mpath = Path(manifest_path).resolve()
        mpath.parent.mkdir(parents=True, exist_ok=True)
        mpath.write_text(manifest_text, encoding="utf-8")
    if plugin_assets_dir is not None and compiled_out_path is not None and manifest_path is not None:
        _sync_plugin_assets(compiled_bytes, manifest_text, Path(plugin_assets_dir).resolve())

    return manifest


def _verify_card_entries_on_disk(
    entries: list[dict[str, Any]],
    *,
    label: str,
    root_dir: Path,
) -> dict[str, str]:
    resolved_root = Path(root_dir).resolve()
    stems: list[str] = []
    sha_by_stem: dict[str, str] = {}
    for entry in entries:
        if not isinstance(entry, dict):
            raise ConduitCompileError("MANIFEST_CARD_INVALID", f"{label} entry must be an object")
        stem = str(entry.get("stem") or "").strip()
        relpath = str(entry.get("relpath") or "").strip()
        expected_sha = str(entry.get("sha256") or "").strip()
        if not stem or not relpath or len(expected_sha) != 64:
            raise ConduitCompileError(
                "MANIFEST_CARD_STEM_MISSING",
                f"{label} entry missing stem/relpath/sha256: {entry!r}",
            )
        disk_path = (resolved_root / relpath).resolve()
        if not disk_path.is_relative_to(resolved_root) or not disk_path.is_file():
            raise ConduitCompileError(
                "FIC_CARD_NOT_FOUND",
                f"{label} card {stem!r} missing or escapes canonical graph root {resolved_root}: {relpath!r}",
            )
        actual_sha = sha256_bytes(disk_path.read_bytes())
        if actual_sha != expected_sha:
            raise ConduitCompileError(
                "CARD_SHA_DRIFT",
                f"{label} card {stem!r} SHA drifted on disk: expected={expected_sha} actual={actual_sha}",
            )
        stems.append(stem)
        sha_by_stem[stem] = actual_sha
    if len(stems) != len(set(stems)):
        raise ConduitCompileError("MANIFEST_CARD_INVENTORY_MISMATCH", f"Duplicate stems in {label}: {stems}")
    return sha_by_stem


def verify_manifest(
    conduit_path: Path = DEFAULT_CONDUIT_SOURCE_PATH,
    manifest_path: Path = DEFAULT_MANIFEST_PATH,
    graph_dir: Path = DEFAULT_FIC_GRAPH_DIR,
    *,
    compiled_path: Path = DEFAULT_COMPILED_CONDUIT_PATH,
    approved_dir: Path = DEFAULT_AU_MAILBOX_APPROVED_DIR,
) -> dict[str, Any]:
    """Re-verify source AFMC v2.1 compilation, compiled L1 bytes/SHA-256, and every disk card SHA-256."""
    src_p = Path(conduit_path).resolve()
    comp_p = Path(compiled_path).resolve()
    mpath = Path(manifest_path).resolve()
    if not src_p.is_file() or not comp_p.is_file() or not mpath.is_file():
        raise ConduitCompileError(
            "MANIFEST_OR_CONDUIT_MISSING",
            f"Missing source={src_p.is_file()} compiled={comp_p.is_file()} manifest={mpath.is_file()}",
        )

    try:
        manifest = json.loads(mpath.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ConduitCompileError("MANIFEST_INVALID_JSON", f"Failed to parse manifest {mpath}: {exc}") from exc
    if not isinstance(manifest, dict):
        raise ConduitCompileError("MANIFEST_NOT_OBJECT", "Manifest JSON must be an object")
    if (
        manifest.get("schema") != "fic-v2.1-l1-manifest"
        or manifest.get("compiler") != "afmc_v2.compiler.compile_file"
    ):
        raise ConduitCompileError(
            "MANIFEST_SCHEMA_MISMATCH",
            f"Expected schema='fic-v2.1-l1-manifest' compiler='afmc_v2.compiler.compile_file', "
            f"got schema={manifest.get('schema')!r} compiler={manifest.get('compiler')!r}",
        )

    comp_raw = comp_p.read_bytes()
    try:
        comp_text = comp_raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ConduitCompileError("CONDUIT_INVALID_UTF8", f"Compiled conduit is not valid UTF-8: {exc}") from exc

    actual_comp_sha = sha256_bytes(comp_raw)
    expected_comp_sha = manifest.get("conduit_sha256")
    if not isinstance(expected_comp_sha, str) or not expected_comp_sha or expected_comp_sha != actual_comp_sha:
        raise ConduitCompileError(
            "MANIFEST_SHA_MISMATCH",
            f"Manifest SHA {expected_comp_sha!r} != compiled disk SHA {actual_comp_sha}",
        )
    expected_bytes = manifest.get("byte_count")
    if (
        len(comp_raw) > HARD_CAP_BYTES
        or isinstance(expected_bytes, bool)
        or not isinstance(expected_bytes, int)
        or expected_bytes != len(comp_raw)
    ):
        raise ConduitCompileError(
            "MANIFEST_SIZE_MISMATCH",
            f"Manifest byte_count={expected_bytes!r} vs compiled disk={len(comp_raw)}",
        )

    actual_src_sha = sha256_bytes(src_p.read_bytes())
    expected_src_sha = manifest.get("source_sha256")
    if not isinstance(expected_src_sha, str) or expected_src_sha != actual_src_sha:
        raise ConduitCompileError(
            "MANIFEST_SOURCE_SHA_MISMATCH",
            f"Manifest source_sha256={expected_src_sha!r} != source disk SHA {actual_src_sha}",
        )

    kg_root = _resolve_graph_root(graph_dir)
    verified_cards = manifest.get("verified_cards")
    if not isinstance(verified_cards, list) or not verified_cards:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            "Manifest verified_cards must be a non-empty list",
        )
    verified_shas = _verify_card_entries_on_disk(
        verified_cards, label="verified_cards", root_dir=kg_root / "Fractal_Intelligence_Core"
    )

    approved_cards = manifest.get("approved_mailbox_cards")
    if not isinstance(approved_cards, list):
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            "Manifest approved_mailbox_cards must be a list",
        )
    if approved_cards:
        _verify_card_entries_on_disk(
            approved_cards, label="approved_mailbox_cards", root_dir=Path(approved_dir)
        )

    # Confirm deterministic parity with fresh `afmc_v2.compiler.compile_file()`.
    try:
        fresh = compile_file(src_p, verify_links=True, kg_root=kg_root, approved_root=Path(approved_dir))
    except AfmcError as exc:
        raise ConduitCompileError(exc.code, str(exc)) from exc

    if fresh.sha256 != actual_comp_sha:
        raise ConduitCompileError(
            "COMPILED_OUTPUT_DRIFT",
            f"Recompiling {src_p.name} via afmc-v2 yielded sha={fresh.sha256} != disk sha={actual_comp_sha}",
        )
    declared_target_cap = manifest.get("target_cap_bytes")
    declared_hard_cap = manifest.get("hard_cap_bytes")
    if (
        isinstance(declared_target_cap, bool)
        or declared_target_cap != DEFAULT_TARGET_CAP_BYTES
        or isinstance(declared_hard_cap, bool)
        or declared_hard_cap != HARD_CAP_BYTES
    ):
        raise ConduitCompileError(
            "MANIFEST_CAP_MISMATCH",
            f"Manifest caps must be target={DEFAULT_TARGET_CAP_BYTES} hard={HARD_CAP_BYTES}, "
            f"got target={declared_target_cap!r} hard={declared_hard_cap!r}",
        )
    _check_markers_and_budget(comp_text, len(comp_raw), DEFAULT_TARGET_CAP_BYTES, comp_p.name)

    fresh_canon_stems = {c.stem for c in (fresh.links.deep_ref_cards if fresh.links else ())}
    fresh_approved_stems = {c.stem for c in (fresh.links.approved_mailbox_cards if fresh.links else ())}
    manifest_canon_stems = {str(c["stem"]).strip() for c in verified_cards}
    manifest_approved_stems = {str(c["stem"]).strip() for c in approved_cards}

    if len(manifest_canon_stems) != 22 or len(manifest_approved_stems) != 0:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Expected 22 canon + 0 approved cards (22 total, FIC v1.2), got {len(manifest_canon_stems)}+{len(manifest_approved_stems)}",
        )
    if manifest_canon_stems & manifest_approved_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Duplicate stems across verified_cards and approved_mailbox_cards: {sorted(manifest_canon_stems & manifest_approved_stems)}",
        )
    if manifest_canon_stems != fresh_canon_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Manifest canon stems {sorted(manifest_canon_stems)} != AFMC AST stems {sorted(fresh_canon_stems)}",
        )
    for fresh_card in (fresh.links.deep_ref_cards if fresh.links else ()):
        fresh_disk_sha = sha256_bytes(Path(fresh_card.abs_path).read_bytes())
        if verified_shas.get(fresh_card.stem) != fresh_disk_sha:
            raise ConduitCompileError(
                "CARD_SHA_DRIFT",
                f"Fresh AFMC card {fresh_card.stem!r} SHA {fresh_disk_sha} != manifest SHA {verified_shas.get(fresh_card.stem)!r}",
            )
    if manifest_approved_stems != fresh_approved_stems:
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Manifest approved stems {sorted(manifest_approved_stems)} != AFMC AST stems {sorted(fresh_approved_stems)}",
        )
    declared_canon = manifest.get("verified_card_count")
    declared_approved = manifest.get("approved_mailbox_card_count")
    declared_total = manifest.get("total_anchored_count")
    if (
        isinstance(declared_canon, bool)
        or declared_canon != 22
        or isinstance(declared_approved, bool)
        or declared_approved != 0
        or isinstance(declared_total, bool)
        or declared_total != 22
    ):
        raise ConduitCompileError(
            "MANIFEST_CARD_INVENTORY_MISMATCH",
            f"Declared counts must be 22+0=22, got verified={declared_canon!r} approved={declared_approved!r} total={declared_total!r}",
        )
    return manifest


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compile and verify FIC v2.1 L1 boot conduit via AFMC v2.1")
    parser.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    parser.add_argument("--compiled-out", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    parser.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)
    parser.add_argument("--approved-dir", type=Path, default=DEFAULT_AU_MAILBOX_APPROVED_DIR)
    parser.add_argument("--max-bytes", type=int, default=DEFAULT_TARGET_CAP_BYTES)
    parser.add_argument("--min-cards", type=int, default=22)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args(argv)

    try:
        if args.verify_only:
            res = verify_manifest(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_path=args.compiled_out,
                approved_dir=args.approved_dir,
            )
        else:
            res = compile_conduit(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_out_path=args.compiled_out,
                approved_dir=args.approved_dir,
                max_bytes=args.max_bytes,
                min_cards=args.min_cards,
            )
    except ConduitCompileError as exc:
        sys.stderr.write(f"{exc}\n")
        return 2

    print(
        json.dumps(
            {
                "ok": True,
                "compiler": res.get("compiler"),
                "byte_count": res["byte_count"],
                "conduit_sha256": res["conduit_sha256"],
                "verified_card_count": len(res["verified_cards"]),
                "approved_mailbox_card_count": len(res.get("approved_mailbox_cards", [])),
                "total_anchored_count": res.get("total_anchored_count", len(res["verified_cards"])),
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
