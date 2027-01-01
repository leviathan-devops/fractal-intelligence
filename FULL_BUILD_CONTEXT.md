# FULL BUILD CONTEXT — `jesl-v3-kernel` `v3.0.2`

> THIN_SESSION_WAIVER: Grounded library-substrate context reference (zero padding).

## Identity
- **Slug:** `jesl-v3-kernel`
- **Version:** `v3.0.2`
- **Commit:** `a5cbdd93fcee92e3cdb3db471cad8b5dd34ad8a3`
- **Spec:** `docs/JESL_AUTHORITATIVE_RUNTIME_BIBLE.md`

## Codegraph Symbol Index (sample `shown=120` of `3727` nodes)
| Kind | Symbol | File |
| :--- | :--- | :--- |
| `interface` | `ParagonHostBinding` | `bindings/host-binding.ts` |
| `function` | `bindingProvidesAll` | `bindings/host-binding.ts` |
| `function` | `isParagonHostBinding` | `bindings/host-binding.ts` |
| `function` | `isValidParagonHostBinding` | `bindings/host-binding.ts` |
| `function` | `makeParagonHostBinding` | `bindings/host-binding.ts` |
| `function` | `validateParagonHostBinding` | `bindings/host-binding.ts` |
| `function` | `OpenCodeBindingLive` | `bindings/opencode-binding.ts` |
| `function` | `createHostTransport` | `bindings/opencode-binding.ts` |
| `function` | `makeOpenCodeBinding` | `bindings/opencode-binding.ts` |
| `function` | `makeTestOpenCodeBinding` | `bindings/opencode-binding.ts` |
| `function` | `opencodeBindingWith` | `bindings/opencode-binding.ts` |
| `interface` | `ExtractionManifest` | `boilerplate/extraction.ts` |
| `interface` | `ExtractionResult` | `boilerplate/extraction.ts` |
| `class` | `FileWriter` | `boilerplate/extraction.ts` |
| `class` | `InMemoryWriter` | `boilerplate/extraction.ts` |
| `interface` | `SkillWriter` | `boilerplate/extraction.ts` |
| `function` | `capsToStrings` | `boilerplate/extraction.ts` |
| `function` | `extractBoilerplate` | `boilerplate/extraction.ts` |
| `function` | `extractionManifestJson` | `boilerplate/extraction.ts` |
| `method` | `get` | `boilerplate/extraction.ts` |
| `function` | `getProfile` | `boilerplate/extraction.ts` |
| `method` | `has` | `boilerplate/extraction.ts` |
| `function` | `isValidManifest` | `boilerplate/extraction.ts` |
| `method` | `list` | `boilerplate/extraction.ts` |
| `function` | `readFileSyncUtf8` | `boilerplate/extraction.ts` |
| `function` | `sha256` | `boilerplate/extraction.ts` |
| `function` | `tagId` | `boilerplate/extraction.ts` |
| `function` | `validateManifest` | `boilerplate/extraction.ts` |
| `function` | `walkSync` | `boilerplate/extraction.ts` |
| `method` | `write` | `boilerplate/extraction.ts` |
| `method` | `write` | `boilerplate/extraction.ts` |
| `function` | `buildBoard` | `checks/bringup.ts` |
| `function` | `check` | `checks/bringup.ts` |
| `function` | `kernel` | `checks/bringup.ts` |
| `function` | `runBoard` | `checks/bringup.ts` |
| `interface` | `ParsedArgs` | `cli/args.ts` |
| `function` | `helpText` | `cli/args.ts` |
| `function` | `parseArgs` | `cli/args.ts` |
| `interface` | `HandlerResult` | `cli/handlers.ts` |
| `function` | `boundCapsFor` | `cli/handlers.ts` |
| `function` | `buildNodeHandles` | `cli/handlers.ts` |
| `function` | `buildRunContext` | `cli/handlers.ts` |
| `function` | `dispatch` | `cli/handlers.ts` |
| `function` | `esc` | `cli/handlers.ts` |
| `function` | `formatJeslError` | `cli/handlers.ts` |
| `function` | `handleDiagnose` | `cli/handlers.ts` |
| `function` | `handleFtaEval` | `cli/handlers.ts` |
| `function` | `handleReplay` | `cli/handlers.ts` |
| `function` | `handleRun` | `cli/handlers.ts` |
| `function` | `handleValidate` | `cli/handlers.ts` |
| `function` | `isKnownKindSync` | `cli/handlers.ts` |
| `function` | `readJsonFile` | `cli/handlers.ts` |
| `function` | `main` | `cli/main.ts` |
| `class` | `Bus` | `core/bus.ts` |
| `interface` | `BusEvent` | `core/bus.ts` |
| `interface` | `BusService` | `core/bus.ts` |
| `interface` | `BusSubscription` | `core/bus.ts` |
| `function` | `deepCopy` | `core/bus.ts` |
| `function` | `deepFreeze` | `core/bus.ts` |
| `function` | `detach` | `core/bus.ts` |
| `function` | `detachAll` | `core/bus.ts` |
| `function` | `emit` | `core/bus.ts` |
| `function` | `emitEvent` | `core/bus.ts` |
| `function` | `globMatch` | `core/bus.ts` |
| `function` | `globToRegex` | `core/bus.ts` |
| `function` | `on` | `core/bus.ts` |
| `function` | `subscribe` | `core/bus.ts` |
| `class` | `ClockCap` | `core/caps.ts` |
| `interface` | `ClockService` | `core/caps.ts` |
| `class` | `ClockTag` | `core/caps.ts` |
| `class` | `EmitCap` | `core/caps.ts` |
| `class` | `Fs` | `core/caps.ts` |
| `class` | `FsCap` | `core/caps.ts` |
| `interface` | `FsService` | `core/caps.ts` |
| `class` | `Http` | `core/caps.ts` |
| `class` | `HttpCap` | `core/caps.ts` |
| `interface` | `HttpService` | `core/caps.ts` |
| `class` | `JournalCap` | `core/caps.ts` |
| `class` | `Llm` | `core/caps.ts` |
| `class` | `LlmCap` | `core/caps.ts` |
| `interface` | `LlmService` | `core/caps.ts` |
| `class` | `Shell` | `core/caps.ts` |
| `class` | `ShellCap` | `core/caps.ts` |
| `interface` | `ShellService` | `core/caps.ts` |
| `class` | `Subagent` | `core/caps.ts` |
| `class` | `SubagentCap` | `core/caps.ts` |
| `interface` | `SubagentService` | `core/caps.ts` |
| `class` | `ToolCap` | `core/caps.ts` |
| `class` | `ToolClient` | `core/caps.ts` |
| `interface` | `ToolClientService` | `core/caps.ts` |
| `function` | `buildLiveCapContext` | `core/caps.ts` |
| `function` | `callModel` | `core/caps.ts` |
| `function` | `callModel` | `core/caps.ts` |
| `function` | `capName` | `core/caps.ts` |
| `function` | `dispatch` | `core/caps.ts` |
| `function` | `dispatch` | `core/caps.ts` |
| `function` | `emit` | `core/caps.ts` |
| `function` | `emit` | `core/caps.ts` |
| `function` | `emit` | `core/caps.ts` |
| `function` | `exec` | `core/caps.ts` |
| `function` | `exec` | `core/caps.ts` |
| `function` | `invoke` | `core/caps.ts` |
| `function` | `invoke` | `core/caps.ts` |
| `function` | `makeUnboundCapError` | `core/caps.ts` |
| `function` | `provideCaps` | `core/caps.ts` |
| `function` | `read` | `core/caps.ts` |
| `function` | `read` | `core/caps.ts` |
| `function` | `request` | `core/caps.ts` |
| `function` | `request` | `core/caps.ts` |
| `function` | `requireCaps` | `core/caps.ts` |
| `function` | `tagId` | `core/caps.ts` |
| `function` | `write` | `core/caps.ts` |
| `function` | `write` | `core/caps.ts` |
| `interface` | `ChannelSnapshot` | `core/channels.ts` |
| `class` | `Channels` | `core/channels.ts` |
| `interface` | `ChannelsService` | `core/channels.ts` |
| `function` | `awaitWritten` | `core/channels.ts` |
| `function` | `declareEntry` | `core/channels.ts` |
| `function` | `deepCopy` | `core/channels.ts` |
| `method` | `entries` | `core/channels.ts` |

## Git History
```text
a5cbdd9 chore(jesl-v3): set executable bit on cli/main.ts for ~/.local/bin/jesl
232fc11 feat(jesl-v3): add root @jesl/kernel barrel, guard proof runners, wire HostTransport adapter, and close 3 TR-05 swallows (ZERO_REJECTIONS_DETECTED)
19c245f fix(jesl-v3): replace config-lock JSON.stringify + empty catch swallow with canonicalDeepEq (0 TR-05 swallows)
78e89c7 checkpoint(JESL-v3-MathEval-CanonicalDeepEq-520Tests-Verified): Fix key-order-sensitive JSON.stringify equality across all 7 sites in nodes/math-eval.ts with recursive canonicalDeepEq; verified 51/51 files, 520/520 vitest PASS
9c23544 checkpoint(JESL-v3-Wave1A-ZeroBugs-519Tests-Verified): Wave 1A B1 sealed: 83->0 FASB v2.1.1 bugs (FRACTAL_VERIFIED matrix=0.7963), 8-edge DAG cycle broken, nodes/stubs.ts deleted, 519/519 vitest + 6/6 testing-pipeline/proof.ts + CLI validate/fta-eval PASS.
e42c66b feat(jesl-v3): add native FTA tensor engine, dynamic gateway anchors, live :8090 node, and fta-eval CLI (499/499 passing)
52fd852 chore(jesl-v3-kernel): clean fork from Aether-Circuit-Board-Edition-v1.0/jesl baseline (493/493 green)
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
