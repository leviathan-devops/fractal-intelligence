import { spawn } from "node:child_process"
import * as Os from "node:os"
import { Effect, Layer } from "effect"
import { ToolClient, Subagent, Llm, Shell, Fs, Http, Journal, realHttpService } from "../core/caps"
import { JeslCapUnbound } from "../core/errors"
import { Bus } from "../core/bus"
import { CliLive } from "./cli-live"
import { Session, makeSessionLive } from "./session-live"
import { HostTransportTag, type HostTransport } from "./transport"

export { HostTransportTag }
export type { HostTransport }

export class ScriptedTransport implements HostTransport {
  private askAnswers: string[]
  private shouldThrow: boolean
  private invokeImpl?: (tool: string, args: unknown, causationId: string) => unknown
  private dispatchImpl?: (promptFile: string) => unknown
  private callModelImpl?: (req: unknown) => unknown
  constructor(opts: {
    answers?: string[]
    shouldThrow?: boolean
    invokeImpl?: (tool: string, args: unknown, causationId: string) => unknown
    dispatchImpl?: (promptFile: string) => unknown
    callModelImpl?: (req: unknown) => unknown
  } = {}) {
    this.askAnswers = [...(opts.answers ?? [])]
    this.shouldThrow = opts.shouldThrow ?? false
    this.invokeImpl = opts.invokeImpl
    this.dispatchImpl = opts.dispatchImpl
    this.callModelImpl = opts.callModelImpl
  }
  invokeTool(tool: string, args: unknown, causationId: string): Effect.Effect<unknown, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: invokeTool"))
    if (this.invokeImpl) {
      try {
        const v = this.invokeImpl(tool, args, causationId)
        if (v && typeof (v as any).pipe === "function") return v as Effect.Effect<unknown, unknown>
        return Effect.succeed(v)
      } catch (e) { return Effect.fail(e) }
    }
    return Effect.succeed({ ok: true, tool, args, causationId })
  }
  dispatchSubagent(promptFile: string): Effect.Effect<unknown, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: dispatchSubagent"))
    if (this.dispatchImpl) {
      try {
        const v = this.dispatchImpl(promptFile)
        if (v && typeof (v as any).pipe === "function") return v as Effect.Effect<unknown, unknown>
        return Effect.succeed(v)
      } catch (e) { return Effect.fail(e) }
    }
    return Effect.succeed({ ok: true, promptFile })
  }
  callModel(req: { system: string; prompt: string; maxTokens: number; thinking?: { budgetTokens: number } }): Effect.Effect<unknown, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: callModel"))
    if (this.callModelImpl) {
      try {
        const v = this.callModelImpl(req)
        if (v && typeof (v as any).pipe === "function") return v as Effect.Effect<unknown, unknown>
        return Effect.succeed(v)
      } catch (e) { return Effect.fail(e) }
    }
    return Effect.succeed({ text: "scripted-model-output", req })
  }
  ask(question: string, _opts?: { timeoutMs?: number }): Effect.Effect<string, unknown> {
    if (this.shouldThrow) return Effect.fail(new Error("transport failure: ask"))
    const ans = this.askAnswers.shift()
    if (ans === undefined) return Effect.fail(new Error("no scripted answer for: " + question))
    return Effect.succeed(ans)
  }
  pushAnswer(a: string) { this.askAnswers.push(a) }
  get remaining() { return [...this.askAnswers] }
}

export const makeOpenCodeLive = (transport: HostTransport): Layer.Layer<ToolClient | Subagent | Llm | Session | Shell | Fs | Http | Journal | Bus> => {
  const ToolClientLive = Layer.succeed(ToolClient, {
    invoke: (tool: string, args: unknown, causationId: string) => transport.invokeTool(tool, args, causationId)
  })
  const SubagentLive = Layer.succeed(Subagent, {
    dispatch: (promptFile: string) => transport.dispatchSubagent(promptFile)
  })
  const LlmLive2 = Layer.succeed(Llm, {
    callModel: (req: { system: string; prompt: string; maxTokens: number; thinking?: { budgetTokens: number } }) => transport.callModel(req)
  })
  const SessionLiveLayer = makeSessionLive(transport)
  const BusLiveInner = Layer.effect(Bus, Effect.gen(function* () {
    const { makeBus } = yield* Effect.promise(() => import("../core/bus"))
    return yield* makeBus
  }))
  return Layer.mergeAll(CliLive as Layer.Layer<any>, ToolClientLive, SubagentLive, LlmLive2, SessionLiveLayer, BusLiveInner) as Layer.Layer<any>
}

export const OpenCodeLive = (transport: HostTransport) => makeOpenCodeLive(transport)

const SLIM_JESL_ACP_MCP_CONFIG = JSON.stringify({ mcp: {}, permission: { "*": "deny" } })

function extractJsonBody(rawText: string): string {
  const trimmed = rawText.trim()
  const fence = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/i)
  const candidate = (fence?.[1] ?? trimmed).trim()
  try {
    return JSON.stringify(JSON.parse(candidate))
  } catch {
    return candidate
  }
}

async function runLiveOpenCodeAcpPrompt(opts: {
  readonly system: string
  readonly prompt: string
  readonly cwd?: string
  readonly idleMs?: number
  readonly opencodeBin?: string
}): Promise<{ readonly text: string; readonly model: string }> {
  const acpBin = (opts.opencodeBin ?? process.env["JESL_ACP_BIN"] ?? "opencode").trim() || "opencode"
  const idleMs = opts.idleMs ?? 60_000
  const cwd = opts.cwd || process.cwd() || Os.tmpdir()
  const proc = spawn(acpBin, ["acp"], {
    cwd,
    detached: true,
    stdio: ["pipe", "pipe", "pipe"],
    env: {
      ...process.env,
      OPENCODE_CONFIG_CONTENT: SLIM_JESL_ACP_MCP_CONFIG
    }
  })

  const signalGroup = (sig: NodeJS.Signals): void => {
    const pid = proc.pid
    if (!pid || pid <= 1) return
    try {
      process.kill(-pid, sig)
    } catch (groupErr) {
      const groupCode = (groupErr as NodeJS.ErrnoException | undefined)?.code
      if (groupCode !== "ESRCH") {
        try {
          process.kill(pid, sig)
        } catch (pidErr) {
          const pidCode = (pidErr as NodeJS.ErrnoException | undefined)?.code
          if (pidCode !== "ESRCH") {
            process.stderr.write(`[jesl:acp] kill(${pid}, ${sig}) failed: ${String(pidErr)}\n`)
          }
        }
      }
    }
  }

  const killGroup = (): void => {
    signalGroup("SIGTERM")
    const g = setTimeout(() => {
      signalGroup("SIGKILL")
    }, 1500)
    if (typeof g.unref === "function") g.unref()
  }

  return await new Promise<{ readonly text: string; readonly model: string }>((resolve, reject) => {
    let settled = false
    let buf = ""
    let stderrTail = ""
    let sessionId = ""
    let modelName = "opencode-acp"
    const chunks: string[] = []
    let idleTimer: ReturnType<typeof setTimeout> | null = null

    const finish = (err: Error | null, value?: { readonly text: string; readonly model: string }): void => {
      if (settled) return
      settled = true
      if (idleTimer !== null) clearTimeout(idleTimer)
      killGroup()
      if (err) reject(err)
      else resolve(value!)
    }

    const resetIdle = (): void => {
      if (settled) return
      if (idleTimer !== null) clearTimeout(idleTimer)
      idleTimer = setTimeout(() => {
        finish(new Error(`JESL_ACP_IDLE_STALL: no frame for ${idleMs}ms (stderr=${stderrTail.slice(-240)})`))
      }, idleMs)
      if (typeof idleTimer.unref === "function") idleTimer.unref()
    }

    const sendRpc = (payload: Record<string, unknown>): void => {
      if (!proc.stdin || settled) return
      proc.stdin.write(`${JSON.stringify(payload)}\n`)
    }

    resetIdle()
    proc.on("error", (err) => finish(new Error(`JESL_ACP_SPAWN_ERROR: ${err.message}`)))
    proc.on("exit", (code, sig) => {
      if (!settled) {
        finish(new Error(`JESL_ACP_EOF: exited code=${String(code)} sig=${String(sig)} stderr=${stderrTail.slice(-300)}`))
      }
    })
    proc.stderr?.on("data", (d: Buffer) => {
      stderrTail = (stderrTail + d.toString("utf-8")).slice(-2048)
    })
    proc.stdout?.on("data", (d: Buffer) => {
      resetIdle()
      buf += d.toString("utf-8")
      while (true) {
        const nl = buf.indexOf("\n")
        if (nl < 0) break
        const line = buf.slice(0, nl).trim()
        buf = buf.slice(nl + 1)
        if (!line) continue
        let msg: Record<string, any>
        try {
          msg = JSON.parse(line) as Record<string, any>
        } catch (parseErr) {
          finish(new Error(`JESL_ACP_PROTOCOL_CORRUPT: invalid JSON-RPC stdout (${String(parseErr)}): ${line.slice(0, 120)}`))
          return
        }
        if (msg.id === 1 && msg.result) {
          sendRpc({ jsonrpc: "2.0", id: 2, method: "session/new", params: { cwd, mcpServers: [] } })
        } else if (msg.id === 2 && msg.result?.sessionId) {
          sessionId = String(msg.result.sessionId)
          if (typeof msg.result?.models?.currentModelId === "string") {
            modelName = msg.result.models.currentModelId
          }
          const combined = [
            "Do NOT invoke any tools or inspect external files; respond directly with the requested output only.",
            opts.system.trim(),
            opts.prompt.trim()
          ].filter(Boolean).join("\n\n")
          sendRpc({
            jsonrpc: "2.0",
            id: 3,
            method: "session/prompt",
            params: { sessionId, prompt: [{ type: "text", text: combined }] }
          })
        } else if (msg.method === "session/update") {
          const upd = msg.params?.update
          if (upd?.sessionUpdate === "agent_message_chunk" && typeof upd?.content?.text === "string") {
            chunks.push(upd.content.text)
          }
        } else if (msg.id === 3) {
          if (msg.error) {
            finish(new Error(`JESL_ACP_PROMPT_ERROR: ${JSON.stringify(msg.error)}`))
          } else {
            const raw = chunks.join("")
            if (!raw.trim()) {
              finish(new Error("JESL_ACP_EMPTY_RESPONSE: model returned empty output"))
            } else {
              finish(null, { text: extractJsonBody(raw), model: modelName })
            }
          }
        } else if (msg.error && (msg.id === 1 || msg.id === 2)) {
          finish(new Error(`JESL_ACP_INIT_ERROR: ${JSON.stringify(msg.error)}`))
        }
      }
    })

    sendRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: 1, clientCapabilities: {} }
    })
  })
}

function scoreOutputWithSystemOne(opts: {
  readonly prompt: string
  readonly modelOutput: string
  readonly systemOneUrl: string
}): Effect.Effect<number, Error> {
  return Effect.gen(function* () {
    const resp = (yield* realHttpService.request({
      method: "POST",
      url: opts.systemOneUrl,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state: `Prompt:\n${opts.prompt.slice(0, 8000)}\n\nModel JSON Output:\n${opts.modelOutput.slice(0, 8000)}`,
        questions: {
          q_valid: {
            type: "choice",
            question: "Is the Model JSON Output a valid, substantive JSON response answering the Prompt without placeholder [FILL] markers?",
            choices: ["VALID", "INVALID"]
          }
        }
      }),
      timeoutMs: 15_000,
      idleTimeoutMs: 15_000,
      maxRedirects: 0
    }).pipe(Effect.mapError((err) => new Error(`SYSTEMONE_HTTP_ERROR: ${String(err)}`)))) as {
      readonly status: number
      readonly body: string
    }
    if (resp.status < 200 || resp.status >= 300) {
      return yield* Effect.fail(new Error(`SYSTEMONE_HTTP_${resp.status}`))
    }
    let body: Record<string, any>
    try {
      body = JSON.parse(resp.body) as Record<string, any>
    } catch (parseErr) {
      return yield* Effect.fail(new Error(`SYSTEMONE_INVALID_JSON: ${String(parseErr)}`))
    }
    const q = body?.answers?.q_valid
    const pValid = Number(q?.probabilities?.VALID)
    if (!Number.isFinite(pValid) || pValid < 0 || pValid > 1) {
      return yield* Effect.fail(new Error(`SYSTEMONE_INVALID_PROBABILITY: ${String(pValid)}`))
    }
    return pValid
  })
}

/**
 * Real Tier-2 Llm Layer backed by live `opencode acp` synthesis + calibrated `:8090` confidence scoring
 * routed through `realHttpService` (`Http` capability boundary).
 * Fails closed with `[JESL CAP-UNBOUND]` if `opencode acp` or `:8090` is unavailable.
 */
export function makeLiveAcpLlmLayer(opts: { readonly cwd?: string; readonly systemOneUrl?: string; readonly opencodeBin?: string } = {}): Layer.Layer<Llm> {
  const systemOneUrl = opts.systemOneUrl ?? process.env["AGY_SYSTEMONE_URL"] ?? "http://127.0.0.1:8090/v1/systemone"
  return Layer.succeed(Llm, {
    callModel: (req) =>
      Effect.gen(function* () {
        const gen = yield* Effect.tryPromise({
          try: () =>
            runLiveOpenCodeAcpPrompt({
              system: req.system ?? "",
              prompt: req.prompt ?? "",
              cwd: opts.cwd,
              opencodeBin: opts.opencodeBin
            }),
          catch: (err) => new Error(String(err))
        })
        const confidence = yield* scoreOutputWithSystemOne({
          prompt: `${req.system ?? ""}\n${req.prompt ?? ""}`,
          modelOutput: gen.text,
          systemOneUrl
        })
        return { text: gen.text, output: gen.text, confidence, model: gen.model }
      }).pipe(
        Effect.mapError((err) =>
          new JeslCapUnbound({
            code: "[JESL CAP-UNBOUND]",
            node: "llm",
            field: "Llm",
            expected: "live opencode acp synthesis + reachable System One :8090",
            actual: String(err),
            remedy: "ensure opencode acp and :8090 are reachable or bind a HostTransport"
          })
        )
      )
  })
}

/**
 * Adversarial fault-injection Llm Layer strictly for negative-control testing of Tier-2 `verify` gates
 * (emits an un-repaired `[FILL]` payload so downstream gate assertions must deterministically fail).
 */
export function makeFaultInjectionFillLlmLayer(): Layer.Layer<Llm> {
  const faultPayload = JSON.stringify({
    answer: "[FILL] fault-injected unresolved placeholder",
    xrefs: ["fault:injected-fill"],
    open: ["unresolved-fill"]
  })
  return Layer.succeed(Llm, {
    callModel: () => Effect.succeed({ text: faultPayload, output: faultPayload, confidence: 0.99, model: "fault-injection:fill" })
  })
}
