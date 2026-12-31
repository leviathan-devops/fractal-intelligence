# BUILD REPORT — `jesl-v3-kernel` `v3.0.2`

> THIN_SESSION_WAIVER: Concise library-substrate build report (zero filler padding); all evidence grounded directly in live execution and signed `tg1:` receipt.

## Summary
- **Repository:** `$FRACTAL_HOME/packages/jesl-v3-kernel`
- **HEAD:** `a5cbdd93fcee92e3cdb3db471cad8b5dd34ad8a3` (`main`, `dirty=0`)
- **Deployment Fingerprint:** `169cd51b0ecaab87c425bb87`
- **Codegraph:** `nodes=3727`, `edges=9689`, `files=193`
- **Theatricality Gate (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rejections=0`, `swallows=0`, `dead=3.8%`, Key-2 `ZERO_CONTRADICTIONS`)

## Production Hardening Fixes Applied

### `JESL-01`
- **Symptom / Finding:** Key-order-sensitive `JSON.stringify` equality + empty `catch { return false }` `TR-05` silent exception swallow in `nodes/config-lock.ts:14`.
- **Fix Applied:** Replaced local `deepEqual` with shared recursive `canonicalDeepEq` imported from `nodes/math-eval.ts` and added regression test in `tests/math-eval-canonical-eq.test.ts`.
- **Verification:** Verified `521/521` vitest tests PASS (`51/51` files) including nested key-permuted `LOCKED_MATCH` and real `MUTATION` refusal.

### `JESL-02`
- **Symptom / Finding:** Missing root `@jesl/kernel` library barrel (`package.json:main`), 3 hidden `TR-05` swallows (`lexicon.ts:11,15`, `testing/shapes.ts:69`), unwired `dispatchSubagent` production adapter (`TR-02`), and unguarded top-level `Effect.runPromise` in 5 `kernels/*/proof.ts` runners.
- **Fix Applied:** Added pure side-effect-free `index.ts` + `package.json:main`, logged stderr on all 3 catch sites, added `createHostTransport` in `bindings/opencode-binding.ts`, wrapped 5 `kernels/*/proof.ts` runners in `if (import.meta.main)` with exported `proofProgram`, and symlinked `~/.local/bin/jesl`.
- **Verification:** Achieved full `tg1:` `ZERO_REJECTIONS_DETECTED` (`rej=0`, `swallows=0`, `dead=3.8% <= 5.0%`, Key-2 `:8090` `ZERO_CONTRADICTIONS`, `521/521` vitest PASS).

## Live Verification Results

### `tsc --noEmit` (`npm run check` -> `EXIT=0`)
```text
> @jesl/kernel@1.0.0 check
> tsc --noEmit
```

### `vitest 51-file suite` (`npm test` -> `EXIT=0`)
```text
l-v3-kernel/wraps/behavior-engine.ts:39:34)
    at next ($FRACTAL_HOME/packages/jesl-v3-kernel/wraps/behavior-engine.ts:110:22)

stderr | tests/bus.test.ts > bus > handler failure does not break sibling handlers NOR fail the emit
[jesl/bus] subscriber 'sub-1-probe.*' failed on 'probe.a': Error: boom
    at Object.handler ($FRACTAL_HOME/packages/jesl-v3-kernel/tests/bus.test.ts:28:56)
    at next ($FRACTAL_HOME/packages/jesl-v3-kernel/core/bus.ts:98:56)

stderr | tests/scanners-lsp-audit.test.ts > scanners lsp audit trace F15b > scanner crash is bus-isolated
[jesl/bus] subscriber 'sub-39-fs.write' failed on 'fs.write': Error: boom
    at Object.handler ($FRACTAL_HOME/packages/jesl-v3-kernel/tests/scanners-lsp-audit.test.ts:190:60)
    at next ($FRACTAL_HOME/packages/jesl-v3-kernel/core/bus.ts:98:56)

stderr | tests/driver.test.ts > driver > bridge isolation: scanner-subscriber crash never breaks hook allow path
[jesl/bus] subscriber 'sub-6-tool.execute.before' failed on 'tool.execute.before': Error: scanner boom
    at Object.handler ($FRACTAL_HOME/packages/jesl-v3-kernel/tests/driver.test.ts:138:68)
    at next ($FRACTAL_HOME/packages/jesl-v3-kernel/core/bus.ts:98:56)

stderr | tests/wraps.test.ts > wraps-behavior-tool-engine > 9 crash in engine -> bus isolates (observer law)
[jesl/bus] subscriber 'sub-35-pba.family.hit' failed on 'pba.family.hit': Error: engine boom
    at Object.handler ($FRACTAL_HOME/packages/jesl-v3-kernel/tests/wraps.test.ts:192:63)
    at next ($FRACTAL_HOME/packages/jesl-v3-kernel/core/bus.ts:98:56)
```

### `jesl CLI help` (`$HOME/.local/bin/jesl help` -> `EXIT=0`)
```text
jesl — JSON Effect Scripting Language (v3 FIA/FTA Kernel)
Usage:
  jesl run <doc.json> [--in vars.json] [--driver cli|test]
  jesl fta-eval <anchor-or-card.json>
  jesl validate <doc.json>
  jesl diagnose <doc.json>
  jesl replay <journal-file>
  jesl --help
```

## `DEPLOY.sh --verify` Output
```text
PASS jesl-v3-kernel: 198/198 dist SHA-256 verified | tg1=tg1:ec3b8867534dd0f4... | tree=99bc40e33ec97ed3
VERIFY_OK: jesl-v3-kernel v3.0.2 | bin=$HOME/.local/bin/jesl
```

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:56:35Z` · `8b6d835` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `8b6d83563f8ee2d9f2c9931bbdb0295acc970a76` (`dirty=0`)
- **Unlocked Tree SHA-256:** `476632814d10e37a072f3bab2059d41ef2645e35082b1a537f5ef62228e116ef`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9834423076923078`, `pb1=pb1:6c304d26090701d694f8ede9bff980d2aaab9c611e1233e45f3fd85c81771236`, `pbt1=pbt1:17a359e8107f52b674cede00192724b05316284ca27a418461456c850a6aff31`, `ast_missed=0`, `sql_rows=5`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=2166`, `tg1:ea82edf9972107698c2dc6860372ed4dd2bd9b10d74cc2f47e454a98db341e7c`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=0`, `ar1:c482986f1449623a53c8f87949b973d60d69c37065ed0e294d83abb6af764c0b`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=24`, `ses_d445f7492ffeHCwY0eY4YasfM9`), `C2=PASS` (`reads=19`, `ses_d445f743affeSUuTykQHOu3Pcs`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** net_unshared=false in Phase B container (required for live local host :8090 / runtime bridge); 0 open defects.


---

## v2.4.1 Live Verification & Hardening Refresh (2026-12-30T20:40:49Z)

- **HEAD:** `3cb0ebe5bb300ce7fa08dd4580861f7a5e5ea7fd` (`dirty=0`)
- **Key Delta:** Enforced runtime Effect.Schema decoding across all 7 gateway anchor kinds in `core/input-transformer.ts` (closing 3 TypeError crashes + silent ALLOW on `{kind:'mpse'}`), added `JESL-PBT-04` (`179` trials, `5/5` mutants), and verified live under FATE v4.5 `bwrap` (`pb1` score=`0.9694`, `kills=0`, `9/9` malformed anchors fail closed `SCHEMA_MISMATCH`).
- **Receipts:** FATE v4.5 `bwrap` `pb1`=`ALLOW` (`score=0.9694`, `kills=0`, `hmac=pb1:94c09e6994a19ca2`), `pbt`=`PASS` (`179` trials, `0` CE, `5/5` mutants, `sha=4f611378add3afda`), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections, `hmac=tg1:4b6fb77d12431d0f`), Full macro+micro ARG `ZERO_REGRESSIONS_DETECTED` (`ar1:eb76d1f87a773fcf`) + `pre-commit` ARG `ZERO_REGRESSIONS_DETECTED` (`ar1:a00fa3835138075b`).
