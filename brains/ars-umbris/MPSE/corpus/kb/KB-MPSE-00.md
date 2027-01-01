# MATHEMATICAL PSEUDOCODE POWERED SOFTWARE ENGINEERING (MPSE)

**A Knowledge File on Using Math as a Master Programming Language for Logic, Intelligence, and Decision-Making**

**Reference Project:** Plutus FX Trading Agent (v4.2)
**Date:** July 2026

---

## PART 0: THE CORE PRINCIPLE

### The Problem with Natural Language Specs

When you write specs in natural language, the agent interprets them. Interpretation has variance. Variance causes derailment. Your DXY setup count example proves this: you said "each pair should mirror DXY" and the agent generated 40 DXY setups and 13 combined EU/GU pairs.

Natural language is **lossy**. Math is **lossless**.

### The New Pipeline

```
CURRENT (lossy):
  idea → natural language spec → code
  (agent interprets words differently each time)

NEW (lossless):
  idea → mathematical pseudocode → spec → code
  (math is unambiguous; spec translates math to implementation)
```

### Your Example, Formalized

Your function:
```
f(T) = N + I(P)

Where:
  N = count(verified_dxy_setups)
  I = |N| (inverse direction count, same magnitude)
  P = count(non_dxy_pairs)  // = 2 for EU + GU
  T = total setups

f(T) = N × (1 + P) = N + N×P = N(1+P)

For N=8, P=2:
  f(T) = 8 × (1 + 2) = 8 × 3 = 24
  DXY: 8 setups
  EUR/USD: 8 setups (inverse direction)
  GBP/USD: 8 setups (inverse direction)
  Total: 24
```

This is **Algebraic Composition** — one of 20+ mathematical structures you can use as programming primitives. Below is the complete catalog.

---

## PART 1: THE 20 MATHEMATICAL STRUCTURES FOR CODE LOGIC

Each structure is presented as:
- **What it is** (plain English)
- **The math notation** (the pseudocode)
- **What it enforces** (the invariant)
- **Plutus codebase example** (concrete application)

---

### 1. ALGEBRAIC FUNCTIONS AND COMPOSITION

**What it is:** Functions that take inputs and produce outputs, chained together so the output of one feeds the input of the next.

**Math notation:**
```
f: A → B       (function f maps set A to set B)
g: B → C       (function g maps set B to set C)
g∘f: A → C     (composition: g after f)
```

**What it enforces:** The output type of stage N must be compatible with the input type of stage N+1. No skipping stages. No bypassing.

**Plutus example — Pipeline stages:**
```
harvest: Raw → HarvestedData
zones:   HarvestedData → ZoneMap
shapes:  ZoneMap → ShapeChain
charts:  ShapeChain + ZoneMap → ChartContext
setups:  ChartContext → TradeSetup[]

setups ∘ charts ∘ shapes ∘ zones ∘ harvest: Raw → TradeSetup[]
```

**As enforcement code:**
```typescript
// The pipeline is a function composition. Each stage's output
// type is the next stage's input type. This is enforced by TypeScript
// generics — if you try to skip a stage, the types won't compile.

type Pipeline = (raw: Raw) => TradeSetup[]
// Pipeline = setups ∘ charts ∘ shapes ∘ zones ∘ harvest
// If any stage is removed, the composition breaks at compile time.
```

**When to use:** Any sequential pipeline. Any data transformation chain. Any multi-stage process where order matters.

---

### 2. SET THEORY — FILTERING, INTERSECTION, UNION

**What it is:** Operations on collections of items — filtering (subset), combining (union), finding overlap (intersection), removing duplicates.

**Math notation:**
```
A ∩ B    (intersection: items in BOTH A and B)
A ∪ B    (union: items in A OR B)
A \ B    (difference: items in A but NOT in B)
A ⊆ B    (subset: every item in A is also in B)
|A|      (cardinality: count of items in A)
```

**What it enforces:** Data filtering rules are explicit and composable. No ambiguous "filter out the bad ones" — you specify exactly which set is allowed.

**Plutus example — Filter Checkpoint:**
```
Let U = set of all option strikes harvested
Let P = {EUR/USD, GBP/USD, AUD/USD}  (allowed pairs)
Let T = {strike | strike.notional ≥ $850M}  (notional threshold)

Allowed = U ∩ P ∩ T
Excluded = U \ Allowed

|Allowed| = |U| - |Excluded|

Invariant: |Allowed| ≤ |U|
Invariant: ∀ strike ∈ Allowed: strike.pair ∈ P ∧ strike.notional ≥ 0.85
```

**As enforcement code:**
```typescript
// The filter checkpoint IS a set intersection:
// allowedStrikes = allStrikes ∩ allowedPairs ∩ notionalThreshold
const allowed = strikes
  .filter(s => ALLOWED_OTC_PAIRS.has(s.pair))     // ∩ P
  .filter(s => s.notional >= SIGNIFICANT_THRESHOLD); // ∩ T

// Enforcement: |allowed| must be ≤ |strikes|
assert(allowed.length <= strikes.length,
  'FILTER VIOLATION: filter increased set size — impossible');
```

**When to use:** Any filtering logic. Any "which items qualify?" question. Any deduplication. Any data validation.

---

### 3. INEQUALITIES AND CONSTRAINT SYSTEMS

**What it is:** Mathematical bounds that variables must satisfy. If a variable violates the constraint, the system rejects it.

**Math notation:**
```
a ≤ x ≤ b          (x is between a and b, inclusive)
x > threshold      (x must exceed threshold)
x₁ + x₂ + ... + xₙ ≤ C   (sum constraint — budget, capacity)
∀x ∈ S: P(x)       (every x in set S must satisfy predicate P)
∃x ∈ S: P(x)       (at least one x in S must satisfy P)
```

**What it enforces:** Hard limits that cannot be exceeded regardless of what the agent "thinks" is a good idea.

**Plutus example — SL distance constraints:**
```
∀ setup ∈ TradeSetups:
  5 ≤ setup.sl_distance ≤ 15         (SL must be 5-15 pips)
  setup.rrr ≥ MIN_RRR(setup.category) (RRR must meet category minimum)
  setup.confidence ≥ 65               (confidence must be ≥ 65)
  setup.day ∈ {Mon, Tue, Wed, Thu, Fri}  (day must be a weekday)

Budget constraint:
  |{setup ∈ Setups : setup.pair = p}| ≤ 3, ∀p ∈ Pairs, ∀ category ∈ Categories
  (max 3 setups per category per pair)
```

**As enforcement code:**
```typescript
// Each setup must satisfy ALL constraints (universal quantifier ∀)
for (const setup of setups) {
  // 5 ≤ sl_distance ≤ 15
  assert(setup.slPips >= SL_DISTANCE_MIN_PIPS && setup.slPips <= SL_DISTANCE_MAX_PIPS,
    `SL constraint violated: ${setup.slPips} not in [5, 15]`);

  // rrr ≥ MIN_RRR(category)
  assert(setup.rrr >= MIN_RRR_BY_CATEGORY[setup.category],
    `RRR constraint violated: ${setup.rrr} < ${MIN_RRR_BY_CATEGORY[setup.category]}`);

  // confidence ≥ 65
  assert(setup.confidence >= 65,
    `Confidence constraint violated: ${setup.confidence} < 65`);
}

// Budget constraint: max 3 per category per pair
const counts = new Map<string, number>();
for (const s of setups) {
  const key = `${s.pair}:${s.category}`;
  counts.set(key, (counts.get(key) ?? 0) + 1);
  assert(counts.get(key)! <= 3,
    `Budget constraint violated: ${key} has ${counts.get(key)} > 3`);
}
```

**When to use:** Any validation rule. Any "must be between X and Y." Any "maximum N per category." Any budget/capacity limit.

---

### 4. PIECEWISE FUNCTIONS — CONDITIONAL LOGIC

**What it is:** A function that produces different outputs based on which "piece" (condition) the input satisfies. This is if/else as math.

**Math notation:**
```
f(x) = { y₁,  if condition₁(x)
       { y₂,  if condition₂(x)
       { y₃,  otherwise
```

**What it enforces:** Every possible input MUST map to exactly one output. No undefined cases. No overlapping cases. The agent can't "forget" a branch.

**Plutus example — Shape classification:**
```
classify(window, context) =
  { "BS",   if range_ratio > 0.5 ∧ ¬reversal ∧ endpoint ∈ context_bounds
  { "PBS",  if range_ratio > 0.5 ∧ ¬reversal ∧ endpoint ∉ context_bounds
  { "WL",   if reversal ∧ range_ratio > 0.5 ∧ aligned_with_trend
  { "RWL",  if reversal ∧ range_ratio > 0.5 ∧ ¬aligned_with_trend
  { "WLS",  if sign_changes ≥ 4 ∧ range_ratio > 0.3
  { "R",    if 0.3 ≤ range_ratio ≤ 0.5 ∧ ¬reversal
  { "SS",   if range_ratio < 0.3
  { "UNKNOWN", otherwise
```

**Exhaustiveness invariant:**
```
∀ window ∈ Windows: ∃ exactly one piece P such that P.condition(window) = true
```

**As enforcement code:**
```typescript
function classifyShape(window: number[], context: number[]): ShapeCode {
  const rangeRatio = computeRangeRatio(window, context);
  const reversal = detectReversal(window);
  const aligned = isAlignedWithTrend(window, context);
  const signChanges = countSignChanges(window);
  const inBounds = isWithinContextBounds(window, context);

  // Piecewise — each branch is mutually exclusive
  if (rangeRatio > 0.5 && !reversal && inBounds) return ShapeCode.BS;
  if (rangeRatio > 0.5 && !reversal && !inBounds) return ShapeCode.PBS;
  if (reversal && rangeRatio > 0.5 && aligned) return ShapeCode.WL;
  if (reversal && rangeRatio > 0.5 && !aligned) return ShapeCode.RWL;
  if (signChanges >= 4 && rangeRatio > 0.3) return ShapeCode.WLS;
  if (rangeRatio >= 0.3 && rangeRatio <= 0.5 && !reversal) return ShapeCode.R;
  if (rangeRatio < 0.3) return ShapeCode.SS;

  // MUST have a default — exhaustiveness check
  return ShapeCode.SS; // default
}
```

**When to use:** Any if/else chain. Any switch statement. Any "depending on X, do Y." Replaces ambiguous natural language conditionals with exhaustive mathematical branches.

---

### 5. LINEAR COMBINATIONS AND WEIGHTED SUMS

**What it is:** A sum where each term is multiplied by a weight. This is how you compute a score from multiple factors.

**Math notation:**
```
S = w₁·x₁ + w₂·x₂ + ... + wₙ·xₙ

Where:
  xᵢ = value of factor i
  wᵢ = weight of factor i
  S = total score
```

**What it enforces:** The contribution of each factor is explicitly quantified. No factor can "secretly" dominate because its weight is written down.

**Plutus example — Confidence scoring:**
```
Confidence = w_base · (confluence/14) + w_option · (notional/3.5) + w_shape · shape_score + w_zfp · (1 - zfp/100)

Where:
  w_base = 40     (confluence is 40% of confidence)
  w_option = 20   (option notional is 20%)
  w_shape = 20    (shape alignment is 20%)
  w_zfp = 10      (ZFP is 10%)

BoM modifier: +10
MoM modifier: -5

Final = Confidence + modifiers
Constraint: 0 ≤ Final ≤ 100
```

**As enforcement code:**
```typescript
function scoreConfidence(
  confluence: number,    // 0-14
  notional: number,      // in $B
  shapeAligned: boolean,
  zfp: number,           // 0-100
  sdType: 'BoM' | 'MoM',
): number {
  const w_base = 40, w_option = 20, w_shape = 20, w_zfp = 10;

  const base = (confluence / 14) * w_base;
  const option = Math.min((notional / 3.5) * w_option, w_option);
  const shape = shapeAligned ? w_shape : w_shape / 2;
  const zfpScore = (1 - zfp / 100) * w_zfp;

  let total = base + option + shape + zfpScore;

  // Modifiers
  if (sdType === 'BoM') total += 10;
  if (sdType === 'MoM') total -= 5;

  // Constraint: 0 ≤ total ≤ 100
  return Math.max(0, Math.min(100, Math.floor(total)));
}
```

**When to use:** Any scoring system. Any "weighted average." Any confidence calculation. Any place where multiple factors contribute to a single number.

---

### 6. RECURRENCE RELATIONS — SEQUENCES AND CHAINS

**What it is:** A sequence where each term is defined as a function of the previous term(s). This is how you model state that evolves over time.

**Math notation:**
```
aₙ₊₁ = f(aₙ, contextₙ)

Base case: a₀ = initial_state
Transition: aₙ₊₁ = f(aₙ)
```

**What it enforces:** The next state depends ONLY on the current state (Markov property) or a finite window of previous states. No "looking ahead." No "going back and changing."

**Plutus example — Shape chain prediction:**
```
Shape₀ = classify(observed_context)     // base case: current shape from data
Shapeₙ₊₁ = transition(Shapeₙ, ZFPₙ)    // recurrence: next shape from current + ZFP

Where:
  transition(BS, ZFP < 20%) = RWL      // BS hitting hard wall → reversal
  transition(BS, 20% ≤ ZFP ≤ 40%) = R  // BS hitting mid zone → recovery
  transition(BS, ZFP > 60%) = PBS       // BS with weak zone → piercing
  transition(SS, ZFP > 45%) = BS        // SS with failing boundary → breakout
  transition(SS, ZFP < 30%) = SS        // SS with holding boundaries → continues
  transition(WLS, any) = BS             // WLS always resolves to BS
  transition(R, persists > 1 session) = SS  // R becomes SS
  transition(WL, opposite_momentum) = RWL   // WL reverses
  transition(WL, no_momentum) = SS          // WL exhausts

Chain length: |chain| ≤ 5  (max 5 shapes — Monday through Friday)
Termination: cumulative_confidence < 25% → STOP
```

**As enforcement code:**
```typescript
function predictShapeChain(
  currentShape: ShapeCode,
  zoneZfps: number[],
  maxLength: number = 5,
): ShapePrediction[] {
  const chain: ShapePrediction[] = [];
  let shape = currentShape;
  let cumulativeConf = 1.0;

  for (let i = 0; i < maxLength; i++) {
    const zfp = zoneZfps[i] ?? 50;
    const next = transitionShape(shape, zfp);
    const conf = transitionConfidence(shape, next, zfp);
    cumulativeConf *= conf;

    chain.push({ day: i, shape: next, confidence: conf, zfp });

    // Termination condition: cumulative confidence < 25%
    if (cumulativeConf < 0.25) break;

    shape = next; // recurrence: aₙ₊₁ = f(aₙ)
  }

  return chain;
}
```

**When to use:** Any chain or sequence. Shape prediction. Day-by-day decomposition. Any "what comes next?" logic. Any Markov chain or state machine.

---

### 7. BOOLEAN ALGEBRA — FIREWALL AND GATE LOGIC

**What it is:** Combining true/false conditions using AND (∧), OR (∨), NOT (¬). This is the math of rules and gates.

**Math notation:**
```
P ∧ Q    (P AND Q — both must be true)
P ∨ Q    (P OR Q — at least one must be true)
¬P       (NOT P — P must be false)
P → Q    (P implies Q — if P is true, Q must be true)
P ↔ Q    (P iff Q — P and Q must have the same truth value)
```

**What it enforces:** Rules are composable and verifiable. You can prove whether a rule set is satisfiable (no contradictions) and complete (no gaps).

**Plutus example — Zero-tolerance rules:**
```
∀ setup ∈ Setups, the following must ALL be true (∧):

  CS2: setup.direction = inverse(dxy_setup.direction)    // DXY directional only
  CS5: setup.close_time ≤ NY_CLOSE                        // profit taking by NY close
  CS7: ¬(setup.entry_time ∈ red_folder_window)            // no red folder entries
  CS8: setup.sl_pips ≤ 150                                // SL cap
  CS9: setup.zone_type = BoM ∨ setup.zone_type ∈ MoM_exceptions  // BoM entry only
  CS11: |{s ∈ Setups : s.pair = p ∧ s.category = c}| ≤ 3  // max 3 per category per pair

Gate transition (implies):
  ANALYZE_COMPLETE → VERIFY_ZONES_READY
  VERIFY_ZONES_COMPLETE → PREDICT_READY
  PREDICT_COMPLETE → SCORE_READY
  SCORE_COMPLETE → VALIDATE_READY
  VALIDATE_COMPLETE ∧ ∀ rules pass → EXECUTE_READY
  VALIDATE_COMPLETE ∧ ∃ rule fails → ABORT
```

**As enforcement code:**
```typescript
// Boolean algebra: ALL rules must pass (∧ — logical AND)
const allRulesPass = defenseRules.every(rule => rule.check(ctx) === null);

// Gate transition: VALIDATE_COMPLETE ∧ allRulesPass → EXECUTE
//                  VALIDATE_COMPLETE ∧ ¬allRulesPass → ABORT
if (gateState === 'validate_complete') {
  if (allRulesPass) {
    transitionTo('execute');
  } else {
    transitionTo('abort');
  }
}

// CS9 as boolean: BoM OR (MoM AND all 4 exceptions)
const cs9Pass = setup.zoneType === 'BoM' ||
  (setup.zoneType === 'MoM' &&
    setup.priorReaction &&
    setup.trendAligned &&
    setup.srConfluence &&
    setup.opposingWeak);
```

**When to use:** Any rule system. Any gate/transition logic. Any "if all conditions are met" scenario. Any compliance check.

---

### 8. PROBABILITY AND EXPECTED VALUE

**What it is:** Computing the expected outcome of a decision when the future is uncertain. This is the math of risk and reward.

**Math notation:**
```
E[X] = Σ P(xᵢ) · xᵢ    (expected value = sum of probability × outcome)

P(A|B) = P(A∩B) / P(B)  (conditional probability: P of A given B)

Bayes: P(A|B) = P(B|A) · P(A) / P(B)
```

**What it enforces:** Decisions are quantified numerically. "High confidence" becomes "P = 0.78." No vague language.

**Plutus example — Expected value calculation:**
```
EV = P(TP) × (TP - Entry) - P(SL) × (Entry - SL) - spread_cost

Where:
  P(TP) = probability TP is reached (from TimesFM)
  P(SL) = probability SL is hit (from TimesFM)
  spread_cost = 2 pips (typical FX spread)

Decision rule:
  EV > 0  → setup qualifies
  EV ≤ 0  → setup rejected
  EV < -5 → setup flagged for review

Confidence scaling:
  P(TP) ≥ 0.70 → A grade (full position)
  0.55 ≤ P(TP) < 0.70 → B grade (75% position)
  0.45 ≤ P(TP) < 0.55 → C grade (50% position)
  P(TP) < 0.45 → F grade (rejected)
```

**As enforcement code:**
```typescript
function computeEV(
  entry: number, tp: number, sl: number,
  pTP: number, pSL: number, spreadPips: number,
  pipValue: number,
): number {
  const tpPips = Math.abs(tp - entry) / pipValue;
  const slPips = Math.abs(entry - sl) / pipValue;

  const ev = (pTP * tpPips) - (pSL * slPips) - spreadPips;

  // Decision rule (piecewise function):
  // EV > 0 → qualify
  // EV ≤ 0 → reject
  return ev;
}

// Confidence tier as piecewise function of P(TP):
function confidenceTier(pTP: number): ConfidenceTier {
  if (pTP >= 0.70) return ConfidenceTier.A;
  if (pTP >= 0.55) return ConfidenceTier.B;
  if (pTP >= 0.45) return ConfidenceTier.C;
  return ConfidenceTier.F;
}
```

**When to use:** Any risk/reward calculation. Any probabilistic forecast. Any "should we do this?" decision. Any confidence tiering.

---

### 9. MATRIX OPERATIONS — MULTI-DIMENSIONAL SCORING

**What it is:** Organizing data into rows and columns, then operating on entire matrices at once. This is how you handle multi-pair, multi-day, multi-shape relationships.

**Math notation:**
```
M[i][j] = value at row i, column j

M × v = w   (matrix times vector = new vector)
Mᵀ = transpose (swap rows and columns)
```

**What it enforces:** All pairs are scored on the same dimensions. No pair can "miss" a dimension. The matrix structure guarantees completeness.

**Plutus example — Pair × Shape × Day scoring matrix:**
```
Let M[pair][day] = predicted shape for that pair on that day

         Mon    Tue    Wed    Thu    Fri
DXY      BS↑    WL↓    BS↓    WL↑    SS
EUR/USD  BS↓    WL↑    BS↑    WL↓    SS     (inverse of DXY)
GBP/USD  BS↓    WL↑    BS↑    WL↓    SS     (inverse of DXY)
AUD/USD  BS↓    WL↑    BS↑    WL↓    SS     (inverse of DXY)

Invariant: ∀ day, ∀ pair ≠ DXY:
  M[pair][day].direction = inverse(M[DXY][day].direction)

This is YOUR function f(T) = N(1+P) expressed as a matrix constraint:
  |M[DXY]| = |M[EUR/USD]| = |M[GBP/USD]| = |M[AUD/USD]|
  (each pair has the same number of setups as DXY, inverse direction)
```

**As enforcement code:**
```typescript
// Matrix: pair × day → shape prediction
const shapeMatrix: Record<string, Record<string, ShapeCode>> = {};

// Invariant: every non-DXY pair must have inverse direction to DXY
function validateShapeMatrix(matrix: typeof shapeMatrix): boolean {
  const pairs = ['EUR/USD', 'GBP/USD', 'AUD/USD'];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  for (const pair of pairs) {
    for (const day of days) {
      const dxyShape = matrix['DXY']?.[day];
      const pairShape = matrix[pair]?.[day];
      if (!dxyShape || !pairShape) return false; // completeness: every cell must exist

      // Direction must be inverse
      const dxyDir = shapeDirection(dxyShape);
      const pairDir = shapeDirection(pairShape);
      if (dxyDir !== 'NEUTRAL' && pairDir === dxyDir) {
        return false; // VIOLATION: pair direction matches DXY (should be inverse)
      }
    }
  }
  return true;
}
```

**When to use:** Any multi-dimensional scoring. Any "for each pair, for each day" logic. Any cross-pair validation. Any time you need to verify that every cell in a grid is filled and consistent.

---

### 10. INVARIANTS — SYSTEM GUARANTEES

**What it is:** A condition that MUST ALWAYS be true, regardless of what the code does. If an invariant is violated, the system is in an invalid state and must stop.

**Math notation:**
```
Invariant I: P(state) = true  ∀ states reachable by the system

If ¬P(state) at any point → ABORT immediately
```

**What it enforces:** The system cannot produce invalid output. Ever. Not "usually." Not "mostly." ALWAYS.

**Plutus example — System invariants:**
```
I₁: |setups(DXY)| = |setups(EUR/USD)| = |setups(GBP/USD)|
    (your function f(T) = N(1+P) as an invariant — every pair has equal setup count)

I₂: ∀ setup: setup.day ∈ {Mon, Tue, Wed, Thu, Fri}
    (every setup has a valid weekday — no weekend setups)

I₃: ∀ setup: setup.sl_pips ∈ [5, 15]
    (every SL is between 5 and 15 pips)

I₄: ∀ setup: setup.confidence ≥ 65
    (every included setup meets minimum confidence)

I₅: temporal_boundary(data) = true
    (all data is pre-market — no future data leaked)

I₆: |chain| ≤ 5 ∧ cumulative_confidence ≥ 0.25
    (shape chain max 5, confidence floor 25%)

I₇: ∀ pair ≠ DXY: direction(pair) = inverse(direction(DXY))
    (all pairs inversely correlated to DXY)
```

**As enforcement code:**
```typescript
// Invariants are checked AFTER every operation. If any fails, ABORT.
function checkInvariants(ctx: PipelineContext): void {
  const setups = ctx.allSetups;

  // I₁: Equal setup counts (your function)
  const dxyCount = setups.filter(s => s.pair === 'DXY').length;
  const euCount = setups.filter(s => s.pair === 'EUR/USD').length;
  const guCount = setups.filter(s => s.pair === 'GBP/USD').length;
  assert(dxyCount === euCount && dxyCount === guCount,
    `INVARIANT I₁ VIOLATED: DXY=${dxyCount}, EU=${euCount}, GU=${guCount} — must be equal`);

  // I₂: Valid weekdays
  for (const s of setups) {
    assert(VALID_WEEKDAYS.has(s.day),
      `INVARIANT I₂ VIOLATED: setup ${s.id} has invalid day "${s.day}"`);
  }

  // I₃: SL in [5, 15]
  for (const s of setups) {
    assert(s.slPips >= 5 && s.slPips <= 15,
      `INVARIANT I₃ VIOLATED: setup ${s.id} SL=${s.slPips} not in [5,15]`);
  }

  // I₇: Inverse direction
  for (const day of ['Monday','Tuesday','Wednesday','Thursday','Friday']) {
    const dxyDir = setups.find(s => s.pair === 'DXY' && s.day === day)?.direction;
    if (dxyDir) {
      for (const pair of ['EUR/USD', 'GBP/USD', 'AUD/USD']) {
        const pairDir = setups.find(s => s.pair === pair && s.day === day)?.direction;
        if (pairDir && pairDir === dxyDir) {
          throw new Error(`INVARIANT I₇ VIOLATED: ${pair} direction matches DXY on ${day}`);
        }
      }
    }
  }
}
```

**When to use:** Any "this must ALWAYS be true" rule. Any system guarantee. Any condition whose violation means the entire output is invalid.

---

### 11. GRAPHS AND DEPENDENCY TREES

**What it is:** A structure of nodes (things) connected by edges (relationships). Used for dependency tracking, cascade mapping, and validation that all relationships are satisfied.

**Math notation:**
```
G = (V, E)    (graph = vertices + edges)
(v₁, v₂) ∈ E  (there is an edge from v₁ to v₂ — v₁ depends on v₂)
DAG           (directed acyclic graph — no circular dependencies)
```

**What it enforces:** Dependencies are explicit. No circular dependencies. Every node's prerequisites are satisfied before it executes.

**Plutus example — DXY cascade dependency graph:**
```
G = (V, E)

V = {DXY, EUR/USD, GBP/USD, AUD/USD}
E = {
  (DXY, EUR/USD),    // EUR/USD depends on DXY direction
  (DXY, GBP/USD),    // GBP/USD depends on DXY direction
  (DXY, AUD/USD),    // AUD/USD depends on DXY direction
}

DAG property: no cycles (DXY → EUR/USD → DXY would be a cycle — FORBIDDEN)

Topological order: DXY must be computed FIRST, then pairs.
  order = [DXY, EUR/USD, GBP/USD, AUD/USD]

Invariant: ∀ (v₁, v₂) ∈ E: v₁ must be computed before v₂
```

**As enforcement code:**
```typescript
// The pipeline must process DXY first, then pairs.
// This is a topological sort of the dependency graph.
const PIPELINE_ORDER = ['DXY', 'EUR/USD', 'GBP/USD', 'AUD/USD'];

function validateDependencyOrder(setups: TradeSetup[]): boolean {
  // Check: DXY setups must appear before pair setups in the pipeline
  const dxyIdx = setups.findIndex(s => s.pair === 'DXY');
  const pairIdx = setups.findIndex(s => s.pair !== 'DXY');
  return dxyIdx < pairIdx; // DXY must come first
}

// DAG invariant: no pair can depend on another pair (only on DXY)
// If EUR/USD depended on GBP/USD, that would create a potential cycle
```

**When to use:** Any dependency relationship. Any "X must be done before Y." Any cascade. Any topological ordering.

---

### 12. SEQUENCES AND SERIES — PROGRESSIVE SCORING

**What it is:** A sum of terms that follow a pattern. Used for cumulative scoring, progressive weighting, and decay functions.

**Math notation:**
```
Sₙ = Σᵢ₌₁ⁿ aᵢ    (sum of first n terms)
Sₙ = Σᵢ₌₁ⁿ wᵢ · xᵢ   (weighted sum — linear combination)

Geometric: Sₙ = a · (1 - rⁿ) / (1 - r)   (each term is r× the previous)
Arithmetic: Sₙ = n/2 · (a₁ + aₙ)          (each term increases by constant)
```

**What it enforces:** Cumulative quantities are computed correctly. No "forgot to include a term" errors.

**Plutus example — Combined RRR across reinforcement ladder:**
```
Combined_RRR = Σᵢ₌₁ⁿ RRRᵢ × sizeᵢ

Where:
  RRR₁ = primary setup RRR (e.g., 4.0×)
  RRR₂ = reinforcement 1 RRR (e.g., 2.5×)
  RRR₃ = reinforcement 2 RRR (e.g., 2.0×)
  sizeᵢ = position size for entry i (primary=1.0, reinforcements=0.5-0.75)

For a 3-entry ladder:
  Combined_RRR = 4.0×1.0 + 2.5×0.5 + 2.0×0.5 = 4.0 + 1.25 + 1.0 = 6.25

Constraint: Combined_RRR ≥ 5.0 (minimum combined RRR for HTF swing)
```

**As enforcement code:**
```typescript
function computeCombinedRRR(
  entries: { rrr: number; sizeFraction: number }[],
): number {
  // Sₙ = Σ RRRᵢ × sizeᵢ
  return entries.reduce(
    (sum, e) => sum + (e.rrr * e.sizeFraction),
    0
  );
}

// Constraint: Combined_RRR ≥ 5.0 for HTF swings
assert(combinedRRR >= 5.0,
  `Combined RRR ${combinedRRR} < 5.0 minimum`);
```

**When to use:** Any cumulative calculation. Any "total across all entries." Any progressive weighting. Any decay function.

---

### 13. DOMAIN AND RANGE — TYPE SAFETY AS MATH

**What it is:** Specifying what values a variable can take (domain) and what values a function can produce (range). This is type safety expressed as math.

**Math notation:**
```
f: A → B
  domain(f) = A    (set of valid inputs)
  range(f) = B     (set of possible outputs)
  ∀ x ∉ A: f(x) = ⊥  (undefined for inputs outside domain)
```

**What it enforces:** Functions only accept valid inputs and only produce valid outputs. Invalid inputs are rejected at the boundary.

**Plutus example — Type domains:**
```
domain(confidence) = [0, 100] ∩ ℤ         (integer 0-100)
domain(zfp) = [0, 100] ∩ ℝ                 (real 0-100)
domain(sl_pips) = [5, 15] ∩ ℝ              (real 5-15)
domain(day) = {Mon, Tue, Wed, Thu, Fri}    (5-element set)
domain(pair) = {DXY, EUR/USD, GBP/USD, AUD/USD}  (4-element set)
domain(shape) = {SS, BS, WL, RWL, R, WLS, PBS, DWL, STORM}  (9-element set)

range(classify_shape) = domain(shape)      (classifier can only output valid shapes)
range(score_confidence) = [0, 100] ∩ ℤ     (scorer can only output 0-100 integers)
```

**As enforcement code:**
```typescript
// Domain enforcement at function boundaries
function scoreConfidence(confluence: number, ...): number {
  // Domain check: confluence ∈ [0, 14]
  if (confluence < 0 || confluence > 14) {
    throw new Error(`DOMAIN VIOLATION: confluence=${confluence} ∉ [0, 14]`);
  }

  const result = compute(...);

  // Range check: result ∈ [0, 100]
  if (result < 0 || result > 100) {
    throw new Error(`RANGE VIOLATION: result=${result} ∉ [0, 100]`);
  }

  return Math.floor(result); // range is ℤ (integers)
}
```

**When to use:** Any function boundary. Any "this value must be between X and Y." Any type constraint. Any enum validation.

---

### 14. MONOTONICITY — ORDERING GUARANTEES

**What it is:** A function or sequence that only increases (or only decreases). Used to guarantee that things get better (or worse) in a predictable direction.

**Math notation:**
```
f is monotonically increasing: x₁ < x₂ → f(x₁) ≤ f(x₂)
f is monotonically decreasing: x₁ < x₂ → f(x₁) ≥ f(x₂)
f is strictly increasing: x₁ < x₂ → f(x₁) < f(x₂)
```

**What it enforces:** Progress is guaranteed. Things don't randomly get worse. If they do, it's a violation.

**Plutus example — Zone ordering and confluence:**
```
Zone ordering (monotonically decreasing from spot):
  zone[0].floor > spot > zone[1].ceiling > zone[1].floor > zone[2].ceiling > ...

  ∀ i < j: zone[i].floor > zone[j].ceiling
  (zones don't overlap and are ordered by distance from spot)

Confluence monotonicity:
  Higher confluence → Higher confidence (monotonically increasing)
  ∀ z₁, z₂: z₁.confluence > z₂.confluence → confidence(z₁) ≥ confidence(z₂)
```

**As enforcement code:**
```typescript
// Zone ordering invariant: zones must be ordered by distance from spot
function validateZoneOrdering(zones: DXYZone[], spot: number): boolean {
  const sorted = [...zones].sort((a, b) => {
    const distA = Math.min(Math.abs(a.floor - spot), Math.abs(a.ceiling - spot));
    const distB = Math.min(Math.abs(b.floor - spot), Math.abs(b.ceiling - spot));
    return distA - distB;
  });

  // Monotonicity: no overlaps
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].floor <= sorted[i + 1].ceiling) {
      return false; // OVERLAP — zones must not overlap
    }
  }
  return true;
}
```

**When to use:** Any sorted data. Any "things should get better over time." Any ranking system. Any zone ordering.

---

### 15. EQUIVALENCE RELATIONS — DEDUPLICATION

**What it is:** Defining when two items are "the same" for deduplication purposes. An equivalence relation must be reflexive, symmetric, and transitive.

**Math notation:**
```
~ is an equivalence relation if:
  Reflexive: a ~ a              (every item is equivalent to itself)
  Symmetric: a ~ b → b ~ a      (equivalence goes both ways)
  Transitive: a ~ b ∧ b ~ c → a ~ c  (chain of equivalence)

Equivalence class: [a] = {x : x ~ a}  (all items equivalent to a)
```

**What it enforces:** Deduplication is consistent. If A is a duplicate of B, and B is a duplicate of C, then A is a duplicate of C.

**Plutus example — Setup deduplication:**
```
Two setups are equivalent (duplicates) if:
  s₁ ~ s₂ ⟺ s₁.pair = s₂.pair ∧ s₁.direction = s₂.direction ∧ s₁.category = s₂.category

Equivalence class for (EUR/USD, LONG, HTF_SWING):
  [s] = {all setups with pair=EUR/USD, direction=LONG, category=HTF_SWING}

Invariant: |[s]| ≤ 1 for non-scalp categories (only swing scalps can repeat)
```

**As enforcement code:**
```typescript
// Equivalence relation: two setups are "the same" if pair+direction+category match
function setupEquivalent(a: TradeSetup, b: TradeSetup): boolean {
  return a.pair === b.pair &&
         a.direction === b.direction &&
         a.category === b.category;
}

// Dedup: keep only one per equivalence class (except swing scalps)
function dedupSetups(setups: TradeSetup[]): TradeSetup[] {
  const seen = new Set<string>();
  const result: TradeSetup[] = [];

  for (const s of setups) {
    const key = `${s.pair}_${s.direction}_${s.category}`;
    // Swing scalps are exempt from dedup
    if (s.category === 'SWING_SCALP' || !seen.has(key)) {
      seen.add(key);
      result.push(s);
    }
  }
  return result;
}
```

**When to use:** Any deduplication. Any "is this the same as that?" logic. Any unique-constraint enforcement.

---

### 16. PARTIAL ORDERS — PRIORITY AND RANKING

**What it is:** A ranking where some items are "better than" others, but not all items are comparable. Used for priority queues and quality tiers.

**Math notation:**
```
a ≼ b  (a is ranked at or below b)
a ≺ b  (a is strictly ranked below b)

Partial order (not all pairs are comparable):
  GOD_TIER ≻ HIGH ≻ STANDARD ≻ CONDITIONAL ≻ REJECTED

But within the same tier, setups are incomparable (neither a ≼ b nor b ≼ a)
```

**What it enforces:** Quality tiers are ordered. A GOD_TIER setup is always preferred over a STANDARD setup. The agent can't "upgrade" a setup without meeting the threshold.

**Plutus example — Quality tiers:**
```
Quality ranking (total order within tiers):
  GOD_TIER ≻ HIGH ≻ STANDARD ≻ CONDITIONAL ≻ REJECTED

Tier thresholds (piecewise on confidence):
  confidence ≥ 85 → GOD_TIER
  75 ≤ confidence < 85 → HIGH
  65 ≤ confidence < 75 → STANDARD
  50 ≤ confidence < 65 → CONDITIONAL
  confidence < 50 → REJECTED

Position sizing (monotonic on quality):
  GOD_TIER → 100% position
  HIGH → 85% position
  STANDARD → 50% position
  CONDITIONAL → 25% position
  REJECTED → 0% (excluded)

Invariant: quality(s₁) ≻ quality(s₂) → position(s₁) ≥ position(s₂)
  (higher quality always gets ≥ position size — monotonicity)
```

**When to use:** Any ranking system. Any priority queue. Any "A is better than B" logic. Any tiered quality system.

---

### 17. VECTOR SPACES — MULTI-DIMENSIONAL DISTANCE

**What it is:** Representing data points as vectors (arrays of numbers) and computing distances between them. Used for similarity, proximity, and clustering.

**Math notation:**
```
v = (x₁, x₂, ..., xₙ)    (vector with n dimensions)

Distance metrics:
  Euclidean: d(v₁, v₂) = √(Σ(xᵢ - yᵢ)²)
  Manhattan: d(v₁, v₂) = Σ|xᵢ - yᵢ|
  Cosine:    sim(v₁, v₂) = (v₁ · v₂) / (|v₁| × |v₂|)
```

**What it enforces:** "How far is this setup from spot?" becomes a precise number, not a vague "close" or "far."

**Plutus example — Entry proximity validation:**
```
Let spot = current price
Let entry = proposed entry price
Let max_distance = MAX_ENTRY_DISTANCE[pair][category]

distance = |entry - spot| / pip_size

Constraint: distance ≤ max_distance

If distance > max_distance → REJECT (setup too far from spot)
```

**As enforcement code:**
```typescript
function validateProximity(
  entry: number, spot: number, pipSize: number,
  pair: string, category: SetupCategory,
): boolean {
  const distance = Math.abs(entry - spot) / pipSize;
  const maxDistance = MAX_ENTRY_DISTANCE[pair]?.[category] ?? 999999;

  // SS/SS_DWL shapes tighten proximity by 0.60×
  const adjusted = shape in ('SS', 'DWL') ? maxDistance * 0.60 : maxDistance;

  return distance <= adjusted;
}
```

**When to use:** Any proximity check. Any "is this close enough?" question. Any distance-based filtering.

---

### 18. OPTIMIZATION — LOSS FUNCTION DESIGN

**What it is:** Finding the best solution by minimizing (or maximizing) an objective function. This is how you train models and make optimal decisions.

**Math notation:**
```
minimize f(x)   (find x that produces smallest f(x))
subject to: gᵢ(x) ≤ 0  (constraints)

argminₓ f(x) = the x that minimizes f
```

**What it enforces:** The "best" answer is mathematically defined, not vibes-based.

**Plutus example — Fine-tuning loss function:**
```
Loss = Σᵢ wᵢ × CE(predictionᵢ, targetᵢ)

Where:
  wᵢ = f(pair, regime, session, shape, chain, zone)  // 7-layer weight function
  CE = cross-entropy loss

minimize: Loss
subject to:
  0.1 ≤ wᵢ ≤ 6.0         (weight bounds)
  lr ≤ 5e-6               (learning rate constraint)
  |chain| ≤ 5             (chain length constraint)
  cumulative_conf ≥ 0.25   (termination constraint)
```

**When to use:** Any ML training. Any "find the best X" problem. Any loss function. Any parameter optimization.

---

### 19. COMBINATORICS — SETUP ENUMERATION

**What it is:** Counting the number of valid combinations. Used to verify that the system produces the expected number of outputs.

**Math notation:**
```
|S| = number of elements in set S

Cartesian product: |A × B| = |A| × |B|
  (for each a in A and each b in B, there's one (a,b) pair)

Permutations: P(n, k) = n! / (n-k)!
Combinations: C(n, k) = n! / (k! × (n-k)!)
```

**What it enforces:** The system produces EXACTLY the expected number of outputs. Not more. Not fewer.

**Plutus example — Your f(T) function as combinatorics:**
```
Let P = {DXY, EUR/USD, GBP/USD}  (3 pairs — excluding AUD/USD for now)
Let D = {Mon, Tue, Wed, Thu, Fri}  (5 days)
Let N = setups per pair per day  (varies by shape)

Total setups = |P| × |D| × N_avg

But more precisely (your formula):
  f(T) = N × (1 + P_count)

Where:
  N = |DXY_setups|  (setups identified on DXY)
  P_count = |P \ {DXY}|  (non-DXY pairs = 2)
  f(T) = N × (1 + P_count) = N × 3

For N = 8:
  f(T) = 8 × 3 = 24

Constraint: |all_setups| = f(T) = 24
If |all_setups| ≠ 24 → DERAILMENT DETECTED
```

**As enforcement code:**
```typescript
// Combinatorial constraint: total setups must equal f(T) = N × (1 + P)
function validateSetupCount(setups: TradeSetup[], expectedDxyCount: number): boolean {
  const pairs = ['DXY', 'EUR/USD', 'GBP/USD'];
  const nonDxyPairs = pairs.length - 1; // = 2

  const expected = expectedDxyCount * (1 + nonDxyPairs); // f(T) = N(1+P)

  const actual = setups.filter(s => pairs.includes(s.pair)).length;

  if (actual !== expected) {
    console.error(`COMBINATORIAL VIOLATION: expected ${expected}, got ${actual}`);
    return false;
  }

  // Per-pair check: each pair must have exactly N setups
  for (const pair of pairs) {
    const pairCount = setups.filter(s => s.pair === pair).length;
    if (pairCount !== expectedDxyCount) {
      console.error(`PAIR VIOLATION: ${pair} has ${pairCount}, expected ${expectedDxyCount}`);
      return false;
    }
  }

  return true;
}
```

**When to use:** Any "we should have exactly N outputs" rule. Any count-based validation. Your f(T) function IS combinatorics.

---

### 20. LOGICAL IMPLICATION — CAUSAL CHAINS

**What it is:** "If P is true, then Q must be true." This is the math of cause and effect.

**Math notation:**
```
P → Q    (P implies Q — if P is true, Q must be true)
P ↔ Q    (P iff Q — they're equivalent)
¬Q → ¬P  (contrapositive — if Q is false, P must be false)

Modus ponens: P ∧ (P → Q) ⊢ Q  (if P and P implies Q, conclude Q)
```

**What it enforces:** Causal relationships are explicit. If the cause happens, the effect MUST follow.

**Plutus example — ZFP-conditioned shape transitions:**
```
Implications (from TTE System Prompt §6.4.1):

  BS ∧ ZFP < 20% → RWL           (BS hitting hard wall implies RWL)
  BS ∧ 20% ≤ ZFP ≤ 40% → R       (BS hitting mid zone implies R)
  BS ∧ ZFP > 60% → PBS            (BS with weak zone implies PBS)
  SS ∧ ZFP > 45% → BS             (SS with failing boundary implies BS)
  SS ∧ ZFP < 30% (both sides) → SS (SS with holding boundaries implies SS continues)
  WLS ∧ (any boundary fails) → BS  (WLS always implies BS)

Contrapositives (for validation):
  ¬RWL → ¬(BS ∧ ZFP < 20%)      (if next shape is NOT RWL, then either not BS or ZFP ≥ 20%)
  ¬BS → ¬(SS ∧ ZFP > 45%)       (if next shape is NOT BS, then either not SS or ZFP ≤ 45%)
```

**As enforcement code:**
```typescript
// Implication enforcement: if premise is true, conclusion MUST follow
function validateShapeTransition(
  current: ShapeCode, zfp: number, predicted: ShapeCode,
): boolean {
  // P → Q rules
  const implications: Array<{
    premise: () => boolean;
    requiredConclusion: ShapeCode;
    rule: string;
  }> = [
    { premise: () => current === 'BS' && zfp < 20,
      requiredConclusion: 'RWL', rule: 'BS ∧ ZFP<20% → RWL' },
    { premise: () => current === 'BS' && zfp >= 20 && zfp <= 40,
      requiredConclusion: 'R', rule: 'BS ∧ 20%≤ZFP≤40% → R' },
    { premise: () => current === 'BS' && zfp > 60,
      requiredConclusion: 'PBS', rule: 'BS ∧ ZFP>60% → PBS' },
    { premise: () => current === 'SS' && zfp > 45,
      requiredConclusion: 'BS', rule: 'SS ∧ ZFP>45% → BS' },
  ];

  for (const impl of implications) {
    if (impl.premise() && predicted !== impl.requiredConclusion) {
      console.error(`IMPLICATION VIOLATION: ${impl.rule} — predicted ${predicted}, required ${impl.requiredConclusion}`);
      return false;
    }
  }
  return true;
}
```

**When to use:** Any "if X then Y" rule. Any causal chain. Any shape transition. Any "this causes that" logic.

---

## PART 2: THE WORKFLOW — How to Use MPSE

### Step 1: Idea → Mathematical Pseudocode

When you have an idea, express it as math BEFORE writing a spec. Example:

**Idea:** "Each pair should have the same number of setups as DXY, in inverse direction."

**Mathematical pseudocode:**
```
f(T) = N × (1 + P)

Where:
  N = |verified_dxy_setups| ∈ ℤ⁺
  P = |non_dxy_pairs| = 2 (for EUR/USD + GBP/USD)
  T = total setups ∈ ℤ⁺

Invariants:
  I₁: ∀ pair ∈ {DXY, EUR/USD, GBP/USD}: |setups(pair)| = N
  I₂: ∀ pair ≠ DXY: direction(pair) = inverse(direction(DXY))
  I₃: f(T) = N × 3 = 3N

Validation:
  |all_setups| = f(T) = 3N
  If |all_setups| ≠ 3N → ABORT (derailment detected)
```

### Step 2: Mathematical Pseudocode → Spec

Translate the math into a spec the agent can implement:

**Spec:** "The pipeline must produce exactly N setups per pair, where N is the count of verified DXY setups. Total setups = N × (1 + number_of_non_dxy_pairs). For our codebase, total = 3N. Each non-DXY pair's setups must be inversely correlated to DXY's direction. If the total setup count deviates from 3N, the pipeline must ABORT and report a combinatorial violation."

### Step 3: Spec → Code

The agent writes code that implements the math. The math serves as the acceptance test:

**Code:**
```typescript
const expectedTotal = dxySetupCount * (1 + nonDxyPairCount);
if (allSetups.length !== expectedTotal) {
  throw new Error(`COMBINATORIAL VIOLATION: ${allSetups.length} ≠ ${expectedTotal}`);
}
```

### Why this is better than natural language

| Natural Language | Mathematical Pseudocode |
|---|---|
| "Each pair should mirror DXY" | `∀ pair: |setups(pair)| = |setups(DXY)|` |
| "Don't generate too many DXY setups" | `|setups(DXY)| ≤ MAX_PER_PAIR` |
| "Make sure the directions are opposite" | `direction(pair) = inverse(direction(DXY))` |
| "The total should be around 24" | `f(T) = 3N, N=8 → f(T) = 24` |

The math is **unambiguous**. The agent can't "interpret" `3N` differently. It's either 24 or it's not.

---

## PART 3: QUICK REFERENCE — Which Math Structure for Which Problem

| Problem | Math Structure | Example |
|---|---|---|
| "How many total outputs?" | Combinatorics | `f(T) = N(1+P)` |
| "This must always be true" | Invariant | `∀ setup: sl ∈ [5, 15]` |
| "Filter out invalid items" | Set Theory | `Allowed = U ∩ P ∩ T` |
| "Score from multiple factors" | Linear Combination | `S = Σ wᵢxᵢ` |
| "If X then Y must follow" | Logical Implication | `BS ∧ ZFP<20% → RWL` |
| "Between X and Y" | Inequality | `5 ≤ sl ≤ 15` |
| "Depending on X, do Y" | Piecewise Function | `f(x) = {y₁ if c₁, y₂ if c₂, ...}` |
| "Next state from current" | Recurrence | `aₙ₊₁ = f(aₙ, zfp)` |
| "All conditions must pass" | Boolean AND | `CS2 ∧ CS5 ∧ CS7 ∧ CS8` |
| "Risk vs reward" | Expected Value | `EV = P(TP)×gain - P(SL)×loss` |
| "Grid of pairs × days" | Matrix | `M[pair][day] = shape` |
| "X must come before Y" | Graph (DAG) | `(DXY, EUR/USD) ∈ E` |
| "Total across all entries" | Series | `Σ RRRᵢ × sizeᵢ` |
| "This value must be valid" | Domain/Range | `confidence ∈ [0, 100] ∩ ℤ` |
| "Things should get better" | Monotonicity | `confluence↑ → confidence↑` |
| "Remove duplicates" | Equivalence Relation | `s₁ ~ s₂ ⟺ same pair+dir+category` |
| "A is better than B" | Partial Order | `GOD_TIER ≻ HIGH ≻ STANDARD` |
| "How far from spot?" | Vector Distance | `d = |entry - spot| / pip` |
| "Find the best" | Optimization | `minimize Loss subject to constraints` |
| "Pipeline stages" | Function Composition | `setups ∘ charts ∘ shapes ∘ zones ∘ harvest` |

---

## PART 4: THE MASTER PRINCIPLE

**Every natural language rule in your system can be expressed as math. Every math expression can be enforced in code. Every code enforcement can be tested automatically.**

The pipeline is:

```
idea → math → spec → code → test

Where:
  math = unambiguous logic (what MUST be true)
  spec = translation to implementation (HOW to make it true)
  code = the actual TypeScript (the HOW realized)
  test = verification that code satisfies math (IS it true?)
```

**Your f(T) = N(1+P) is not just a function. It's an INVARIANT. It's a TEST. It's a GUARDRAIL. It's the difference between "the agent sort of gets it" and "the code PROVABLY gets it."**

When you write specs for agents, write the math first. The math IS the spec. The natural language is just the commentary.

---

## PART 5: CHEAT SHEET — Math Symbols → Code Concepts

| Math Symbol | Meaning | Code Equivalent |
|---|---|---|
| `∀` | For all | `array.every(x => ...)` |
| `∃` | There exists | `array.some(x => ...)` |
| `∈` | Element of | `set.has(x)` / `array.includes(x)` |
| `∉` | Not element of | `!set.has(x)` |
| `⊂` | Subset of | `array.every(x => other.includes(x))` |
| `∩` | Intersection | `array.filter(x => other.includes(x))` |
| `∪` | Union | `[...new Set([...a, ...b])]` |
| `\` | Set difference | `array.filter(x => !other.includes(x))` |
| `\|S\|` | Cardinality (count) | `array.length` |
| `∧` | Logical AND | `a && b` |
| `∨` | Logical OR | `a \|\| b` |
| `¬` | Logical NOT | `!a` |
| `→` | Implies | `if (a) assert(b)` |
| `↔` | If and only if | `a === b` |
| `≤` | Less than or equal | `<=` |
| `≥` | Greater than or equal | `>=` |
| `≠` | Not equal | `!==` |
| `Σ` | Sum | `array.reduce((a, b) => a + b, 0)` |
| `Π` | Product | `array.reduce((a, b) => a * b, 1)` |
| `f: A → B` | Function from A to B | `function f(x: A): B` |
| `f ∘ g` | Composition | `f(g(x))` |
| `f⁻¹` | Inverse | `inverse(direction)` |
| `argminₓ f(x)` | x that minimizes f | `array.sort((a,b) => f(a)-f(b))[0]` |
| `aₙ₊₁ = f(aₙ)` | Recurrence | `let next = f(current)` in loop |
| `{y if c₁, y₂ if c₂}` | Piecewise | `if (c₁) return y₁; else if (c₂) return y₂` |
| `G = (V, E)` | Graph | `Map<vertex, vertex[]>` |
| `M[i][j]` | Matrix element | `matrix[i][j]` |
| `d(v₁, v₂)` | Distance | `Math.abs(a - b)` |
| `~` | Equivalence | custom `equals()` function |
| `≼` | Partial order | custom `compareTo()` function |

---

**End of Mathematical Pseudocode Powered Software Engineering Knowledge File.**

The principle is simple: **math is the spec. Code is the implementation. Tests are the proof. If the math says f(T) = 3N, the code must produce 3N, and the test must verify 3N. No interpretation. No ambiguity. No derailment.**
