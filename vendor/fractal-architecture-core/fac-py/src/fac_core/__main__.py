"""Module CLI entrypoint for `fac-core` (`python3 -m fac_core`)."""

from __future__ import annotations

import argparse
import json
import sys
from typing import Sequence

from . import (
    DEFAULT_ARCHETYPES_PATH,
    DEFAULT_WEIGHTS_PATH,
    BmtcaMatcher,
    FacPlaneTensor4x6,
    validate_mpse_dir,
)


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="fac-core", description="FAC v1.0 Python SDK verification CLI")
    sub = parser.add_subparsers(dest="cmd")
    sub.add_parser("health", help="Verify BM-TCA archetypes/weights SHA integrity and 4x6 tensor contract")
    p_mpse = sub.add_parser("validate-mpse", help="Validate pure JSON+MD MPSE cards directory (G1..G5, YAML_FORBIDDEN)")
    p_mpse.add_argument("directory", help="Directory containing pure .json + .md MPSE card pairs")
    args = parser.parse_args(argv)

    if args.cmd == "validate-mpse":
        res = validate_mpse_dir(args.directory)
        payload = {"ok": bool(res.passed), **res.to_dict()}
        print(json.dumps(payload, indent=2))
        return 0 if res.passed else 2

    matcher = BmtcaMatcher.from_files(DEFAULT_ARCHETYPES_PATH, DEFAULT_WEIGHTS_PATH)
    t = FacPlaneTensor4x6.from_raw([[0.9] * 6 for _ in range(4)])
    res = matcher.match(t.values, t.valid_mask)
    print(json.dumps({
        "ok": True,
        "archetypes_path": str(DEFAULT_ARCHETYPES_PATH),
        "weights_path": str(DEFAULT_WEIGHTS_PATH),
        "archetype_count": matcher.A,
        "total_params": matcher.total_params,
        "dataset_sha256": matcher.dataset_sha256[:16],
        "tensor_shape": [len(t.values), len(t.values[0])],
        "max_risk": round(res.max_risk, 6),
    }))
    return 0


if __name__ == "__main__":
    sys.exit(main())
