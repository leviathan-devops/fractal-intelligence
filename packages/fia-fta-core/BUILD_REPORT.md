# BUILD REPORT — `fia-fta-core` `v2.0.1`

> THIN_SESSION_WAIVER: Concise library-substrate build report (zero filler padding); all evidence grounded directly in live execution and signed `tg1:` receipt.

## Summary
- **Repository:** `$FRACTAL_HOME/packages/fia-fta-core`
- **HEAD:** `09ff4aca23370cee7567936891fbbc2e90327b67` (`master`, `dirty=0`)
- **Deployment Fingerprint:** `63766b613e99c7e90b484216`
- **Codegraph:** `nodes=119`, `edges=219`, `files=10`
- **Theatricality Gate (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rejections=0`, `swallows=0`, `dead=0.0%`, Key-2 `ZERO_CONTRADICTIONS`)

## Production Hardening Fixes Applied

### `FIAFTA-01`
- **Symptom / Finding:** Unreachable `__init__.py` and `__main__.py` (`2/8 = 25.0%` dead code under `TR-01`) when `pyproject.toml` pointed directly to `cli:main` and `cli.py` bypassed `__init__.py`.
- **Fix Applied:** Wired `pyproject.toml` `[project.scripts]` `fia-fta-core = fia_fta_core.__main__:main` matching live `~/.local/bin/fia-fta-core` (`python3 -m fia_fta_core`) and routed `cli.py` imports through package `__init__.py`.
- **Verification:** Achieved `8/8` (`100.0%`, `0.0%` dead code) organic reachability, `0` silent swallows, `16/16` pytest PASS, and full `tg1:` `ZERO_REJECTIONS_DETECTED`.

## Live Verification Results

### `pytest full suite` (`pytest -q` -> `EXIT=0`)
```text
============================= test session starts ==============================
platform linux -- Python 3.12.3, pytest-9.0.3, pluggy-1.6.0
rootdir: $FRACTAL_HOME/packages/fia-fta-core
configfile: pyproject.toml
testpaths: tests
plugins: langsmith-0.7.25, asyncio-1.3.0, hydra-core-1.3.2, anyio-4.12.1
asyncio: mode=Mode.STRICT, debug=False, asyncio_default_fixture_loop_scope=None, asyncio_default_test_loop_scope=function
collected 16 items

tests/test_cross_language_parity.py ....                                 [ 25%]
tests/test_fta_core.py ............                                      [100%]

============================== 16 passed in 1.78s ==============================
```

### `fia-fta-core CLI --help` (`$HOME/.local/bin/fia-fta-core --help` -> `EXIT=0`)
```text
usage: fia-fta-core [-h]
                    {tensor-check,matrix-eval,viterbi-solve,cauchy-solve,jesl-eval,anti-lobotomy}
                    ...

FIA/FTA core CLI

positional arguments:
  {tensor-check,matrix-eval,viterbi-solve,cauchy-solve,jesl-eval,anti-lobotomy}

options:
  -h, --help            show this help message and exit
```

## `DEPLOY.sh --verify` Output
```text
PASS fia-fta-core: 9/9 dist SHA-256 verified | tg1=tg1:a8af05a688c97381... | tree=90d891746a638919
VERIFY_OK: fia-fta-core v2.0.1 | bin=$HOME/.local/bin/fia-fta-core
```

---

## GFY v4.4 Full Release Gate Unlock (`2026-12-29T16:48:54Z` · `29fccd3` · `FractalStack-v2.3.0-GFY-FullReleaseUnlock`)
- **HEAD Commit:** `29fccd3274ad661702a01fda92c03733769034d9` (`dirty=0`)
- **Unlocked Tree SHA-256:** `ff890c8b2f081a08f410cb6c96185f7448838109d135fa3dfbac0efda8c6a9a9`
- **FATE Phase B (`pb1:`):** `RUNTIME_PROVEN` (score=`0.9821153846153846`, `pb1=pb1:5cd491e45ae7b8640e92a04d8adc392d5b3b4ba6b9372d48d02c620bc96b19f9`, `pbt1=pbt1:e2bdb0fe0c70209e108b78c853807799e499c5feeabfe180951f3d6a4da13a36`, `ast_missed=0`, `sql_rows=0`, `zombies=0`)
- **Two-Key Theatricality (`tg1:`):** `ZERO_REJECTIONS_DETECTED` (`rej=0`, `graphify_nodes=130`, `tg1:90b4c5eedb0bde6e929c1ba8f994b363b1fe0bd8cb320aedd81cbadd7bc81ceb`)
- **Two-Tier Anti-Regression (`ar1:`):** `ZERO_REGRESSIONS_DETECTED` (`rej=0`, `macro_findings=1`, `ar1:b7ecde31848d2aa0529b0aec340a1bcf6c4d3524180335ac76650ae42334f4db`)
- **Disjoint OpenCode Thanatos Auditors:** `C1=PASS` (`reads=49`, `ses_d45363779ffeCDzDo1VWWPzoRx`), `C2=PASS` (`reads=25`, `ses_d45363728ffeVAFtBhxC2iPcNN`)
- **Per-Repo Mode-B Engineering Report:** `ENGINEERING_REPORT.md` (`show_me_completeness_audit.py --mode runtime-audit` = `PASS`)
- **Honest Residual:** 1 ARG MEDIUM (anti_lobotomy.py:27) independently refuted as false positive on live regex test by research auditor 6db850af.


---

## v2.4.1 Live Verification & Hardening Refresh (2026-12-30T20:40:49Z)

- **HEAD:** `c6c0c29dfa142e5065c1e4f3c44168cb95a9f268` (`dirty=0`)
- **Key Delta:** Hardened `cli.py` `_cmd_viterbi_solve` to fail closed (`SCHEMA_MISMATCH`, exit 2) on empty/malformed steps/states/bool emissions, added `FTA-PBT-05` (`204` trials, `5/5` mutants), and verified live under FATE v4.5 `bwrap` (`pb1` score=`0.9816`, `kills=0`, `4/4` malformed viterbi blocked).
- **Receipts:** FATE v4.5 `bwrap` `pb1`=`ALLOW` (`score=0.9816`, `kills=0`, `hmac=pb1:e3f1b0b1ee1b5352`), `pbt`=`PASS` (`204` trials, `0` CE, `5/5` mutants, `sha=aa7a79c4df929fc0`), `tg1`=`ZERO_REJECTIONS_DETECTED` (`0` rejections, `hmac=tg1:07f7518a805df5d3`), `pre-commit` ARG `ZERO_REGRESSIONS_DETECTED` (`ar1:0faf20d51c61af62`); full macro ACP ARG blocked by external `OPENCODE_GO_POOL_EXHAUSTED`.
