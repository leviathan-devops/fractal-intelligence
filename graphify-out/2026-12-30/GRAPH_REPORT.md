# Graph Report - fasb-cli  (2026-12-27)

## Corpus Check
- 45 files · ~93,992 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 704 nodes · 1104 edges · 52 communities (45 shown, 7 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a14148d4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- stage3_fcp_engine.ts
- stage2_thanatos_kernel.ts
- properties
- jesl_mpse_foundation_detectors.ts
- stage0_distiller.ts
- cli.ts
- package.json
- properties
- required
- enum
- compilerOptions
- required
- st4_fasb_fisb_v22.ts
- ripwire_blast_hops
- _run_canary
- required
- semantic_acp_gate.py
- required
- properties
- boundAxioms
- properties
- _run_cell
- violated_mpse_ids
- enum
- enum
- sopkProbViolation
- enum
- input_jesl_card.schema.json
- enum
- FASB v2.2 — Fractal Architecture System Brain CLI
- enum
- enum
- notes
- deploy_hotreload_snippet.sh
- fasb-cli — Checkpoint Manifest
- bug_id
- category
- companion_md
- file
- graphify_community
- graphify_node_id
- hard_veto_code
- line_end
- quote_sha256
- slug
- symbol
- cardId
- fasb
- pre-commit
- run_all_layers.sh
- TESTING_MATRIX_TEMPLATE.md
- VISUAL_CHECKPOINTS_LOG.md

## God Nodes (most connected - your core abstractions)
1. `required` - 26 edges
2. `runStage2ThanatosKernel()` - 23 edges
3. `cmdAudit()` - 20 edges
4. `bfsBlastHops()` - 16 edges
5. `runGraphifyAnalysis()` - 16 edges
6. `scanRepoForJeslMpseFoundationBugs()` - 16 edges
7. `required` - 16 edges
8. `cmdTriage()` - 15 edges
9. `runStage3FcpEngine()` - 15 edges
10. `runStage0Distiller()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `s5AstCensusJesl` --calls--> `runAstRepoCensus()`  [EXTRACTED]
  testing/st/st4_fasb_fisb_v22.ts → src/ast_repo_census.ts
- `s6DogfoodProofPlane` --calls--> `evaluateDogfoodProofPlane()`  [EXTRACTED]
  testing/st/st4_fasb_fisb_v22.ts → src/e2e_dogfood_proof_plane.ts
- `cmdBlast()` --calls--> `bfsBlastHops()`  [EXTRACTED]
  src/cli.ts → src/adapters/graphify.ts
- `buildCycleBugs()` --calls--> `bfsBlastHops()`  [EXTRACTED]
  src/stage2_thanatos_kernel.ts → src/adapters/graphify.ts
- `runStage2ThanatosKernel()` --calls--> `bfsBlastHops()`  [EXTRACTED]
  src/stage2_thanatos_kernel.ts → src/adapters/graphify.ts

## Import Cycles
- None detected.

## Communities (52 total, 7 thin omitted)

### Community 0 - "stage3_fcp_engine.ts"
Cohesion: 0.05
Nodes (47): RFC-8259, GraphifyAnalysisResult, CanonCardSummary, DEFAULT_AU_JESL_CARDS_DIR, DEFAULT_AU_MPSE_DIR, JeslMpseCanonError, JeslMpseCanonSubstrate, loadJeslMpseCanonSubstrate() (+39 more)

### Community 1 - "stage2_thanatos_kernel.ts"
Cohesion: 0.05
Nodes (61): ensureRipwireBinary(), getRipwireBinary(), queryRipwireCallers(), RipwireCallerResult, RipwireJsonCallersPayload, RipwireJsonFileBlock, RipwireJsonMapPayload, RipwireJsonSymbol (+53 more)

### Community 2 - "properties"
Cohesion: 0.04
Nodes (49): minLength, type, pattern, type, minLength, type, minLength, type (+41 more)

### Community 3 - "jesl_mpse_foundation_detectors.ts"
Cohesion: 0.09
Nodes (39): bfsBlastHops(), computeConnectedCommunities(), countSourceSymbols(), detectLanguage(), hasRelativeImportStatement(), parseFileImports(), resolveImportTarget(), runGraphifyAnalysis() (+31 more)

### Community 4 - "stage0_distiller.ts"
Cohesion: 0.09
Nodes (34): AstRepoCensusResult, collectProdFiles(), countTsBroadCatches(), formatAstCensusDigest(), groupLinesByKind(), PROD_EXTS, runAstRepoCensus(), SKIP_DIRS (+26 more)

### Community 5 - "cli.ts"
Cohesion: 0.11
Nodes (30): ensureRgBinary(), getRgBinary(), RgMatch, rgSearchPattern(), rgVerifyLineRange(), RgVerifyResult, verifiedRgBinaries, runRipwireMap() (+22 more)

### Community 6 - "package.json"
Cohesion: 0.05
Nodes (33): effect, effect-v4, @fac/brain-core, @fac/core, @fac/effect, bin, fasb, dependencies (+25 more)

### Community 7 - "properties"
Cohesion: 0.06
Nodes (33): edges, meta, nodes, tier, vars, type, type, type (+25 more)

### Community 8 - "required"
Cohesion: 0.06
Nodes (30): brain, bug_id, category, cot_psychology_class, file, fta_eval_spec, graphify_community, graphify_node_id (+22 more)

### Community 9 - "enum"
Cohesion: 0.09
Nodes (23): afmc, composite, hook_cwd, kind, mpse, report_gate, sqlite_outcome, stdout (+15 more)

### Community 10 - "compilerOptions"
Cohesion: 0.09
Nodes (21): bun, dist, node_modules, ./node_modules/effect, src/**/*.ts, tests/**/*.ts, compilerOptions, esModuleInterop (+13 more)

### Community 11 - "required"
Cohesion: 0.10
Nodes (20): csa_ref, fcp_axis, importance_weight, impulse_root_cured, jesl_guard, memory_layer, relevance_score, tldr (+12 more)

### Community 12 - "st4_fasb_fisb_v22.ts"
Cohesion: 0.16
Nodes (18): checkNoYamlOrHybrid(), countSqliteRuns(), FASB_BIN, FISB_BIN, getGitHead(), program, runCli(), s10LiveFisbAuditCli (+10 more)

### Community 13 - "ripwire_blast_hops"
Cohesion: 0.12
Nodes (16): h1, h2, h3, minimum, type, minimum, type, minimum (+8 more)

### Community 14 - "_run_canary"
Cohesion: 0.38
Nodes (12): CanarySpec, _collect_evidence_text(), _create_c1_fixture(), _create_c2_fixture(), _create_c3_fixture(), _create_c4_fixture(), _create_c5_fixture(), _create_c6_fixture() (+4 more)

### Community 15 - "required"
Cohesion: 0.17
Nodes (12): blast_hops, hard_vetoes, matched_archetype, matrix_action, matrix_score, risk_prob, status, null (+4 more)

### Community 16 - "semantic_acp_gate.py"
Cohesion: 0.53
Nodes (9): check_no_ping_stubs(), main(), Any, Path, run_c7_fasb_semantic_canary(), run_c8_fisb_semantic_canary(), run_live_fisb_drift_check(), sha256_file() (+1 more)

### Community 17 - "required"
Cohesion: 0.22
Nodes (9): boundAxioms, cardId, claimSource, claimText, sopkProbViolation, targetFiles, triageLane, schema (+1 more)

### Community 18 - "properties"
Cohesion: 0.22
Nodes (9): minLength, type, minimum, type, properties, cot_psychology_class, line_start, ripwire_callers (+1 more)

### Community 19 - "boundAxioms"
Cohesion: 0.25
Nodes (9): items, minItems, type, minLength, type, boundAxioms, targetFiles, items (+1 more)

### Community 20 - "properties"
Cohesion: 0.22
Nodes (9): minLength, type, minLength, type, properties, claimSource, claimText, schema (+1 more)

### Community 21 - "_run_cell"
Cohesion: 0.64
Nodes (7): check_repo_fac_wiring(), _load_receipt_and_manifest(), main(), Any, Path, _run_cell(), _verify_five_artifacts()

### Community 22 - "violated_mpse_ids"
Cohesion: 0.29
Nodes (7): minLength, type, violated_mpse_ids, items, items, minItems, type

### Community 23 - "enum"
Cohesion: 0.29
Nodes (7): CLEAN, RED_FLAG, UNTRIAGED, WARNING, triageLane, enum, type

### Community 24 - "enum"
Cohesion: 0.33
Nodes (6): CRITICAL, HIGH, LOW, MEDIUM, severity, enum

### Community 25 - "sopkProbViolation"
Cohesion: 0.33
Nodes (6): number, null, sopkProbViolation, maximum, minimum, type

### Community 26 - "enum"
Cohesion: 0.33
Nodes (6): CLEAN, RED_FLAG, UNTRIAGED, WARNING, triage_lane, enum

### Community 27 - "input_jesl_card.schema.json"
Cohesion: 0.33
Nodes (5): additionalProperties, $id, $schema, title, type

### Community 28 - "enum"
Cohesion: 0.40
Nodes (5): FasbInputJeslCard.v1, FisbDriftDecisionCard.v1, FisbInputClaimCard.v1, FisbSealCandidateCard.v1, enum

### Community 29 - "FASB v2.2 — Fractal Architecture System Brain CLI"
Cohesion: 0.40
Nodes (4): CLI Entrypoint, FASB v2.2 — Fractal Architecture System Brain CLI, Five Emitted Artifacts (`--out` · Pure JSON + Pure MD · ZERO YAML), Four-Plane Non-Regressing Pipeline, Output-Gate Firewall & Exit Codes

### Community 30 - "enum"
Cohesion: 0.50
Nodes (4): aether_acp, deterministic_analyzer, enum, notes_author

### Community 31 - "enum"
Cohesion: 0.50
Nodes (4): FASB, FISB, enum, brain

### Community 32 - "notes"
Cohesion: 0.50
Nodes (4): maxLength, minLength, type, notes

### Community 35 - "bug_id"
Cohesion: 0.67
Nodes (3): pattern, type, bug_id

### Community 36 - "category"
Cohesion: 0.67
Nodes (3): minLength, type, category

### Community 37 - "companion_md"
Cohesion: 0.67
Nodes (3): pattern, type, companion_md

### Community 38 - "file"
Cohesion: 0.67
Nodes (3): minLength, type, file

### Community 39 - "graphify_community"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_community

### Community 40 - "graphify_node_id"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_node_id

### Community 41 - "hard_veto_code"
Cohesion: 0.67
Nodes (3): minLength, type, hard_veto_code

### Community 42 - "line_end"
Cohesion: 0.67
Nodes (3): minimum, type, line_end

### Community 43 - "quote_sha256"
Cohesion: 0.67
Nodes (3): quote_sha256, pattern, type

### Community 44 - "slug"
Cohesion: 0.67
Nodes (3): slug, pattern, type

### Community 45 - "symbol"
Cohesion: 0.67
Nodes (3): symbol, minLength, type

### Community 46 - "cardId"
Cohesion: 0.67
Nodes (3): pattern, type, cardId

## Knowledge Gaps
- **323 isolated node(s):** `name`, `version`, `type`, `private`, `main` (+318 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `properties`, `required`, `enum`, `ripwire_blast_hops`, `required`, `violated_mpse_ids`, `enum`, `enum`, `enum`, `enum`, `notes`, `bug_id`, `category`, `companion_md`, `file`, `graphify_community`, `graphify_node_id`, `hard_veto_code`, `line_end`, `quote_sha256`, `slug`, `symbol`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Why does `required` connect `required` to `properties`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _323 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `stage3_fcp_engine.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05060882800608828 - nodes in this community are weakly interconnected._
- **Should `stage2_thanatos_kernel.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05268065268065268 - nodes in this community are weakly interconnected._
- **Should `properties` be split into smaller, more focused modules?**
  _Cohesion score 0.04081632653061224 - nodes in this community are weakly interconnected._
- **Should `jesl_mpse_foundation_detectors.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09146341463414634 - nodes in this community are weakly interconnected._