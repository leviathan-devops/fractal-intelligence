"""AFMC v2.1 — Verification-First Aether Fractal Machine Code Compiler & afmc-test Sub-Library."""
from __future__ import annotations

from afmc_v2.compiler import (
    L1_HARD_BUDGET_BYTES,
    CompiledBundle,
    compile_file,
    compile_module,
    compile_source,
)
from afmc_v2.grammar import (
    SUPPORTED_DIRECTIVES,
    AfmcBrokenRefError,
    AfmcError,
    AfmcL1BudgetExceededError,
    AfmcSyntaxError,
    AfmcVerifyError,
    ConduitNode,
    DeepRefNode,
    ModuleNode,
    SourceSpan,
)
from afmc_v2.link_verifier import (
    DEFAULT_AU_MAILBOX_APPROVED_DIR,
    DEFAULT_KNOWLEDGE_GRAPHS_DIR,
    LinkVerificationResult,
    VerifiedDeepRefCard,
    verify_deep_refs,
    verify_refs,
)
from afmc_v2.parser import parse_afmc

_VERIFY_EXPORTS = frozenset({
    "DEFAULT_FAC_PY_SRC",
    "DEFAULT_JESL_CLI",
    "DEFAULT_PSYCHOSCRIPT_DIR",
    "VerifyExecutionResult",
    "build_bundle_verification_tensor",
    "compile_anchor_spec",
    "compile_psychoscript_workflow",
    "compile_workflow_doc",
    "eval_jesl_fta",
    "evaluate_bundle_with_fac",
    "run_psychoscript_verification",
    "validate_jesl_workflow",
})


def __getattr__(name: str):
    if name in _VERIFY_EXPORTS:
        from afmc_v2 import verify_compiler as _vc
        return getattr(_vc, name)
    raise AttributeError(f"module 'afmc_v2' has no attribute {name!r}")

__version__ = "2.1.0"

__all__ = [
    "__version__",
    "SUPPORTED_DIRECTIVES",
    "L1_HARD_BUDGET_BYTES",
    "DEFAULT_FAC_PY_SRC",
    "DEFAULT_JESL_CLI",
    "DEFAULT_PSYCHOSCRIPT_DIR",
    "DEFAULT_KNOWLEDGE_GRAPHS_DIR",
    "DEFAULT_AU_MAILBOX_APPROVED_DIR",
    "AfmcError",
    "AfmcSyntaxError",
    "AfmcBrokenRefError",
    "AfmcL1BudgetExceededError",
    "AfmcVerifyError",
    "SourceSpan",
    "ConduitNode",
    "DeepRefNode",
    "ModuleNode",
    "CompiledBundle",
    "LinkVerificationResult",
    "VerifiedDeepRefCard",
    "VerifyExecutionResult",
    "parse_afmc",
    "verify_refs",
    "verify_deep_refs",
    "compile_module",
    "compile_source",
    "compile_file",
    "compile_anchor_spec",
    "compile_workflow_doc",
    "compile_psychoscript_workflow",
    "build_bundle_verification_tensor",
    "evaluate_bundle_with_fac",
    "eval_jesl_fta",
    "validate_jesl_workflow",
    "run_psychoscript_verification",
]
