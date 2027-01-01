# MPSE Knowledge Graph Map — v1

Root: `specs/kg/MPSE`. Corpus: `corpus/` (29 files, 832K). Cards: typed L2 graph (au-engine). L1: 298 entities / 447 relationships.
Diagnostics own-scope: 0. Scope: 97.0% in-scope. Anchors: 43/43 source files resolve.

## Table of Contents

- [Source hubs (26)](#source-hubs)
- [batch-trace](#batch-trace)
- [canonical-addressing](#canonical-addressing)
- [composition-gate](#composition-gate)
- [composition-node](#composition-node)
- [constant-shapes](#constant-shapes)
- [d1-d9-taxonomy](#d1-d9-taxonomy)
- [decision-d001](#decision-d001)
- [decision-d002](#decision-d002)
- [decision-d009](#decision-d009)
- [decision-d011](#decision-d011)
- [decision-d014](#decision-d014)
- [decision-d015](#decision-d015)
- [decision-d016](#decision-d016)
- [decision-d017](#decision-d017)
- [decision-d018](#decision-d018)
- [decision-d026](#decision-d026)
- [decision-d028](#decision-d028)
- [decision-d030](#decision-d030)
- [depth-domain-limits](#depth-domain-limits)
- [derailment-definition](#derailment-definition)
- [doc-bible](#doc-bible)
- [doc-hik](#doc-hik)
- [doc-ir-spec](#doc-ir-spec)
- [doc-lasme](#doc-lasme)
- [doc-paragon](#doc-paragon)
- [dynamic-cards](#dynamic-cards)
- [entropy-framework](#entropy-framework)
- [expected-fallback](#expected-fallback)
- [failure-f001](#failure-f001)
- [failure-f002](#failure-f002)
- [failure-f003](#failure-f003)
- [failure-f004](#failure-f004)
- [failure-f006](#failure-f006)
- [failure-f007](#failure-f007)
- [failure-f011](#failure-f011)
- [failure-f012](#failure-f012)
- [firewall-whitelist](#firewall-whitelist)
- [five-brands-two-actionable](#five-brands-two-actionable)
- [five-step-procedure](#five-step-procedure)
- [founding-contract](#founding-contract)
- [founding-count-24](#founding-count-24)
- [gate-anchor-sweep](#gate-anchor-sweep)
- [gate-d-coverage](#gate-d-coverage)
- [gate-diagnostic-zero](#gate-diagnostic-zero)
- [gate-l1-counts](#gate-l1-counts)
- [ge-drift](#ge-drift)
- [iron-law-10](#iron-law-10)
- [magic-42](#magic-42)
- [mpse-builders-only](#mpse-builders-only)
- [mpse-closed-grammar](#mpse-closed-grammar)
- [mpse-first-wins](#mpse-first-wins)
- [mpse-iron-law-10](#mpse-iron-law-10)
- [mpse-k212](#mpse-k212)
- [mpse-math-wins](#mpse-math-wins)
- [mpse-one-principle](#mpse-one-principle)
- [mpse-sole-producer](#mpse-sole-producer)
- [mpse-strict-booleans](#mpse-strict-booleans)
- [mpse-totality-law](#mpse-totality-law)
- [prev-temporal](#prev-temporal)
- [reject-throw-die-escalate](#reject-throw-die-escalate)
- [six-error-codes](#six-error-codes)
- [strict-discharge](#strict-discharge)
- [strict-parse-boundary](#strict-parse-boundary)
- [substrate-grammar](#substrate-grammar)
- [temporal-escalation](#temporal-escalation)
- [ten-layer-stack](#ten-layer-stack)
- [term-born-off](#term-born-off)
- [term-content-addressing](#term-content-addressing)
- [term-fallback-suspect](#term-fallback-suspect)
- [term-full-evaluator](#term-full-evaluator)
- [term-parser-only](#term-parser-only)
- [term-ruleId-indirection](#term-ruleId-indirection)
- [three-input-laws](#three-input-laws)
- [three-registry-shapes](#three-registry-shapes)
- [totality](#totality)
- [twenty-structures](#twenty-structures)
- [two-dialect-doctrine](#two-dialect-doctrine)
- [wave-a-spec](#wave-a-spec)

## Source hubs

### hik-calibrate

HIK mpse/calibrate.ts — sample aggregator. File: `hik-calibrate.md`.

- [three-registry-shapes](#three-registry-shapes)

### hik-demo

HIK mpse/demo.ts — shadow runner. File: `hik-demo.md`.

- [shadow-demo](#shadow-demo)
- [dynamic-cards](#dynamic-cards)

### hik-fixture

HIK fixtures/mpse-demo.json — demo doc. File: `hik-fixture.md`.

- [ge-drift](#ge-drift)

### hik-jesl-run

HIK workflow/jesl-run.ts — batch executor. File: `hik-jesl-run.md`.

- [batch-trace](#batch-trace)
- [idempotency](#idempotency)

### hik-kernel-emit

HIK mpse/kernel-emit.ts — card-to-proto gate. File: `hik-kernel-emit.md`.

- [composition-gate](#composition-gate)

### hik-math-eval

HIK nodes/math-eval.ts — pointwise evaluator. File: `hik-math-eval.md`.

- [magic-42](#magic-42)

### hik-mpse-discharge

HIK nodes/mpse-discharge.ts — registered node. File: `hik-mpse-discharge.md`.

- [composition-node](#composition-node)

### hik-oracle

HIK mpse/oracle.ts — partial folder + discharge. File: `hik-oracle.md`.

- [expected-fallback](#expected-fallback)
- [strict-discharge](#strict-discharge)

### hik-parser

HIK mpse/parser.ts — 24-tag strict parser. File: `hik-parser.md`.

- [strict-parse-boundary](#strict-parse-boundary)
- [depth-domain-limits](#depth-domain-limits)

### hik-rule-cards

HIK mpse/rule-cards.ts — card compiler. File: `hik-rule-cards.md`.

- [three-input-laws](#three-input-laws)

### hik-stub-emit

HIK mpse/stub-emit.ts — proto-to-stub. File: `hik-stub-emit.md`.

- [composition-gate](#composition-gate)

### injection-prompt

MPSE Knowledge Injection Prompt. File: `injection-prompt.md`.

- [five-step-procedure](#five-step-procedure)
- [mpse-math-wins](#mpse-math-wins)
- [one-principle](#one-principle)

### jesl-ir-spec

JESL MPSE IR Extension Math Spec (Wave A). File: `jesl-ir-spec.md`.

- [wave-a-spec](#wave-a-spec)
- [set-trio](#set-trio)
- [prev-temporal](#prev-temporal)

### kb-00

KB-MPSE-00 — Mathematical Pseudocode Powered Engineering. File: `kb-00.md`.

- [two-dialect-doctrine](#two-dialect-doctrine)
- [founding-count-24](#founding-count-24)
- [twenty-structures](#twenty-structures)

### kb-01

KB-MPSE-01 — Formal Foundations. File: `kb-01.md`.

- [entropy-framework](#entropy-framework)
- [firewall-whitelist](#firewall-whitelist)
- [formal-foundations](#formal-foundations)

### kb-02

KB-MPSE-02 — Anti-Derailment Architecture D1-D9. File: `kb-02.md`.

- [d1-d9-taxonomy](#d1-d9-taxonomy)
- [iron-law-10](#iron-law-10)
- [derailment-definition](#derailment-definition)

### kb-03

KB-MPSE-03 — Actor/SEL/Harness Integration. File: `kb-03.md`.

- [substrate-grammar](#substrate-grammar)
- [ten-layer-stack](#ten-layer-stack)
- [contract-ladder-doctrine](#contract-ladder-doctrine)

### lasme-head

LASME Complete Engineering Bible (head). File: `lasme-head.md`.

- [density-consolidation](#density-consolidation)
- [entropy-measure](#entropy-measure)

### paragon-contract

Paragon src/math/contract.ts — ladder. File: `paragon-contract.md`.

- [reject-throw-die-escalate](#reject-throw-die-escalate)

### paragon-eval

Paragon src/math/eval.ts — total evaluator. File: `paragon-eval.md`.

- [totality](#totality)
- [strict-booleans](#strict-booleans)
- [temporal-escalation](#temporal-escalation)

### paragon-expr

Paragon src/math/expr.ts — closed union. File: `paragon-expr.md`.

- [closed-grammar](#closed-grammar)
- [brands](#brands)
- [temporal-kinds](#temporal-kinds)

### paragon-families

Paragon src/math/families.ts — D1-D9 builders. File: `paragon-families.md`.

- [constant-shapes](#constant-shapes)
- [founding-contract](#founding-contract)

### paragon-oracle

Paragon src/math/oracle.ts — first-wins. File: `paragon-oracle.md`.

- [first-registration-wins](#first-registration-wins)

### paragon-serialize

Paragon src/math/serialize.ts — K21.2. File: `paragon-serialize.md`.

- [canonical-addressing](#canonical-addressing)

### paragon-structures

Paragon src/math/structures.ts — 20 builders. File: `paragon-structures.md`.

- [mpse-builders-only](#mpse-builders-only)

### paragon-verdicts

Paragon src/math/verdicts.ts — sole producer. File: `paragon-verdicts.md`.

- [five-brands-two-actionable](#five-brands-two-actionable)

## batch-trace

File: `batch-trace.md`.

```
type: 'mpse-mechanism'
slug: 'batch-trace'
kind: 'mechanism'
quote: 'runProgram batches B1..Bn; idempotency docHash:hashSeed; rows replayable.'
source: 'corpus/hik/workflow/jesl-run.ts:19-64'
mechanics: 'The executor already holds batch results; Wave A only EXPOSES them as priorBatches (+20) for prev/temporal.'
links: '[[hik-jesl-run]] [[prev-temporal]]'
```

Connections: [hik-jesl-run](#hik-jesl-run) [prev-temporal](#prev-temporal)

## canonical-addressing

File: `canonical-addressing.md`.

```
type: 'mpse-mechanism'
slug: 'canonical-addressing'
kind: 'mechanism'
quote: 'canonicalJson sorts keys; contentId NUL-joined sha; scalarKey sorts members.'
source: 'corpus/paragon/math/serialize.ts:8-42'
mechanics: 'Sets canonicalize as sorted $set arrays; contract ids 24hex, family expr ids 12hex derive from it.'
links: '[[paragon-serialize]] [[paragon-contract]]'
```

Connections: [paragon-contract](#paragon-contract) [paragon-serialize](#paragon-serialize)

## composition-gate

File: `composition-gate.md`.

```
type: 'mpse-mechanism'
slug: 'composition-gate'
kind: 'composition'
quote: 'hasMathContract fires on expr/math/oracle markers + four types; buildProto binds the card-kernel wire.'
source: 'corpus/hik/mpse/kernel-emit.ts:27-121'
mechanics: 'KernelProto carries id/kind/expr/exprSource/oracleRules/skeleton/workflow/nodeId; stubs carry implement-this-contract templates.'
links: '[[hik-kernel-emit]] [[hik-stub-emit]] [[composition-node]]'
```

Connections: [composition-node](#composition-node) [hik-kernel-emit](#hik-kernel-emit) [hik-stub-emit](#hik-stub-emit)

## composition-node

File: `composition-node.md`.

```
type: 'mpse-mechanism'
slug: 'composition-node'
kind: 'composition'
quote: 'mpse-discharge is a registered node kind (mpse:calibrate) with four-source card resolution.'
source: 'corpus/hik/nodes/mpse-discharge.ts:70-149'
mechanics: 'resolveCards cfg/inbound/doc/minimal (9-32); resolveSamples analogous (34-58); verdict map fail|contradict FAIL, unverifiable INCONCLUSIVE, else PASS (138).'
links: '[[hik-mpse-discharge]] [[composition-gate]] [[dynamic-cards]]'
```

Connections: [composition-gate](#composition-gate) [dynamic-cards](#dynamic-cards) [hik-mpse-discharge](#hik-mpse-discharge)

## constant-shapes

File: `constant-shapes.md`.

```
type: 'mpse-mechanism'
slug: 'constant-shapes'
kind: 'mechanism'
quote: 'FAMILY_BUILDERS constant per D; profile-completeness fires first.'
source: 'corpus/paragon/math/families.ts:99-117'
mechanics: 'A defaulted zero silently passes additive families — the historical bug class this gate kills (PROFILE_INCOMPLETE).'
links: '[[paragon-families]] [[d1-d9-taxonomy]]'
```

Connections: [d1-d9-taxonomy](#d1-d9-taxonomy) [paragon-families](#paragon-families)

## d1-d9-taxonomy

File: `d1-d9-taxonomy.md`.

```
type: 'mpse-mechanism'
slug: 'd1-d9-taxonomy'
kind: 'taxonomy'
quote: 'Nine constant derailment family shapes (D1..D9); adding a family is taxonomy revision, not patch.'
source: 'corpus/paragon/math/families.ts:13-23'
mechanics: 'D1 |I|=1, D2 |O|<=|X|, D3 |O|>=|X|, D4 subset, D5 member, D6 counts, D7 range, D8 partition, D9 order. Builders families.ts:51-97.'
links: '[[paragon-families]] [[kb-02]] [[constant-shapes]]'
```

Connections: [constant-shapes](#constant-shapes) [kb-02](#kb-02) [paragon-families](#paragon-families)

## decision-d001

File: `decision-d001.md`.

```
type: 'mpse-decision'
id: 'D001'
chosen: 'Strict parse boundary via Effect (empty/trailing refuse, 256/10000).'
rejected: 'Lenient parse with partial AST + warnings.'
why: 'Lenient ASTs flow into the partial folder and become expected-fallbacks.'
cost: 'HIGH — every card author depends on parse errors.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d002

File: `decision-d002.md`.

```
type: 'mpse-decision'
id: 'D002'
chosen: 'Partial folder + expected-fallback in HIK (4 tags, ?? expected).'
rejected: 'Total HIK evaluator mirroring Paragon.'
why: 'Small int/bool/array comparisons cover the demo; full port deferred to Wave A spec.'
cost: 'MEDIUM — Wave A specifies the port.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d009

File: `decision-d009.md`.

```
type: 'mpse-decision'
id: 'D009'
chosen: 'mpse-discharge as registered node kind + mpse:calibrate cap.'
rejected: 'Library function without node wrapper.'
why: 'Executor invokes kinds, not functions; without registration no N-composition.'
cost: 'HIGH — composition node-fact depends on it.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d011

File: `decision-d011.md`.

```
type: 'mpse-decision'
id: 'D011'
chosen: 'Verdict map: fail|contradict FAIL, unverifiable INCONCLUSIVE, else PASS.'
rejected: 'Any-fail-only collapsing contradict/unverifiable.'
why: 'CONTRADICTED and UNVERIFIABLE have distinct remedies; collapsing loses the remedy.'
cost: 'MEDIUM — dashboards key on the split.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d014

File: `decision-d014.md`.

```
type: 'mpse-decision'
id: 'D014'
chosen: 'Closed kind-union + tsc-exhaustive firewall in Paragon.'
rejected: 'Open stringly-typed operators.'
why: 'Open operators admit arbitrary-eval breach; exhaustiveness makes omission compile error.'
cost: 'HIGH — MNI-1 class returns if opened.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d015

File: `decision-d015.md`.

```
type: 'mpse-decision'
id: 'D015'
chosen: 'Total evaluator + 6 typed codes, no throws except escalation.'
rejected: 'Exceptions per failure.'
why: 'Exceptions are untyped and catchable-anywhere; codes force handling per class.'
cost: 'HIGH — contract branches on codes.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d016

File: `decision-d016.md`.

```
type: 'mpse-decision'
id: 'D016'
chosen: 'Strict booleans: and/or evaluate both sides always.'
rejected: 'JS-style short-circuit.'
why: 'Short-circuit hides right-side errors as UNVERIFIED-hiding.'
cost: 'MEDIUM — tests pin strictness.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d017

File: `decision-d017.md`.

```
type: 'mpse-decision'
id: 'D017'
chosen: 'Temporal escalation to ESCALATE consumer, never point-eval.'
rejected: 'Point-evaluate temporal against current bindings.'
why: 'Point-eval of history-quantified formulas is guessing.'
cost: 'HIGH — history stage depends on it.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d018

File: `decision-d018.md`.

```
type: 'mpse-decision'
id: 'D018'
chosen: 'REJECT/THROW/DIE/ESCALATE ladder via ROLE_FOR_STAGE.'
rejected: 'Single boolean valid/invalid.'
why: 'One bit cannot dispatch four actions (refuse/error/halt/sentinel).'
cost: 'HIGH — KB-03 structural doctrine.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d026

File: `decision-d026.md`.

```
type: 'mpse-decision'
id: 'D026'
chosen: 'One MathContract substrate for all ten harness layers.'
rejected: 'Per-layer ad-hoc contracts.'
why: 'Ten shapes cannot cross-check; one shape gives T2/T1/T0 a single unit.'
cost: 'HIGH — harness doctrine.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d028

File: `decision-d028.md`.

```
type: 'mpse-decision'
id: 'D028'
chosen: 'Wave A additive-only (registry/tokens/journal/schema frozen).'
rejected: 'Extension breaking frozen interfaces.'
why: 'Breaking them breaks every stored card.'
cost: 'HIGH — ships only if additive.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## decision-d030

File: `decision-d030.md`.

```
type: 'mpse-decision'
id: 'D030'
chosen: 'Bible consolidates without superseding (no F14 fabrication).'
rejected: 'Supersedes-all-prior-docs banner.'
why: 'Ungranted supersession is fabrication per forensic F14.'
cost: 'LOW — banner text only.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## depth-domain-limits

File: `depth-domain-limits.md`.

```
type: 'mpse-mechanism'
slug: 'depth-domain-limits'
kind: 'limit'
quote: 'MPSE_DEPTH_LIMIT=256, MPSE_DOMAIN_LIMIT=10000 — the one numeric agreement between dialects.'
source: 'corpus/hik/mpse/parser.ts:3-4'
mechanics: 'Matches Paragon DEFAULT_DEPTH_LIMIT/DEFAULT_DOMAIN_SIZE_LIMIT (eval.ts:34-35); declaration at parse, enforcement downstream.'
links: '[[hik-parser]] [[paragon-eval]] [[six-error-codes]]'
```

Connections: [hik-parser](#hik-parser) [paragon-eval](#paragon-eval) [six-error-codes](#six-error-codes)

## derailment-definition

File: `derailment-definition.md`.

```
type: 'mpse-mechanism'
slug: 'derailment-definition'
kind: 'taxonomy'
quote: 'derailment(I,O_n) iff O_n not-in A(I); lossless |I|=1 decidable by integer equality.'
source: 'corpus/kb/KB-MPSE-02.md:180-194'
mechanics: 'Lossy NL admits many correct outputs — that multiplicity IS the derailment vector.'
links: '[[kb-02]] [[iron-law-10]]'
```

Connections: [iron-law-10](#iron-law-10) [kb-02](#kb-02)

## doc-bible

File: `doc-bible.md`.

```
type: 'mpse-doc'
title: 'MPSE Bible v1.0 (3,019 lines)'
kind: 'doctrine'
status: 'canon'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine)

## doc-hik

File: `doc-hik.md`.

```
type: 'mpse-doc'
title: 'HIK mpse/* + nodes + fixture + workflow (1442 lines)'
kind: 'implementation'
status: 'canon'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine)

## doc-ir-spec

File: `doc-ir-spec.md`.

```
type: 'mpse-doc'
title: 'JESL MPSE IR Extension Math Spec (434 lines, SPEC)'
kind: 'spec'
status: 'canon'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine)

## doc-lasme

File: `doc-lasme.md`.

```
type: 'mpse-doc'
title: 'LASME Complete Engineering Bible (1771 lines, head read)'
kind: 'doctrine'
status: 'carried'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine)

## doc-paragon

File: `doc-paragon.md`.

```
type: 'mpse-doc'
title: 'Paragon src/math/* (938 lines)'
kind: 'implementation'
status: 'canon'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine)

## dynamic-cards

File: `dynamic-cards.md`.

```
type: 'mpse-mechanism'
slug: 'dynamic-cards'
kind: 'composition'
quote: 'runDemoSync generates cards/registry/report/protos/stubs from the live doc file.'
source: 'corpus/hik/mpse/demo.ts:195-219'
mechanics: 'resolveDocPath absolute/cwd/basename (185-193); detectPendingParallel scans baseDir (88-102); shadow Local copies prove the shadow, not the system.'
links: '[[hik-demo]] [[three-registry-shapes]] [[composition-node]]'
```

Connections: [composition-node](#composition-node) [hik-demo](#hik-demo) [three-registry-shapes](#three-registry-shapes)

## entropy-framework

File: `entropy-framework.md`.

```
type: 'mpse-mechanism'
slug: 'entropy-framework'
kind: 'lesson'
quote: 'H(S) = -sum P log P: NL ~3.8 bits, typed math 0 bits.'
source: 'corpus/kb/KB-MPSE-01.md:146-164'
mechanics: 'Precision is a measured quantity here, not an adjective. Universal question: how many admissible readings?'
links: '[[kb-01]] [[derailment-definition]]'
```

Connections: [derailment-definition](#derailment-definition) [kb-01](#kb-01)

## expected-fallback

File: `expected-fallback.md`.

```
type: 'mpse-mechanism'
slug: 'expected-fallback'
kind: 'lesson'
quote: 'HIK toOracleRule substitutes expected when computation is undefined (line 80).'
source: 'corpus/hik/mpse/oracle.ts:77-92'
mechanics: 'A forall/member/temporal card computes to undefined then compares expected vs actual — a comparison the math never touched. Fix: Wave-A folder or UNCOMPUTED refusal.'
links: '[[hik-oracle]] [[two-dialect-doctrine]] [[wave-a-spec]]'
```

Connections: [hik-oracle](#hik-oracle) [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f001

File: `failure-f001.md`.

```
type: 'mpse-failure'
id: 'F001'
symptom: '20/24 tags compute undefined + expected-fallback PASS.'
cause: 'computeExprLocal folds 4 tags (oracle.ts:55-75); ?? expected (line 80).'
fix: 'Wave-A +6 folder branches or UNCOMPUTED refusal.'
prevention: 'Branch-coverage gate over _tag union.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f002

File: `failure-f002.md`.

```
type: 'mpse-failure'
id: 'F002'
symptom: 'Merged temporal never evaluates.'
cause: 'Single temporal tag, no per-op eval, no batch history.'
fix: 'Wave-A split + priorBatches + lookupPrior/batchTrace.'
prevention: 'Temporal battery (empty-trace, first-batch, until-vacuity).'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f003

File: `failure-f003.md`.

```
type: 'mpse-failure'
id: 'F003'
symptom: 'math-eval returns 42 PASS for unhandled exprs.'
cause: 'else-result-42 (math-eval.ts:58) where refusal belongs.'
fix: 'INCONCLUSIVE + UNHANDLED_EXPR state.'
prevention: 'No-magic-number lint + unhandled battery.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f004

File: `failure-f004.md`.

```
type: 'mpse-failure'
id: 'F004'
symptom: 'Fixture ge-tag absent from HIK union, PASSES via fallback.'
cause: 'Paragon spelling inside HIK doc; no tag validation.'
fix: 'Spell gte + union-membership check with did-you-mean.'
prevention: 'Fixture-validates-against-union test.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f006

File: `failure-f006.md`.

```
type: 'mpse-failure'
id: 'F006'
symptom: 'Shadow demo proves itself, not the system.'
cause: 'demo.ts Local twins avoid Effect dep (demo.ts:58-244).'
fix: 'Demo imports real modules or shadow-conformance battery.'
prevention: 'Duplication-detection gate.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f007

File: `failure-f007.md`.

```
type: 'mpse-failure'
id: 'F007'
symptom: 'Three registry shapes across oracle/calibrate/demo.'
cause: 'Growth without canonicalization (calibrate.ts:42-55 + demo third).'
fix: 'Canonical OracleRegistry + boundary conversion.'
prevention: 'Single-type rule at edges.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f011

File: `failure-f011.md`.

```
type: 'mpse-failure'
id: 'F011'
symptom: 'Three grammar spellings unreconciled (prev semantic split).'
cause: 'Parallel authorship without spelling authority.'
fix: 'AP-C authority + translators + prev-shape decision.'
prevention: 'One-grammar-per-repo + translator tests.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## failure-f012

File: `failure-f012.md`.

```
type: 'mpse-failure'
id: 'F012'
symptom: 'Wave A cited as built (process failure).'
cause: 'Spec read as build.'
fix: 'SPEC-vs-BUILT labels + 8.7 checklist.'
prevention: 'Label rule on every Wave-A citation.'
```

Connections: [two-dialect-doctrine](#two-dialect-doctrine) [wave-a-spec](#wave-a-spec)

## firewall-whitelist

File: `firewall-whitelist.md`.

```
type: 'mpse-mechanism'
slug: 'firewall-whitelist'
kind: 'gate'
quote: 'evaluateMathSpec: only known operators, no arbitrary eval.'
source: 'corpus/kb/KB-MPSE-01.md:356-382'
mechanics: 'The firewall is a function evaluating output against oracle, throwing on differ. Compile-time form: closed-grammar tsc rule.'
links: '[[kb-01]] [[paragon-expr]]'
```

Connections: [kb-01](#kb-01) [paragon-expr](#paragon-expr)

## five-brands-two-actionable

File: `five-brands-two-actionable.md`.

```
type: 'mpse-mechanism'
slug: 'five-brands-two-actionable'
kind: 'taxonomy'
quote: 'VALID THEATRICAL_LIE CONTRADICTED UNVERIFIED UNVERIFIABLE; only VALID/CONTRADICTED actionable.'
source: 'corpus/paragon/math/verdicts.ts:5-11'
mechanics: 'THEATRICAL_LIE separates quote-contradiction from value-contradiction; GARBAGE-IN bans excuses (line 8); isDecided (43-45) is the gate predicate.'
links: '[[paragon-verdicts]] [[paragon-oracle]]'
```

Connections: [paragon-oracle](#paragon-oracle) [paragon-verdicts](#paragon-verdicts)

## five-step-procedure

File: `five-step-procedure.md`.

```
type: 'mpse-mechanism'
slug: 'five-step-procedure'
kind: 'gate'
quote: 'identify-structure, write-math, write-spec, write-code, write-test; math wins.'
source: 'corpus/kb/INJECTION_PROMPT.md:62-76'
mechanics: 'Review gate: every NL rule needs math (line 154). Debug: find rule, express math, add invariant (158).'
links: '[[injection-prompt]] [[mpse-math-wins]]'
```

Connections: [injection-prompt](#injection-prompt) [mpse-math-wins](#mpse-math-wins)

## founding-contract

File: `founding-contract.md`.

```
type: 'mpse-mechanism'
slug: 'founding-contract'
kind: 'mechanism'
quote: 'foundingCaseContract returns the canonical 24 oracle for tests and demo.'
source: 'corpus/paragon/math/families.ts:119-126'
mechanics: 'Generalizes KB-01:311-382 for tests + demo fixtures; the canonical oracle both dialects cite.'
links: '[[paragon-families]] [[founding-count-24]] [[kb-00]]'
```

Connections: [founding-count-24](#founding-count-24) [kb-00](#kb-00) [paragon-families](#paragon-families)

## founding-count-24

File: `founding-count-24.md`.

```
type: 'mpse-mechanism'
slug: 'founding-count-24'
kind: 'taxonomy'
quote: 'f(T) = N x (1+P), N=8, P=2, total 24.'
source: 'corpus/kb/KB-MPSE-00.md:44-45'
mechanics: 'N = count(verified_dxy_setups) = 8; P = count(non_dxy_pairs) = 2; f(T) = 8 x 3 = 24. DXY 8 + EURUSD 8 + GBPUSD 8.'
links: '[[kb-00]] [[founding-contract]] [[d1-d9-taxonomy]]'
```

Connections: [d1-d9-taxonomy](#d1-d9-taxonomy) [founding-contract](#founding-contract) [kb-00](#kb-00)

## gate-anchor-sweep

File: `gate-anchor-sweep.md`.

```
type: 'mpse-gate'
name: 'anchor-sweep'
command: 'grep -n quote source-file per card'
pass: '100% resolve'
cadence: 'per card batch'
```

## gate-d-coverage

File: `gate-d-coverage.md`.

```
type: 'mpse-gate'
name: 'd-coverage'
command: 'IR spec Part 6 table 9/9 re-executed'
pass: '9/9'
cadence: 'per release'
```

## gate-diagnostic-zero

File: `gate-diagnostic-zero.md`.

```
type: 'mpse-gate'
name: 'diagnostic-zero'
command: 'diagnostic_counts scope:own == 0 over the wire'
pass: '0'
cadence: 'per edit batch'
```

## gate-l1-counts

File: `gate-l1-counts.md`.

```
type: 'mpse-gate'
name: 'l1-counts'
command: 'semantica adapter entity+relationship counts'
pass: 'both > 0'
cadence: 'per ingest'
```

## ge-drift

File: `ge-drift.md`.

```
type: 'mpse-mechanism'
slug: 'ge-drift'
kind: 'lesson'
quote: 'Fixture spells ge (Paragon) inside a HIK-shaped doc (HIK: gte).'
source: 'corpus/hik/fixtures/mpse-demo.json:20'
mechanics: 'ge is absent from the 24-tag union; the card PASSES via fallback proving nothing. Fix: union-membership gate with did-you-mean.'
links: '[[hik-fixture]] [[two-dialect-doctrine]] [[strict-parse-boundary]]'
```

Connections: [hik-fixture](#hik-fixture) [strict-parse-boundary](#strict-parse-boundary) [two-dialect-doctrine](#two-dialect-doctrine)

## iron-law-10

File: `iron-law-10.md`.

```
type: 'mpse-mechanism'
slug: 'iron-law-10'
kind: 'lesson'
quote: 'Fix the spec; the agent will converge. (philosophical core)'
source: 'corpus/kb/KB-MPSE-02.md:51'
mechanics: 'Quoted verbatim in LASME A1. When output is wrong, inspect the spec for entropy — never blame the agent.'
links: '[[kb-02]] [[entropy-framework]]'
```

Connections: [entropy-framework](#entropy-framework) [kb-02](#kb-02)

## magic-42

File: `magic-42.md`.

```
type: 'mpse-mechanism'
slug: 'magic-42'
kind: 'lesson'
quote: 'math-eval no-service path returns 42 for unhandled exprs (line 58).'
source: 'corpus/hik/nodes/math-eval.ts:46-59'
mechanics: 'Magic PASS value where INCONCLUSIVE refusal belongs; service-registered deployments never hit it. Fix: UNHANDLED_EXPR state.'
links: '[[hik-math-eval]] [[two-dialect-doctrine]]'
```

Connections: [hik-math-eval](#hik-math-eval) [two-dialect-doctrine](#two-dialect-doctrine)

## mpse-builders-only

File: `mpse-builders-only.md`.

```
type: 'mpse-law'
id: 'MPSE-BUILDERS-ONLY'
tldr: 'Structure helpers never evaluate (Law 18)'
quote: 'EXPRESSION BUILDERS ONLY — they never evaluate, never touch stores, never import host code (Law 18).'
statement: 'EXPRESSION BUILDERS ONLY — they never evaluate, never touch stores, never import host code (Law 18).'
tier: 'IMMUTABLE'
anchor: 'corpus/paragon/math/structures.ts:1-4'
```

Connections: [paragon-structures](#paragon-structures) [twenty-structures](#twenty-structures)

## mpse-closed-grammar

File: `mpse-closed-grammar.md`.

```
type: 'mpse-law'
id: 'MPSE-CLOSED-GRAMMAR'
tldr: 'New member requires branch + binding + battery or tsc fails'
quote: 'Adding a member REQUIRES an evalExpr branch + an oracle binding rule + a battery fixture. Otherwise tsc fails (exhaustive switch).'
statement: 'Adding a member REQUIRES an evalExpr branch + an oracle binding rule + a battery fixture. Otherwise tsc fails (exhaustive switch).'
tier: 'IMMUTABLE'
anchor: 'corpus/paragon/math/expr.ts:1-3'
```

Connections: [firewall-whitelist](#firewall-whitelist) [paragon-expr](#paragon-expr)

## mpse-first-wins

File: `mpse-first-wins.md`.

```
type: 'mpse-law'
id: 'MPSE-FIRST-WINS'
tldr: 'Oracle re-register is loud, never silent'
quote: 'ORACLE_CONFLICT: oracle already registered — first registration wins, re-register is loud.'
statement: 'ORACLE_CONFLICT: oracle already registered — first registration wins, re-register is loud.'
tier: 'IMMUTABLE'
anchor: 'corpus/paragon/math/oracle.ts:23-28'
```

Connections: [paragon-oracle](#paragon-oracle) [strict-discharge](#strict-discharge)

## mpse-iron-law-10

File: `mpse-iron-law-10.md`.

```
type: 'mpse-law'
id: 'MPSE-IRON-LAW-10'
tldr: 'Derailment is a property of the spec, not the agent'
quote: 'Derailment is a property of the spec, not the agent. When an agent derails, the bug is in the spec that admitted the derailment.'
statement: 'Derailment is a property of the spec, not the agent. When an agent derails, the bug is in the spec that admitted the derailment.'
tier: 'IMMUTABLE'
anchor: 'corpus/kb/KB-MPSE-02.md:51'
```

Connections: [derailment-definition](#derailment-definition) [kb-02](#kb-02)

## mpse-k212

File: `mpse-k212.md`.

```
type: 'mpse-law'
id: 'MPSE-K212'
tldr: 'Same object same hash every platform forever'
quote: 'K21.2: same object implies same string implies same sha256, on every platform, forever.'
statement: 'K21.2: same object implies same string implies same sha256, on every platform, forever.'
tier: 'IMMUTABLE'
anchor: 'corpus/paragon/math/serialize.ts:1-2'
```

Connections: [canonical-addressing](#canonical-addressing) [paragon-serialize](#paragon-serialize)

## mpse-math-wins

File: `mpse-math-wins.md`.

```
type: 'mpse-law'
id: 'MPSE-MATH-WINS'
tldr: 'When NL and math disagree, math wins'
quote: 'When the natural language spec and the math disagree, the math wins. The natural language is commentary. The math is the law.'
statement: 'When the natural language spec and the math disagree, the math wins. The natural language is commentary. The math is the law.'
tier: 'IMMUTABLE'
anchor: 'corpus/kb/INJECTION_PROMPT.md:74'
```

Connections: [five-step-procedure](#five-step-procedure) [injection-prompt](#injection-prompt)

## mpse-one-principle

File: `mpse-one-principle.md`.

```
type: 'mpse-law'
id: 'MPSE-ONE-PRINCIPLE'
tldr: 'Math is the spec; code implements; tests prove'
quote: 'Math is the spec. Code is the implementation. Tests are the proof.'
statement: 'Math is the spec. Code is the implementation. Tests are the proof.'
tier: 'IMMUTABLE'
anchor: 'corpus/kb/INJECTION_PROMPT.md:162-166'
```

Connections: [injection-prompt](#injection-prompt) [kb-00](#kb-00)

## mpse-sole-producer

File: `mpse-sole-producer.md`.

```
type: 'mpse-law'
id: 'MPSE-SOLE-PRODUCER'
tldr: 'toBrandedVerdict is the only brand producer (DM-L9)'
quote: 'toBrandedVerdict is the ONLY producer. A BrandedVerdict cannot be hand-assembled from outside.'
statement: 'toBrandedVerdict is the ONLY producer. A BrandedVerdict cannot be hand-assembled from outside.'
tier: 'IMMUTABLE'
anchor: 'corpus/paragon/math/verdicts.ts:27'
```

Connections: [five-brands-two-actionable](#five-brands-two-actionable) [paragon-verdicts](#paragon-verdicts)

## mpse-strict-booleans

File: `mpse-strict-booleans.md`.

```
type: 'mpse-law'
id: 'MPSE-STRICT-BOOL'
tldr: 'Both boolean sides always evaluate; errors never hidden'
quote: 'STRICT evaluation: both sides always evaluate — an error on the right is NEVER hidden by a short-circuit.'
statement: 'STRICT evaluation: both sides always evaluate — an error on the right is NEVER hidden by a short-circuit.'
tier: 'IMMUTABLE'
anchor: 'corpus/paragon/math/eval.ts:79-90'
```

Connections: [paragon-eval](#paragon-eval) [totality](#totality)

## mpse-totality-law

File: `mpse-totality-law.md`.

```
type: 'mpse-law'
id: 'MPSE-TOTALITY'
tldr: 'No input throws; every failure is a typed EvalErr'
quote: 'There is no input that produces an exception — every failure is a typed EvalErr return.'
statement: 'There is no input that produces an exception — every failure is a typed EvalErr return.'
tier: 'IMMUTABLE'
anchor: 'corpus/paragon/math/eval.ts:1-5'
```

Connections: [paragon-eval](#paragon-eval) [six-error-codes](#six-error-codes)

## prev-temporal

File: `prev-temporal.md`.

```
type: 'mpse-mechanism'
slug: 'prev-temporal'
kind: 'mechanism'
quote: 'prev(n,c)=trace[k-1] with loud first-batch refusal; bounded LTL eventually/globally/until.'
source: 'corpus/jesl/MPSE_IR_EXTENSION_MATH_SPEC.md:171-256'
mechanics: 'Empty-trace: eventually false, globally true. Strong until + weak-until composition. Non-bool phi names batch index.'
links: '[[jesl-ir-spec]] [[wave-a-spec]] [[batch-trace]]'
```

Connections: [batch-trace](#batch-trace) [jesl-ir-spec](#jesl-ir-spec) [wave-a-spec](#wave-a-spec)

## reject-throw-die-escalate

File: `reject-throw-die-escalate.md`.

```
type: 'mpse-mechanism'
slug: 'reject-throw-die-escalate'
kind: 'mechanism'
quote: 'ROLE_FOR_STAGE: input REJECT, output THROW, runtime DIE, history ESCALATE.'
source: 'corpus/paragon/math/contract.ts:23-28'
mechanics: 'checkContract (58-95) evaluates only the role''s exprs: firstFailure CONTRADICTED, eval-err UNVERIFIED/UNVERIFIABLE, empty UNMEASURABLE, else VALID.'
links: '[[paragon-contract]] [[six-error-codes]] [[five-brands-two-actionable]]'
```

Connections: [five-brands-two-actionable](#five-brands-two-actionable) [paragon-contract](#paragon-contract) [six-error-codes](#six-error-codes)

## six-error-codes

File: `six-error-codes.md`.

```
type: 'mpse-mechanism'
slug: 'six-error-codes'
kind: 'taxonomy'
quote: 'UNBOUND_SYMBOL TYPE_MISMATCH DIV_BY_ZERO DOMAIN_UNBOUNDED TEMPORAL_NOT_EVALUABLE DEPTH_EXCEEDED.'
source: 'corpus/paragon/math/eval.ts:11-18'
mechanics: 'The total evaluator''s typed failure surface; contract.ts branches on codes (87-89).'
links: '[[paragon-eval]] [[totality]] [[reject-throw-die-escalate]]'
```

Connections: [paragon-eval](#paragon-eval) [reject-throw-die-escalate](#reject-throw-die-escalate) [totality](#totality)

## strict-discharge

File: `strict-discharge.md`.

```
type: 'mpse-mechanism'
slug: 'strict-discharge'
kind: 'mechanism'
quote: 'HIK dischargeInternal: int ===, float-epsilon law, bool ===, sorted-array equality, NaN/Inf CONTRADICTED.'
source: 'corpus/hik/mpse/oracle.ts:94-141'
mechanics: 'Integer equality is zero-false-positive; float without epsilon FAILs; missing rule UNVERIFIABLE naming the id.'
links: '[[hik-oracle]] [[three-input-laws]]'
```

Connections: [hik-oracle](#hik-oracle) [three-input-laws](#three-input-laws)

## strict-parse-boundary

File: `strict-parse-boundary.md`.

```
type: 'mpse-mechanism'
slug: 'strict-parse-boundary'
kind: 'gate'
quote: 'parseMathExpr refuses empty/trailing via Effect; limits 256/10000.'
source: 'corpus/hik/mpse/parser.ts:284-303'
mechanics: 'Empty source (287) and empty-after-tokenization (290) refuse distinctly; trailing tokens refuse with position+value (293-296).'
links: '[[hik-parser]] [[depth-domain-limits]]'
```

Connections: [depth-domain-limits](#depth-domain-limits) [hik-parser](#hik-parser)

## substrate-grammar

File: `substrate-grammar.md`.

```
type: 'mpse-mechanism'
slug: 'substrate-grammar'
kind: 'mechanism'
quote: 'KB-03 30-variant kind-union with mixed field spellings; bare-BindingMap eval.'
source: 'corpus/kb/KB-MPSE-03.md:239-269'
mechanics: 'Third spelling of one algebra (HIK _tag+left/right, Paragon kind+l/r, KB-03 mixed). AP-C tables drift field-by-field.'
links: '[[kb-03]] [[two-dialect-doctrine]]'
```

Connections: [kb-03](#kb-03) [two-dialect-doctrine](#two-dialect-doctrine)

## temporal-escalation

File: `temporal-escalation.md`.

```
type: 'mpse-mechanism'
slug: 'temporal-escalation'
kind: 'mechanism'
quote: 'Temporal kinds refuse point-eval; strict wrapper throws to ESCALATE consumer.'
source: 'corpus/paragon/math/eval.ts:213-218'
mechanics: 'evalExprStrict routes prev/eventually/globally/until via TemporalEscalationError; contract.ts:54-56 documents caller routing.'
links: '[[paragon-eval]] [[paragon-contract]] [[reject-throw-die-escalate]]'
```

Connections: [paragon-contract](#paragon-contract) [paragon-eval](#paragon-eval) [reject-throw-die-escalate](#reject-throw-die-escalate)

## ten-layer-stack

File: `ten-layer-stack.md`.

```
type: 'mpse-mechanism'
slug: 'ten-layer-stack'
kind: 'mechanism'
quote: 'Ten harness layers consume ONE MathContract; T2 never dropped, T1 warm, T0 free.'
source: 'corpus/kb/KB-MPSE-03.md:147-224'
mechanics: 'Every layer reads it, checks it, persists it (line 224). This KG + bible are T2 artifacts by that taxonomy.'
links: '[[kb-03]] [[dynamic-cards]]'
```

Connections: [dynamic-cards](#dynamic-cards) [kb-03](#kb-03)

## term-born-off

File: `term-born-off.md`.

```
type: 'mpse-term'
term: 'born-off'
definition: 'Deliberately-false card as negative control; calibrates EXCLUDED, not FAIL.'
```

## term-content-addressing

File: `term-content-addressing.md`.

```
type: 'mpse-term'
term: 'content-addressing'
definition: 'K21.2 canonical ids: same object, same hash, every platform.'
```

## term-fallback-suspect

File: `term-fallback-suspect.md`.

```
type: 'mpse-term'
term: 'fallback-suspect'
definition: 'Any HIK PASS on tags outside literal/add/mul/sub — check computed vs expected.'
```

## term-full-evaluator

File: `term-full-evaluator.md`.

```
type: 'mpse-term'
term: 'full-evaluator'
definition: 'Dialect-P: total deterministic evaluation with typed codes.'
```

## term-parser-only

File: `term-parser-only.md`.

```
type: 'mpse-term'
term: 'parser-only'
definition: 'Dialect-H: parses 24 tags, evaluates ~4. The HIK profile.'
```

## term-ruleId-indirection

File: `term-ruleId-indirection.md`.

```
type: 'mpse-term'
term: 'ruleId-indirection'
definition: 'Card asserts RESULT (24); rule-card asserts FORMULA; kernel proves formula computes result.'
```

## three-input-laws

File: `three-input-laws.md`.

```
type: 'mpse-mechanism'
slug: 'three-input-laws'
kind: 'gate'
quote: 'expected-required, NaN-refused, non-integer-requires-tolerance.'
source: 'corpus/hik/mpse/rule-cards.ts:29-60'
mechanics: 'compileRule fails JeslOracleMissing/NaN/requires-tolerance before parseMathExpr runs; the HIK echo of OracleEpsilonError.'
links: '[[hik-rule-cards]] [[strict-discharge]]'
```

Connections: [hik-rule-cards](#hik-rule-cards) [strict-discharge](#strict-discharge)

## three-registry-shapes

File: `three-registry-shapes.md`.

```
type: 'mpse-mechanism'
slug: 'three-registry-shapes'
kind: 'lesson'
quote: 'Map-registry vs plain-record vs null-throw across oracle/calibrate/demo.'
source: 'corpus/hik/mpse/calibrate.ts:42-55'
mechanics: 'normalizeRegistry accepts two shapes, nulls the rest; demo adds a third. Fix: canonical OracleRegistry + boundary conversion.'
links: '[[hik-calibrate]] [[dynamic-cards]]'
```

Connections: [dynamic-cards](#dynamic-cards) [hik-calibrate](#hik-calibrate)

## totality

File: `totality.md`.

```
type: 'mpse-mechanism'
slug: 'totality'
kind: 'mechanism'
quote: 'evalExpr switch lines 48-211: every input returns Checked ok/err.'
source: 'corpus/paragon/math/eval.ts:48-211'
mechanics: 'Depth guard returns DEPTH_EXCEEDED (not throw); temporal returns TEMPORAL_NOT_EVALUABLE; evalExprStrict throws only for escalation routing.'
links: '[[paragon-eval]] [[six-error-codes]] [[temporal-escalation]]'
```

Connections: [paragon-eval](#paragon-eval) [six-error-codes](#six-error-codes) [temporal-escalation](#temporal-escalation)

## twenty-structures

File: `twenty-structures.md`.

```
type: 'mpse-mechanism'
slug: 'twenty-structures'
kind: 'taxonomy'
quote: 'The 20 KB-00 structures, closed in code by a 20-count assertion.'
source: 'corpus/paragon/math/structures.ts:86-88'
mechanics: 'registerStructures asserts 20 or throws STRUCTURE_REGISTRY_COUNT; builders compose card/subset/member instead of hand literals.'
links: '[[paragon-structures]] [[kb-00]] [[mpse-builders-only]]'
```

Connections: [kb-00](#kb-00) [mpse-builders-only](#mpse-builders-only) [paragon-structures](#paragon-structures)

## two-dialect-doctrine

File: `two-dialect-doctrine.md`.

```
type: 'mpse-mechanism'
slug: 'two-dialect-doctrine'
kind: 'dialect'
quote: 'Dialect-H is parser-only (24 _tag union, 4-op folder, expected-fallback); Dialect-P is full evaluator (kind union, total evalExpr, 6 codes).'
source: 'corpus/hik/mpse/oracle.ts:55-92'
mechanics: 'HIK parses 24 tags via Effect then folds literal/add/mul/sub only; toOracleRule substitutes expected on undefined (line 80). Paragon evalExpr (eval.ts:48-211) is total with six typed codes.'
links: '[[hik-oracle]] [[paragon-eval]] [[expected-fallback]] [[totality]]'
```

Connections: [expected-fallback](#expected-fallback) [hik-oracle](#hik-oracle) [paragon-eval](#paragon-eval) [totality](#totality)

## wave-a-spec

File: `wave-a-spec.md`.

```
type: 'mpse-mechanism'
slug: 'wave-a-spec'
kind: 'lesson'
quote: 'Wave A (+5 tags +1 split, +20 executor, +6 cases, 12 tests) is SPEC, not built.'
source: 'corpus/jesl/MPSE_IR_EXTENSION_MATH_SPEC.md:384-422'
mechanics: 'Citing Wave A as built is fabrication; the 8.7 change list is the build checklist. Additive-only: 37-kind registry, 8 tokens, journal frozen.'
links: '[[jesl-ir-spec]] [[expected-fallback]]'
```

Connections: [expected-fallback](#expected-fallback) [jesl-ir-spec](#jesl-ir-spec)

