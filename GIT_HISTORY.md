# Git History — fasb-cli (v2.4.1)

- **Branch:** `main`
- **HEAD:** `a55d5b5ff898dd3d22d453394a08a5fb23772b0a` (`dirty=0`)
- **Refreshed At (UTC):** `2026-12-30T20:40:49Z`

## Recent Commits
```text
a55d5b5 docs(skill): sync fasb SKILL.md to v2.4 anti-bypass and PBT-only verification law
1fcaf27 checkpoint(FractalStack-v2.4.0-RealWorldDogfood-PBT-AntiBypassSealed): GFY v4.5 non-toy + PBT (258t,7/7mut) + S1..S3 live dogfood + anti-bypass sealed (fasb-cli@f7963a8, tree=e9248686b2d8, pb1/pbt1/tg1/ar1 PASS, C1=PASS(20) C2=PASS(53), ZT ca3e3f8f verified)
f7963a8 fix(fasb-cli): keep loadJeslMpseCanonSubstrate inside buildStage0Prompt to preserve baseline AR-01 edge while returning arsumbrisCardsLoaded
97dbf6d fix(fasb-cli): declare hoisted canon loader edge, restore deterministic PsychoScript ceiling, align H5 and cross-audit spec to v2.2
6699f1c fix(fasb-cli): forbid invented export names in Stage-0 BUILD-MPSE-01 and Stage-2 SEMANTIC_SPEC_BETRAYAL
a51b9fe chore(fasb-cli): add src/adapters/jesl_mpse_canon.ts to v22 allowed_edit_zones
d0489b7 fix(fasb-cli): remove zero-hit synthetic score floor in semantica_rca, gate validMaskCotPlane on turnsAnalyzed>0, and skip .jesl.md/NUL in canon loader
443c5e6 fix(fasb-cli): gate semantica_rca cot_root and CAUSES edge on transcriptPresent
beb1dd3 fix(fasb-cli): await Bun.write in StreamEmitter.result/error to prevent pipe truncation on exit
34a189c fix(fasb-cli): lift streaming ACP reviewAllShards out of PsychoScript fixed wall-clock timeout
7c882be fix(fasb-cli): close C1-01 (100% CLEAN queueing), C1-02 (immutable_zones), C2-F3 (arsumbrisCardsLoaded), and flag-interleaved unit-runner denylist
995f0fb fix(fasb-cli): anchor UNIT_RUNNER_CMD_RE to whitespace/EOL so test:e2e and test-crash live probes pass Gate 4
31f9627 fix(cli): use await Bun.write(Bun.stdout/stderr) + try/finally process.exit for lossless >8KB pipe flush with zero hang risk
6cf7e90 fix(cli): use idiomatic process.exitCode instead of stdout.end() for lossless >8KB pipe flush without hang/throw risk
afa587a fix(fasb-cli): remove pbt/fate from LIVE_SURFACE_TOKENS and catch wrapped run-test unit runners in UNIT_RUNNER_CMD_RE
e615c30 fix(fasb-cli): keep multi-line citation snap end within clampedEnd+3 window
5b56c05 fix(fasb-cli): require full mpse-pbt-v1 schema+64-hex sha on any PBT receipt field + add forged_pbt_missing_version PBT case
ee21023 fix(fasb-cli): close 3 ARG macro regressions (PBT mutTested>0 floor, strict verbatim quote match, bounded +/-3 line snap)
8d40061 fix(cli): flush stdout/stderr before process.exit to prevent 8192-byte Bun pipe truncation
e179cda fix(fasb-cli): enforce non-toy/PBT/non-unit dogfood & blast --require-seeds gates, fix TZ-independent etimes & citation snapping + FASB-PBT-06/07
856eb7b checkpoint(FractalStack-v2.3.0-GFY-FullReleaseUnlock): GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (fasb-cli@d1e35bf, tree=96a62874e26c, pb1/pbt1/tg1/ar1 PASS, C1=PASS(18) C2=PASS(14), 6db850af verified)
d1e35bf fix(fasb-cli): wire @fac/dataset in postinstall, guard non-object MPSE JSON in firewall catch, and require process_exited + artifact PID anchor for exited PIDs
f86cfb3 chore(contract): declare FIC-AX-04 regex-to-:8090 authorized_edge_replacements for semantica_rca_builder.ts
9804fb1 fix(ast-census): fail closed on Python SyntaxError and stop catch-block scan at nested function/class/catch boundaries
9cddd8f fix(st4): update s9LiveFasbDogfoodCli goodProof with real Gate 3/4 pid, disk mtime, and negative-control fields
```
