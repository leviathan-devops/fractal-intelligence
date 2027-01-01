# Graph Report - fisb-cli  (2026-12-27)

## Corpus Check
- 38 files · ~93,831 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 618 nodes · 940 edges · 42 communities (36 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b834cf0f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- stage2_thanatos_kernel.ts
- cli.ts
- cot_transcript_parser.ts
- properties
- properties
- package.json
- properties
- required
- enum
- compilerOptions
- required
- ripwire_blast_hops
- required
- rg.ts
- calibrate_fic_bmtca.py
- required
- properties
- violated_mpse_ids
- enum
- enum
- w0_fac_sdk_binding.test.ts
- enum
- enum
- FISB v2.2 — Fractal Intelligence System Brain CLI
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
- fisb
- run_all_layers.sh
- TESTING_MATRIX_TEMPLATE.md
- VISUAL_CHECKPOINTS_LOG.md

## God Nodes (most connected - your core abstractions)
1. `required` - 26 edges
2. `runStage2ThanatosKernelEffect()` - 21 edges
3. `loadArsUmbrisSubstrate()` - 16 edges
4. `required` - 16 edges
5. `runStage0AndStage1()` - 15 edges
6. `parseCognitiveInputs()` - 13 edges
7. `resolveFicAxiomCard()` - 12 edges
8. `loadSemanticaSubstrate()` - 12 edges
9. `compilerOptions` - 12 edges
10. `ArsUmbrisSubstrate` - 10 edges

## Surprising Connections (you probably didn't know these)
- `classifyFindingsInText()` --calls--> `resolveFicAxiomCard()`  [EXTRACTED]
  src/cot_transcript_parser.ts → src/adapters/arsumbris.ts
- `sanitizeBoundAxioms()` --calls--> `resolveFicAxiomCard()`  [EXTRACTED]
  src/stage0_claim_distiller.ts → src/adapters/arsumbris.ts
- `runStage0AndStage1()` --calls--> `runRgSearch()`  [EXTRACTED]
  src/stage0_claim_distiller.ts → src/adapters/rg.ts
- `verifyCanonAndDiskBracket()` --calls--> `verifyDiskLineQuote()`  [EXTRACTED]
  src/canon_and_disk_bracket.ts → src/adapters/rg.ts
- `runStage2ThanatosKernelEffect()` --calls--> `runRipwireTopSymbols()`  [EXTRACTED]
  src/stage2_thanatos_kernel.ts → src/adapters/rg.ts

## Import Cycles
- None detected.

## Communities (42 total, 6 thin omitted)

### Community 0 - "stage2_thanatos_kernel.ts"
Cohesion: 0.05
Nodes (53): RFC-8259, ArsUmbrisSubstrate, resolveFicAxiomCard(), RgAdapterTelemetry, verifySymbolWithRipwire(), SemanticaDecisionRecord, SemanticaSubstrate, buildViolationEq() (+45 more)

### Community 1 - "cli.ts"
Cohesion: 0.07
Nodes (49): ArsUmbrisCard, ArsUmbrisSubstrateError, buildJeslMpsePromptAnchor(), DEFAULT_AU_FIC_CARDS_DIR, DEFAULT_AU_JESL_CARDS_DIR, DEFAULT_AU_MAILBOX_APPROVED_DIR, DEFAULT_AU_MAILBOX_PENDING_DIR, DEFAULT_AU_MPSE_DIR (+41 more)

### Community 2 - "cot_transcript_parser.ts"
Cohesion: 0.06
Nodes (51): classifyFindingsInText(), collectExtraFiles(), collectMarkdownFiles(), EXAMPLE_FENCE_TERMS, ExtractedClaimItem, extractTextPartsFromJsonlObj(), INTERESTING_CLAIM_TERMS, isExampleFenceContext() (+43 more)

### Community 3 - "properties"
Cohesion: 0.04
Nodes (49): minLength, type, pattern, type, minLength, type, minLength, type (+41 more)

### Community 4 - "properties"
Cohesion: 0.05
Nodes (39): FasbInputJeslCard.v1, FisbDriftDecisionCard.v1, FisbInputClaimCard.v1, FisbSealCandidateCard.v1, number, items, minItems, type (+31 more)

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

### Community 12 - "required"
Cohesion: 0.13
Nodes (14): boundAxioms, cardId, claimSource, claimText, sopkProbViolation, targetFiles, triageLane, additionalProperties (+6 more)

### Community 13 - "rg.ts"
Cohesion: 0.19
Nodes (13): DEFAULT_RG_BIN, DEFAULT_RIPWIRE_BIN, getRgBin(), getRipwireBin(), parseRipwireJsonSymbols(), RgDiskVerification, RgLineMatch, RipwireTopSymbolsResult (+5 more)

### Community 14 - "calibrate_fic_bmtca.py"
Cohesion: 0.38
Nodes (11): Any, build_fic_archetypes_dataset(), build_training_corpus(), calibrate_weights(), canonical_json(), compute_dataset_sha256(), forward_bmtca(), main() (+3 more)

### Community 15 - "required"
Cohesion: 0.17
Nodes (12): blast_hops, hard_vetoes, matched_archetype, matrix_action, matrix_score, risk_prob, status, null (+4 more)

### Community 16 - "properties"
Cohesion: 0.22
Nodes (9): minLength, type, minimum, type, properties, cot_psychology_class, line_start, ripwire_callers (+1 more)

### Community 17 - "violated_mpse_ids"
Cohesion: 0.29
Nodes (7): minLength, type, violated_mpse_ids, items, items, minItems, type

### Community 18 - "enum"
Cohesion: 0.33
Nodes (6): CRITICAL, HIGH, LOW, MEDIUM, severity, enum

### Community 19 - "enum"
Cohesion: 0.33
Nodes (6): CLEAN, RED_FLAG, UNTRIAGED, WARNING, triage_lane, enum

### Community 20 - "w0_fac_sdk_binding.test.ts"
Cohesion: 0.40
Nodes (4): DATASET_DIR, FIC_ARCHETYPES_PATH, FIC_WEIGHTS_PATH, FicLiveLayer

### Community 21 - "enum"
Cohesion: 0.50
Nodes (4): aether_acp, deterministic_analyzer, enum, notes_author

### Community 22 - "enum"
Cohesion: 0.50
Nodes (4): FASB, FISB, enum, brain

### Community 23 - "FISB v2.2 — Fractal Intelligence System Brain CLI"
Cohesion: 0.50
Nodes (3): Commands, Embedded Pure-JSON Schemas (ZERO YAML), FISB v2.2 — Fractal Intelligence System Brain CLI

### Community 24 - "notes"
Cohesion: 0.50
Nodes (4): maxLength, minLength, type, notes

### Community 27 - "bug_id"
Cohesion: 0.67
Nodes (3): pattern, type, bug_id

### Community 28 - "category"
Cohesion: 0.67
Nodes (3): minLength, type, category

### Community 29 - "companion_md"
Cohesion: 0.67
Nodes (3): pattern, type, companion_md

### Community 30 - "file"
Cohesion: 0.67
Nodes (3): minLength, type, file

### Community 31 - "graphify_community"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_community

### Community 32 - "graphify_node_id"
Cohesion: 0.67
Nodes (3): minLength, type, graphify_node_id

### Community 33 - "hard_veto_code"
Cohesion: 0.67
Nodes (3): minLength, type, hard_veto_code

### Community 34 - "line_end"
Cohesion: 0.67
Nodes (3): minimum, type, line_end

### Community 35 - "quote_sha256"
Cohesion: 0.67
Nodes (3): quote_sha256, pattern, type

### Community 36 - "slug"
Cohesion: 0.67
Nodes (3): slug, pattern, type

### Community 37 - "symbol"
Cohesion: 0.67
Nodes (3): symbol, minLength, type

## Knowledge Gaps
- **309 isolated node(s):** `name`, `version`, `type`, `private`, `main` (+304 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `properties` connect `properties` to `properties`, `required`, `enum`, `ripwire_blast_hops`, `required`, `violated_mpse_ids`, `enum`, `enum`, `enum`, `enum`, `notes`, `bug_id`, `category`, `companion_md`, `file`, `graphify_community`, `graphify_node_id`, `hard_veto_code`, `line_end`, `quote_sha256`, `slug`, `symbol`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Why does `required` connect `required` to `properties`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _309 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `stage2_thanatos_kernel.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05276907001044932 - nodes in this community are weakly interconnected._
- **Should `cli.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07337662337662337 - nodes in this community are weakly interconnected._
- **Should `cot_transcript_parser.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05909090909090909 - nodes in this community are weakly interconnected._
- **Should `properties` be split into smaller, more focused modules?**
  _Cohesion score 0.04081632653061224 - nodes in this community are weakly interconnected._