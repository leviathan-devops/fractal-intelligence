import { describe, expect, it } from "vitest"
import { Effect } from "effect"
import { canonicalDeepEq, mathEvalNode } from "../nodes/math-eval"
import { configLockNode, _resetConfigLock } from "../nodes/config-lock"

describe("math-eval canonicalDeepEq (MPSE PBT witness {\"a\":0,\"b\":0})", () => {
  it("treats key-permuted flat and nested objects as equal across eq/ne/subset/member", async () => {
    const a = { a: 0, b: 0 }
    const b = { b: 0, a: 0 }
    const nestedA = { outer: { z: 1, a: [1, { k2: 2, k1: 1 }] }, flag: true }
    const nestedB = { flag: true, outer: { a: [1, { k1: 1, k2: 2 }], z: 1 } }

    expect(canonicalDeepEq(a, b)).toBe(true)
    expect(canonicalDeepEq(nestedA, nestedB)).toBe(true)
    expect(canonicalDeepEq({ a: 0, b: 1 }, { b: 0, a: 0 })).toBe(false)
    expect(canonicalDeepEq(Number.NaN, Number.NaN)).toBe(false)

    const evalOp = async (expr: any, env: Record<string, unknown>) => {
      const res: any = await Effect.runPromise(
        mathEvalNode.invoke(
          { node: { id: "canon-eq", type: "math-eval", config: { expr, env } }, inbound: {} },
          {}
        ) as any
      )
      return res.outputs.value
    }

    expect(await evalOp({ _tag: "eq", left: { _tag: "var", name: "x" }, right: { _tag: "var", name: "y" } }, { x: a, y: b })).toBe(true)
    expect(await evalOp({ _tag: "ne", left: { _tag: "var", name: "x" }, right: { _tag: "var", name: "y" } }, { x: a, y: b })).toBe(false)
    expect(await evalOp({ _tag: "eq", left: { _tag: "var", name: "x" }, right: { _tag: "var", name: "y" } }, { x: nestedA, y: nestedB })).toBe(true)
    expect(await evalOp({ _tag: "subset", left: { _tag: "var", name: "xs" }, right: { _tag: "var", name: "ys" } }, { xs: [a], ys: [b] })).toBe(true)
    expect(await evalOp({ _tag: "member", item: { _tag: "var", name: "x" }, set: { _tag: "var", name: "ys" } }, { x: nestedA, ys: [nestedB] })).toBe(true)
  })

  it("config-lock treats key-permuted objects as LOCKED_MATCH and rejects real mutations", async () => {
    _resetConfigLock("canon-lock-key")
    const r1: any = await Effect.runPromise(
      configLockNode.invoke(
        { node: { id: "cl-1", type: "config-lock", config: { lockKey: "canon-lock-key", value: { a: 1, b: { y: 2, x: 1 } } } }, inbound: {} },
        {}
      ) as any
    )
    expect(r1.verdict).toBe("PASS")
    expect(r1.evidence.state).toBe("LOCKED")

    const r2: any = await Effect.runPromise(
      configLockNode.invoke(
        { node: { id: "cl-2", type: "config-lock", config: { lockKey: "canon-lock-key", value: { b: { x: 1, y: 2 }, a: 1 } } }, inbound: {} },
        {}
      ) as any
    )
    expect(r2.verdict).toBe("PASS")
    expect(r2.evidence.state).toBe("LOCKED_MATCH")

    const r3: any = await Effect.runPromise(
      configLockNode.invoke(
        { node: { id: "cl-3", type: "config-lock", config: { lockKey: "canon-lock-key", value: { b: { x: 9, y: 2 }, a: 1 } } }, inbound: {} },
        {}
      ) as any
    )
    expect(r3.verdict).toBe("FAIL")
    expect(r3.evidence.state).toBe("MUTATION")
    _resetConfigLock("canon-lock-key")
  })
})
