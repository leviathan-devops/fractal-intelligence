# Git History — fia-fta-core (v2.4.1)

- **Branch:** `master`
- **HEAD:** `c6c0c29dfa142e5065c1e4f3c44168cb95a9f268` (`dirty=0`)
- **Refreshed At (UTC):** `2026-12-30T20:40:49Z`

## Recent Commits
```text
c6c0c29 fix(cli): fail closed with SCHEMA_MISMATCH on empty/malformed viterbi-solve steps and add FTA-PBT-05 coverage
29fccd3 checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fia-fta-core@0f0688b, tree=ff890c8b2f08, pb1/pbt1/tg1/ar1 PASS, C1=PASS(49) C2=PASS(25), 6db850af verified)
0f0688b fix(fta): delegate diff tautology check to fac_core static const evaluator, catch compound-line assert deletions, and fail closed on TokenError
d114aa4 fix(fta): unify matrix-eval ESCALATE exit code to 2 per strict {0, 2} CLI spec contract
feaa836 fix(fta): restrict disjunction tautology detector to guard conditions and boolean True (0 FP on default-value idioms)
cf252f6 fix(fta): walk all AST Assert nodes to catch compound and inline nested tautologies (x=1; assert True, if cond: assert True)
b575816 fix(fta): record SyntaxError and log tokenize warnings cleanly to satisfy TR-05 strict swallows
230ebe3 fix(fta): add stdlib tokenize continuation-line check in anti_lobotomy to eliminate SyntaxError fail-open
7fce67b fix(fta): handle multiline asserts/disjunctions and truthy container literals in anti_lobotomy AST
51afa35 docs(fia-fta-core): align checkpoint manifests to absolute GFY R4 receipt path and non-authoritative pytest posture
515fb86 fix(fia-fta-core): eliminate TR-05 SyntaxError swallow and enforce AST-only tautological disjunction checks
b19cab5 fix(fia-fta-core): count Python ast.Compare operators in anti_lobotomy to catch spaced unary-minus weakening (if a <- 1:)
c00007f fix(fia-fta-core): match unary-minus comparisons (a<- 1) while keeping spaced arrows (a <- b) excluded
d518720 fix(fia-fta-core): keep ESCALATE fail-closed (ALLOW=0/ESCALATE=1/HARD_DENY=2) and avoid assert_axis_variance AST method shadowing
9d0b4fd fix(fia-fta-core): close C1 findings (tautology/BoolOp assert guard, single-cell method floor, ESCALATE CLI exit 0, manifest sync)
ff4f8de fix(fia-fta-core): use __CMP__ skeleton and cross-direction comparator pairing in anti_lobotomy
af6b12a fix(fia-fta-core): log SyntaxError to stderr in _is_tautological_assert_line (0 swallows)
8360173 fix(fia-fta-core): close C1 anti-lobotomy tautology/paired-comparator bypass, CLI IndexError/RuntimeError fail-closed, and 4th PBT property
47d971c fix(fia-fta-core): register fia-fta-core-module script root for __main__.py alongside cli:main (TR-01)
2a003a3 fix(fia-fta-core): close C1 findings (fail-closed null tensor CLI, unknown spread axis veto, IntervalTree.query low>=high ValueError, cli:main entrypoint)
60887e2 fix(anti-lobotomy): preserve no-space unary-negation < comparator detection (err<-tol)
e526320 fix(cli): include fia_fta_core.cli_receipt.v1 schema on CLI error JSON responses
93d155a fix(anti-lobotomy): symmetrize < lookahead/lookbehind to ignore <=, <<, ->, <>, <- and track per-direction comparators
5cac9f8 fix(gfy-r2b): preserve __main__:main script root so 100% of src/fia_fta_core is reachable (TR-01)
ce508c1 fix(gfy-r2): add spec CLI receipt schemas & named constants, fix anti_lobotomy comparator symmetry, real Cauchy IRLS convergence oracle, pin cli:main
```
