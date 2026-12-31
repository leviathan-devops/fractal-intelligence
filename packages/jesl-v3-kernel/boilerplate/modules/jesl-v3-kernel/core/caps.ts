// allowed: core/caps.ts hosts live ShellLive/FsLive/HttpLive capability layers without importing drivers/
import { Context, Effect, Layer, Option, Ref, Clock as EffectClock } from "effect"
import * as NodeFs from "node:fs"
import * as NodeHttp from "node:http"
import * as NodeHttps from "node:https"
import * as NodePath from "node:path"
import { spawn, spawnSync } from "node:child_process"
import { JeslCapUnbound } from "./errors"
import { Journal, JournalLive as CanonicalJournalLive, makeJournal, type JournalService as CanonicalJournalService } from "./journal"
import { calibrate as mpseCalibrate, type Sample as MpseSample } from "../mpse/calibrate"
import type { OracleRegistry } from "../mpse/oracle"

export { Journal } from "./journal"
export type JournalService = CanonicalJournalService

export interface ShellService {
  readonly exec: (cmd: string, opts: { timeoutMs: number; maxOutputBytes: number }) => Effect.Effect<unknown, unknown>
}
export interface FsService {
  readonly read: (p: string) => Effect.Effect<string, unknown>
  readonly write: (p: string, body: string) => Effect.Effect<void, unknown>
}
export interface HttpService {
  readonly request: (r: unknown) => Effect.Effect<unknown, unknown>
}
export interface ToolClientService {
  readonly invoke: (tool: string, args: unknown, causationId: string) => Effect.Effect<unknown, unknown>
}
export interface SubagentService {
  readonly dispatch: (promptFile: string) => Effect.Effect<unknown, unknown>
}
export interface LlmService {
  readonly callModel: (req: { system: string; prompt: string; maxTokens: number; thinking?: { budgetTokens: number } }) => Effect.Effect<unknown, unknown>
}
export interface ClockService {
  readonly now: () => Effect.Effect<number>
}
export interface MpseCalibrateService {
  readonly calibrate: (registry: OracleRegistry, samples: ReadonlyArray<MpseSample>) => ReturnType<typeof mpseCalibrate>
}

export class Shell extends Context.Tag("jesl/Shell")<Shell, ShellService>() {}
export class Fs extends Context.Tag("jesl/Fs")<Fs, FsService>() {}
export class Http extends Context.Tag("jesl/Http")<Http, HttpService>() {}
export class ToolClient extends Context.Tag("jesl/ToolClient")<ToolClient, ToolClientService>() {}
export class Subagent extends Context.Tag("jesl/Subagent")<Subagent, SubagentService>() {}
export class Llm extends Context.Tag("jesl/Llm")<Llm, LlmService>() {}
export class ClockTag extends Context.Tag("jesl/Clock")<ClockTag, ClockService>() {}
export class MpseCalibrate extends Context.Tag("jesl/MpseCalibrate")<MpseCalibrate, MpseCalibrateService>() {}

export const Clock = ClockTag

export class ShellCap extends Shell {}
export class FsCap extends Fs {}
export class HttpCap extends Http {}
export class ToolCap extends ToolClient {}
export class SubagentCap extends Subagent {}
export class LlmCap extends Llm {}
export class EmitCap extends Context.Tag("jesl/EmitCap")<EmitCap, { emit: (type: string, payload: unknown) => Effect.Effect<void> }>() {}
export class JournalCap extends Journal {}
export class ClockCap extends ClockTag {}

export type ServiceTag = Context.Tag<any, any>
export type Caps = Shell | Fs | Http | ToolClient | Subagent | Llm | Journal | ClockTag | EmitCap

const tagId = (tag: ServiceTag): string => {
  const anyTag = tag as any
  if (anyTag.key) return String(anyTag.key)
  if (anyTag.identifier) return String(anyTag.identifier)
  if (anyTag._id) return String(anyTag._id)
  return String(tag)
}

const capName = (tag: ServiceTag): string => {
  const id = tagId(tag)
  const parts = id.split("/")
  const last = parts[parts.length - 1] ?? id
  return last.replace(/Cap$/i, "").toLowerCase()
}

function makeUnboundCapError(capLabel: string, nodeId: string, remedy: string): JeslCapUnbound {
  const err = new JeslCapUnbound({
    code: "[JESL CAP-UNBOUND]",
    node: nodeId,
    field: "caps",
    expected: `driver Layer providing ${capLabel}`,
    actual: capLabel,
    remedy
  } as any)
  ;(err as any).cap = capLabel
  ;(err as any).node = nodeId
  return err
}

export const requireCaps = (
  requires: ReadonlyArray<ServiceTag>,
  nodeId: string
): Effect.Effect<void, JeslCapUnbound> =>
  Effect.gen(function* () {
    const ctx: Context.Context<any> = yield* Effect.context<any>()
    for (const tag of requires) {
      const opt = Context.getOption(ctx, tag as any)
      if (Option.isNone(opt)) {
        const capLabel = capName(tag)
        return yield* Effect.fail(
          makeUnboundCapError(capLabel, nodeId, "run under a driver that binds the cap, or drop the node")
        )
      }
    }
  }) as Effect.Effect<void, JeslCapUnbound>

export const provideCaps = <R>(layer: Layer.Layer<R>): Layer.Layer<R> => layer

function killProcessGroup(pid: number | undefined, signal: NodeJS.Signals): boolean {
  if (pid === undefined || pid <= 0) return false
  if (process.platform !== "win32") {
    try {
      process.kill(-pid, signal)
      return true
    } catch (killErr) {
      const code = (killErr as NodeJS.ErrnoException)?.code
      if (code !== "ESRCH" && code !== "EPERM") {
        process.stderr.write(`[jesl.caps] killProcessGroup(-${pid}, ${signal}): ${String(killErr)}\n`)
      }
      return false
    }
  }
  return false
}

export const realShellService: ShellService = {
  exec: (cmd: string, opts: { timeoutMs: number; maxOutputBytes: number }) =>
    Effect.tryPromise({
      try: () =>
        new Promise<{ stdout: string; stderr: string; exitCode: number }>((resolve, reject) => {
          const useProcessGroup = process.platform !== "win32"
          const child = spawn(cmd, {
            shell: true,
            stdio: ["ignore", "pipe", "pipe"],
            detached: useProcessGroup
          })
          let stdout = ""
          let stderr = ""
          let timedOut = false
          let settled = false
          let idleTimer: ReturnType<typeof setTimeout> | undefined
          let forceKillTimer: ReturnType<typeof setTimeout> | undefined
          let finalizeTimer: ReturnType<typeof setTimeout> | undefined
          let killError: unknown

          const clearAllTimers = () => {
            if (idleTimer) { clearTimeout(idleTimer); idleTimer = undefined }
            if (forceKillTimer) { clearTimeout(forceKillTimer); forceKillTimer = undefined }
            if (finalizeTimer) { clearTimeout(finalizeTimer); finalizeTimer = undefined }
          }

          const makeIdleError = (): Error => {
            const detail = killError !== undefined
              ? ` (kill failed: ${killError instanceof Error ? killError.message : String(killError)})`
              : ""
            const err: any = new Error(
              `STREAM_IDLE_STALL_DETECTED: idle timeout after ${opts.timeoutMs}ms${detail}`
            )
            err.code = "TIMEOUT"
            err.reason = "STREAM_IDLE_STALL_DETECTED"
            if (killError !== undefined) err.killError = killError
            return err
          }

          const triggerIdleKill = () => {
            if (settled || timedOut) return
            timedOut = true
            clearAllTimers()
            try {
              const sentGroup = useProcessGroup && killProcessGroup(child.pid, "SIGTERM")
              if (!sentGroup) child.kill("SIGTERM")
            } catch (e) {
              killError = e
            }
            forceKillTimer = setTimeout(() => {
              try {
                const sentGroup = useProcessGroup && killProcessGroup(child.pid, "SIGKILL")
                if (!sentGroup) child.kill("SIGKILL")
              } catch (e) {
                if (killError === undefined) killError = e
              }
            }, 1000)
            forceKillTimer.unref?.()
            finalizeTimer = setTimeout(() => {
              if (settled) return
              settled = true
              clearAllTimers()
              child.stdout?.destroy()
              child.stderr?.destroy()
              reject(makeIdleError())
            }, 2500)
            finalizeTimer.unref?.()
          }

          const resetIdleTimer = () => {
            if (opts.timeoutMs <= 0 || settled || timedOut) return
            if (idleTimer) clearTimeout(idleTimer)
            idleTimer = setTimeout(triggerIdleKill, opts.timeoutMs)
          }

          resetIdleTimer()

          child.stdout?.on("data", (d: Buffer) => {
            resetIdleTimer()
            stdout += d.toString()
            if (stdout.length > opts.maxOutputBytes) stdout = stdout.slice(0, opts.maxOutputBytes)
          })
          child.stderr?.on("data", (d: Buffer) => {
            resetIdleTimer()
            stderr += d.toString()
            if (stderr.length > opts.maxOutputBytes) stderr = stderr.slice(0, opts.maxOutputBytes)
          })
          child.on("error", (e) => {
            if (settled) return
            settled = true
            clearAllTimers()
            reject(e)
          })
          child.on("close", (code, signal) => {
            if (settled) return
            settled = true
            clearAllTimers()
            if (timedOut) {
              reject(makeIdleError())
              return
            }
            const stderrTrimmed = stderr.slice(0, opts.maxOutputBytes)
            if (code === null) {
              resolve({
                stdout: stdout.slice(0, opts.maxOutputBytes),
                stderr: `${stderrTrimmed}${stderrTrimmed ? "\n" : ""}[signal:${signal ?? "UNKNOWN"}]`,
                exitCode: 128
              })
              return
            }
            resolve({
              stdout: stdout.slice(0, opts.maxOutputBytes),
              stderr: stderrTrimmed,
              exitCode: code
            })
          })
        }),
      catch: (e) => e
    })
}

const realFsService: FsService = {
  read: (p: string) =>
    Effect.tryPromise({
      try: () => NodeFs.promises.readFile(p, "utf-8"),
      catch: (e) => e
    }),
  write: (p: string, body: string) =>
    Effect.tryPromise({
      try: async () => {
        await NodeFs.promises.mkdir(NodePath.dirname(p), { recursive: true })
        await NodeFs.promises.writeFile(p, body, "utf-8")
      },
      catch: (e) => e
    })
}

export const realHttpService: HttpService = {
  request: (r: unknown) =>
    Effect.tryPromise({
      try: () =>
        new Promise<{ status: number; body: string; headers: Record<string, string> }>((resolve, reject) => {
          const reqSpec = r as {
            method?: string
            url: string
            headers?: Record<string, string>
            body?: unknown
            idleTimeoutMs?: number
            timeoutMs?: number
            maxRedirects?: number
          }
          const idleMs = typeof reqSpec.idleTimeoutMs === "number" && reqSpec.idleTimeoutMs > 0 ? reqSpec.idleTimeoutMs : 20_000
          const totalTimeoutMs =
            typeof reqSpec.timeoutMs === "number" && reqSpec.timeoutMs > 0
              ? reqSpec.timeoutMs
              : Math.max(idleMs * 3, 60_000)
          const maxRedirects = typeof reqSpec.maxRedirects === "number" && reqSpec.maxRedirects >= 0 ? reqSpec.maxRedirects : 5
          let settled = false
          let idleTimer: ReturnType<typeof setTimeout> | undefined
          let wallTimer: ReturnType<typeof setTimeout> | undefined
          let activeReq: NodeHttp.ClientRequest | undefined

          const clearTimers = () => {
            if (idleTimer) {
              clearTimeout(idleTimer)
              idleTimer = undefined
            }
            if (wallTimer) {
              clearTimeout(wallTimer)
              wallTimer = undefined
            }
          }
          const failOnce = (err: unknown) => {
            if (settled) return
            settled = true
            clearTimers()
            reject(err)
          }

          if (totalTimeoutMs > 0) {
            wallTimer = setTimeout(() => {
              const err: any = new Error(`HTTP_TOTAL_TIMEOUT_EXCEEDED: exceeded total safety deadline ${totalTimeoutMs}ms for ${reqSpec.url}`)
              err.code = "TIMEOUT"
              err.reason = "HTTP_TOTAL_TIMEOUT_EXCEEDED"
              activeReq?.destroy(err)
              failOnce(err)
            }, totalTimeoutMs)
          }

          let initialOrigin: string
          try {
            initialOrigin = new URL(reqSpec.url).origin
          } catch (err) {
            failOnce(err)
            return
          }

          const sendAttempt = (targetUrl: string, method: string, bodyVal: unknown, redirectsLeft: number) => {
            if (settled) return
            try {
              const parsedUrl = new URL(targetUrl)
              if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
                throw new Error(`HTTP_UNSUPPORTED_PROTOCOL: ${parsedUrl.protocol} for ${targetUrl}`)
              }
              const crossOrigin = parsedUrl.origin !== initialOrigin
              const headers: Record<string, string> = {}
              for (const [k, v] of Object.entries(reqSpec.headers ?? {})) {
                const lk = k.toLowerCase()
                if (crossOrigin && (lk === "authorization" || lk === "cookie" || lk === "proxy-authorization")) {
                  continue
                }
                headers[k] = v
              }
              let payload: string | undefined
              if (bodyVal !== undefined && method !== "GET" && method !== "HEAD") {
                payload = typeof bodyVal === "string" ? bodyVal : JSON.stringify(bodyVal)
                const hasCt = Object.keys(headers).some((k) => k.toLowerCase() === "content-type")
                if (!hasCt && typeof bodyVal !== "string") {
                  headers["content-type"] = "application/json"
                }
                const hasCl = Object.keys(headers).some((k) => k.toLowerCase() === "content-length")
                if (!hasCl) {
                  headers["content-length"] = String(Buffer.byteLength(payload, "utf-8"))
                }
              } else {
                for (const k of Object.keys(headers)) {
                  if (k.toLowerCase() === "content-length" || k.toLowerCase() === "content-type") {
                    delete headers[k]
                  }
                }
              }
              const transport = parsedUrl.protocol === "https:" ? NodeHttps : NodeHttp
              const resetIdle = () => {
                if (idleTimer) {
                  clearTimeout(idleTimer)
                  idleTimer = undefined
                }
                if (settled || idleMs <= 0) return
                idleTimer = setTimeout(() => {
                  const err: any = new Error(`STREAM_IDLE_STALL_DETECTED: HTTP idle timeout after ${idleMs}ms for ${targetUrl}`)
                  err.code = "TIMEOUT"
                  err.reason = "STREAM_IDLE_STALL_DETECTED"
                  activeReq?.destroy(err)
                  failOnce(err)
                }, idleMs)
              }

              activeReq = transport.request(
                parsedUrl,
                { method, headers },
                (res) => {
                  resetIdle()
                  const status = res.statusCode ?? 0
                  const loc = res.headers.location
                  if (loc && (status === 301 || status === 302 || status === 303 || status === 307 || status === 308)) {
                    res.resume()
                    if (redirectsLeft <= 0) {
                      failOnce(new Error(`HTTP_REDIRECT_LIMIT_EXCEEDED: maxRedirects=${maxRedirects} for ${targetUrl}`))
                      return
                    }
                    try {
                      const nextUrl = new URL(Array.isArray(loc) ? loc[0]! : loc, parsedUrl).toString()
                      const nextMethod = status === 303 || ((status === 301 || status === 302) && method === "POST") ? "GET" : method
                      const nextBody = nextMethod === "GET" || nextMethod === "HEAD" ? undefined : bodyVal
                      sendAttempt(nextUrl, nextMethod, nextBody, redirectsLeft - 1)
                    } catch (redirErr) {
                      failOnce(redirErr)
                    }
                    return
                  }
                  const chunks: Buffer[] = []
                  res.on("data", (chunk: Buffer) => {
                    resetIdle()
                    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
                  })
                  res.on("end", () => {
                    if (settled) return
                    settled = true
                    clearTimers()
                    const outHeaders: Record<string, string> = {}
                    for (const [k, v] of Object.entries(res.headers)) {
                      if (v !== undefined) outHeaders[k] = Array.isArray(v) ? v.join(", ") : String(v)
                    }
                    resolve({
                      status,
                      body: Buffer.concat(chunks).toString("utf-8"),
                      headers: outHeaders
                    })
                  })
                  res.on("error", failOnce)
                }
              )
              activeReq.on("error", failOnce)
              resetIdle()
              if (payload !== undefined) activeReq.write(payload)
              activeReq.end()
            } catch (err) {
              failOnce(err)
            }
          }

          sendAttempt(reqSpec.url, reqSpec.method ?? "GET", reqSpec.body, maxRedirects)
        }),
      catch: (e) => e
    })
}

export const ShellLive = Layer.succeed(Shell, realShellService)
export const FsLive = Layer.succeed(Fs, realFsService)
export const HttpLive = Layer.succeed(Http, realHttpService)
export const ToolClientLive = Layer.succeed(ToolClient, {
  invoke: (tool: string) =>
    Effect.fail(makeUnboundCapError("toolclient", `ToolClient.invoke(${tool})`, "bind a real HostTransport via makeOpenCodeLive(transport)"))
})
export const SubagentLive = Layer.succeed(Subagent, {
  dispatch: (promptFile: string) =>
    Effect.fail(makeUnboundCapError("subagent", `Subagent.dispatch(${promptFile})`, "bind a real HostTransport via makeOpenCodeLive(transport)"))
})
export const LlmLive = Layer.succeed(Llm, {
  callModel: () =>
    Effect.fail(makeUnboundCapError("llm", "Llm.callModel", "bind a real HostTransport or LLM provider layer"))
})
export const JournalLive = CanonicalJournalLive
export const MpseCalibrateLive = Layer.succeed(MpseCalibrate, { calibrate: mpseCalibrate })
export const ClockLive = Layer.succeed(ClockTag, { now: () => EffectClock.currentTimeMillis })
export const EmitLive = Layer.effect(
  EmitCap,
  Effect.map(Ref.make<Array<{ type: string; payload: unknown; ts: number }>>([]), (eventsRef) => ({
    emit: (type: string, payload: unknown) =>
      Effect.gen(function* () {
        const ts = yield* EffectClock.currentTimeMillis
        yield* Ref.update(eventsRef, (list) => [...list, { type, payload, ts }])
      })
  }))
)

// Explicit test-only layers (isolated from production *Live bindings).
const testShellService: ShellService = { exec: () => Effect.succeed({ stdout: "", stderr: "", exitCode: 0 }) }
const testFsService: FsService = { read: () => Effect.succeed(""), write: () => Effect.void }
const testHttpService: HttpService = { request: () => Effect.succeed({ status: 200, body: "" }) }
const testToolClientService: ToolClientService = { invoke: () => Effect.succeed({ ok: true }) }
const testSubagentService: SubagentService = { dispatch: () => Effect.succeed({ ok: true }) }
const testLlmService: LlmService = { callModel: () => Effect.succeed({ text: "" }) }
const testEmitService = { emit: () => Effect.void }

export const ShellTest = Layer.succeed(Shell, testShellService)
export const FsTest = Layer.succeed(Fs, testFsService)
export const HttpTest = Layer.succeed(Http, testHttpService)
export const ToolClientTest = Layer.succeed(ToolClient, testToolClientService)
export const SubagentTest = Layer.succeed(Subagent, testSubagentService)
export const LlmTest = Layer.succeed(Llm, testLlmService)
export const JournalTest = JournalLive
export const EmitTest = Layer.succeed(EmitCap, testEmitService as any)

export const InMemoryLive = Layer.mergeAll(
  ShellTest,
  FsTest,
  HttpTest,
  ToolClientTest,
  SubagentTest,
  LlmTest,
  JournalTest,
  ClockLive,
  EmitTest
)

export const TestLive = InMemoryLive

export const CliLive = Layer.mergeAll(ShellLive, FsLive, HttpLive, JournalLive, MpseCalibrateLive)
export const OpenCodeLive = Layer.mergeAll(CliLive, ToolClientLive, SubagentLive, LlmLive, EmitLive)

/** Host I/O adapter boundary for core/input-transformer.ts (keeps node:* imports exclusively inside core/caps.ts). */
export interface HostTransformIo {
  readonly existsSync: (p: string) => boolean
  readonly readTextSync: (p: string) => string
  readonly defaultShowMeAuditorPath: () => string
  readonly spawnSyncUtf8: (
    cmd: string,
    args: ReadonlyArray<string>,
    opts: { readonly input?: string; readonly cwd?: string; readonly env?: Record<string, string | undefined>; readonly timeoutMs: number }
  ) => { readonly status: number | null; readonly stdout: string; readonly stderr: string }
}

export const hostTransformIo: HostTransformIo = Object.freeze<HostTransformIo>({
  existsSync: (p: string) => NodeFs.existsSync(p),
  readTextSync: (p: string) => NodeFs.readFileSync(p, "utf-8"),
  defaultShowMeAuditorPath: () => {
    const home = process.env["HOME"] ?? ""
    return home ? NodePath.join(home, ".gemini", "config", "skills", "show-me", "scripts", "show_me_completeness_audit.py") : ""
  },
  spawnSyncUtf8: (cmd, args, opts) => {
    const res = spawnSync(cmd, [...args], {
      input: opts.input,
      cwd: opts.cwd,
      env: opts.env,
      encoding: "utf-8",
      timeout: opts.timeoutMs
    })
    return {
      status: res.status,
      stdout: res.stdout ?? "",
      stderr: res.stderr ?? ""
    }
  }
})

export function buildLiveCapContext(
  boundCaps: ReadonlySet<string>,
  base?: Context.Context<any>
): Context.Context<any> {
  let ctx: Context.Context<any> = base ?? (Context.empty() as Context.Context<any>)
  const liveEmitEvents = Ref.unsafeMake<Array<{ type: string; payload: unknown; ts: number }>>([])
  const liveEmitService = {
    emit: (type: string, payload: unknown) =>
      Effect.gen(function* () {
        const ts = yield* EffectClock.currentTimeMillis
        yield* Ref.update(liveEmitEvents, (list) => [...list, { type, payload, ts }])
      })
  }
  const failClosedToolClient: ToolClientService = {
    invoke: (tool: string) =>
      Effect.fail(makeUnboundCapError("toolclient", `ToolClient.invoke(${tool})`, "bind a real HostTransport via makeOpenCodeLive(transport)"))
  }
  const failClosedSubagent: SubagentService = {
    dispatch: (promptFile: string) =>
      Effect.fail(makeUnboundCapError("subagent", `Subagent.dispatch(${promptFile})`, "bind a real HostTransport via makeOpenCodeLive(transport)"))
  }
  const failClosedLlm: LlmService = {
    callModel: () =>
      Effect.fail(makeUnboundCapError("llm", "Llm.callModel", "bind a real HostTransport or LLM provider layer"))
  }

  for (const cap of boundCaps) {
    if (cap === "Shell") {
      if (Option.isNone(Context.getOption(ctx, Shell as any))) {
        ctx = Context.add(ctx, Shell, realShellService) as Context.Context<any>
      }
    } else if (cap === "Fs") {
      if (Option.isNone(Context.getOption(ctx, Fs as any))) {
        ctx = Context.add(ctx, Fs, realFsService) as Context.Context<any>
      }
    } else if (cap === "Http") {
      if (Option.isNone(Context.getOption(ctx, Http as any))) {
        ctx = Context.add(ctx, Http, realHttpService) as Context.Context<any>
      }
    } else if (cap === "Clock") {
      if (Option.isNone(Context.getOption(ctx, ClockTag as any))) {
        ctx = Context.add(ctx, ClockTag, { now: () => EffectClock.currentTimeMillis }) as Context.Context<any>
      }
    } else if (cap === "Journal") {
      if (Option.isNone(Context.getOption(ctx, Journal as any))) {
        ctx = Context.add(ctx, Journal, Effect.runSync(makeJournal)) as Context.Context<any>
      }
    } else if (cap === "EmitCap" || cap === "Emit") {
      if (Option.isNone(Context.getOption(ctx, EmitCap as any))) {
        ctx = Context.add(ctx, EmitCap, liveEmitService) as Context.Context<any>
      }
    } else if (cap === "ToolClient") {
      if (Option.isNone(Context.getOption(ctx, ToolClient as any))) {
        ctx = Context.add(ctx, ToolClient, failClosedToolClient) as Context.Context<any>
      }
    } else if (cap === "Subagent") {
      if (Option.isNone(Context.getOption(ctx, Subagent as any))) {
        ctx = Context.add(ctx, Subagent, failClosedSubagent) as Context.Context<any>
      }
    } else if (cap === "Llm") {
      if (Option.isNone(Context.getOption(ctx, Llm as any))) {
        ctx = Context.add(ctx, Llm, failClosedLlm) as Context.Context<any>
      }
    } else if (cap === "mpse:calibrate" || cap === "MpseCalibrate") {
      if (Option.isNone(Context.getOption(ctx, MpseCalibrate as any))) {
        ctx = Context.add(ctx, MpseCalibrate, { calibrate: mpseCalibrate }) as Context.Context<any>
      }
    } else {
      throw makeUnboundCapError(
        cap,
        "buildLiveCapContext",
        `provide a real Context service for unknown capability '${cap}' or remove it from boundCaps`
      )
    }
  }
  return ctx
}
