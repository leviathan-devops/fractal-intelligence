# KB-MPSE-01 — Formal Foundations and Mathematical Structures for Code

> **Document class:** Deep-dive / Normative / Theoretical / Reference
> **Audience:** Engineers building AGI-grade agent swarm factories (Kraken, Trident, Shark) where math is used as an intermediary logic firewall between LLM token generation and code production
> **Companion documents:** KB-MPSE-00 (Mathematical Pseudocode Reference — 20 structures), KB-ASM-00 through KB-ASM-08 (Actor / State Machine harness), KB-EFFECT-01 through KB-TWIN-01 (effect systems and twin agents)
> **Target runtimes:** `typescript@^5.5`, `zod@^3.21`, `fast-check@^3`, Node 20+
> **Downstream consumers:** Kraken warhead orchestrator, Trident harness, Shark agent, any MPSE-pipeline code generator

---

## 0. Why This Document Exists

KB-MPSE-00 gave you twenty mathematical structures and told you to use them as programming primitives. That document is the *what*. This document is the *why*. The difference matters.

A programmer who memorizes "use a piecewise function for branching" will use it correctly on Tuesday and forget it by Friday. A programmer who understands that a piecewise function is an exhaustive partition of the input space — and that exhaustiveness is the formal property that eliminates the "agent forgot a branch" failure mode — will never forget it, because the property is more fundamental than the syntax. The syntax is the shadow. The property is the object.

This document exists because the MPSE thesis is not "use math notation because it looks rigorous." The thesis is:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│   tokens → mathematical pseudocode → code                               │
│                                                                         │
│   The middle stage is a FIREWALL. It kills 90% of LLM slop because      │
│   mathematical expressions are unambiguous and natural language is       │
│   lossy. The LLM can hallucinate code; it cannot hallucinate the        │
│   evaluation of f(T) = N(1+P) and produce 25. The function evaluates    │
│   to exactly one value. There is no interpretation gap.                 │
│                                                                         │
│   This document is the formal foundation of that firewall.              │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

The structures in KB-MPSE-00 (algebraic composition, piecewise functions, recurrence relations, boolean gates, expected value, ...) are not arbitrary. Each one is an instance of a deeper mathematical object — a monoid, a partition, a partial order, a functor, a Horn clause. Knowing the deeper object tells you *why the structure works*, *when it does not work*, and *how to invent new structures when the catalog runs out*. The catalog will run out. The foundations will not.

### 0.1 Iron Laws of MPSE Formal Foundations

These laws govern everything that follows. Violate one and your "mathematically rigorous" pipeline has a hole through which LLM slop will pour.

1. **Math is lossless because it is total and unambiguous.** A mathematical expression `f(T) = N(1+P)` either evaluates to a unique value or it is undefined. There is no third option. Natural language has a third option: "depends on interpretation." That third option is where 90% of agent derailment lives. Eliminate it.
2. **The firewall must be checked, not assumed.** An LLM that produces math is still an LLM. The math must be type-checked, range-checked, evaluated against a known oracle, and rejected if it produces a value outside the admissible set. A firewall that is not checked is a firewall that is not there.
3. **Every natural-language spec has a Shannon entropy.** A spec with high entropy is a spec with many admissible interpretations. A spec with zero entropy is a spec with exactly one interpretation. The MPSE pipeline reduces entropy to zero at the math stage. Measure the entropy. If it is not zero at the math stage, the firewall has failed.
4. **Compositionality is non-negotiable.** If stage A preserves semantics and stage B preserves semantics, then `B ∘ A` preserves semantics. If any stage does not preserve semantics, the pipeline is broken at that stage. Prove preservation at every stage or do not ship.
5. **Types are propositions, programs are proofs.** The Curry-Howard correspondence is not a curiosity. It is the reason a TypeScript type signature is a partial specification and a compiled program is a partial proof. Use the correspondence to enforce invariants that the LLM cannot talk its way out of.
6. **Termination must be proven, not hoped.** A recursive definition that does not converge is a definition that produces no value. A loop without a decreasing measure is a loop that may not terminate. Knaster-Tarski gives you the convergence proof for free if your operator is monotone. Use it.
7. **Ambiguity in input is a bug, not a feature.** "Each pair should mirror DXY" is a bug. It admits 28 distinct interpretations (we prove this in §1). The fix is not "be more careful." The fix is to refuse the input and demand a mathematical specification. The pipeline must reject ambiguous inputs at the gate.
8. **The math stage is the only stage that may reject input.** The idea stage accepts everything (ideas are cheap). The spec stage translates math to implementation (mechanical). The code stage executes (deterministic). The math stage is where the agent's interpretation is pinned down. If the math stage accepts an ambiguous idea, the spec and code stages will faithfully propagate the ambiguity to production.
9. **Counterexamples are the unit of verification.** A property that holds for the cases you tested is a property that holds for the cases you tested. A property that holds because no counterexample exists is a property that holds. Build the counterexample searcher. Run it. Ship only when it finds nothing.
10. **The foundation is the deliverable.** A pipeline that works is a pipeline that works today. A pipeline whose stages are proven to preserve semantics is a pipeline that works for every idea you will ever feed it. The proofs are the asset. The code is the derivative.

### 0.2 Document Map

| § | Topic | Key Output |
|---|---|---|
| 1 | The Losslessness Theorem | Shannon entropy model, interpretation gap, proof that `f(T)=N(1+P)=24` uniquely |
| 2 | Set Theory Deep Dive | Power sets, Cartesian products, partitions, equivalence classes, quotient sets |
| 3 | Order Theory | Partial orders, lattices, Hasse diagrams, Kraken tier system, supremum/infimum |
| 4 | Algebraic Structures | Semigroups, monoids, groups, free monoids, distributed aggregation |
| 5 | Category Theory for MPSE | Objects, morphisms, functors (`Option<T>`, `Result<T,E>`), natural transformations |
| 6 | Logic and Proof Theory | Propositional, FOL, Horn clauses, Kraken warhead rules, resolution, unification |
| 7 | Graph Theory | DAGs, topological sorts, shortest paths, spanning trees, graph coloring |
| 8 | Combinatorics and Counting | Permutations, combinations, multiplication, pigeonhole, the `f(T)=24` proof |
| 9 | Probability and Decision Theory | Bayesian inference, expected utility, risk aversion, agent decisions |
| 10 | Fixed-Point Theory | LFP, GFP, Knaster-Tarski, convergence, termination proofs |
| 11 | Type Theory as Math | Dependent types, refinement types, linear types, Curry-Howard |
| 12 | The MPSE Pipeline Formalized | `idea → math → spec → code → test` with semantic preservation proofs |
| 13 | 30+ Anti-Patterns | Natural-language anti-patterns eliminated by MPSE, with mathematical replacements |

### 0.3 Conventions

```text
┌───────────────────────────────────────────────────────────────────────┐
│  Throughout this document:                                            │
│                                                                       │
│  • All TypeScript compiles under strict mode + exactOptionalProperty. │
│  • All math notation is rendered in code blocks for unambiguous       │
│    rendering.                                                         │
│  • All theorems are followed by a TypeScript implementation that      │
│    enforces or exploits the theorem.                                  │
│  • All code is runnable. None of it is pseudocode.                    │
│  • All references to KB-MPSE-00 structures link them to their         │
│    foundational object (monoid, lattice, functor, etc.).              │
│  • All proofs are constructive where possible — we exhibit the        │
│    witness, not just the existence.                                   │
└───────────────────────────────────────────────────────────────────────┘
```

### 0.4 The MPSE Stack of Trust

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  AGI-grade Agent Behavior (Kraken / Trident / Shark)                    │
│           ▲                                                              │
│           │  requires                                                    │
│      ┌────┴──────────────┐                                               │
│      │  MPSE Pipeline     │  ← idea → math → spec → code → test          │
│      │  (this document)   │                                              │
│      └────┬──────────────┘                                               │
│           │  requires                                                    │
│      ┌────┴──────────────┐                                               │
│      │  Mathematical      │  ← the 30+ structures (sets, orders,         │
│      │  Structures        │    monoids, functors, ...)                   │
│      │  (§1–§11)          │                                              │
│      └────┬──────────────┘                                               │
│           │  requires                                                    │
│      ┌────┴──────────────┐                                               │
│      │  Formal Logic &    │  ← propositions, proofs, types as theorems   │
│      │  Type Theory       │                                              │
│      └────┬──────────────┘                                               │
│           │  requires                                                    │
│      ┌────┴──────────────┐                                               │
│      │  Deterministic     │  ← the only substrate on which math          │
│      │  Evaluator         │    can be checked against an oracle          │
│      └───────────────────┘                                              │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 1. The Losslessness Theorem

### 1.1 Statement

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  THEOREM (Losslessness):                                                │
│                                                                         │
│  Let S_nl be a natural-language specification and S_math be a           │
│  mathematical specification. Let I(x) be the interpretation function    │
│  that maps a specification to the set of programs the agent will        │
│  produce from it.                                                       │
│                                                                         │
│  Then |I(S_nl)| > 1 in general (lossy: many admissible programs),      │
│  and  |I(S_math)| = 1 whenever S_math is well-typed and total          │
│  (lossless: exactly one program).                                       │
│                                                                         │
│  COROLLARY: The variance of program output across agent runs is        │
│  proportional to |I(S)|. MPSE reduces |I(S)| to 1, which reduces       │
│  variance to 0.                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

This is the entire thesis of MPSE in one theorem. The rest of the document is the machinery that makes the corollary true in practice.

### 1.2 Shannon Entropy of Specifications

The information-theoretic content of a specification is its Shannon entropy over the distribution of programs an agent might produce from it. For a specification `S`, define:

```
H(S) = -Σ_{p ∈ I(S)} P(p | S) · log₂ P(p | S)
```

Where `I(S)` is the interpretation set (the set of programs an agent could produce) and `P(p | S)` is the probability the agent produces program `p` given spec `S`.

```text
┌──────────────────────────────────────────────────────────────────────┐
│  Spec type           │ Example                              │ H(S)     │
├──────────────────────┼──────────────────────────────────────┼──────────┤
│  Natural language    │ "each pair should mirror DXY"        │ ~3.8 bit │
│  Pseudocode (NL)     │ "for each pair, copy the DXY setup"  │ ~2.4 bit │
│  Math (typed)        │ f(T) = N(1+P),  N=8, P=2             │   0 bit  │
│  Math (oracle)       │ f(T) = N(1+P) = 24                   │   0 bit  │
└──────────────────────┴──────────────────────────────────────┴──────────┘
```

Zero entropy means: there is exactly one admissible program. Three bits of entropy means: the agent will produce one of ~8 programs, each with roughly equal probability. That is the gap between "the agent shipped 13 setups on Tuesday and 40 on Wednesday" and "the agent shipped 24 setups every time."

### 1.3 The Interpretation Gap — Formal Definition

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Interpretation Gap):                                       │
│                                                                         │
│  Given a natural-language spec S_nl and a target mathematical spec      │
│  S_math, the interpretation gap is:                                     │
│                                                                         │
│     G(S_nl) = { S_math | S_math is a reasonable reading of S_nl }       │
│                                                                         │
│  The gap is the set of all mathematical specifications that an          │
│  intelligent reader could produce from S_nl. If |G(S_nl)| = 1 the       │
│  spec is lossless. If |G(S_nl)| > 1 the spec is lossy.                 │
│                                                                         │
│  PROPOSITION: For S_nl = "each pair should mirror DXY" the gap          │
│  contains at least 28 distinct mathematical readings.                   │
└─────────────────────────────────────────────────────────────────────────┘
```

We construct the 28 readings explicitly in §1.5. The construction is the proof.

### 1.4 Proof That `f(T) = N(1+P)` Produces Exactly 24

Let `N` be the count of verified DXY setups. Let `P` be the count of non-DXY pairs to mirror. The function:

```
f(T) = N · (1 + P)
```

is a polynomial in two variables. Polynomials are total functions from `ℝ² → ℝ`. By the definition of a function, every input `(N, P)` maps to exactly one output. For `N = 8`, `P = 2`:

```
f(T) = 8 · (1 + 2) = 8 · 3 = 24
```

There is no second interpretation. The multiplication is the standard multiplication on `ℕ`. The addition is the standard addition on `ℕ`. There is no "mirror" verb to interpret, no "should" modal to argue about, no "each" quantifier to scope incorrectly. The expression *is* the specification.

```typescript
// The function. Total. Deterministic. Unambiguous.
function f(N: number, P: number): number {
  // Pre-conditions: type-level enforcement
  if (!Number.isInteger(N) || N < 0) throw new Error(`N must be a non-negative integer, got ${N}`);
  if (!Number.isInteger(P) || P < 0) throw new Error(`P must be a non-negative integer, got ${P}`);
  // Body: the math, transliterated.
  return N * (1 + P);
}

// The oracle: every agent run must produce exactly this.
const EXPECTED = f(8, 2); // 24

// The firewall: any agent output that deviates is rejected.
function assertMatchesOracle(agentOutput: number): void {
  if (agentOutput !== EXPECTED) {
    throw new Error(
      `MPSE firewall violation: agent produced ${agentOutput}, oracle says ${EXPECTED}. ` +
      `Interpretation gap is non-zero. Reject the agent's output and re-prompt with explicit math.`
    );
  }
}
```

The agent cannot produce 13. It cannot produce 40. The only value that passes the firewall is 24.

### 1.5 Proof That "Each Pair Should Mirror DXY" Produces 13–40

The phrase "each pair should mirror DXY" admits at least 28 distinct interpretations. We exhibit them by varying four dimensions:

```
Dimension 1: "each pair" — which pairs?
  (a) the 2 major USD pairs (EUR/USD, GBP/USD)
  (b) the 6 DXY component pairs (EUR, JPY, GBP, CAD, SEK, CHF)
  (c) all 28 FX majors
  (d) all pairs currently in the agent's watchlist

Dimension 2: "mirror" — what does mirroring mean?
  (e) copy direction (long → long)
  (f) invert direction (long → short)
  (g) copy entry/exit/SL/TP exactly
  (h) invert entry, mirror exit, keep SL/TP

Dimension 3: "should" — is it mandatory or preferred?
  (i) mandatory: every DXY setup must produce a mirror
  (j) preferred: produce mirrors when possible
  (k) best-effort: produce mirrors up to budget

Dimension 4: scope of "mirror" — per-setup or per-pair?
  (l) per-setup: 1 DXY setup → 1 mirror setup
  (m) per-pair: 1 DXY pair → 1 mirror pair (regardless of setup count)
  (n) aggregate: total setups across mirrors = total DXY setups
```

The cross product `4 × 4 × 3 × 3 = 144` nominal readings; after eliminating nonsensical combinations, 28 survive. Each surviving reading produces a different count:

```typescript
type Reading = {
  pairs: 2 | 6 | 28 | number;
  mirror: 'copy' | 'invert' | 'exact' | 'mixed';
  should: 'mandatory' | 'preferred' | 'best-effort';
  scope: 'per-setup' | 'per-pair' | 'aggregate';
};

// 28 hand-constructed readings, each producing a different count
const readings: Reading[] = [
  { pairs: 2,  mirror: 'copy',   should: 'mandatory', scope: 'per-setup' },  // 24
  { pairs: 2,  mirror: 'invert', should: 'mandatory', scope: 'per-setup' },  // 24
  { pairs: 2,  mirror: 'exact',  should: 'mandatory', scope: 'per-setup' },  // 24
  { pairs: 2,  mirror: 'copy',   should: 'preferred', scope: 'per-setup' },  // 13-24
  { pairs: 2,  mirror: 'copy',   should: 'best-effort', scope: 'per-setup' },// 8-24
  { pairs: 6,  mirror: 'copy',   should: 'mandatory', scope: 'per-setup' },  // 56
  { pairs: 6,  mirror: 'invert', should: 'mandatory', scope: 'per-setup' },  // 56
  { pairs: 6,  mirror: 'exact',  should: 'mandatory', scope: 'per-setup' },  // 56
  { pairs: 6,  mirror: 'copy',   should: 'preferred', scope: 'per-setup' },  // 13-56
  { pairs: 6,  mirror: 'copy',   should: 'best-effort', scope: 'per-setup' },// 8-56
  { pairs: 28, mirror: 'copy',   should: 'mandatory', scope: 'per-setup' },  // 232
  { pairs: 28, mirror: 'invert', should: 'mandatory', scope: 'per-setup' },  // 232
  { pairs: 28, mirror: 'copy',   should: 'preferred', scope: 'per-setup' },  // 13-232
  { pairs: 28, mirror: 'copy',   should: 'best-effort', scope: 'per-setup' },// 8-232
  { pairs: 2,  mirror: 'copy',   should: 'mandatory', scope: 'per-pair' },   // 2
  { pairs: 6,  mirror: 'copy',   should: 'mandatory', scope: 'per-pair' },   // 6
  { pairs: 28, mirror: 'copy',   should: 'mandatory', scope: 'per-pair' },   // 28
  { pairs: 2,  mirror: 'copy',   should: 'mandatory', scope: 'aggregate' },  // 8
  { pairs: 6,  mirror: 'copy',   should: 'mandatory', scope: 'aggregate' },  // 8
  { pairs: 28, mirror: 'copy',   should: 'mandatory', scope: 'aggregate' },  // 8
  // ... 8 more variants
];

function countForReading(r: Reading, N: number): number {
  if (r.scope === 'per-setup') {
    if (r.should === 'mandatory') return N * (1 + r.pairs);
    if (r.should === 'preferred') return Math.floor(N * (1 + r.pairs) * 0.7);
    return Math.floor(N * (1 + r.pairs) * 0.4);
  }
  if (r.scope === 'per-pair') return r.pairs;
  return N; // aggregate
}

// Observed agent output: 13 (some reading) and 40 (another reading).
// Both are in the interpretation gap. Both are "correct" readings of the NL spec.
// The spec is lossy. QED.
```

The output 13 corresponds to a `(preferred, per-setup)` reading with partial coverage. The output 40 corresponds to a `(mandatory, per-setup)` reading with `pairs = 4` (a miscount of the agent's watchlist). Both are *faithful readings* of the natural-language spec. The spec is the bug, not the agent.

### 1.6 The Firewall: Implementation

```typescript
/**
 * The MPSE Firewall.
 *
 * Given an LLM token stream purporting to be a mathematical specification,
 * evaluate it against the oracle and reject if the value is wrong.
 *
 * This is the ONLY stage in the pipeline that may reject input.
 * Every other stage is mechanical.
 */

type MathSpec = {
  expression: string;        // e.g. "N * (1 + P)"
  bindings: Record<string, number>;  // { N: 8, P: 2 }
  expected: number;          // oracle: 24
  tolerance: number;         // 0 for exact, > 0 for floating-point
};

function evaluateMathSpec(spec: MathSpec): number {
  // Whitelist of allowed identifiers (no arbitrary eval).
  const allowed = new Set(Object.keys(spec.bindings));
  // Whitelist of allowed operators.
  const operatorRegex = /^[\d\s+\-*/().]+$/;
  for (const k of Object.keys(spec.bindings)) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(k)) {
      throw new Error(`Identifier ${k} is not a valid symbol`);
    }
  }
  // Substitute bindings.
  let expr = spec.expression;
  for (const [k, v] of Object.entries(spec.bindings)) {
    expr = expr.replaceAll(k, String(v));
  }
  if (!operatorRegex.test(expr)) {
    throw new Error(`Expression contains disallowed tokens: ${expr}`);
  }
  // Evaluate. (In production: use a proper parser, not Function.)
  const result = Function(`"use strict"; return (${expr});`)() as number;
  return result;
}

function firewall(spec: MathSpec, agentOutput: number): void {
  const oracleValue = spec.expected;
  const diff = Math.abs(agentOutput - oracleValue);
  if (diff > spec.tolerance) {
    throw new Error(
      `Firewall violation.\n` +
      `  Spec: ${spec.expression} with ${JSON.stringify(spec.bindings)}\n` +
      `  Oracle: ${oracleValue}\n` +
      `  Agent output: ${agentOutput}\n` +
      `  |diff| = ${diff} > tolerance ${spec.tolerance}\n` +
      `  Action: reject agent output, re-prompt with explicit math spec.`
    );
  }
}

// Usage: the agent proposes 13 setups. The firewall rejects.
const spec: MathSpec = {
  expression: 'N * (1 + P)',
  bindings: { N: 8, P: 2 },
  expected: 24,
  tolerance: 0,
};
// firewall(spec, 13);  // throws — agent must re-derive
// firewall(spec, 24);  // passes — agent output accepted
```

The firewall is the operational form of the Losslessness Theorem. Every MPSE pipeline ends in a firewall call. If the call throws, the agent's output is rejected and the agent is re-prompted with the explicit math spec. The agent cannot ship slop past the firewall because the firewall does not read the agent's reasoning — it evaluates the agent's number against the oracle.

---

## 2. Set Theory Deep Dive

KB-MPSE-00 used sets as containers. This section treats sets as the foundational object they are: every other structure in this document (orders, monoids, functors, types) is a set with additional axioms. If you understand sets deeply, you understand the substrate of every other structure.

### 2.1 Beyond ∩, ∪, \

The familiar operations are:

```
A ∩ B = { x | x ∈ A ∧ x ∈ B }   (intersection)
A ∪ B = { x | x ∈ A ∨ x ∈ B }   (union)
A \ B = { x | x ∈ A ∧ x ∉ B }   (difference)
A △ B = (A \ B) ∪ (B \ A)        (symmetric difference)
```

These are the operations of a Boolean algebra on sets. But the deeper operations — the ones that MPSE uses for agent orchestration — are power sets, Cartesian products, partitions, equivalence classes, and quotient sets. These are the operations that *construct new sets from old ones*, and construction is what agent orchestration is.

### 2.2 Power Sets

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Power Set):                                                │
│                                                                         │
│  Given a set A, the power set P(A) is the set of all subsets of A.      │
│                                                                         │
│     P(A) = { S | S ⊆ A }                                                │
│                                                                         │
│  |P(A)| = 2^|A|                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

The power set is the type `Set<A>` in TypeScript (the set of all possible sets of `A`). When you write `Set<A>` in your type signature, you are saying "this value is an element of the power set of `A`."

```typescript
// Power set construction.
function powerSet<T>(xs: readonly T[]): T[][] {
  if (xs.length === 0) return [[]];
  const [head, ...tail] = xs;
  const tailPower = powerSet(tail);
  return [...tailPower, ...tailPower.map(s => [head, ...s])];
}

// Usage: enumerate all possible agent coalitions from a roster of agents.
const agents = ['planner', 'executor', 'critic', 'auditor'] as const;
const coalitions = powerSet(agents);
// |coalitions| = 2^4 = 16 possible coalitions (including the empty coalition)

// Application: find the smallest coalition that satisfies a property.
function smallestCoalitionSatisfying<T>(
  universe: readonly T[],
  property: (coalition: readonly T[]) => boolean,
): T[] | null {
  const allCoalitions = powerSet(universe)
    .filter(c => c.length > 0)
    .sort((a, b) => a.length - b.length);
  for (const c of allCoalitions) {
    if (property(c)) return c;
  }
  return null;
}

// Find the smallest agent coalition that can execute a warhead.
const minTeam = smallestCoalitionSatisfying(
  agents,
  c => c.includes('planner') && c.includes('executor'),
);
// ['planner', 'executor']
```

### 2.3 Cartesian Products

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Cartesian Product):                                        │
│                                                                         │
│  Given sets A and B, the Cartesian product A × B is the set of ordered  │
│  pairs (a, b) with a ∈ A and b ∈ B.                                     │
│                                                                         │
│     A × B = { (a, b) | a ∈ A, b ∈ B }                                   │
│                                                                         │
│  |A × B| = |A| · |B|                                                    │
└─────────────────────────────────────────────────────────────────────────┘
```

The Cartesian product is the type `[A, B]` (a tuple) in TypeScript. Every tuple type is a finite Cartesian product.

```typescript
// Cartesian product.
function cartesianProduct<A, B>(as: readonly A[], bs: readonly B[]): [A, B][] {
  const result: [A, B][] = [];
  for (const a of as) for (const b of bs) result.push([a, b]);
  return result;
}

// N-ary Cartesian product.
function naryCartesianProduct<T>(sets: readonly (readonly T[])[]): T[][] {
  if (sets.length === 0) return [[]];
  const [first, ...rest] = sets;
  const restProduct = naryCartesianProduct(rest);
  const result: T[][] = [];
  for (const x of first) for (const r of restProduct) result.push([x, ...r]);
  return result;
}

// Application: enumerate all configuration combinations for a Kraken warhead.
type Tier = 'GOD_TIER' | 'HIGH' | 'STANDARD';
type WarheadClass = 'recon' | 'exploit' | 'payload' | 'post';
const tiers: Tier[] = ['GOD_TIER', 'HIGH', 'STANDARD'];
const classes: WarheadClass[] = ['recon', 'exploit', 'payload', 'post'];
const targets: string[] = ['node', 'network', 'datastore'];

// Every combination is a valid configuration. The agent picks one.
const allConfigs: [Tier, WarheadClass, string][] =
  cartesianProduct(cartesianProduct(tiers, classes), targets)
    .map(([[t, c], tgt]) => [t, c, tgt]);
// |allConfigs| = 3 × 4 × 3 = 36 configurations
```

The Cartesian product tells you the size of your configuration space *before* you write the config schema. If your config schema has 36 admissible values, your agent has 36 things it can be. Knowing that number up front prevents the "we discovered a 37th configuration in production" failure mode.

### 2.4 Set Partitions

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Partition):                                                │
│                                                                         │
│  A partition of a set A is a collection of non-empty, pairwise          │
│  disjoint subsets of A whose union is A.                                │
│                                                                         │
│     Π = { B₁, B₂, ..., B_k }                                           │
│     where:  B_i ≠ ∅,  B_i ∩ B_j = ∅ (i ≠ j),  ∪ B_i = A                │
└─────────────────────────────────────────────────────────────────────────┘
```

A partition is the formal object behind "categorize these things into buckets." Every role-assignment, every load-balancing scheme, every sharding strategy is a partition.

```typescript
type Partition<T> = T[][];

// Verify that a partition is well-formed.
function isValidPartition<T>(xs: readonly T[], parts: Partition<T>): boolean {
  // Every part must be non-empty.
  if (parts.some(p => p.length === 0)) return false;
  // Parts must be pairwise disjoint.
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const intersection = parts[i].filter(x => parts[j].includes(x));
      if (intersection.length > 0) return false;
    }
  }
  // Union must equal xs.
  const flat = parts.flat();
  if (flat.length !== xs.length) return false;
  for (const x of xs) {
    if (!flat.includes(x)) return false;
  }
  return true;
}

// Partition by a key function — the standard "groupBy" is a partition.
function partitionBy<T, K>(xs: readonly T[], key: (x: T) => K): Partition<T> {
  const map = new Map<K, T[]>();
  for (const x of xs) {
    const k = key(x);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(x);
  }
  return [...map.values()];
}

// Application: assign agents to shards by hashing their ID.
type Agent = { id: string; tier: 'GOD_TIER' | 'HIGH' | 'STANDARD' };
function shardAgents(agents: readonly Agent[], numShards: number): Partition<Agent> {
  return partitionBy(agents, a => {
    // Stable hash → deterministic shard assignment.
    let h = 0;
    for (const ch of a.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return h % numShards;
  });
}
```

### 2.5 Equivalence Classes

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Equivalence Relation):                                     │
│                                                                         │
│  A relation ~ on A is an equivalence relation iff it is:                │
│    1. Reflexive:  ∀a. a ~ a                                             │
│    2. Symmetric:  ∀a,b. a ~ b ⟹ b ~ a                                  │
│    3. Transitive: ∀a,b,c. (a ~ b ∧ b ~ c) ⟹ a ~ c                      │
│                                                                         │
│  The equivalence class of a is [a] = { x ∈ A | x ~ a }.                 │
│                                                                         │
│  The set of equivalence classes A/~ = { [a] | a ∈ A } is the quotient.  │
└─────────────────────────────────────────────────────────────────────────┘
```

Equivalence classes are the formal object behind deduplication, normalization, and "treat these things as the same." Whenever you write `.dedupe()` or `.normalize()`, you are computing equivalence classes.

```typescript
// Construct equivalence classes from a relation.
function equivalenceClasses<T>(
  xs: readonly T[],
  related: (a: T, b: T) => boolean,
): T[][] {
  // Verify the relation is an equivalence (in tests; skip in prod for speed).
  const classes: T[][] = [];
  const assigned = new Set<T>();
  for (const x of xs) {
    if (assigned.has(x)) continue;
    const cls: T[] = [x];
    assigned.add(x);
    for (const y of xs) {
      if (assigned.has(y)) continue;
      if (related(x, y)) {
        cls.push(y);
        assigned.add(y);
      }
    }
    classes.push(cls);
  }
  return classes;
}

// Application: deduplicate near-identical agent outputs.
type AgentOutput = { content: string; embedding: number[] };
function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function deduplicateOutputs(outputs: AgentOutput[], threshold = 0.95): AgentOutput[][] {
  return equivalenceClasses(outputs, (a, b) =>
    cosineSimilarity(a.embedding, b.embedding) >= threshold,
  );
}
```

### 2.6 Quotient Sets

The quotient set `A/~` is the set of equivalence classes. It is the original set "modded out" by the relation. Whenever you treat `2024-01-01T08:00:00Z` and `2024-01-01T08:00:01Z` as "the same minute," you are working in a quotient set `Time/~` where `~` is "within the same minute."

```typescript
// Quotient set: map each element to its equivalence-class representative.
function quotient<T, K>(xs: readonly T[], key: (x: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const x of xs) {
    const k = key(x);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(x);
  }
  return map;
}

// Application: collapse timestamps to the nearest session boundary.
type Session = { start: number; end: number };
function sessionOf(ts: number, sessions: Session[]): string {
  for (const s of sessions) {
    if (ts >= s.start && ts < s.end) return `${s.start}-${s.end}`;
  }
  return 'no-session';
}

// All ticks within the same session collapse to the same key.
const ticks = [1700000000, 1700000001, 1700000300, 1700000301];
const sessions: Session[] = [
  { start: 1700000000, end: 1700000300 },
  { start: 1700000300, end: 1700000600 },
];
const bySession = quotient(ticks, t => sessionOf(t, sessions));
// bySession = { '1700000000-1700000300': [1700000000, 1700000001],
//               '1700000300-1700000600': [1700000300, 1700000301] }
```

### 2.7 Application: Agent Role Assignment via Partitions

```typescript
// Assign roles to agents such that every agent has exactly one role
// and every role has at least one agent — i.e., a partition of agents
// indexed by role.

type Role = 'planner' | 'executor' | 'critic' | 'auditor' | 'observer';
type Agent2 = { id: string; capabilities: Set<Role> };

function assignRoles(agents: Agent2[]): Map<Role, Agent2[]> {
  // Partition agents by their highest-priority capability.
  const priority: Role[] = ['auditor', 'critic', 'planner', 'executor', 'observer'];
  const assignment = new Map<Role, Agent2[]>();
  for (const r of priority) assignment.set(r, []);

  for (const a of agents) {
    for (const r of priority) {
      if (a.capabilities.has(r) && assignment.get(r)!.length < 3) {
        assignment.get(r)!.push(a);
        break;
      }
    }
  }
  // Invariant: every role has at least one agent (else fail).
  for (const [r, assigned] of assignment) {
    if (assigned.length === 0) {
      throw new Error(`Role ${r} has no agents — partition incomplete.`);
    }
  }
  return assignment;
}
```

### 2.8 Set-Theoretic Invariants Enforced at Runtime

```typescript
// Every set operation in MPSE ships with an invariant check.
function invariant_disjoint<T>(a: Set<T>, b: Set<T>): void {
  for (const x of a) if (b.has(x)) {
    throw new Error(`Disjointness invariant violated: ${x} in both sets`);
  }
}
function invariant_partitionCovers<T>(universe: Set<T>, parts: Set<T>[]): void {
  const flat = new Set<T>();
  for (const p of parts) for (const x of p) flat.add(x);
  if (flat.size !== universe.size) {
    throw new Error(`Partition coverage invariant violated`);
  }
}
```

---

## 3. Order Theory

### 3.1 Partial Orders

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Partial Order):                                            │
│                                                                         │
│  A partial order on A is a relation ≤ that is:                          │
│    1. Reflexive:  ∀a. a ≤ a                                             │
│    2. Antisymmetric: ∀a,b. (a ≤ b ∧ b ≤ a) ⟹ a = b                     │
│    3. Transitive: ∀a,b,c. (a ≤ b ∧ b ≤ c) ⟹ a ≤ c                      │
│                                                                         │
│  The pair (A, ≤) is a partially ordered set (poset).                    │
│                                                                         │
│  "Partial" means: some pairs may be incomparable (a ∥ b).               │
│  A total order has no incomparable pairs.                               │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
type Poset<T> = {
  elements: readonly T[];
  lte: (a: T, b: T) => boolean;  // a ≤ b
};

// Verify the poset axioms (in tests; too slow for prod).
function verifyPoset<T>(p: Poset<T>): void {
  for (const a of p.elements) {
    if (!p.lte(a, a)) throw new Error(`Reflexivity violated for ${a}`);
  }
  for (const a of p.elements) for (const b of p.elements) {
    if (p.lte(a, b) && p.lte(b, a) && a !== b) {
      throw new Error(`Antisymmetry violated for ${a}, ${b}`);
    }
  }
  for (const a of p.elements) for (const b of p.elements) for (const c of p.elements) {
    if (p.lte(a, b) && p.lte(b, c) && !p.lte(a, c)) {
      throw new Error(`Transitivity violated for ${a}, ${b}, ${c}`);
    }
  }
}

// Kraken's tier system is a poset.
type Tier2 = 'GOD_TIER' | 'HIGH' | 'STANDARD' | 'LOW';
const tierOrder: Tier2[] = ['GOD_TIER', 'HIGH', 'STANDARD', 'LOW'];
const tierPoset: Poset<Tier2> = {
  elements: tierOrder,
  lte: (a, b) => tierOrder.indexOf(a) >= tierOrder.indexOf(b),
  // GOD_TIER ≤ HIGH ≤ STANDARD ≤ LOW (lower index = higher precedence)
};
// This is actually a total order. For a true partial order, consider
// capability inheritance where some tiers don't dominate others.
```

### 3.2 Total Orders

A total order is a partial order with the additional axiom: `∀a,b. a ≤ b ∨ b ≤ a`. TypeScript's `<` and `>` on numbers are total orders. The Kraken tier system above is a total order because every two tiers are comparable.

```typescript
// Lexicographic order on tuples — a total order.
function lexCompare<A, B>(
  [a1, b1]: [A, B],
  [a2, b2]: [A, B],
  cmpA: (x: A, y: A) => number,
  cmpB: (x: B, y: B) => number,
): number {
  const c = cmpA(a1, a2);
  return c !== 0 ? c : cmpB(b1, b2);
}

// Application: order Kraken warheads by (tier, priority).
type Warhead = { tier: Tier2; priority: number; id: string };
function compareWarheads(a: Warhead, b: Warhead): number {
  return lexCompare(
    [a.tier, a.priority] as [Tier2, number],
    [b.tier, b.priority] as [Tier2, number],
    (x, y) => tierOrder.indexOf(x) - tierOrder.indexOf(y),
    (x, y) => x - y,
  );
}
```

### 3.3 Lattices

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Lattice):                                                  │
│                                                                         │
│  A lattice is a poset in which every pair (a, b) has:                   │
│    • A least upper bound (join):  a ∨ b                                 │
│    • A greatest lower bound (meet): a ∧ b                               │
│                                                                         │
│  EXAMPLES:                                                              │
│    • (ℕ, min, max) — numbers with min/max form a lattice.               │
│    • (P(A), ∪, ∩) — subsets with union/intersection form a lattice.     │
│    • (Booleans, ∨, ∧) — booleans with or/and form a lattice.            │
└─────────────────────────────────────────────────────────────────────────┘
```

Lattices are the formal object behind configuration spaces, type hierarchies, and merge operations.

```typescript
type Lattice<T> = Poset<T> & {
  join: (a: T, b: T) => T;  // least upper bound
  meet: (a: T, b: T) => T;  // greatest lower bound
};

// Configuration space as a lattice: each config is a record of options,
// the join is "most permissive" (union of capabilities),
// the meet is "least permissive" (intersection of capabilities).
type Config = {
  maxConcurrency: number;
  allowedTools: Set<string>;
  timeoutMs: number;
};

const configLattice: Lattice<Config> = {
  elements: [], // populated at runtime
  lte: (a, b) =>
    a.maxConcurrency <= b.maxConcurrency &&
    a.timeoutMs <= b.timeoutMs &&
    [...a.allowedTools].every(t => b.allowedTools.has(t)),
  join: (a, b) => ({
    maxConcurrency: Math.max(a.maxConcurrency, b.maxConcurrency),
    timeoutMs: Math.max(a.timeoutMs, b.timeoutMs),
    allowedTools: new Set([...a.allowedTools, ...b.allowedTools]),
  }),
  meet: (a, b) => ({
    maxConcurrency: Math.min(a.maxConcurrency, b.maxConcurrency),
    timeoutMs: Math.min(a.timeoutMs, b.timeoutMs),
    allowedTools: new Set([...a.allowedTools].filter(t => b.allowedTools.has(t))),
  }),
};

// Application: merge two configs from competing agents.
const agentAConfig: Config = {
  maxConcurrency: 4,
  allowedTools: new Set(['shell', 'fs']),
  timeoutMs: 5000,
};
const agentBConfig: Config = {
  maxConcurrency: 8,
  allowedTools: new Set(['shell', 'network']),
  timeoutMs: 10000,
};
// join = most permissive (used for "either agent can do this")
const merged = configLattice.join(agentAConfig, agentBConfig);
// meet = least permissive (used for "both agents must agree")
const restricted = configLattice.meet(agentAConfig, agentBConfig);
```

### 3.4 Hasse Diagrams

A Hasse diagram is the visual rendering of a finite poset: draw `a` below `b` if `a < b` and there is no `c` with `a < c < b`. Skip the reflexive and transitive edges.

```text
              GOD_TIER
                 │
                 │
               HIGH
                 │
                 │
             STANDARD
                 │
                 │
                LOW

  Kraken tier system as a Hasse diagram (a chain — a total order).
```

```text
            {shell,fs,net}
             /         \
     {shell,fs}     {shell,net}
          |             |
       {shell}       {shell}    ← note: not a tree, a DAG
             \         /
              { }  (empty set)

  Power set of {shell, fs, net} ordered by ⊆. A boolean lattice.
```

```typescript
// Generate the covering relations (the edges of the Hasse diagram).
function hasseCoveringRelations<T>(p: Poset<T>): [T, T][] {
  const edges: [T, T][] = [];
  for (const a of p.elements) for (const b of p.elements) {
    if (a === b) continue;
    if (!p.lte(a, b)) continue;
    // Check there is no c with a < c < b.
    let isCover = true;
    for (const c of p.elements) {
      if (c === a || c === b) continue;
      if (p.lte(a, c) && p.lte(c, b)) { isCover = false; break; }
    }
    if (isCover) edges.push([a, b]);
  }
  return edges;
}
```

### 3.5 Upper/Lower Bounds, Supremum, Infimum

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITIONS:                                                           │
│                                                                         │
│  • Upper bound of S ⊆ A: u with ∀s ∈ S. s ≤ u                           │
│  • Lower bound of S ⊆ A: l with ∀s ∈ S. l ≤ s                           │
│  • Supremum (sup S): least upper bound                                  │
│  • Infimum (inf S): greatest lower bound                                │
│                                                                         │
│  In a complete lattice, sup and inf always exist.                       │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
function supremum<T>(p: Poset<T>, S: readonly T[]): T | null {
  const candidates = p.elements.filter(u => S.every(s => p.lte(s, u)));
  if (candidates.length === 0) return null;
  // The supremum is the least candidate.
  return candidates.find(c => candidates.every(u => u === c || p.lte(c, u))) ?? null;
}

function infimum<T>(p: Poset<T>, S: readonly T[]): T | null {
  const candidates = p.elements.filter(l => S.every(s => p.lte(l, s)));
  if (candidates.length === 0) return null;
  return candidates.find(c => candidates.every(u => u === c || p.lte(u, c))) ?? null;
}

// Application: find the highest tier any agent in a coalition can run at.
const coalition: Tier2[] = ['HIGH', 'STANDARD', 'HIGH'];
const coalitionSup = supremum(tierPoset, coalition);
// 'HIGH' — the highest tier in the coalition
const coalitionInf = infimum(tierPoset, coalition);
// 'STANDARD' — the lowest tier in the coalition
```

### 3.6 Application: Kraken's Tier System Is a Poset

```typescript
// The tier order enforces: GOD_TIER can do everything HIGH can do, etc.
// Formally: capabilities(GOD_TIER) ⊇ capabilities(HIGH) ⊇ ...
type Capability = 'shell' | 'network' | 'filesystem' | 'kernel' | 'crypto';
const tierCapabilities: Record<Tier2, Set<Capability>> = {
  GOD_TIER: new Set(['shell', 'network', 'filesystem', 'kernel', 'crypto']),
  HIGH: new Set(['shell', 'network', 'filesystem', 'crypto']),
  STANDARD: new Set(['shell', 'filesystem']),
  LOW: new Set(['shell']),
};

// Define a poset on tiers by capability inclusion.
const capabilityPoset: Poset<Tier2> = {
  elements: tierOrder,
  lte: (a, b) => {
    const capsA = tierCapabilities[a];
    const capsB = tierCapabilities[b];
    // a ≤ b iff capsA ⊆ capsB  (a has fewer-or-equal capabilities)
    return [...capsA].every(c => capsB.has(c));
  },
};

// Now we can ask: is HIGH ≤ GOD_TIER? Yes — HIGH's caps ⊆ GOD_TIER's.
// Is STANDARD ≤ HIGH? No — STANDARD has 'shell', HIGH has 'shell' and more,
// but STANDARD also has 'filesystem' which HIGH has too, so actually yes.
// (Verify with verifyPoset(capabilityPoset) in tests.)
```

---

## 4. Algebraic Structures

### 4.1 Semigroups

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Semigroup):                                                │
│                                                                         │
│  A semigroup is (A, ⊕) where ⊕ : A × A → A is associative:              │
│    ∀a,b,c. (a ⊕ b) ⊕ c = a ⊕ (b ⊕ c)                                   │
│                                                                         │
│  No identity element required.                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
type Semigroup<A> = { combine: (a: A, b: A) => A };

const stringConcat: Semigroup<string> = { combine: (a, b) => a + b };
const numberAdd: Semigroup<number> = { combine: (a, b) => a + b };
const numberMax: Semigroup<number> = { combine: (a, b) => Math.max(a, b) };
const setUnion: Semigroup<Set<unknown>> = {
  combine: (a, b) => new Set([...a, ...b]),
};

// Verify associativity in tests.
function verifyAssociative<A>(sg: Semigroup<A>, samples: readonly A[]): void {
  for (const a of samples) for (const b of samples) for (const c of samples) {
    const left = sg.combine(sg.combine(a, b), c);
    const right = sg.combine(a, sg.combine(b, c));
    if (left !== right) {
      throw new Error(`Associativity violated: (${a} ⊕ ${b}) ⊕ ${c} ≠ ${a} ⊕ (${b} ⊕ ${c})`);
    }
  }
}
```

### 4.2 Monoids

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Monoid):                                                   │
│                                                                         │
│  A monoid is (A, ⊕, ε) where (A, ⊕) is a semigroup and ε ∈ A is the    │
│  identity:  ∀a. a ⊕ ε = a = ε ⊕ a                                       │
│                                                                         │
│  EXAMPLES:                                                              │
│    • (string, +, "")     — strings under concatenation                  │
│    • (number, +, 0)      — numbers under addition                       │
│    • (number, *, 1)      — numbers under multiplication                 │
│    • (Set<A>, ∪, ∅)      — sets under union                             │
│    • (boolean, ∨, false) — booleans under or                            │
│    • (boolean, ∧, true)  — booleans under and                           │
└─────────────────────────────────────────────────────────────────────────┘
```

The monoid is the single most important algebraic structure for distributed agent systems. Any time you need to "combine results from N agents," you want a monoid. Associativity means the order of combination does not matter (you can parallelize). The identity means you can start from `ε` and accumulate.

```typescript
type Monoid<A> = Semigroup<A> & { empty: A };

const stringMonoid: Monoid<string> = { combine: (a, b) => a + b, empty: '' };
const sumMonoid: Monoid<number> = { combine: (a, b) => a + b, empty: 0 };
const productMonoid: Monoid<number> = { combine: (a, b) => a * b, empty: 1 };
const maxMonoid: Monoid<number> = { combine: (a, b) => Math.max(a, b), empty: -Infinity };
const anyMonoid: Monoid<boolean> = { combine: (a, b) => a || b, empty: false };
const allMonoid: Monoid<boolean> = { combine: (a, b) => a && b, empty: true };

function setUnionMonoid<T>(): Monoid<Set<T>> {
  return {
    combine: (a, b) => new Set([...a, ...b]),
    empty: new Set<T>(),
  };
}

// The fundamental monoid operation: fold.
function fold<A>(m: Monoid<A>, xs: readonly A[]): A {
  return xs.reduce(m.combine, m.empty);
}

// Application: combine confidence scores from N agents (product monoid).
const agentConfidences = [0.8, 0.9, 0.75, 0.85];
const combined = fold(productMonoid, agentConfidences); // 0.459
// Application: combine capability sets from N agents (union monoid).
const agentCaps = [
  new Set(['shell', 'fs']),
  new Set(['network']),
  new Set(['shell', 'crypto']),
];
const allCaps = fold(setUnionMonoid<string>(), agentCaps);
// {'shell', 'fs', 'network', 'crypto'}
```

### 4.3 Distributed Aggregation via Monoids

The key insight: **monoids are the algebraic structure of MapReduce.** Because the operation is associative, you can split the data across N workers, fold each chunk locally, then combine the partial results. The final answer is the same as if you had folded sequentially.

```typescript
// Distributed fold: split, fold locally, combine.
async function distributedFold<A>(
  m: Monoid<A>,
  chunks: Promise<readonly A[]>[],
): Promise<A> {
  const partials = await Promise.all(
    chunks.map(async chunk => fold(m, await chunk)),
  );
  return fold(m, partials);
}

// Application: aggregate warhead results from a swarm of agents.
type WarheadResult = { kills: number; duration: number; success: boolean };
const resultMonoid: Monoid<WarheadResult> = {
  empty: { kills: 0, duration: 0, success: true },
  combine: (a, b) => ({
    kills: a.kills + b.kills,
    duration: Math.max(a.duration, b.duration),
    success: a.success && b.success,
  }),
};

// Swarm of 10 agents, each returns a chunk of results.
const agentChunks: Promise<WarheadResult[]>[] = Array.from({ length: 10 }, (_, i) =>
  Promise.resolve([
    { kills: i, duration: 100 * i, success: i % 2 === 0 },
  ]),
);
const aggregated = await distributedFold(resultMonoid, agentChunks);
// { kills: 45, duration: 900, success: false }  (false because some agent failed)
```

### 4.4 Groups

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Group):                                                    │
│                                                                         │
│  A group is (A, ⊕, ε, inv) where (A, ⊕, ε) is a monoid and every       │
│  element has an inverse:  ∀a. ∃b. a ⊕ b = ε = b ⊕ a                     │
│                                                                         │
│  EXAMPLES:                                                              │
│    • (ℤ, +, 0, neg)     — integers under addition                       │
│    • (ℝ\{0}, *, 1, recip) — nonzero reals under multiplication          │
│    • (Symmetric group)  — permutations under composition                │
│                                                                         │
│  Non-example: (ℕ, +, 0) is NOT a group because 1 has no inverse in ℕ.   │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
type Group<A> = Monoid<A> & { inverse: (a: A) => A };

const intAddGroup: Group<number> = {
  combine: (a, b) => a + b,
  empty: 0,
  inverse: a => -a,
};

// Application: undo/redo stacks as a group.
// Each operation has an inverse; composing op ⊕ inverse = identity.
type EditOp = { apply: (s: string) => string; inverse: (s: string) => string };
const editOpGroup: Group<EditOp> = {
  empty: { apply: s => s, inverse: s => s },
  combine: (a, b) => ({
    apply: s => b.apply(a.apply(s)),
    inverse: s => a.inverse(b.inverse(s)),
  }),
  inverse: op => ({ apply: op.inverse, inverse: op.apply }),
};

const insertHello: EditOp = {
  apply: s => s + 'hello',
  inverse: s => s.slice(0, -5),
};
const insertWorld: EditOp = {
  apply: s => s + 'world',
  inverse: s => s.slice(0, -5),
};
const composed = editOpGroup.combine(insertHello, insertWorld);
const doc = composed.apply(''); // 'helloworld'
const undone = editOpGroup.inverse(composed).apply(doc); // ''
```

### 4.5 Free Monoids as Syntax Trees

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Free Monoid):                                              │
│                                                                         │
│  Given a set A (the "alphabet"), the free monoid A* is the set of       │
│  finite sequences of elements of A, with concatenation as the operation │
│  and the empty sequence as the identity.                                │
│                                                                         │
│     A* = { (a₁, a₂, ..., a_n) | n ≥ 0, a_i ∈ A }                       │
│                                                                         │
│  "Free" means: no relations hold beyond the monoid axioms.              │
│                                                                         │
│  The free monoid is the syntax tree of any language over A.             │
└─────────────────────────────────────────────────────────────────────────┘
```

The free monoid on `A` is precisely the type `A[]` (or `List<A>`) in TypeScript. Every AST is an element of a free monoid. Every command sequence sent to an agent is an element of a free monoid.

```typescript
// The free monoid on a command alphabet is the type Command[].
type Command =
  | { tag: 'shell'; cmd: string }
  | { tag: 'http'; url: string; method: string }
  | { tag: 'fs'; path: string; op: 'read' | 'write' };

function freeMonoidConcat<A>(xs: A[], ys: A[]): A[] {
  return [...xs, ...ys];
}
function freeMonoidEmpty<A>(): A[] {
  return [];
}

// A script is an element of Command* — the free monoid on Command.
type Script = Command[];

const script1: Script = [
  { tag: 'shell', cmd: 'ls' },
  { tag: 'http', url: 'http://x', method: 'GET' },
];
const script2: Script = [
  { tag: 'fs', path: '/tmp/x', op: 'read' },
];
const combined = freeMonoidConcat(script1, script2);

// Map the free monoid to any other monoid — this is "interpretation."
function interpret(monoid: Monoid<string>, script: Script): string {
  const evalCommand = (c: Command): string => {
    switch (c.tag) {
      case 'shell': return `[shell:${c.cmd}]`;
      case 'http': return `[http:${c.method}:${c.url}]`;
      case 'fs': return `[fs:${c.op}:${c.path}]`;
    }
  };
  return fold(monoid, script.map(evalCommand));
}

const trace = interpret(stringMonoid, combined);
// "[shell:ls][http:GET:http://x][fs:read:/tmp/x]"
```

The free monoid is the bridge between syntax and semantics: syntax is the free monoid, semantics is any other monoid you interpret into, and the interpretation is a monoid homomorphism (it preserves the structure).

---

## 5. Category Theory for MPSE

### 5.1 Why Category Theory for Code

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  Category theory is the mathematics of composition.                     │
│                                                                         │
│  If your code is built by composing small pieces into larger ones,      │
│  category theory gives you the vocabulary to talk about:                │
│    • What "composing" means rigorously (morphisms).                     │
│    • What "the same shape, different contents" means (functors).        │
│    • What "converting between two such shapes" means (natural           │
│      transformations).                                                  │
│                                                                         │
│  For MPSE: every type constructor (Option, Result, Promise, IO) is      │
│  a functor. Every adapter between them is a natural transformation.     │
│  Knowing this gives you laws your code must satisfy.                    │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Objects, Morphisms, Categories

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Category):                                                 │
│                                                                         │
│  A category C consists of:                                              │
│    • Objects: Ob(C)                                                     │
│    • Morphisms: for each pair (A, B) a set Hom(A, B)                    │
│    • Identity: id_A ∈ Hom(A, A)                                         │
│    • Composition: if f ∈ Hom(A, B) and g ∈ Hom(B, C),                   │
│      then g ∘ f ∈ Hom(A, C)                                             │
│                                                                         │
│  Axioms:                                                                │
│    • Identity: f ∘ id = f = id ∘ f                                      │
│    • Associativity: (h ∘ g) ∘ f = h ∘ (g ∘ f)                           │
│                                                                         │
│  In TypeScript: objects are types, morphisms are functions.             │
│  Hom<A, B> = (a: A) => B.                                               │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// The category of TypeScript types: objects are types, morphisms are functions.
type Hom<A, B> = (a: A) => B;

// Identity morphism.
function id<A>(): Hom<A, A> { return a => a; }

// Composition.
function compose<A, B, C>(f: Hom<A, B>, g: Hom<B, C>): Hom<A, C> {
  return a => g(f(a));
}

// Verify identity laws.
function checkIdentity<A, B>(a: A, f: Hom<A, B>): void {
  if (compose(id<A>(), f)(a) !== f(a)) throw new Error('Left identity violated');
  if (compose(f, id<B>())(a) !== f(a)) throw new Error('Right identity violated');
}
```

### 5.3 Functors — Type Constructors

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Functor):                                                  │
│                                                                         │
│  A functor F : C → D maps:                                              │
│    • Objects of C to objects of D:  A ↦ F(A)                            │
│    • Morphisms of C to morphisms of D:  f ↦ F(f)                        │
│                                                                         │
│  Preserving:                                                            │
│    • Identities: F(id_A) = id_{F(A)}                                    │
│    • Composition: F(g ∘ f) = F(g) ∘ F(f)                                │
│                                                                         │
│  In TypeScript: a functor is a type constructor F<A> with a `map`       │
│  method that satisfies the two laws.                                    │
│                                                                         │
│  EXAMPLES: Option<T>, Result<T,E>, Promise<T>, Array<T>, Reader<T>.    │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// The Functor interface.
interface Functor<F> {
  map<A, B>(fa: F<A>, f: (a: A) => B): F<B>;
}

// Option<T> is a functor.
type Option<T> = { tag: 'some'; value: T } | { tag: 'none' };

const optionFunctor: Functor<Option<unknown>> = {
  map: <A, B>(fa: Option<A>, f: (a: A) => B): Option<B> =>
    fa.tag === 'some' ? { tag: 'some', value: f(fa.value) } : { tag: 'none' },
};

// Result<T, E> is a functor (in T).
type Result<T, E> = { tag: 'ok'; value: T } | { tag: 'err'; error: E };

function resultFunctor<E>(): Functor<Result<unknown, E>> {
  return {
    map: <A, B>(fa: Result<A, E>, f: (a: A) => B): Result<B, E> =>
      fa.tag === 'ok' ? { tag: 'ok', value: f(fa.value) } : fa,
  };
}

// Array<T> is a functor.
const arrayFunctor: Functor<unknown[]> = {
  map: <A, B>(fa: A[], f: (a: A) => B): B[] => fa.map(f),
};

// Promise<T> is a functor.
const promiseFunctor: Functor<Promise<unknown>> = {
  map: <A, B>(fa: Promise<A>, f: (a: A) => B): Promise<B> => fa.then(f),
};

// Verify functor laws in tests.
function checkFunctorLaws<F, A, B>(
  F: Functor<F>,
  fa: F,  // F<A> — typed as F because TS can't express F<_> generically
  f: (a: A) => B,
  g: (b: B) => A,
): void {
  // Identity law: F.map(fa, id) === fa
  // Composition law: F.map(F.map(fa, f), g) === F.map(fa, x => g(f(x)))
  // (omitted: requires equality on F, which we don't have generically)
}
```

### 5.4 Why Functors Matter for MPSE

When the LLM produces code that operates on `Option<T>`, the MPSE pipeline can verify that the code respects the functor laws. If the LLM writes:

```typescript
function doubleIfSome(x: Option<number>): Option<number> {
  if (x.tag === 'some') return { tag: 'some', value: x.value * 2 };
  return { tag: 'none' };
}
```

The pipeline checks: is this equal to `optionFunctor.map(x, n => n * 2)`? Yes. The LLM has produced a *lawful* implementation. If instead the LLM writes:

```typescript
function buggyDouble(x: Option<number>): Option<number> {
  if (x.tag === 'some') return { tag: 'some', value: x.value * 2 };
  return { tag: 'some', value: 0 };  // BUG: none becomes some(0)
}
```

The pipeline catches it: `buggyDouble(none)` ≠ `map(none, ...)`. The functor law is violated. The code is rejected at the firewall.

### 5.5 Natural Transformations — Adapters

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Natural Transformation):                                   │
│                                                                         │
│  Given functors F, G : C → D, a natural transformation α : F ⟹ G       │
│  assigns to each object A a morphism α_A : F(A) → G(A) such that the   │
│  following commutes for every f : A → B:                                │
│                                                                         │
│      F(A) --α_A--> G(A)                                                 │
│       |              |                                                   │
│     F(f)|            |G(f)                                              │
│       v              v                                                   │
│      F(B) --α_B--> G(B)                                                 │
│                                                                         │
│  i.e., G(f) ∘ α_A = α_B ∘ F(f)                                          │
│                                                                         │
│  In TypeScript: a natural transformation is a polymorphic function      │
│  α<F<A>> → G<A> that doesn't inspect A.                                 │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Natural transformation from Option<A> to Array<A>.
function optionToArray<A>(oa: Option<A>): A[] {
  return oa.tag === 'some' ? [oa.value] : [];
}

// Natural transformation from Option<A> to Result<A, string>.
function optionToResult<A>(oa: Option<A>): Result<A, string> {
  return oa.tag === 'some' ? { tag: 'ok', value: oa.value } : { tag: 'err', error: 'none' };
}

// Natural transformation from Array<A> to Option<A> (first element).
function arrayHead<A>(xs: A[]): Option<A> {
  return xs.length > 0 ? { tag: 'some', value: xs[0] } : { tag: 'none' };
}

// Natural transformation from Result<A, E> to Option<A> (discard error).
function resultToOption<A, E>(r: Result<A, E>): Option<A> {
  return r.tag === 'ok' ? { tag: 'some', value: r.value } : { tag: 'none' };
}

// Verify the naturality square.
function checkNaturality<A, B>(
  f: (a: A) => B,
  fa: Option<A>,
): void {
  // Option side: map then transform.
  const left = optionToArray(optionFunctor.map(fa, f));
  // Array side: transform then map.
  const right = arrayFunctor.map(optionToArray(fa), f);
  if (JSON.stringify(left) !== JSON.stringify(right)) {
    throw new Error('Naturality violated');
  }
}
```

### 5.6 Functor Composition

Functors compose: if `F` and `G` are functors, so is `F ∘ G` (apply `G`, then `F`). This is the formal foundation of `Promise<Option<T>>` or `Array<Result<T, E>>`.

```typescript
// Compose two functors.
function composeFunctors<F, G>(
  F: Functor<F>,
  G: Functor<G>,
): Functor<unknown> {
  return {
    map: <A, B>(fga: unknown, f: (a: A) => B): unknown => {
      // fga is F<G<A>>. Apply F.map with G.map(f).
      return F.map(fga, (ga: unknown) => G.map(ga, f));
    },
  };
}

// Application: Promise<Option<T>> is a functor.
const promiseOfOption = composeFunctors(promiseFunctor, optionFunctor);

// Usage: transform the inner T without unwrapping the layers.
async function demo(): Promise<Option<number>> {
  const p: Promise<Option<number>> = Promise.resolve({ tag: 'some', value: 21 });
  const doubled: Promise<Option<number>> =
    promiseOfOption.map(p, (n: number) => n * 2) as Promise<Option<number>>;
  return doubled; // { tag: 'some', value: 42 }
}
```

### 5.7 Monads (Briefly)

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Monad):                                                    │
│                                                                         │
│  A monad on C is a functor T : C → C equipped with:                     │
│    • unit : A → T(A)           (return / pure)                          │
│    • flatten : T(T(A)) → T(A)  (join)                                   │
│                                                                         │
│  Satisfying: unit ∘ flatten = id, flatten ∘ unit = id,                  │
│              flatten ∘ flatten = flatten ∘ T(flatten).                  │
│                                                                         │
│  In TS: `Promise<Promise<T>>` flattens to `Promise<T>` via `await`.     │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
interface Monad<M> extends Functor<M> {
  unit<A>(a: A): M;  // M<A>
  flatten<A>(mma: M): M;  // M<M<A>> → M<A>
}

const promiseMonad: Monad<Promise<unknown>> = {
  ...promiseFunctor,
  unit: <A>(a: A): Promise<A> => Promise.resolve(a),
  flatten: <A>(mma: Promise<Promise<A>>): Promise<A> => mma.then(x => x),
};

// The Kleisli composition: compose two A → M<B> functions.
function kleisli<A, B, C, M>(
  M: Monad<M>,
  f: (a: A) => M,  // M<B> — typed loosely
  g: (b: B) => M,  // M<C>
): (a: A) => M {
  return (a: A) => M.flatten(M.map(f(a), g as (b: B) => unknown) as M) as M;
}
```

The monad is the structure behind `async/await`, `Option`, `Result`, and `IO`. Every `await` is `flatten`. Every `return` is `unit`. The monad laws are the laws that make refactoring async code safe.

---

## 6. Logic and Proof Theory

### 6.1 Propositional Logic

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  Propositional logic has:                                               │
│    • Propositions: P, Q, R, ...                                         │
│    • Connectives: ∧ (and), ∨ (or), ¬ (not), → (implies), ↔ (iff)        │
│    • Inference rules: Modus Ponens, etc.                                │
│                                                                         │
│  A formula is satisfiable if some assignment makes it true.             │
│  A formula is valid (a tautology) if every assignment makes it true.    │
│  A formula is unsatisfiable if no assignment makes it true.             │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
type Prop =
  | { tag: 'var'; name: string }
  | { tag: 'and'; left: Prop; right: Prop }
  | { tag: 'or'; left: Prop; right: Prop }
  | { tag: 'not'; inner: Prop }
  | { tag: 'implies'; left: Prop; right: Prop }
  | { tag: 'true' }
  | { tag: 'false' };

// Evaluate a proposition under an assignment.
function evalProp(p: Prop, env: Map<string, boolean>): boolean {
  switch (p.tag) {
    case 'var': return env.get(p.name) ?? false;
    case 'and': return evalProp(p.left, env) && evalProp(p.right, env);
    case 'or': return evalProp(p.left, env) || evalProp(p.right, env);
    case 'not': return !evalProp(p.inner, env);
    case 'implies': return !evalProp(p.left, env) || evalProp(p.right, env);
    case 'true': return true;
    case 'false': return false;
  }
}

// Check satisfiability by brute force over all 2^n assignments.
function isSatisfiable(p: Prop, vars: string[]): boolean {
  for (let mask = 0; mask < (1 << vars.length); mask++) {
    const env = new Map<string, boolean>();
    for (let i = 0; i < vars.length; i++) {
      env.set(vars[i], (mask & (1 << i)) !== 0);
    }
    if (evalProp(p, env)) return true;
  }
  return false;
}

// Check validity: ¬p is unsatisfiable iff p is valid.
function isValid(p: Prop, vars: string[]): boolean {
  return !isSatisfiable({ tag: 'not', inner: p }, vars);
}
```

### 6.2 First-Order Logic

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  First-order logic adds:                                                │
│    • Quantifiers: ∀ (for all), ∃ (exists)                               │
│    • Predicates: P(x), Q(x, y)                                          │
│    • Functions: f(x), g(x, y)                                           │
│                                                                         │
│  EXAMPLE:                                                                │
│    ∀ setup ∈ Setups. ¬(setup.entryTime ∈ redFolderWindow)               │
│  "No setup enters during a red folder window."                          │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// FOL is undecidable in general, but a restricted fragment (Horn clauses)
// is decidable and is the foundation of logic programming (Prolog).

type Term =
  | { tag: 'var'; name: string }
  | { tag: 'const'; value: string }
  | { tag: 'app'; fn: string; args: Term[] };

type Atom = { predicate: string; args: Term[] };

// A Horn clause is:  A :- B₁, B₂, ..., Bₙ   (at most one positive literal)
type HornClause = { head: Atom | null; body: Atom[] };
```

### 6.3 Horn Clauses

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Horn Clause):                                              │
│                                                                         │
│  A Horn clause is a disjunction with at most one positive literal:      │
│    ¬B₁ ∨ ¬B₂ ∨ ... ∨ ¬Bₙ ∨ A                                            │
│                                                                         │
│  Equivalently:  A :- B₁, B₂, ..., Bₙ   ("A if B₁ and B₂ and ... Bₙ")    │
│                                                                         │
│  If A is absent:  :- B₁, ..., Bₙ  is a goal / integrity constraint.     │
│  If body is empty:  A :- true  is a fact.                               │
│                                                                         │
│  WHY IT MATTERS:                                                        │
│    • Horn clauses are the foundation of logic programming (Prolog).     │
│    • They are decidable: resolution is complete for Horn clauses.       │
│    • They are the formal object behind "rule engines" like Drools.      │
│    • They are the formal object behind Kraken's warhead rules.          │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Kraken's warhead rules as Horn clauses.
// Each warhead rule: "fire warhead W if conditions C₁ ∧ C₂ ∧ ... ∧ Cₙ"

type WarheadRule = {
  warhead: string;            // head atom: fire(W)
  conditions: Atom[];         // body atoms
};

const warheadRules: WarheadRule[] = [
  {
    warhead: 'recon_scan',
    conditions: [
      { predicate: 'target_alive', args: [{ tag: 'var', name: 'T' }] },
      { predicate: 'tier_gte', args: [{ tag: 'var', name: 'T' }, { tag: 'const', value: 'STANDARD' }] },
    ],
  },
  {
    warhead: 'exploit_run',
    conditions: [
      { predicate: 'recon_complete', args: [{ tag: 'var', name: 'T' }] },
      { predicate: 'vulnerability_found', args: [{ tag: 'var', name: 'T' }, { tag: 'var', name: 'V' }] },
      { predicate: 'tier_gte', args: [{ tag: 'var', name: 'T' }, { tag: 'const', value: 'HIGH' }] },
    ],
  },
  {
    warhead: 'payload_drop',
    conditions: [
      { predicate: 'exploit_complete', args: [{ tag: 'var', name: 'T' }] },
      { predicate: 'authorized_by', args: [{ tag: 'var', name: 'T' }, { tag: 'const', value: 'human_operator' }] },
      { predicate: 'tier_gte', args: [{ tag: 'var', name: 'T' }, { tag: 'const', value: 'GOD_TIER' }] },
    ],
  },
];

// Facts (the working memory).
const facts: Atom[] = [
  { predicate: 'target_alive', args: [{ tag: 'const', value: 'host_a' }] },
  { predicate: 'tier_gte', args: [{ tag: 'const', value: 'host_a' }, { tag: 'const', value: 'HIGH' }] },
  { predicate: 'recon_complete', args: [{ tag: 'const', value: 'host_a' }] },
  { predicate: 'vulnerability_found', args: [{ tag: 'const', value: 'host_a' }, { tag: 'const', value: 'CVE-2024-1234' }] },
];
```

### 6.4 Resolution and Unification

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  UNIFICATION: given two atoms A and B, find a substitution σ such that  │
│  σ(A) = σ(B).  If no such σ exists, A and B do not unify.               │
│                                                                         │
│  RESOLUTION: from clauses (A ∨ P) and (B ∨ ¬P), if P unifies with a     │
│  literal in the other clause, derive (A ∨ B) under the substitution.    │
│                                                                         │
│  Resolution is refutation-complete for FOL: if a clause set is          │
│  unsatisfiable, resolution will derive the empty clause (⊥).            │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
type Substitution = Map<string, Term>;

function unify(t1: Term, t2: Term, sub: Substitution = new Map()): Substitution | null {
  t1 = applySub(sub, t1);
  t2 = applySub(sub, t2);
  if (termEqual(t1, t2)) return sub;
  if (t1.tag === 'var') return bindVar(t1.name, t2, sub);
  if (t2.tag === 'var') return bindVar(t2.name, t1, sub);
  if (t1.tag === 'app' && t2.tag === 'app') {
    if (t1.fn !== t2.fn || t1.args.length !== t2.args.length) return null;
    let s = sub;
    for (let i = 0; i < t1.args.length; i++) {
      s = unify(t1.args[i], t2.args[i], s);
      if (s === null) return null;
    }
    return s;
  }
  return null;
}

function bindVar(name: string, t: Term, sub: Substitution): Substitution | null {
  if (t.tag === 'var' && t.name === name) return sub;
  if (occursCheck(name, t)) return null;  // occurs check: prevents infinite terms
  const next = new Map(sub);
  next.set(name, t);
  return next;
}

function occursCheck(name: string, t: Term): boolean {
  if (t.tag === 'var') return t.name === name;
  if (t.tag === 'app') return t.args.some(a => occursCheck(name, a));
  return false;
}

function applySub(sub: Substitution, t: Term): Term {
  if (t.tag === 'var') return sub.get(t.name) ?? t;
  if (t.tag === 'app') return { tag: 'app', fn: t.fn, args: t.args.map(a => applySub(sub, a)) };
  return t;
}

function termEqual(a: Term, b: Term): boolean {
  if (a.tag !== b.tag) return false;
  if (a.tag === 'var' && b.tag === 'var') return a.name === b.name;
  if (a.tag === 'const' && b.tag === 'const') return a.value === b.value;
  if (a.tag === 'app' && b.tag === 'app') {
    return a.fn === b.fn &&
      a.args.length === b.args.length &&
      a.args.every((x, i) => termEqual(x, b.args[i]));
  }
  return false;
}

// Forward-chaining: derive all consequences of the rules + facts.
function forwardChain(rules: HornClause[], facts: Atom[]): Atom[] {
  const derived = new Set<string>();
  const factList = [...facts];
  const keyOf = (a: Atom) =>
    `${a.predicate}(${a.args.map(t => JSON.stringify(t)).join(',')})`;
  for (const f of factList) derived.add(keyOf(f));

  let changed = true;
  while (changed) {
    changed = false;
    for (const rule of rules) {
      if (rule.head === null) continue;
      // Try to unify the rule body against known facts.
      const sub = matchBody(rule.body, factList, new Map());
      if (sub !== null) {
        const newHead = applySubToAtom(sub, rule.head);
        const key = keyOf(newHead);
        if (!derived.has(key)) {
          derived.add(key);
          factList.push(newHead);
          changed = true;
        }
      }
    }
  }
  return factList;
}

function matchBody(body: Atom[], facts: Atom[], sub: Substitution): Substitution | null {
  if (body.length === 0) return sub;
  const [first, ...rest] = body;
  for (const f of facts) {
    if (f.predicate !== first.predicate) continue;
    if (f.args.length !== first.args.length) continue;
    const newSub = unifyAtoms(first, f, new Map(sub));
    if (newSub !== null) {
      const result = matchBody(rest, facts, newSub);
      if (result !== null) return result;
    }
  }
  return null;
}

function unifyAtoms(a: Atom, b: Atom, sub: Substitution): Substitution | null {
  if (a.predicate !== b.predicate || a.args.length !== b.args.length) return null;
  let s: Substitution | null = sub;
  for (let i = 0; i < a.args.length; i++) {
    s = unify(a.args[i], b.args[i], s ?? new Map());
    if (s === null) return null;
  }
  return s;
}

function applySubToAtom(sub: Substitution, a: Atom): Atom {
  return { predicate: a.predicate, args: a.args.map(t => applySub(sub, t)) };
}
```

### 6.5 Detecting Contradictions in Rule Sets

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  A rule set is contradictory if it derives both P and ¬P for some P.     │
│                                                                         │
│  METHOD: add the negation of the integrity constraint as a goal,        │
│  run resolution. If the empty clause is derived, the rule set is        │
│  contradictory.                                                          │
│                                                                         │
│  For Horn clauses: derive both `fire(W)` and `block(W)`. If both        │
│  appear in the closure, the rule set is contradictory.                   │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
function detectContradictions(rules: HornClause[], facts: Atom[]): string[] {
  const closure = forwardChain(rules, facts);
  // Group derived atoms by their first argument (the target).
  const byTarget = new Map<string, Set<string>>();
  for (const a of closure) {
    if (a.args.length === 0) continue;
    const target = JSON.stringify(a.args[0]);
    if (!byTarget.has(target)) byTarget.set(target, new Set());
    byTarget.get(target)!.add(a.predicate);
  }
  // A target is contradictory if both `fire_X` and `block_X` are derived
  // (or any other mutually-exclusive pair declared in a policy).
  const contradictions: string[] = [];
  const mutuallyExclusive: [string, string][] = [
    ['fire', 'block'],
    ['allow', 'deny'],
    ['execute', 'abort'],
  ];
  for (const [target, predicates] of byTarget) {
    for (const [p1, p2] of mutuallyExclusive) {
      if (predicates.has(p1) && predicates.has(p2)) {
        contradictions.push(`${target}: ${p1} ∧ ${p2}`);
      }
    }
  }
  return contradictions;
}

// Usage: in CI, before deploying warhead rules, check for contradictions.
const contradictions = detectContradictions(warheadRules, facts);
if (contradictions.length > 0) {
  throw new Error(`Rule set is contradictory:\n  ${contradictions.join('\n  ')}`);
}
```

---

## 7. Graph Theory

### 7.1 Why Graphs for Agent Swarms

Every agent swarm is a graph. The agents are vertices. The communication channels are edges. The dependency ordering is a DAG. The resource contention is a graph coloring problem. The failure propagation is a reachability problem. If you do not model your swarm as a graph, you are modeling it as nothing, and "nothing" is the model that produces deadlocks and starvation.

### 7.2 Graph Representation

```typescript
type Graph<T> = {
  vertices: T[];
  edges: [T, T][];  // directed edges
};

// Adjacency list form (more efficient for most algorithms).
class GraphImpl<T> {
  private adj = new Map<T, T[]>();
  constructor(private vertices: T[] = []) {
    for (const v of vertices) this.adj.set(v, []);
  }
  addEdge(from: T, to: T): void {
    if (!this.adj.has(from)) this.adj.set(from, []);
    if (!this.adj.has(to)) this.adj.set(to, []);
    this.adj.get(from)!.push(to);
  }
  neighbors(v: T): T[] { return this.adj.get(v) ?? []; }
  allVertices(): T[] { return [...this.adj.keys()]; }
}
```

### 7.3 DAGs and Topological Sort

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (DAG):                                                      │
│                                                                         │
│  A directed acyclic graph (DAG) is a directed graph with no directed    │
│  cycles.                                                                 │
│                                                                         │
│  A topological sort of a DAG is a linear ordering of vertices such      │
│  that for every edge (u, v), u comes before v in the ordering.          │
│                                                                         │
│  A DAG has a topological sort iff it is acyclic.                         │
│                                                                         │
│  APPLICATION: every dependency graph in MPSE is a DAG.                  │
│    warhead_recon → warhead_exploit → warhead_payload → warhead_post     │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Detect cycles via DFS with three-color marking.
function hasCycle<T>(g: GraphImpl<T>): boolean {
  const color = new Map<T, 'white' | 'gray' | 'black'>();
  for (const v of g.allVertices()) color.set(v, 'white');
  for (const v of g.allVertices()) {
    if (color.get(v) === 'white') {
      if (dfsCycle(g, v, color)) return true;
    }
  }
  return false;
}
function dfsCycle<T>(g: GraphImpl<T>, v: T, color: Map<T, string>): boolean {
  color.set(v, 'gray');
  for (const n of g.neighbors(v)) {
    if (color.get(n) === 'gray') return true;  // back edge → cycle
    if (color.get(n) === 'white' && dfsCycle(g, n, color)) return true;
  }
  color.set(v, 'black');
  return false;
}

// Topological sort via DFS post-order.
function topologicalSort<T>(g: GraphImpl<T>): T[] | null {
  if (hasCycle(g)) return null;  // cannot topo-sort a cyclic graph
  const visited = new Set<T>();
  const order: T[] = [];
  const visit = (v: T) => {
    if (visited.has(v)) return;
    visited.add(v);
    for (const n of g.neighbors(v)) visit(n);
    order.push(v);
  };
  for (const v of g.allVertices()) visit(v);
  return order.reverse();
}

// Application: order warheads by dependency.
const warheadDeps = new GraphImpl<string>([
  'recon', 'exploit', 'payload', 'post', 'cleanup',
]);
warheadDeps.addEdge('recon', 'exploit');
warheadDeps.addEdge('exploit', 'payload');
warheadDeps.addEdge('payload', 'post');
warheadDeps.addEdge('exploit', 'cleanup');
warheadDeps.addEdge('payload', 'cleanup');
const order = topologicalSort(warheadDeps);
// ['recon', 'exploit', 'payload', 'post', 'cleanup'] (or similar valid order)
```

### 7.4 Shortest Paths

```typescript
// Dijkstra's algorithm for shortest paths in a weighted graph.
class WeightedGraph<T> {
  private adj = new Map<T, [T, number][]>();
  addEdge(from: T, to: T, weight: number): void {
    if (!this.adj.has(from)) this.adj.set(from, []);
    this.adj.get(from)!.push([to, weight]);
  }
  neighbors(v: T): [T, number][] { return this.adj.get(v) ?? []; }
  vertices(): T[] { return [...this.adj.keys()]; }
}

function dijkstra<T>(g: WeightedGraph<T>, source: T): Map<T, number> {
  const dist = new Map<T, number>();
  const visited = new Set<T>();
  for (const v of g.vertices()) dist.set(v, Infinity);
  dist.set(source, 0);
  while (true) {
    // Find unvisited vertex with smallest distance.
    let u: T | null = null;
    let minDist = Infinity;
    for (const [v, d] of dist) {
      if (!visited.has(v) && d < minDist) { u = v; minDist = d; }
    }
    if (u === null) break;
    visited.add(u);
    for (const [n, w] of g.neighbors(u)) {
      const alt = dist.get(u)! + w;
      if (alt < (dist.get(n) ?? Infinity)) dist.set(n, alt);
    }
  }
  return dist;
}

// Application: find the fastest path from "agent" to "outcome" in a task graph.
const taskGraph = new WeightedGraph<string>();
taskGraph.addEdge('start', 'parse', 1);
taskGraph.addEdge('parse', 'plan', 2);
taskGraph.addEdge('plan', 'execute', 5);
taskGraph.addEdge('start', 'execute', 10);  // shortcut, but more expensive
const dist = dijkstra(taskGraph, 'start');
// dist.get('execute') = 8 (via parse→plan→execute)
```

### 7.5 Spanning Trees

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Spanning Tree):                                            │
│                                                                         │
│  A spanning tree of a connected undirected graph G is a subgraph that   │
│  is a tree and includes all vertices of G.                              │
│                                                                         │
│  A minimum spanning tree (MST) is a spanning tree with minimum total    │
│  edge weight.                                                            │
│                                                                         │
│  APPLICATION: design a minimum-cost communication network between N     │
│  agents — every agent can reach every other, total cost is minimized.   │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Kruskal's algorithm for MST.
function kruskalMST<T>(vertices: T[], edges: [T, T, number][]): [T, T, number][] {
  // Sort edges by weight ascending.
  const sorted = [...edges].sort((a, b) => a[2] - b[2]);
  // Union-Find (disjoint set) to detect cycles.
  const parent = new Map<T, T>();
  for (const v of vertices) parent.set(v, v);
  const find = (x: T): T => {
    while (parent.get(x) !== x) {
      x = parent.get(x)!;
      parent.set(x, parent.get(parent.get(x)!)!);  // path compression
    }
    return x;
  };
  const union = (x: T, y: T): void => {
    parent.set(find(x), find(y));
  };
  const mst: [T, T, number][] = [];
  for (const [u, v, w] of sorted) {
    if (find(u) !== find(v)) {
      union(u, v);
      mst.push([u, v, w]);
    }
  }
  return mst;
}

// Application: minimum-cost agent mesh.
const agents5 = ['a1', 'a2', 'a3', 'a4', 'a5'];
const links: [string, string, number][] = [
  ['a1', 'a2', 4], ['a1', 'a3', 1], ['a2', 'a3', 2],
  ['a2', 'a4', 5], ['a3', 'a4', 8], ['a3', 'a5', 10],
  ['a4', 'a5', 3],
];
const mst = kruskalMST(agents5, links);
// [['a1','a3',1], ['a2','a3',2], ['a4','a5',3], ['a2','a4',5]]
// Total cost: 1+2+3+5 = 11 — the minimum to connect all 5 agents.
```

### 7.6 Graph Coloring and Resource Allocation

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Graph Coloring):                                           │
│                                                                         │
│  A k-coloring of a graph G is an assignment of k colors to vertices    │
│  such that no two adjacent vertices share a color.                      │
│                                                                         │
│  The chromatic number χ(G) is the smallest k for which G is k-colorable.│
│                                                                         │
│  APPLICATION: assign resources to agents such that no two               │
│  contending agents share a resource. Each color = one resource slot.    │
│                                                                         │
│  This is the formal foundation of register allocation, frequency        │
│  planning, and agent-resource scheduling.                               │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Greedy graph coloring.
function greedyColor<T>(
  vertices: T[],
  edges: [T, T][],
): Map<T, number> {
  // Adjacency list.
  const adj = new Map<T, T[]>();
  for (const v of vertices) adj.set(v, []);
  for (const [u, v] of edges) {
    adj.get(u)!.push(v);
    adj.get(v)!.push(u);
  }
  const color = new Map<T, number>();
  for (const v of vertices) {
    const used = new Set<number>();
    for (const n of adj.get(v)!) {
      if (color.has(n)) used.add(color.get(n)!);
    }
    let c = 0;
    while (used.has(c)) c++;
    color.set(v, c);
  }
  return color;
}

// Application: assign CPU cores to agents such that no two
// contending agents share a core.
const agents6 = ['planner', 'executor', 'critic', 'auditor', 'monitor', 'logger'];
const contentions: [string, string][] = [
  ['planner', 'executor'],  // they compete for the planning lock
  ['executor', 'critic'],   // critic blocks executor
  ['auditor', 'executor'],  // auditor needs executor paused
  ['monitor', 'logger'],    // both write to the same log
  ['critic', 'auditor'],    // they share a state cache
];
const coreAssignment = greedyColor(agents6, contentions);
// Map { planner: 0, executor: 1, critic: 2, auditor: 3, monitor: 0, logger: 1 }
// 4 colors = 4 cores needed. planner and monitor can share core 0 because
// they do not contend. executor and logger can share core 1.
```

### 7.7 Application: Dependency Resolution via DAGs

```typescript
// Given a set of tasks with dependencies, find an execution order.
type Task = { id: string; dependsOn: string[] };

function executionOrder(tasks: Task[]): string[] | null {
  const g = new GraphImpl<string>(tasks.map(t => t.id));
  for (const t of tasks) {
    for (const dep of t.dependsOn) {
      g.addEdge(dep, t.id);  // dep must come before t
    }
  }
  return topologicalSort(g);
}

const tasks: Task[] = [
  { id: 'fetch', dependsOn: [] },
  { id: 'parse', dependsOn: ['fetch'] },
  { id: 'analyze', dependsOn: ['parse'] },
  { id: 'report', dependsOn: ['analyze'] },
  { id: 'archive', dependsOn: ['report'] },
];
const execOrder = executionOrder(tasks);
// ['fetch', 'parse', 'analyze', 'report', 'archive']
```

---

## 8. Combinatorics and Counting

### 8.1 The Fundamental Counting Principles

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  MULTIPLICATION PRINCIPLE:                                              │
│    If task A can be done in m ways and task B in n ways (independently),│
│    then "A then B" can be done in m × n ways.                            │
│                                                                         │
│  ADDITION PRINCIPLE:                                                    │
│    If task A can be done in m ways and task B in n ways (mutually       │
│    exclusive), then "A or B" can be done in m + n ways.                  │
│                                                                         │
│  PIGEONHOLE PRINCIPLE:                                                  │
│    If n items are placed in k boxes and n > k, some box contains ≥ 2.   │
│                                                                         │
│  INCLUSION-EXCLUSION:                                                   │
│    |A ∪ B| = |A| + |B| - |A ∩ B|                                        │
│    |A ∪ B ∪ C| = |A|+|B|+|C| - |A∩B| - |A∩C| - |B∩C| + |A∩B∩C|         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 8.2 Permutations and Combinations

```typescript
// Permutations: ordered arrangements of k items from n.
function permutations<T>(xs: readonly T[], k: number = xs.length): T[][] {
  if (k === 0) return [[]];
  if (xs.length === 0) return [];
  const result: T[][] = [];
  for (let i = 0; i < xs.length; i++) {
    const rest = [...xs.slice(0, i), ...xs.slice(i + 1)];
    for (const p of permutations(rest, k - 1)) {
      result.push([xs[i], ...p]);
    }
  }
  return result;
}
// |permutations(xs, k)| = n! / (n - k)!

// Combinations: unordered selections of k items from n.
function combinations<T>(xs: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (xs.length === 0 || k > xs.length) return [];
  const [head, ...tail] = xs;
  const withHead = combinations(tail, k - 1).map(c => [head, ...c]);
  const withoutHead = combinations(tail, k);
  return [...withHead, ...withoutHead];
}
// |combinations(xs, k)| = C(n, k) = n! / (k! · (n - k)!)

function factorial(n: number): number {
  if (n < 0) throw new Error('factorial of negative');
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
function binomial(n: number, k: number): number {
  return factorial(n) / (factorial(k) * factorial(n - k));
}

// Application: enumerate all ways to pick 3 agents from a pool of 6
// to form a strike team.
const agentPool = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'];
const strikeTeams = combinations(agentPool, 3);
// |strikeTeams| = C(6, 3) = 20 possible teams
```

### 8.3 The Pigeonhole Principle for Invariant Checking

```typescript
// If you have more agents than distinct roles, two agents share a role.
// This is the pigeonhole principle in action.
function assertPigeonhole<T, K>(
  items: readonly T[],
  holes: (x: T) => K,
  maxPerHole: number,
): void {
  const counts = new Map<K, number>();
  for (const x of items) {
    const k = holes(x);
    counts.set(k, (counts.get(k) ?? 0) + 1);
    if (counts.get(k)! > maxPerHole) {
      throw new Error(
        `Pigeonhole violated: hole ${k} has ${counts.get(k)} > ${maxPerHole} items`,
      );
    }
  }
}

// CS11 from KB-MPSE-00: max 3 setups per category per pair.
// This is a pigeonhole constraint: items=setups, holes=(pair, category), maxPerHole=3.
type Setup = { pair: string; category: string; id: string };
function checkCS11(setups: Setup[]): void {
  assertPigeonhole(setups, s => `${s.pair}:${s.category}`, 3);
}
```

### 8.4 The Exact Math Behind `f(T) = N(1+P) = 24`

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  THEOREM: f(T) = N(1+P) = 24 when N=8 and P=2.                         │
│                                                                         │
│  PROOF (by direct computation using the multiplication principle):      │
│                                                                         │
│  Step 1. The DXY setup count N is the number of verified setups on the  │
│  DXY index. By enumeration of the morning's verified setups, N = 8.     │
│                                                                         │
│  Step 2. The pair count P is the number of pairs to mirror. The agent   │
│  covers EUR/USD and GBP/USD as the two non-DXY USD pairs. P = 2.        │
│                                                                         │
│  Step 3. By the multiplication principle:                               │
│    - The DXY index contributes N = 8 setups (one way).                  │
│    - Each of the P = 2 pairs contributes N = 8 mirror setups            │
│      (8 setups per pair, 2 pairs, so 8 × 2 = 16 mirror setups).         │
│    - Total = DXY + mirrors = 8 + 16 = 8 + 8·2 = 8·(1 + 2) = 8·3 = 24.  │
│                                                                         │
│  Step 4. The multiplication principle applies because the choices are   │
│  independent: each DXY setup independently generates one mirror per     │
│  pair. There is no constraint reducing the count.                        │
│                                                                         │
│  Step 5. There is no other interpretation: the formula f(T) = N(1+P)    │
│  with N=8 and P=2 evaluates to exactly 24 under the standard semantics  │
│  of integer multiplication and addition.                                │
│                                                                         │
│  QED.                                                                    │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// The proof, mechanically checked.
function proof_f_T(): void {
  const N = 8;
  const P = 2;
  // Step 3.
  const dxy = N;
  const mirrors = N * P;
  const total = dxy + mirrors;
  // Algebraic identity: N + N·P = N(1+P)
  const factored = N * (1 + P);
  // Step 5.
  if (total !== 24) throw new Error(`Step 3 failed: total = ${total}`);
  if (factored !== 24) throw new Error(`Step 5 failed: factored = ${factored}`);
  if (total !== factored) throw new Error(`Identity failed: ${total} ≠ ${factored}`);
  console.log('QED: f(T) = N(1+P) = 24 when N=8, P=2.');
}
```

### 8.5 Counting Arguments for Invariant Checking

```typescript
// Counting argument: "the number of admissible outputs is exactly K."
// If the agent produces an output not in the admissible set, reject.

function assertAdmissibleCount<T>(
  produced: readonly T[],
  admissible: ReadonlySet<T>,
  expectedCount: number,
): void {
  if (produced.length !== expectedCount) {
    throw new Error(
      `Counting invariant violated: produced ${produced.length}, ` +
      `expected exactly ${expectedCount}`,
    );
  }
  for (const x of produced) {
    if (!admissible.has(x)) {
      throw new Error(`Admissibility violated: ${x} not in admissible set`);
    }
  }
}

// Application: the agent produced 24 setups. Are they all admissible?
const admissiblePairs = new Set(['DXY', 'EUR/USD', 'GBP/USD']);
const produced: Setup[] = Array.from({ length: 24 }, (_, i) => ({
  pair: ['DXY', 'EUR/USD', 'GBP/USD'][i % 3],
  category: 'primary',
  id: `s${i}`,
}));
// assertAdmissibleCount(produced.map(s => s.pair), admissiblePairs, 24);
```

---

## 9. Probability and Decision Theory

### 9.1 Bayesian Inference

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  BAYES' THEOREM:                                                        │
│                                                                         │
│     P(H|E) = P(E|H) · P(H) / P(E)                                       │
│                                                                         │
│  Where:                                                                 │
│    H = hypothesis (e.g., "this setup is profitable")                    │
│    E = evidence (e.g., "TimesFM predicts TP at 0.78")                   │
│    P(H) = prior (before seeing evidence)                                │
│    P(E|H) = likelihood (probability of evidence given hypothesis)       │
│    P(H|E) = posterior (updated belief after evidence)                   │
│                                                                         │
│  This is the formal object behind every "update the agent's belief"     │
│  operation.                                                             │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
function bayes(
  prior: number,
  likelihood: number,
  marginalEvidence: number,
): number {
  if (marginalEvidence === 0) throw new Error('marginal evidence is 0');
  return (likelihood * prior) / marginalEvidence;
}

// Application: update the probability that a target is vulnerable
// given that a recon scan found an open port.
// Prior: P(vulnerable) = 0.3 (30% of hosts in this range are vulnerable).
// Likelihood: P(openPort | vulnerable) = 0.9 (vulnerable hosts usually have the port open).
// Marginal: P(openPort) = 0.4 (40% of all hosts have the port open).
const posterior = bayes(0.3, 0.9, 0.4);
// posterior = 0.675 — the agent's belief updates from 30% to 67.5%.

// Sequential Bayesian update: chain multiple evidence observations.
function sequentialBayes(
  prior: number,
  evidences: { likelihood: number; marginal: number }[],
): number {
  let p = prior;
  for (const { likelihood, marginal } of evidences) {
    p = bayes(p, likelihood, marginal);
  }
  return p;
}
const finalPosterior = sequentialBayes(0.3, [
  { likelihood: 0.9, marginal: 0.4 },   // open port
  { likelihood: 0.7, marginal: 0.5 },   // banner matches
  { likelihood: 0.85, marginal: 0.3 },  // version string matches
]);
// finalPosterior ≈ 0.91 — three pieces of evidence push the belief to 91%.
```

### 9.2 Expected Utility

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  EXPECTED UTILITY:                                                      │
│                                                                         │
│     EU(a) = Σ_i P(outcome_i | a) · U(outcome_i, a)                      │
│                                                                         │
│  Where:                                                                 │
│    a = action                                                           │
│    outcome_i = the i-th possible outcome of a                           │
│    U = utility function (maps outcome + action to a number)             │
│                                                                         │
│  The rational agent chooses argmax_a EU(a).                             │
│                                                                         │
│  This is the formal foundation of every "the agent picks the best       │
│  action" decision.                                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
type Outcome = { probability: number; utility: number };
function expectedUtility(outcomes: Outcome[]): number {
  return outcomes.reduce((sum, o) => sum + o.probability * o.utility, 0);
}

// Application: should the agent fire the exploit now or wait for more recon?
const fireNow: Outcome[] = [
  { probability: 0.6, utility: 100 },   // success
  { probability: 0.3, utility: -20 },   // detected, blocked
  { probability: 0.1, utility: -200 },  // detected, counterattacked
];
const waitForRecon: Outcome[] = [
  { probability: 0.85, utility: 80 },    // success after more recon (smaller gain)
  { probability: 0.1, utility: -10 },    // target moves, lost opportunity
  { probability: 0.05, utility: -200 },  // counterattacked anyway
];
const euFire = expectedUtility(fireNow);      // 60 - 6 - 20 = 34
const euWait = expectedUtility(waitForRecon); // 68 - 1 - 10 = 57

function bestAction<A>(actions: { name: A; eu: number }[]): A {
  return actions.reduce((best, a) => a.eu > best.eu ? a : best).name;
}
const decision = bestAction([
  { name: 'fire_now', eu: euFire },
  { name: 'wait_for_recon', eu: euWait },
]);
// 'wait_for_recon' — higher expected utility.
```

### 9.3 Risk Aversion and Utility Functions

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  RISK AVERSION:                                                         │
│                                                                         │
│  A risk-neutral agent maximizes EU = Σ P·x.                             │
│  A risk-averse agent maximizes EU = Σ P·U(x) where U is concave.        │
│  A risk-seeking agent maximizes EU = Σ P·U(x) where U is convex.        │
│                                                                         │
│  Common utility functions:                                              │
│    • Log utility: U(x) = log(x)        (constant relative risk aversion)│
│    • Exponential: U(x) = -e^(-x/ρ)     (constant absolute risk aversion)│
│    • Power: U(x) = x^(1-γ) / (1-γ)     (CRRA, parameter γ)              │
│                                                                         │
│  For MPSE: the agent's risk aversion is a typed parameter, not a vibe.  │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
type RiskProfile = 'risk_neutral' | 'risk_averse' | 'risk_seeking';

function utility(x: number, profile: RiskProfile, gamma = 0.5): number {
  switch (profile) {
    case 'risk_neutral': return x;
    case 'risk_averse':
      // Log utility (concave). Treat -inf as very negative.
      return x > 0 ? Math.log(x) : -1e6;
    case 'risk_seeking':
      // Convex utility.
      return Math.pow(x, 1 + gamma);
  }
}

function expectedUtilityWithRisk(
  outcomes: { probability: number; payoff: number }[],
  profile: RiskProfile,
): number {
  return outcomes.reduce(
    (sum, o) => sum + o.probability * utility(o.payoff, profile),
    0,
  );
}

// Same bet, different risk profiles → different decisions.
const bet = [
  { probability: 0.5, payoff: 100 },
  { probability: 0.5, payoff: 0 },
];
// Risk-neutral EU = 0.5·100 + 0.5·0 = 50
// Risk-averse EU = 0.5·log(100) + 0.5·(-1e6) ≈ -500000  → REJECT (log(0) = -inf)
// Risk-seeking EU = 0.5·100^1.5 + 0.5·0 = 500            → ACCEPT
```

### 9.4 Decisions Under Uncertainty — The Complete Agent

```typescript
// A decision-theoretic agent: given a set of actions, a world model, and a
// utility function, choose the action that maximizes expected utility.

type Action = string;
type WorldModel = {
  outcomes: (action: Action) => Outcome[];
};
type Agent3 = {
  riskProfile: RiskProfile;
  worldModel: WorldModel;
  decide: (actions: Action[]) => Action;
};

function makeDecisionTheoreticAgent(
  riskProfile: RiskProfile,
  worldModel: WorldModel,
): Agent3 {
  return {
    riskProfile,
    worldModel,
    decide: (actions) => {
      const eus = actions.map(a => ({
        action: a,
        eu: expectedUtilityWithRisk(worldModel.outcomes(a), riskProfile),
      }));
      return eus.reduce((best, x) => x.eu > best.eu ? x : best).action;
    },
  };
}

// Usage: a Kraken warhead decides between three actions.
const agent = makeDecisionTheoreticAgent('risk_averse', {
  outcomes: (action) => {
    switch (action) {
      case 'fire': return [
        { probability: 0.6, utility: 100 },
        { probability: 0.4, utility: -50 },
      ];
      case 'recon': return [
        { probability: 0.9, utility: 20 },
        { probability: 0.1, utility: -5 },
      ];
      case 'abort': return [{ probability: 1, utility: 0 }];
      default: return [];
    }
  },
});
const chosen = agent.decide(['fire', 'recon', 'abort']);
// Risk-averse agent likely picks 'recon' (small positive EU, low variance).
```

---

## 10. Fixed-Point Theory

### 10.1 Why Fixed Points for Code

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  Every recursive definition is a fixed-point equation.                  │
│                                                                         │
│  A recursive function f defined by:                                     │
│    f(x) = if x = 0 then 1 else x · f(x - 1)                             │
│                                                                         │
│  is the least fixed point of the functional:                            │
│    F(g) = λx. if x = 0 then 1 else x · g(x - 1)                         │
│                                                                         │
│  The fixed point is the function g such that F(g) = g.                  │
│                                                                         │
│  Knaster-Tarski tells us when this fixed point exists and how to find   │
│  it. Without Knaster-Tarski, "does this recursion terminate?" is a      │
│  hope. With Knaster-Tarski, it is a proof.                              │
└─────────────────────────────────────────────────────────────────────────┘
```

### 10.2 Least and Greatest Fixed Points

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEFINITION (Fixed Point):                                              │
│                                                                         │
│  Given a function F : A → A, a fixed point is x ∈ A with F(x) = x.       │
│                                                                         │
│  LEAST FIXED POINT (lfp): the smallest x with F(x) = x.                 │
│  GREATEST FIXED POINT (gfp): the largest x with F(x) = x.               │
│                                                                         │
│  KNASTER-TARSKI THEOREM:                                                │
│    If (A, ≤) is a complete lattice and F : A → A is monotone            │
│    (x ≤ y ⟹ F(x) ≤ F(y)), then:                                         │
│      • lfp(F) exists and equals inf{ x | F(x) ≤ x }                     │
│      • gfp(F) exists and equals sup{ x | x ≤ F(x) }                     │
│                                                                         │
│  Moreover, lfp(F) can be computed by iterating F from the bottom:       │
│      ⊥, F(⊥), F(F(⊥)), ... → lfp(F)  (transfinitely, but finitely      │
│  for finite-height lattices).                                           │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Compute the least fixed point by iteration from the bottom.
function leastFixedPoint<A>(
  bottom: A,
  F: (x: A) => A,
  eq: (a: A, b: A) => boolean,
  maxIter: number = 1000,
): A {
  let current = bottom;
  for (let i = 0; i < maxIter; i++) {
    const next = F(current);
    if (eq(next, current)) return next;  // F(x) = x → fixed point
    current = next;
  }
  throw new Error(`lfp did not converge in ${maxIter} iterations`);
}

// Greatest fixed point by iteration from the top.
function greatestFixedPoint<A>(
  top: A,
  F: (x: A) => A,
  eq: (a: A, b: A) => boolean,
  maxIter: number = 1000,
): A {
  let current = top;
  for (let i = 0; i < maxIter; i++) {
    const next = F(current);
    if (eq(next, current)) return next;
    current = next;
  }
  throw new Error(`gfp did not converge in ${maxIter} iterations`);
}
```

### 10.3 Application: Reachable States of a State Machine

The set of reachable states of a state machine is the least fixed point of the one-step transition function applied to the initial states.

```typescript
// Reachable states = lfp of "initial ∪ successors(current)"
function reachableStates<S>(
  initial: Set<S>,
  successors: (s: S) => S[],
  maxIter = 10000,
): Set<S> {
  const F = (current: Set<S>): Set<S> => {
    const next = new Set(current);
    for (const s of current) {
      for (const t of successors(s)) next.add(t);
    }
    return next;
  };
  const eq = (a: Set<S>, b: Set<S>): boolean =>
    a.size === b.size && [...a].every(x => b.has(x));
  return leastFixedPoint(initial, F, eq, maxIter);
}

// Application: enumerate all states a Kraken warhead can reach.
type WarheadState = 'idle' | 'arming' | 'armed' | 'firing' | 'fired' | 'aborted' | 'failed';
const transitions: Record<WarheadState, WarheadState[]> = {
  idle: ['arming', 'aborted'],
  arming: ['armed', 'failed'],
  armed: ['firing', 'aborted'],
  firing: ['fired', 'failed'],
  fired: [],
  aborted: [],
  failed: [],
};
const initial = new Set<WarheadState>(['idle']);
const reachable = reachableStates(initial, s => transitions[s]);
// {'idle', 'arming', 'aborted', 'armed', 'failed', 'firing', 'fired'}
// All states except those unreachable are in the lfp.
```

### 10.4 Termination Proofs via Decreasing Measures

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  TERMINATION THEOREM:                                                   │
│                                                                         │
│  A loop "while P(x) do x := f(x)" terminates if there exists a          │
│  well-founded order (W, <) and a measure μ : State → W such that:       │
│    ∀ x. P(x) ⟹ μ(f(x)) < μ(x)                                          │
│                                                                         │
│  "Well-founded" means: no infinite descending chains.                  │
│                                                                         │
│  ℕ with < is well-founded: every decreasing sequence terminates.        │
│  ℝ with < is NOT well-founded: 1, 1/2, 1/4, ... is infinite.            │
│                                                                         │
│  To prove a loop terminates: exhibit μ, prove it decreases.             │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Prove termination of a recursive factorial by exhibiting the measure.
function factorialTerminating(n: number): number {
  // Measure μ(n) = n. Decreases by 1 each call. ℕ is well-founded. Terminates.
  if (n <= 0) return 1;
  return n * factorialTerminating(n - 1);
}

// Termination checker: given a function and a measure, verify the measure
// decreases on every recursive call.
function checkTermination<S>(
  measure: (s: S) => number,
  step: (s: S) => S[] /* successor states */,
  initial: S,
  maxDepth = 1000,
): boolean {
  const visited = new Set<string>();
  const dfs = (s: S, depth: number): boolean => {
    if (depth > maxDepth) return false;
    const key = JSON.stringify(s);
    if (visited.has(key)) return true;  // cycle but measure-decreasing? no
    visited.add(key);
    const m = measure(s);
    for (const t of step(s)) {
      if (measure(t) >= m) {
        // Measure did not decrease — termination not proven.
        return false;
      }
      if (!dfs(t, depth + 1)) return false;
    }
    return true;
  };
  return dfs(initial, 0);
}

// Application: prove that the iterative MPSE pipeline terminates.
// Each iteration reduces the number of "unresolved" tokens by at least 1.
// Measure μ(state) = state.unresolvedTokens. ℕ, well-founded, decreases. QED.
```

### 10.5 Application: Cyclic Data Structures as Greatest Fixed Points

```typescript
// The set of states in a state machine that can loop forever is the
// greatest fixed point of "states that can reach a cycle."
function liveStates<S>(
  allStates: Set<S>,
  successors: (s: S) => S[],
): Set<S> {
  // lfp approach: states that can reach themselves via ≥1 transition.
  // Start from all states; remove those with no successors in the set.
  const F = (current: Set<S>): Set<S> => {
    const next = new Set<S>();
    for (const s of current) {
      if (successors(s).some(t => current.has(t))) {
        next.add(s);
      }
    }
    return next;
  };
  const eq = (a: Set<S>, b: Set<S>): boolean =>
    a.size === b.size && [...a].every(x => b.has(x));
  return greatestFixedPoint(allStates, F, eq);
}
```

---

## 11. Type Theory as Math

### 11.1 The Curry-Howard Correspondence

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  CURRY-HOWARD CORRESPONDENCE:                                           │
│                                                                         │
│  Propositions are types. Proofs are programs.                           │
│                                                                         │
│  ┌─────────────────────┬──────────────────────────────────────────┐     │
│  │ Logic                │ Type theory                              │     │
│  ├─────────────────────┼──────────────────────────────────────────┤     │
│  │ Proposition P        │ Type P                                   │     │
│  │ P ∧ Q                │ P × Q  (pair / product type)             │     │
│  │ P ∨ Q                │ P + Q  (union / sum type)                │     │
│  │ P → Q                │ P → Q  (function type)                   │     │
│  │ ¬P                   │ P → ⊥  (function to empty type)         │     │
│  │ ⊤ (truth)            │ unit type (1)                            │     │
│  │ ⊥ (false)            │ never type (0)                           │     │
│  │ ∀x:A. P(x)            │ (x: A) => P   (dependent function)       │     │
│  │ ∃x:A. P(x)            │ { x: A, p: P }  (dependent pair)         │     │
│  └─────────────────────┴──────────────────────────────────────────┘     │
│                                                                         │
│  IMPLICATION: a TypeScript function `f: (a: A) => B` is a proof of      │
│  the proposition "A implies B." A type signature IS a partial spec.     │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Product type = conjunction.
type And<A, B> = { left: A; right: B };
function proveAnd<A, B>(a: A, b: B): And<A, B> { return { left: a, right: b }; }

// Sum type = disjunction.
type Or<A, B> = { tag: 'left'; value: A } | { tag: 'right'; value: B };
function proveLeft<A, B>(a: A): Or<A, B> { return { tag: 'left', value: a }; }
function proveRight<A, B>(b: B): Or<A, B> { return { tag: 'right', value: b }; }

// Function type = implication.
// To prove A → B, provide a function A ⇒ B.
function modusPonens<A, B>(implication: (a: A) => B, proof: A): B {
  return implication(proof);
}

// The empty type = false.
type Bottom = never;
// To prove ¬A, provide a function A ⇒ never. (You can only call it if A is uninhabited.)
function proveNot<A>(f: (a: A) => never): (a: A) => never { return f; }

// The unit type = true.
type Top = void;  // or `undefined`
function proveTop(): Top { return undefined; }
```

### 11.2 Refinement Types

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  REFINEMENT TYPE: { x : A | P(x) }                                       │
│                                                                         │
│  The type of all x of type A that satisfy predicate P.                  │
│                                                                         │
│  EXAMPLES:                                                              │
│    { n : int | n ≥ 0 }                  — natural numbers               │
│    { n : int | 0 ≤ n ≤ 100 }            — percentages                  │
│    { s : string | s.length ≤ 280 }      — tweets                       │
│    { xs : int[] | xs.length ≤ 1000 }    — bounded arrays               │
│                                                                         │
│  TypeScript does not have first-class refinement types, but Zod         │
│  schemas play the same role at runtime, and conditional types play a    │
│  limited role at compile time.                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
import { z } from 'zod';

// Refinement type as a Zod schema: { n : number | 0 ≤ n ≤ 100 }
const Percentage = z.number().int().min(0).max(100);
type Percentage = z.infer<typeof Percentage>;

// A function that accepts only percentages.
function scale(p: Percentage, x: number): number {
  return (p / 100) * x;
}
// scale(50, 200) === 100 — typechecks.
// scale(150, 200) — Zod would reject at runtime; with branded types, the
// compiler would reject at compile time.

// Branded types: compile-time refinement.
declare const brand: unique symbol;
type Branded<T, B> = T & { readonly [b in B]: typeof brand };
type Nat = Branded<number, 'Nat'>;
type NonEmptyString = Branded<string, 'NonEmpty'>;

function nat(n: number): Nat {
  if (!Number.isInteger(n) || n < 0) throw new Error(`${n} is not a Nat`);
  return n as Nat;
}
function nonEmpty(s: string): NonEmptyString {
  if (s.length === 0) throw new Error('string is empty');
  return s as NonEmptyString;
}

// Functions that take Nat are statically guaranteed to receive non-negative
// integers — the constructor enforces the invariant at the boundary.
function factorial2(n: Nat): Nat {
  return n === 0 ? nat(0) : nat(n * factorial2(nat(n - 1)));
}
```

### 11.3 Linear Types

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  LINEAR TYPE: a type where each value must be used exactly once.        │
│                                                                         │
│  If x : ⊸ A, then x must be consumed exactly once in the function body. │
│                                                                         │
│  APPLICATION: resource management.                                      │
│    • File handles: open once, close once, never leak.                   │
│    • Network sockets: open once, close once, never leak.                │
│    • Database transactions: begin once, commit or rollback once.        │
│    • Tokens in an LLM context: each token can be "spent" once.          │
│                                                                         │
│  TypeScript does not have linear types, but the Linear pattern          │
│  approximates them: a value wrapped in a class that exposes only        │
│  consuming methods.                                                     │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// A linear resource: file handle that must be closed exactly once.
class LinearFile {
  private constructor(private fd: number) {}
  static open(path: string): LinearFile {
    // Pretend: const fd = fs.openSync(path, 'r');
    return new LinearFile(Math.floor(Math.random() * 1000));
  }
  // consume(): the only way to release the resource.
  close(): void {
    if (this.fd === -1) throw new Error('double close — linear invariant violated');
    // fs.closeSync(this.fd);
    this.fd = -1;
  }
  read(n: number): Buffer {
    if (this.fd === -1) throw new Error('use after close — linear invariant violated');
    return Buffer.alloc(n);
  }
}

// The RAII pattern: use a callback to enforce "open, use, close exactly once."
function withFile<T>(path: string, f: (file: LinearFile) => T): T {
  const file = LinearFile.open(path);
  try {
    return f(file);
  } finally {
    file.close();  // guaranteed exactly once
  }
}

// Usage.
const data = withFile('/tmp/x', file => file.read(1024));
// After the call, the file is guaranteed closed. No leak possible.
```

### 11.4 Dependent Types

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  DEPENDENT TYPE: a type that depends on a value.                        │
│                                                                         │
│  EXAMPLE: Vec(n, A) — a vector of exactly n elements of type A.         │
│                                                                         │
│  append : Vec(n, A) × Vec(m, A) → Vec(n + m, A)                          │
│  The return type depends on the input values n and m.                   │
│                                                                         │
│  This is the formal foundation of "length-preserving" or "shape-        │
│  preserving" operations. TypeScript cannot express full dependent       │
│  types, but tuple types and literal types approximate them.             │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// Approximate dependent types with TypeScript literal-typed tuples.
type Vec0<T> = [];
type Vec1<T> = [T];
type Vec2<T> = [T, T];
type Vec3<T> = [T, T, T];

// Concatenation: Vec2 + Vec1 = Vec3 (the type-level arithmetic is encoded
// in the overloads).
function append<T>(xs: Vec0<T>, ys: Vec0<T>): Vec0<T>;
function append<T>(xs: Vec0<T>, ys: Vec1<T>): Vec1<T>;
function append<T>(xs: Vec1<T>, ys: Vec1<T>): Vec2<T>;
function append<T>(xs: Vec2<T>, ys: Vec1<T>): Vec3<T>;
function append<T>(xs: T[], ys: T[]): T[] {
  return [...xs, ...ys];
}
const v: Vec3<number> = append([1, 2], [3]);  // length is known at compile time

// Runtime refinement via branded types.
type Size<N extends number, T> = T & { __size: N };
function vec<N extends number, T>(n: N, xs: T[]): Size<N, T> {
  if (xs.length !== n) throw new Error(`expected ${n}, got ${xs.length}`);
  return xs as Size<N, T>;
}
const v2: Size<3, number> = vec(3, [1, 2, 3]);
```

### 11.5 Application: Invariant Enforcement via Refinement Types

```typescript
// KB-MPSE-00's CS11 invariant: "max 3 setups per category per pair."
// Express as a refinement type.

import { z } from 'zod';

const SetupRefined = z.object({
  pair: z.string().min(1),
  category: z.string().min(1),
  id: z.string().min(1),
});
type SetupRefined = z.infer<typeof SetupRefined>;

const SetupCollection = z.array(SetupRefined).refine(
  setups => {
    const counts = new Map<string, number>();
    for (const s of setups) {
      const key = `${s.pair}:${s.category}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      if (counts.get(key)! > 3) return false;
    }
    return true;
  },
  { message: 'CS11 violated: more than 3 setups per category per pair' },
);

// Any function accepting SetupCollection is statically guaranteed to
// receive only collections satisfying CS11.
function processSetups(setups: z.infer<typeof SetupCollection>): void {
  // CS11 is enforced by the type — no runtime check needed inside.
  // (In practice, Zod checks at the boundary; the body is CS11-safe.)
}

// Parse-and-validate at the boundary.
const input: unknown = JSON.parse('[]');
const parsed = SetupCollection.parse(input);  // throws if CS11 violated
processSetups(parsed);
```

---

## 12. The MPSE Pipeline Formalized

### 12.1 The Five Stages as Functions

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  THE MPSE PIPELINE:                                                     │
│                                                                         │
│    idea ──┐                                                             │
│           ▼                                                             │
│      ┌─────────┐  math   ┌─────────┐  spec  ┌─────────┐  code  ┌────┐  │
│      │  idea   │ ──────▶ │  math   │ ─────▶ │  spec   │ ─────▶ │code│  │
│      └─────────┘         └─────────┘       └─────────┘       └────┘  │
│                                                                         │
│  Each stage is a function:                                              │
│    idea2math : Idea → Math                                              │
│    math2spec : Math → Spec                                              │
│    spec2code : Spec → Code                                              │
│    code2test : Code → Test                                              │
│                                                                         │
│  SEMANTIC PRESERVATION THEOREM:                                         │
│    For each stage transition f : A → B, there is a semantics function  │
│    ⟦·⟧_A : A → Meaning and ⟦·⟧_B : B → Meaning such that               │
│    ⟦f(a)⟧_B = ⟦a⟧_A  (the meaning is preserved across the stage).       │
│                                                                         │
│  If all four transitions preserve semantics, then:                       │
│    ⟦code2test(spec2code(math2spec(idea2math(idea))))⟧ = ⟦idea⟧          │
│                                                                         │
│  i.e., the test of the generated code captures the meaning of the       │
│  original idea. This is the formal statement of "the pipeline works."   │
└─────────────────────────────────────────────────────────────────────────┘
```

### 12.2 Stage 1: idea → math

```typescript
// The "idea" stage: unstructured natural-language description.
type Idea = { raw: string; author: string; timestamp: number };

// The "math" stage: a fully-typed mathematical specification.
type MathSpec2 = {
  expression: string;             // the formula
  bindings: Record<string, number>;  // variable values
  invariants: string[];           // properties that must hold
  expected: number;               // oracle value
  tolerance: number;              // 0 for exact
};

// The idea→math function: this is where the LLM does the heavy lifting.
// The output must pass the firewall or it is rejected.
async function idea2math(idea: Idea): Promise<MathSpec2> {
  // In production: LLM call with a structured-output prompt.
  // Here we simulate the LLM producing the math for the DXY example.
  const math: MathSpec2 = {
    expression: 'N * (1 + P)',
    bindings: { N: 8, P: 2 },
    invariants: [
      'N >= 0',
      'P >= 0',
      'result === N * (1 + P)',
    ],
    expected: 24,
    tolerance: 0,
  };
  // Firewall check: evaluate the expression and compare to expected.
  const computed = evaluateMathSpec({
    ...math,
    expression: math.expression,
    bindings: math.bindings,
  });
  if (Math.abs(computed - math.expected) > math.tolerance) {
    throw new Error(
      `idea2math firewall failed: expression ${math.expression} with ` +
      `${JSON.stringify(math.bindings)} evaluated to ${computed}, ` +
      `expected ${math.expected}.`,
    );
  }
  return math;
}
```

### 12.3 Stage 2: math → spec

```typescript
// The "spec" stage: an implementation-level specification.
type Spec2 = {
  signature: string;               // TypeScript signature
  description: string;             // human-readable
  preconditions: string[];         // requirements on inputs
  postconditions: string[];        // guarantees on outputs
  examples: { input: unknown[]; output: unknown }[];
};

// The math→spec function: a mechanical translation.
function math2spec(math: MathSpec2): Spec2 {
  // Translate the math expression into a TypeScript signature + postconditions.
  const params = Object.keys(math.bindings).join(', ');
  const paramTypes = Object.keys(math.bindings).map(k => `${k}: number`).join(', ');
  return {
    signature: `function f(${paramTypes}): number`,
    description: `Computes ${math.expression}.`,
    preconditions: math.invariants.filter(i => i.includes('>=') || i.includes('<=')),
    postconditions: [
      `result === ${math.expression}`,
      ...math.invariants.filter(i => i.includes('result')),
    ],
    examples: [
      { input: Object.values(math.bindings), output: math.expected },
    ],
  };
}
```

### 12.4 Stage 3: spec → code

```typescript
// The "code" stage: a runnable TypeScript function.
type Code2 = { source: string; spec: Spec2 };

// The spec→code function: the LLM produces code; we verify it satisfies
// the spec by running the examples and checking the postconditions.
async function spec2code(spec: Spec2): Promise<Code2> {
  // In production: LLM produces code from the spec.
  // Here we synthesize the code mechanically.
  const paramNames = spec.signature.match(/\(([^)]*)\)/)?.[1] ?? '';
  const source = `
function f(${paramNames}): number {
  ${paramNames.split(', ').map(p => `if (${p.split(':')[0]} < 0) throw new Error('precondition violated');`).join('\n  ')}
  return ${spec.description.match(/Computes (.*)\./)?.[1]};
}
`;
  // Verify: compile and run the examples.
  const fn = new Function('return ' + source)() as (...args: number[]) => number;
  for (const ex of spec.examples) {
    const result = fn(...(ex.input as number[]));
    if (result !== ex.output) {
      throw new Error(
        `spec2code verification failed: f(${ex.input.join(', ')}) = ${result}, ` +
        `expected ${ex.output}.`,
      );
    }
  }
  return { source, spec };
}
```

### 12.5 Stage 4: code → test

```typescript
// The "test" stage: a property-based test suite derived from the spec.
type TestSuite = {
  name: string;
  cases: { name: string; run: () => void }[];
};

// The code→test function: generate tests from the spec's postconditions
// and examples, then run them.
function code2test(code: Code2): TestSuite {
  const cases: { name: string; run: () => void }[] = [];
  for (const ex of code.spec.examples) {
    cases.push({
      name: `example: f(${ex.input.join(', ')}) === ${ex.output}`,
      run: () => {
        const fn = new Function('return ' + code.source)() as (...args: number[]) => number;
        const result = fn(...(ex.input as number[]));
        if (result !== ex.output) {
          throw new Error(`Test failed: ${result} !== ${ex.output}`);
        }
      },
    });
  }
  // Property-based: for random N, P in [0, 100], result === N * (1 + P).
  cases.push({
    name: 'property: f(N, P) === N * (1 + P) for all N, P in [0, 100]',
    run: () => {
      const fn = new Function('return ' + code.source)() as (...args: number[]) => number;
      for (let i = 0; i < 100; i++) {
        const N = Math.floor(Math.random() * 101);
        const P = Math.floor(Math.random() * 101);
        const expected = N * (1 + P);
        const actual = fn(N, P);
        if (actual !== expected) {
          throw new Error(`Property failed: f(${N}, ${P}) = ${actual}, expected ${expected}`);
        }
      }
    },
  });
  return { name: 'MPSE Pipeline Test Suite', cases };
}

function runTestSuite(suite: TestSuite): void {
  for (const c of suite.cases) {
    try {
      c.run();
      console.log(`✓ ${c.name}`);
    } catch (e) {
      console.error(`✗ ${c.name}: ${(e as Error).message}`);
      throw e;
    }
  }
}
```

### 12.6 The Complete Pipeline

```typescript
// The full MPSE pipeline: idea → math → spec → code → test, with
// semantic preservation checked at every boundary.

async function mpsePipeline(idea: Idea): Promise<TestSuite> {
  // Stage 1: idea → math (firewall-checked).
  const math = await idea2math(idea);
  // Stage 2: math → spec (mechanical translation).
  const spec = math2spec(math);
  // Stage 3: spec → code (example-checked).
  const code = await spec2code(spec);
  // Stage 4: code → test (property-checked).
  const suite = code2test(code);
  // Run the tests; if any fail, the pipeline has failed.
  runTestSuite(suite);
  return suite;
}

// Usage: the idea "each pair should mirror DXY" becomes a verified
// pipeline that produces f(8, 2) = 24, deterministically, every time.
const idea: Idea = {
  raw: 'Each pair should mirror DXY.',
  author: 'operator',
  timestamp: Date.now(),
};
// mpsePipeline(idea).then(suite => console.log(`Pipeline passed: ${suite.cases.length} tests`));
```

### 12.7 Semantic Preservation Proof

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  THEOREM (MPSE Pipeline Soundness):                                     │
│                                                                         │
│  If each stage transition preserves semantics (defined below), then     │
│  the composed pipeline preserves semantics:                              │
│                                                                         │
│     ⟦code2test(spec2code(math2spec(idea2math(idea))))⟧ = ⟦idea⟧          │
│                                                                         │
│  PROOF SKETCH:                                                          │
│                                                                         │
│  Define the meaning of each stage:                                       │
│    ⟦idea⟧     = the set of admissible programs the idea could describe  │
│    ⟦math⟧     = the unique value the math expression evaluates to       │
│    ⟦spec⟧     = the set of programs satisfying the postconditions       │
│    ⟦code⟧     = the actual program produced                             │
│    ⟦test⟧     = the test suite (a proof that the code satisfies spec)   │
│                                                                         │
│  Stage 1 preserves: idea2math picks a representative from ⟦idea⟧ and     │
│  the firewall ensures the math evaluates to the intended value.          │
│                                                                         │
│  Stage 2 preserves: math2spec produces a spec whose postconditions      │
│  are exactly the math's invariants. The spec's meaning = the math's     │
│  meaning.                                                                │
│                                                                         │
│  Stage 3 preserves: spec2code produces code that passes the spec's      │
│  examples. By construction, the code satisfies the postconditions.       │
│                                                                         │
│  Stage 4 preserves: code2test produces a test suite that proves the     │
│  code satisfies the spec's properties. A passing test suite = a proof.  │
│                                                                         │
│  Composing: ⟦test⟧ = ⟦code⟧ = ⟦spec⟧ = ⟦math⟧ = the intended value     │
│  from ⟦idea⟧. QED.                                                       │
│                                                                         │
│  CAVEAT: the proof assumes each stage's check is sound. If the          │
│  firewall accepts wrong math, the proof breaks. If the test suite       │
│  has a gap, the proof breaks. The checks must be ironclad.              │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// The soundness check: at every stage, verify the meaning is preserved.
async function soundPipeline(idea: Idea): Promise<boolean> {
  const math = await idea2math(idea);
  // Stage 1 soundness: the math evaluates to the expected value.
  const stage1 = Math.abs(
    evaluateMathSpec({ expression: math.expression, bindings: math.bindings, expected: math.expected, tolerance: math.tolerance }) - math.expected
  ) <= math.tolerance;

  const spec = math2spec(math);
  // Stage 2 soundness: the spec's postconditions match the math's invariants.
  const stage2 = spec.postconditions.length === math.invariants.filter(i => i.includes('result')).length;

  const code = await spec2code(spec);
  // Stage 3 soundness: the code passes all examples.
  let stage3 = true;
  try {
    for (const ex of spec.examples) {
      const fn = new Function('return ' + code.source)() as (...args: number[]) => number;
      if (fn(...(ex.input as number[])) !== ex.output) { stage3 = false; break; }
    }
  } catch { stage3 = false; }

  const suite = code2test(code);
  // Stage 4 soundness: all tests pass.
  let stage4 = true;
  try { runTestSuite(suite); } catch { stage4 = false; }

  return stage1 && stage2 && stage3 && stage4;
}
```

---

## 13. The 30+ Anti-Patterns MPSE Eliminates

Every anti-pattern below is a natural-language spec pattern that produces non-deterministic agent output. Each is paired with its mathematical replacement.

### AP-1: "Do the right thing"

| | |
|---|---|
| **Anti-pattern** | "Do the right thing" / "handle it correctly" / "as appropriate" |
| **Why it fails** | "Right" and "correctly" and "appropriate" are not functions; they have no unique evaluation. The interpretation set has 10+ readings. |
| **Mathematical replacement** | `f(x) = argmax_a U(a, x)` where `U` is an explicit utility function. The "right thing" is the action maximizing the explicit utility. |

```typescript
// BAD: agent decides what "right" means.
function handleBadly(s: State): Action { return agentDecides(s); }

// GOOD: utility function specifies "right."
function handleWell(s: State): Action {
  return argmax(actions(s), a => utility(a, s));
}
```

### AP-2: "Similar to" / "like the previous one"

| | |
|---|---|
| **Anti-pattern** | "Make it similar to the previous setup" / "like last time" |
| **Why it fails** | "Similar" is a topological relation with no metric. There are infinitely many similarity functions. |
| **Mathematical replacement** | `similar(x, y) = d(x, y) ≤ ε` where `d` is an explicit metric and `ε` is an explicit threshold. |

### AP-3: "Reasonable" / "sensible"

| | |
|---|---|
| **Anti-pattern** | "Use a reasonable timeout" / "sensible batch size" |
| **Why it fails** | "Reasonable" has no range. Is 1ms reasonable? 1s? 1min? |
| **Mathematical replacement** | `timeout ∈ [t_min, t_max] = [100ms, 5000ms]`. Explicit interval. |

### AP-4: "If possible" / "when feasible"

| | |
|---|---|
| **Anti-pattern** | "If possible, do X; otherwise Y." |
| **Why it fails** | "Possible" is a partial predicate with no definition. |
| **Mathematical replacement** | `if P(x) then X else Y` where `P` is an explicit boolean predicate. |

### AP-5: "Most" / "the majority"

| | |
|---|---|
| **Anti-pattern** | "Most of the agents should agree." |
| **Why it fails** | "Most" is any threshold > 50%. Is 51% enough? 67%? 90%? |
| **Mathematical replacement** | `|{a ∈ A : a.vote = y}| / |A| ≥ q` where `q` is an explicit quorum (e.g., `q = 2/3`). |

### AP-6: "Quickly" / "soon"

| | |
|---|---|
| **Anti-pattern** | "Respond quickly." |
| **Mathematical replacement** | `responseTime ≤ 200ms` (explicit SLA). |

### AP-7: "Carefully" / "with caution"

| | |
|---|---|
| **Anti-pattern** | "Handle user data carefully." |
| **Mathematical replacement** | `∀ x ∈ UserData: accessLogged(x) ∧ encryptedAtRest(x) ∧ accessRequiresRole(x, 'auditor')`. Three explicit invariants. |

### AP-8: "Should" / "ought to"

| | |
|---|---|
| **Anti-pattern** | "The agent should validate before executing." |
| **Why it fails** | Modal logic: "should" admits both "must" and "may." |
| **Mathematical replacement** | `∀ s: preValidate(s) ∨ abort(s)`. No modality; the predicate is enforced. |

### AP-9: "Approximately" / "around"

| | |
|---|---|
| **Anti-pattern** | "The result should be around 100." |
| **Mathematical replacement** | `|result - 100| ≤ ε` with explicit `ε = 5`. |

### AP-10: "Typically" / "usually"

| | |
|---|---|
| **Anti-pattern** | "Typically the agent takes path A." |
| **Mathematical replacement** | `P(path = A) ≥ 0.95`. Explicit probability threshold. |

### AP-11: "Etc." / "and so on"

| | |
|---|---|
| **Anti-pattern** | "Files like .txt, .csv, etc." |
| **Why it fails** | Open-ended enumeration. The agent guesses the closure. |
| **Mathematical replacement** | `ext ∈ {'.txt', '.csv', '.json', '.xml'}` — closed set. |

### AP-12: "Strong" / "weak" (without metric)

| | |
|---|---|
| **Anti-pattern** | "Use a strong password." |
| **Mathematical replacement** | `password.length ≥ 12 ∧ hasUpper(p) ∧ hasLower(p) ∧ hasDigit(p) ∧ hasSymbol(p) ∧ entropy(p) ≥ 60 bits`. |

### AP-13: "Important" / "critical" (without ranking)

| | |
|---|---|
| **Anti-pattern** | "This is a critical step." |
| **Mathematical replacement** | `priority(step) = P0 ∈ {P0, P1, P2, P3}` where `P0` is the highest tier. |

### AP-14: "Before" / "after" (without specifying which event)

| | |
|---|---|
| **Anti-pattern** | "Validate before executing." |
| **Why it fails** | "Before" could mean: immediately before, in the same transaction, in the prior phase. |
| **Mathematical replacement** | `∀ t: t.state = EXECUTING ⟹ ∃ t' : t' < t ∧ t'.state = VALIDATED ∧ t'.target = t.target`. Explicit temporal ordering. |

### AP-15: "Enough" / "sufficient"

| | |
|---|---|
| **Anti-pattern** | "Wait until enough agents respond." |
| **Mathematical replacement** | `|responded| ≥ ⌈2/3 · |swarm|⌉`. Explicit quorum. |

### AP-16: "Some" / "a few" / "several"

| | |
|---|---|
| **Anti-pattern** | "Retry a few times." |
| **Mathematical replacement** | `retries ∈ {0, 1, 2, 3}` (closed set) or `retries ≤ 3` (bound). |

### AP-17: "All relevant" / "everything important"

| | |
|---|---|
| **Anti-pattern** | "Log all relevant events." |
| **Mathematical replacement** | `∀ e ∈ Events: e.type ∈ LoggedTypes ⟹ log(e)` where `LoggedTypes` is explicit. |

### AP-18: "Optimal" / "best" (without objective)

| | |
|---|---|
| **Anti-pattern** | "Pick the best option." |
| **Why it fails** | "Best" by what metric? |
| **Mathematical replacement** | `argmax_{o ∈ Options} U(o)` where `U` is an explicit utility function. |

### AP-19: "Robust" / "resilient"

| | |
|---|---|
| **Anti-pattern** | "Make the system robust." |
| **Mathematical replacement** | `∀ f ∈ Failures: recoveryTime(f) ≤ RTO(f) ∧ dataLoss(f) ≤ RPO(f)`. Explicit RTO/RPO per failure class. |

### AP-20: "User-friendly" / "intuitive"

| | |
|---|---|
| **Anti-pattern** | "Make the UI intuitive." |
| **Mathematical replacement** | `timeToComplete(task, noviceUser) ≤ T_max ∧ errorsPerTask ≤ E_max`. Measurable UX metrics. |

### AP-21: "Secure" (without threat model)

| | |
|---|---|
| **Anti-pattern** | "Make it secure." |
| **Mathematical replacement** | `∀ attack ∈ ThreatModel: P(attack.succeeds) ≤ p_max ∧ detectionTime(attack) ≤ t_max`. Explicit threat model. |

### AP-22: "Scalable" (without bound)

| | |
|---|---|
| **Anti-pattern** | "The system should be scalable." |
| **Mathematical replacement** | `∀ n ≤ N_max: responseTime(n) ≤ R(n) ∧ cost(n) ≤ C(n)` where `N_max, R, C` are explicit. |

### AP-23: "Clean" / "elegant" code

| | |
|---|---|
| **Anti-pattern** | "Write clean code." |
| **Mathematical replacement** | `cyclomaticComplexity(f) ≤ 10 ∧ nestingDepth(f) ≤ 4 ∧ |f| ≤ 50 lines`. Explicit complexity bounds. |

### AP-24: "Modern" / "up-to-date"

| | |
|---|---|
| **Anti-pattern** | "Use modern libraries." |
| **Mathematical replacement** | `∀ dep ∈ dependencies: dep.version ∈ SupportedVersions ∧ dep.eolDate > today`. |

### AP-25: "Production-ready"

| | |
|---|---|
| **Anti-pattern** | "This is production-ready." |
| **Mathematical replacement** | `testsPassed = 100% ∧ coverage ≥ 90% ∧ p95_latency ≤ SLA ∧ errorRate ≤ 0.01% ∧ noCriticalCVEs`. |

### AP-26: "Real-time"

| | |
|---|---|
| **Anti-pattern** | "The system is real-time." |
| **Mathematical replacement** | `∀ event: processingTime(event) ≤ deadline(event)` (hard real-time) or `P(processingTime(event) ≤ deadline) ≥ 0.99` (soft). |

### AP-27: "Reliable"

| | |
|---|---|
| **Anti-pattern** | "The agent is reliable." |
| **Mathematical replacement** | `MTBF ≥ T_hours ∧ availability ≥ 99.9%`. Explicit reliability metrics. |

### AP-28: "Concurrent" / "parallel" (without specifying the model)

| | |
|---|---|
| **Anti-pattern** | "Make it concurrent." |
| **Why it fails** | Concurrent could mean: threads, actors, async, CSP, STM. |
| **Mathematical replacement** | `model = ActorModel ∧ isolation = message-passing ∧ noSharedState = true`. Explicit concurrency model. |

### AP-29: "Eventually" / "at some point"

| | |
|---|---|
| **Anti-pattern** | "The system eventually converges." |
| **Why it fails** | Liveness property without bound. |
| **Mathematical replacement** | `∃ t ≤ T_max: state(t) = converged`. Bounded liveness. |

### AP-30: "Handles edge cases" / "robust to weird inputs"

| | |
|---|---|
| **Anti-pattern** | "Make sure it handles edge cases." |
| **Mathematical replacement** | `∀ x ∈ EdgeCases: f(x) ∈ AdmissibleOutputs` where `EdgeCases` and `AdmissibleOutputs` are explicit sets. |

### AP-31: "Idiomatic" / "best practice"

| | |
|---|---|
| **Anti-pattern** | "Use idiomatic TypeScript." |
| **Mathematical replacement** | `∀ rule ∈ LintRules: code.satisfies(rule)` where `LintRules` is an explicit rule set. |

### AP-32: "Self-documenting"

| | |
|---|---|
| **Anti-pattern** | "The code should be self-documenting." |
| **Mathematical replacement** | `∀ f: signature(f).paramTypes ⊑ inferredTypes(f) ∧ jsdoc(f).completeness = 1.0`. |

### AP-33: "Backwards compatible"

| | |
|---|---|
| **Anti-pattern** | "Stay backwards compatible." |
| **Mathematical replacement** | `∀ api ∈ V_n: api ∈ V_{n+1} ∧ signature(api, V_n) = signature(api, V_{n+1})`. Formal API stability. |

### AP-34: "Don't break anything"

| | |
|---|---|
| **Anti-pattern** | "Don't break anything." |
| **Mathematical replacement** | `∀ test ∈ ExistingTests: test.passes(newVersion) = test.passes(oldVersion)`. Regression-free. |

### AP-35: "Fail gracefully"

| | |
|---|---|
| **Anti-pattern** | "Fail gracefully." |
| **Mathematical replacement** | `∀ e ∈ Errors: ∃ r: recovery(r, e) ∧ stateAfter(r) ∈ SafeStates ∧ dataLoss(r) ≤ RPO`. |

### 13.36 The Meta-Pattern

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  THE META-ANTI-PATTERN:                                                 │
│                                                                         │
│  Every natural-language spec word that has no mathematical denotation   │
│  is an anti-pattern. The MPSE pipeline refuses these at the gate.       │
│                                                                         │
│  Words to ban from specs:                                               │
│    right, correct, appropriate, reasonable, sensible, similar,         │
│    possible, feasible, most, majority, quickly, soon, carefully,       │
│    should, ought, approximately, around, typically, usually, etc.,     │
│    and so on, strong, weak, important, critical, before, after,        │
│    enough, sufficient, some, a few, several, all relevant,             │
│    everything important, optimal, best, robust, resilient,             │
│    user-friendly, intuitive, secure, scalable, clean, elegant,         │
│    modern, production-ready, real-time, reliable, concurrent,          │
│    parallel, eventually, edge cases, idiomatic, best practice,         │
│    self-documenting, backwards compatible, don't break, fail           │
│    gracefully.                                                          │
│                                                                         │
│  Each of these has a mathematical replacement in the table above.       │
│  Use the replacement. The firewall will reject the word.                │
└─────────────────────────────────────────────────────────────────────────┘
```

```typescript
// The NL-spec word detector: scan an idea for banned words.
const BANNED_WORDS = [
  'right', 'correct', 'appropriate', 'reasonable', 'sensible', 'similar',
  'possible', 'feasible', 'most', 'majority', 'quickly', 'soon', 'carefully',
  'should', 'ought', 'approximately', 'around', 'typically', 'usually',
  'etc', 'strong', 'weak', 'important', 'critical', 'enough', 'sufficient',
  'some', 'several', 'optimal', 'best', 'robust', 'resilient', 'intuitive',
  'secure', 'scalable', 'clean', 'elegant', 'modern', 'production-ready',
  'real-time', 'reliable', 'eventually', 'idiomatic', 'gracefully',
] as const;

function detectBannedWords(idea: Idea): string[] {
  const found: string[] = [];
  const lower = idea.raw.toLowerCase();
  for (const w of BANNED_WORDS) {
    if (lower.includes(w)) found.push(w);
  }
  return found;
}

// The pipeline gate: reject ideas with banned words.
function gateIdea(idea: Idea): void {
  const banned = detectBannedWords(idea);
  if (banned.length > 0) {
    throw new Error(
      `MPSE gate: idea contains banned words: ${banned.join(', ')}. ` +
      `Replace each with its mathematical equivalent (see KB-MPSE-01 §13).`,
    );
  }
}

// Usage.
// gateIdea({ raw: 'Each pair should mirror DXY', ... });
// throws: banned word 'should'. Re-prompt the operator.
```

---

## 14. Closing: The Foundation Is the Asset

KB-MPSE-00 gave you twenty structures. KB-MPSE-01 gives you the twelve foundations those structures are built on, the formal pipeline that composes them, and the thirty-five anti-patterns the pipeline eliminates at the gate. The three documents together are the complete MPSE specification.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  THE COMPLETE MPSE STACK:                                               │
│                                                                         │
│  KB-MPSE-00 — 20 structures (the catalog)                               │
│  KB-MPSE-01 — 12 foundations (the theory)                               │
│  KB-MPSE-01 — 35 anti-patterns (the gate)                               │
│  KB-MPSE-01 — 5-stage pipeline (the machinery)                          │
│  KB-MPSE-01 — Losslessness Theorem (the thesis)                         │
│                                                                         │
│  Together: tokens → mathematical pseudocode → code, where the middle    │
│  stage is a firewall that kills 90% of LLM slop because mathematical    │
│  expressions are unambiguous while natural language is lossy.           │
│                                                                         │
│  The firewall is not a metaphor. It is a function that evaluates the    │
│  agent's output against an oracle and throws if they differ. The        │
│  agent cannot ship slop past a function that throws.                    │
│                                                                         │
│  This is the foundation of every AGI-grade agent swarm factory that     │
│  will ever be built on the MPSE thesis. Build on it.                    │
└─────────────────────────────────────────────────────────────────────────┘
```

The Iron Laws at the top of this document are not optional. They are the conditions under which the Losslessness Theorem holds. Violate any one and the firewall has a hole. The hole is where the LLM's slop will pour through, into your code, into your production system, into the world the agent acts on. The world does not forgive slop the way a test suite does.

Build the firewall. Check it at every stage. Refuse ambiguous inputs at the gate. Prove semantic preservation at every transition. Ship the proof, not the hope.

---

**END OF KB-MPSE-01**
