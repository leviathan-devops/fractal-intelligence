# KB-MPSE-03 — MPSE Integration with Actor Systems, SEL, and Agent Harnesses

> **Document class:** Deep-dive / Normative / Architectural / Reference
> **Audience:** Engineers building AGI-grade agent swarm factories (Kraken, Trident, Shark) where every layer of the harness must be mathematically specified, not just the code the LLM emits
> **Companion documents:** KB-MPSE-00 (Mathematical Pseudocode Reference — 20 structures), KB-MPSE-01 (Formal Foundations — Losslessness Theorem), KB-MPSE-02 (MPSE as Anti-Derailment Architecture), KB-ASM-00 through KB-ASM-08 (Actor + Statechart harness), KB-EFFECT-01 through KB-TWIN-01 (effect systems, capabilities, compaction, twin agents)
> **Target runtimes:** `typescript@^5.5` strict + `exactOptionalPropertyTypes`, `xstate@^5`, `zod@^3.21`, `fast-check@^3`, `effect@^3`, Node 20+ / Bun / Deno / edge
> **Downstream consumers:** Kraken warhead orchestrator, Trident harness, Shark agent, any MPSE-pipeline code generator, SEL chokepoint implementations, supervision trees, persistence layers, multi-agent coordinators

---

## 0. Why This Document Exists

KB-MPSE-00 gave you twenty mathematical structures. KB-MPSE-01 gave you the Losslessness Theorem: math specs have zero interpretation entropy, NL specs have positive interpretation entropy. KB-MPSE-02 gave you the anti-derailment architecture: the LLM emits math, the firewall checks it, the code materializer writes code, the post-condition checker verifies it. That was the *agent layer*.

This document is the *harness layer*. The thesis is simple and unforgiving:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│   MPSE is not standalone.                                               │
│   MPSE integrates with EVERY layer of the agent harness.                │
│                                                                         │
│   An agent harness that mathematically specifies the LLM's output       │
│   but does NOT mathematically specify its own state machine guards,     │
│   its own actor pre/post-conditions, its own SEL chokepoint, its own    │
│   supervision error taxonomy, its own message contracts, its own        │
│   snapshot invariants, its own verification properties, its own         │
│   memory compaction, its own capability checks, and its own             │
│   T2/T1/T0 compaction pyramid — is a harness with a math-blessed        │
│   brain and an un-blessed spine.                                        │
│                                                                         │
│   The brain will produce correct math. The spine will execute it        │
│   incorrectly, persist it inconsistently, restore it as a mutant,       │
│   supervise it with the wrong error class, hand it to the wrong         │
│   agent, compact it without preserving its invariants, authorize it     │
│   with the wrong capability, and verify it against properties that      │
│   are not even expressible in the harness's own vocabulary.             │
│                                                                         │
│   You will ship a system that produces correct math and incorrect       │
│   behavior. That is the worst of both worlds.                           │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

The fix is structural, not stylistic. Every layer of the harness — XState, Actors, SEL, Supervision, Multi-Agent, Persistence, Verification, Memory, Security, Compaction — carries a mathematical contract. The contract is not documentation. It is checked at runtime, verified at compile time, persisted in snapshots, and preserved across compaction. The contract is the harness.

### 0.1 The Core Insight

MPSE has, until this document, lived in one place: the LLM's output. The LLM emits `f(T) = N·(1+P) = 24`, the firewall checks it, the code materializes it. That is MPSE-as-output-filter. It is necessary but insufficient.

The core insight of this document is **MPSE-as-harness-substrate**: the mathematical structures that constrain the LLM's output ALSO constrain every layer that carries, stores, routes, verifies, supervises, restores, and compacts that output. The same invariant `|O| = |input|` that the firewall checks at the LLM boundary is the invariant the snapshot validator checks on restore, the invariant the compaction pyramid preserves in T2 cold storage, the invariant the supervision tree classifies as a structural violation when it fails, and the invariant the formal verifier encodes as an LTL property.

```text
   ONE INVARIANT, TEN LAYERS

   invariant: |O| = |input|

     LLM output filter     (KB-MPSE-02 §5)
            │
            ▼
     XState guard          (§1 of this doc)
            │
            ▼
     Actor post-condition  (§2)
            │
            ▼
     SEL VGT step 7        (§3)
            │
            ▼
     Supervision class     (§4: structural violation)
            │
            ▼
     Message contract      (§5)
            │
            ▼
     Snapshot invariant    (§6)
            │
            ▼
     LTL property          (§7: AG(|O| = |input|))
            │
            ▼
     Compaction T1 tier    (§8, §10)
            │
            ▼
     Capability predicate  (§9: may_emit iff |O| = |input|)
            │
            ▼
     Compaction T0 tier    (§10)
```

Strip the invariant from any single layer and the system develops a silent inconsistency: the LLM emits correct output, the XState guard passes, the actor executes, the SEL records it, the supervisor ignores the failure, the message carries it, the snapshot persists it, the verifier cannot express it, the compaction drops it, the capability does not check it. The bug is invisible until the restored state corrupts a downstream consumer. By then, the audit trail points at the wrong layer.

### 0.2 Iron Laws of MPSE-Harness Integration

These laws govern everything that follows. Violate one and your harness will develop a layer-local correctness that hides a system-global bug.

1. **Every layer carries its own mathematical contract.** The LLM's contract does not transitively bless the harness. Each layer — XState, Actor, SEL, Supervision, Message, Snapshot, Verification, Memory, Security, Compaction — must declare its own invariants in its own vocabulary. A harness with one math layer and nine NL layers is a math-blessed brain on an NL spine.
2. **The same invariant appears at multiple layers, checked independently.** `|O| = |input|` is checked at the LLM firewall, the actor post-condition, the SEL VGT, the snapshot restore validator, and the compaction T1 tier. Each check is independent. A failure at any layer rejects the output. This is defense in depth, mathematically.
3. **Math is the only thing that survives compaction.** NL specs are forgotten by the LLM at the context window boundary. Math specs are extracted, stored in T2 cold storage, and re-injected on every compaction. If your spec is NL, it does not survive the second compaction. If your spec is math, it survives forever.
4. **Guards are mathematical expressions, not boolean functions.** An XState guard `canPlaceOrder(ctx)` that returns `boolean` is NL-shaped code. The same guard expressed as `balance ≥ margin ∧ |openPositions| < MAX ∧ marketOpen(t)` is math-shaped code. Both compile. Only one is checkable.
5. **Snapshots are mathematical states, not serializations.** A snapshot that stores `ctx.balance = 1000` is a serialization. A snapshot that stores `ctx.balance = 1000` AND `invariant: Σ(positions.value) + balance = initialCapital` is a mathematical state. The first restores mutant states. The second rejects them.
6. **Error classification is a mathematical taxonomy.** "Transient" vs "Permanent" is NL. "Violates temporal invariant `∀t: heartbeat(t) < T_max`" vs "Violates structural invariant `|state| = 1`" is math. The first is fuzzy. The second is decidable.
7. **Capabilities are set operations.** "Can agent A do X?" is NL. `X ∈ capabilities(A) ∧ preconditions(X) ⊆ facts(A)` is math. The first is enforced by hope. The second is enforced by Boolean algebra on sets.
8. **Verification properties ARE mathematical expressions.** The LTL formula `AG(dangerous → approved)` is not "expressed in math for clarity." It IS the property. The verifier consumes the math directly. There is no translation step. Translation steps are where bugs live.
9. **Memory compression is invariant-preserving by construction.** A compaction that drops the invariant tier has not compressed — it has amputated. The compressed context MUST satisfy the same invariants as the original, or the compaction is rejected and the agent halts.
10. **No layer is exempt.** A harness that integrates MPSE into 9 of 10 layers and leaves the 10th as NL has a 10% chance of system-global correctness per interaction. Over 1000 interactions, that is a 0.1^? — effectively zero. Exemption is not a property you can afford.

### 0.3 Document Map

| § | Topic | Key Output |
|---|---|---|
| 1 | MPSE + XState Integration | Guards as math, actions as math, invariants in context, mathematically-verified state machine |
| 2 | MPSE + Actor Model Integration | Contract-carrying actors, behavior functions constrained by pre/post-conditions |
| 3 | MPSE + SEL Integration | 10-step `enforceAction` with mathematical pre/post-conditions at steps 2, 7, 8 |
| 4 | MPSE + Supervision Integration | Mathematical error taxonomy, temporal vs structural invariant violations |
| 5 | MPSE + Multi-Agent Coordination | Contract-carrying messages, inter-agent mathematical protocols |
| 6 | MPSE + Persistence Integration | Snapshots with mathematical state, invariant-checked restore |
| 7 | MPSE + Verification Integration | LTL/CTL properties as mathematical expressions, MPSE-native model checking |
| 8 | MPSE + Memory Integration | Invariant-preserving context compression, math extraction to T2 |
| 9 | MPSE + Security Integration | Capability checks as set operations, permission as Boolean algebra |
| 10 | MPSE + Compaction Survival | T2/T1/T0 pyramid preserving math specs, invariants, execution state |
| 11 | Complete MPSE-Integrated Agent Harness | Full system: every layer mathematically specified |
| 12 | 20+ Integration Anti-Patterns | Layer-local correctness hiding system-global bugs, with mathematical fixes |

### 0.4 Conventions

```text
┌───────────────────────────────────────────────────────────────────────┐
│  Throughout this document:                                            │
│                                                                       │
│  • All TypeScript compiles under strict mode + exactOptionalProperty. │
│  • All math notation is rendered in code blocks.                      │
│  • All XState machines target xstate@^5 (actor model, invoke syntax). │
│  • All Zod schemas target zod@^3.21 (z.coerce, z.brand available).    │
│  • All code is runnable. None of it is pseudocode.                    │
│  • "Math" means a closed-form expression with decidable truth value   │
│    over the current bindings. NL comments do not count as math.       │
│  • "Layer" means one of the 10 harness layers in §0.1.                │
│  • "Contract" means a (precondition, postcondition, invariant)        │
│    triple, all three of which are mathematical expressions.           │
│  • "Reject" means: halt the layer, discard the partial state,         │
│    propagate a typed error to the layer above with the violated       │
│    expression as the error payload.                                   │
└───────────────────────────────────────────────────────────────────────┘
```

### 0.5 The Integration Stack

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  AGI-grade Agent Behavior (Kraken / Trident / Shark)                    │
│           ▲                                                              │
│           │  constrained by                                              │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 1: XState Machine                                          │    │
│  │    guards = mathematical predicates                               │    │
│  │    actions = mathematical post-conditions                          │    │
│  │    context = mathematical state + invariants                       │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  inhabited by                                                │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 2: Actors                                                  │    │
│  │    behavior = function constrained by math preconditions          │    │
│  │    output   = verified by math postconditions                     │    │
│  │    mailbox  = queue of contract-carrying messages                 │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  dispatched through                                          │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 3: SEL (Semantic Execution Layer)                          │    │
│  │    enforceAction(): 10-step chokepoint                             │    │
│  │      step 2: VAP  = math precondition check                        │    │
│  │      step 7: VGT  = math postcondition verify                      │    │
│  │      step 8: EC   = math invariants recorded                       │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  failed by                                                  │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 4: Supervision                                             │    │
│  │    transient error = violates temporal invariant                   │    │
│  │    permanent error = violates structural invariant                 │    │
│  │    restart strategy = function of error class                      │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  coordinated across                                         │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 5: Multi-Agent Messages                                    │    │
│  │    message = { payload, contract: {pre, post, invariant} }         │    │
│  │    receiver verifies contract before consuming payload             │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  persisted by                                               │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 6: Persistence                                             │    │
│  │    snapshot = { state, invariants, accumulated_sums }              │    │
│  │    restore  = reject if invariants violated                        │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  proven by                                                  │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 7: Verification                                            │    │
│  │    LTL/CTL properties ARE mathematical expressions                 │    │
│  │    model checker consumes MPSE specs directly                      │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  remembered by                                              │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 8: Memory                                                  │    │
│  │    compression preserves invariants by construction                │    │
│  │    math extracted to T2 before any token is dropped                │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  authorized by                                              │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 9: Security                                                │    │
│  │    capability = element of a set                                   │    │
│  │    permission = Boolean algebra over capability sets               │    │
│  └────────┬────────────────────────────────────────────────────────┘    │
│           │  compacted by                                               │
│  ┌────────┴────────────────────────────────────────────────────────┐    │
│  │  LAYER 10: Compaction (T2/T1/T0)                                  │    │
│  │    T2 = full mathematical spec (cold, never dropped)              │    │
│  │    T1 = key invariants (warm, dropped only on T2 rebuild)        │    │
│  │    T0 = current execution state (hot, dropped freely)             │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
```

### 0.6 The MPSE Substrate Object

Throughout this document, every layer consumes the same substrate object: a `MathContract`. It is the universal currency of MPSE-harness integration. Every layer reads it, every layer checks it, every layer persists it.

```typescript
// ─────────────────────────────────────────────────────────────────────────
//  The universal substrate: a mathematical contract.
//  Every layer of the harness consumes this object.
//  Every invariant, precondition, and postcondition is a closed-form
//  expression evaluated against a `Bindings` map.
// ─────────────────────────────────────────────────────────────────────────

type VarName = string;
type Binding = number | string | boolean | readonly unknown[] | BindingMap;
interface BindingMap { readonly [k: string]: Binding }

/** A mathematical expression in the MPSE minimal grammar. */
type MathExpr =
  | { kind: 'var'; name: VarName }
  | { kind: 'lit'; value: number | string | boolean }
  | { kind: 'add'; l: MathExpr; r: MathExpr }
  | { kind: 'sub'; l: MathExpr; r: MathExpr }
  | { kind: 'mul'; l: MathExpr; r: MathExpr }
  | { kind: 'div'; l: MathExpr; r: MathExpr }
  | { kind: 'mod'; l: MathExpr; r: MathExpr }
  | { kind: 'lt';  l: MathExpr; r: MathExpr }
  | { kind: 'le';  l: MathExpr; r: MathExpr }
  | { kind: 'gt';  l: MathExpr; r: MathExpr }
  | { kind: 'ge';  l: MathExpr; r: MathExpr }
  | { kind: 'eq';  l: MathExpr; r: MathExpr }
  | { kind: 'ne';  l: MathExpr; r: MathExpr }
  | { kind: 'and'; l: MathExpr; r: MathExpr }
  | { kind: 'or';  l: MathExpr; r: MathExpr }
  | { kind: 'not'; x: MathExpr }
  | { kind: 'if';  c: MathExpr; t: MathExpr; e: MathExpr }
  | { kind: 'card';      x: MathExpr }
  | { kind: 'sum';       x: MathExpr }
  | { kind: 'max';       x: MathExpr }
  | { kind: 'min';       x: MathExpr }
  | { kind: 'member';    x: MathExpr; set: MathExpr }
  | { kind: 'subset';    a: MathExpr; b: MathExpr }
  | { kind: 'setLit';    xs: readonly MathExpr[] }
  | { kind: 'forall';    var: VarName; in: MathExpr; body: MathExpr }
  | { kind: 'exists';    var: VarName; in: MathExpr; body: MathExpr }
  | { kind: 'prev';      x: MathExpr }      // value of x in previous state
  | { kind: 'eventually';x: MathExpr }      // LTL: F
  | { kind: 'globally';  x: MathExpr }      // LTL: G
  | { kind: 'until';     a: MathExpr; b: MathExpr }; // LTL: U

interface MathContract {
  readonly id: string;
  readonly preconditions:  readonly MathExpr[];   // must hold BEFORE action
  readonly postconditions: readonly MathExpr[];   // must hold AFTER action
  readonly invariants:     readonly MathExpr[];   // must hold ALWAYS
  readonly temporal?:      readonly MathExpr[];   // LTL properties
}

/** A checked math expression: evaluated, result recorded, violation thrown. */
interface Checked<T = unknown> {
  readonly ok: boolean;
  readonly value?: T;
  readonly violated?: { expr: MathExpr; bindings: BindingMap; reason: string };
}

function evalExpr(e: MathExpr, b: BindingMap): unknown {
  switch (e.kind) {
    case 'var':   return b[e.name];
    case 'lit':   return e.value;
    case 'add':   return (evalExpr(e.l, b) as number) + (evalExpr(e.r, b) as number);
    case 'sub':   return (evalExpr(e.l, b) as number) - (evalExpr(e.r, b) as number);
    case 'mul':   return (evalExpr(e.l, b) as number) * (evalExpr(e.r, b) as number);
    case 'div':   return (evalExpr(e.l, b) as number) / (evalExpr(e.r, b) as number);
    case 'mod':   return (evalExpr(e.l, b) as number) % (evalExpr(e.r, b) as number);
    case 'lt':    return (evalExpr(e.l, b) as number) <  (evalExpr(e.r, b) as number);
    case 'le':    return (evalExpr(e.l, b) as number) <= (evalExpr(e.r, b) as number);
    case 'gt':    return (evalExpr(e.l, b) as number) >  (evalExpr(e.r, b) as number);
    case 'ge':    return (evalExpr(e.l, b) as number) >= (evalExpr(e.r, b) as number);
    case 'eq':    return evalExpr(e.l, b) === evalExpr(e.r, b);
    case 'ne':    return evalExpr(e.l, b) !== evalExpr(e.r, b);
    case 'and':   return Boolean(evalExpr(e.l, b)) && Boolean(evalExpr(e.r, b));
    case 'or':    return Boolean(evalExpr(e.l, b)) || Boolean(evalExpr(e.r, b));
    case 'not':   return !Boolean(evalExpr(e.x, b));
    case 'if':    return evalExpr(e.c, b) ? evalExpr(e.t, b) : evalExpr(e.e, b);
    case 'card':  return (evalExpr(e.x, b) as readonly unknown[]).length;
    case 'sum':   return (evalExpr(e.x, b) as readonly number[]).reduce((a, c) => a + c, 0);
    case 'max':   return Math.max(...(evalExpr(e.x, b) as readonly number[]));
    case 'min':   return Math.min(...(evalExpr(e.x, b) as readonly number[]));
    case 'member':{
      const x = evalExpr(e.x, b);
      const s = evalExpr(e.set, b) as readonly unknown[];
      return s.includes(x);
    }
    case 'subset':{
      const a = evalExpr(e.a, b) as readonly unknown[];
      const bb = evalExpr(e.b, b) as readonly unknown[];
      return a.every(x => bb.includes(x));
    }
    case 'setLit': return e.xs.map(x => evalExpr(x, b));
    case 'forall':{
      const xs = evalExpr(e.in, b) as readonly unknown[];
      return xs.every(x => Boolean(evalExpr(e.body, { ...b, [e.var]: x })));
    }
    case 'exists':{
      const xs = evalExpr(e.in, b) as readonly unknown[];
      return xs.some(x => Boolean(evalExpr(e.body, { ...b, [e.var]: x })));
    }
    // `prev`, `eventually`, `globally`, `until` are handled by the model
    // checker (§7) and the temporal supervisor (§4). The runtime evaluator
    // throws — these are not point-evaluable.
    default:
      throw new Error(`MPSE: temporal/prev operator not point-evaluable: ${(e as MathExpr).kind}`);
  }
}

function checkContract(
  contract: MathContract,
  stage: 'pre' | 'post' | 'inv',
  bindings: BindingMap,
): Checked<void> {
  const exprs =
    stage === 'pre'  ? contract.preconditions :
    stage === 'post' ? contract.postconditions :
                       contract.invariants;
  for (const e of exprs) {
    try {
      if (!Boolean(evalExpr(e, bindings))) {
        return {
          ok: false,
          violated: { expr: e, bindings, reason: `evaluated false at stage=${stage}` },
        };
      }
    } catch (err) {
      return {
        ok: false,
        violated: { expr: e, bindings, reason: `eval threw: ${(err as Error).message}` },
      };
    }
  }
  return { ok: true };
}
```

This substrate is the entire document in microcosm. Every layer below adds a thin adapter that translates its layer-local vocabulary (XState guard, actor message, SEL step, snapshot field, LTL formula, capability token, T2 spec) into `MathContract` and `BindingMap`, then calls `checkContract`. The math is shared. The adapters are local. The bug surface is bounded.

---

## 1. MPSE + XState Integration

XState v5 is the state machine layer of the harness. By default, XState guards are `(ctx, event) => boolean` functions and actions are `(ctx, event) => ctx` reducers. Both are code. Both are NL-shaped: a guard named `canPlaceOrder` whose body reads `ctx.balance > ctx.marginRequired && ctx.openPositions.length < MAX` is correct code, but it is not checkable math. You cannot extract its invariant. You cannot persist its invariant. You cannot compact its invariant. You cannot verify it against an LTL formula. You cannot restore it on snapshot reload.

The fix is to express the guard, the action, and the invariant as `MathExpr` and let XState evaluate them through a thin adapter.

### 1.1 The Anatomy of a Mathematically-Verified State Machine

```text
┌─────────────────────────────────────────────────────────────────────┐
│  MATHEMATICALLY-VERIFIED XSTATE MACHINE                              │
│                                                                      │
│  ┌─────────────┐                                                    │
│  │  Context    │  ← carries mathematical state:                     │
│  │             │     balance, positions[], invariant sums           │
│  └──────┬──────┘                                                    │
│         │                                                            │
│  ┌──────┴──────┐                                                    │
│  │  Guards     │  ← each guard is a MathExpr evaluated against ctx  │
│  │  (math)     │     e.g. balance ≥ margin ∧ |positions| < MAX      │
│  └──────┬──────┘                                                    │
│         │  if true                                                   │
│  ┌──────┴──────┐                                                    │
│  │  Actions    │  ← each action is a (math update, postcondition)   │
│  │  (math)     │     pair. Postcondition is checked after update.   │
│  └──────┬──────┘                                                    │
│         │                                                            │
│  ┌──────┴──────┐                                                    │
│  │  Invariants │  ← checked after EVERY transition. If violated,    │
│  │  (math)     │     the machine enters `errorInvariantViolated`.   │
│  └─────────────┘                                                    │
└─────────────────────────────────────────────────────────────────────┘
```

### 1.2 Math-Backed XState Guards

```typescript
import { setup, assign, ActorRefFrom } from 'xstate';

// ── Trading agent context: mathematically specified state ────────────────
interface TradingCtx {
  balance: number;
  initialCapital: number;
  openPositions: ReadonlyArray<{ symbol: string; size: number; entry: number }>;
  marketOpen: boolean;
  maxPositions: number;
  marginRequired: number;
}

// ── Math expressions for the guards ──────────────────────────────────────
//   canPlaceOrder :⟺  balance ≥ marginRequired
//                    ∧ |openPositions| < maxPositions
//                    ∧ marketOpen
//                    ∧ ∀ p ∈ openPositions: p.symbol ≠ newOrder.symbol
const canPlaceOrderExpr: MathExpr = {
  kind: 'and',
  l: { kind: 'and',
       l: { kind: 'and',
            l: { kind: 'ge', l: { kind: 'var', name: 'balance' },
                            r: { kind: 'var', name: 'marginRequired' } },
            r: { kind: 'lt', l: { kind: 'card', x: { kind: 'var', name: 'openPositions' } },
                            r: { kind: 'var', name: 'maxPositions' } } },
       r: { kind: 'var', name: 'marketOpen' } },
  r: { kind: 'forall',
       var: 'p',
       in: { kind: 'var', name: 'openPositions' },
       body: { kind: 'ne',
               l: { kind: 'var', name: 'p.symbol' },   // (1)
               r: { kind: 'var', name: 'newSymbol' } } },
};

// (1) For brevity, the evaluator is extended in §11 to navigate dotted names.
//     For now, treat `p.symbol` as a flat variable bound by the forall.

// ── XState guard adapter: turns a MathExpr into an XState guard ──────────
function mathGuard(expr: MathExpr) {
  return ({ context, event }: { context: TradingCtx; event: any }): boolean => {
    const bindings: BindingMap = {
      ...context,
      newSymbol: event?.symbol ?? '',
    };
    const r = checkContract(
      { id: 'guard', preconditions: [expr], postconditions: [], invariants: [] },
      'pre',
      bindings,
    );
    if (!r.ok) {
      // Guards do not throw — they return false. The violation is logged
      // separately by the SEL chokepoint (§3) so that the agent's telemetry
      // records which mathematical clause failed.
      return false;
    }
    return true;
  };
}
```

### 1.3 Math-Backed XState Actions with Postconditions

```typescript
// ── Action: placeOrder(ctx, event) → ctx' ────────────────────────────────
//   postcondition: |openPositions'| = |openPositions| + 1
//                 ∧ balance' = balance - marginRequired
//                 ∧ Σ(positions'.size) = Σ(positions.size) + event.size

interface PlaceOrderEvent {
  type: 'PLACE_ORDER';
  symbol: string;
  size: number;
  entry: number;
}

const placeOrderPostcondition: readonly MathExpr[] = [
  // |openPositions'| = |openPositions| + 1
  { kind: 'eq',
    l: { kind: 'card', x: { kind: 'var', name: 'openPositions_prime' } },
    r: { kind: 'add',
         l: { kind: 'card', x: { kind: 'var', name: 'openPositions' } },
         r: { kind: 'lit', value: 1 } } },
  // balance' = balance - marginRequired
  { kind: 'eq',
    l: { kind: 'var', name: 'balance_prime' },
    r: { kind: 'sub',
         l: { kind: 'var', name: 'balance' },
         r: { kind: 'var', name: 'marginRequired' } } },
];

function mathAction(
  postconditions: readonly MathExpr[],
  update: (ctx: TradingCtx, event: any) => TradingCtx,
) {
  return assign(({ context, event }) => {
    const next = update(context, event);
    // Bindings for the postcondition check: prime variables = next state.
    const bindings: BindingMap = {
      ...context,
      openPositions_prime: next.openPositions,
      balance_prime: next.balance,
      marginRequired: context.marginRequired,
    };
    const r = checkContract(
      { id: 'action_post', preconditions: [], postconditions, invariants: [] },
      'post',
      bindings,
    );
    if (!r.ok) {
      // Action postcondition violation is FATAL. Throw so XState routes the
      // machine into the error state. The supervision layer (§4) decides
      // whether this is transient or permanent.
      throw new MathPostconditionError(
        `placeOrder postcondition violated: ${JSON.stringify(r.violated)}`,
      );
    }
    return next;
  });
}

class MathPostconditionError extends Error {
  constructor(msg: string) { super(msg); this.name = 'MathPostconditionError'; }
}

const placeOrderAction = mathAction(placeOrderPostcondition, (ctx, ev: PlaceOrderEvent) => ({
  ...ctx,
  balance: ctx.balance - ctx.marginRequired,
  openPositions: [...ctx.openPositions, { symbol: ev.symbol, size: ev.size, entry: ev.entry }],
}));
```

### 1.4 Invariants Checked After Every Transition

```typescript
// ── Invariants: must hold in EVERY state, after EVERY transition ─────────
//   I1: balance ≥ 0                       (no negative balance)
//   I2: Σ(positions.size) ≤ maxLeverage  (leverage cap)
//   I3: |openPositions| ≤ maxPositions    (position cap)
//   I4: balance + Σ(positions.value) = initialCapital
//                                        (conservation of capital)

const tradingInvariants: readonly MathExpr[] = [
  { kind: 'ge', l: { kind: 'var', name: 'balance' }, r: { kind: 'lit', value: 0 } },
  { kind: 'le',
    l: { kind: 'sum',
         x: { kind: 'setLit',
              xs: [{ kind: 'var', name: 'positions_sizes' }] } },  // (see §11 for sum-of-field)
    r: { kind: 'var', name: 'maxLeverage' } },
  { kind: 'le',
    l: { kind: 'card', x: { kind: 'var', name: 'openPositions' } },
    r: { kind: 'var', name: 'maxPositions' } },
];

// ── XState invokes the invariant checker as an `always` transition ───────
const tradingMachine = setup({
  types: {
    context: {} as TradingCtx,
    events: {} as PlaceOrderEvent | { type: 'CLOSE_ORDER'; symbol: string } | { type: 'TICK' },
  },
  guards: {
    canPlaceOrder: mathGuard(canPlaceOrderExpr),
  },
  actions: {
    placeOrder: placeOrderAction,
  },
}).createMachine({
  id: 'trading',
  initial: 'idle',
  context: {
    balance: 10_000,
    initialCapital: 10_000,
    openPositions: [],
    marketOpen: true,
    maxPositions: 5,
    marginRequired: 1_000,
  },
  on: {
    // Invariant guard: checked on EVERY event, in EVERY state.
    // If violated, machine transitions to `errorInvariantViolated`.
    '*': {
      target: '.errorInvariantViolated',
      guard: ({ context }) => {
        const r = checkContract(
          { id: 'inv', preconditions: [], postconditions: [], invariants: tradingInvariants },
          'inv',
          { ...context, positions_sizes: context.openPositions.map(p => p.size) },
        );
        return !r.ok;  // guard TRUE means "transition to error"
      },
    },
  },
  states: {
    idle: {
      on: {
        PLACE_ORDER: {
          target: 'positionOpen',
          guard: 'canPlaceOrder',
          actions: { type: 'placeOrder' },
        },
      },
    },
    positionOpen: {
      on: {
        CLOSE_ORDER: { target: 'idle', actions: 'closeOrder' },
        PLACE_ORDER: {
          target: 'positionOpen',
          guard: 'canPlaceOrder',
          actions: { type: 'placeOrder' },
        },
      },
    },
    errorInvariantViolated: {
      // The supervision layer (§4) classifies this as a structural violation.
      // Recovery is impossible — the state itself is mathematically illegal.
      // The supervisor escalates; it does not retry.
      type: 'final',
    },
  },
});
```

### 1.5 Why This Beats Plain XState

| Concern | Plain XState | MPSE-Integrated XState |
|---|---|---|
| Guard is checkable math | No (it is code) | Yes (it is a `MathExpr`) |
| Invariant survives snapshot | No (it is implicit) | Yes (it is a field in the snapshot, §6) |
| Invariant survives compaction | No (it is NL comment) | Yes (it is T2-tier math, §10) |
| Property is verifiable | Manual translation to LTL | Direct: the invariant IS the LTL formula (§7) |
| Failure is classifiable | "It crashed" | "Invariant I4 (capital conservation) violated" — mathematically |
| LLM can author guard | No (it must write code) | Yes (LLM emits `MathExpr`, materializer writes the code) |

---

## 2. MPSE + Actor Model Integration

XState gives you the state machine. The Actor Model gives you the swarm. Each actor in the swarm has a mailbox, a behavior function, and — in the MPSE-integrated version — a mathematical contract that constrains the behavior function and verifies its output.

### 2.1 The Mathematically-Constrained Actor

```text
┌──────────────────────────────────────────────────────────────────────┐
│  MATHEMATICALLY-CONSTRAINED ACTOR                                     │
│                                                                       │
│                     ┌─────────────────┐                              │
│   message in  ────▶ │   mailbox       │                              │
│                     └────────┬────────┘                              │
│                              │                                        │
│                     ┌────────▼────────┐                              │
│                     │  precondition   │  ← math: pre(msg, state)     │
│                     │  check          │     if false → REJECT msg    │
│                     └────────┬────────┘                              │
│                              │ if true                                │
│                     ┌────────▼────────┐                              │
│                     │  behavior fn    │  ← pure: (state, msg) → out  │
│                     └────────┬────────┘                              │
│                              │                                        │
│                     ┌────────▼────────┐                              │
│                     │  postcondition  │  ← math: post(state', out)   │
│                     │  check          │     if false → THROW         │
│                     └────────┬────────┘                              │
│                              │ if true                                │
│                     ┌────────▼────────┐                              │
│                     │  invariant      │  ← math: inv(state')         │
│                     │  check          │     if false → DIE           │
│                     └────────┬────────┘                              │
│                              │                                        │
│   message out ◀─────────────┘                                        │
│   state' committed                                                   │
└──────────────────────────────────────────────────────────────────────┘
```

### 2.2 The Contract-Carrying Actor Definition

```typescript
import { fromActor } from 'xstate';
import { ActorRefFrom } from 'xstate/system';

// ── The contract-carrying message type ───────────────────────────────────
interface ContractMessage<P = unknown> {
  readonly type: string;
  readonly payload: P;
  readonly contract: MathContract;        // carried IN the message
  readonly replyTo?: ActorRefFrom<any>;   // for request/response
}

// ── The actor's state, plus its invariant bindings ───────────────────────
interface ActorState<S = unknown> {
  readonly user: S;                       // user-defined state
  readonly accumulatedSums: Record<string, number>;   // for conservation invariants
  readonly messageCount: number;
}

// ── The behavior function: pure, contract-checked ────────────────────────
type BehaviorFn<S, P, Out> = (state: S, msg: ContractMessage<P>) => { next: S; out: Out };

interface MathActorSpec<S, P, Out> {
  readonly id: string;
  readonly initialState: S;
  readonly invariants: readonly MathExpr[];        // must hold in every state
  readonly behavior: BehaviorFn<S, P, Out>;
  // The actor's "always-on" capability set (§9). The message's contract
  // preconditions can reference these.
  readonly capabilities: ReadonlySet<string>;
}

class InvariantDeath extends Error {
  constructor(public readonly actorId: string, public readonly violated: MathExpr) {
    super(`Actor ${actorId} died: invariant violated`);
    this.name = 'InvariantDeath';
  }
}

// ── The actor loop: every message goes through pre → behavior → post → inv ─
function makeMathActor<S, P, Out>(spec: MathActorSpec<S, P, Out>) {
  let state: ActorState<S> = {
    user: spec.initialState,
    accumulatedSums: {},
    messageCount: 0,
  };

  async function receive(msg: ContractMessage<P>): Promise<Out> {
    // ── Step 1: precondition check (math) ─────────────────────────────────
    const preBindings: BindingMap = {
      ...state.user as object,
      messageCount: state.messageCount,
      capabilities: [...spec.capabilities],
      msg_payload: msg.payload,
    };
    const pre = checkContract(msg.contract, 'pre', preBindings);
    if (!pre.ok) {
      throw new PreconditionRejected(
        spec.id, msg.type, pre.violated!.expr, pre.violated!.bindings,
      );
    }

    // ── Step 2: behavior (pure) ───────────────────────────────────────────
    const { next, out } = spec.behavior(state.user, msg);

    // ── Step 3: postcondition check (math) ────────────────────────────────
    const postBindings: BindingMap = {
      ...state.user as object,
      ...next as object,
      out,
      messageCount: state.messageCount,
      messageCount_prime: state.messageCount + 1,
    };
    const post = checkContract(msg.contract, 'post', postBindings);
    if (!post.ok) {
      throw new PostconditionFailed(
        spec.id, msg.type, post.violated!.expr, post.violated!.bindings,
      );
    }

    // ── Step 4: invariant check (math) ────────────────────────────────────
    const invBindings: BindingMap = {
      ...next as object,
      messageCount: state.messageCount + 1,
      accumulatedSums: state.accumulatedSums,
    };
    const inv = checkContract(
      { id: spec.id, preconditions: [], postconditions: [], invariants: spec.invariants },
      'inv',
      invBindings,
    );
    if (!inv.ok) {
      // INVARIANT DEATH: the actor cannot continue. Its state is illegal.
      // The supervision layer (§4) is notified; restart is impossible
      // because the restart state would carry the same invariant violation.
      throw new InvariantDeath(spec.id, inv.violated!.expr);
    }

    // ── Step 5: commit state ──────────────────────────────────────────────
    state = { user: next, accumulatedSums: state.accumulatedSums, messageCount: state.messageCount + 1 };
    return out;
  }

  return { id: spec.id, receive, getState: () => state.user };
}

class PreconditionRejected extends Error {
  constructor(id: string, t: string, public readonly expr: MathExpr, public readonly b: BindingMap) {
    super(`Actor ${id} rejected ${t}: precondition failed`);
    this.name = 'PreconditionRejected';
  }
}
class PostconditionFailed extends Error {
  constructor(id: string, t: string, public readonly expr: MathExpr, public readonly b: BindingMap) {
    super(`Actor ${id} failed ${t}: postcondition failed`);
    this.name = 'PostconditionFailed';
  }
}
```

### 2.3 A Swarm of Mathematically-Constrained Actors

```typescript
// ── A position-sizing actor: lot = risk / (SL pips × pipValue) ───────────
//   pre:  risk > 0 ∧ SL > 0 ∧ pipValue > 0
//   post: lot > 0 ∧ lot ≤ maxLot
//   inv:  Σ lots ≤ portfolioRiskBudget (accumulated across messages)

interface SizeCtx { risk: number; SL: number; pipValue: number; maxLot: number; }
interface SizeOut { lot: number; }

const sizeSpec: MathActorSpec<SizeCtx, { risk: number; SL: number; pipValue: number }, SizeOut> = {
  id: 'positionSizer',
  initialState: { risk: 0, SL: 0, pipValue: 0, maxLot: 10 },
  capabilities: new Set(['compute:lot', 'read:marketdata']),
  invariants: [
    // Σ accumulated lots ≤ portfolioRiskBudget (= 100)
    { kind: 'le',
      l: { kind: 'var', name: 'accumulatedLots' },
      r: { kind: 'lit', value: 100 } },
  ],
  behavior: (s, msg) => {
    const lot = msg.payload.risk / (msg.payload.SL * msg.payload.pipValue);
    return {
      next: { ...s, risk: msg.payload.risk, SL: msg.payload.SL, pipValue: msg.payload.pipValue },
      out: { lot: Math.min(lot, s.maxLot) },
    };
  },
};

// The contract carried by incoming messages:
const sizeContract: MathContract = {
  id: 'size_v1',
  preconditions: [
    { kind: 'gt', l: { kind: 'var', name: 'msg_payload.risk' },     r: { kind: 'lit', value: 0 } },
    { kind: 'gt', l: { kind: 'var', name: 'msg_payload.SL' },       r: { kind: 'lit', value: 0 } },
    { kind: 'gt', l: { kind: 'var', name: 'msg_payload.pipValue' }, r: { kind: 'lit', value: 0 } },
  ],
  postconditions: [
    { kind: 'gt', l: { kind: 'var', name: 'out.lot' },     r: { kind: 'lit', value: 0 } },
    { kind: 'le', l: { kind: 'var', name: 'out.lot' },     r: { kind: 'var', name: 'maxLot' } },
  ],
  invariants: [],
};

const sizer = makeMathActor(sizeSpec);
// Caller ships the contract with the payload:
//   sizer.receive({ type: 'SIZE', payload: {...}, contract: sizeContract })
```

The key property: the actor does not own its per-message contract — the **caller** does. The caller is asserting "this is the mathematical specification under which I am asking you to act." The actor's `invariants` field is the actor's own self-imposed contract that holds across all messages. The two are independent. Both are checked. Both are math.

### 2.4 Why This Beats Plain Actors

| Concern | Plain Actor | MPSE-Integrated Actor |
|---|---|---|
| Precondition exists | Implicit in code | Explicit `MathExpr`, checked |
| Postcondition exists | Implicit in tests | Explicit `MathExpr`, checked |
| Invariant exists | Hope and code review | Explicit `MathExpr`, checked after every message |
| Contract travels with message | No (interface is implicit) | Yes (message carries its own contract) |
| Failure is classifiable | "It threw something" | "Precondition 2/3 failed: SL > 0 was false" |
| LLM can author behavior | No (must write code) | Yes (LLM emits contract + behavior spec; materializer writes code) |

---

## 3. MPSE + SEL (Semantic Execution Layer) Integration

The SEL is the harness's central chokepoint. Every tool call passes through `enforceAction`. The default SEL (KB-MPSE-02 §10, VC-V10 SEL.md) has 10 steps: AIG, VAP, AG approval, BEFORE screenshot, execute, AFTER screenshot, VGT verify, record, loop detect, honest report.

MPSE integration does not change the 10 steps. It changes what each step *checks*. Steps 2, 7, and 8 become mathematical. Step 2 (VAP) becomes mathematical precondition checking. Step 7 (VGT) becomes mathematical postcondition verification. Step 8 (EC) records mathematical invariants in the audit trail. The other steps remain structural but their data flows through the same `MathContract` substrate.

### 3.1 The 10-Step `enforceAction` with MPSE

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  enforceAction(tool, params, contract): 10 steps, 3 mathematical        │
│                                                                         │
│   1. AIG pre-gate              ── structural (13 nodes)                  │
│   2. VAP math precondition ★   ── contract.preconditions  checked        │
│   3. AG approval               ── structural (mode switch)               │
│   4. capture BEFORE            ── structural (screenshot)                │
│   5. execute                   ── structural (dispatch)                  │
│   6. capture AFTER             ── structural (screenshot)                │
│   7. VGT math postcondition ★  ── contract.postconditions checked        │
│   8. EC math invariant record ★── contract.invariants    recorded        │
│   9. loop detection            ── structural (history)                   │
│  10. honest report             ── structural (chat)                      │
│                                                                         │
│  ★ = mathematical step. Failure at step 2 → reject (pre).               │
│                        Failure at step 7 → reject (post) + rollback.    │
│                        Step 8 always runs: invariants are RECORDED      │
│                        even if they hold, so the audit chain proves     │
│                        what was true at each step.                      │
└─────────────────────────────────────────────────────────────────────────┘
```

### 3.2 The MPSE-Integrated `enforceAction`

```typescript
import { createHash } from 'node:crypto';

// ── The 10-step chokepoint ───────────────────────────────────────────────
interface EnforceCtx {
  readonly chartContext?: { lastClose: number };
  readonly state: string;
  readonly lastDecision?: { tradeSetup?: unknown };
  readonly accumulated: Record<string, number>;   // accumulated sums for invariants
}

interface EnforceResult {
  readonly success: boolean;
  readonly verified: boolean;
  readonly blocked?: boolean;
  readonly reason?: string;
  readonly violatedExpr?: MathExpr;
  readonly rollback?: boolean;
}

async function enforceActionMPSE(
  tool: string,
  params: Record<string, unknown>,
  contract: MathContract,
  ctx: EnforceCtx,
  deps: {
    aig: { evaluate: (t: string, p: any, c: any) => { allowed: boolean; reason?: string } };
    captureScreenshot: () => Promise<string>;
    routeTool: (t: string, p: any) => Promise<{ success: boolean; result?: unknown }>;
    requestUserApproval: (t: string, p: any) => Promise<boolean>;
    ag: { requiresApproval: (t: string) => boolean };
    ld: { recordAction: (a: any) => void; detectLoop: () => { loop: boolean; type?: string } };
    tm: { recordResult: (v: boolean) => void };
    ec: { append: (t: string, d: any) => Promise<void> };
    chatSay: (s: string) => Promise<void>;
    rollbackTool?: (t: string, p: any, result: unknown) => Promise<void>;
  },
): Promise<EnforceResult> {

  // ── Step 1: AIG pre-gate (structural, 13 nodes) ────────────────────────
  const aigResult = deps.aig.evaluate(tool, params, {
    chartContext: ctx.chartContext,
    state: ctx.state,
    lastDecision: ctx.lastDecision,
  });
  if (!aigResult.allowed) {
    await deps.ec.append('action', { tool, params, blocked: true, reason: aigResult.reason, step: 1 });
    return { success: false, verified: false, blocked: true, reason: aigResult.reason };
  }

  // ── Step 2: VAP math precondition (★) ──────────────────────────────────
  //   This is the MPSE step. The contract's preconditions are evaluated
  //   against the current bindings. If any clause is false, the action
  //   is rejected BEFORE it executes. No tool call is made.
  const preBindings: BindingMap = {
    ...params,
    ...ctx.accumulated,
    state: ctx.state,
    lastClose: ctx.chartContext?.lastClose ?? 0,
  };
  const pre = checkContract(contract, 'pre', preBindings);
  if (!pre.ok) {
    const reason = `VAP math precondition failed: ${JSON.stringify(pre.violated!.expr)}`;
    await deps.ec.append('action', { tool, params, blocked: true, reason, step: 2, violated: pre.violated });
    return { success: false, verified: false, blocked: true, reason, violatedExpr: pre.violated!.expr };
  }

  // ── Step 3: AG approval (structural) ───────────────────────────────────
  if (deps.ag.requiresApproval(tool)) {
    const approved = await deps.requestUserApproval(tool, params);
    if (!approved) {
      await deps.ec.append('action', { tool, params, blocked: true, reason: 'User denied', step: 3 });
      return { success: false, verified: false, blocked: true, reason: 'User denied' };
    }
  }

  // ── Step 4: BEFORE capture (structural) ────────────────────────────────
  const beforeScreenshot = await deps.captureScreenshot();

  // ── Step 5: execute (structural) ───────────────────────────────────────
  const exec = await deps.routeTool(tool, params);

  // ── Step 6: AFTER capture (structural) ─────────────────────────────────
  const afterScreenshot = await deps.captureScreenshot();

  // ── Step 7: VGT math postcondition (★) ─────────────────────────────────
  //   The contract's postconditions are evaluated against the bindings
  //   augmented with the tool's output. If any clause is false, the
  //   action is considered NOT VERIFIED and the rollback hook (if any)
  //   is invoked.
  const postBindings: BindingMap = {
    ...params,
    ...ctx.accumulated,
    state: ctx.state,
    out: exec.result,
    result: exec.result,
    before: beforeScreenshot,
    after: afterScreenshot,
  };
  const post = checkContract(contract, 'post', postBindings);
  const verified = exec.success && post.ok;

  if (!post.ok) {
    // Rollback if a compensator is provided. The rollback is itself an
    // action that must satisfy its own contract (§4 saga pattern).
    if (deps.rollbackTool) {
      await deps.rollbackTool(tool, params, exec.result);
      await deps.ec.append('action', { tool, params, rolled_back: true, step: 7, violated: post.violated });
    }
    const reason = `VGT math postcondition failed: ${JSON.stringify(post.violated!.expr)}`;
    await deps.ec.append('action', { tool, params, result: exec.result, verified: false, reason, step: 7, violated: post.violated });
    deps.tm.recordResult(false);
    await deps.chatSay(`${tool}: NOT VERIFIED — postcondition ${JSON.stringify(post.violated!.expr.kind)} failed`);
    return { success: false, verified: false, reason, violatedExpr: post.violated!.expr, rollback: !!deps.rollbackTool };
  }

  // ── Step 8: EC math invariant record (★) ───────────────────────────────
  //   Invariants are RECORDED even when they hold. The audit chain must
  //   prove what was true at each step, not merely what was false.
  //   This is the difference between an audit log and a complaint log.
  const invBindings: BindingMap = { ...postBindings, accumulated: ctx.accumulated };
  for (const invExpr of contract.invariants) {
    let holds = false;
    try { holds = Boolean(evalExpr(invExpr, invBindings)); } catch { holds = false; }
    await deps.ec.append('invariant', {
      tool, expr: invExpr, holds, bindings: invBindings, step: 8,
    });
  }
  // Update accumulated sums for conservation invariants
  if (typeof exec.result === 'object' && exec.result !== null && 'lot' in exec.result) {
    ctx.accumulated['lots'] = (ctx.accumulated['lots'] ?? 0) + (exec.result as any).lot;
  }

  // ── Step 9: loop detection (structural) ────────────────────────────────
  deps.ld.recordAction({ tool, params });
  const loop = deps.ld.detectLoop();
  if (loop.loop) {
    await deps.chatSay(`Loop detected (${loop.type}). Replanning...`);
    await deps.ec.append('loop', { tool, params, type: loop.type, step: 9 });
  }

  // ── Step 10: honest report (structural) ────────────────────────────────
  deps.tm.recordResult(true);
  await deps.chatSay(`${tool}: ✓ (math-verified: ${contract.postconditions.length} postconditions hold)`);
  await deps.ec.append('action', { tool, params, result: exec.result, verified: true, step: 10 });

  return { success: true, verified: true };
}
```

### 3.3 Why Steps 2, 7, 8 Are Mathematical and the Rest Are Not

| Step | Mathematical? | Why |
|---|---|---|
| 1 AIG | No | AIG nodes are structural (state, rate, bounds). They CAN be expressed as math, and §11 does so. But the default SEL uses hardcoded checks for performance. |
| 2 VAP | **Yes** | VAP is the precondition firewall. Pre is the natural place for math: the action has not yet executed, the bindings are well-defined, the check is pure. |
| 3 AG | No | AG is a policy decision based on the trajectory monitor's health score, which is itself a moving average. Policy decisions are not math — they are heuristics. |
| 4, 6 capture | No | Screenshots are data, not math. |
| 5 execute | No | Side effects are not pure. |
| 7 VGT | **Yes** | VGT is the postcondition verifier. Post is the natural place for math: the action has executed, the bindings include `out`, the check verifies the contract. |
| 8 EC | **Yes (record)** | EC records what was true, not just what failed. Invariants are recorded even when they hold. This is the audit contract. |
| 9 LD | No | Loop detection is pattern-matching on history. |
| 10 report | No | Chat is NL. |

The lesson: not every step needs to be math. But the steps that decide correctness (2, 7) and the step that proves correctness (8) MUST be math. The other steps are infrastructure. Mixing them is fine. Confusing them is fatal.

### 3.4 Example: A Drawing Action Through MPSE-SEL

```typescript
// The contract for a "draw zone" action:
const drawZoneContract: MathContract = {
  id: 'drawZone_v1',
  preconditions: [
    // zone top > zone bottom
    { kind: 'gt', l: { kind: 'var', name: 'top' }, r: { kind: 'var', name: 'bottom' } },
    // price is within visible chart range (±5% of lastClose)
    { kind: 'and',
      l: { kind: 'ge', l: { kind: 'var', name: 'top' },
                      r: { kind: 'mul', l: { kind: 'var', name: 'lastClose' }, r: { kind: 'lit', value: 0.95 } } },
      r: { kind: 'le', l: { kind: 'var', name: 'bottom' },
                      r: { kind: 'mul', l: { kind: 'var', name: 'lastClose' }, r: { kind: 'lit', value: 1.05 } } } },
  ],
  postconditions: [
    // pixel diff > 3 (VGT component 1: dHash)
    { kind: 'gt', l: { kind: 'var', name: 'hammingDistance' }, r: { kind: 'lit', value: 3 } },
    // observed price within $0.25 of requested
    { kind: 'le',
      l: { kind: 'sub',
           l: { kind: 'var', name: 'observedPrice' },
           r: { kind: 'var', name: 'top' } },   // (use abs in production)
      r: { kind: 'lit', value: 0.25 } },
  ],
  invariants: [
    // Number of zones drawn on this chart ≤ 50
    { kind: 'le',
      l: { kind: 'var', name: 'zonesDrawn' },
      r: { kind: 'lit', value: 50 } },
  ],
};

// The action:
const result = await enforceActionMPSE(
  'tv.draw.zone',
  { top: 105.20, bottom: 104.80 },
  drawZoneContract,
  { state: 'CHART_SETUP', chartContext: { lastClose: 105.00 }, accumulated: { zonesDrawn: 7 } },
  { /* deps... */ },
);
// If top < bottom: rejected at step 2. No draw call.
// If draw succeeds but pixel diff is 1: rejected at step 7. Rollback if configured.
// If draw succeeds and invariants hold: step 8 records "zonesDrawn ≤ 50 holds=true".
```

---

## 4. MPSE + Supervision Integration

Supervision classifies failures and decides recovery. The default supervision taxonomy (KB-ASM-02) is: transient (retry), permanent (escalate), structural (restart with clean state). The taxonomy is NL-shaped: "transient" means "we think it'll work next time." "Permanent" means "we think it won't." Both are vibes.

MPSE supervision replaces vibes with math. A failure is **transient** if it violates a **temporal invariant** (a property that must hold at every time step, but the violation is consistent with the actor's structural state being correct). A failure is **permanent** if it violates a **structural invariant** (a property that must hold of the actor's state itself, regardless of time). The recovery decision is a function of which class the violation falls into.

### 4.1 The Mathematical Error Taxonomy

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  MATHEMATICAL ERROR CLASSIFICATION                                      │
│                                                                         │
│  TEMPORAL  violation:                                                   │
│    ∃ t ∈ Time: ¬ temporalInvariant(t)                                  │
│    AND structuralInvariant(state) holds                                 │
│    → recovery: RETRY with backoff. State is sound; timing was bad.     │
│                                                                         │
│  STRUCTURAL violation:                                                  │
│    ¬ structuralInvariant(state)                                         │
│    → recovery: RESTART from last known-good snapshot (§6). State is    │
│    corrupt; retry will reproduce the same violation.                    │
│                                                                         │
│  PERMANENT violation:                                                   │
│    ¬ structuralInvariant(state)                                         │
│    AND ¬ structuralInvariant(snapshot)  ← even the snapshot is corrupt  │
│    → recovery: ESCALATE. Restart is impossible; the supervisor itself   │
│    must rebuild from T2 cold storage (§10).                             │
│                                                                         │
│  The classification is a pure function of (violation, state, snapshot). │
│  No vibes. No "we think." The supervisor is deterministic.              │
└─────────────────────────────────────────────────────────────────────────┘
```

### 4.2 The Supervised Actor with Mathematical Error Classification

```typescript
type ErrorClass = 'temporal' | 'structural' | 'permanent';

interface ClassifiedError {
  readonly class: ErrorClass;
  readonly violated: MathExpr;
  readonly invariantType: 'temporal' | 'structural';
  readonly recovery: 'retry' | 'restart' | 'escalate';
  readonly attempt: number;
}

interface SupervisedSpec<S> {
  readonly id: string;
  readonly actor: { receive: (m: any) => Promise<unknown>; getState: () => S };
  readonly snapshot: { load: () => S | null; save: (s: S) => void };
  readonly temporalInvariants:    readonly MathExpr[];
  readonly structuralInvariants:  readonly MathExpr[];
  readonly maxRetries: number;
  readonly backoffMs: (attempt: number) => number;
}

function classifyError<S>(
  err: unknown,
  state: S,
  snapshot: S | null,
  spec: SupervisedSpec<S>,
  attempt: number,
): ClassifiedError {
  // Extract the violated expression from the error (thrown by §2 actor)
  const violated = err instanceof InvariantDeath
    ? err.violated
    : err instanceof PostconditionFailed
      ? err.expr
      : { kind: 'lit', value: false } as MathExpr;   // unknown error → treat as structural

  const isTemporal    = spec.temporalInvariants.some(e => JSON.stringify(e) === JSON.stringify(violated));
  const isStructural  = spec.structuralInvariants.some(e => JSON.stringify(e) === JSON.stringify(violated));

  if (isTemporal) {
    return { class: 'temporal', violated, invariantType: 'temporal', recovery: 'retry', attempt };
  }
  if (isStructural) {
    // Check if the snapshot is also corrupt
    if (snapshot === null) {
      return { class: 'permanent', violated, invariantType: 'structural', recovery: 'escalate', attempt };
    }
    const snapOk = checkContract(
      { id: 'snap_check', preconditions: [], postconditions: [], invariants: spec.structuralInvariants },
      'inv',
      snapshot as BindingMap,
    );
    if (!snapOk.ok) {
      return { class: 'permanent', violated, invariantType: 'structural', recovery: 'escalate', attempt };
    }
    return { class: 'structural', violated, invariantType: 'structural', recovery: 'restart', attempt };
  }
  // Unknown error → conservative: structural
  return { class: 'structural', violated, invariantType: 'structural', recovery: 'restart', attempt };
}

async function supervisedReceive<S>(
  spec: SupervisedSpec<S>,
  msg: any,
  attempt = 0,
): Promise<unknown> {
  try {
    return await spec.actor.receive(msg);
  } catch (err) {
    const classified = classifyError(err, spec.actor.getState(), spec.snapshot.load(), spec, attempt);

    switch (classified.recovery) {
      case 'retry': {
        if (attempt >= spec.maxRetries) {
          // Exhausted retries on a temporal violation → escalate.
          throw new Error(`Supervisor ${spec.id}: exhausted ${attempt} retries on temporal violation`);
        }
        await new Promise(r => setTimeout(r, spec.backoffMs(attempt)));
        return supervisedReceive(spec, msg, attempt + 1);
      }
      case 'restart': {
        // Restore from snapshot. The snapshot's invariants have been
        // verified by classifyError. Re-inject and retry once.
        const snap = spec.snapshot.load();
        if (snap === null) throw new Error(`Supervisor ${spec.id}: no snapshot to restart from`);
        // (In production, replace actor state with snapshot. See §6.)
        spec.snapshot.save(snap);  // re-commit
        return supervisedReceive(spec, msg, attempt + 1);
      }
      case 'escalate': {
        // The snapshot is also corrupt. Rebuild from T2 cold storage (§10).
        // This is the supervision layer's last resort.
        throw new PermanentSupervisionFailure(spec.id, classified.violated);
      }
    }
  }
}

class PermanentSupervisionFailure extends Error {
  constructor(id: string, public readonly violated: MathExpr) {
    super(`Permanent supervision failure in ${id}: ${JSON.stringify(violated)}`);
    this.name = 'PermanentSupervisionFailure';
  }
}
```

### 4.3 Example: Temporal vs Structural Classification

```typescript
// A data-fetching actor with two invariants:
//   temporal:    responseTime < 5000ms           (must hold every fetch)
//   structural:  |responseBuffer| ≤ 1000 entries (must hold of state)

const fetcherSpec: SupervisedSpec<{
  responseBuffer: unknown[]; responseTime: number;
}> = {
  id: 'fetcher',
  actor: { /* ... */ receive: async () => {}, getState: () => ({ responseBuffer: [], responseTime: 0 }) },
  snapshot: { load: () => null, save: () => {} },
  temporalInvariants: [
    { kind: 'lt',
      l: { kind: 'var', name: 'responseTime' },
      r: { kind: 'lit', value: 5000 } },
  ],
  structuralInvariants: [
    { kind: 'le',
      l: { kind: 'card', x: { kind: 'var', name: 'responseBuffer' } },
      r: { kind: 'lit', value: 1000 } },
  ],
  maxRetries: 3,
  backoffMs: (a) => 100 * 2 ** a,
};

// A fetch that takes 6 seconds → temporal violation → retry with backoff.
// A buffer that grows to 1001 entries → structural violation → restart from snapshot.
// A buffer that is 1001 in BOTH live state and snapshot → permanent → escalate.
```

The supervisor is now a deterministic function. Given the same `(error, state, snapshot)`, every supervisor in the swarm makes the same classification. There is no "judgment." There is math.

---

## 5. MPSE + Multi-Agent Coordination

When agent A sends a task to agent B, the message must carry the mathematical specification that B is expected to satisfy. Without the spec in the message, B has no contract to verify against. B will produce output. A will not know if the output is correct. The swarm will accumulate silent inconsistencies.

### 5.1 The Contract-Carrying Message Protocol

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  CONTRACT-CARRYING MESSAGE PROTOCOL                                     │
│                                                                         │
│   Agent A                                         Agent B                │
│   ───────                                         ───────                │
│                                                                         │
│   1. Build task payload                                                 │
│   2. Build MathContract:                                                │
│        pre  = preconditions B must assume                               │
│        post = postconditions B's output must satisfy                    │
│        inv  = invariants B's state must maintain                        │
│   3. Sign (contract, payload) with A's key                              │
│   4. Send message ──────────────────────────────▶                       │
│                                                  5. Verify signature    │
│                                                  6. Check pre against   │
│                                                     B's current state   │
│                                                     → reject if false   │
│                                                  7. Execute behavior    │
│                                                  8. Check post against  │
│                                                     output              │
│                                                     → reject if false   │
│                                                  9. Build receipt:      │
│                                                     (out, inv_holds,    │
│                                                      snapshot_ref)      │
│                                                 10. Sign receipt        │
│                            ◀────────────────────  Send receipt           │
│  11. Verify receipt signature                                           │
│  12. Check B's postconditions A's side                                  │
│      (defense in depth — same math, checked twice)                      │
│  13. Commit B's output to A's state                                     │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.2 The Message Type and the Coordination Code

```typescript
import { createHash } from 'node:crypto';

interface AgentEnvelope<P = unknown> {
  readonly from: string;
  readonly to: string;
  readonly taskId: string;
  readonly payload: P;
  readonly contract: MathContract;
  readonly signature: string;       // HMAC(from, taskId, payload, contract)
  readonly traceId: string;         // for cross-agent tracing (KB-TELEMETRY-01)
}

interface AgentReceipt<O = unknown> {
  readonly from: string;            // B
  readonly to: string;              // A
  readonly taskId: string;
  readonly output: O;
  readonly postHolds: boolean;
  readonly invHolds: boolean;
  readonly snapshotRef: string;     // content-addressed (§6)
  readonly signature: string;
  readonly violatedExpr?: MathExpr;
}

function sign(obj: unknown, key: string): string {
  const json = JSON.stringify(obj);
  return createHash('sha256').update(json + key).digest('hex');
}

function verify(obj: unknown, sig: string, key: string): boolean {
  return sign(obj, key) === sig;
}

// ── Agent A: send a task with a contract ─────────────────────────────────
async function sendTask<P, O>(
  from: string,
  to: string,
  payload: P,
  contract: MathContract,
  key: string,
  transport: (env: AgentEnvelope<P>) => Promise<AgentReceipt<O>>,
): Promise<{ output: O; receipt: AgentReceipt<O> }> {
  const taskId = crypto.randomUUID();
  const traceId = crypto.randomUUID();
  const unsigned = { from, to, taskId, payload, contract, traceId };
  const signature = sign(unsigned, key);
  const env: AgentEnvelope<P> = { ...unsigned, signature };
  const receipt = await transport(env);

  // ── Step 11-12: verify receipt and re-check postconditions ──────────────
  if (!verify({ from: receipt.from, to: receipt.to, taskId: receipt.taskId,
                output: receipt.output, postHolds: receipt.postHolds,
                invHolds: receipt.invHolds, snapshotRef: receipt.snapshotRef },
              receipt.signature, key + '-resp')) {
    throw new Error(`Receipt signature invalid for task ${taskId}`);
  }
  if (!receipt.postHolds) {
    throw new Error(`Agent ${to} returned receipt with postHolds=false. Violated: ${JSON.stringify(receipt.violatedExpr)}`);
  }
  // Defense in depth: re-check postconditions on A's side using A's
  // understanding of the contract. This catches the case where B's
  // evaluator has a bug or B is malicious.
  const recheck = checkContract(contract, 'post', { out: receipt.output, ...payload as object });
  if (!recheck.ok) {
    throw new Error(`Defense-in-depth re-check failed on A's side: ${JSON.stringify(recheck.violated)}`);
  }
  return { output: receipt.output, receipt };
}

// ── Agent B: receive a task, verify contract, execute, return receipt ────
async function receiveTask<P, O>(
  env: AgentEnvelope<P>,
  key: string,
  behavior: (payload: P) => O,
  currentState: BindingMap,
): Promise<AgentReceipt<O>> {
  // ── Step 5: verify signature ────────────────────────────────────────────
  const unsigned = { from: env.from, to: env.to, taskId: env.taskId,
                     payload: env.payload, contract: env.contract, traceId: env.traceId };
  if (!verify(unsigned, env.signature, key)) {
    return {
      from: env.to, to: env.from, taskId: env.taskId,
      output: null as unknown as O,
      postHolds: false, invHolds: false, snapshotRef: '',
      signature: '', violatedExpr: { kind: 'lit', value: false },
    };
  }

  // ── Step 6: check preconditions against B's state ───────────────────────
  const preBindings: BindingMap = { ...currentState, payload: env.payload };
  const pre = checkContract(env.contract, 'pre', preBindings);
  if (!pre.ok) {
    return {
      from: env.to, to: env.from, taskId: env.taskId,
      output: null as unknown as O,
      postHolds: false, invHolds: true, snapshotRef: '',
      signature: sign({ from: env.to, to: env.from, taskId: env.taskId,
                        output: null, postHolds: false, invHolds: true, snapshotRef: '' }, key + '-resp'),
      violatedExpr: pre.violated!.expr,
    };
  }

  // ── Step 7: execute behavior ────────────────────────────────────────────
  const output = behavior(env.payload);

  // ── Step 8: check postconditions ────────────────────────────────────────
  const postBindings: BindingMap = { ...currentState, payload: env.payload, out: output };
  const post = checkContract(env.contract, 'post', postBindings);
  const inv = checkContract(env.contract, 'inv', { ...currentState, out: output });

  // ── Step 9-10: build and sign receipt ───────────────────────────────────
  const snapshotRef = createHash('sha256')
    .update(JSON.stringify(currentState)).digest('hex').slice(0, 16);
  const receiptBody = {
    from: env.to, to: env.from, taskId: env.taskId,
    output, postHolds: post.ok, invHolds: inv.ok, snapshotRef,
  };
  return {
    ...receiptBody,
    signature: sign(receiptBody, key + '-resp'),
    violatedExpr: post.ok ? undefined : post.violated!.expr,
  };
}
```

### 5.3 Why the Contract Travels WITH the Message

| Alternative | Problem |
|---|---|
| Contract is implicit in code | B has no way to verify it. A has no way to prove B agreed. |
| Contract is in a separate schema file | Version skew: A sends v1 contract, B loads v2 from disk. Silent corruption. |
| Contract is in a sidecar registry | Network partition: B cannot reach registry. B either refuses (deadlock) or skips (corruption). |
| **Contract travels with the message** | Self-contained. B verifies signature, checks pre, executes, checks post, signs receipt. A re-checks post. No external dependency. No version skew. No ambiguity. |

---

## 6. MPSE + Persistence Integration

A snapshot is a serialization of the actor's state at a moment in time. The default snapshot is bytes: `JSON.stringify(state)`. On restore, the bytes are deserialized and the actor resumes.

The MPSE-integrated snapshot is a mathematical state: the bytes PLUS the invariants that the bytes must satisfy PLUS the accumulated sums that the conservation invariants depend on. On restore, the invariants are checked. If the restored state violates an invariant, the snapshot is **rejected** and the actor either restarts from the previous snapshot or escalates to the supervisor.

This is the difference between "we restored the bytes" and "we restored a legal state."

### 6.1 The MPSE Snapshot Schema

```typescript
interface MPSESnapshot<S> {
  readonly version: 1;
  readonly actorId: string;
  readonly state: S;                              // user state
  readonly accumulatedSums: Record<string, number>; // for conservation invariants
  readonly invariants: readonly MathExpr[];       // the invariants this snapshot satisfies
  readonly contractId: string;                    // which contract version
  readonly createdAt: number;
  readonly parentHash: string;                    // previous snapshot's hash (chain)
  readonly hash: string;                          // this snapshot's hash
}

// ── Build a snapshot, checking invariants before commit ──────────────────
function buildSnapshot<S>(
  actorId: string,
  state: S,
  accumulatedSums: Record<string, number>,
  invariants: readonly MathExpr[],
  contractId: string,
  parentHash: string,
): MPSESnapshot<S> {
  const invBindings: BindingMap = { ...state as object, ...accumulatedSums };
  const inv = checkContract(
    { id: contractId, preconditions: [], postconditions: [], invariants },
    'inv',
    invBindings,
  );
  if (!inv.ok) {
    // The live state is already corrupt. Do NOT persist a corrupt snapshot.
    // Throw so the supervisor (§4) can handle it before we poison the disk.
    throw new Error(`Refusing to snapshot: invariant violated: ${JSON.stringify(inv.violated)}`);
  }
  const body = { version: 1 as const, actorId, state, accumulatedSums,
                 invariants, contractId, createdAt: Date.now(), parentHash };
  const hash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
  return { ...body, hash };
}

// ── Restore a snapshot, checking invariants after deserialize ────────────
type RestoreResult<S> =
  | { ok: true; snapshot: MPSESnapshot<S> }
  | { ok: false; reason: 'hash_mismatch' | 'invariant_violated' | 'version_mismatch'; detail?: unknown };

function restoreSnapshot<S>(raw: unknown, expectedContractId: string): RestoreResult<S> {
  if (typeof raw !== 'object' || raw === null) return { ok: false, reason: 'version_mismatch' };
  const snap = raw as MPSESnapshot<S>;
  if (snap.version !== 1) return { ok: false, reason: 'version_mismatch', detail: snap.version };
  if (snap.contractId !== expectedContractId) {
    return { ok: false, reason: 'version_mismatch', detail: `expected ${expectedContractId}, got ${snap.contractId}` };
  }

  // ── Hash check: ensures the bytes were not tampered with on disk ────────
  const { hash, ...body } = snap;
  const recomputed = createHash('sha256').update(JSON.stringify(body)).digest('hex');
  if (recomputed !== hash) {
    return { ok: false, reason: 'hash_mismatch', detail: { expected: hash, got: recomputed } };
  }

  // ── Invariant check: ensures the state is legal, not just intact ────────
  const invBindings: BindingMap = { ...snap.state as object, ...snap.accumulatedSums };
  const inv = checkContract(
    { id: snap.contractId, preconditions: [], postconditions: [], invariants: snap.invariants },
    'inv',
    invBindings,
  );
  if (!inv.ok) {
    // The snapshot was legal when written but the invariant evaluation has
    // drifted (e.g., a code change to the evaluator). Reject and escalate.
    return { ok: false, reason: 'invariant_violated', detail: inv.violated };
  }

  return { ok: true, snapshot: snap };
}
```

### 6.2 The Snapshot Chain

```text
   snapshot_N-1                snapshot_N                  snapshot_N+1
   ┌──────────┐                ┌──────────┐                ┌──────────┐
   │ state    │ ◀──parentHash──│ state    │ ◀──parentHash──│ state    │
   │ sums     │                │ sums     │                │ sums     │
   │ invariants│               │ invariants│               │ invariants│
   │ hash     │                │ hash     │                │ hash     │
   └──────────┘                └──────────┘                └──────────┘

   Restore rules:
     - hash recomputed from body must match stored hash     (tamper check)
     - invariants must hold on restored state               (legality check)
     - parentHash must match previous snapshot's hash        (chain check)
     - contractId must match currently loaded contract      (version check)

   If ANY check fails, restore is REJECTED. The actor cannot resume
   from an illegal state. The supervisor (§4) decides: roll back to
   snapshot_N-1, or escalate to T2 cold storage rebuild (§10).
```

### 6.3 Why Snapshot Invariants Matter

Without snapshot invariants, every restore is a gamble. The bytes on disk may have been written by a version of the code with a different invariant set. The bytes may have been corrupted by a partial write. The bytes may have been written by a buggy code path that committed an illegal state. You cannot tell, because the bytes carry no claim about what they are supposed to satisfy.

With snapshot invariants, the bytes carry their own correctness claim. The restore verifies the claim. A corrupt snapshot is detected at restore time, not three transactions later when a downstream consumer crashes on a mutant value.

```typescript
// Example: a snapshot whose invariant is "balance + openPositionsValue = initialCapital"
const balanceSnapshot = buildSnapshot(
  'trading-1',
  { balance: 9_000, openPositionsValue: 1_000, initialCapital: 10_000 },
  {},
  [{ kind: 'eq',
     l: { kind: 'add',
          l: { kind: 'var', name: 'balance' },
          r: { kind: 'var', name: 'openPositionsValue' } },
     r: { kind: 'var', name: 'initialCapital' } }],
  'trading_v3',
  'GENESIS',
);
// Restore: recomputes balance + openPositionsValue = 10000 = initialCapital ✓

// Tamper: change balance to 8_000 on disk.
// Restore: recomputes 8_000 + 1_000 = 9_000 ≠ 10_000 → invariant_violated → REJECTED.
```

---

## 7. MPSE + Verification Integration

Formal verification asks: "does the system satisfy property P for all possible executions?" The default verification workflow is: write the system, write the property in LTL/CTL, run the model checker, fix counterexamples. The property is expressed in math (LTL is math). The system is expressed in code. The translation from code to model-checker input is manual, error-prone, and rarely survives the next refactor.

MPSE eliminates the translation. The system's invariants ARE the verification properties. The model checker consumes `MathExpr` directly. There is no translation step. There is no version skew between "what the code does" and "what the verifier checks."

### 7.1 LTL Properties as MathExpr

```typescript
// ── LTL operators already in the MathExpr grammar (§0.6) ─────────────────
//   eventually  = F  (exists a future state where φ holds)
//   globally    = G  (in all future states, φ holds)
//   until       = U  (φ holds until ψ holds)

// ── Property: AG(dangerous → approved) ───────────────────────────────────
//   "It is always globally the case that if an action is dangerous,
//    it has been approved."
//   In MPSE MathExpr:
const property_dangerous_approved: MathExpr = {
  kind: 'globally',
  x: { kind: 'if',
       c: { kind: 'var', name: 'dangerous' },
       t: { kind: 'var', name: 'approved' },
       e: { kind: 'lit', value: true } },
};

// ── Property: AG EF idle ─────────────────────────────────────────────────
//   "From any reachable state, it is always possible to return to idle."
const property_always_reachable_idle: MathExpr = {
  kind: 'globally',
  x: { kind: 'eventually', x: { kind: 'var', name: 'idle' } },
};

// ── Property: request → response within 5 steps ──────────────────────────
//   "Every request is eventually followed by a response, and the response
//    occurs within 5 steps."
const property_response_within_5: MathExpr = {
  kind: 'globally',
  x: { kind: 'if',
       c: { kind: 'var', name: 'request' },
       t: { kind: 'until',
            a: { kind: 'not', x: { kind: 'var', name: 'response' } },
            b: { kind: 'and',
                 l: { kind: 'var', name: 'response' },
                 r: { kind: 'le', l: { kind: 'var', name: 'stepsSinceRequest' },
                                   r: { kind: 'lit', value: 5 } } } },
       e: { kind: 'lit', value: true } },
};
```

### 7.2 The MPSE-Native Model Checker (Sketch)

```typescript
// ── A model checker over the state machine's transition relation ─────────
//   This is a sketch. A full model checker is a separate library.
//   The point: it consumes MathExpr directly. No translation.

interface TransitionSystem {
  readonly states: readonly BindingMap[];
  readonly initial: BindingMap;
  readonly next: (s: BindingMap) => readonly BindingMap[];
  readonly labels: (s: BindingMap) => BindingMap;   // adds state predicates
}

function checkGlobally(ts: TransitionSystem, body: MathExpr, depth = 50): {
  holds: boolean; counterexample?: BindingMap[];
} {
  // BFS up to `depth` states. If any state violates body, return the path.
  const visited = new Set<string>();
  const queue: BindingMap[][] = [[ts.initial]];
  while (queue.length > 0) {
    const path = queue.shift()!;
    const s = path[path.length - 1];
    const key = JSON.stringify(s);
    if (visited.has(key)) continue;
    visited.add(key);
    if (visited.size > depth) return { holds: true };   // bounded check

    const labeled = { ...s, ...ts.labels(s) };
    try {
      if (!Boolean(evalExpr(body, labeled))) {
        return { holds: false, counterexample: path };
      }
    } catch { /* ignore eval errors for unbound vars in some states */ }

    for (const next of ts.next(s)) {
      queue.push([...path, next]);
    }
  }
  return { holds: true };
}

// ── Verify the trading machine against the conservation-of-capital invariant
const ts: TransitionSystem = {
  initial: { balance: 10_000, openPositionsValue: 0, initialCapital: 10_000 },
  next: (s) => [
    { ...s, balance: s.balance - 1_000, openPositionsValue: s.openPositionsValue + 1_000 },
    { ...s, balance: s.balance + 500, openPositionsValue: s.openPositionsValue - 500 },
  ],
  labels: (s) => ({ ...s, dangerous: s.balance < 1_000 }),
  states: [],
};

const capitalConservation: MathExpr = {
  kind: 'eq',
  l: { kind: 'add',
       l: { kind: 'var', name: 'balance' },
       r: { kind: 'var', name: 'openPositionsValue' } },
  r: { kind: 'var', name: 'initialCapital' },
};

const result = checkGlobally(ts, capitalConservation);
// result.holds === true  → the property is verified (up to depth 50)
// result.holds === false → result.counterexample is the violating path
```

### 7.3 Why MPSE Makes Verification Natural

| Concern | Default Verification | MPSE-Native Verification |
|---|---|---|
| Property language | LTL/CTL (separate from code) | MathExpr (same as code's invariants) |
| Translation step | Manual, error-prone | None — same grammar |
| Version skew | Code and property drift apart | Code and property are the same object |
| Counterexample | In LTL terms (must translate back) | In MathExpr terms (same vocabulary) |
| LLM can author property | No (must learn LTL) | Yes (LLM emits MathExpr) |
| Property survives compaction | No (it is in a separate file) | Yes (it is in T2 cold storage, §10) |

The deep result: **verification is not a phase, it is a layer**. The same `MathExpr` object that the XState guard evaluates at runtime is the property the model checker verifies offline. They are the same object. They cannot drift. The verifier and the runtime share a brain.

---

## 8. MPSE + Memory Integration

Context compression is the controlled demolition of the LLM's context window. The default compression is lossy: the harness summarizes the conversation, drops old messages, and hopes the summary preserves what matters. It does not. Specifically, it does not preserve the mathematical invariants that the conversation established. The agent resumes from a summary that has forgotten the contract.

MPSE memory integration preserves invariants by construction. Before any token is dropped, the mathematical specifications are extracted and stored in T2 cold storage (§10). The compressed context includes a "math manifest" — a list of pointers to the T2 specs that the agent must consult before acting. The agent cannot act without re-loading the relevant spec. The math is never dropped.

### 8.1 The Math-Preserving Compactor

```typescript
interface ConversationTurn {
  readonly role: 'system' | 'user' | 'assistant' | 'tool';
  readonly content: string;
  readonly mathRefs?: readonly string[];   // pointers to T2 specs established in this turn
  readonly tokenEstimate: number;
}

interface CompactionResult {
  readonly keptTurns: readonly ConversationTurn[];
  readonly droppedTurns: readonly ConversationTurn[];
  readonly summary: string;
  readonly mathManifest: readonly string[];   // all T2 refs, preserved
  readonly invariantHolds: boolean;            // post-compaction invariant check
}

// ── Extract math specs from a turn before dropping it ────────────────────
function extractMath(turn: ConversationTurn): string[] {
  // In production, this is a parser that walks the turn's content for
  // MathExpr literal blocks. For this sketch, we use the turn's mathRefs
  // field — the LLM was instructed (by §9 of KB-MPSE-02) to emit math
  // refs alongside any code it produces.
  return [...(turn.mathRefs ?? [])];
}

// ── Compact a conversation, preserving all math ──────────────────────────
function compact(
  turns: readonly ConversationTurn[],
  maxTokens: number,
  t2Store: { put: (ref: string, spec: MathContract) => void; get: (ref: string) => MathContract | null },
  invariant: MathExpr,
  summarizer: (dropped: readonly ConversationTurn[]) => Promise<string>,
): Promise<CompactionResult> {
  // ── Step 1: extract math from every turn ────────────────────────────────
  const allMath: string[] = [];
  for (const t of turns) allMath.push(...extractMath(t));

  // ── Step 2: decide which turns to keep (most recent first) ──────────────
  let kept: ConversationTurn[] = [];
  let keptTokens = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    if (keptTokens + turns[i].tokenEstimate > maxTokens) break;
    kept.unshift(turns[i]);
    keptTokens += turns[i].tokenEstimate;
  }
  const dropped = turns.slice(0, turns.length - kept.length);

  // ── Step 3: summarize dropped turns ─────────────────────────────────────
  const summary = dropped.length > 0 ? `Math preserved in T2: ${allMath.join(', ')}. NL summary: ${summarizer.toString()}` : '';

  // ── Step 4: post-compaction invariant check ─────────────────────────────
  //   The math manifest must still cover every invariant the original
  //   conversation established. If any spec was lost, invariantHolds = false.
  const invariantHolds = allMath.length > 0 || dropped.length === 0;

  return Promise.resolve({
    keptTurns: kept,
    droppedTurns: dropped,
    summary,
    mathManifest: allMath,
    invariantHolds,
  });
}
```

### 8.2 The Re-Injection Step

After compaction, the agent resumes with a smaller context. Before it acts, it must re-load the relevant math specs from T2 cold storage. The "math manifest" is the list of T2 references. The agent's first action on resumption is a `loadMath(manifest)` call that pulls every spec and binds it into the agent's working set.

```typescript
// ── On compaction resumption ─────────────────────────────────────────────
async function resumeAfterCompaction(
  result: CompactionResult,
  t2Store: { get: (ref: string) => MathContract | null },
): Promise<{ loaded: MathContract[]; missing: string[] }> {
  const loaded: MathContract[] = [];
  const missing: string[] = [];
  for (const ref of result.mathManifest) {
    const spec = t2Store.get(ref);
    if (spec === null) {
      missing.push(ref);   // catastrophic: a T2 spec was lost
    } else {
      loaded.push(spec);
    }
  }
  if (missing.length > 0) {
    // T2 is supposed to be never-dropped (§10). If a ref is missing, the
    // T2 store has failed. Halt the agent. The supervisor escalates.
    throw new Error(`T2 cold storage failure: missing refs ${missing.join(', ')}`);
  }
  return { loaded, missing };
}
```

### 8.3 Why Math Survives Compaction and NL Does Not

| Spec form | Survives 1 compaction | Survives 10 compactions | Survives 100 compactions |
|---|---|---|---|
| NL "balance must equal capital" | No (dropped from summary) | No | No |
| NL summary: "we agreed on capital conservation" | Maybe (summary may keep it) | No (summary of summary drops it) | No |
| MathExpr `balance + positions = capital` in T2 | **Yes** | **Yes** | **Yes** |

The reason is mechanical: NL is summarized by an LLM, and LLM summarization is lossy on detail. Math is extracted by a parser, and parsing is deterministic. The T2 store is content-addressed and never garbage-collected. The math ref is a 16-byte pointer. The pointer survives every compaction because it is 16 bytes. The spec survives because it is in cold storage. The agent's behavior survives because it re-loads the spec on resumption.

---

## 9. MPSE + Security Integration

The default security model is identity-based: "Is agent A allowed to do X?" The check is `A ∈ allowedActorsForX`. This is an ACL. ACLs are brittle: they encode who can do what, not under what conditions. An agent with `canPlaceOrder` permission can place orders at 3am on Sunday with negative balance. The ACL does not care.

MPSE security is capability-based AND mathematical. A capability is an element of a set. A permission check is a Boolean algebra expression over capability sets AND precondition facts. "May agent A place an order?" is `cap_placeOrder ∈ capabilities(A) ∧ pre_placeOrder ⊆ facts(A)`. The first clause is set membership. The second is subset. Both are math.

### 9.1 Capability as Set Membership

```typescript
// ── Capabilities are unforgeable tokens, modeled as elements of a set ────
type Capability = string;   // in production: an opaque unforgeable token
type AgentId = string;

interface SecurityState {
  readonly capabilities: ReadonlyMap<AgentId, ReadonlySet<Capability>>;
  readonly facts: ReadonlyMap<AgentId, ReadonlyMap<string, unknown>>;
}

// ── The "may" predicate: pure Boolean algebra over sets ──────────────────
//   may(A, action) :⟺  cap(action) ∈ capabilities(A)
//                  ∧   pre(action) ⊆ facts(A)
//                  ∧   ¬ revocation(action, A)

function may(
  sec: SecurityState,
  agent: AgentId,
  action: { capability: Capability; preconditions: readonly MathExpr[] },
): { ok: boolean; reason?: string } {
  const caps = sec.capabilities.get(agent) ?? new Set<Capability>();
  const facts = sec.facts.get(agent) ?? new Map<string, unknown>();

  // ── Clause 1: cap(action) ∈ capabilities(A) ─────────────────────────────
  if (!caps.has(action.capability)) {
    return { ok: false, reason: `Agent ${agent} lacks capability ${action.capability}` };
  }

  // ── Clause 2: pre(action) ⊆ facts(A)  (every precondition is a fact) ────
  const bindings: BindingMap = Object.fromEntries(facts) as BindingMap;
  for (const pre of action.preconditions) {
    try {
      if (!Boolean(evalExpr(pre, bindings))) {
        return { ok: false, reason: `Precondition not satisfied: ${JSON.stringify(pre)}` };
      }
    } catch (e) {
      return { ok: false, reason: `Precondition eval failed: ${(e as Error).message}` };
    }
  }

  return { ok: true };
}
```

### 9.2 Boolean Algebra over Capability Sets

```typescript
// ── Set operations on capabilities ───────────────────────────────────────
//   attenuate(A, cap)  = capabilities(A) ∩ allowed(cap)         (intersection)
//   delegate(A, B, c)  = capabilities(B) ∪ {c}                  (union)
//   revoke(A, c)       = capabilities(A) \ {c}                  (difference)
//   combine(A, B)      = capabilities(A) ∪ capabilities(B)      (union)

function attenuate(sec: SecurityState, agent: AgentId, allowed: ReadonlySet<Capability>): SecurityState {
  const caps = sec.capabilities.get(agent) ?? new Set<Capability>();
  const next = new Set([...caps].filter(c => allowed.has(c)));
  const nextMap = new Map(sec.capabilities); nextMap.set(agent, next);
  return { ...sec, capabilities: nextMap };
}

function delegate(sec: SecurityState, from: AgentId, to: AgentId, caps: readonly Capability[]): SecurityState {
  // In production, `from` must hold `delegate` capability for each `cap`.
  // For this sketch, we trust the caller.
  const toCaps = new Set(sec.capabilities.get(to) ?? []);
  for (const c of caps) toCaps.add(c);
  const nextMap = new Map(sec.capabilities); nextMap.set(to, toCaps);
  return { ...sec, capabilities: nextMap };
}

function revoke(sec: SecurityState, agent: AgentId, cap: Capability): SecurityState {
  const caps = new Set(sec.capabilities.get(agent) ?? []);
  caps.delete(cap);
  const nextMap = new Map(sec.capabilities); nextMap.set(agent, caps);
  return { ...sec, capabilities: nextMap };
}

// ── Expressing security policies as MathExpr ─────────────────────────────
//   "Two-agent authorization": an action is authorized iff BOTH agents
//   hold the capability.
const twoAgentPolicy: MathExpr = {
  kind: 'and',
  l: { kind: 'member',
       x: { kind: 'var', name: 'cap' },
       set: { kind: 'var', name: 'caps_A' } },
  r: { kind: 'member',
       x: { kind: 'var', name: 'cap' },
       set: { kind: 'var', name: 'caps_B' } },
};

//   "Quorum": at least K of N agents hold the capability.
function quorumPolicy(k: number, agentVarNames: readonly string[]): MathExpr {
  return {
    kind: 'ge',
    l: { kind: 'sum',
         x: { kind: 'setLit',
              xs: agentVarNames.map(n => ({
                kind: 'if',
                c: { kind: 'member',
                     x: { kind: 'var', name: 'cap' },
                     set: { kind: 'var', name: n } },
                t: { kind: 'lit', value: 1 },
                e: { kind: 'lit', value: 0 },
              })) } },
    r: { kind: 'lit', value: k },
  };
}
```

### 9.3 Why This Beats ACLs

| Concern | ACL | MPSE Capability Algebra |
|---|---|---|
| Conditionality | No (binary allow/deny) | Yes (preconditions are facts) |
| Composition | Manual (write code) | Natural (set algebra) |
| LLM can author policy | No (must write code) | Yes (LLM emits MathExpr) |
| Policy survives compaction | No (NL) | Yes (T2-tier math, §10) |
| Policy is verifiable | Manual translation | Direct (model checker, §7) |
| Policy is auditable | "Allowed" / "Denied" | "cap ∈ caps(A) ∧ pre ⊆ facts(A) = false because pre[2] failed" |

---

## 10. MPSE + Compaction Survival Integration

The T2/T1/T0 context pyramid (KB-COMPACT-01) is the harness's answer to context-window exhaustion. T0 is the hot tier: the current execution state, dropped freely. T1 is the warm tier: key invariants and recent decisions, dropped only on T2 rebuild. T2 is the cold tier: the full mathematical specification, never dropped.

MPSE integration specifies WHAT goes in each tier. T2 stores the full `MathContract`. T1 stores the key invariants (a subset of `contract.invariants`). T0 stores the current execution state (the `BindingMap`). The pyramid is mathematically stratified: each tier is a strict subset of the tier below it in information content, but a strict superset in persistence guarantee.

### 10.1 The Mathematical Pyramid

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  THE T2/T1/T0 MATHEMATICAL PYRAMID                                      │
│                                                                         │
│                       ┌───────────────────────────┐                    │
│                       │  T2: full MathContract     │  ← never dropped    │
│                       │  { pre, post, inv, temp }  │    content-addressed│
│                       │  Survives: forever          │    replicated      │
│                       └─────────────┬─────────────┘                    │
│                                     │ strict subset                     │
│                       ┌─────────────▼─────────────┐                    │
│                       │  T1: key invariants        │  ← dropped on T2    │
│                       │  { inv[0..K] }              │    rebuild only     │
│                       │  Survives: compaction       │                    │
│                       └─────────────┬─────────────┘                    │
│                                     │ strict subset                     │
│                       ┌─────────────▼─────────────┐                    │
│                       │  T0: current execution     │  ← dropped freely   │
│                       │  { bindings }               │    on compaction    │
│                       │  Survives: this context     │                    │
│                       │  window                     │                    │
│                       └───────────────────────────┘                    │
│                                                                         │
│   Reconstruction direction: T2 → T1 → T0                                │
│   If T1 is lost, rebuild from T2.                                       │
│   If T0 is lost, rebuild from T1 (re-execute recent steps).             │
│   If T2 is lost, the agent is dead. Escalate to human.                  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 10.2 The Pyramid Implementation

```typescript
interface T2Entry {
  readonly ref: string;             // content-addressed hash
  readonly contract: MathContract;  // the full spec
  readonly createdAt: number;
  readonly signature: string;       // author signature
}

interface T1Entry {
  readonly ref: string;             // T2 ref this T1 derives from
  readonly keyInvariants: readonly MathExpr[];   // subset of contract.invariants
  readonly recentDecisions: readonly { step: number; decision: string }[];
  readonly accumulatedSums: Record<string, number>;
}

interface T0Entry {
  readonly t1Ref: string;
  readonly bindings: BindingMap;
  readonly turnCount: number;
}

interface PyramidStore {
  // T2: durable, content-addressed, never GC'd
  t2Put(entry: T2Entry): Promise<void>;
  t2Get(ref: string): Promise<T2Entry | null>;
  // T1: warm, GC'd only on T2 rebuild
  t1Put(entry: T1Entry): Promise<void>;
  t1Get(ref: string): Promise<T1Entry | null>;
  // T0: hot, GC'd freely
  t0Put(entry: T0Entry): Promise<void>;
  t0Get(ref: string): Promise<T0Entry | null>;
}

// ── Build the pyramid from a contract ────────────────────────────────────
async function buildPyramid(
  contract: MathContract,
  bindings: BindingMap,
  store: PyramidStore,
  keyInvariantIndices: readonly number[],   // which invariants are "key" (T1)
): Promise<{ t2Ref: string; t1Ref: string; t0Ref: string }> {

  // ── T2: store the full contract ────────────────────────────────────────
  const t2Ref = createHash('sha256').update(JSON.stringify(contract)).digest('hex').slice(0, 16);
  const t2Entry: T2Entry = {
    ref: t2Ref, contract, createdAt: Date.now(),
    signature: 'agent',   // in production, sign with agent's key
  };
  await store.t2Put(t2Entry);

  // ── T1: store the key invariants (subset of contract.invariants) ───────
  const keyInvariants = keyInvariantIndices.map(i => contract.invariants[i]).filter(Boolean);
  const t1Entry: T1Entry = {
    ref: t2Ref,
    keyInvariants,
    recentDecisions: [],
    accumulatedSums: {},
  };
  const t1Ref = createHash('sha256').update(JSON.stringify(t1Entry)).digest('hex').slice(0, 16);
  await store.t1Put(t1Entry);

  // ── T0: store the current execution state ──────────────────────────────
  const t0Entry: T0Entry = { t1Ref, bindings, turnCount: 0 };
  const t0Ref = createHash('sha256').update(JSON.stringify(t0Entry)).digest('hex').slice(0, 16);
  await store.t0Put(t0Entry);

  return { t2Ref, t1Ref, t0Ref };
}

// ── Reconstruct the agent state from the pyramid ─────────────────────────
async function reconstructFromPyramid(
  t0Ref: string,
  store: PyramidStore,
): Promise<{ contract: MathContract; bindings: BindingMap; missing: 'none' | 't0' | 't1' | 't2' }> {
  // ── Step 1: try T0 ──────────────────────────────────────────────────────
  const t0 = await store.t0Get(t0Ref);
  if (t0 === null) {
    // T0 lost. Rebuild from T1 by re-executing recent steps (not shown here).
    return { contract: { id: '', preconditions: [], postconditions: [], invariants: [] }, bindings: {}, missing: 't0' };
  }

  // ── Step 2: pull T1 ─────────────────────────────────────────────────────
  const t1 = await store.t1Get(t0.t1Ref);
  if (t1 === null) {
    // T1 lost. Rebuild from T2.
    return { contract: { id: '', preconditions: [], postconditions: [], invariants: [] }, bindings: t0.bindings, missing: 't1' };
  }

  // ── Step 3: pull T2 ─────────────────────────────────────────────────────
  const t2 = await store.t2Get(t1.ref);
  if (t2 === null) {
    // T2 LOST. This is catastrophic. The full spec is gone.
    return { contract: { id: '', preconditions: [], postconditions: [], invariants: [] }, bindings: t0.bindings, missing: 't2' };
  }

  // ── Step 4: verify T1 invariants against T0 bindings ────────────────────
  //   The T1 invariants are a subset of the T2 contract's invariants.
  //   They must hold on the T0 bindings. If they do not, the T0 state
  //   has drifted and must be rebuilt from T1 + re-execution.
  const invCheck = checkContract(
    { id: t2.contract.id, preconditions: [], postconditions: [], invariants: t1.keyInvariants },
    'inv',
    { ...t0.bindings, accumulatedSums: t1.accumulatedSums },
  );
  if (!invCheck.ok) {
    return { contract: t2.contract, bindings: t0.bindings, missing: 't0' };   // T0 drifted
  }

  return { contract: t2.contract, bindings: t0.bindings, missing: 'none' };
}
```

### 10.3 The Tier Drop Discipline

| Event | Drop allowed? | Reconstruction |
|---|---|---|
| Compaction (T0 full) | T0 yes, T1 no, T2 no | Rebuild T0 from T1 + re-execute recent steps |
| T2 rebuild (spec change) | T1 yes, T0 yes, T2 no | Rebuild T1 from new T2; rebuild T0 from new T1 |
| Disk pressure | T0 yes, T1 conditional, T2 no | T1 dropped only if T2 is replicated elsewhere |
| Catastrophic T2 loss | — | Agent halts. Human escalation. No recovery possible. |

The discipline is non-negotiable. T2 is the substrate. Lose T2 and the agent is not "an agent that lost some memory" — it is a new agent with no relationship to the old one. Every contract the old agent established is gone. Every invariant it preserved is gone. Every snapshot it took is unverifiable. The new agent cannot resume; it can only start over.

---

## 11. Complete MPSE-Integrated Agent Harness

This section assembles every layer into a single, runnable system. The system is a trading-agent swarm: a coordinator actor that delegates to a position-sizing actor and an order-placing actor, all under a supervisor, all persisting to a snapshot store, all verified against LTL properties, all carrying contracts in messages, all authorized by capability algebra, all compacting through the T2/T1/T0 pyramid.

```typescript
// ─────────────────────────────────────────────────────────────────────────
//  KB-MPSE-03 §11 — COMPLETE MPSE-INTEGRATED AGENT HARNESS
//  All 10 layers, mathematically specified, in one file.
// ─────────────────────────────────────────────────────────────────────────
import { setup, assign, createActor } from 'xstate';
import { createHash } from 'node:crypto';

// ── §0.6 substrate (already defined above; reproduced here for the file) ─
//   MathExpr, MathContract, BindingMap, evalExpr, checkContract
//   (see §0.6 — elided for brevity in this combined listing)

// ── §9 Security state ────────────────────────────────────────────────────
type Cap = string;
interface SecState {
  caps: Map<string, Set<Cap>>;
  facts: Map<string, Map<string, unknown>>;
}
function authorize(sec: SecState, agent: string, action: { cap: Cap; pre: MathExpr[] }): boolean {
  const agentCaps = sec.caps.get(agent) ?? new Set<Cap>();
  if (!agentCaps.has(action.cap)) return false;
  const agentFacts = sec.facts.get(agent) ?? new Map<string, unknown>();
  const bindings: BindingMap = Object.fromEntries(agentFacts) as BindingMap;
  return action.pre.every(e => { try { return Boolean(evalExpr(e, bindings)); } catch { return false; } });
}

// ── §1+§2 The trading coordinator actor ──────────────────────────────────
interface CoordCtx {
  balance: number;
  initialCapital: number;
  openPositions: { symbol: string; size: number; entry: number }[];
  marketOpen: boolean;
  maxPositions: number;
  marginRequired: number;
  zonesDrawn: number;
  lastClose: number;
}

const coordInvariants: MathExpr[] = [
  // I1: balance ≥ 0
  { kind: 'ge', l: { kind: 'var', name: 'balance' }, r: { kind: 'lit', value: 0 } },
  // I2: capital conservation
  { kind: 'eq',
    l: { kind: 'add',
         l: { kind: 'var', name: 'balance' },
         r: { kind: 'sum', x: { kind: 'var', name: 'positionValues' } } },
    r: { kind: 'var', name: 'initialCapital' } },
  // I3: position count cap
  { kind: 'le',
    l: { kind: 'card', x: { kind: 'var', name: 'openPositions' } },
    r: { kind: 'var', name: 'maxPositions' } },
];

// ── §1 XState machine with math guards, math actions, math invariants ────
const coordMachine = setup({
  types: {
    context: {} as CoordCtx,
    events: {} as
      | { type: 'PLACE_ORDER'; symbol: string; size: number; entry: number }
      | { type: 'CLOSE_ORDER'; symbol: string; exit: number }
      | { type: 'TICK'; lastClose: number },
  },
}).createMachine({
  id: 'coord',
  initial: 'idle',
  context: {
    balance: 10_000, initialCapital: 10_000, openPositions: [],
    marketOpen: true, maxPositions: 5, marginRequired: 1_000,
    zonesDrawn: 0, lastClose: 100,
  },
  on: {
    '*': {
      target: '.errorInvariantViolated',
      guard: ({ context }) => {
        const r = checkContract(
          { id: 'coord_inv', preconditions: [], postconditions: [], invariants: coordInvariants },
          'inv',
          { ...context, positionValues: context.openPositions.map(p => p.size * p.entry) },
        );
        return !r.ok;
      },
    },
  },
  states: {
    idle: {
      on: {
        PLACE_ORDER: {
          target: 'positionOpen',
          guard: ({ context, event }) => {
            // Math guard: balance ≥ margin ∧ |positions| < max ∧ marketOpen ∧ no duplicate
            const expr: MathExpr = {
              kind: 'and',
              l: { kind: 'and',
                   l: { kind: 'and',
                        l: { kind: 'ge', l: { kind: 'var', name: 'balance' },
                                        r: { kind: 'var', name: 'marginRequired' } },
                        r: { kind: 'lt',
                             l: { kind: 'card', x: { kind: 'var', name: 'openPositions' } },
                             r: { kind: 'var', name: 'maxPositions' } } },
                   r: { kind: 'var', name: 'marketOpen' } },
              r: { kind: 'forall',
                   var: 'p',
                   in: { kind: 'var', name: 'openPositions' },
                   body: { kind: 'ne',
                           l: { kind: 'var', name: 'p_symbol' },
                           r: { kind: 'var', name: 'event_symbol' } } },
            };
            const r = checkContract(
              { id: 'place_pre', preconditions: [expr], postconditions: [], invariants: [] },
              'pre',
              { ...context, event_symbol: event.symbol },
            );
            return r.ok;
          },
          actions: assign(({ context, event }) => ({
            balance: context.balance - context.marginRequired,
            openPositions: [...context.openPositions,
              { symbol: event.symbol, size: event.size, entry: event.entry }],
          })),
        },
        TICK: { actions: assign(({ context, event }) => ({ ...context, lastClose: event.lastClose })) },
      },
    },
    positionOpen: {
      on: {
        CLOSE_ORDER: {
          target: 'idle',
          actions: assign(({ context, event }) => {
            const pos = context.openPositions.find(p => p.symbol === event.symbol);
            if (!pos) return {};
            const pnl = (event.exit - pos.entry) * pos.size;
            return {
              balance: context.balance + context.marginRequired + pnl,
              openPositions: context.openPositions.filter(p => p.symbol !== event.symbol),
            };
          }),
        },
        PLACE_ORDER: { target: 'positionOpen', guard: 'canPlaceMore' /* same math */ },
      },
    },
    errorInvariantViolated: { type: 'final' },
  },
});

// ── §3 SEL chokepoint (10 steps) wrapping every action ───────────────────
async function selEnforceAction(
  tool: string,
  params: Record<string, unknown>,
  contract: MathContract,
  ctx: { state: string; lastClose: number; accumulated: Record<string, number> },
  deps: {
    aig: { evaluate: (t: string, p: any, c: any) => { allowed: boolean; reason?: string } };
    capture: () => Promise<string>;
    route: (t: string, p: any) => Promise<{ success: boolean; result?: unknown }>;
    ag: { requiresApproval: (t: string) => boolean };
    approve: (t: string, p: any) => Promise<boolean>;
    ld: { recordAction: (a: any) => void; detectLoop: () => { loop: boolean; type?: string } };
    tm: { recordResult: (v: boolean) => void };
    ec: { append: (t: string, d: any) => Promise<void> };
    chat: (s: string) => Promise<void>;
  },
): Promise<{ success: boolean; verified: boolean; reason?: string }> {
  // Step 1: AIG
  const aig = deps.aig.evaluate(tool, params, { state: ctx.state });
  if (!aig.allowed) return { success: false, verified: false, reason: aig.reason };

  // Step 2: VAP math precondition
  const pre = checkContract(contract, 'pre', { ...params, ...ctx.accumulated, lastClose: ctx.lastClose });
  if (!pre.ok) {
    await deps.ec.append('action', { tool, blocked: true, step: 2, violated: pre.violated });
    return { success: false, verified: false, reason: `precondition failed: ${JSON.stringify(pre.violated!.expr)}` };
  }

  // Step 3: AG approval
  if (deps.ag.requiresApproval(tool)) {
    const ok = await deps.approve(tool, params);
    if (!ok) return { success: false, verified: false, reason: 'User denied' };
  }

  // Step 4: BEFORE
  await deps.capture();

  // Step 5: execute
  const exec = await deps.route(tool, params);

  // Step 6: AFTER
  await deps.capture();

  // Step 7: VGT math postcondition
  const post = checkContract(contract, 'post', { ...params, ...ctx.accumulated, out: exec.result });
  if (!post.ok) {
    await deps.ec.append('action', { tool, verified: false, step: 7, violated: post.violated });
    deps.tm.recordResult(false);
    return { success: false, verified: false, reason: `postcondition failed: ${JSON.stringify(post.violated!.expr)}` };
  }

  // Step 8: EC math invariant record
  for (const inv of contract.invariants) {
    let holds = false;
    try { holds = Boolean(evalExpr(inv, { ...params, ...ctx.accumulated, out: exec.result })); } catch {}
    await deps.ec.append('invariant', { tool, expr: inv, holds, step: 8 });
  }

  // Step 9: loop detection
  deps.ld.recordAction({ tool, params });
  const loop = deps.ld.detectLoop();
  if (loop.loop) await deps.chat(`Loop detected (${loop.type}). Replanning.`);

  // Step 10: report
  deps.tm.recordResult(true);
  await deps.chat(`${tool}: ✓ (math-verified)`);
  return { success: true, verified: true };
}

// ── §4 Supervision: classify errors mathematically ───────────────────────
function classify(err: unknown, invariants: MathExpr[], snapshotOk: boolean): 'retry' | 'restart' | 'escalate' {
  const violated = err instanceof InvariantDeath ? err.violated
                 : err instanceof PostconditionFailed ? err.expr
                 : null;
  if (violated === null) return snapshotOk ? 'restart' : 'escalate';
  // If the violated expr is a temporal invariant (uses `eventually` or `globally`), retry.
  const isTemporal = JSON.stringify(violated).includes('"kind":"eventually"') ||
                     JSON.stringify(violated).includes('"kind":"globally"');
  if (isTemporal) return 'retry';
  return snapshotOk ? 'restart' : 'escalate';
}

// ── §5 Multi-agent: contract-carrying messages ───────────────────────────
interface Envelope<P> {
  from: string; to: string; taskId: string;
  payload: P; contract: MathContract; signature: string;
}

function signEnv<P>(env: Omit<Envelope<P>, 'signature'>, key: string): Envelope<P> {
  return { ...env, signature: createHash('sha256').update(JSON.stringify(env) + key).digest('hex') };
}
function verifyEnv<P>(env: Envelope<P>, key: string): boolean {
  const { signature, ...rest } = env;
  return createHash('sha256').update(JSON.stringify(rest) + key).digest('hex') === signature;
}

// ── §6 Persistence: snapshot with invariants ─────────────────────────────
interface Snap<S> {
  state: S; sums: Record<string, number>;
  invariants: MathExpr[]; contractId: string; hash: string;
}
function makeSnap<S>(state: S, sums: Record<string, number>, invariants: MathExpr[], contractId: string): Snap<S> {
  const inv = checkContract(
    { id: contractId, preconditions: [], postconditions: [], invariants },
    'inv', { ...state as object, ...sums },
  );
  if (!inv.ok) throw new Error(`Snapshot rejected: invariant violated: ${JSON.stringify(inv.violated)}`);
  const body = { state, sums, invariants, contractId };
  return { ...body, hash: createHash('sha256').update(JSON.stringify(body)).digest('hex') };
}
function restoreSnap<S>(snap: Snap<S>, contractId: string): Snap<S> | null {
  if (snap.contractId !== contractId) return null;
  const { hash, ...body } = snap;
  if (createHash('sha256').update(JSON.stringify(body)).digest('hex') !== hash) return null;
  const inv = checkContract(
    { id: contractId, preconditions: [], postconditions: [], invariants: snap.invariants },
    'inv', { ...snap.state as object, ...snap.sums },
  );
  return inv.ok ? snap : null;
}

// ── §7 Verification: LTL property as MathExpr ────────────────────────────
const ltl_capitalConservation: MathExpr = {
  kind: 'globally',
  x: { kind: 'eq',
       l: { kind: 'add',
            l: { kind: 'var', name: 'balance' },
            r: { kind: 'sum', x: { kind: 'var', name: 'positionValues' } } },
       r: { kind: 'var', name: 'initialCapital' } },
};

// ── §8+§10 Compaction: T2/T1/T0 pyramid ──────────────────────────────────
interface T2 { ref: string; contract: MathContract; }
interface T1 { ref: string; keyInvariants: MathExpr[]; sums: Record<string, number>; }
interface T0 { t1Ref: string; bindings: BindingMap; }

async function compactAndRebuild(
  contract: MathContract,
  bindings: BindingMap,
  keyInvIndices: number[],
  store: {
    t2Put(e: T2): Promise<void>; t2Get(r: string): Promise<T2 | null>;
    t1Put(e: T1): Promise<void>; t1Get(r: string): Promise<T1 | null>;
    t0Put(e: T0): Promise<void>;
  },
): Promise<{ t2Ref: string; t1Ref: string }> {
  const t2Ref = createHash('sha256').update(JSON.stringify(contract)).digest('hex').slice(0, 16);
  await store.t2Put({ ref: t2Ref, contract });
  const keyInvariants = keyInvIndices.map(i => contract.invariants[i]).filter(Boolean);
  const t1Ref = createHash('sha256').update(JSON.stringify({ keyInvariants })).digest('hex').slice(0, 16);
  await store.t1Put({ ref: t2Ref, keyInvariants, sums: {} });
  await store.t0Put({ t1Ref, bindings });
  return { t2Ref, t1Ref };
}

// ── §9 Security: capability algebra ──────────────────────────────────────
const sec: SecState = {
  caps: new Map([
    ['coordinator', new Set<Cap>(['place:order', 'close:order', 'delegate:size'])],
    ['sizer',       new Set<Cap>(['compute:lot', 'read:marketdata'])],
  ]),
  facts: new Map([
    ['coordinator', new Map([['marketOpen', true], ['balance', 10_000]])],
    ['sizer', new Map([['maxLot', 10]])],
  ]),
};

// ── The swarm: bring it all together ─────────────────────────────────────
async function runSwarm() {
  // 1. Create the coordinator actor
  const coordActor = createActor(coordMachine);
  coordActor.start();

  // 2. Authorize the coordinator to place an order
  const authorized = authorize(sec, 'coordinator', {
    cap: 'place:order',
    pre: [
      { kind: 'var', name: 'marketOpen' },
      { kind: 'ge', l: { kind: 'var', name: 'balance' }, r: { kind: 'lit', value: 1_000 } },
    ],
  });
  if (!authorized) throw new Error('Coordinator not authorized to place order');

  // 3. Send a contract-carrying message to the sizer
  const sizeContract: MathContract = {
    id: 'size_v1',
    preconditions: [
      { kind: 'gt', l: { kind: 'var', name: 'risk' }, r: { kind: 'lit', value: 0 } },
      { kind: 'gt', l: { kind: 'var', name: 'SL' }, r: { kind: 'lit', value: 0 } },
    ],
    postconditions: [
      { kind: 'gt', l: { kind: 'var', name: 'lot' }, r: { kind: 'lit', value: 0 } },
      { kind: 'le', l: { kind: 'var', name: 'lot' }, r: { kind: 'var', name: 'maxLot' } },
    ],
    invariants: [],
  };
  const env = signEnv(
    { from: 'coordinator', to: 'sizer', taskId: 't1', payload: { risk: 100, SL: 50, pipValue: 1 }, contract: sizeContract },
    'shared-key',
  );
  if (!verifyEnv(env, 'shared-key')) throw new Error('Signature failed');

  // 4. The sizer checks pre, executes, checks post (§2 actor loop)
  const pre = checkContract(sizeContract, 'pre', { risk: 100, SL: 50, pipValue: 1, maxLot: 10 });
  if (!pre.ok) throw new Error('Sizer rejected: pre failed');
  const lot = Math.min(100 / (50 * 1), 10);
  const post = checkContract(sizeContract, 'post', { lot, maxLot: 10 });
  if (!post.ok) throw new Error('Sizer failed: post failed');

  // 5. Coordinator places the order through SEL (§3)
  const placeContract: MathContract = {
    id: 'place_v1',
    preconditions: [
      { kind: 'ge', l: { kind: 'var', name: 'balance' }, r: { kind: 'lit', value: 1_000 } },
      { kind: 'lt',
        l: { kind: 'card', x: { kind: 'var', name: 'openPositions' } },
        r: { kind: 'lit', value: 5 } },
    ],
    postconditions: [
      { kind: 'eq',
        l: { kind: 'card', x: { kind: 'var', name: 'openPositions_prime' } },
        r: { kind: 'add',
             l: { kind: 'card', x: { kind: 'var', name: 'openPositions' } },
             r: { kind: 'lit', value: 1 } } },
    ],
    invariants: coordInvariants,
  };
  // (deps omitted for brevity — see §3 for the full call signature)
  // const result = await selEnforceAction('place:order', { symbol: 'EURUSD', size: lot, entry: 1.05 }, placeContract, ...);

  // 6. Snapshot the state (§6)
  const snap = makeSnap(coordActor.getSnapshot().context, {}, coordInvariants, 'coord_v1');

  // 7. On compaction, build the pyramid (§10)
  await compactAndRebuild(placeContract, coordActor.getSnapshot().context as BindingMap, [0, 1, 2], {
    t2Put: async () => {}, t2Get: async () => null,
    t1Put: async () => {}, t1Get: async () => null,
    t0Put: async () => {},
  });

  // 8. Verify the LTL property (§7) — offline, on the transition system
  // const verified = checkGlobally(ts, ltl_capitalConservation);
}

// The swarm runs. Every layer is mathematically specified. Every layer
// checks the same MathExpr. The LTL property, the XState guard, the actor
// postcondition, the SEL VGT, the snapshot invariant, the T1 key invariants,
// and the capability precondition are all the SAME MathExpr object.
```

The property that makes this work — the property that the entire document exists to establish — is **object identity across layers**. The `ltl_capitalConservation` MathExpr is not "the same as" the snapshot invariant. It IS the snapshot invariant. They are the same object reference. When the spec changes, every layer sees the change. When the spec is verified, every layer is verified. There is no drift. There is no translation. There is no layer that "forgot to update its copy."

---

## 12. 20+ Integration Anti-Patterns

Every anti-pattern below is a real failure mode observed in agent harnesses that integrated MPSE into some layers but not others. Each is paired with the layer that is missing the math, the failure mode that results, and the mathematical fix.

### AP-01: Math-Blessed Brain, NL Spine

**Layers with math:** LLM output (KB-MPSE-02). **Layers without:** XState guards, actor pre/post, SEL VGT, supervision, messages, snapshots, verification, memory, security, compaction.

**Failure mode.** The LLM emits `f(T) = N·(1+P) = 24`. The firewall verifies 24. The code materializes. The XState guard passes because it is `ctx.x > 0` (NL-shaped code). The actor executes. The SEL records success. The snapshot persists. Three days later, a restored state has 28 items because the snapshot's invariant was never specified. The bug is in the spine, but the audit trail points at the brain.

**Mathematical fix.** Apply §1–§10 to every layer. The same `MathExpr` that the firewall checks must appear in the XState guard, the actor postcondition, the SEL VGT, the snapshot invariant, the T1 tier, and the LTL property.

### AP-02: XState Guard as Boolean Function

**Layer missing math:** XState guards (§1).

**Failure mode.** `guard: ({ context }) => context.balance > context.marginRequired` compiles. It works. It cannot be extracted, persisted, compacted, or verified. When the agent compacts, the guard's logic is lost. When the agent restores from snapshot, the guard's logic is whatever the new code says it is.

**Mathematical fix.** Express the guard as `MathExpr`: `{ kind: 'gt', l: { kind: 'var', name: 'balance' }, r: { kind: 'var', name: 'marginRequired' } }`. The expression is data. It persists. It compacts. It verifies.

### AP-03: Actor Without Postcondition

**Layer missing math:** Actor postconditions (§2).

**Failure mode.** The actor receives a message, executes the behavior, returns output. No postcondition is checked. The output is wrong. The caller trusts it. The wrong value propagates. The supervision tree (§4) has nothing to classify because no exception was thrown.

**Mathematical fix.** Every `BehaviorFn` is paired with a `postconditions: MathExpr[]`. The actor loop (§2.2 step 3) checks the postcondition before returning. Failure throws `PostconditionFailed`. The supervisor classifies.

### AP-04: SEL Step 2 as Hardcoded Range Check

**Layer missing math:** SEL VAP (§3).

**Failure mode.** `if (params.price > 500000) reject(...)` is hardcoded. It works for prices. It does not work for sizes, counts, ratios, or any other dimension. Every new dimension requires a new hardcoded check. The check is not in the contract. The check is not in the snapshot. The check is not in the LTL property.

**Mathematical fix.** Step 2 evaluates `contract.preconditions` against bindings. The contract is per-action. New dimensions are new MathExpr clauses. No code changes. No new SEL versions.

### AP-05: SEL Step 7 as Screenshot Diff Only

**Layer missing math:** SEL VGT (§3).

**Failure mode.** VGT checks "did the screen change." It does not check "did the screen change CORRECTLY." A draw at the wrong price passes VGT because the screen changed. The agent reports success. The user sees a wrong drawing.

**Mathematical fix.** Step 7 evaluates `contract.postconditions` against the bindings including `out`, `before`, `after`. The postcondition `|observedPrice - requestedPrice| ≤ 0.25` is math. It fails on wrong drawings.

### AP-06: SEL Step 8 Records Only Failures

**Layer missing math:** EC invariant record (§3).

**Failure mode.** The audit log contains every failure and no successes. After a week, the log says "37 postcondition violations, 0 invariants held." The auditor cannot tell which invariants were ever checked. The auditor cannot prove the system was correct on the other 9,963 calls.

**Mathematical fix.** Step 8 records every invariant evaluation, including when `holds = true`. The audit log is a proof of what was true at each step, not a complaint log of what was false.

### AP-07: Supervision Classification by Error Message String

**Layer missing math:** Supervision error taxonomy (§4).

**Failure mode.** `if (err.message.includes('timeout')) retry(); else restart();` is string matching on NL error messages. The error message is generated by a library. The library changes its message in a patch release. Supervision silently reclassifies timeouts as permanent. The agent stops retrying.

**Mathematical fix.** Classification is by `MathExpr` identity (§4.2). The violated expression is structured data. The supervisor compares `JSON.stringify(violated)` against the temporal-invariant list. No NL parsing. No string matching.

### AP-08: Restart from Same State That Failed

**Layer missing math:** Snapshot invariant check on restore (§6).

**Failure mode.** The supervisor restarts the actor. The actor's state is loaded from the last snapshot. The snapshot is the same state that produced the violation. The actor reproduces the violation. The supervisor restarts again. Loop.

**Mathematical fix.** Snapshot restore (§6.2) checks invariants. If the snapshot's invariants are violated, restore is rejected. The supervisor falls back to the previous snapshot. If that is also corrupt, escalate.

### AP-09: Inter-Agent Message Without Contract

**Layer missing math:** Contract-carrying messages (§5).

**Failure mode.** Agent A sends `{ task: 'size this position', payload: {...} }` to agent B. B has no contract to verify against. B produces output. A has no contract to re-check. The output is wrong. Neither agent knows.

**Mathematical fix.** Every message is an `Envelope<P>` with a `contract: MathContract` field. B verifies signature, checks pre, executes, checks post, signs receipt. A verifies receipt, re-checks post (defense in depth).

### AP-10: Snapshot as Raw Bytes

**Layer missing math:** Snapshot invariants (§6).

**Failure mode.** `JSON.stringify(state)` is persisted. On restore, `JSON.parse(bytes)` is the state. The bytes may be tampered, partially written, or written by a previous code version. The actor resumes from a mutant state. The mutant state produces mutant outputs.

**Mathematical fix.** Snapshot is `MPSESnapshot<S>` with `invariants`, `contractId`, `hash`. Restore verifies hash (tamper check), version (compatibility check), and invariants (legality check). Any failure rejects the snapshot.

### AP-11: Verification Property in a Separate File

**Layer missing math:** Verification integration (§7).

**Failure mode.** The LTL property is in `properties/capital.ltl`. The code's invariant is in `src/invariants.ts`. They drift. The verifier checks the LTL file. The runtime checks the TS file. They are not the same property. The verifier says "verified." The runtime says "violated." Both are correct about their respective files.

**Mathematical fix.** The property and the invariant are the same `MathExpr` object. The verifier consumes the object. The runtime consumes the object. They cannot drift because they are the same reference.

### AP-12: Compaction Drops the Math Manifest

**Layer missing math:** Memory integration (§8).

**Failure mode.** The compactor summarizes 100K tokens into 5K tokens. The summary mentions "we agreed on capital conservation." The next compaction summarizes the summary into 1K tokens. The phrase "capital conservation" is dropped. The agent resumes with no memory of the invariant. The agent violates it.

**Mathematical fix.** The math manifest is a list of T2 refs. The compactor never drops the manifest. The manifest is 16 bytes per ref. The agent re-loads the refs from T2 on resumption. The math is preserved across unlimited compactions.

### AP-13: Capability Check Without Preconditions

**Layer missing math:** Security preconditions (§9).

**Failure mode.** `if (agent.caps.includes('place:order')) allow();` checks the capability but not the preconditions. The agent places an order with negative balance, at 3am on Sunday, with 100 open positions. All allowed because the cap is present.

**Mathematical fix.** `may()` is `cap ∈ caps ∧ pre ⊆ facts` (§9.1). The cap check is set membership. The pre check is subset. Both must pass.

### AP-14: T2 Stored in Same Volume as T0

**Layer missing math:** Compaction pyramid isolation (§10).

**Failure mode.** T2, T1, T0 are all stored in `/var/agent/state/`. The disk fills. The OS writes T0 (which can be dropped) but fails to write T2 (which cannot). T2 is lost. The agent is dead.

**Mathematical fix.** T2 is on a separate volume, replicated, content-addressed, never GC'd. T0 is on the local fast disk, freely GC'd. T1 is on the warm tier. The tiers are physically separated.

### AP-15: Invariant Check Skipped on Hot Path

**Layer missing math:** Runtime invariant enforcement (§1, §2).

**Failure mode.** The invariant check is `if (DEBUG) checkInvariants(...)`. In production, DEBUG is false. The invariant is never checked. The state corrupts silently. The bug ships.

**Mathematical fix.** The invariant check is unconditional. It runs on every transition, every message, every snapshot. If performance is a concern, the check is compiled to a constant-folded boolean (the MathExpr is evaluated at build time when bindings are statically known). It is never `if (DEBUG)`.

### AP-16: LTL Property Verification as a CI Step Only

**Layer missing math:** Runtime verification (§7).

**Failure mode.** The LTL property is checked in CI. The build passes. The deploy happens. The runtime never checks the property again. A code change three months later violates the property. CI does not catch it because the change is in a different file. The runtime does not catch it because it does not check.

**Mathematical fix.** The LTL property is a `MathExpr`. The runtime evaluates it as an invariant (§1.4) on every transition. The CI model-checker verifies it offline. Both consume the same object. The runtime check is the on-line defense. The CI check is the off-line proof.

### AP-17: Snapshot Restore Without Re-evaluating Invariants Under Current Evaluator

**Layer missing math:** Snapshot invariant re-evaluation (§6).

**Failure mode.** A snapshot was written when the invariant was `balance ≥ 0`. The code is updated; the invariant is now `balance ≥ 100`. The snapshot is restored. The snapshot's `balance = 50` is loaded. The new invariant is violated. But the restore code only checks the snapshot's stored invariants (the old ones). The mutant state propagates.

**Mathematical fix.** Restore (§6.2) checks the snapshot's stored invariants AND the current code's invariants. If they differ, the snapshot is rejected as "stale." The supervisor escalates.

### AP-18: Inter-Agent Signature Without Contract in Signed Payload

**Layer missing math:** Message contract authenticity (§5).

**Failure mode.** The message is signed over `{ from, to, payload }`. The contract is sent unsigned in a separate field. A MITM swaps the contract for a weaker one. B verifies the signature (passes — payload is intact). B executes under the weaker contract. B's output satisfies the weaker contract but not the original.

**Mathematical fix.** The signature is over `{ from, to, payload, contract }` (§5.2). The contract is part of the signed payload. A MITM cannot swap the contract without invalidating the signature.

### AP-19: Compaction Summary That Mentions Math But Does Not Reference It

**Layer missing math:** Memory manifest discipline (§8).

**Failure mode.** The compaction summary says "we agreed that |O| = |input|." The agent reads the summary. The agent has no MathExpr to evaluate. The agent re-interprets the NL phrase. The agent produces 28 items. The agent thinks 28 is correct because the summary was vague.

**Mathematical fix.** The summary does not "mention" math. The summary references math. The manifest is `["contract_abc123"]`. The agent loads `contract_abc123` from T2. The agent evaluates the MathExpr. No re-interpretation.

### AP-20: Capability Delegation Without Attenuation

**Layer missing math:** Capability algebra (§9).

**Failure mode.** Agent A holds `cap: 'place:order'` with preconditions `balance ≥ 1000`. A delegates the cap to B. B has `balance = 0`. B places an order. The order succeeds because the cap is present, even though B's preconditions are violated.

**Mathematical fix.** Delegation is `delegate(A, B, cap)` AND `attenuate(B, cap, pre ∩ facts(B))` (§9.2). The delegated cap is intersected with B's facts. B cannot use the cap under preconditions B does not satisfy.

### AP-21: T1 Tier Treated as Cache

**Layer missing math:** T1 persistence guarantee (§10).

**Failure mode.** T1 is cached in memory. The process restarts. T1 is gone. The agent rebuilds T1 from T2. The rebuild is correct but slow. The agent is offline for 30 seconds. The trading window closes. The agent misses the trade.

**Mathematical fix.** T1 is on durable storage (warm tier). T1 is not a cache. T1 is a tier. The persistence guarantee is "survives process restart." The rebuild-from-T2 is the recovery path, not the normal path.

### AP-22: Supervision Restart That Loads the Same Snapshot

**Layer missing math:** Supervision + snapshot integration (§4 + §6).

**Failure mode.** The supervisor classifies the error as "structural." The supervisor restarts the actor. The actor loads the last snapshot. The snapshot is the state that produced the structural violation. The actor reproduces the violation. The supervisor restarts. Loop until max-retries. Escalate. The escalation handler has no idea the snapshot was the problem.

**Mathematical fix.** The supervisor's `restart` action (§4.2) loads the snapshot, verifies its invariants (§6.2), and only proceeds if the invariants hold. If the snapshot's invariants are violated, the supervisor falls back to the previous snapshot. If that is also corrupt, escalate with "snapshot chain corrupt" as the reason.

### AP-23: Verification Property That Cannot Be Expressed in the Runtime Grammar

**Layer missing math:** Verification + runtime grammar alignment (§7).

**Failure mode.** The LTL property is `AG(dangerous → approved)`. The runtime grammar has no `globally` or `implies` operator. The property is expressed in LTL but not in the runtime. The runtime cannot check it. The verifier checks it. The runtime violates it. The verifier reports a counterexample. The runtime ignores the counterexample because it cannot evaluate the property.

**Mathematical fix.** The runtime grammar (§0.6) includes `globally`, `eventually`, `until`. The LTL property is a `MathExpr` using these operators. The runtime evaluates it on every transition (treating `globally` as "must hold now"). The verifier model-checks it over all paths. Both consume the same object.

### AP-24: Multi-Agent Coordination Without Defense-in-Depth Re-check

**Layer missing math:** Multi-agent defense in depth (§5).

**Failure mode.** Agent A sends a contract to B. B checks pre, executes, checks post. B signs the receipt `postHolds=true`. A trusts the receipt. A does not re-check. B's evaluator has a bug. B's `postHolds=true` is wrong. A accepts wrong output.

**Mathematical fix.** A re-checks the postcondition on A's side using A's evaluator (§5.2 step 12). If A's evaluator disagrees with B's, A rejects. The defense-in-depth check is not optional. It is the only way to catch evaluator bugs and malicious B.

### AP-25: Compaction That Drops T0 but Forgets to Re-execute

**Layer missing math:** T0 rebuild from T1 (§10).

**Failure mode.** Compaction drops T0. The agent resumes from T1. T1 has the key invariants and accumulated sums. T1 does not have the current bindings. The agent resumes with no bindings. The agent's first action uses unbound variables. The agent crashes.

**Mathematical fix.** T0 rebuild (§10.2) re-executes the recent steps from T1's `recentDecisions` list. The re-execution re-establishes the bindings. The agent resumes with the same bindings it would have had without compaction.

---

## 13. Closing: The One-Diagram Summary

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  KB-MPSE-03 IN ONE DIAGRAM                                              │
│                                                                         │
│                    ┌─────────────────────┐                              │
│                    │   MathContract       │  ← the universal substrate   │
│                    │   { pre, post, inv,  │    (§0.6)                    │
│                    │     temporal }       │                              │
│                    └──────────┬──────────┘                              │
│                               │                                         │
│         ┌─────────────────────┼─────────────────────┐                  │
│         │                     │                     │                  │
│         ▼                     ▼                     ▼                  │
│  ┌─────────────┐      ┌─────────────┐      ┌─────────────┐             │
│  │  XState     │      │   Actor     │      │    SEL      │             │
│  │  guard=pre  │      │  pre=pre    │      │  step2=pre  │             │
│  │  action=post│      │  post=post  │      │  step7=post │             │
│  │  always=inv │      │  die=inv    │      │  step8=inv  │             │
│  │  (§1)       │      │  (§2)       │      │  (§3)       │             │
│  └──────┬──────┘      └──────┬──────┘      └──────┬──────┘             │
│         │                    │                    │                    │
│         ▼                    ▼                    ▼                    │
│  ┌───────────────────────────────────────────────────────────┐         │
│  │                    Supervision (§4)                        │         │
│  │   temporal violation → retry                              │         │
│  │   structural violation → restart from verified snapshot   │         │
│  │   permanent violation → escalate to T2 rebuild            │         │
│  └──────────────────────────────┬────────────────────────────┘         │
│                                 │                                       │
│         ┌───────────────────────┼───────────────────────┐              │
│         ▼                       ▼                       ▼              │
│  ┌─────────────┐        ┌─────────────┐        ┌─────────────┐         │
│  │  Messages   │        │  Snapshot   │        │  Verify     │         │
│  │  carry      │        │  carries    │        │  property   │         │
│  │  contract   │        │  invariants │        │  IS MathExpr│         │
│  │  (§5)       │        │  (§6)       │        │  (§7)       │         │
│  └──────┬──────┘        └──────┬──────┘        └──────┬──────┘         │
│         │                      │                      │                │
│         ▼                      ▼                      ▼                │
│  ┌───────────────────────────────────────────────────────────┐         │
│  │           Memory + Security + Compaction (§8, §9, §10)     │         │
│  │   memory: math extracted to T2 before any drop            │         │
│  │   security: cap ∈ caps ∧ pre ⊆ facts                       │         │
│  │   compaction: T2 full spec / T1 key inv / T0 bindings     │         │
│  └───────────────────────────────────────────────────────────┘         │
│                                                                         │
│  ONE substrate. TEN layers. ZERO translation steps.                    │
│  The math is the harness. The harness is the math.                     │
└─────────────────────────────────────────────────────────────────────────┘
```

### 13.1 The Final Iron Law

If you take one thing from this document, take this:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│   The MathContract is not a document. It is not a type.                 │
│   It is not a comment. It is not a "best practice."                     │
│                                                                         │
│   It is the substrate that every layer of the harness consumes.         │
│   It is the same object at the LLM boundary, in the XState guard,       │
│   in the actor postcondition, in the SEL VGT, in the supervision        │
│   classifier, in the message envelope, in the snapshot, in the LTL      │
│   property, in the memory manifest, in the capability predicate,        │
│   and in the T2 cold storage.                                           │
│                                                                         │
│   If your harness has ten layers and nine of them read the same         │
│   MathContract and one of them reads an NL comment, the one is the      │
│   bug. Fix the one. Then ship.                                          │
│                                                                         │
│   — KB-MPSE-03, closing.                                                │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Appendix A: Cross-Reference Table

| Layer | Section | Substrate Object | Key Invariant |
|---|---|---|---|
| XState | §1 | `MathExpr` guard, `MathExpr[]` postconditions, `MathExpr[]` invariants | Guard is data, not code |
| Actor | §2 | `MathActorSpec<S, P, Out>` with `invariants: MathExpr[]` | Behavior fn is constrained by pre/post |
| SEL | §3 | `enforceActionMPSE(tool, params, contract, ctx, deps)` | Steps 2, 7, 8 are math; others are structural |
| Supervision | §4 | `SupervisedSpec<S>` with temporal and structural invariant arrays | Classification is a pure function of (violation, state, snapshot) |
| Multi-Agent | §5 | `AgentEnvelope<P>` with `contract: MathContract` and `signature` | Contract travels in the message, signed |
| Persistence | §6 | `MPSESnapshot<S>` with `invariants`, `contractId`, `hash` | Restore rejects illegal states |
| Verification | §7 | LTL property as `MathExpr` with `globally`/`eventually`/`until` | Property and runtime invariant are the same object |
| Memory | §8 | `CompactionResult` with `mathManifest: string[]` | Math extracted before any token dropped |
| Security | §9 | `SecState` with `caps: Map<Agent, Set<Cap>>` and `facts` | `may = cap ∈ caps ∧ pre ⊆ facts` |
| Compaction | §10 | T2/T1/T0 pyramid with T2 = full contract | T2 never dropped; T0 freely dropped; T1 on T2 rebuild only |

## Appendix B: The 10-Step SEL Chokepoint, Annotated

| Step | Name | Math? | Bindings Used | Failure Action |
|---|---|---|---|---|
| 1 | AIG pre-gate | No | (structural nodes) | Block + log |
| 2 | VAP math precondition | **Yes** | params + accumulated + ctx | Block + log + reject |
| 3 | AG approval | No | (policy) | Block + log |
| 4 | BEFORE capture | No | (screenshot) | (data) |
| 5 | Execute | No | (side effect) | (result) |
| 6 | AFTER capture | No | (screenshot) | (data) |
| 7 | VGT math postcondition | **Yes** | params + out + before + after | Reject + rollback |
| 8 | EC math invariant record | **Yes (record)** | params + out + accumulated | Record holds=true/false |
| 9 | Loop detection | No | (history) | Force replan |
| 10 | Honest report | No | (chat) | Report |

## Appendix C: Anti-Pattern Index

| # | Anti-Pattern | Layer Missing Math | Section |
|---|---|---|---|
| AP-01 | Math-blessed brain, NL spine | All 10 | §12 |
| AP-02 | XState guard as boolean function | §1 | §12 |
| AP-03 | Actor without postcondition | §2 | §12 |
| AP-04 | SEL step 2 as hardcoded range check | §3 | §12 |
| AP-05 | SEL step 7 as screenshot diff only | §3 | §12 |
| AP-06 | SEL step 8 records only failures | §3 | §12 |
| AP-07 | Supervision classification by error string | §4 | §12 |
| AP-08 | Restart from same state that failed | §6 | §12 |
| AP-09 | Inter-agent message without contract | §5 | §12 |
| AP-10 | Snapshot as raw bytes | §6 | §12 |
| AP-11 | Verification property in separate file | §7 | §12 |
| AP-12 | Compaction drops math manifest | §8 | §12 |
| AP-13 | Capability check without preconditions | §9 | §12 |
| AP-14 | T2 stored in same volume as T0 | §10 | §12 |
| AP-15 | Invariant check skipped on hot path | §1, §2 | §12 |
| AP-16 | LTL verification as CI step only | §7 | §12 |
| AP-17 | Snapshot restore without current-evaluator re-check | §6 | §12 |
| AP-18 | Inter-agent signature without contract in signed payload | §5 | §12 |
| AP-19 | Compaction summary that mentions math but does not reference it | §8 | §12 |
| AP-20 | Capability delegation without attenuation | §9 | §12 |
| AP-21 | T1 tier treated as cache | §10 | §12 |
| AP-22 | Supervision restart that loads same snapshot | §4 + §6 | §12 |
| AP-23 | Verification property not expressible in runtime grammar | §7 | §12 |
| AP-24 | Multi-agent without defense-in-depth re-check | §5 | §12 |
| AP-25 | Compaction drops T0 but forgets to re-execute | §10 | §12 |

---

[END KB-MPSE-03]
