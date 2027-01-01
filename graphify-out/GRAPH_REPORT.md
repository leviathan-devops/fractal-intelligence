# Graph Report - jesl-v3-kernel  (2026-12-30)

## Corpus Check
- 308 files · ~186,954 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2432 nodes · 4824 edges · 157 communities (148 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3cb0ebe5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.ts
- caps.ts
- registry.ts
- compiler.ts
- emit.ts
- dependencies
- mod.ts
- evidence.ts
- nodes/shared.ts
- driver.test.ts
- WorkflowDoc
- behavior-engine.ts
- profiles/shared.ts
- bible-to-spec/activities.ts
- input-transformer.ts
- JESL_AUTHORITATIVE_RUNTIME_BIBLE.md
- infra-nodes.test.ts
- nodes/index.ts
- parser.ts
- card.ts
- extraction.ts
- JeslChannelUnset
- opencode-binding.ts
- battery.ts
- scanners/lsp.ts
- plan-weaver/activities.ts
- handlers.ts
- oracle.ts
- pba.ts
- audit-registry.ts
- idea-to-bible/activities.ts
- journal.ts
- SpecBuilder
- executor.test.ts
- sdk/index.ts
- compilerOptions
- JeslUnknownNode
- slice-c-hardening.test.ts
- synapse.ts
- math-eval.ts
- core/schema.ts
- fta-quarantine-falsification.test.ts
- meta
- ship/workflow.json
- demo.ts
- compile.ts
- mpse-discharge.ts
- CardBuilder
- sdk/lsp.ts
- meta
- plan-weaver/workflow.json
- spec-to-kernels/workflow.json
- TESTING-PIPELINE — SKILL CARD
- bringup.ts
- prompt.ts
- bible-to-spec — JESL Lifecycle Kernel (F19 #2)
- verify/activities.ts
- warhead-bracket-output.json
- args.ts
- PreArmRing
- ask.json
- guard.json
- pre-arm.json
- wave-a-oracle.json
- Journal
- kernel-emit.ts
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
- GraphIndex
- warhead-plan-negative.json
- warhead-preflight-negative.json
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
- event-bus/aether-machine.ts
- scope-check/schema.ts
- SCOPE-CHECK — SKILL CARD
- meta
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
- sdk.test.ts
- warhead-registry-card.test.ts
- bad-unknown-kind.json
- parallel-5.json
- PART 4 — THE MASTER KERNEL (how it uses JESL)
- bad-spec.json
- born-off-spec.json
- Verify Kernel — Container-Suite Runner
- verify/workflow.json
- bad-cycle.json
- bad-tier.json
- bad-unbracketed.json
- needs-llm.json
- warhead-bracket-card.test.ts
- warhead-polarity-card.test.ts
- scope-check/aether-machine.ts
- PART 6 — LASME OVER JESL (aqueduct, not splash)
- PART 7 — AUTHORING
- PART 12 — PROCEDURES
- Llm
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
- autoresearch/aether-machine.ts
- VISUAL_CHECKPOINTS_LOG.md

## God Nodes (most connected - your core abstractions)
1. `Journal` - 47 edges
2. `NodeImpl` - 41 edges
3. `NodeResult` - 41 edges
4. `NodeInput` - 41 edges
5. `runProgram()` - 37 edges
6. `getRegisteredImplSync()` - 34 edges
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
- `runBoard()` --calls--> `compileCard()`  [EXTRACTED]
  checks/bringup.ts → core/compiler.ts
- `runBoard()` --calls--> `toRunContext()`  [EXTRACTED]
  checks/bringup.ts → core/compiler.ts

## Import Cycles
- None detected.

## Communities (157 total, 9 thin omitted)

### Community 0 - "index.ts"
Cohesion: 0.02
Nodes (80): artifactGateWrap, auditScanner, autoresearchDriver, autoresearchMachine, autoresearchProgram, autoresearchProof, autoresearchSchema, behaviorEngineWrap (+72 more)

### Community 1 - "caps.ts"
Cohesion: 0.04
Nodes (54): buildLiveCapContext(), capName(), Caps, CliLive, Clock, ClockService, EmitLive, EmitTest (+46 more)

### Community 2 - "registry.ts"
Cohesion: 0.11
Nodes (17): requireCaps(), getRegisteredImplSync(), globalRegistryStore, isStubImpl(), makeRegistry, NodeRegistry, NodeRegistryLive, RegistryRow (+9 more)

### Community 3 - "compiler.ts"
Cohesion: 0.09
Nodes (35): buildHandles(), checkUnbracketed(), compileCard(), CompiledProgram, CompileOpts, GENERATION_KINDS, isKnownKind(), isValidTier2Bracket() (+27 more)

### Community 4 - "emit.ts"
Cohesion: 0.09
Nodes (42): Blueprint, BlueprintFixture, BlueprintNode, buildActivitiesSkeleton(), buildAetherMachineTs(), buildCircuitJson(), buildDriverTs(), buildEffectProgramTs() (+34 more)

### Community 5 - "dependencies"
Cohesion: 0.04
Nodes (44): better-sqlite3, @effect/ai, @effect/language-service, @effect/platform, @effect/platform-node, @effect/vitest, @effect/workflow, @fac/core (+36 more)

### Community 6 - "mod.ts"
Cohesion: 0.06
Nodes (66): JournalRow, verifyChain(), allNodesSealed(), brokenCard, brokenType, castCard(), castFixture(), CastResult (+58 more)

### Community 7 - "evidence.ts"
Cohesion: 0.12
Nodes (17): _analyzeResult, _canSourceChange, _canStatus, CLAIM_FRESH_WINDOW_MS, EvidenceEvent, EvidenceKind, EvidenceMachine, EvidenceMachineLive (+9 more)

### Community 8 - "nodes/shared.ts"
Cohesion: 0.11
Nodes (24): NodeImpl, captureEngineNode, _captureStore, store, eventFilterNode, fallbackChainNode, Assert, AssertOp (+16 more)

### Community 9 - "driver.test.ts"
Cohesion: 0.18
Nodes (11): BusService, busDenyMaps, busInstalled, clearBridgeState(), detachAll(), ensurePtaSubscription(), getDenyMap(), hookBridgeBusEventTypes (+3 more)

### Community 10 - "WorkflowDoc"
Cohesion: 0.10
Nodes (28): JeslError, WorkflowDoc, buildChain(), emitChain(), emitChainFromDoc(), canonicalJson(), ChainDescriptor, ChainStep (+20 more)

### Community 11 - "behavior-engine.ts"
Cohesion: 0.11
Nodes (30): attachPtaScanner(), extractTool(), makePtaService, PTA_DETECT_EVENT, makePreArmRing(), PBA_HIT_EVENT, PbaHitPayload, PTA_ALLOW_REASON (+22 more)

### Community 12 - "profiles/shared.ts"
Cohesion: 0.09
Nodes (31): Fs, FsCap, Http, HttpCap, Shell, ShellCap, defaultProfile, errs (+23 more)

### Community 13 - "bible-to-spec/activities.ts"
Cohesion: 0.26
Nodes (15): simpleHashExport, decodeDoc(), activities, buildSpecCandidate(), digestBible(), DigestResult, extractFRs(), FR (+7 more)

### Community 14 - "input-transformer.ts"
Cohesion: 0.14
Nodes (24): HostTransformIo, makeStratifiedTensor(), AfmcAnchorSpec, CompositeAnchorSpec, CompositeAnchorSpecSchema, decodeStrictAnchor(), evalMpseExpr(), GatewayAnchorSpec (+16 more)

### Community 15 - "JESL_AUTHORITATIVE_RUNTIME_BIBLE.md"
Cohesion: 0.06
Nodes (33): PART 0 — HOW TO READ THIS FILE, PART 10 — TROUBLESHOOTING, PART 11 — LAWS (binding), PART 13 — CORRECT / WRONG, PART 14 — REMAINING GATES (honest remaining work), PART 15 — QUICK REFERENCE, PART 16 — GLOSSARY, PART 17 — THE MACRO PIPELINE (ASCII, measured) (+25 more)

### Community 16 - "infra-nodes.test.ts"
Cohesion: 0.08
Nodes (18): defaultTable, _machineDefaultTable, machineNode, _machineStore, _machineStoreFor, machineStores, TransitionTable, replaySourceNode (+10 more)

### Community 17 - "nodes/index.ts"
Cohesion: 0.14
Nodes (19): ClockLive, _cronStore, cronTriggerNode, lastFire, _resetCron(), channelMap, emittedLog, eventReactivateNode (+11 more)

### Community 18 - "parser.ts"
Cohesion: 0.15
Nodes (18): JeslOracleMissing, evalExpr(), extractFencedMath(), finiteResult(), MATH_EXPR_KINDS, MathExpr, MPSE_DEPTH_LIMIT, MPSE_DOMAIN_LIMIT (+10 more)

### Community 19 - "card.ts"
Cohesion: 0.08
Nodes (16): asPath(), AssertOp, BracketDecl, gate(), GateNode, GenericNode, isNodeLike(), node() (+8 more)

### Community 20 - "extraction.ts"
Cohesion: 0.12
Nodes (20): capsToStrings(), DIRS_TO_COPY, extractBoilerplate(), ExtractionManifest, ExtractionResult, FileWriter, getProfile(), InMemoryWriter (+12 more)

### Community 21 - "JeslChannelUnset"
Cohesion: 0.13
Nodes (21): Channels, ChannelSnapshot, ChannelsService, makeChannels, makeTestChannels, JeslChannelUnset, JeslNoSeed, auditGateChain() (+13 more)

### Community 22 - "opencode-binding.ts"
Cohesion: 0.11
Nodes (20): isValidParagonHostBinding(), KERNEL_TAGS, KernelCaps, makeParagonHostBinding(), ParagonHostBinding, REQUIRED_CAPS, validateParagonHostBinding(), makeOpenCodeBinding() (+12 more)

### Community 23 - "battery.ts"
Cohesion: 0.06
Nodes (61): ChannelsView, JournalView, NodeInput, NodeResult, RunContext, Triplet, Verdict, canonicalSerializeExport (+53 more)

### Community 24 - "scanners/lsp.ts"
Cohesion: 0.11
Nodes (23): attachLspScanner, extractFile(), InMemoryLsp(), LspCap, LspCapService, LspDiagnosticsPayload, LspScannerLive, makeInMemoryLsp() (+15 more)

### Community 25 - "plan-weaver/activities.ts"
Cohesion: 0.14
Nodes (25): AcceptanceRow, assertAcceptance(), assertDisjoint(), cardToDesk(), deriveWavePlan(), DeskSpec, failChannel(), failUnknown() (+17 more)

### Community 26 - "handlers.ts"
Cohesion: 0.21
Nodes (17): buildNodeHandles(), buildRunContext(), dispatch(), formatJeslError(), handleDiagnose(), handleFtaEval(), handleReplay(), HandlerResult (+9 more)

### Community 27 - "oracle.ts"
Cohesion: 0.06
Nodes (52): MpseCalibrateService, SubagentCap, actualFromCode(), CodeStub, extractCode(), GeneratedCode, inventoryStubs(), journalAppend() (+44 more)

### Community 28 - "pba.ts"
Cohesion: 0.16
Nodes (22): attachPbaScanner, ALL_FAMILIES, batchScan(), classifyBand(), confidence(), ConfidenceBand, EVASION_LOOP_FAMILY, FAMILY_BY_ID (+14 more)

### Community 29 - "audit-registry.ts"
Cohesion: 0.11
Nodes (18): AuditFinding, _auditRegistry, _auditRegistryClear(), _auditRegistryCount(), _auditRegistryFor, _auditRegistryGet(), auditRegistryNode, computeAuditCount() (+10 more)

### Community 30 - "idea-to-bible/activities.ts"
Cohesion: 0.17
Nodes (21): JeslCapUnbound, BibleDoc, buildNodeHandles(), EXPLORE_ANGLES, exploreOne(), ExploreResult, failExplore(), ideaHash() (+13 more)

### Community 31 - "journal.ts"
Cohesion: 0.08
Nodes (20): canonicalSerialize(), FileSink, FileSinkTag, HashCap, HashCapLive, hashWithCap(), InMemoryJournalLive, InMemorySink (+12 more)

### Community 32 - "SpecBuilder"
Cohesion: 0.12
Nodes (8): BuiltNode, TraceDecl, WorkflowCard, KernelSpec, NegativeDecl, SkillDecl, spec(), SpecBuilder

### Community 33 - "executor.test.ts"
Cohesion: 0.20
Nodes (7): JournalRow, baseCtx(), capHandle, defectHandle, failHandle(), makeChannels(), readyFalseHandle

### Community 34 - "sdk/index.ts"
Cohesion: 0.19
Nodes (21): NodeFamily, cycleIds(), FOOTPRINT, footprintOf(), netlist, NetlistComponent, NetlistErc, NetlistNet (+13 more)

### Community 35 - "compilerOptions"
Cohesion: 0.10
Nodes (20): dist, node_modules, tests/battery.test.ts, tests/battery.ts, tests/fixtures-kill-resume.json, **/*.ts, vitest/globals, compilerOptions (+12 more)

### Community 36 - "JeslUnknownNode"
Cohesion: 0.24
Nodes (14): JeslUnknownNode, RunSummary, stubImpl(), mapParseError(), assertD17(), journalAppend(), runDryRun(), runSpecToKernels() (+6 more)

### Community 37 - "slice-c-hardening.test.ts"
Cohesion: 0.20
Nodes (13): realHttpService, CliLive, extractJsonBody(), makeLiveAcpLlmLayer(), OpenCodeLive(), runLiveOpenCodeAcpPrompt(), scoreOutputWithSystemOne(), SLIM_JESL_ACP_MCP_CONFIG (+5 more)

### Community 38 - "synapse.ts"
Cohesion: 0.16
Nodes (10): escalationMap, escalationMemoryNode, _resetEscalationState(), intentClassifierNode, _resetSynapseState(), strengthMap, synapseNode, ALPHA_DECAY (+2 more)

### Community 39 - "math-eval.ts"
Cohesion: 0.21
Nodes (11): configLockNode, _configLockStore, lockStore, _resetConfigLock(), canonicalDeepEq(), evalInline(), findCausalLookaheadViolation(), mathEvalNode (+3 more)

### Community 40 - "core/schema.ts"
Cohesion: 0.14
Nodes (13): JESL_TOKENS, JeslCycle, JeslTierViolation, JeslUnbracketedGeneration, buildGraph(), buildIndex(), Graph, GraphService (+5 more)

### Community 41 - "fta-quarantine-falsification.test.ts"
Cohesion: 0.30
Nodes (10): assertAxisVariance(), evaluateDecisionMatrix(), evaluateDualPolarityField(), FtaKernelError, solveCauchyFactorGraph(), solveViterbi2Best(), buildSuite(), VETO_CODES (+2 more)

### Community 42 - "meta"
Cohesion: 0.12
Nodes (15): edges, Fs, Shell, meta, caps, description, driver, kernelKind (+7 more)

### Community 43 - "ship/workflow.json"
Cohesion: 0.12
Nodes (15): edges, gates, journal, durable, path, meta, description, name (+7 more)

### Community 44 - "demo.ts"
Cohesion: 0.13
Nodes (19): calibrate(), CalibrateRow, compileDoc(), compileOracle(), DemoResult, detectPendingParallel(), emitKernelProto(), isKnownKindSync() (+11 more)

### Community 45 - "compile.ts"
Cohesion: 0.26
Nodes (13): asObject(), checkUnbracketed(), compile(), CompileResult, compileToIr(), emitEffectSource(), emitSourceFor(), knownKind() (+5 more)

### Community 46 - "mpse-discharge.ts"
Cohesion: 0.17
Nodes (5): mpseDischargeNode, normalizeSamples(), resolveSamples(), oracleDischargeNode, oracleGateNode

### Community 48 - "sdk/lsp.ts"
Cohesion: 0.20
Nodes (14): complete(), CompletionItem, cycleNodes(), diag(), diagnose(), Diagnostic, DiagnosticSeverity, extract() (+6 more)

### Community 49 - "meta"
Cohesion: 0.14
Nodes (13): edges, Fs, Shell, meta, caps, description, kernelKind, name (+5 more)

### Community 50 - "plan-weaver/workflow.json"
Cohesion: 0.14
Nodes (13): edges, gates, journal, durable, path, meta, description, name (+5 more)

### Community 51 - "spec-to-kernels/workflow.json"
Cohesion: 0.14
Nodes (13): edges, gates, journal, durable, path, meta, description, name (+5 more)

### Community 52 - "TESTING-PIPELINE — SKILL CARD"
Cohesion: 0.14
Nodes (13): Adversarial map (what proof.ts attacks), Fixtures (cast with --in fixtures/<key>.json), Graph, Inputs, Known deviation (fail-fast is verdict-level), Outputs, TESTING-PIPELINE — SKILL CARD, The vacuous/hostile laws (+5 more)

### Community 53 - "bringup.ts"
Cohesion: 0.15
Nodes (12): board, BOUND, buildBoard(), checks, diags, kernel(), nl, ok (+4 more)

### Community 54 - "prompt.ts"
Cohesion: 0.25
Nodes (3): formatTemplateValue(), interpolateTemplate(), promptNode

### Community 55 - "bible-to-spec — JESL Lifecycle Kernel (F19 #2)"
Cohesion: 0.15
Nodes (12): Activities, bible-to-spec — JESL Lifecycle Kernel (F19 #2), Caps, Fixtures, Journal Invariants, Known Gaps, Pipeline, Purpose (+4 more)

### Community 56 - "verify/activities.ts"
Cohesion: 0.23
Nodes (10): makeArtifactFixture(), runScenario(), runVerify(), runVerifyWithBatteryShape(), toRow(), VerifyArtifacts, VerifyReport, VerifyRow (+2 more)

### Community 57 - "warhead-bracket-output.json"
Cohesion: 0.17
Nodes (11): bracket, confidenceFloor, contract, contract, generatedBy, output, detail, effect (+3 more)

### Community 58 - "args.ts"
Cohesion: 0.46
Nodes (6): extractDbFlag(), helpText(), parseArgs(), ParsedArgs, main(), writeAndDrain()

### Community 60 - "ask.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, slots, tier, nodes, $schema (+2 more)

### Community 61 - "guard.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, slots, tier, nodes, $schema (+2 more)

### Community 62 - "pre-arm.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, slots, tier, nodes, $schema (+2 more)

### Community 63 - "wave-a-oracle.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, tier, nodes, $schema, vars (+2 more)

### Community 64 - "Journal"
Cohesion: 0.19
Nodes (16): Bus, BusEvent, BusLive, BusSubscription, deepCopy(), deepFreeze(), EventBus, globMatch() (+8 more)

### Community 65 - "kernel-emit.ts"
Cohesion: 0.33
Nodes (8): activitySkeletonFor(), buildProto(), DocNode, emitKernelProto(), exprSourceOf(), GENERATION_OR_LLM_KINDS, hasMathContract(), WorkflowDocLite

### Community 66 - "bible-to-spec/workflow.json"
Cohesion: 0.18
Nodes (10): edges, meta, description, name, tier, nodes, $schema, vars (+2 more)

### Community 67 - "prove-plant.ts"
Cohesion: 0.13
Nodes (13): artifactsDir, builder, Gate, gates, live, master, masterWf, measuredEffect (+5 more)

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

### Community 83 - "warhead-plan-negative.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 84 - "warhead-preflight-negative.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, slots, tier, nodes, $schema (+1 more)

### Community 85 - "bible-math-bad.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, tier, nodes, $schema, vars (+1 more)

### Community 86 - "bible-valid.json"
Cohesion: 0.20
Nodes (9): edges, meta, description, name, tier, nodes, $schema, vars (+1 more)

### Community 87 - "Plan-Weaver Kernel — THE WAVE PLANNER (W-0 K-KERNEL)"
Cohesion: 0.20
Nodes (9): Disjoint Law, Files, Fuse, Gate Law, Launch, Laws, Plan-Weaver Kernel — THE WAVE PLANNER (W-0 K-KERNEL), What It Does — The Pipeline (§3.2) (+1 more)

### Community 88 - "SKILL-CONVERTER — SKILL CARD"
Cohesion: 0.20
Nodes (9): Inputs, Outputs, Requirements, Script-test, SKILL-CONVERTER — SKILL CARD, The section contract (byte-exact, REQUIRED), What FAIL looks like, What PASS looks like (+1 more)

### Community 89 - "wave-a-proof.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 90 - "wm-probe.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 91 - "mech-gate.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, event

### Community 92 - "mpse-demo.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, demo

### Community 93 - "PART 1 — THE MEASURED GATE TABLE (this is the proof)"
Cohesion: 0.22
Nodes (9): 1.1 compileCard (construction ≠ execution) — 210ms, 1.2 Master Kernel builder proof (44/44), 1.3 Object kernel — positive casts, 1.4 Object kernel — frozen tokens (EXIT 2), 1.5 Two kernels born from KERNEL-SPEC, then executed, 1.6 Master card E2E — JESL running JESL — EIGHT NODES — 7313ms, 1.7 tsc of the tree — 6692ms EXIT 0, 1.8 What was NOT claimed (+1 more)

### Community 94 - "PART 2 — THE OBJECT KERNEL (how `jesl run` works)"
Cohesion: 0.22
Nodes (9): 2.1 Entry, 2.2 Pinout — WorkflowDoc, 2.3 Registry — single kind→impl map, 2.4 Dataflow clock — runProgram, 2.5 Journal, 2.6 Frozen tokens (runtime vocabulary — D15), 2.7 Node = Effect program, 2.8 guard.json walkthrough (live) (+1 more)

### Community 95 - "autoresearch/schema.ts"
Cohesion: 0.22
Nodes (8): KERNEL_CAPS, KERNEL_DRIVER, KERNEL_KIND, KernelName, KernelTier, NodeId, UsedKind, UsedKinds

### Community 96 - "AUTORESEARCH — SKILL CARD"
Cohesion: 0.22
Nodes (8): AUTORESEARCH — SKILL CARD, Fixtures, Graph, Inputs, Outputs, What FAIL looks like, What PASS looks like, When to run

### Community 97 - "bible-minimal.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, bible

### Community 98 - "DEMO-GUARD — SKILL CARD"
Cohesion: 0.22
Nodes (8): DEMO-GUARD — SKILL CARD, Fixtures (cast with --in fixtures/<key>.vars.json), Graph, Inputs, Outputs, What FAIL looks like, What PASS looks like, When to run

### Community 99 - "demo-guard/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 100 - "event-bus/schema.ts"
Cohesion: 0.22
Nodes (8): KERNEL_CAPS, KERNEL_DRIVER, KERNEL_KIND, KernelName, KernelTier, NodeId, UsedKind, UsedKinds

### Community 101 - "EVENT-BUS — SKILL CARD"
Cohesion: 0.22
Nodes (8): EVENT-BUS — SKILL CARD, Fixtures, Graph, Inputs, Outputs, What FAIL looks like, What PASS looks like, When to run

### Community 102 - "Idea-to-Bible Kernel — Skill Rocket"
Cohesion: 0.22
Nodes (8): Fuse, Idea-to-Bible Kernel — Skill Rocket, Launch, Laws, Payload, Verification, When to Fire, Workflow

### Community 103 - "negative-missing-name.card.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 104 - "KERNEL-BUILDER — SKILL CARD"
Cohesion: 0.22
Nodes (8): Inputs, KERNEL-BUILDER — SKILL CARD, Outputs, Requirements for the recursion, Script-test, What FAIL looks like, What PASS looks like, When to run

### Community 105 - "kernel-builder/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 107 - "scope-check/schema.ts"
Cohesion: 0.22
Nodes (8): KERNEL_CAPS, KERNEL_DRIVER, KERNEL_KIND, KernelName, KernelTier, NodeId, UsedKind, UsedKinds

### Community 108 - "SCOPE-CHECK — SKILL CARD"
Cohesion: 0.22
Nodes (8): Fixtures, Graph, Inputs, Outputs, SCOPE-CHECK — SKILL CARD, What FAIL looks like, What PASS looks like, When to run

### Community 109 - "meta"
Cohesion: 0.15
Nodes (12): edges, Fs, Shell, meta, caps, description, kernelKind, name (+4 more)

### Community 110 - "Ship Kernel — K15: manifest → copy → docs → audit gate chain"
Cohesion: 0.22
Nodes (8): Identity, Launch, Laws, Payload, Ship Kernel — K15: manifest → copy → docs → audit gate chain, Verification, When to use, Workflow Steps

### Community 111 - "skill-nonconforming.card.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 112 - "skill-converter/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 113 - "sample-spec.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, demo

### Community 114 - "JESL TESTING PIPELINE — BUILD CONTEXT (for the next session)"
Cohesion: 0.22
Nodes (8): GATES (same 5-gate ladder), JESL TESTING PIPELINE — BUILD CONTEXT (for the next session), MISSION, OPEN QUESTIONS (operator optimizes the design), THE BUILD SHAPE, THE INPUT SCHEMA (what the kernel consumes), THE LAYER MODEL (what each layer proves — the operator's Layer 0→2 train), WHAT EXISTS (verified, read-first)

### Community 115 - "testing-pipeline/workflow.json"
Cohesion: 0.22
Nodes (8): edges, meta, description, name, tier, nodes, $schema, vars

### Community 116 - "fixtures-kill-resume.json"
Cohesion: 0.22
Nodes (8): edges, meta, name, tier, nodes, $schema, vars, seed

### Community 117 - "expected-bible.json"
Cohesion: 0.25
Nodes (7): edges, meta, description, name, tier, nodes, $schema

### Community 118 - "idea-to-bible/workflow.json"
Cohesion: 0.25
Nodes (7): edges, meta, description, name, tier, nodes, $schema

### Community 119 - "Kernels-to-Code Kernel — Stub Inventory → Bracketed Subagent Dispatch → Per-Stub Oracle-Gate → Journal"
Cohesion: 0.25
Nodes (7): Dispatch contract (stub-mode), Fuse, Kernels-to-Code Kernel — Stub Inventory → Bracketed Subagent Dispatch → Per-Stub Oracle-Gate → Journal, Launch, Laws, Payload, Workflow

### Community 120 - "kernels-to-code/workflow.json"
Cohesion: 0.25
Nodes (7): edges, meta, description, name, tier, nodes, $schema

### Community 121 - "SKILL CONVERTER — BUILD CONTEXT (as-built 2026-09-05, for the next session)"
Cohesion: 0.25
Nodes (7): DECISIONS (operator-locked or adjudicated — do not re-litigate), FILE INVENTORY, GATES (the 5-gate ladder — re-run all after ANY change here), MISSION, SKILL CONVERTER — BUILD CONTEXT (as-built 2026-09-05, for the next session), THE AS-BUILT SHAPE, VERIFIED STATE (2026-09-05, all measured this session)

### Community 122 - "systemone-8090.ts"
Cohesion: 0.28
Nodes (8): callSystemOne8090(), callSystemOne8090Effect, extractNoulProb(), HttpCapResponse, resolveSystemOneUrl(), systemOne8090JudgeNode, SystemOneEvalResult, SystemOneQuestionSpec

### Community 123 - "sdk.test.ts"
Cohesion: 0.12
Nodes (8): ALL_KINDS, cards, kindMap, out, root, prompt(), PromptNode, trace()

### Community 124 - "warhead-registry-card.test.ts"
Cohesion: 0.29
Nodes (5): cardPath, cliCast(), execFile, jeslRoot, NOTE: inventory->oracle via MUST name the upstream output field

### Community 125 - "bad-unknown-kind.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 126 - "parallel-5.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 127 - "PART 4 — THE MASTER KERNEL (how it uses JESL)"
Cohesion: 0.29
Nodes (7): 4.1 Identity, 4.2 KERNEL-SPEC shape (what emit actually parses), 4.3 Audits, 4.4 What emit writes (MK-2 — landed), 4.5 Recursion law (FIX-1), 4.6 Why emit is allowed to use node:fs, PART 4 — THE MASTER KERNEL (how it uses JESL)

### Community 128 - "bad-spec.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 129 - "born-off-spec.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 130 - "Verify Kernel — Container-Suite Runner"
Cohesion: 0.29
Nodes (6): Fuse, Launch, Laws, Payload, Verify Kernel — Container-Suite Runner, Workflow

### Community 131 - "verify/workflow.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 132 - "bad-cycle.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 133 - "bad-tier.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 134 - "bad-unbracketed.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 135 - "needs-llm.json"
Cohesion: 0.29
Nodes (6): edges, meta, name, tier, nodes, $schema

### Community 136 - "warhead-bracket-card.test.ts"
Cohesion: 0.33
Nodes (4): cardPath, cliCast(), execFile, jeslRoot

### Community 137 - "warhead-polarity-card.test.ts"
Cohesion: 0.33
Nodes (4): cardPath, cliCast(), execFile, jeslRoot

### Community 139 - "PART 6 — LASME OVER JESL (aqueduct, not splash)"
Cohesion: 0.33
Nodes (6): 6.1 Packets (the binary), 6.2 Dynamic var X on every bash of event E, 6.3 Who must not do what, 6.4 Worked packet — bash → event-bus, 6.5 Electrical-engineering reading (why this works), PART 6 — LASME OVER JESL (aqueduct, not splash)

### Community 140 - "PART 7 — AUTHORING"
Cohesion: 0.33
Nodes (6): 7.1 To run work, 7.2 To birth a kernel, 7.3 To add a node kind, 7.4 To write a node in Effect, 7.5 Card doctrine, PART 7 — AUTHORING

### Community 141 - "PART 12 — PROCEDURES"
Cohesion: 0.33
Nodes (6): P1 Cast a card, P2 Birth a kernel, P3 Prove the builder, P4 Token tripwire, P5 compileCard, PART 12 — PROCEDURES

### Community 142 - "Llm"
Cohesion: 0.18
Nodes (14): Llm, LlmCap, makeFaultInjectionFillLlmLayer(), DRIVER_NAME, hasLlm, KERNEL_CAPS, LLM_CAP_TAG, makeResearchDriverLive() (+6 more)

### Community 143 - "KERNEL BUILDER — BUILD CONTEXT (as-built 2026-09-09)"
Cohesion: 0.40
Nodes (4): KERNEL BUILDER — BUILD CONTEXT (as-built 2026-09-09), MK WAVES, REFUSALS (admission, nothing written), THE EIGHT-NODE MACHINE (on disk, kernels/kernel-builder/workflow.json)

### Community 145 - "PART 5 — THE TWO BORN KERNELS"
Cohesion: 0.50
Nodes (4): 5.1 scope-check (tier1-machine), 5.2 event-bus (tier1-machine) — the LASME backplane stub, 5.3 Generated proof contract, PART 5 — THE TWO BORN KERNELS

### Community 146 - "Card → Compiler → Kernel → Internal Machinery → Runtime Effect"
Cohesion: 0.50
Nodes (4): Card → Compiler → Kernel → Internal Machinery → Runtime Effect, JESL AUTHORITATIVE RUNTIME BIBLE, Pin: Effect 3.22 · bun 1.4.2 · `trident-workflow-v1` · eight frozen tokens · no second runtime · MK-3 eight-node machine LIVE, Status: MEASURED on 2026-09-09T00:57:14Z against `/workspace/jesl`

### Community 147 - "event-bus/driver.ts"
Cohesion: 0.50
Nodes (3): DRIVER_NAME, hasLlm, KERNEL_CAPS

### Community 148 - "scope-check/driver.ts"
Cohesion: 0.50
Nodes (3): DRIVER_NAME, hasLlm, KERNEL_CAPS

### Community 149 - "skill-conforming.md"
Cohesion: 0.50
Nodes (3): CONTRACTS, MISSION, PROCEDURES

### Community 150 - "skill-no-steps.md"
Cohesion: 0.50
Nodes (3): CONTRACTS, MISSION, PROCEDURES

### Community 152 - "PART 9 — REFUSAL CATALOG"
Cohesion: 0.67
Nodes (3): 9.1 Runtime (frozen), 9.2 Emission (plain), PART 9 — REFUSAL CATALOG

## Knowledge Gaps
- **1110 isolated node(s):** `$schema`, `name`, `tier`, `description`, `slots` (+1105 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `verifyChain()` connect `mod.ts` to `compiler.ts`, `emit.ts`, `fta-quarantine-falsification.test.ts`, `bible-to-spec/activities.ts`, `Llm`, `bringup.ts`, `battery.ts`, `handlers.ts`, `idea-to-bible/activities.ts`, `journal.ts`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Why does `Journal` connect `Journal` to `caps.ts`, `registry.ts`, `nodes/shared.ts`, `driver.test.ts`, `behavior-engine.ts`, `profiles/shared.ts`, `bible-to-spec/activities.ts`, `infra-nodes.test.ts`, `JeslChannelUnset`, `opencode-binding.ts`, `battery.ts`, `scanners/lsp.ts`, `plan-weaver/activities.ts`, `oracle.ts`, `pba.ts`, `idea-to-bible/activities.ts`, `journal.ts`, `JeslUnknownNode`, `slice-c-hardening.test.ts`, `prompt.ts`, `verify/activities.ts`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Why does `InMemoryWriter` connect `WorkflowDoc` to `JeslChannelUnset`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **What connects `$schema`, `name`, `tier` to the rest of the system?**
  _1110 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.024691358024691357 - nodes in this community are weakly interconnected._
- **Should `caps.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0423728813559322 - nodes in this community are weakly interconnected._
- **Should `registry.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11363636363636363 - nodes in this community are weakly interconnected._