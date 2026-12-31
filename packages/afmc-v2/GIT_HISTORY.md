# Git History — afmc-v2 (v2.4.0)

- **Branch:** `main`
- **HEAD:** `55ecbe5b61054cf778128f15eae4cc5ac69ddd40` (`dirty=0`)
- **Refreshed At (UTC):** `2026-12-30T20:40:49Z`

## Recent Commits
```text
55ecbe5 checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (afmc-v2@a780de3, tree=fc13b1564929, pb1/pbt1/tg1/ar1 PASS, C1=PASS(31) C2=PASS(14), 6db850af verified)
a780de3 fix(afmc-v2): close C1 F1..F5 (AST-backed regex_scorers_removed, computed verify_external, fail-closed CLI exit-2 I/O handling, Spec tier-cache doc, approved_cards + is_file ref checks)
79d7ac1 fix(afmc-v2): guard agy-resolve-model subprocess so tier cache fallback runs on transient error
88d857d fix(afmc-v2): close C1 F1..F5 (require_axis_spread=True + real headroom cell, FASB status allowlist, @ORACLE min_score wiring, CLI subprocess bwrap probe, SPEC line sync)
18974b7 fix(afmc-v2): use task.repo_fixture_dir in run_live_benchmark pre-execution baseline check
7e5a5c9 fix(afmc-v2): close all 4 C1 findings (fail-closed unknown --target & zero codename, live baseline-fail enforcement, full §7.3 bwrap probe, 4/4 PBT spec sync)
d92f15d fix(afmc-v2): close ARG Macro findings (pin canonical trust roots, explicit --kg-root CLI flag, portable test fixture)
b7c9bb6 feat(afmc-v2): honor AFMC_KNOWLEDGE_GRAPHS_DIR and AFMC_AU_MAILBOX_APPROVED_DIR env overrides in link_verifier
dd10aeb fix(afmc-v2): close C1 findings (resolver-first light model, verify_links taint FAC veto, fail-closed unknown gate, manifest, 4/4 PBT mutants)
21d8931 docs(afmc): close C1 findings (sync 523B/22+0 conduit spec, live dogfood+PBT verification contract, exact line counts, compiler.py:116 regex)
1ba702f test(afmc): pin approved_mailbox_cards against real Fractal_Intelligence_Core card and fail-closed missing card
6907b80 fix(pbt): fail closed in afmc_pbt_oracle when both delta_val and total_delta are absent
db941b0 fix(afmc-v2): eliminate PGID close swallows, restore 60s idle cap, pin approved_mailbox_cards, and disambiguate PBT key
6cce04e test(conduit): align afmc-v2.1 conduit check assertions to certified 22-card FIC v1.2
122c696 fix(acp-close): guard os.getpgid when proc lacks pid attribute (fixes regression in test_acp_session_close)
cd07312 fix(acp-reader): guard _fail_all_pending when closed and align test_k03 to NDJSON_PROTOCOL_CORRUPT contract
91a5983 fix(fail-closed): taint verify_links=False & reject in CLI, remove 60s clamp in semantic_judge watchdog, PGID teardown in LiveAcpSession
db99f6a fix(gfy-r2b): replace subprocess.run timeout in semantic_judge.py:428 with PyStreamWatchdog (TR-19)
d2a5a22 fix(gfy-r2): replace hand-rolled polling loop & fixed subprocess timeouts with PyStreamWatchdog in afmc_live_acp_bench and verify_compiler
1195af2 fix(gfy): lazy-load fac_core stream_watchdog for standalone isolation and fix probe swallows
fa9297d chore(afmc-v2): update v2.2 contract & ignore generated testing/.*_receipt.json
508c44b chore(afmc-v2): ignore local graphify-out/ artifact directory
48d6f23 fix(afmc-v2): wire PyStreamWatchdog + NDJSON into semantic_judge and verify_compiler (0 TR-19)
1b92870 fix(afmc-v2): remove stdout brace-scraping and replace ACP RPC wall-clock wait with activity-reset idle watchdog
d522c8f test(afmc-v2): emit explicit per-control negative rejection pass lines in bwrap_runtime_probe.py
```
