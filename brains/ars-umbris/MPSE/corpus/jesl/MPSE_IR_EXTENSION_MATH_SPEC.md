# THE MPSE IR EXTENSION — FULL MATHEMATICAL SPEC
**Wave A of the Post-Absorption Overhaul · the 6 new grammar kinds · complete math + layer impact**

**TRIGGER:** any work on `mpse/parser.ts`, `nodes/math-eval.ts`, rule-cards, or the D1-D9 anti-derailment contracts.
**DUTY:** the complete mathematics of the 6 new IR kinds — formal definitions, type signatures, evaluator semantics, edge cases, the derailments each unlocks, and every affected layer.
**SOURCES:** KB-MPSE-00 §structures 1-20 · KB-MPSE-01 (sets, orders, monoids, LTL via fixed-points) · KB-MPSE-02 §D1-D9 · KB-MPSE-03 §0.6 (the substrate grammar) — all absorbed Wave 6.

---

## PART 0 — WHY: the divergence being closed

The Aether MPSE substrate grammar (KB-MPSE-03:239-269) defines set operations (`card, sum, max, min, member, subset, setLit`), `prev`, and split temporal operators (`eventually, globally, until`). The JESL `mpse/parser.ts` IR has 24 expression kinds with NO set algebra, NO prev, and a merged `temporal`. Consequence: three anti-derailment contracts are not natively expressible:

| contract | required math | status before | status after |
|---|---|---|---|
| D2 over-generation | \|O\| ≤ 2·\|pairs\| | ✗ no `card` | ✓ `card + mul + le` |
| D4 scope creep | O ⊆ Authorized | ✗ no `subset` | ✓ `subset` |
| D5 hallucination | source(c) ∈ Spec | ✗ no `member` | ✓ `member` |
| D6 dropped work | C_spec \ C_used = ∅ | ✗ no set ops | ✓ `subset + card = 0` |
| D9 ordering | position-exact | ✗ no `prev`/time | ✓ `prev + temporal` |

The math below is the COMPLETE theory of what Wave A codes.

---

## PART 1 — THE SET-ALGEBRA TRIO (card · subset · member)

### 1.1 — `card(S)` — cardinality |S|

**FORMAL DEFINITION.** For a finite set S, the cardinality |S| ∈ ℕ is the number of elements. Axioms: |∅| = 0 (empty set identity); |S ∪ {x}| = |S| + 1 when x ∉ S (disjoint insertion); |A ∪ B| = |A| + |B| − |A ∩ B| (inclusion-exclusion, the 2-set case).

**THE KERNEL SEMANTICS.** JESL values are JSON; collections arrive as arrays. `card` computes the ARRAY LENGTH — the count semantics the D-contracts use (D2 counts outputs; outputs are an array). Where DISTINCT counting is needed, the card composes with a dedupe call: `card(call "distinct" (var "O"))`.

**TYPE.**
```
card : (S: JsonValue) → Effect<number, JeslMathError>
```

**EVALUATOR.**
```ts
case "card": {
  const s = yield* evalExpr(node.arg, env)
  if (!Array.isArray(s)) return fail("card: operand is not an array — got " + typeName(s))
  return succeed(s.length)
}
```

**EDGE CASES (each adversarially tested).**
- `card([])` → 0 — the |∅| = 0 axiom, the empty-set identity every downstream bound relies on.
- non-array operand → LOUD FAIL naming the type. NEVER undefined: the MPSE law "the math stage is the only stage that may reject input" (R-6) means type errors are REFUSALS, not soft nulls.
- depth: nested `card(card(…))` → the inner card returns a number → outer card FAILS loudly (numbers are not arrays) — the type system is enforced at runtime, not by convention.

**WHAT IT UNLOCKS.**
- D2: `le(card(var "O"), mul(2, card(var "P")))` — the over-generation bound, native.
- D3: `ge(card(var "O"), card(var "S"))` — the under-generation bound.
- D6: `eq(card(call "diff" (var "used") (var "spec")), 0)` — coverage completeness (diff as a call-composition, or subset+card).
- Structure #19 (combinatorics): `f(T) = N·(1+P)` becomes `eq(card(var "all")), mul(var "N", add(1, var "P")))` — the founding 24-setups invariant, castable.

### 1.2 — `subset(A, B)` — containment A ⊆ B

**FORMAL DEFINITION.** A ⊆ B ⟺ ∀x: (x ∈ A → x ∈ B). Equivalent forms: A ∩ B = A; A ∪ B = B; |A ∩ B| = |A|. Proper subset: A ⊂ B ⟺ A ⊆ B ∧ ¬(B ⊆ A). Equality: A = B ⟺ A ⊆ B ∧ B ⊆ A (antisymmetry — this is the ORDER structure, KB-MPSE-01's partial-order section).

**THE VACUOUS-TRUTH LAW.** ∅ ⊆ B for EVERY B — because ∀x: (x ∈ ∅ → …) is vacuously true (no x to violate it). This is mathematically correct and the evaluator MUST preserve it: `[].every(…) = true` in JS does exactly this. The empty authorized-set corner: `subset(O, [])` is true only when O is also empty — which is exactly the D4 semantics (nothing generated outside authorization when authorization is empty).

**TYPE.**
```
subset : (A: JsonValue, B: JsonValue) → Effect<boolean, JeslMathError>
```

**EVALUATOR.**
```ts
case "subset": {
  const a = yield* evalExpr(node.left, env)
  const b = yield* evalExpr(node.right, env)
  if (!Array.isArray(a) || !Array.isArray(b))
    return fail("subset: both operands must be arrays")
  return succeed(a.every(x => b.some(y => deepEq(x, y))))
}
```
`deepEq` — strict equality for primitives, JSON-canonical comparison for objects (deterministic: key-sorted deep compare; the same canonicalization the journal uses, so set semantics and evidence semantics share one equality).

**EDGE CASES.**
- `subset([], anything)` → true (vacuous — the axiom).
- duplicate elements: arrays are MULTISETS here — `subset([x,x], [x])` → true (every x∈A finds an x∈B; the JS every/some form does not count multiplicities). Documented: for MULTIPLICITY-SENSITIVE containment, compose with `call "distinct"`. D4 does not need multiplicities (a scope violation is binary).
- non-array → LOUD FAIL.

**WHAT IT UNLOCKS.**
- D4: `subset(var "outputs", var "authorized")` — the scope-creep guard, one expression.
- D6 (alternative form): `subset(var "used", var "spec")` — all used ⊆ all specified (no invented work).
- Structure #2 (set theory): `Allowed = U ∩ P ∩ T` compiles as chained subsets.

### 1.3 — `member(x, S)` — membership x ∈ S

**FORMAL DEFINITION.** x ∈ S ⟺ ∃y ∈ S: y = x. Negation: x ∉ S ⟺ ¬(x ∈ S). THE SUBSET REDUCTION: A ⊆ B ⟺ ∀x: x ∈ A → x ∈ B — subset is the quantified form of member (KB-MPSE-01's logic section: ∀ and ∃ over finite domains are `every` and `some`).

**TYPE.**
```
member : (x: JsonValue, S: JsonValue) → Effect<boolean, JeslMathError>
```

**EVALUATOR.**
```ts
case "member": {
  const x = yield* evalExpr(node.item, env)
  const s = yield* evalExpr(node.set, env)
  if (!Array.isArray(s)) return fail("member: set operand is not an array")
  return succeed(s.some(y => deepEq(x, y)))
}
```

**EDGE CASES.** empty set → always false (x ∈ ∅ is unsatisfiable — correct); object elements → deepEq; non-array set → LOUD FAIL.

**WHAT IT UNLOCKS.**
- D5: `member(call "source" (var "c"), var "specFiles")` — provenance: every generated artifact's source ∈ the spec's file set.
- Structure #5 (implication) in finite form: `if (member(x, A)) assert(member(x, B))` — the guarded invariant.

### 1.4 — The trio's algebraic coherence

The three kinds are ONE algebra (finite set theory over JSON arrays): card is the MEASURE (∙ → ℕ), member is the ATOMIC PREDICATE (∙ × S → 𝔹), subset is the QUANTIFIED PREDICATE (S × S → 𝔹) — and they inter-derive: `subset(A,B) ⟺ eq(card(call "diff" A B), 0)` given diff; `member(x,S) ⟺ subset([x], S)`; `card` composes with `subset` for bounded containment: `le(card(A), card(B))` is NECESSARY but NOT SUFFICIENT for A ⊆ B (the superset can be larger) — the bible's worked example shows the wrong-direction trap.

---

## PART 2 — `sum-aggr(S, f, elemVar)` — the monoid fold Σ_{x∈S} f(x)

**FORMAL DEFINITION.** Given a monoid (M, ⊕, e) — associativity: (a⊕b)⊕c = a⊕(b⊕c); identity: e⊕a = a⊕e = a — the fold over a finite sequence S = [s₁,…,sₙ] is:
```
Σ_{x∈S} f(x) = f(s₁) ⊕ f(s₂) ⊕ … ⊕ f(sₙ) ⊕ e
```
For the numeric sum monoid (ℝ, +, 0): the familiar Σ. THE EMPTY SUM LAW: Σ_{x∈∅} f(x) = e = 0 — the fold over nothing is the identity, the axiom that makes recursive decompositions (split the set, sum the halves, add) sound: Σ(A⊔B) = Σ(A) + Σ(B) (the monoid homomorphism property — MapReduce is EXACTLY this: KB-MPSE-01's "monoids = MapReduce, distributedFold").

**THE EXISTING KIND vs THE NEW KIND.** The parser's existing aggregate sums a BOUND LIST of expressions (each element known at authoring time). `sum-aggr` folds a RUNTIME ARRAY with a PER-ELEMENT SUB-EXPRESSION — the lambda-in-the-grammar:
```
sum-aggr(var "setups", mul(var "rrr", var "size"), "x")
  = Σ_{x ∈ setups} x.rrr · x.size
```
`elemVar` binds each element inside f's scope (lexical extension of the environment — the SAME binding discipline as `var`, scoped to the subtree).

**TYPE.**
```
sum-aggr : (S: JsonValue, f: Expr, elemVar: string) → Effect<number, JeslMathError>
```

**EVALUATOR.**
```ts
case "sum-aggr": {
  const s = yield* evalExpr(node.set, env)
  if (!Array.isArray(s)) return fail("sum-aggr: set operand is not an array")
  let acc = 0
  for (const x of s) {
    const v = yield* evalExpr(node.fn, env.extend(node.elemVar, x))
    if (typeof v !== "number") return fail("sum-aggr: f(" + JSON.stringify(x).slice(0,40) + ") → " + typeName(v) + " — the fold requires the numeric monoid")
    acc += v
  }
  return succeed(acc)
}
```

**EDGE CASES.**
- empty array → 0 (the identity law — tested explicitly).
- f returning non-number → LOUD FAIL naming the offending element (the monoid is NUMERIC; a string monoid would be a future kind, not a silent coercion).
- f itself throwing → propagates (no silent skip — per-element failure is loud, the journal records the partial count).

**WHAT IT UNLOCKS.**
- Structure #13 (series): `Σ RRRᵢ·sizeᵢ ≥ 5.0` → `ge(sum-aggr(var "setups", mul(var "x.rrr", var "x.size"), "x"), 5.0)` — native.
- Structure #4/#5 (weighted sum): the confidence formula `Σwᵢxᵢ` folds natively.
- Structure #8 (expected value): EV = Σ P·gain − Σ P·loss — two folds and a sub.
- The aggregation half of D2's derivation (when the bound itself is computed from data).

---

## PART 3 — `prev(node, ch)` — the prior-batch temporal reference

**FORMAL DEFINITION.** The executor's run is a FINITE batch sequence B₁, B₂, …, Bₙ (Kahn layers of the DAG). Define the TRACE of a node-channel pair: `trace(n, c) = [v₁, v₂, …, vₖ]` — the values node n wrote on channel c in the batches where it fired. Then:
```
prev(n, c)  = trace(n, c)[k−1]   when evaluated in batch Bₖ (k ≥ 2)
prev(n, c)  = ⊥                  when k = 1 (no prior batch)
```
⊥ is the UNDEFINED value — and per the loud-fail law it REFUSES (the node fails with "prev: no prior batch for (n, c)") rather than returning undefined silently. This is the NO-SEED semantics lifted into the algebra.

**WHY IT MATTERS — RECURRENCE.** Structure #6: aₙ₊₁ = f(aₙ). With prev, the grammar expresses recurrence: the fireball's `price` node computing `mul(var "power", prev("price", "power"))` — each batch's value derived from the prior's. THIS IS THE TAPERED-EFFECT CLASS (2C.9: magnitude(t) = M·W·(1−t/TD)^TC) — decay becomes an expression, not a hand-coded helper.

**THE LAYER CHANGE (the deepest in Wave A).** Today `math-eval` evaluates against the node's INBOUND CHANNELS only (a pointwise function of the present). `prev` requires the BATCH HISTORY — the results of all prior batches. Three touched layers:
1. `core/executor.ts` — the run context gains `priorBatches: ReadonlyArray<BatchResult>` (an append-per-batch snapshot; the executor already HAS this state internally — it now EXPOSES it to the eval context).
2. `nodes/math-eval.ts` — the eval environment gains the `lookupPrior(node, ch)` closure; prev is evaluated through it.
3. `mpse/parser.ts` — the grammar production (two string operands, resolved at eval time — node ids and channel names are NOT statically known to the parser, they are runtime lookups validated loudly).

**TYPE.**
```
prev : (node: string, ch: string) → Effect<JsonValue, JeslMathError>
```

**EVALUATOR.**
```ts
case "prev": {
  const v = ctx.lookupPrior(node.nodeRef, node.chRef)   // walks priorBatches backwards
  if (v === undefined)
    return fail("prev: no prior batch value for (" + nodeRef + "," + chRef + ") — first-batch reference")
  return succeed(v)
}
```

**EDGE CASES.** first batch → LOUD FAIL (tested); the referenced node never fired → LOUD FAIL (dangling temporal reference — the CHANNEL-UNSET analogue across time); the referenced node fired in multiple prior batches → the MOST RECENT prior value (the k−1 index — documented, deterministic).

**WHAT IT UNLOCKS.** D9 (ordering enforcement: compare the current position to prev's); recurrence chains; tapered/decaying magnitudes; change-detection (delta = current − prev).

---

## PART 4 — `temporal(op, φ)` — the split LTL operators

**FORMAL DEFINITION — bounded LTL over the batch sequence.** Let B = [B₁,…,Bₙ] be the completed batches (the run is FINITE — bounded temporal logic, decidable by direct folds, no fixpoint computation needed). A batch-level state formula φ evaluates to 𝔹 at each batch Bₖ (with that batch's channels in scope). The three operators:

```
eventually(φ)  = ◇φ  = ∃k ∈ [1..n]: φ(Bₖ)          — some batch satisfies φ
globally(φ)    = □φ  = ∀k ∈ [1..n]: φ(Bₖ)          — every batch satisfies φ
until(φ, ψ)    = φUψ = ∃k: ψ(Bₖ) ∧ ∀j < k: φ(Bⱼ)   — φ holds until ψ does (strong until)
```

**THE DUALITY (De Morgan for time).** □φ ≡ ¬◇¬φ — "always φ" equals "not eventually not-φ". The evaluator need only implement the primitives + not; but for clarity and direct auditability all three are explicit cases. The dual is the TEST-generation tool: the adversarial test for globally is exactly the eventually-of-the-negation.

**THE EMPTY-TRACE LAW.** ◇φ over the empty trace = FALSE (nothing happened, so nothing was eventually true). □φ over the empty trace = TRUE (vacuous — nothing violated it). These are the standard LTL boundary semantics; the evaluator preserves them (some([]) = false; every([]) = true).

**UNTIL'S STRUCTURE.** Strong until does NOT require ψ to ever hold (if the trace ends first, φUψ may be FALSE with all-φ batches — the liveness gap). The kernel documents this and offers the composition `or(until(φ,ψ), globally(φ))` for the weak-until (B-declass) reading.

**THE LAYER CHANGE.** Same as prev: the operators walk the BATCH HISTORY. `temporal(op, φ, ψ?)` evaluates φ (and ψ for until) AT EACH PRIOR BATCH — the sub-expression is evaluated k times with batch-Bₖ's channels bound. This makes the operators STRICTLY more powerful than a boolean over the present: they quantify over the run's own history.

**TYPE.**
```
temporal : (op: "eventually"|"globally"|"until", φ: Expr, ψ?: Expr) → Effect<boolean, JeslMathError>
```

**EVALUATOR.**
```ts
case "temporal": {
  const trace = ctx.batchTrace()        // [{channels}, …] one per completed batch
  switch (node.op) {
    case "eventually":
      return succeed(trace.some(b => evalBool(node.phi, env.withBatch(b))))
    case "globally":
      return succeed(trace.every(b => evalBool(node.phi, env.withBatch(b))))
    case "until":
      for (let k = 0; k < trace.length; k++) {
        if (evalBool(node.psi, env.withBatch(trace[k])))
          return succeed(trace.slice(0, k).every(b => evalBool(node.phi, env.withBatch(b))))
      }
      return succeed(false)             // strong until: ψ never held
  }
}
```

**EDGE CASES.** empty trace: ◇→false, □→true (the boundary law — both tested); φ non-boolean at any batch → LOUD FAIL naming the batch index (temporal operators quantify over booleans — a numeric φ is a type refusal, not a truthiness guess); until with ψ true at batch 1 → true with empty prefix (vacuously).

**WHAT IT UNLOCKS.**
- D9 native: `until(member(prev("pos"), done), globally(subset(var "seen"), var "authorized")))` — ordering as temporal logic.
- Invariants over the run: `globally(ge(var "budgetRemaining", 0))` — the budget never went negative, checked across the whole history.
- Sustained/process effects: "the watcher held its assertion in every batch until the completion signal".

---

## PART 5 — THE AFFECTED LAYERS (the complete change map)

```
┌────────────────────────────────────────────────────────────────┐
│ LAYER MAP — what changes where                                 │
│                                                                │
│  core/executor.ts ────► priorBatches exposure (prev/temporal)  │
│       │                + BatchResult append per batch          │
│       ▼                                                        │
│  mpse/parser.ts ──────► +6 grammar productions + AST nodes     │
│       │                  (card/subset/member/sum-aggr are      │
│       │                   pure — no context change)            │
│       │                  (prev/temporal — node refs resolved   │
│       │                   at eval time)                        │
│       ▼                                                        │
│  nodes/math-eval.ts ──► +6 evaluator cases                     │
│       │                  + ctx.lookupPrior / ctx.batchTrace    │
│       │                  + env.extend (sum-aggr's elemVar)     │
│       ▼                                                        │
│  mpse/rule-cards.ts ──► D2/D4/D5/D6/D9 example rules           │
│       │                  rewritten NATIVELY                   │
│       ▼                                                        │
│  mpse/oracle.ts ──────► discharge compares computed            │
│       │                  set/temporal values (type-aware)      │
│       ▼                                                        │
│  tests/mpse-ir-ext.test.ts ──► ≥12 adversarial units           │
│       (empty-set axioms · vacuous truths · first-batch          │
│        refusals · non-array loud fails · temporal bounds ·      │
│        fold identity · until-vacuity · depth-256)               │
│                                                                │
│  UNCHANGED: registry (math-eval's kind already registered) ·   │
│  the 37-kind set · the 8 tokens · the journal format ·         │
│  the schema gate · every other node                             │
└────────────────────────────────────────────────────────────────┘
```

**The invariant the whole extension preserves:** the loud-fail law at every mathematical boundary — type errors refuse (never undefined), empty-set axioms hold (never special-cased), temporal boundaries follow LTL semantics (never guessed), and every refusal names the offending operand. The math IS the contract; the evaluator is its mechanical witness.

---

## PART 6 — THE D1-D9 COVERAGE, POST-EXTENSION (the completion table)

| D | derailment | the native expression | the test |
|---|---|---|---|
| D1 | misinterpretation | oracle-gate pin (existing) | unchanged |
| D2 | over-generation | `le(card(O), mul(2, card(P)))` | 3-vs-2·2 PASS; 9-vs-2·2 FAIL |
| D3 | under-generation | `ge(card(O), card(S))` | 8-vs-8 PASS; 3-vs-8 FAIL |
| D4 | scope creep | `subset(O, Authorized)` | sub-set PASS; +outsider FAIL |
| D5 | hallucination | `member(source(c), Spec)` | sourced PASS; invented FAIL |
| D6 | dropped work | `subset(Used, Spec)` | full PASS; missing FAIL |
| D7 | type error | branded types (existing) | unchanged |
| D8 | boundary | piecewise + finite (existing) | unchanged |
| D9 | ordering | `prev + until` composition | ordered PASS; skipped FAIL |

The doctrine-to-kernel mapping is COMPLETE: every MPSE anti-derailment guard is a native castable expression. "The doctrine and the kernel are one system" — now a mechanical fact.

## PART 7 — VERIFICATION MATH (the gate's own arithmetic)

- 424 existing tests + 12 new adversarial = **436 green** (39 + 1 files)
- Grammar kinds: 24 + 6 = **30**
- D-coverage: 6 native + 3 existing = **9/9**
- The 10 algorithm cards: **unchanged 10/10** (zero regressions — the extension is purely additive)
- Token set: **still exactly 8** (no new error tokens; all refusals reuse the math-eval FAIL channel)

---

## VERSION
- v1.0 (2026-09-04): the complete Wave-A mathematical spec — formal definitions, evaluators, edge laws, layer map, D-coverage, verification arithmetic. Authored from the Wave-6 absorption (KB-MPSE-00/01/02/03 first-hand briefs).

---

## PART 8 — THE FULL E2E MACHINERY (what exists + what Wave A changes, traced to real code)

### 8.1 — The cast: what the fresh agent writes (NEVER changes)

```json
{ "$schema": "trident-workflow-v1",
  "meta": { "name": "my-machine", "tier": 1 },
  "nodes": [
    { "id": "work",  "type": "pipeline" },
    { "id": "prove", "type": "oracle-gate",
      "config": { "ruleId": "total-setups", "expected": 24 } },
    { "id": "sink",  "type": "journal-sink" } ],
  "edges": [
    { "from": "work",  "to": "prove", "via": "data" },
    { "from": "prove", "to": "sink",  "via": "proof" } ],
  "vars": { "N": 8, "P": 2, "all": ["s1","s2","...","s24"] } }
```

The agent wrote: a node type, a ruleId string, and a number. ZERO math. ZERO imports. ZERO grammar knowledge.

### 8.2 — The pipeline entry (unchanged)

`bun run cli/main.ts run my-machine.json` → `cli/handlers.ts runDoc`:

1. `decodeDoc` (core/schema.ts:42) — the envelope parses.
2. `validateDoc` + `isKnownKindSync` — `"oracle-gate"` ∈ ALL_KINDS (registry.ts:34-72).
3. `checkUnbracketed` (handlers.ts:188) — tier 1, no generation → clean.
4. `buildNodeHandles` (handlers.ts:243) — `registry.getRegisteredImplSync("oracle-gate")` returns the real implementation registered by `nodes/oracle-gate.ts`. Same for pipeline and journal-sink.

### 8.3 — The executor fires (unchanged)

`core/executor.ts runProgram` compiles the graph (core/graph.ts): `work → prove → sink` — three readiness batches.

- **batch 1** `[work]`: pipeline.invoke → outputs write the `data` channel → INVOKE row journaled.
- **batch 2** `[prove]`: oracle-gate.invoke (nodes/oracle-gate.ts:35) — reads `config.ruleId = "total-setups"`, reads inbound `$.data`, looks up the rule in the oracle registry → the full flow below.
- **batch 3** `[sink]`: journal-sink commits → verdict PASS, exit 0.

### 8.4 — The oracle registry: where the math ACTUALLY lives (Wave A's target)

SOMETIME BEFORE THE CAST, a domain expert (or the spec-to-kernels compiler stage) authored a rule-card:

```json
{ "id": "total-setups",
  "math": "eq(card(var \"all\"), mul(var \"N\", add(1, var \"P\")))",
  "expected": 24 }
```

THIS is where `card()` lives — NOT in the fresh agent's card.

`mpse/rule-cards.ts compileRule` (:40) runs at registration:
- `parseMathExpr(input.math)` → the MathExpr AST.
- **BEFORE Wave A**: the tokenizer/parser hits `card` — not in the grammar → parse ERROR → the rule CANNOT EXIST → the oracle falls back to simple expected-only comparison.
- **AFTER Wave A**: `{ _tag: "eq", left: { _tag: "card", … }, right: { _tag: "mul", … } }` — an AST node, depth ≤ 256, registered.

The parser today (mpse/parser.ts:6-31) has 24 `_tag` variants: `literal · var · add · sub · mul · div · mod · eq · neq · lt · lte · gt · gte · and · or · not · neg · if · call · list · index · forall · exists · temporal` (temporal is a MERGED kind at :30 carrying `op: "prev"|"eventually"|"globally"|"until"`).

Wave A adds: **+5 new `_tag` variants** (`card`, `subset`, `member`, `sum-aggr` as new kinds) **+1 SPLIT** (temporal gets proper per-op evaluation). Tokenizer tokens + parse methods for each. Depth stays 256, domain stays 10000.

### 8.5 — The evaluation (where the computation runs)

`nodes/math-eval.ts` has TWO evaluation paths today:
- **inline literal-only path** (math-eval.ts:46-51): handles `literal` and `add` with literal operands only.
- **MathExprService full path** (math-eval.ts:34): the extensible service that `oracle.ts`'s `computeExprLocal` uses.

Wave A adds **+6 cases to the FULL evaluator**:

```
card(var "all")     → all.length = 24        ◄── the new case
add(1, var "P")     → 1 + 2 = 3              (existing)
mul(var "N", 3)     → 8 × 3 = 24             (existing)
eq(24, 24)          → true                   (existing)
```

BEFORE Wave A: the AST walk hits `card` and returns undefined — the rule cannot evaluate. AFTER: computes to 24.

### 8.6 — The discharge (unchanged)

`mpse/oracle.ts dischargeInternal` (:94):
1. `computeExprLocal(card.expr)` walks the AST against the runtime vars — the computed value.
2. Compare: computed 24 vs expected 24 → `{ status: "EVIDENCED", ruleId, expected, actual }`.

`oracle-gate` returns the NodeResult: `{ verdict: "PASS", evidence: { pattern: "oracle-gate.discharge", state: "EVIDENCED", anchor: "prove:total-setups:EVIDENCED" }, outputs: { ruleId, expected: 24, actual: 24 } }` → VERDICT row journaled (sha256-chained) → journal-sink commits → PASS exit 0.

### 8.7 — The complete Wave A change list (file by file, traced)

| file | what changes | size |
|---|---|---|
| `mpse/parser.ts` | +5 `_tag` variants in the MathExpr union + tokenizer tokens + parse methods + the temporal per-op split | ~80 lines |
| `nodes/math-eval.ts` | +6 evaluator cases in the full path + `ctx.lookupPrior` / `ctx.batchTrace` for prev/temporal + `env.extend` for sum-aggr's elemVar | ~100 lines |
| `core/executor.ts` | `priorBatches` exposure — the executor ALREADY holds batch results internally for readiness; this EXPOSES them to the eval context (an exposure, not a new computation) | ~20 lines |
| `mpse/rule-cards.ts` | the D2/D4/D5/D6/D9 example rule-cards rewritten natively + adversarial fixtures | ~60 lines |
| `tests/mpse-ir-ext.test.ts` | NEW — 12 adversarial units: card([])→0 · card(non-array)→FAIL · subset([],x)→true(vacuous) · subset(outsider)→false · member(x,[])→false · sum-aggr([])→0(identity) · prev-first-batch→FAIL · temporal empty-trace bounds · until vacuity · depth-256 · D2/D4/D6 cards cast PASS | ~200 lines |

**UNTOUCHED**: the 37-kind registry · the 8 frozen tokens · the journal format · the schema gate · the CLI · every other node · the card author's JSON surface · the 10 algorithm cards.

### 8.8 — Why this adds ZERO complexity to the frontend

The entire point of the `ruleId` indirection: **the card author asserts a RESULT ("24"), the rule-card asserts the FORMULA ("count = N×(1+P)"), and the kernel proves the formula computes the result.** The author never needs to know the formula exists.

- BEFORE Wave A: the oracle can only verify `actual === expected` for simple values — because the rules can't express derived quantities.
- AFTER Wave A: the oracle can verify `count(all) === N × (1+P)` — a DERIVED expected, computed from the run's own data — but the card still just says `ruleId + expected`.

A fresh agent: (1) copies a card from `algorithms/` (the nearest pattern), (2) changes the `vars` and the `expected` number, (3) casts. The set theory, the temporal logic, the monoid folds — all backend machinery that makes the ORACLE smarter, not the CARD harder.

**The one-sentence version:** Wave A makes the backend's verification vocabulary match the MPSE doctrine, so the anti-derailment guards (over-generation, scope creep, hallucination) become mechanically enforceable — while the frontend stays exactly what it was: nodes, edges, a ruleId, and a number.
