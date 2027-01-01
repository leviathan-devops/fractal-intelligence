# CHANGELOG — `afmc-v2` `v2.1.1`

- **Package:** `afmc-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/afmc-v2` @ `d522c8f68c691ec8dcfb42151cc65891159355ad` (`main`)
- **Tree SHA-256:** `13452d46b34029125b99c07e294251701f823f92f01d8f48e29d84a02a5a7bc8`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Commit Lineage
```text
d522c8f test(afmc-v2): emit explicit per-control negative rejection pass lines in bwrap_runtime_probe.py
d499a43 fix(afmc-v2): lazy PEP 562 DEFAULT_LIGHT_MODEL in afmc_live_acp_bench so bwrap probe runs with masked HOME
5e7cc9e test(afmc-v2): add zero-stub stdlib bwrap_runtime_probe.py for FATE v3.0 isolated runtime verification
b86a6cd fix(afmc-v2): lazy PEP 562 verify_compiler exports in __init__.py so compiler works in isolated bwrap with zero stubs
08d3da7 fix(afmc-v2): lazy verify_compiler import (zero probe stubs), fail-closed A/B regression gate (+0.0699 verified), and Stage 1.5 PBT invariants
b99b831 fix(afmc-v2.1): reject bool atomicBugCount and non-list hardVetoes (K-01), record ACP reader close_errors (K-03)
64c1a36 fix(afmc-v2.1): fail closed on FAC vetoes in CLI, out-of-range :8090 scores, unparseable FASB receipts, and zero-ref/approved edges
8692ba7 feat(afmc-v2.1): add @CONDUIT/@DEEP_REF (14 directives), frozen fac_core bridge, bench CLI, and zero-regex :8090+FASB coding A/B fixtures
339e4cc checkpoint(AFMC-v2-Wave1B-ZeroSwallows-SpecAligned-Verified): Wave 1B B4 sealed: AFMC (Aether Fractal Machine Code) bench swallows closed, clean docs/AFMC_V2_SPEC.md authored, 19/19 pytest + FASB (0.7819) + FISB (0.9366) EXIT=0.
282caa6 feat(afmc-v2): verification-first AFMC v2 compiler, afmc-test sub-library, and live Hydrogen ACP bench
```
