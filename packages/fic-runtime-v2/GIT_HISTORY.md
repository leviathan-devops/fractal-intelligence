# Git History — fic-runtime-v2 (v2.4.0)

- **Branch:** `main`
- **HEAD:** `0d541f3f0326a377a37825b2e5e5e6ad9a593f20` (`dirty=0`)
- **Refreshed At (UTC):** `2026-12-30T20:40:49Z`

## Recent Commits
```text
0d541f3 checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fic-runtime-v2@a0c6534, tree=67b39fe21417, pb1/pbt1/tg1/ar1 PASS, C1=PASS(22) C2=PASS(31), 6db850af verified)
a0c6534 fix(fic): restrict FIC_GRAPH_DIR to AGY_CT_SANDBOX /fate-data, bump/log unmatched JSON-RPC frames in ab_harness, restore historical checkpoint manifests
c82cc86 fix(fic): remove residual 120s default and wall-clock subtraction from ab_harness (pure PyStreamWatchdog idle-reset)
fe3eeef fix(fic): close all 10 C1 audit findings (canonical graph-root card SHA, real closed-pipe & stdin PBT, dynamic deck model, non-empty conv_id, spec/manifest sync)
d7b91e3 fix(fic): fail closed in boot_injector when anchored card path is unreachable
5551d95 fix(fic): verify per-card disk SHA-256 and manifest schema/compiler in boot_injector and sync all 523B/22+0 spec & plugin metadata (closes C1-001..005)
e82461b fix(fic): sync 4 spec card stems to manifest and bump fta-eval verified_cards floor to 22
57592c2 docs(spec): sync certified 22+0=22 523B (2.092%) FIC L1 conduit inventory
27654fb feat(conduit): upgrade L1 boot conduit and injector to certified 22-card FIC v1.2 (523B)
c5f2b1f fix(ab-harness): restore 120.0s default idle timeout for run_single_trial and prompt (fixes AB_TIMEOUT_DEFAULT_HALVED)
6f81b7e fix(gfy-r2): lazy-resolve DEFAULT_LIGHT_MODEL via PEP 562 __getattr__ and unify 60s default idle watchdog across ab_harness & cli
143bf07 fix(gfy-r2): fail closed on corrupt ACP stdout with NDJSON_PROTOCOL_CORRUPT, 60s default idle window, align host skill parity check
c1dc4fa fix(gfy): log corrupt JSONL skips in boot_injector instead of silent continue
1f26df4 chore(fic-runtime-v2): update v2.2 contract & ignore generated testing/.*_receipt.json
3e59668 chore(fic-runtime-v2): ignore local graphify-out/ artifact directory
8219e48 feat(ab_harness): replace fixed ev.wait/proc.wait timeouts with PyStreamWatchdog + process-group teardown
f99919e test(fic-runtime-v2): restore strict assert not host_skill.exists() guard in test_staged_skills_size_and_not_deployed
0358e9a test(fic-runtime-v2): replace synthetic P2 one-liner with real multi-turn engineering bugfix cards in headed agy_plugin deck
237851d fix(fic-runtime-v2): ignore USER_INPUT mentions in _already_injected transcript scan and expand headed agy_plugin deck to 4 scenarios
0cfa376 chore(fic-runtime-v2): use clear standalone naming in headed agy_plugin FATE deck
fdcf6da fix(fic-runtime-v2): adopt strict Antigravity protojson SessionStart injectSteps ABI, fix elapsed_ms teardown timing, add Stage 1.5 PBT and headed agy_plugin FATE deck
1cd6cda fix(fic-runtime-v2.1): reject invalid stdin JSON (K-02), record TrialReceipt.close_errors (K-03), enforce fixed manifest caps/schema and lowercase SHA-256
2da5d17 fix(fic-runtime-v2.1): align non-bricking fail-closed boot injector, record ACP close_errors, gate A/B pass on FASB receipts
0c568d2 feat(fic-runtime-v2.1): compile 18+3 AU conduit via afmc_v2, stage Lock-1 plugin, unify CLI, zero-regex :8090+FASB coding A/B
edc1d2f checkpoint(FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified): Wave 1B B3 sealed: 4 exception swallows closed, fail-closed boot_injector.py SHA-256 verification enforced, docs/FIC_RUNTIME_V2_SPEC.md aligned, 7/7 pytest + FASB (0.7651) + FISB (0.9460) EXIT=0.
```
