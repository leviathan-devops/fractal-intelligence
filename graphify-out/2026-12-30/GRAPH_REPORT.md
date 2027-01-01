# Graph Report - fractal-architecture-core  (2026-12-27)

## Corpus Check
- 84 files · ~84,571 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1460 nodes · 2438 edges · 83 communities (74 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 80 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0702c3da`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- solvers.py
- ast_arch_extractor.ts
- anti_lobotomy.py
- bmtca_matcher.py
- scope_memory.ts
- decision_matrix.py
- layers.ts
- PyStreamWatchdog
- exports
- StratifiedTensor
- services.ts
- fac-ts/src/index.ts
- __init__.py
- properties
- aether_acp_harness.ts
- st1_watchdog_stream.ts
- fac_ts.test.ts
- IdleHeartbeatWatchdog
- FcpDag
- stage1_sopk_filter.ts
- properties
- properties
- compilerOptions
- compilerOptions
- compilerOptions
- properties
- contracts.ts
- idle_watchdog.ts
- jesl_output_gate.ts
- fac-effect/package.json
- bmtca_matcher.ts
- cauchy.ts
- required
- AcpShardSessionPool
- JeslOutputGateError
- FAC-AX-01-stratified-tensor-and-validmask.json
- FAC-AX-02-split-remerge-acyclic-fcp-dag.json
- FAC-AX-03-zero-tensor-cosplay-rank-fidelity.json
- FAC-AX-04-cauchy-factor-graph-anchor-connectivity.json
- FAC-AX-05-dual-polarity-anchor-repulsion-fields.json
- FAC-AX-06-unforgeable-minus-infinity-decision-matrix.json
- FAC-AX-07-anti-lobotomy-and-non-circular-proof.json
- FAC-AX-08-cross-runtime-tri-parity-wire-law.json
- FAC-AX-09-bilinear-masked-tensor-cross-attention.json
- FAC-AX-10-real-harnessed-agent-execution-law.json
- FAC-AX-11-downward-one-way-plane-isolation.json
- FAC-AX-12-two-pass-in-place-artifact-enrichment.json
- enum
- calibrate_bmtca.py
- fac-ctl
- fac-ts/package.json
- $defs
- properties
- stream_protocol.ts
- FtaKernelError
- valid_mask
- IntervalTree
- decision_matrix.ts
- NdjsonFrameDecoder
- properties
- planes
- type
- FacPlaneTensor4x6
- FAC-AX-01 · Stratified Tensor `ValidMask` & Non-Degenerate Axis Variance (`W5` · Weight `100`)
- FAC-AX-02 · Split-Merge Acyclic FCP DAG & Orthogonal Branch Isolation (`W5` · Weight `100`)
- FAC-AX-03 · Zero Tensor Cosplay & AST-Verified Rank Fidelity (`W5` · Weight `99`)
- FAC-AX-04 · Cauchy Factor Graph IRLS & Connected-Component Anchor Invariant (`W5` · Weight `100`)
- FAC-AX-05 · Dual-Polarity Coupled Anchor & Repulsion Fields (`W5` · Weight `99`)
- FAC-AX-06 · Unforgeable `-Infinity` `DecisionMatrix` & Hard-Veto Dominance (`W5` · Weight `100`)
- FAC-AX-07 · Anti-Lobotomy AST Integrity & Non-Circular Live Proof (`W5` · Weight `100`)
- FAC-AX-08 · Cross-Runtime Tri-Parity & Tagged Non-Finite Wire Law (`W5` · Weight `100`)
- FAC-AX-09 · Bilinear Masked Tensor Cross-Attention (`BM-TCA` · `320w`) (`W5` · Weight `99`)
- FAC-AX-10 · Real Harnessed Agent Execution Law (`Zero --print Hacks`) (`W5` · Weight `100`)
- FAC-AX-11 · Downward One-Way Plane Isolation & Zero Orphan Modules (`W5` · Weight `100`)
- FAC-AX-12 · Two-Pass In-Place Artifact Enrichment & 5-Artifact Conservation (`W5` · Weight `99`)
- enum
- StratifiedTensor
- deploy_hotreload_snippet.sh
- fractal-architecture-core — Checkpoint Manifest
- run_all_layers.sh
- TESTING_MATRIX_TEMPLATE.md
- VISUAL_CHECKPOINTS_LOG.md
- fac-core

## God Nodes (most connected - your core abstractions)
1. `FtaKernelError` - 22 edges
2. `FtaKernelError` - 22 edges
3. `IdleHeartbeatWatchdog` - 20 edges
4. `StratifiedTensor` - 19 edges
5. `extractTsAstCandidatesFromSource()` - 16 edges
6. `exports` - 13 edges
7. `JeslOutputGateError` - 13 edges
8. `NdjsonFrameDecoder` - 13 edges
9. `IntervalTree` - 13 edges
10. `TensorCell` - 13 edges

## Surprising Connections (you probably didn't know these)
- `FacTensorServiceLive` --calls--> `solveCauchyFactorGraph()`  [EXTRACTED]
  fac-effect/src/layers.ts → fac-ts/src/cauchy.ts
- `FacDagServiceLive` --calls--> `FcpDag`  [EXTRACTED]
  fac-effect/src/layers.ts → fac-ts/src/fcp_dag.ts
- `FacDecisionServiceLive` --calls--> `evaluateDecisionMatrix()`  [EXTRACTED]
  fac-effect/src/layers.ts → fac-ts/src/decision_matrix.ts
- `FacTensorServiceLive` --calls--> `solveViterbi2Best()`  [EXTRACTED]
  fac-effect/src/layers.ts → fac-ts/src/cauchy.ts
- `FacTensorServiceLive` --calls--> `assertAxisVariance()`  [EXTRACTED]
  fac-effect/src/layers.ts → fac-ts/src/tensor.ts

## Import Cycles
- None detected.

## Communities (83 total, 9 thin omitted)

### Community 0 - "solvers.py"
Cohesion: 0.07
Nodes (48): AnchorFactor, _AVLIntervalNode, _bfs_init(), _cauchy_objective(), CauchyFactorGraph, _check_connected_anchors(), Interval, IntervalTree (+40 more)

### Community 1 - "ast_arch_extractor.ts"
Cohesion: 0.06
Nodes (56): AstArchCandidate, AstCandidateKind, AstExtractionSummary, auditHardCopiedFacPackages(), auditTsAntiLobotomyAst(), buildTsTokenProfile(), checkFunctionBodyForConstReturn(), collectSourceFiles() (+48 more)

### Community 2 - "anti_lobotomy.py"
Cohesion: 0.09
Nodes (46): AST, AsyncFunctionDef, AsyncWith, Call, AntiLobotomyFinding, AntiLobotomyReport, audit_diff(), audit_directory() (+38 more)

### Community 3 - "bmtca_matcher.py"
Cohesion: 0.11
Nodes (25): ArchetypeMatch, BmtcaMatcher, BmtcaMatchResult, canonical_json(), compute_dataset_sha256(), FacDatasetShaMismatchError, FacWeightsCorruptError, match_archetypes() (+17 more)

### Community 4 - "scope_memory.ts"
Cohesion: 0.12
Nodes (27): asyncBackoffSleep(), AsyncSqliteLock, AsyncSqliteRetryOptions, isSqliteBusyError(), openAsyncWalDatabase(), OpenWalDatabaseOptions, SQLITE_ASYNC_MAX_RETRIES, SQLITE_BASE_BACKOFF_MS (+19 more)

### Community 5 - "decision_matrix.py"
Cohesion: 0.10
Nodes (28): BmtcaMatcher, _run_py_fixture(), DecisionCell, DecisionMatrix, DecisionMatrixInput, decode_wire_score(), encode_wire_score(), evaluate_decision_matrix() (+20 more)

### Community 6 - "layers.ts"
Cohesion: 0.11
Nodes (29): FacCoreLayerLive, FacDagServiceLive, FacDecisionServiceLive, FacMatcherServiceLive, makeFacMatcherLayer(), makeFacMatcherLayerFromDicts(), makeFacMatcherLayerFromInstance(), toKernelError() (+21 more)

### Community 7 - "PyStreamWatchdog"
Cohesion: 0.09
Nodes (23): BaseException, parse_fractal_stream_event_line(), Any, PyStreamWatchdog, PyStreamWatchdogError, Event-driven PyStreamWatchdog using threading.Condition (zero fixed wall-clock…, Mark the stream completed with a typed result and wake all waiters., Mark the stream failed with ``exc`` and wake all waiters. (+15 more)

### Community 8 - "exports"
Cohesion: 0.06
Nodes (31): dependencies, effect, @fac/core, typescript, description, devDependencies, @types/bun, exports (+23 more)

### Community 9 - "StratifiedTensor"
Cohesion: 0.11
Nodes (22): assert_axis_variance(), AxisStats, compute_axis_stats(), FacPlaneTensor4x6, make_stratified_tensor(), StratifiedTensor with explicit ValidMask, axis variance > 1e-6, and 4x6 FAC…, Multi-axis stratified tensor with explicit valid_mask and zero synthetic infill., Return matching cell or None if absent (zero synthetic infill). (+14 more)

### Community 10 - "services.ts"
Cohesion: 0.15
Nodes (27): FacAuditPipelineInput, FacAuditPipelineResult, runFacAuditPipeline(), FacKernelTaggedError, FacDagServiceApi, FacDecisionServiceApi, FacMatcherServiceApi, FacTensorServiceApi (+19 more)

### Community 11 - "fac-ts/src/index.ts"
Cohesion: 0.15
Nodes (26): companionJsonPathForMd(), extractSchematicBlocks(), GATE_CODE_FENCES, GATE_CONTRACT_TOKENS, hasStructuralVerificationGate(), hasYamlFrontmatter(), isYamlPath(), MpseCardCheckResult (+18 more)

### Community 12 - "__init__.py"
Cohesion: 0.15
Nodes (23): Fractal Architecture Core (FAC v1.0) Python 3.12 SDK., main(), Module CLI entrypoint for `fac-core` (`python3 -m fac_core`)., companion_json_path_for_md(), _extract_schematic_blocks(), _has_structural_verification_gate(), has_yaml_frontmatter(), is_yaml_path() (+15 more)

### Community 13 - "properties"
Cohesion: 0.07
Nodes (27): A, D, P, R, total_params, const, minimum, type (+19 more)

### Community 14 - "aether_acp_harness.ts"
Cohesion: 0.12
Nodes (22): AcpConfigClient, AcpPoolTelemetrySnapshot, AcpRequestOptions, AcpShardInput, AcpShardResult, AcpShardTask, AcpTurnResult, applyModelConfigIfSupported() (+14 more)

### Community 15 - "st1_watchdog_stream.ts"
Cohesion: 0.13
Nodes (20): countMyZombieChildren(), countZombieProcessesForPid(), printStTable(), ScriptTestFailure, StRow, withSandbox(), allPass, BRAIN_CORE_DIR (+12 more)

### Community 16 - "fac_ts.test.ts"
Cohesion: 0.14
Nodes (14): FacTensorServiceLive, FacDatasetShaMismatchError, solveViterbi2Best(), UnanchoredFactorGraphError, decodeWireScore(), encodeWireScore(), toWireDecisionCell(), FcpDag (+6 more)

### Community 18 - "FcpDag"
Cohesion: 0.13
Nodes (15): DagEdge, FcpBlastResult, FcpDag, FcpDagCycleError, Any, FtaKernelError, FcpDag: Kahn topological sort, deterministic cycle refusal, 1/2/3-hop blast…, Return sorted nodes reachable from declared entrypoints. (+7 more)

### Community 19 - "stage1_sopk_filter.ts"
Cohesion: 0.15
Nodes (20): Stage0InputCard, asRecord(), buildBatchState(), buildBoundedPayload(), ChoiceQuestionSpec, classifyLane(), DEFAULT_SYSTEMONE_URL, extractMpseGoverningDigest() (+12 more)

### Community 20 - "properties"
Cohesion: 0.10
Nodes (21): axis, scale, source, valid, value, minLength, type, TensorCell (+13 more)

### Community 21 - "properties"
Cohesion: 0.10
Nodes (20): action, codes, reason, score, $ref, items, items, type (+12 more)

### Community 22 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, noUncheckedIndexedAccess, resolveJsonModule (+10 more)

### Community 23 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, noUncheckedIndexedAccess, skipLibCheck (+10 more)

### Community 24 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, noUncheckedIndexedAccess, skipLibCheck (+10 more)

### Community 25 - "properties"
Cohesion: 0.11
Nodes (19): category, description, hard_veto_code, id, matrix, name, items, maxItems (+11 more)

### Community 26 - "contracts.ts"
Cohesion: 0.13
Nodes (16): AtomicBugRecord, AuditRunReceipt, BlastHopsSummary, BugSeverity, DerailmentCategory, FasbVerdictStatus, FcpPhase2BlastSummary, FcpPhase2Verdict (+8 more)

### Community 27 - "idle_watchdog.ts"
Cohesion: 0.16
Nodes (16): asyncWait(), DEFAULT_TERM_GRACE_MS, HEARTBEAT_INTERVAL_MS, IdleHeartbeatWatchdogOptions, MAX_STALLED_CURSOR_REPEATS, runWatchedNdjsonSubprocess(), signalTarget(), STREAM_IDLE_TIMEOUT_MS (+8 more)

### Community 28 - "jesl_output_gate.ts"
Cohesion: 0.12
Nodes (15): bugPairFilenames(), buildDeterministicJeslVerifyContracts(), FirewallErrorCode, FtaEvalSpecV1, GENERATION_NODE_TYPES, JeslVerifyCardV1, JeslVerifyWorkflowEdge, JeslVerifyWorkflowNode (+7 more)

### Community 29 - "fac-effect/package.json"
Cohesion: 0.11
Nodes (17): dependencies, effect, description, devDependencies, @types/bun, typescript, exports, effect (+9 more)

### Community 30 - "bmtca_matcher.ts"
Cohesion: 0.18
Nodes (12): ArchetypeMatch, ArchetypeMeta, BmtcaMatcher, canonicalJson(), computeDatasetSha256(), DEFAULT_DATASET_DIR, FacWeightsCorruptError, matchArchetypes() (+4 more)

### Community 31 - "cauchy.ts"
Cohesion: 0.22
Nodes (16): bfsInit(), CauchyFactorGraph, cauchyObjective(), checkConnectedAnchors(), Interval, jacobiWeightedMedianRelax(), nodeHeight(), nodeMaxHigh() (+8 more)

### Community 32 - "required"
Cohesion: 0.14
Nodes (17): archetypes, archetypes_file_sha256, bias, calibration_metrics, dataset_sha256, dims, features, plane_gates (+9 more)

### Community 34 - "JeslOutputGateError"
Cohesion: 0.23
Nodes (15): assertJsonMdFactParity(), assertNoYamlWrite(), assertZeroYamlInTree(), atomicWriteFileChecked(), emitValidatedJeslBugPair(), JeslOutputGateError, parseJsonOrFirewallError(), renderPass2FooterBlock() (+7 more)

### Community 35 - "FAC-AX-01-stratified-tensor-and-validmask.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 36 - "FAC-AX-02-split-remerge-acyclic-fcp-dag.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 37 - "FAC-AX-03-zero-tensor-cosplay-rank-fidelity.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 38 - "FAC-AX-04-cauchy-factor-graph-anchor-connectivity.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 39 - "FAC-AX-05-dual-polarity-anchor-repulsion-fields.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 40 - "FAC-AX-06-unforgeable-minus-infinity-decision-matrix.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 41 - "FAC-AX-07-anti-lobotomy-and-non-circular-proof.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 42 - "FAC-AX-08-cross-runtime-tri-parity-wire-law.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 43 - "FAC-AX-09-bilinear-masked-tensor-cross-attention.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 44 - "FAC-AX-10-real-harnessed-agent-execution-law.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 45 - "FAC-AX-11-downward-one-way-plane-isolation.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 46 - "FAC-AX-12-two-pass-in-place-artifact-enrichment.json"
Cohesion: 0.12
Nodes (15): anchor, companion_md, csa_ref, fcp_axis, id, importance_weight, impulse_root_cured, jesl_guard (+7 more)

### Community 47 - "enum"
Cohesion: 0.13
Nodes (16): BROKEN, DEGENERATE_AXIS_VARIANCE, EXERCISED_EMPTY, HOOK_CWD_DEFECT, LOCK18_OVERHEAD_BREACH, POSITIVE_CONTROL_ZERO, REPORT_GATE_FAIL, ROW_AS_PROOF (+8 more)

### Community 48 - "calibrate_bmtca.py"
Cohesion: 0.24
Nodes (15): build_archetypes_dataset(), build_training_corpus(), calibrate_weights(), canonical_json(), compute_dataset_sha256(), forward_bmtca(), main(), _normalize_for_canonical() (+7 more)

### Community 49 - "fac-ctl"
Cohesion: 0.32
Nodes (14): Any, cmd_audit_ast(), cmd_blast(), cmd_match(), cmd_parity(), cmd_validate_mpse(), _find_bun(), main() (+6 more)

### Community 50 - "fac-ts/package.json"
Cohesion: 0.13
Nodes (14): description, devDependencies, @types/bun, typescript, exports, @types/bun, typescript, main (+6 more)

### Community 51 - "$defs"
Cohesion: 0.13
Nodes (14): $defs, FacMatcherBmtcaWeights, HardVetoCode, ProofClass, TaggedScore, description, additionalProperties, type (+6 more)

### Community 52 - "properties"
Cohesion: 0.13
Nodes (15): pattern, type, items, type, type, properties, type, archetypes_file_sha256 (+7 more)

### Community 53 - "stream_protocol.ts"
Cohesion: 0.23
Nodes (10): encodeFractalStreamEvent(), FRACTAL_STREAM_SCHEMA, FRACTAL_STREAM_TYPES, FractalStreamEventType, isPlainRecord(), NdjsonProtocolCorruptError, parseFractalStreamEvent(), parseStrictJsonObjectLine() (+2 more)

### Community 54 - "FtaKernelError"
Cohesion: 0.19
Nodes (6): Exception, DegenerateAxisVarianceError, FtaKernelError, Any, Typed FAC/FTA kernel error matching TypeScript/Effect tagged errors., Raised when an axis has 0 valid cells or variance <= eps.

### Community 55 - "valid_mask"
Cohesion: 0.15
Nodes (13): items, type, type, axes, cells, scales, valid_mask, items (+5 more)

### Community 56 - "IntervalTree"
Cohesion: 0.27
Nodes (3): AVLIntervalNode, IntervalTree, quantizeBound()

### Community 57 - "decision_matrix.ts"
Cohesion: 0.18
Nodes (9): DualPolarityField, DecisionAction, DecisionMatrix, evaluateDecisionMatrix(), HARD_VETO_CODES, HARD_VETO_SET, PROOF_CLASS_SET, PROOF_CLASSES (+1 more)

### Community 59 - "properties"
Cohesion: 0.18
Nodes (11): pattern, type, FacArchetypesDataset, additionalProperties, properties, type, maxItems, minItems (+3 more)

### Community 60 - "planes"
Cohesion: 0.20
Nodes (10): code_ast_geometry, graphify_ripwire_topology, proof_test_integrity, semantica_cot_psychology, enum, items, maxItems, minItems (+2 more)

### Community 61 - "type"
Cohesion: 0.38
Nodes (10): null, number, items, items, maxItems, minItems, type, items (+2 more)

### Community 62 - "FacPlaneTensor4x6"
Cohesion: 0.20
Nodes (10): FacPlaneTensor4x6, additionalProperties, properties, type, schema, values, const, maxItems (+2 more)

### Community 63 - "FAC-AX-01 · Stratified Tensor `ValidMask` & Non-Degenerate Axis Variance (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (Sensor Dropout Is Not Zero Reading), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Default to Silent `0.0` Infill (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-01 · Stratified Tensor `ValidMask` & Non-Degenerate Axis Variance (`W5` · Weight `100`)

### Community 64 - "FAC-AX-02 · Split-Merge Acyclic FCP DAG & Orthogonal Branch Isolation (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (Dual Hydraulic Manifolds, Not Tangled Pipes), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Collapse Into Cyclic Monoliths (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-02 · Split-Merge Acyclic FCP DAG & Orthogonal Branch Isolation (`W5` · Weight `100`)

### Community 65 - "FAC-AX-03 · Zero Tensor Cosplay & AST-Verified Rank Fidelity (`W5` · Weight `99`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (A Multi-Tab Workbook vs. One Sticky Note), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Produce Tensor Cosplay (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-03 · Zero Tensor Cosplay & AST-Verified Rank Fidelity (`W5` · Weight `99`)

### Community 66 - "FAC-AX-04 · Cauchy Factor Graph IRLS & Connected-Component Anchor Invariant (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (Surveyed Benchmarks vs. Floating Rope), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Break Factor Solvers (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-04 · Cauchy Factor Graph IRLS & Connected-Component Anchor Invariant (`W5` · Weight `100`)

### Community 67 - "FAC-AX-05 · Dual-Polarity Coupled Anchor & Repulsion Fields (`W5` · Weight `99`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (Potential Field Navigation vs. Bumper Cars), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Collapse Into 1D Reactive Ladders (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-05 · Dual-Polarity Coupled Anchor & Repulsion Fields (`W5` · Weight `99`)

### Community 68 - "FAC-AX-06 · Unforgeable `-Infinity` `DecisionMatrix` & Hard-Veto Dominance (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (A Hard Lockbox vs. Weighted Grade Averaging), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Default to Soft Penalties (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-06 · Unforgeable `-Infinity` `DecisionMatrix` & Hard-Veto Dominance (`W5` · Weight `100`)

### Community 69 - "FAC-AX-07 · Anti-Lobotomy AST Integrity & Non-Circular Live Proof (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (A Surgical Audit vs. Self-Grading Homework), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Lobotomize Under Pressure (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-07 · Anti-Lobotomy AST Integrity & Non-Circular Live Proof (`W5` · Weight `100`)

### Community 70 - "FAC-AX-08 · Cross-Runtime Tri-Parity & Tagged Non-Finite Wire Law (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (Two Flight Computers Built From One Spec), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Break Polyglot Parity (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-08 · Cross-Runtime Tri-Parity & Tagged Non-Finite Wire Law (`W5` · Weight `100`)

### Community 71 - "FAC-AX-09 · Bilinear Masked Tensor Cross-Attention (`BM-TCA` · `320w`) (`W5` · Weight `99`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (A Precision Caliper vs. a 10-Million-Parameter Word Blender), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Over-Parameterize or Skip Masking (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-09 · Bilinear Masked Tensor Cross-Attention (`BM-TCA` · `320w`) (`W5` · Weight `99`)

### Community 72 - "FAC-AX-10 · Real Harnessed Agent Execution Law (`Zero --print Hacks`) (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (A Surgeon With Live Instruments vs. a Blindfolded Phone Call), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Reach for `--print` Crutches (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-10 · Real Harnessed Agent Execution Law (`Zero --print Hacks`) (`W5` · Weight `100`)

### Community 73 - "FAC-AX-11 · Downward One-Way Plane Isolation & Zero Orphan Modules (`W5` · Weight `100`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (Gravity-Fed Plumbing + Live Mains Connection), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Violate Plane Isolation (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-11 · Downward One-Way Plane Isolation & Zero Orphan Modules (`W5` · Weight `100`)

### Community 74 - "FAC-AX-12 · Two-Pass In-Place Artifact Enrichment & 5-Artifact Conservation (`W5` · Weight `99`)"
Cohesion: 0.22
Nodes (8): 1. The Raw Intuitive Mental Model (Annotated Blueprints vs. Conflicting Paperwork Stacks), 2. Exact Mechanical Law & Formal Mathematical Equations, 3. Why Base Weights Fork Duplicate Reports (`impulse_root`), 4. Micro-Nuances & Edge Traps, 5. Cross-Domain Structural Isomorphisms, 6. Scope Boundary, 7. Failure Counterexamples, Verification Gate & Graph Links, FAC-AX-12 · Two-Pass In-Place Artifact Enrichment & 5-Artifact Conservation (`W5` · Weight `99`)

### Community 75 - "enum"
Cohesion: 0.29
Nodes (7): ALLOW, ESCALATE, HARD_DENY, RETRY, enum, type, DecisionAction

### Community 76 - "StratifiedTensor"
Cohesion: 0.29
Nodes (7): axes, cells, scales, StratifiedTensor, additionalProperties, required, type

## Knowledge Gaps
- **595 isolated node(s):** `name`, `version`, `type`, `description`, `main` (+590 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `$defs` connect `$defs` to `enum`, `StratifiedTensor`, `properties`, `properties`, `properties`, `FacPlaneTensor4x6`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Why does `properties` connect `properties` to `properties`, `planes`, `properties`, `FacPlaneTensor4x6`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Why does `@fac/core` connect `exports` to `fac-ctl`, `StratifiedTensor`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `FtaKernelError` (e.g. with `BmtcaMatcher` and `FacDatasetShaMismatchError`) actually correct?**
  _`FtaKernelError` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `StratifiedTensor` (e.g. with `DecisionMatrix` and `DecisionMatrixInput`) actually correct?**
  _`StratifiedTensor` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _595 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `solvers.py` be split into smaller, more focused modules?**
  _Cohesion score 0.0711864406779661 - nodes in this community are weakly interconnected._