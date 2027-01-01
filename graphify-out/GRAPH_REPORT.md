# Graph Report - fisb-cli  (2026-12-30)

## Corpus Check
- 39 files · ~104,557 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 622 nodes · 981 edges · 49 communities (43 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cd105af9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- stage2_thanatos_kernel.ts
- cli.ts
- w2_fisb_adversarial_and_runtime.test.ts
- properties
- stage0_claim_distiller.ts
- package.json
- properties
- required
- enum
- compilerOptions
- required
- ripwire_blast_hops
- semantica.ts
- calibrate_fic_bmtca.py
- required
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
- w0_fac_sdk_binding.test.ts
- enum
- enum
- FISB v2.4 — Fractal Intelligence System Brain CLI
- notes
- deploy_hotreload_snippet.sh
- fisb-cli — Checkpoint Manifest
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
- fisb

## God Nodes (most connected - your core abstractions)
1. `required` - 26 edges
2. `runStage2ThanatosKernelEffect()` - 22 edges
3. `loadArsUmbrisSubstrate()` - 16 edges
4. `required` - 16 edges
5. `runStage0AndStage1()` - 15 edges
6. `resolveFicAxiomCard()` - 12 edges
7. `loadSemanticaSubstrate()` - 12 edges
8. `runSemanticSpecJudgeForInputs()` - 12 edges
9. `compilerOptions` - 12 edges
10. `parseCognitiveInputs()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Stage0And1Result` --references--> `ParsedCognitiveInputs`  [EXTRACTED]
  src/stage0_claim_distiller.ts → src/cot_transcript_parser.ts
- `buildSuite()` --calls--> `buildCognitiveTensorAndMask()`  [EXTRACTED]
  testing/pbt/fisb_v22_invariants.pbt.ts → src/stage3_fcp_engine.ts
- `buildSuite()` --calls--> `selectConnectedDagEntrypoints()`  [EXTRACTED]
  testing/pbt/fisb_v22_invariants.pbt.ts → src/stage3_fcp_engine.ts
- `classifyFindingsInText()` --calls--> `resolveFicAxiomCard()`  [EXTRACTED]
  src/cot_transcript_parser.ts → src/adapters/arsumbris.ts
- `sanitizeBoundAxioms()` --calls--> `resolveFicAxiomCard()`  [EXTRACTED]
  src/stage0_claim_distiller.ts → src/adapters/arsumbris.ts

## Import Cycles
- None detected.

## Communities (49 total, 6 thin omitted)

### Community 0 - "stage2_thanatos_kernel.ts"
Cohesion: 0.06
Nodes (44): RFC-8259, ArsUmbrisSubstrate, resolveFicAxiomCard(), RgAdapterTelemetry, verifySymbolWithRipwire(), SemanticaDecisionRecord, SemanticaSubstrate, buildViolationEq() (+36 more)

### Community 1 - "cli.ts"
Cohesion: 0.12
Nodes (30): ArsUmbrisCard, ArsUmbrisSubstrateError, buildJeslMpsePromptAnchor(), DEFAULT_AU_FIC_CARDS_DIR, DEFAULT_AU_JESL_CARDS_DIR, DEFAULT_AU_MAILBOX_APPROVED_DIR, DEFAULT_AU_MAILBOX_PENDING_DIR, DEFAULT_AU_MPSE_DIR (+22 more)

### Community 2 - "w2_fisb_adversarial_and_runtime.test.ts"
Cohesion: 0.11
Nodes (22): annotateFiveArtifactsPass2(), buildCognitiveTensorAndMask(), clampUnit(), FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH, fileSha256(), normalizeCardFilePath(), REPO_ROOT (+14 more)

### Community 3 - "properties"
Cohesion: 0.04
Nodes (49): minLength, type, pattern, type, minLength, type, minLength, type (+41 more)

### Community 4 - "stage0_claim_distiller.ts"
Cohesion: 0.10
Nodes (28): DEFAULT_RG_BIN, DEFAULT_RIPWIRE_BIN, getRgBin(), getRipwireBin(), parseRipwireJsonSymbols(), RgDiskVerification, RgLineMatch, RipwireTopSymbolsResult (+20 more)

### Community 5 - "package.json"
Cohesion: 0.06
Nodes (32): effect, effect-v4, @fac/brain-core, @fac/core, @fac/effect, bin, fisb, dependencies (+24 more)

### Community 6 - "properties"
Cohesion: 0.06
Nodes (33): edges, meta, nodes, tier, vars, type, type, type (+25 more)

### Community 7 - "required"
Cohesion: 0.06
Nodes (30): brain, bug_id, category, cot_psychology_class, file, fta_eval_spec, graphify_community, graphify_node_id (+22 more)

### Community 8 - "enum"
Cohesion: 0.09
Nodes (23): afmc, composite, hook_cwd, kind, mpse, report_gate, sqlite_outcome, stdout (+15 more)

### Community 9 - "compilerOptions"
Cohesion: 0.09
Nodes (21): bun, dist, node_modules, ./node_modules/effect, src/**/*.ts, tests/**/*.ts, compilerOptions, esModuleInterop (+13 more)

### Community 10 - "required"
Cohesion: 0.10
Nodes (20): csa_ref, fcp_axis, importance_weight, impulse_root_cured, jesl_guard, memory_layer, relevance_score, tldr (+12 more)

### Community 11 - "ripwire_blast_hops"
Cohesion: 0.12
Nodes (16): h1, h2, h3, minimum, type, minimum, type, minimum (+8 more)

### Community 12 - "semantica.ts"
Cohesion: 0.08
Nodes (44): asStringArray(), DEFAULT_SEMANTICA_ROOT, detectSealedConflicts(), EvidenceRefCheckResult, extractSealCandidateConflictTexts(), isSlopReasoning(), isVagueEvidence(), normalizeDecision() (+36 more)

### Community 13 - "calibrate_fic_bmtca.py"
Cohesion: 0.38
Nodes (11): Any, build_fic_archetypes_dataset(), build_training_corpus(), calibrate_weights(), canonical_json(), compute_dataset_sha256(), forward_bmtca(), main() (+3 more)

### Community 14 - "required"
Cohesion: 0.17
Nodes (12): blast_hops, hard_vetoes, matched_archetype, matrix_action, matrix_score, risk_prob, status, null (+4 more)

### Community 15 - "required"
Cohesion: 0.22
Nodes (9): boundAxioms, cardId, claimSource, claimText, sopkProbViolation, targetFiles, triageLane, schema (+1 more)

### Community 16 - "properties"
Cohesion: 0.22
Nodes (9): minLength, type, minimum, type, properties, cot_psychology_class, line_start, ripwire_callers (+1 more)

### Community 17 - "boundAxioms"
Cohesion: 0.25
Nodes (9): items, minItems, type, minLength, type, boundAxioms, targetFiles, items (+1 more)

### Community 18 - "properties"
Cohesion: 0.22
Nodes (9): minLength, type, minLength, type, properties, claimSource, claimText, schema (+1 more)

### Community 19 - "violated_mpse_ids"
Cohesion: 0.29
Nodes (7): minLength, type, violated_mpse_ids, items, items, minItems, type

### Community 20 - "enum"
Cohesion: 0.29
Nodes (7): CLEAN, RED_FLAG, UNTRIAGED, WARNING, triageLane, enum, type

### Community 21 - "enum"
Cohesion: 0.33
Nodes (6): CRITICAL, HIGH, LOW, MEDIUM, severity, enum

### Community 22 - "sopkProbViolation"
Cohesion: 0.33
Nodes (6): number, null, sopkProbViolation, maximum, minimum, type

### Community 23 - "enum"
Cohesion: 0.33
Nodes (6): CLEAN, RED_FLAG, UNTRIAGED, WARNING, triage_lane, enum

### Community 24 - "input_jesl_card.schema.json"
Cohesion: 0.33
Nodes (5): additionalProperties, $id, $schema, title, type

### Community 25 - "enum"
Cohesion: 0.40
Nodes (5): FasbInputJeslCard.v1, FisbDriftDecisionCard.v1, FisbInputClaimCard.v1, FisbSealCandidateCard.v1, enum

### Community 26 - "w0_fac_sdk_binding.test.ts"
Cohesion: 0.40
Nodes (4): DATASET_DIR, FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH, FicLiveLayer

### Community 27 - "enum"
Cohesion: 0.50
Nodes (4): aether_acp, deterministic_analyzer, enum, notes_author

### Community 28 - "enum"
Cohesion: 0.50
Nodes (4): FASB, FISB, enum, brain

### Community 29 - "FISB v2.4 — Fractal Intelligence System Brain CLI"
Cohesion: 0.50
Nodes (3): Commands, Embedded Pure-JSON Schemas (ZERO YAML), FISB v2.4 — Fractal Intelligence System Brain CLI

### Community 30 - "notes"
Cohesion: 0.50
Nodes (4): maxLength, minLength, type, notes

### Community 33 - "bug_id"
Cohesion: 0.67
Nodes (3): pattern, type, bug_id

### Community 34 - "category"
Cohesion: 0.67
Nodes (3): minLength, type, category

### Community 35 - "companion_md"
Cohesion: 0.67
Nodes (3): pattern, type, companion_md

### Community 36 - "file"
Cohesion: 0.67
Nodes (3): minLength, type, file

### Community 37 - "graphify_community"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_community

### Community 38 - "graphify_node_id"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_node_id

### Community 39 - "hard_veto_code"
Cohesion: 0.67
Nodes (3): minLength, type, hard_veto_code

### Community 40 - "line_end"
Cohesion: 0.67
Nodes (3): minimum, type, line_end

### Community 41 - "quote_sha256"
Cohesion: 0.67
Nodes (3): quote_sha256, pattern, type

### Community 42 - "slug"
Cohesion: 0.67
Nodes (3): slug, pattern, type

### Community 43 - "symbol"
Cohesion: 0.67
Nodes (3): symbol, minLength, type

### Community 44 - "cardId"
Cohesion: 0.67
Nodes (3): pattern, type, cardId

## Knowledge Gaps
- **302 isolated node(s):** `name`, `version`, `type`, `private`, `main` (+297 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `properties`, `required`, `enum`, `ripwire_blast_hops`, `required`, `violated_mpse_ids`, `enum`, `enum`, `enum`, `enum`, `notes`, `bug_id`, `category`, `companion_md`, `file`, `graphify_community`, `graphify_node_id`, `hard_veto_code`, `line_end`, `quote_sha256`, `slug`, `symbol`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Why does `required` connect `required` to `properties`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _302 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `stage2_thanatos_kernel.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06330988522769344 - nodes in this community are weakly interconnected._
- **Should `cli.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `w2_fisb_adversarial_and_runtime.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10574712643678161 - nodes in this community are weakly interconnected._
- **Should `properties` be split into smaller, more focused modules?**
  _Cohesion score 0.04081632653061224 - nodes in this community are weakly interconnected._