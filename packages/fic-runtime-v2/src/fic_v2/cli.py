"""FIC Runtime v2.1 Command-Line Interface: compile, verify, hook, bench."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from fic_v2 import __version__
from fic_v2.ab_harness import LightAcpUnavailableError, run_ab_suite
from fic_v2.boot_injector import _read_stdin_payload, evaluate_hook
from fic_v2.conduit_compiler import (
    DEFAULT_COMPILED_CONDUIT_PATH,
    DEFAULT_CONDUIT_SOURCE_PATH,
    DEFAULT_FIC_GRAPH_DIR,
    DEFAULT_MANIFEST_PATH,
    ConduitCompileError,
    compile_conduit,
    verify_manifest,
)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="fic-v2", description="FIC Runtime v2.1 CLI")
    ap.add_argument("--version", action="version", version=f"fic-v2 {__version__}")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_compile = sub.add_parser("compile", help="Compile FIC L1 conduit via afmc_v2.compiler.compile_file")
    p_compile.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    p_compile.add_argument("--compiled-out", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    p_compile.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    p_compile.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)

    p_verify = sub.add_parser("verify", help="Verify compiled L1 conduit, manifest SHA-256, and 22 certified cards")
    p_verify.add_argument("--conduit", type=Path, default=DEFAULT_CONDUIT_SOURCE_PATH)
    p_verify.add_argument("--compiled", type=Path, default=DEFAULT_COMPILED_CONDUIT_PATH)
    p_verify.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_PATH)
    p_verify.add_argument("--graph-dir", type=Path, default=DEFAULT_FIC_GRAPH_DIR)

    sub.add_parser("hook", help="Execute SessionStart boot injector against stdin JSON payload")

    p_bench = sub.add_parser("bench", help="Run zero-regex :8090 + FASB + pytest coding A/B benchmark")
    p_bench.add_argument("--tasks", nargs="*", default=None)
    p_bench.add_argument("--model", default=None)
    p_bench.add_argument("--timeout-sec", type=float, default=60.0)
    p_bench.add_argument("--concurrency", type=int, default=3)
    p_bench.add_argument("--no-fasb", action="store_true")
    p_bench.add_argument("--out", type=Path, default=None)
    p_bench.add_argument("--out-jsonl", type=Path, default=None)
    p_bench.add_argument("--ephemeral", action="store_true", help="Disable persistent session/resume registry and run isolated ephemeral ACP sessions")

    args = ap.parse_args(argv)
    try:
        if args.cmd == "compile":
            res = compile_conduit(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_out_path=args.compiled_out,
            )
            print(json.dumps({"ok": True, "compiler": res["compiler"], "byte_count": res["byte_count"], "verified_card_count": res["verified_card_count"], "approved_mailbox_card_count": res["approved_mailbox_card_count"]}))
            return 0
        if args.cmd == "verify":
            res = verify_manifest(
                args.conduit,
                args.manifest,
                args.graph_dir,
                compiled_path=args.compiled,
            )
            print(json.dumps({"ok": True, "byte_count": res["byte_count"], "conduit_sha256": res["conduit_sha256"], "verified_card_count": len(res["verified_cards"]), "approved_mailbox_card_count": len(res.get("approved_mailbox_cards", []))}))
            return 0
        if args.cmd == "hook":
            out = evaluate_hook(_read_stdin_payload())
            sys.stdout.write(json.dumps(out, separators=(",", ":")) + "\n")
            return 0
        if args.cmd == "bench":
            res = run_ab_suite(
                task_ids=args.tasks,
                model_id=args.model,
                timeout_sec=args.timeout_sec,
                concurrency=args.concurrency,
                run_fasb=not args.no_fasb,
                out_path=args.out,
                out_jsonl_path=args.out_jsonl,
                ephemeral=args.ephemeral,
            )
            print(json.dumps(res, indent=2))
            return 0
    except (ConduitCompileError, LightAcpUnavailableError, ValueError) as exc:
        sys.stderr.write(f"{exc}\n")
        return 2
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
