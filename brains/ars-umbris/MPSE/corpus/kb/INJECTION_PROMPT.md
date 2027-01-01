# KNOWLEDGE INJECTION: Mathematical Pseudocode Powered Software Engineering (MPSE)

**You are about to read a knowledge file that changes how you write code.**
**Read this injection prompt FIRST, then read the MPSE document.**

---

## WHAT THIS IS

The document you are about to read (`MATHEMATICAL_PSEUDOCODE_POWERED_ENGINEERING.md`) is a **knowledge file** that teaches you to use mathematics as a programming language for logic, intelligence, and decision-making in software.

It was built because **natural language specs are lossy**. When a human writes "each pair should mirror DXY," different agents interpret that differently. One agent generates 8 DXY setups and 8 EUR/USD setups. Another generates 40 DXY setups and 13 combined pair setups. Both "followed" the instruction. Both are wrong.

Math is **lossless**. `f(T) = N × (1 + P)` where N=8 and P=2 produces **exactly 24**. Always. No interpretation. No variance. No derailment.

---

## WHY IT WAS BUILT

### The Problem

The current workflow is:

```
idea → natural language spec → code
```

The human writes a spec in English. The agent reads the spec and writes code. The gap between "what the human meant" and "what the agent understood" is where **derailment happens**.

Real example from the Plutus project:
- Human wrote: "Each pair should mirror DXY setups in inverse direction"
- Agent interpreted: "Generate lots of DXY setups and some pair setups"
- Result: 40 DXY setups, 13 combined EU/GU setups (should have been 8/8/8 = 24 total)
- The agent wasn't "wrong" — it interpreted ambiguous language differently than intended

### The Solution

The new workflow is:

```
idea → mathematical pseudocode → spec → code → test
```

The human writes math FIRST. The math is the spec. The natural language is just commentary. The code implements the math. The test proves the code satisfies the math.

```
f(T) = N × (1 + P)

Where:
  N = |verified_dxy_setups| = 8
  P = |non_dxy_pairs| = 2
  f(T) = 8 × 3 = 24

Invariant: |all_setups| = 24
If |all_setups| ≠ 24 → ABORT
```

This produces **exactly 24 setups**. Not 23. Not 25. Not 40. Twenty-four. Every time. Because math doesn't have interpretation gaps.

---

## HOW IT IS EXPECTED TO BE USED

### Before you write any code

1. **Identify the logic structure** — What kind of problem is this? (filtering? scoring? sequencing? validation?)
2. **Write the math** — Express the logic as a mathematical formula, inequality, invariant, or function
3. **Write the spec** — Translate the math into implementation instructions (the natural language is COMMENTARY on the math, not the other way around)
4. **Write the code** — Implement the math in TypeScript/Python
5. **Write the test** — Verify the code satisfies the math

### The math is the SOURCE OF TRUTH

When the natural language spec and the math disagree, **the math wins**. The natural language is commentary. The math is the law.

If the spec says "each pair should have about 8 setups" but the math says `|setups(pair)| = N`, the code must produce **exactly N** — not "about N." Not "roughly N." Exactly N.

### The 20 structures

The document teaches 20 mathematical structures. Each structure is a TOOL for a specific type of problem:

| If the problem is... | Use... | Example |
|---|---|---|
| "How many outputs?" | Combinatorics | `f(T) = N(1+P)` |
| "This must always be true" | Invariants | `∀ setup: sl ∈ [5, 15]` |
| "Filter out bad items" | Set Theory | `Allowed = U ∩ P ∩ T` |
| "Score from factors" | Linear Combination | `S = Σ wᵢxᵢ` |
| "If X then Y" | Logical Implication | `BS ∧ ZFP<20% → RWL` |
| "Between X and Y" | Inequalities | `5 ≤ sl ≤ 15` |
| "Depending on X" | Piecewise Function | `f(x) = {y₁ if c₁, ...}` |
| "Next from current" | Recurrence | `aₙ₊₁ = f(aₙ)` |
| "All must pass" | Boolean AND | `CS2 ∧ CS5 ∧ CS7` |
| "Risk vs reward" | Expected Value | `EV = P(TP)×gain - P(SL)×loss` |
| "Grid of pairs × days" | Matrix | `M[pair][day] = shape` |
| "X before Y" | Graph (DAG) | `(DXY, EUR/USD) ∈ E` |
| "Total across entries" | Series | `Σ RRRᵢ × sizeᵢ` |
| "Must be valid" | Domain/Range | `confidence ∈ [0, 100]` |
| "Gets better" | Monotonicity | `confluence↑ → confidence↑` |
| "Remove duplicates" | Equivalence | `s₁ ~ s₂ ⟺ same key` |
| "A better than B" | Partial Order | `GOD_TIER ≻ HIGH` |
| "How far?" | Vector Distance | `d = |entry - spot| / pip` |
| "Find the best" | Optimization | `minimize Loss` |
| "Pipeline stages" | Composition | `f ∘ g ∘ h` |

### The symbol cheat sheet

The document includes a full mapping of math symbols to code:

| Math | Code |
|---|---|
| `∀` (for all) | `array.every(x => ...)` |
| `∃` (there exists) | `array.some(x => ...)` |
| `∈` (element of) | `set.has(x)` |
| `∩` (intersection) | `array.filter(x => other.includes(x))` |
| `Σ` (sum) | `array.reduce((a, b) => a + b, 0)` |
| `∧` (AND) | `a && b` |
| `→` (implies) | `if (a) assert(b)` |
| `≤` `≥` | `<=` `>=` |
| `f: A → B` | `function f(x: A): B` |

---

## WHAT YOU SHOULD DO AFTER READING

### When writing specs

**Before** writing any natural language spec, write the math:
```
f(T) = N × (1 + P)
N = 8, P = 2
f(T) = 24
Invariant: |all_setups| = 24
```

**Then** add natural language as commentary:
```
The pipeline must produce 24 total setups (8 per pair × 3 pairs).
Each non-DXY pair's setups must be inversely correlated to DXY.
If the total ≠ 24, abort.
```

### When writing code

Implement the math **exactly**. The math is the contract:
```typescript
const expected = dxyCount * (1 + nonDxyPairs); // f(T) = N(1+P)
if (allSetups.length !== expected) {
  throw new Error(`COMBINATORIAL VIOLATION: ${allSetups.length} ≠ ${expected}`);
}
```

### When reviewing code

Check that every natural language rule has a corresponding mathematical expression. If a rule can't be expressed as math, it's ambiguous and will cause derailment.

### When an agent derails

Look for the missing math. The derailment happened because a rule was expressed in natural language instead of math. Find the rule, express it as math, add it as an invariant.

---

## THE ONE PRINCIPLE

**Math is the spec. Code is the implementation. Tests are the proof.**

If the math says `f(T) = 3N`, the code must produce `3N`, and the test must verify `3N`. No interpretation. No ambiguity. No derailment.

---

## NOW READ THE DOCUMENT

Read `MATHEMATICAL_PSEUDOCODE_POWERED_ENGINEERING.md` in full. It contains:
- 20 mathematical structures with Plutus codebase examples
- A cheat sheet mapping every math symbol to its code equivalent
- A workflow guide for idea → math → spec → code → test
- A quick reference table for "which math structure for which problem"

**Do not skim it. Do not skip sections. Every structure has a concrete Plutus example that you will encounter in the codebase.**
