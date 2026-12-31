/**
 * scenarios/scenario2-jesl-and-orderbook.ts — GAUNTLET C (Complex Scenario #2):
 *
 * Tests TWO completely independent complex runtime targets through `mpse-pbt-kernel`:
 *   Part 2A: LIVE `jesl-v3-kernel` (`compileCard` + Kahn DAG cycle refusal + Tier-2 bracket firewall +
 *            `mpse/oracle.ts` discharge + LIVE adversarial bug discovery on `nodes/math-eval.ts`!)
 *   Part 2B: Complex Stateful Multi-Asset Limit Order Book + Margin Escrow + Matching Engine + Crash/Restore
 *            (`L3_STATEFUL_CHAOS` `FastCheck.commands` — first catches & shrinks a subtle price-improvement
 *            escrow leak bug down to a minimal 3-command sequence, then proves the fixed engine across
 *            100 chaotic multi-step runs with exact conservation of funds & MonotonicFSM!).
 */
import { Effect, FastCheck } from "effect"
import "../../jesl-v3-kernel/nodes/index.ts"
import { compileCard } from "../../jesl-v3-kernel/core/compiler.ts"
import { mathEvalNode } from "../../jesl-v3-kernel/nodes/math-eval.ts"
import {
  extractBlueprintContractFromText,
  runMpsePbtWorkflow,
  runPropertySpec,
  runStatefulSpec,
  type PropertySpec,
  type StatefulCommandSpec,
} from "../src/index"

// ============================================================================
// PART 2B: REAL STATEFUL LIMIT ORDER BOOK + MARGIN ESCROW MATCHING ENGINE
// ============================================================================
type OrderState = "OPEN" | "PARTIAL" | "FILLED" | "CANCELLED"

interface Order {
  readonly id: number
  readonly user: string
  readonly side: "BUY" | "SELL"
  readonly price: number
  readonly origQty: number
  remaining: number
  state: OrderState
}

const VALID_ORDER_TRANSITIONS: Record<OrderState, ReadonlyArray<OrderState>> = {
  OPEN: ["PARTIAL", "FILLED", "CANCELLED"],
  PARTIAL: ["PARTIAL", "FILLED", "CANCELLED"],
  FILLED: [],
  CANCELLED: [],
}

class LimitOrderBookEngine {
  private readonly cash = new Map<string, number>()
  private readonly escrow = new Map<string, number>()
  private readonly inventory = new Map<string, number>()
  private readonly orders = new Map<number, Order>()
  private nextOrderId = 1
  public totalDeposited = 0
  public totalWithdrawn = 0
  public readonly fsmViolations: string[] = []

  constructor(private readonly bugPriceImprovementLeak = false) {}

  private transitionOrder(o: Order, next: OrderState): void {
    if (!VALID_ORDER_TRANSITIONS[o.state].includes(next)) {
      this.fsmViolations.push(`ILLEGAL_TRANSITION order#${o.id}: ${o.state} -> ${next}`)
    }
    o.state = next
  }

  deposit(user: string, amount: number): void {
    if (!Number.isInteger(amount) || amount <= 0) return
    this.cash.set(user, (this.cash.get(user) ?? 0) + amount)
    this.totalDeposited += amount
  }

  withdraw(user: string, amount: number): boolean {
    if (!Number.isInteger(amount) || amount <= 0) return false
    const bal = this.cash.get(user) ?? 0
    if (bal < amount) return false
    this.cash.set(user, bal - amount)
    this.totalWithdrawn += amount
    return true
  }

  placeLimit(user: string, side: "BUY" | "SELL", price: number, qty: number): number | null {
    if (!Number.isInteger(price) || price <= 0 || !Number.isInteger(qty) || qty <= 0) return null
    if (side === "BUY") {
      const need = price * qty
      const bal = this.cash.get(user) ?? 0
      if (bal < need) return null
      this.cash.set(user, bal - need)
      this.escrow.set(user, (this.escrow.get(user) ?? 0) + need)
    }

    const order: Order = {
      id: this.nextOrderId++,
      user,
      side,
      price,
      origQty: qty,
      remaining: qty,
      state: "OPEN",
    }
    this.orders.set(order.id, order)
    this.match(order)
    return order.id
  }

  private match(incoming: Order): void {
    while (incoming.remaining > 0) {
      const candidates = [...this.orders.values()].filter(
        (o) =>
          o.id !== incoming.id &&
          o.side !== incoming.side &&
          (o.state === "OPEN" || o.state === "PARTIAL") &&
          o.remaining > 0 &&
          (incoming.side === "BUY" ? o.price <= incoming.price : o.price >= incoming.price)
      )
      if (candidates.length === 0) break
      // Price-time priority
      candidates.sort((a, b) =>
        incoming.side === "BUY" ? a.price - b.price || a.id - b.id : b.price - a.price || a.id - b.id
      )
      const resting = candidates[0]!
      const fillQty = Math.min(incoming.remaining, resting.remaining)
      const execPrice = resting.price // Resting order sets execution price

      const buyer = incoming.side === "BUY" ? incoming : resting
      const seller = incoming.side === "SELL" ? incoming : resting

      const lockedForFill = buyer.price * fillQty
      const paid = execPrice * fillQty
      const refund = lockedForFill - paid

      // Deduct from buyer escrow; pay seller cash; refund price improvement (unless buggy!)
      this.escrow.set(buyer.user, (this.escrow.get(buyer.user) ?? 0) - lockedForFill)
      this.cash.set(seller.user, (this.cash.get(seller.user) ?? 0) + paid)
      if (!this.bugPriceImprovementLeak && refund > 0) {
        this.cash.set(buyer.user, (this.cash.get(buyer.user) ?? 0) + refund)
      }

      this.inventory.set(buyer.user, (this.inventory.get(buyer.user) ?? 0) + fillQty)
      this.inventory.set(seller.user, (this.inventory.get(seller.user) ?? 0) - fillQty)

      incoming.remaining -= fillQty
      resting.remaining -= fillQty

      this.transitionOrder(resting, resting.remaining === 0 ? "FILLED" : "PARTIAL")
      this.transitionOrder(incoming, incoming.remaining === 0 ? "FILLED" : "PARTIAL")
    }
  }

  cancel(orderId: number): boolean {
    const o = this.orders.get(orderId)
    if (!o || (o.state !== "OPEN" && o.state !== "PARTIAL")) return false
    if (o.side === "BUY") {
      const release = o.price * o.remaining
      this.escrow.set(o.user, (this.escrow.get(o.user) ?? 0) - release)
      this.cash.set(o.user, (this.cash.get(o.user) ?? 0) + release)
    }
    o.remaining = 0
    this.transitionOrder(o, "CANCELLED")
    return true
  }

  snapshotAndRestore(): void {
    const snap = JSON.stringify({
      cash: [...this.cash.entries()],
      escrow: [...this.escrow.entries()],
      orders: [...this.orders.entries()],
      nextOrderId: this.nextOrderId,
      totalDeposited: this.totalDeposited,
      totalWithdrawn: this.totalWithdrawn,
    })
    const parsed = JSON.parse(snap)
    this.cash.clear()
    for (const [k, v] of parsed.cash) this.cash.set(k, v)
    this.escrow.clear()
    for (const [k, v] of parsed.escrow) this.escrow.set(k, v)
    this.orders.clear()
    for (const [k, v] of parsed.orders) this.orders.set(k, v)
    this.nextOrderId = parsed.nextOrderId
    this.totalDeposited = parsed.totalDeposited
    this.totalWithdrawn = parsed.totalWithdrawn
  }

  auditInvariants(): string | null {
    if (this.fsmViolations.length > 0) return `FSM violation: ${this.fsmViolations[0]}`
    let totalCash = 0
    let totalEscrow = 0
    for (const [u, c] of this.cash.entries()) {
      if (c < 0) return `NEGATIVE_CASH user=${u} cash=${c}`
      totalCash += c
    }
    for (const [u, e] of this.escrow.entries()) {
      if (e < 0) return `NEGATIVE_ESCROW user=${u} escrow=${e}`
      totalEscrow += e
    }
    const expectedNet = this.totalDeposited - this.totalWithdrawn
    if (totalCash + totalEscrow !== expectedNet) {
      return `CONSERVATION_VIOLATION: cash(${totalCash})+escrow(${totalEscrow})=${totalCash + totalEscrow} != netDeposits(${expectedNet})`
    }
    // Check book is never crossed: bestBid < bestAsk
    const openBuys = [...this.orders.values()].filter((o) => o.side === "BUY" && (o.state === "OPEN" || o.state === "PARTIAL"))
    const openSells = [...this.orders.values()].filter((o) => o.side === "SELL" && (o.state === "OPEN" || o.state === "PARTIAL"))
    if (openBuys.length > 0 && openSells.length > 0) {
      const bestBid = Math.max(...openBuys.map((o) => o.price))
      const bestAsk = Math.min(...openSells.map((o) => o.price))
      if (bestBid >= bestAsk) return `CROSSED_BOOK: bestBid=${bestBid} >= bestAsk=${bestAsk}`
    }
    return null
  }

  getOpenOrderIds(): number[] {
    return [...this.orders.values()].filter((o) => o.state === "OPEN" || o.state === "PARTIAL").map((o) => o.id)
  }
}

function buildOrderBookCommands() {
  const users = ["alice", "bob", "charlie"]
  return FastCheck.commands(
    [
      FastCheck.tuple(FastCheck.constantFrom(...users), FastCheck.integer({ min: 10, max: 500 })).map(([u, amt]) => ({
        check: () => true,
        run: async (m: { step: number }, r: LimitOrderBookEngine) => {
          r.deposit(u, amt)
          m.step++
          const err = r.auditInvariants()
          if (err) throw new Error(err)
        },
        toString: () => `Deposit(${u},${amt})`,
      })),
      FastCheck.tuple(FastCheck.constantFrom(...users), FastCheck.integer({ min: 1, max: 200 })).map(([u, amt]) => ({
        check: () => true,
        run: async (m: { step: number }, r: LimitOrderBookEngine) => {
          r.withdraw(u, amt)
          m.step++
          const err = r.auditInvariants()
          if (err) throw new Error(err)
        },
        toString: () => `Withdraw(${u},${amt})`,
      })),
      FastCheck.tuple(
        FastCheck.constantFrom(...users),
        FastCheck.constantFrom("BUY" as const, "SELL" as const),
        FastCheck.integer({ min: 1, max: 20 }),
        FastCheck.integer({ min: 1, max: 10 })
      ).map(([u, side, price, qty]) => ({
        check: () => true,
        run: async (m: { step: number }, r: LimitOrderBookEngine) => {
          r.placeLimit(u, side, price, qty)
          m.step++
          const err = r.auditInvariants()
          if (err) throw new Error(err)
        },
        toString: () => `Place(${u},${side},p=${price},q=${qty})`,
      })),
      FastCheck.integer({ min: 0, max: 10 }).map((idx) => ({
        check: () => true,
        run: async (m: { step: number }, r: LimitOrderBookEngine) => {
          const open = r.getOpenOrderIds()
          if (open.length > 0) r.cancel(open[idx % open.length]!)
          m.step++
          const err = r.auditInvariants()
          if (err) throw new Error(err)
        },
        toString: () => `Cancel(idx=${idx})`,
      })),
      FastCheck.constant({
        check: () => true,
        run: async (m: { step: number }, r: LimitOrderBookEngine) => {
          r.snapshotAndRestore()
          m.step++
          const err = r.auditInvariants()
          if (err) throw new Error(err)
        },
        toString: () => "SnapshotRestore()",
      }),
    ],
    { maxCommands: 25 }
  )
}

export async function runScenario2() {
  // ---- REAL CODEBASE REGRESSION LOCK on live `jesl-v3-kernel/nodes/math-eval.ts` (fixed via canonicalDeepEq!) ----
  const liveJeslBugHunt = await runPropertySpec({
    id: "LIVE-VERIFY-JESL-MATH-EVAL-CANONICAL-EQ",
    description: "Fuzz LIVE jesl-v3-kernel/nodes/math-eval.ts eq() under key permutation (verifies canonicalDeepEq fix + mutant catches legacy JSON.stringify bug)",
    boundaryCorpus: [{ a: 0, b: 0 }, { z: 1, a: 2, m: 3 }],
    strataArbitraries: {
      L1_SESSION: FastCheck.dictionary(
        FastCheck.string({ minLength: 1, maxLength: 6 }).filter((s) => /^[a-z]+$/.test(s)),
        FastCheck.integer({ min: 0, max: 10 }),
        { minKeys: 2, maxLength: undefined, maxKeys: 5 } as any
      ),
    },
    extractAxes: (obj: Record<string, number>) => ({ keys: Object.keys(obj).length }),
    requiredSpreadAxes: ["keys"],
    execute: async (obj: Record<string, number>) => {
      const rev = Object.fromEntries(Object.entries(obj).reverse())
      const res: any = await Effect.runPromise(
        mathEvalNode.invoke(
          {
            node: {
              id: "probe",
              type: "math-eval",
              config: {
                env: { a: obj, b: rev },
                expr: { _tag: "eq", left: { _tag: "var", name: "a" }, right: { _tag: "var", name: "b" } },
              },
            },
            inbound: {},
          },
          {}
        ) as any
      )
      return res?.outputs?.value
    },
    invariant: (_obj, val) => (val === true ? null : `REAL_BUG_IN_JESL_MATH_EVAL: eq(obj, shuffled(obj)) returned ${String(val)}`),
    mutationProbes: [
      {
        id: "MUT-LEGACY-JSON-STRINGIFY-EQ",
        description: "Legacy JSON.stringify equality bug previously present at math-eval.ts:52",
        mutantFn: (obj: Record<string, number>) => {
          const rev = Object.fromEntries(Object.entries(obj).reverse())
          return JSON.stringify(obj) === JSON.stringify(rev)
        },
      },
    ],
    runsPerStratum: { L1_SESSION: 40 },
    seed: 20261223,
  })

  // ---- REAL SUBTLE EXCHANGE BUG CATCH & SHRINK PROOF (Buggy Order-Book Engine) ----
  const buggyOrderBookCatch = await runStatefulSpec({
    id: "BUGGY-ORDERBOOK-ESCROW-LEAK-CATCH",
    description: "Must automatically discover & shrink the subtle price-improvement escrow refund leak!",
    initialModel: () => ({ step: 0 }),
    createReal: () => new LimitOrderBookEngine(true), // BUG ENABLED!
    commandsArb: buildOrderBookCommands(),
    runs: 80,
    seed: 20261223,
  })

  // ---- FULL PRODUCTION WORKFLOW: Live JESL `compileCard` + Fixed Order-Book Stateful PBT ----
  const properties: PropertySpec<any>[] = [
    // JESL-01: Live `compileCard` accepts valid acyclic DAGs and refuses ALL cyclic DAGs
    {
      id: "JESL-01-COMPILE-CARD-DAG-AND-CYCLE-LAW",
      description: "Live jesl-v3-kernel compileCard compiles valid DAGs cleanly and rejects every cyclic WorkflowDoc loudly",
      boundaryCorpus: [
        { n: 2, cycle: false, edges: [[0, 1]] },
        { n: 2, cycle: true, edges: [[0, 1], [1, 0]] },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          n: FastCheck.integer({ min: 2, max: 7 }),
          cycle: FastCheck.boolean(),
        }).map(({ n, cycle }) => {
          const edges: Array<[number, number]> = []
          for (let i = 0; i < n - 1; i++) edges.push([i, i + 1])
          if (cycle) edges.push([n - 1, 0])
          return { n, cycle, edges }
        }),
      },
      extractAxes: (g: { n: number; cycle: boolean }) => ({ n_nodes: g.n, cycle_flag: g.cycle ? 1 : 0 }),
      requiredSpreadAxes: ["n_nodes", "cycle_flag"],
      execute: async (g: { n: number; cycle: boolean; edges: Array<[number, number]> }) => {
        const doc = {
          $schema: "trident-workflow-v1" as const,
          meta: { name: `pbt-dag-${g.n}`, tier: 1 as const },
          nodes: Array.from({ length: g.n }, (_, i) => ({ id: `n${i}`, type: "gate", config: {} })),
          edges: g.edges.map(([u, v], idx) => ({ from: `n${u}`, to: `n${v}`, via: `ch${idx}` })),
        }
        try {
          const compiled = await Effect.runPromise(compileCard(doc))
          return { ok: true, nodeCount: compiled.doc.nodes.length }
        } catch (e: any) {
          return { ok: false, err: String(e?.message ?? e) }
        }
      },
      invariant: (g: { cycle: boolean }, out: any) => {
        if (g.cycle && out.ok) return `Cyclic WorkflowDoc was NOT rejected by compileCard!`
        if (!g.cycle && !out.ok) return `Valid acyclic WorkflowDoc failed compileCard: ${out.err}`
        return null
      },
      runsPerStratum: { L1_SESSION: 60 },
    },

    // JESL-02: Live `compileCard` Tier-2 Unbracketed Generation Firewall
    {
      id: "JESL-02-TIER2-BRACKET-FIREWALL",
      description: "Live compileCard rejects Tier-2 generation nodes with missing/invalid bracket (floor<0.55 or repair>2) and accepts valid brackets",
      boundaryCorpus: [
        { hasBracket: false, repairMax: 1, floor: 0.8 },
        { hasBracket: true, repairMax: 3, floor: 0.8 },
        { hasBracket: true, repairMax: 1, floor: 0.4 },
        { hasBracket: true, repairMax: 2, floor: 0.75 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          hasBracket: FastCheck.boolean(),
          repairMax: FastCheck.integer({ min: -1, max: 5 }),
          floor: FastCheck.double({ min: 0.0, max: 1.2, noNaN: true, noDefaultInfinity: true }),
        }),
      },
      extractAxes: (inp: { hasBracket: boolean; repairMax: number; floor: number }) => ({
        has_bracket: inp.hasBracket ? 1 : 0,
        repair_max: inp.repairMax,
        floor: inp.floor,
      }),
      requiredSpreadAxes: ["has_bracket", "repair_max", "floor"],
      execute: async (inp: { hasBracket: boolean; repairMax: number; floor: number }) => {
        const node: any = { id: "gen1", type: "prompt", config: {} }
        if (inp.hasBracket) {
          node.bracket = {
            contract: "OutputSchemaV1",
            repair: { target: "gen1", max: inp.repairMax },
            confidenceFloor: inp.floor,
          }
        }
        const doc = {
          $schema: "trident-workflow-v1" as const,
          meta: { name: "tier2-bracket-test", tier: 2 as const },
          nodes: [node],
          edges: [],
        }
        try {
          await Effect.runPromise(compileCard(doc))
          return { ok: true }
        } catch (e: any) {
          return { ok: false, err: String(e?.message ?? e) }
        }
      },
      invariant: (inp: { hasBracket: boolean; repairMax: number; floor: number }, out: any) => {
        const shouldBeValid =
          inp.hasBracket && inp.repairMax >= 0 && inp.repairMax <= 2 && inp.floor >= 0.55 && inp.floor <= 1.0
        if (shouldBeValid && !out.ok) return `Valid Tier-2 bracket rejected: ${out.err}`
        if (!shouldBeValid && out.ok) return `INVALID Tier-2 bracket escaped compileCard! inp=${JSON.stringify(inp)}`
        return null
      },
      runsPerStratum: { L1_SESSION: 80 },
    },
  ]

  const statefulSpecs: StatefulCommandSpec<{ step: number }, LimitOrderBookEngine>[] = [
    {
      id: "ORDERBOOK-FIXED-CONSERVATION-AND-FSM",
      description: "Fixed Multi-Asset Limit Order Book + Margin Escrow + SnapshotRestore preserves Conservation of Funds, Non-Crossed Book, and MonotonicFSM across 100 chaotic command runs",
      initialModel: () => ({ step: 0 }),
      createReal: () => new LimitOrderBookEngine(false), // FIXED!
      commandsArb: buildOrderBookCommands(),
      runs: 100,
      seed: 20261223,
    },
  ]

  const receipt = await runMpsePbtWorkflow({
    runId: "scenario2-jesl-and-orderbook",
    properties,
    statefulSpecs,
    seed: 20261223,
    receiptOutPath: "/tmp/pbt_scenario2_jesl_orderbook_receipt.json",
  })

  console.log(
    JSON.stringify(
      {
        gauntlet: "C_SCENARIO2_JESL_AND_STATEFUL_ORDERBOOK",
        liveBugDiscoveryOnJeslMathEval: {
          status: liveJeslBugHunt.status,
          caughtRealBug: liveJeslBugHunt.witnesses.length > 0,
          shrunkWitness: liveJeslBugHunt.witnesses[0]
            ? {
                numRuns: liveJeslBugHunt.witnesses[0].numRuns,
                numShrinks: liveJeslBugHunt.witnesses[0].numShrinks,
                minimalInput: liveJeslBugHunt.witnesses[0].minimalInput,
                errorMessage: liveJeslBugHunt.witnesses[0].errorMessage,
              }
            : null,
        },
        buggyOrderBookEscrowLeakProbe: {
          status: buggyOrderBookCatch.status,
          caughtBug: buggyOrderBookCatch.witnesses.length > 0,
          shrunkWitness: buggyOrderBookCatch.witnesses[0]
            ? {
                numRuns: buggyOrderBookCatch.witnesses[0].numRuns,
                numShrinks: buggyOrderBookCatch.witnesses[0].numShrinks,
                minimalCommandSequence: buggyOrderBookCatch.witnesses[0].minimalInput,
                errorMessage: buggyOrderBookCatch.witnesses[0].errorMessage,
              }
            : null,
        },
        cleanVerificationWorkflow: {
          overallVerdict: receipt.overallVerdict,
          decisionScore: Number.isFinite(receipt.decisionCell.score) ? receipt.decisionCell.score : "-Infinity",
          proofClass: receipt.proofClass,
          hardVetoes: receipt.hardVetoes,
          totalTrials: receipt.totalTrials,
          totalCounterexamples: receipt.totalCounterexamples,
          chainValid: receipt.chainValid,
          receiptSha256: receipt.receiptSha256,
          properties: receipt.propertyResults.map((r) => ({
            id: r.propertyId,
            status: r.status,
            trials: r.totalTrials,
            witnesses: r.witnesses.length,
            durationMs: r.durationMs,
          })),
        },
      },
      null,
      2
    )
  )

  if (receipt.overallVerdict !== "PASS") process.exit(2)
}

runScenario2().catch((e) => {
  console.error(e)
  process.exit(1)
})
