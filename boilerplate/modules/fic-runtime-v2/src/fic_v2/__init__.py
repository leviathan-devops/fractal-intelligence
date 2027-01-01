"""FIC v2.1 (Fractal Intelligence Core v2.1) verification-first runtime package."""
from __future__ import annotations

import importlib
from typing import Any

__version__ = "2.1.0"

_EXPORTS: dict[str, tuple[str, str]] = {
    "ColdHydrogenAcpSession": ("fic_v2.ab_harness", "ColdHydrogenAcpSession"),
    "ColdLightAcpSession": ("fic_v2.ab_harness", "ColdLightAcpSession"),
    "HydrogenAcpUnavailableError": ("fic_v2.ab_harness", "HydrogenAcpUnavailableError"),
    "LightAcpUnavailableError": ("fic_v2.ab_harness", "LightAcpUnavailableError"),
    "TrialReceipt": ("fic_v2.ab_harness", "TrialReceipt"),
    "normalize_hydrogen_model": ("fic_v2.ab_harness", "normalize_hydrogen_model"),
    "run_ab_suite": ("fic_v2.ab_harness", "run_ab_suite"),
    "evaluate_hook": ("fic_v2.boot_injector", "evaluate_hook"),
    "is_subagent_payload": ("fic_v2.boot_injector", "is_subagent_payload"),
    "load_verified_conduit": ("fic_v2.boot_injector", "load_verified_conduit"),
    "ConduitCompileError": ("fic_v2.conduit_compiler", "ConduitCompileError"),
    "compile_conduit": ("fic_v2.conduit_compiler", "compile_conduit"),
    "verify_manifest": ("fic_v2.conduit_compiler", "verify_manifest"),
}

__all__ = ["__version__", *_EXPORTS.keys()]


def __getattr__(name: str) -> Any:
    if name not in _EXPORTS:
        raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
    mod_name, attr_name = _EXPORTS[name]
    mod = importlib.import_module(mod_name)
    return getattr(mod, attr_name)
