# CHANGELOG — `fic-runtime-v2` `v2.1.1`

- **Package:** `fic-runtime-v2` `v2.1.1`
- **Source Repo:** `$FRACTAL_HOME/packages/fic-runtime-v2` @ `f99919e2c83a21f703347ca612537681d9241d6e` (`main`)
- **Tree SHA-256:** `3033113c334900abf6c366fe1d020356652edd0409dcee3dad4b4f7ac10de3f7`
- **FATE v3.0 Gate:** `RELEASE_GATE_UNLOCKED` (`pbt_status=VERIFIED`, `warnings=[]`)
- **Updated UTC:** `2026-12-24T05:57:41Z`

## Commit Lineage
```text
f99919e test(fic-runtime-v2): restore strict assert not host_skill.exists() guard in test_staged_skills_size_and_not_deployed
0358e9a test(fic-runtime-v2): replace synthetic P2 one-liner with real multi-turn engineering bugfix cards in headed agy_plugin deck
237851d fix(fic-runtime-v2): ignore USER_INPUT mentions in _already_injected transcript scan and expand headed agy_plugin deck to 4 scenarios
0cfa376 chore(fic-runtime-v2): use clear standalone naming in headed agy_plugin FATE deck
fdcf6da fix(fic-runtime-v2): adopt strict Antigravity protojson SessionStart injectSteps ABI, fix elapsed_ms teardown timing, add Stage 1.5 PBT and headed agy_plugin FATE deck
1cd6cda fix(fic-runtime-v2.1): reject invalid stdin JSON (K-02), record TrialReceipt.close_errors (K-03), enforce fixed manifest caps/schema and lowercase SHA-256
2da5d17 fix(fic-runtime-v2.1): align non-bricking fail-closed boot injector, record ACP close_errors, gate A/B pass on FASB receipts
0c568d2 feat(fic-runtime-v2.1): compile 18+3 AU conduit via afmc_v2, stage Lock-1 plugin, unify CLI, zero-regex :8090+FASB coding A/B
edc1d2f checkpoint(FIC-Runtime-v2-Wave1B-ZeroSwallows-Verified): Wave 1B B3 sealed: 4 exception swallows closed, fail-closed boot_injector.py SHA-256 verification enforced, docs/FIC_RUNTIME_V2_SPEC.md aligned, 7/7 pytest + FASB (0.7651) + FISB (0.9460) EXIT=0.
fc459b2 fix(fic-v2): verify manifest read-only in run_ab_suite so A/B runs never dirty git tree (6/6 pass)
5689f26 feat(fic-v2): build <1KB AFMC L1 conduit, foreign-CWD injector, cold Hydrogen ACP A/B harness, and staged skills
```
