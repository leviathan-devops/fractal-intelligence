# Graph Report - jesl-v3-kernel  (2026-12-27)

## Corpus Check
- 300 files · ~171,837 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2378 nodes · 4684 edges · 162 communities (154 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b4c11de1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- mod.ts
- index.ts
- caps.ts
- emit.ts
- dependencies
- nodes/shared.ts
- pba.ts
- behavior-engine.ts
- registry.ts
- extraction.ts
- Journal
- packager/shared.ts
- JESL_AUTHORITATIVE_RUNTIME_BIBLE.md
- Parser
- opencode-binding.ts
- nodes/index.ts
- infra-nodes.test.ts
- card.ts
- core/schema.ts
- slice-c-hardening.test.ts
- executor.ts
- plan-weaver/activities.ts
- handlers.ts
- battery.ts
- audit-registry.ts
- runProgram
- kernels-to-code/activities.ts
- idea-to-bible/activities.ts
- SpecBuilder
- profiles/shared.ts
- sdk/index.ts
- demo.ts
- compilerOptions
- spec-to-kernels/activities.ts
- jesl-run.ts
- input-transformer.ts
- JeslChannelUnset
- graph.ts
- errors.ts
- oracle.ts
- math-eval.ts
- evidence.ts
- meta
- ship/workflow.json
- compile.ts
- journal.ts
- calibrate.ts
- mpse-discharge.ts
- CardBuilder
- sdk/lsp.ts
- cli-live.ts
- workflow/activities.ts
- meta
- plan-weaver/workflow.json
- spec-to-kernels/workflow.json
- TESTING-PIPELINE — SKILL CARD
- bringup.ts
- bible-to-spec — JESL Lifecycle Kernel (F19 #2)
- verify/activities.ts
- Llm
- kernel-emit.ts
- warhead-bracket-output.json
- ask.json
- guard.json
- pre-arm.json
- wave-a-oracle.json
- bible-to-spec/workflow.json
- prove-plant.ts
- Spec-to-Kernels Kernel — THE INSERTION (D3)
- bracket.json
- chain.json
- fan.json
- oracle.json
- retry.json
- ship.json
- verify.json
- warhead-bracket-guard.json
- warhead-plan-gate.json
- warhead-polarity-guard.json
- warhead-preflight-guard.json
- warhead-registry-guard.json
- warhead-roster-guard.json
- bus.ts
- fta-quarantine-falsification.test.ts
- warhead-plan-negative.json
- warhead-preflight-negative.json
- autoresearch/proof.ts
- bible-math-bad.json
- bible-valid.json
- Plan-Weaver Kernel — THE WAVE PLANNER (W-0 K-KERNEL)
- SKILL-CONVERTER — SKILL CARD
- wave-a-proof.json
- wm-probe.json
- mech-gate.json
- mpse-demo.json
- PART 1 — THE MEASURED GATE TABLE (this is the proof)
- PART 2 — THE OBJECT KERNEL (how `jesl run` works)
- autoresearch/schema.ts
- AUTORESEARCH — SKILL CARD
- bible-minimal.json
- DEMO-GUARD — SKILL CARD
- demo-guard/workflow.json
- event-bus/schema.ts
- EVENT-BUS — SKILL CARD
- Idea-to-Bible Kernel — Skill Rocket
- negative-missing-name.card.json
- KERNEL-BUILDER — SKILL CARD
- kernel-builder/workflow.json
- stub-emit.ts
- scope-check/schema.ts
- SCOPE-CHECK — SKILL CARD
- scope-check/workflow.json
- Ship Kernel — K15: manifest → copy → docs → audit gate chain
- skill-nonconforming.card.json
- skill-converter/workflow.json
- sample-spec.json
- JESL TESTING PIPELINE — BUILD CONTEXT (for the next session)
- testing-pipeline/workflow.json
- fixtures-kill-resume.json
- expected-bible.json
- idea-to-bible/workflow.json
- Kernels-to-Code Kernel — Stub Inventory → Bracketed Subagent Dispatch → Per-Stub Oracle-Gate → Journal
- kernels-to-code/workflow.json
- SKILL CONVERTER — BUILD CONTEXT (as-built 2026-09-05, for the next session)
- systemone-8090.ts
- PromptNode
- warhead-registry-card.test.ts
- bad-unknown-kind.json
- parallel-5.json
- PART 4 — THE MASTER KERNEL (how it uses JESL)
- bad-spec.json
- born-off-spec.json
- Verify Kernel — Container-Suite Runner
- verify/workflow.json
- battery.test.ts
- bad-cycle.json
- bad-tier.json
- bad-unbracketed.json
- needs-llm.json
- warhead-bracket-card.test.ts
- warhead-polarity-card.test.ts
- InMemorySink
- ALL_KINDS
- PART 6 — LASME OVER JESL (aqueduct, not splash)
- PART 7 — AUTHORING
- PART 12 — PROCEDURES
- PreArmRing
- InMemoryWriter
- KERNEL BUILDER — BUILD CONTEXT (as-built 2026-09-09)
- PART 5 — THE TWO BORN KERNELS
- Card → Compiler → Kernel → Internal Machinery → Runtime Effect
- event-bus/driver.ts
- scope-check/driver.ts
- skill-conforming.md
- skill-no-steps.md
- jesl-v3-kernel — Checkpoint Manifest
- PART 9 — REFUSAL CATALOG
- skill-nonconforming.md
- aether-machine.ts
- VISUAL_CHECKPOINTS_LOG.md

## God Nodes (most connected - your core abstractions)
1. `Journal` - 47 edges
2. `NodeImpl` - 40 edges
3. `NodeResult` - 40 edges
4. `NodeInput` - 40 edges
5. `runProgram()` - 33 edges
6. `getRegisteredImplSync()` - 33 edges
7. `JeslUnknownNode` - 29 edges
8. `WorkflowDoc` - 29 edges
9. `JeslChannelUnset` - 28 edges
10. `verifyChain()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `failHandle()` --calls--> `JeslChannelUnset`  [EXTRACTED]
  tests/executor.test.ts → core/errors.ts
- `BibleDoc` --inherits--> `WorkflowDoc`  [EXTRACTED]
  kernels/idea-to-bible/activities.ts → core/schema.ts
- `opencodeBindingWith()` --calls--> `makeOpenCodeLive()`  [EXTRACTED]
  bindings/opencode-binding.ts → drivers/opencode-live.ts
- `isKnownKindSync()` --calls--> `getRegisteredImplSync()`  [EXTRACTED]
  cli/handlers.ts → core/registry.ts
- `buildNodeHandles()` --calls--> `getRegisteredImplSync()`  [EXTRACTED]
  cli/handlers.ts → core/registry.ts

## Import Cycles
- None detected.

## Communities (162 total, 8 thin omitted)

### Community 0 - "mod.ts"
Cohesion: 0.06
Nodes (65): JournalRow, allNodesSealed(), brokenCard, brokenType, castCard(), castFixture(), CastResult, diskRoundTrip() (+57 more)

### Community 1 - "index.ts"
Cohesion: 0.03
Nodes (76): artifactGateWrap, auditScanner, autoresearchDriver, autoresearchMachine, autoresearchProgram, autoresearchProof, autoresearchSchema, behaviorEngineWrap (+68 more)

### Community 2 - "caps.ts"
Cohesion: 0.05
Nodes (45): buildLiveCapContext(), capName(), Caps, CliLive, Clock, ClockCap, ClockService, ClockTag (+37 more)

### Community 3 - "emit.ts"
Cohesion: 0.09
Nodes (42): Blueprint, BlueprintFixture, BlueprintNode, buildActivitiesSkeleton(), buildAetherMachineTs(), buildCircuitJson(), buildDriverTs(), buildEffectProgramTs() (+34 more)

### Community 4 - "dependencies"
Cohesion: 0.04
Nodes (44): better-sqlite3, @effect/ai, @effect/language-service, @effect/platform, @effect/platform-node, @effect/vitest, @effect/workflow, @fac/core (+36 more)

### Community 5 - "nodes/shared.ts"
Cohesion: 0.11
Nodes (25): NodeImpl, captureEngineNode, _captureStore, store, eventFilterNode, fallbackChainNode, Assert, AssertOp (+17 more)

### Community 6 - "pba.ts"
Cohesion: 0.10
Nodes (30): escalationMap, escalationMemoryNode, _resetEscalationState(), intentClassifierNode, ratioClassifierNode, _resetSynapseState(), strengthMap, synapseNode (+22 more)

### Community 7 - "behavior-engine.ts"
Cohesion: 0.10
Nodes (34): attachPtaScanner(), extractTool(), makePtaService, PTA_DETECT_EVENT, makePreArmRing(), PBA_HIT_EVENT, PbaHitPayload, PTA_ALLOW_REASON (+26 more)

### Community 8 - "registry.ts"
Cohesion: 0.09
Nodes (18): requireCaps(), getRegisteredImplSync(), globalRegistryStore, isStubImpl(), makeRegistry, NodeRegistry, NodeRegistryLive, RegistryRow (+10 more)

### Community 9 - "extraction.ts"
Cohesion: 0.09
Nodes (30): capsToStrings(), DIRS_TO_COPY, extractBoilerplate(), ExtractionManifest, ExtractionResult, FileWriter, getProfile(), isValidManifest() (+22 more)

### Community 10 - "Journal"
Cohesion: 0.10
Nodes (29): Bus, BusEvent, Journal, attachAuditScanner, hasTriplet(), attachLspScanner, extractFile(), InMemoryLsp() (+21 more)

### Community 11 - "packager/shared.ts"
Cohesion: 0.10
Nodes (26): buildChain(), emitChain(), emitChainFromDoc(), canonicalJson(), ChainDescriptor, ChainStep, InMemoryWriter, isKnownKindSync() (+18 more)

### Community 12 - "JESL_AUTHORITATIVE_RUNTIME_BIBLE.md"
Cohesion: 0.06
Nodes (33): PART 0 — HOW TO READ THIS FILE, PART 10 — TROUBLESHOOTING, PART 11 — LAWS (binding), PART 13 — CORRECT / WRONG, PART 14 — REMAINING GATES (honest remaining work), PART 15 — QUICK REFERENCE, PART 16 — GLOSSARY, PART 17 — THE MACRO PIPELINE (ASCII, measured) (+25 more)

### Community 13 - "Parser"
Cohesion: 0.17
Nodes (15): JeslOracleMissing, extractFencedMath(), MATH_EXPR_KINDS, MathExpr, MPSE_DEPTH_LIMIT, MPSE_DOMAIN_LIMIT, MpseError, parseMathExpr() (+7 more)

### Community 14 - "opencode-binding.ts"
Cohesion: 0.12
Nodes (16): isValidParagonHostBinding(), KERNEL_TAGS, KernelCaps, makeParagonHostBinding(), ParagonHostBinding, REQUIRED_CAPS, validateParagonHostBinding(), makeOpenCodeBinding() (+8 more)

### Community 15 - "nodes/index.ts"
Cohesion: 0.12
Nodes (23): ClockLive, CbEntry, CbState, _circuitStore, _circuitStoreFor, _resetCircuit(), stores, _cronStore (+15 more)

### Community 16 - "infra-nodes.test.ts"
Cohesion: 0.09
Nodes (18): circuitBreakerNode, defaultTable, _machineDefaultTable, machineNode, _machineStore, _machineStoreFor, machineStores, TransitionTable (+10 more)

### Community 17 - "card.ts"
Cohesion: 0.09
Nodes (15): asPath(), AssertOp, BracketDecl, gate(), GateNode, GenericNode, node(), NodeLike (+7 more)

### Community 18 - "core/schema.ts"
Cohesion: 0.16
Nodes (24): JeslUnknownNode, canonicalSerializeExport, simpleHashExport, stubImpl(), decodeDoc(), EdgeDecl, GENERATION_KINDS, mapParseError() (+16 more)

### Community 19 - "slice-c-hardening.test.ts"
Cohesion: 0.13
Nodes (18): BusService, busDenyMaps, busInstalled, clearBridgeState(), detachAll(), ensurePtaSubscription(), getDenyMap(), hookBridgeBusEventTypes (+10 more)

### Community 20 - "executor.ts"
Cohesion: 0.13
Nodes (20): CompiledProgram, CompileOpts, GENERATION_KINDS, JeslError, ChannelsView, JournalRow, JournalView, NodeHandle (+12 more)

### Community 21 - "plan-weaver/activities.ts"
Cohesion: 0.14
Nodes (25): AcceptanceRow, assertAcceptance(), assertDisjoint(), cardToDesk(), deriveWavePlan(), DeskSpec, failChannel(), failUnknown() (+17 more)

### Community 22 - "handlers.ts"
Cohesion: 0.18
Nodes (19): helpText(), parseArgs(), ParsedArgs, buildNodeHandles(), buildRunContext(), dispatch(), formatJeslError(), handleDiagnose() (+11 more)

### Community 23 - "battery.ts"
Cohesion: 0.18
Nodes (24): handleRun(), BatteryRow, BatteryScenarios, BatterySummary, CORE_DIR, __dirname, __filename, FIXTURES (+16 more)

### Community 24 - "audit-registry.ts"
Cohesion: 0.11
Nodes (14): EvidenceEvent, VerdictRecord, AuditFinding, _auditRegistry, _auditRegistryClear(), _auditRegistryCount(), _auditRegistryFor, _auditRegistryGet() (+6 more)

### Community 25 - "runProgram"
Cohesion: 0.15
Nodes (20): runBoard(), buildHandles(), compileCard(), isKnownKind(), toRunContext(), runProgram(), KERNEL_CAPS, KERNEL_NAME (+12 more)

### Community 26 - "kernels-to-code/activities.ts"
Cohesion: 0.15
Nodes (18): Subagent, SubagentCap, actualFromCode(), extractCode(), GeneratedCode, inventoryStubs(), journalAppend(), KernelsToCodeReport (+10 more)

### Community 27 - "idea-to-bible/activities.ts"
Cohesion: 0.18
Nodes (20): BibleDoc, buildNodeHandles(), EXPLORE_ANGLES, exploreOne(), ExploreResult, failExplore(), ideaHash(), journalAppend() (+12 more)

### Community 28 - "SpecBuilder"
Cohesion: 0.12
Nodes (8): BuiltNode, TraceDecl, WorkflowCard, KernelSpec, NegativeDecl, SkillDecl, spec(), SpecBuilder

### Community 29 - "profiles/shared.ts"
Cohesion: 0.12
Nodes (20): Fs, FsCap, Shell, ShellCap, defaultProfile, errs, BracketSpec, BracketSpecSchema (+12 more)

### Community 30 - "sdk/index.ts"
Cohesion: 0.19
Nodes (19): NodeFamily, cycleIds(), FOOTPRINT, footprintOf(), netlist, NetlistComponent, NetlistErc, NetlistNet (+11 more)

### Community 31 - "demo.ts"
Cohesion: 0.13
Nodes (18): calibrate(), CalibrateRow, compileDoc(), compileOracle(), detectPendingParallel(), emitKernelProto(), isKnownKindSync(), KernelProto (+10 more)

### Community 32 - "compilerOptions"
Cohesion: 0.10
Nodes (20): dist, node_modules, tests/battery.test.ts, tests/battery.ts, tests/fixtures-kill-resume.json, **/*.ts, vitest/globals, compilerOptions (+12 more)

### Community 33 - "spec-to-kernels/activities.ts"
Cohesion: 0.15
Nodes (17): RunSummary, assertD17(), journalAppend(), runDryRun(), runSpecToKernels(), specToKernels(), SpecToKernelsActivity, SpecToKernelsInput (+9 more)

### Community 34 - "jesl-run.ts"
Cohesion: 0.17
Nodes (15): Verdict, failingHandle, makeNodeActivity(), hashSeed(), idempotencyKeyFor(), JeslErrorSchema, JeslRun, JeslRunLive (+7 more)

### Community 35 - "input-transformer.ts"
Cohesion: 0.17
Nodes (19): makeStratifiedTensor(), AfmcAnchorSpec, CompositeAnchorSpec, evalMpseExpr(), GatewayAnchorSpec, HookCwdAnchorSpec, MpseAnchorSpec, ReportGateAnchorSpec (+11 more)

### Community 36 - "JeslChannelUnset"
Cohesion: 0.25
Nodes (15): JeslChannelUnset, auditGateChain(), buildManifest(), buildManifestEffect(), copyArtifacts(), generateDocs(), hashContent(), journalAppend() (+7 more)

### Community 37 - "graph.ts"
Cohesion: 0.12
Nodes (5): buildGraph(), buildIndex(), Graph, GraphIndex, GraphService

### Community 38 - "errors.ts"
Cohesion: 0.18
Nodes (9): Channels, ChannelSnapshot, ChannelsService, makeChannels, makeTestChannels, JESL_TOKENS, JeslCycle, JeslNoSeed (+1 more)

### Community 39 - "oracle.ts"
Cohesion: 0.21
Nodes (15): assertNoNulBytes(), compileOracle(), computeExprLocal(), dischargeInternal(), dischargeRule(), DischargeStatus, hasFreeVar(), isTautologyAst() (+7 more)

### Community 40 - "math-eval.ts"
Cohesion: 0.21
Nodes (11): configLockNode, _configLockStore, lockStore, _resetConfigLock(), canonicalDeepEq(), evalInline(), findCausalLookaheadViolation(), mathEvalNode (+3 more)

### Community 41 - "evidence.ts"
Cohesion: 0.18
Nodes (14): _analyzeResult, _canSourceChange, _canStatus, CLAIM_FRESH_WINDOW_MS, EvidenceKind, EvidenceMachine, EvidenceMachineLive, EvidenceMachineTestLive (+6 more)

### Community 42 - "meta"
Cohesion: 0.12
Nodes (15): edges, Fs, Shell, meta, caps, description, driver, kernelKind (+7 more)

### Community 43 - "ship/workflow.json"
Cohesion: 0.12
Nodes (15): edges, gates, journal, durable, path, meta, description, name (+7 more)

### Community 44 - "compile.ts"
Cohesion: 0.23
Nodes (15): asObject(), checkUnbracketed(), compile(), CompileResult, compileToIr(), emitEffectSource(), emitSourceFor(), knownKind() (+7 more)

### Community 45 - "journal.ts"
Cohesion: 0.20
Nodes (13): canonicalSerialize(), FileSinkTag, HashCap, HashCapLive, hashWithCap(), InMemoryJournalLive, InMemorySinkLive, JournalRowDraft (+5 more)

### Community 46 - "calibrate.ts"
Cohesion: 0.20
Nodes (11): calibrate(), CalibrationReport, CalibrationRow, dischargeViaRegistry(), isRegistryLike(), makeDelegatingRegistry(), normalizeRegistry(), Sample (+3 more)

### Community 47 - "mpse-discharge.ts"
Cohesion: 0.17
Nodes (5): mpseDischargeNode, normalizeSamples(), resolveSamples(), oracleDischargeNode, oracleGateNode

### Community 48 - "CardBuilder"
Cohesion: 0.13
Nodes (4): card(), CardBuilder, isNodeLike(), resolveNode()

### Community 49 - "sdk/lsp.ts"
Cohesion: 0.20
Nodes (14): complete(), CompletionItem, cycleNodes(), diag(), diagnose(), Diagnostic, DiagnosticSeverity, extract() (+6 more)

### Community 50 - "cli-live.ts"
Cohesion: 0.14
Nodes (12): FsLive, HttpLive, JournalLive, JournalLive, CliLive, FsLive, HashCapLiveReal, HashReal (+4 more)

### Community 51 - "workflow/activities.ts"
Cohesion: 0.16
Nodes (11): NodeInput, scenarioS7(), AskAnswerSchema, AskQuestionSchema, DurableAsk, hasAnswer(), hasAsk(), JeslErrorSchema (+3 more)

### Community 52 - "meta"
Cohesion: 0.14
Nodes (13): edges, Fs, Shell, meta, caps, description, kernelKind, name (+5 more)

### Community 53 - "plan-weaver/workflow.json"
Cohesion: 0.14
Nodes (13): edges, gates, journal, durable, path, meta, description, name (+5 more)

### Community 54 - "spec-to-kernels/workflow.json"
Cohesion: 0.14
Nodes (13): edges, gates, journal, durable, path, meta, description, name (+5 more)

### Community 55 - "TESTING-PIPELINE — SKILL CARD"
Cohesion: 0.14
Nodes (13): Adversarial map (what proof.ts attacks), Fixtures (cast with --in fixtures/<key>.json), Graph, Inputs, Known deviation (fail-fast is verdict-level), Outputs, TESTING-PIPELINE — SKILL CARD, The vacuous/hostile laws (+5 more)

### Community 56 - "bringup.ts"
Cohesion: 0.17
Nodes (11): board, BOUND, buildBoard(), checks, diags, kernel(), nl, ok (+3 more)

### Community 57 - "bible-to-spec — JESL Lifecycle Kernel (F19 #2)"
Cohesion: 0.15
Nodes (12): Activities, bible-to-spec — JESL Lifecycle Kernel (F19 #2), Caps, Fixtures, Journal Invariants, Known Gaps, Pipeline, Purpose (+4 more)

### Community 58 - "verify/activities.ts"
Cohesion: 0.23
Nodes (10): makeArtifactFixture(), runScenario(), runVerify(), runVerifyWithBatteryShape(), toRow(), VerifyArtifacts, VerifyReport, VerifyRow (+2 more)

### Community 59 - "Llm"
Cohesion: 0.21
Nodes (7): Llm, LlmCap, JeslCapUnbound, DRIVER_NAME, hasLlm, KERNEL_CAPS, ResearchDriverLive

### Community 60 - "kernel-emit.ts"
Cohesion: 0.27
Nodes (10): isValidTier2Bracket(), JeslUnbracketedGeneration, activitySkeletonFor(), buildProto(), DocNode, emitKernelProto(), exprSourceOf(), GENERATION_OR_LLM_KINDS (+2 more)

### Community 61 - "warhead-bracket-output.json"
Cohesion: 0.17
Nodes (11): bracket, confidenceFloor, contract, contract, generatedBy, output, detail, effect (+3 more)

### Community 62 - "ask.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, slots, tier, nodes, $schema (+2 more)

### Community 63 - "guard.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, slots, tier, nodes, $schema (+2 more)

### Community 64 - "pre-arm.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, slots, tier, nodes, $schema (+2 more)

### Community 65 - "wave-a-oracle.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, tier, nodes, $schema, vars (+2 more)

### Community 66 - "bible-to-spec/workflow.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, tier, nodes, $schema, vars (+2 more)

### Community 67 - "prove-plant.ts"
Cohesion: 0.18
Nodes (9): builder, Gate, gates, live, master, publicDir, results, ROOT (+1 more)

### Community 68 - "Spec-to-Kernels Kernel — THE INSERTION (D3)"
Cohesion: 0.18
Nodes (10): D17 Guard, Dry-Run Law, Files, Fuse, Launch, Laws, Output IS the Macro Kernel Prototype, Spec-to-Kernels Kernel — THE INSERTION (D3) (+2 more)

### Community 69 - "bracket.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 70 - "chain.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 71 - "fan.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 72 - "oracle.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 73 - "retry.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 74 - "ship.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 75 - "verify.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 76 - "warhead-bracket-guard.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 77 - "warhead-plan-gate.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 78 - "warhead-polarity-guard.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 79 - "warhead-preflight-guard.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 80 - "warhead-registry-guard.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 81 - "warhead-roster-guard.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 82 - "bus.ts"
Cohesion: 0.33
Nodes (8): BusLive, BusSubscription, deepCopy(), deepFreeze(), EventBus, globMatch(), globToRegex(), makeBus

### Community 83 - "fta-quarantine-falsification.test.ts"
Cohesion: 0.33
Nodes (7): assertAxisVariance(), evaluateDualPolarityField(), FtaKernelError, solveCauchyFactorGraph(), solveViterbi2Best(), HOME, QUARANTINE

### Community 84 - "warhead-plan-negative.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 85 - "warhead-preflight-negative.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 86 - "autoresearch/proof.ts"
Cohesion: 0.27
Nodes (7): CASES, main, proofProgram, record(), rows, MockLlmFill, MockLlmLive

### Community 87 - "bible-math-bad.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, tier, nodes, $schema, vars (+1 more)

### Community 88 - "bible-valid.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, tier, nodes, $schema, vars (+1 more)

### Community 89 - "Plan-Weaver Kernel — THE WAVE PLANNER (W-0 K-KERNEL)"
Cohesion: 0.20
Nodes (9): Disjoint Law, Files, Fuse, Gate Law, Launch, Laws, Plan-Weaver Kernel — THE WAVE PLANNER (W-0 K-KERNEL), What It Does — The Pipeline (§3.2) (+1 more)

### Community 90 - "SKILL-CONVERTER — SKILL CARD"
Cohesion: 0.20
Nodes (9): Inputs, Outputs, Requirements, Script-test, SKILL-CONVERTER — SKILL CARD, The section contract (byte-exact, REQUIRED), What FAIL looks like, What PASS looks like (+1 more)

### Community 91 - "wave-a-proof.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 92 - "wm-probe.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 93 - "mech-gate.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, event

### Community 94 - "mpse-demo.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, demo

### Community 95 - "PART 1 — THE MEASURED GATE TABLE (this is the proof)"
Cohesion: 0.22
Nodes (9): 1.1 compileCard (construction ≠ execution) — 210ms, 1.2 Master Kernel builder proof (32/32) — 222ms, 1.3 Object kernel — positive casts, 1.4 Object kernel — frozen tokens (EXIT 2), 1.5 Two kernels born from KERNEL-SPEC, then executed, 1.6 Master card E2E — JESL running JESL — EIGHT NODES — 7313ms, 1.7 tsc of the tree — 6692ms EXIT 0, 1.8 What was NOT claimed (+1 more)

### Community 96 - "PART 2 — THE OBJECT KERNEL (how `jesl run` works)"
Cohesion: 0.22
Nodes (9): 2.1 Entry, 2.2 Pinout — WorkflowDoc, 2.3 Registry — single kind→impl map, 2.4 Dataflow clock — runProgram, 2.5 Journal, 2.6 Frozen tokens (runtime vocabulary — D15), 2.7 Node = Effect program, 2.8 guard.json walkthrough (live) (+1 more)

### Community 97 - "autoresearch/schema.ts"
Cohesion: 0.22
Nodes (8): KERNEL_CAPS, KERNEL_DRIVER, KERNEL_KIND, KernelName, KernelTier, NodeId, UsedKind, UsedKinds

### Community 98 - "AUTORESEARCH — SKILL CARD"
Cohesion: 0.22
Nodes (8): AUTORESEARCH — SKILL CARD, Fixtures, Graph, Inputs, Outputs, What FAIL looks like, What PASS looks like, When to run

### Community 99 - "bible-minimal.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, bible

### Community 100 - "DEMO-GUARD — SKILL CARD"
Cohesion: 0.22
Nodes (8): DEMO-GUARD — SKILL CARD, Fixtures (cast with --in fixtures/<key>.vars.json), Graph, Inputs, Outputs, What FAIL looks like, What PASS looks like, When to run

### Community 101 - "demo-guard/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 102 - "event-bus/schema.ts"
Cohesion: 0.22
Nodes (8): KERNEL_CAPS, KERNEL_DRIVER, KERNEL_KIND, KernelName, KernelTier, NodeId, UsedKind, UsedKinds

### Community 103 - "EVENT-BUS — SKILL CARD"
Cohesion: 0.22
Nodes (8): EVENT-BUS — SKILL CARD, Fixtures, Graph, Inputs, Outputs, What FAIL looks like, What PASS looks like, When to run

### Community 104 - "Idea-to-Bible Kernel — Skill Rocket"
Cohesion: 0.22
Nodes (8): Fuse, Idea-to-Bible Kernel — Skill Rocket, Launch, Laws, Payload, Verification, When to Fire, Workflow

### Community 105 - "negative-missing-name.card.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 106 - "KERNEL-BUILDER — SKILL CARD"
Cohesion: 0.22
Nodes (8): Inputs, KERNEL-BUILDER — SKILL CARD, Outputs, Requirements for the recursion, Script-test, What FAIL looks like, What PASS looks like, When to run

### Community 107 - "kernel-builder/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 108 - "stub-emit.ts"
Cohesion: 0.28
Nodes (8): CodeStub, KernelProto, OracleRule, buildStub(), CodeStub, DocNodeLite, emitStubs(), WorkflowDocLite

### Community 109 - "scope-check/schema.ts"
Cohesion: 0.22
Nodes (8): KERNEL_CAPS, KERNEL_DRIVER, KERNEL_KIND, KernelName, KernelTier, NodeId, UsedKind, UsedKinds

### Community 110 - "SCOPE-CHECK — SKILL CARD"
Cohesion: 0.22
Nodes (8): Fixtures, Graph, Inputs, Outputs, SCOPE-CHECK — SKILL CARD, What FAIL looks like, What PASS looks like, When to run

### Community 111 - "scope-check/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 112 - "Ship Kernel — K15: manifest → copy → docs → audit gate chain"
Cohesion: 0.22
Nodes (8): Identity, Launch, Laws, Payload, Ship Kernel — K15: manifest → copy → docs → audit gate chain, Verification, When to use, Workflow Steps

### Community 113 - "skill-nonconforming.card.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 114 - "skill-converter/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 115 - "sample-spec.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, demo

### Community 116 - "JESL TESTING PIPELINE — BUILD CONTEXT (for the next session)"
Cohesion: 0.22
Nodes (8): GATES (same 5-gate ladder), JESL TESTING PIPELINE — BUILD CONTEXT (for the next session), MISSION, OPEN QUESTIONS (operator optimizes the design), THE BUILD SHAPE, THE INPUT SCHEMA (what the kernel consumes), THE LAYER MODEL (what each layer proves — the operator's Layer 0→2 train), WHAT EXISTS (verified, read-first)

### Community 117 - "testing-pipeline/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 118 - "fixtures-kill-resume.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, seed

### Community 119 - "expected-bible.json"
Cohesion: 0.25
Nodes (7): edges, meta, description, name, tier, nodes, $schema

### Community 120 - "idea-to-bible/workflow.json"
Cohesion: 0.25
Nodes (7): edges, meta, description, name, tier, nodes, $schema

### Community 121 - "Kernels-to-Code Kernel — Stub Inventory → Bracketed Subagent Dispatch → Per-Stub Oracle-Gate → Journal"
Cohesion: 0.25
Nodes (7): Dispatch contract (stub-mode), Fuse, Kernels-to-Code Kernel — Stub Inventory → Bracketed Subagent Dispatch → Per-Stub Oracle-Gate → Journal, Launch, Laws, Payload, Workflow

### Community 122 - "kernels-to-code/workflow.json"
Cohesion: 0.25
Nodes (7): edges, meta, description, name, tier, nodes, $schema

### Community 123 - "SKILL CONVERTER — BUILD CONTEXT (as-built 2026-09-05, for the next session)"
Cohesion: 0.25
Nodes (7): DECISIONS (operator-locked or adjudicated — do not re-litigate), FILE INVENTORY, GATES (the 5-gate ladder — re-run all after ANY change here), MISSION, SKILL CONVERTER — BUILD CONTEXT (as-built 2026-09-05, for the next session), THE AS-BUILT SHAPE, VERIFIED STATE (2026-09-05, all measured this session)

### Community 124 - "systemone-8090.ts"
Cohesion: 0.32
Nodes (7): callSystemOne8090(), extractNoulProb(), resolveSystemOneUrl(), systemOne8090JudgeNode, SystemOneCardConfig, SystemOneEvalResult, SystemOneQuestionSpec

### Community 126 - "warhead-registry-card.test.ts"
Cohesion: 0.29
Nodes (5): cardPath, cliCast(), execFile, jeslRoot, NOTE: inventory->oracle via MUST name the upstream output field

### Community 127 - "bad-unknown-kind.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 128 - "parallel-5.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 129 - "PART 4 — THE MASTER KERNEL (how it uses JESL)"
Cohesion: 0.29
Nodes (7): 4.1 Identity, 4.2 KERNEL-SPEC shape (what emit actually parses), 4.3 Audits, 4.4 What emit writes (MK-2 — landed), 4.5 Recursion law (FIX-1), 4.6 Why emit is allowed to use node:fs, PART 4 — THE MASTER KERNEL (how it uses JESL)

### Community 130 - "bad-spec.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 131 - "born-off-spec.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 132 - "Verify Kernel — Container-Suite Runner"
Cohesion: 0.29
Nodes (6): Fuse, Launch, Laws, Payload, Verify Kernel — Container-Suite Runner, Workflow

### Community 133 - "verify/workflow.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 134 - "battery.test.ts"
Cohesion: 0.29
Nodes (6): BLOCKED_TOK, __dirname, __filename, fixturesDir, PASS_TOK, testsDir

### Community 135 - "bad-cycle.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 136 - "bad-tier.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 137 - "bad-unbracketed.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 138 - "needs-llm.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 139 - "warhead-bracket-card.test.ts"
Cohesion: 0.33
Nodes (4): cardPath, cliCast(), execFile, jeslRoot

### Community 140 - "warhead-polarity-card.test.ts"
Cohesion: 0.33
Nodes (4): cardPath, cliCast(), execFile, jeslRoot

### Community 142 - "ALL_KINDS"
Cohesion: 0.33
Nodes (5): ALL_KINDS, cards, kindMap, out, root

### Community 143 - "PART 6 — LASME OVER JESL (aqueduct, not splash)"
Cohesion: 0.33
Nodes (6): 6.1 Packets (the binary), 6.2 Dynamic var X on every bash of event E, 6.3 Who must not do what, 6.4 Worked packet — bash → event-bus, 6.5 Electrical-engineering reading (why this works), PART 6 — LASME OVER JESL (aqueduct, not splash)

### Community 144 - "PART 7 — AUTHORING"
Cohesion: 0.33
Nodes (6): 7.1 To run work, 7.2 To birth a kernel, 7.3 To add a node kind, 7.4 To write a node in Effect, 7.5 Card doctrine, PART 7 — AUTHORING

### Community 145 - "PART 12 — PROCEDURES"
Cohesion: 0.33
Nodes (6): P1 Cast a card, P2 Birth a kernel, P3 Prove the builder, P4 Token tripwire, P5 compileCard, PART 12 — PROCEDURES

### Community 148 - "KERNEL BUILDER — BUILD CONTEXT (as-built 2026-09-09)"
Cohesion: 0.40
Nodes (4): KERNEL BUILDER — BUILD CONTEXT (as-built 2026-09-09), MK WAVES, REFUSALS (admission, nothing written), THE EIGHT-NODE MACHINE (on disk, kernels/kernel-builder/workflow.json)

### Community 149 - "PART 5 — THE TWO BORN KERNELS"
Cohesion: 0.50
Nodes (4): 5.1 scope-check (tier1-machine), 5.2 event-bus (tier1-machine) — the LASME backplane stub, 5.3 Generated proof contract, PART 5 — THE TWO BORN KERNELS

### Community 150 - "Card → Compiler → Kernel → Internal Machinery → Runtime Effect"
Cohesion: 0.50
Nodes (4): Card → Compiler → Kernel → Internal Machinery → Runtime Effect, JESL AUTHORITATIVE RUNTIME BIBLE, Pin: Effect 3.22 · bun 1.4.2 · `trident-workflow-v1` · eight frozen tokens · no second runtime · MK-3 eight-node machine LIVE, Status: MEASURED on 2026-09-09T00:57:14Z against `/workspace/jesl`

### Community 151 - "event-bus/driver.ts"
Cohesion: 0.50
Nodes (3): DRIVER_NAME, hasLlm, KERNEL_CAPS

### Community 152 - "scope-check/driver.ts"
Cohesion: 0.50
Nodes (3): DRIVER_NAME, hasLlm, KERNEL_CAPS

### Community 153 - "skill-conforming.md"
Cohesion: 0.50
Nodes (3): CONTRACTS, MISSION, PROCEDURES

### Community 154 - "skill-no-steps.md"
Cohesion: 0.50
Nodes (3): CONTRACTS, MISSION, PROCEDURES

### Community 156 - "PART 9 — REFUSAL CATALOG"
Cohesion: 0.67
Nodes (3): 9.1 Runtime (frozen), 9.2 Emission (plain), PART 9 — REFUSAL CATALOG

## Knowledge Gaps
- **1086 isolated node(s):** `$schema`, `name`, `tier`, `description`, `slots` (+1081 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Journal` connect `Journal` to `caps.ts`, `nodes/shared.ts`, `pba.ts`, `behavior-engine.ts`, `registry.ts`, `battery.test.ts`, `opencode-binding.ts`, `infra-nodes.test.ts`, `core/schema.ts`, `slice-c-hardening.test.ts`, `executor.ts`, `plan-weaver/activities.ts`, `battery.ts`, `kernels-to-code/activities.ts`, `idea-to-bible/activities.ts`, `profiles/shared.ts`, `spec-to-kernels/activities.ts`, `jesl-run.ts`, `JeslChannelUnset`, `journal.ts`, `workflow/activities.ts`, `verify/activities.ts`, `Llm`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `PromptNode` connect `PromptNode` to `card.ts`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `GraphIndex` connect `graph.ts` to `executor.ts`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **What connects `$schema`, `name`, `tier` to the rest of the system?**
  _1086 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `mod.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06172839506172839 - nodes in this community are weakly interconnected._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.025974025974025976 - nodes in this community are weakly interconnected._
- **Should `caps.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05102040816326531 - nodes in this community are weakly interconnected._