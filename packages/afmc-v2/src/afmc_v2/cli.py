"""AFMC v2.1 Command-Line Interface: compile, check, verify-gate, emit-jesl, emit-psycho, bench."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from afmc_v2 import __version__
from afmc_v2.compiler import compile_file
from afmc_v2.grammar import AfmcError
from afmc_v2.link_verifier import verify_refs
from afmc_v2.parser import parse_afmc
from afmc_v2.semantic_judge import (
    load_coding_benchmark_tasks,
    resolve_dynamic_light_model,
)
from afmc_v2.verify_compiler import (
    compile_fta_payload,
    compile_psychoscript_workflow,
    compile_workflow_doc,
    eval_jesl_fta,
    evaluate_bundle_with_fac,
    run_psychoscript_verification,
    validate_jesl_workflow,
)


def _load_module(path: Path):
    p = path.resolve()
    return parse_afmc(p.read_text(encoding="utf-8")), p.parent


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="afmc-v2", description="AFMC v2.1 Compiler & afmc-test Verification CLI")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_compile = sub.add_parser("compile", help="Compile .afmc into <= 1,024B L1 conduit")
    p_compile.add_argument("file", type=Path)
    p_compile.add_argument("--target", type=str, default=None)
    p_compile.add_argument("--kg-root", type=Path, default=None)
    p_compile.add_argument("--out", type=Path, default=None)
    p_compile.add_argument("--json", action="store_true")

    p_check = sub.add_parser("check", help="Parse, verify @REF/@DEEP_REF links, check L1 budget & FAC/verification schemas")
    p_check.add_argument("file", type=Path)
    p_check.add_argument("--kg-root", type=Path, default=None)
    p_check.add_argument("--json", action="store_true")

    p_vgate = sub.add_parser("verify-gate", help="Run live JESL v3 fta-eval, FAC DecisionMatrix, workflow validate, and optional Psychoscript")
    p_vgate.add_argument("file", type=Path)
    p_vgate.add_argument("--gate", type=str, default=None)
    p_vgate.add_argument("--live-8090", action="store_true")
    p_vgate.add_argument("--run-psycho", action="store_true")
    p_vgate.add_argument("--json", action="store_true")

    p_jesl = sub.add_parser("emit-jesl", help="Emit JESL v3 GatewayAnchorSpec or trident-workflow-v1 JSON")
    p_jesl.add_argument("file", type=Path)
    p_jesl.add_argument("--mode", choices=["anchor", "workflow"], default="workflow")
    p_jesl.add_argument("--gate", type=str, default=None)
    p_jesl.add_argument("--out", type=Path, default=None)

    p_psycho = sub.add_parser("emit-psycho", help="Emit durable Psychoscript JS verification workflow")
    p_psycho.add_argument("file", type=Path)
    p_psycho.add_argument("--gate", type=str, default=None)
    p_psycho.add_argument("--out", type=Path, default=None)

    p_bench = sub.add_parser("bench", help="Run zero-regex :8090 + FASB + pytest multi-turn coding A/B benchmark")
    p_bench.add_argument("file", type=Path, nargs="?", default=None)
    p_bench.add_argument("--model", type=str, default=None)
    p_bench.add_argument("--trials", type=int, default=6)
    p_bench.add_argument("--timeout", type=float, default=120.0)
    p_bench.add_argument("--concurrency", type=int, default=3)
    p_bench.add_argument("--no-fasb", action="store_true")
    p_bench.add_argument("--out", type=Path, default=None)
    p_bench.add_argument("--dry-check", action="store_true")
    p_bench.add_argument("--ephemeral", action="store_true", help="Disable persistent session/resume registry and run isolated ephemeral ACP sessions")

    ap.add_argument("--version", action="version", version=f"afmc-v2 {__version__}")

    args = ap.parse_args(argv)

    try:
        if args.cmd == "compile":
            kg_kw = {"kg_root": args.kg_root} if args.kg_root is not None else {}
            bundle = compile_file(args.file, target_override=args.target, verify_links=True, **kg_kw)
            if bundle.verify_links_bypassed or not bundle.verified:
                sys.stderr.write("AFMC_VERIFY_LINKS_BYPASSED: production compile refuses unverified bundle\n")
                return 2
            fac_eval = evaluate_bundle_with_fac(bundle)
            fac_decision = fac_eval["decision"]
            fac_ok = fac_decision.get("action") == "ALLOW" and not fac_decision.get("codes")
            if not fac_ok:
                if args.json:
                    print(
                        json.dumps(
                            {
                                "ok": False,
                                "module": bundle.module.name,
                                "target": bundle.target_name,
                                "l1_bytes": bundle.l1_bytes,
                                "budget_cap_bytes": bundle.budget_cap_bytes,
                                "sha256": bundle.sha256,
                                "fac_decision": fac_decision,
                            },
                            indent=2,
                        )
                    )
                else:
                    sys.stderr.write(f"FAC_VETO: {fac_decision.get('reason') or fac_decision.get('codes')}\n")
                return 2
            if args.out is not None:
                args.out.parent.mkdir(parents=True, exist_ok=True)
                args.out.write_text(bundle.l1_conduit, encoding="utf-8")
            if args.json:
                print(
                    json.dumps(
                        {
                            "ok": True,
                            "module": bundle.module.name,
                            "target": bundle.target_name,
                            "l1_bytes": bundle.l1_bytes,
                            "budget_cap_bytes": bundle.budget_cap_bytes,
                            "sha256": bundle.sha256,
                            "l1_conduit": bundle.l1_conduit,
                            "deep_ref_cards_verified": len(bundle.links.deep_ref_cards) if bundle.links else 0,
                            "approved_mailbox_cards_verified": (
                                len(bundle.links.approved_mailbox_cards) if bundle.links else 0
                            ),
                            "fac_decision": fac_decision,
                        },
                        indent=2,
                    )
                )
            else:
                sys.stdout.write(bundle.l1_conduit)
            return 0

        if args.cmd == "check":
            kg_kw = {"kg_root": args.kg_root} if args.kg_root is not None else {}
            bundle = compile_file(args.file, verify_links=True, **kg_kw)
            if bundle.verify_links_bypassed or not bundle.verified:
                sys.stderr.write("AFMC_VERIFY_LINKS_BYPASSED: check refuses unverified bundle\n")
                return 2
            mod, base_dir = _load_module(args.file)
            has_verify_targets = bool(mod.verifies or mod.mpses or mod.proof_gates)
            if has_verify_targets:
                _ = compile_fta_payload(mod, base_dir=base_dir)
                _ = compile_workflow_doc(mod, base_dir=base_dir)
                _ = compile_psychoscript_workflow(mod, base_dir=base_dir)
            fac_eval = evaluate_bundle_with_fac(bundle)
            fac_decision = fac_eval["decision"]
            fac_ok = fac_decision.get("action") == "ALLOW" and not fac_decision.get("codes")
            summary = {
                "ok": fac_ok,
                "module": bundle.module.name,
                "version": bundle.module.version,
                "l1_bytes": bundle.l1_bytes,
                "budget_cap_bytes": bundle.budget_cap_bytes,
                "sha256": bundle.sha256,
                "conduits": len(mod.conduits),
                "deep_refs": len(mod.deep_refs),
                "refs_verified": len(bundle.links.resolved) if bundle.links else 0,
                "deep_ref_cards_verified": len(bundle.links.deep_ref_cards) if bundle.links else 0,
                "approved_mailbox_cards_verified": (
                    len(bundle.links.approved_mailbox_cards) if bundle.links else 0
                ),
                "verifies": len(mod.verifies),
                "oracles": len(mod.oracles),
                "proof_gates": len(mod.proof_gates),
                "verify_mode": "full_verification" if has_verify_targets else "conduit_only",
                "fac_decision": fac_decision,
            }
            print(json.dumps(summary, indent=2))
            return 0 if fac_ok else 2

        if args.cmd == "verify-gate":
            bundle = compile_file(args.file, verify_links=True)
            mod, base_dir = _load_module(args.file)
            fta_payload = compile_fta_payload(mod, args.gate, base_dir=base_dir, include_systemone=args.live_8090)
            wf_doc = compile_workflow_doc(mod, args.gate, base_dir=base_dir, include_systemone=True)
            psycho_js = compile_psychoscript_workflow(mod, args.gate, base_dir=base_dir, include_systemone=args.live_8090)

            fta_res = eval_jesl_fta(fta_payload)
            wf_res = validate_jesl_workflow(wf_doc)
            psycho_res = run_psychoscript_verification(psycho_js) if args.run_psycho else None
            hard_vetoes = tuple((fta_res.payload or {}).get("hardVetoes") or ())
            proof_class = str((fta_res.payload or {}).get("proofClass") or ("RUNTIME_PROVEN" if fta_res.ok else "BROKEN"))
            fac_eval = evaluate_bundle_with_fac(
                bundle,
                proof_class=proof_class,  # type: ignore[arg-type]
                hard_vetoes=hard_vetoes,  # type: ignore[arg-type]
            )

            all_ok = (
                fta_res.ok
                and wf_res.ok
                and fac_eval["decision"]["action"] == "ALLOW"
                and not fac_eval["decision"].get("codes")
                and (psycho_res.ok if psycho_res is not None else True)
            )
            report: dict[str, Any] = {
                "ok": all_ok,
                "module": bundle.module.name,
                "l1_bytes": bundle.l1_bytes,
                "fac_eval": fac_eval,
                "fta_eval": {
                    "ok": fta_res.ok,
                    "exit_code": fta_res.exit_code,
                    "action": (fta_res.payload or {}).get("action"),
                    "proofClass": (fta_res.payload or {}).get("proofClass"),
                    "hardVetoes": (fta_res.payload or {}).get("hardVetoes"),
                    "score": (fta_res.payload or {}).get("score"),
                },
                "workflow_validate": {"ok": wf_res.ok, "exit_code": wf_res.exit_code, "stdout": wf_res.stdout},
            }
            if psycho_res is not None:
                report["psychoscript"] = {
                    "ok": psycho_res.ok,
                    "exit_code": psycho_res.exit_code,
                    "payload": psycho_res.payload,
                }
            print(json.dumps(report, indent=2))
            return 0 if all_ok else 1

        if args.cmd == "emit-jesl":
            mod, base_dir = _load_module(args.file)
            verify_refs(mod, base_dir=base_dir, raise_on_error=True)
            obj = (
                compile_fta_payload(mod, args.gate, base_dir=base_dir)
                if args.mode == "anchor"
                else compile_workflow_doc(mod, args.gate, base_dir=base_dir)
            )
            txt = json.dumps(obj, indent=2) + "\n"
            if args.out is not None:
                args.out.parent.mkdir(parents=True, exist_ok=True)
                args.out.write_text(txt, encoding="utf-8")
            else:
                sys.stdout.write(txt)
            return 0

        if args.cmd == "emit-psycho":
            mod, base_dir = _load_module(args.file)
            verify_refs(mod, base_dir=base_dir, raise_on_error=True)
            txt = compile_psychoscript_workflow(mod, args.gate, base_dir=base_dir)
            if args.out is not None:
                args.out.parent.mkdir(parents=True, exist_ok=True)
                args.out.write_text(txt, encoding="utf-8")
            else:
                sys.stdout.write(txt)
            return 0

        if args.cmd == "bench":
            repo_root = Path(__file__).resolve().parents[2]
            if str(repo_root) not in sys.path:
                sys.path.insert(0, str(repo_root))
            from tools.afmc_live_acp_bench import (
                DEFAULT_AFMC_EXAMPLE,
                run_dry_check,
                run_live_benchmark,
            )

            afmc_file = args.file or DEFAULT_AFMC_EXAMPLE
            model_id = args.model or resolve_dynamic_light_model("medium")
            if args.dry_check:
                res = run_dry_check(afmc_file, model_id)
                res["fixtures_loaded"] = len(load_coding_benchmark_tasks())
                print(json.dumps(res, indent=2))
                return 0 if res["ok"] else 1
            out_path = args.out or (repo_root / "out" / "afmc_v2_1_coding_ab_receipts.jsonl")
            res = run_live_benchmark(
                afmc_file,
                trials=args.trials,
                out_jsonl=out_path,
                model_id=model_id,
                timeout_sec=args.timeout,
                concurrency=args.concurrency,
                run_fasb=not args.no_fasb,
                ephemeral=args.ephemeral,
            )
            print(json.dumps(res, indent=2))
            return 0 if res["ok"] else 1

    except AfmcError as exc:
        sys.stderr.write(f"{exc}\n")
        return 2
    except OSError as exc:
        sys.stderr.write(f"AFMC_IO_ERROR: {exc}\n")
        return 2
    except (ValueError, RuntimeError) as exc:
        sys.stderr.write(f"AFMC_RUNTIME_ERROR: {exc}\n")
        return 2

    return 2


if __name__ == "__main__":
    raise SystemExit(main())
