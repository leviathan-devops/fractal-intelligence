# Graph Report - fasb-cli  (2026-12-30)

## Corpus Check
- 46 files · ~106,751 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 735 nodes · 1162 edges · 53 communities (46 shown, 7 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a55d5b5f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cli.ts
- stage0_distiller.ts
- stage2_thanatos_kernel.ts
- properties
- package.json
- properties
- required
- w2_fasb_adversarial_and_runtime.test.ts
- jesl_mpse_foundation_detectors.ts
- enum
- compilerOptions
- required
- st4_fasb_fisb_v22.ts
- ripwire_blast_hops
- graphify.ts
- _run_canary
- semantic_acp_gate.py
- required
- fasb
- _run_cell
- required
- properties
- boundAxioms
- properties
- violated_mpse_ids
- enum
- enum
- sopkProbViolation
- enum
- input_jesl_card.schema.json
- enum
- FASB v2.4 — Fractal Architecture System Brain CLI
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
- run_all_layers.sh
- TESTING_MATRIX_TEMPLATE.md
- VISUAL_CHECKPOINTS_LOG.md
- pre-commit

## God Nodes (most connected - your core abstractions)
1. `required` - 26 edges
2. `runStage2ThanatosKernel()` - 23 edges
3. `cmdAudit()` - 21 edges
4. `bfsBlastHops()` - 16 edges
5. `runGraphifyAnalysis()` - 16 edges
6. `cmdTriage()` - 16 edges
7. `scanRepoForJeslMpseFoundationBugs()` - 16 edges
8. `required` - 16 edges
9. `runStage3FcpEngine()` - 15 edges
10. `runStage0Distiller()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `s5AstCensusJesl` --calls--> `runAstRepoCensus()`  [EXTRACTED]
  testing/st/st4_fasb_fisb_v22.ts → src/ast_repo_census.ts
- `buildSuite()` --calls--> `evaluateDogfoodProofPlane()`  [EXTRACTED]
  testing/pbt/fasb_v22_invariants.pbt.ts → src/e2e_dogfood_proof_plane.ts
- `s6DogfoodProofPlane` --calls--> `evaluateDogfoodProofPlane()`  [EXTRACTED]
  testing/st/st4_fasb_fisb_v22.ts → src/e2e_dogfood_proof_plane.ts
- `cmdBlast()` --calls--> `bfsBlastHops()`  [EXTRACTED]
  src/cli.ts → src/adapters/graphify.ts
- `blastForRelPath()` --calls--> `bfsBlastHops()`  [EXTRACTED]
  src/detectors/jesl_mpse_foundation_detectors.ts → src/adapters/graphify.ts

## Import Cycles
- None detected.

## Communities (53 total, 7 thin omitted)

### Community 0 - "cli.ts"
Cohesion: 0.14
Nodes (25): ensureRgBinary(), getRgBinary(), RgMatch, rgSearchPattern(), rgVerifyLineRange(), RgVerifyResult, verifiedRgBinaries, runRipwireMap() (+17 more)

### Community 1 - "stage0_distiller.ts"
Cohesion: 0.07
Nodes (50): GraphifyAnalysisResult, RipwireMapResult, AstRepoCensusResult, collectProdFiles(), countTsBroadCatches(), extractPythonBroadCatchMap(), formatAstCensusDigest(), groupLinesByKind() (+42 more)

### Community 2 - "stage2_thanatos_kernel.ts"
Cohesion: 0.05
Nodes (61): SourceFileEntry, CanonCardSummary, DEFAULT_AU_JESL_CARDS_DIR, DEFAULT_AU_MPSE_DIR, JeslMpseCanonError, JeslMpseCanonSubstrate, loadJeslMpseCanonSubstrate(), walkMarkdownCards() (+53 more)

### Community 3 - "properties"
Cohesion: 0.04
Nodes (49): minLength, type, pattern, type, minLength, type, minLength, type (+41 more)

### Community 4 - "package.json"
Cohesion: 0.05
Nodes (38): effect, effect-v4, @fac/brain-core, @fac/core, @fac/effect, bin, fasb, dependencies (+30 more)

### Community 5 - "properties"
Cohesion: 0.06
Nodes (33): edges, meta, nodes, tier, vars, type, type, type (+25 more)

### Community 6 - "required"
Cohesion: 0.06
Nodes (30): brain, bug_id, category, cot_psychology_class, file, fta_eval_spec, graphify_community, graphify_node_id (+22 more)

### Community 7 - "w2_fasb_adversarial_and_runtime.test.ts"
Cohesion: 0.06
Nodes (32): ensureRipwireBinary(), getRipwireBinary(), queryRipwireCallers(), RipwireCallerResult, RipwireJsonCallersPayload, RipwireJsonFileBlock, RipwireJsonMapPayload, RipwireJsonSymbol (+24 more)

### Community 8 - "jesl_mpse_foundation_detectors.ts"
Cohesion: 0.15
Nodes (23): blastForRelPath(), checkWorkflowDagCycle(), DUMMY_OBJECT_KEYS, extractConstBindingBody(), extractDiskSlice(), findLineOfPattern(), firstNonEmptyLineSlice(), isDummyConstantServiceBody() (+15 more)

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
Cohesion: 0.10
Nodes (29): countRepoProdSourceFiles(), DOGFOOD_PROOF_SCHEMA, evaluateDogfoodProofPlane(), IGNORED_PROD_DIRS, PROD_SOURCE_EXTS, readLiveGitHeadSha(), shaPrefixMatches(), UNIT_ONLY_SURFACES (+21 more)

### Community 13 - "ripwire_blast_hops"
Cohesion: 0.12
Nodes (16): h1, h2, h3, minimum, type, minimum, type, minimum (+8 more)

### Community 14 - "graphify.ts"
Cohesion: 0.10
Nodes (29): RFC-8259, bfsBlastHops(), computeConnectedCommunities(), countSourceSymbols(), detectLanguage(), hasRelativeImportStatement(), parseFileImports(), resolveImportTarget() (+21 more)

### Community 15 - "_run_canary"
Cohesion: 0.38
Nodes (12): CanarySpec, _collect_evidence_text(), _create_c1_fixture(), _create_c2_fixture(), _create_c3_fixture(), _create_c4_fixture(), _create_c5_fixture(), _create_c6_fixture() (+4 more)

### Community 16 - "semantic_acp_gate.py"
Cohesion: 0.38
Nodes (12): check_no_ping_stubs(), main(), Any, CompletedProcess, Path, Event-driven select() activity-reset idle watchdog (zero fixed wall-clock…, run_c7_fasb_semantic_canary(), run_c8_fisb_semantic_canary() (+4 more)

### Community 17 - "required"
Cohesion: 0.17
Nodes (12): blast_hops, hard_vetoes, matched_archetype, matrix_action, matrix_score, risk_prob, status, null (+4 more)

### Community 19 - "_run_cell"
Cohesion: 0.47
Nodes (9): check_repo_fac_wiring(), _load_receipt_and_manifest(), main(), Any, Path, Event-driven select() activity-reset idle watchdog (zero fixed wall-clock…, _run_cell(), _run_idle_watched() (+1 more)

### Community 20 - "required"
Cohesion: 0.22
Nodes (9): boundAxioms, cardId, claimSource, claimText, sopkProbViolation, targetFiles, triageLane, schema (+1 more)

### Community 21 - "properties"
Cohesion: 0.22
Nodes (9): minLength, type, minimum, type, properties, cot_psychology_class, line_start, ripwire_callers (+1 more)

### Community 22 - "boundAxioms"
Cohesion: 0.25
Nodes (9): items, minItems, type, minLength, type, boundAxioms, targetFiles, items (+1 more)

### Community 23 - "properties"
Cohesion: 0.22
Nodes (9): minLength, type, minLength, type, properties, claimSource, claimText, schema (+1 more)

### Community 24 - "violated_mpse_ids"
Cohesion: 0.29
Nodes (7): minLength, type, violated_mpse_ids, items, items, minItems, type

### Community 25 - "enum"
Cohesion: 0.29
Nodes (7): CLEAN, RED_FLAG, UNTRIAGED, WARNING, triageLane, enum, type

### Community 26 - "enum"
Cohesion: 0.33
Nodes (6): CRITICAL, HIGH, LOW, MEDIUM, severity, enum

### Community 27 - "sopkProbViolation"
Cohesion: 0.33
Nodes (6): number, null, sopkProbViolation, maximum, minimum, type

### Community 28 - "enum"
Cohesion: 0.33
Nodes (6): CLEAN, RED_FLAG, UNTRIAGED, WARNING, triage_lane, enum

### Community 29 - "input_jesl_card.schema.json"
Cohesion: 0.33
Nodes (5): additionalProperties, $id, $schema, title, type

### Community 30 - "enum"
Cohesion: 0.40
Nodes (5): FasbInputJeslCard.v1, FisbDriftDecisionCard.v1, FisbInputClaimCard.v1, FisbSealCandidateCard.v1, enum

### Community 31 - "FASB v2.4 — Fractal Architecture System Brain CLI"
Cohesion: 0.33
Nodes (5): CLI Entrypoint, FASB v2.4 — Fractal Architecture System Brain CLI, Five Emitted Artifacts (`--out` · Pure JSON + Pure MD · ZERO YAML), Four-Plane Non-Regressing Pipeline, Output-Gate Firewall & Exit Codes, Live v2.4 Anti-Bypass Tokens

### Community 32 - "enum"
Cohesion: 0.50
Nodes (4): aether_acp, deterministic_analyzer, enum, notes_author

### Community 33 - "enum"
Cohesion: 0.50
Nodes (4): FASB, FISB, enum, brain

### Community 34 - "notes"
Cohesion: 0.50
Nodes (4): maxLength, minLength, type, notes

### Community 37 - "bug_id"
Cohesion: 0.67
Nodes (3): pattern, type, bug_id

### Community 38 - "category"
Cohesion: 0.67
Nodes (3): minLength, type, category

### Community 39 - "companion_md"
Cohesion: 0.67
Nodes (3): pattern, type, companion_md

### Community 40 - "file"
Cohesion: 0.67
Nodes (3): minLength, type, file

### Community 41 - "graphify_community"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_community

### Community 42 - "graphify_node_id"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_node_id

### Community 43 - "hard_veto_code"
Cohesion: 0.67
Nodes (3): minLength, type, hard_veto_code

### Community 44 - "line_end"
Cohesion: 0.67
Nodes (3): minimum, type, line_end

### Community 45 - "quote_sha256"
Cohesion: 0.67
Nodes (3): quote_sha256, pattern, type

### Community 46 - "slug"
Cohesion: 0.67
Nodes (3): slug, pattern, type

### Community 47 - "symbol"
Cohesion: 0.67
Nodes (3): symbol, minLength, type

### Community 48 - "cardId"
Cohesion: 0.67
Nodes (3): pattern, type, cardId

## Knowledge Gaps
- **334 isolated node(s):** `name`, `version`, `type`, `private`, `main` (+329 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `properties`, `required`, `enum`, `ripwire_blast_hops`, `required`, `violated_mpse_ids`, `enum`, `enum`, `enum`, `enum`, `notes`, `bug_id`, `category`, `companion_md`, `file`, `graphify_community`, `graphify_node_id`, `hard_veto_code`, `line_end`, `quote_sha256`, `slug`, `symbol`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Why does `required` connect `required` to `properties`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _334 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cli.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13903743315508021 - nodes in this community are weakly interconnected._
- **Should `stage0_distiller.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06557377049180328 - nodes in this community are weakly interconnected._
- **Should `stage2_thanatos_kernel.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.051560379918588875 - nodes in this community are weakly interconnected._
- **Should `properties` be split into smaller, more focused modules?**
  _Cohesion score 0.04081632653061224 - nodes in this community are weakly interconnected._