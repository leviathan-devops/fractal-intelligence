import { Effect, Layer } from "effect"
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import * as path from "node:path"
import { LspCap } from "../scanners/lsp"

export interface LspDiagnostic {
  readonly file: string
  readonly line: number
  readonly column: number
  readonly severity: string
  readonly name: string
  readonly message: string
  readonly code: number
}

function resolveCliPath(cliPath: string | undefined): string | null {
  if (cliPath) {
    if (existsSync(cliPath)) return cliPath
    return null
  }
  const candidates = [
    path.resolve("node_modules/.bin/effect-language-service"),
    path.resolve("jesl/node_modules/.bin/effect-language-service"),
    "effect-language-service",
  ]
  for (const c of candidates) {
    if (c === "effect-language-service") return c
    if (existsSync(c)) return c
  }
  return "effect-language-service"
}

function parseOutput(raw: string): { diagnostics: LspDiagnostic[]; filesChecked: number } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (err) {
    throw new Error(`effect-language-service malformed JSON output: ${err instanceof Error ? err.message : String(err)}`)
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("effect-language-service malformed output: expected JSON object")
  }
  const rec = parsed as { diagnostics?: unknown; summary?: { filesChecked?: number } }
  if (!Array.isArray(rec.diagnostics)) {
    throw new Error("effect-language-service malformed output: missing diagnostics array")
  }
  const diags: LspDiagnostic[] = []
  for (const d of rec.diagnostics) {
    if (d === null || typeof d !== "object") {
      throw new Error("effect-language-service malformed diagnostic entry")
    }
    const dd = d as Record<string, unknown>
    diags.push({
      file: String(dd["file"] ?? ""),
      line: Number(dd["line"] ?? 0),
      column: Number(dd["column"] ?? 0),
      severity: String(dd["severity"] ?? "error"),
      name: String(dd["name"] ?? "unknown"),
      message: String(dd["message"] ?? ""),
      code: Number(dd["code"] ?? 0),
    })
  }
  return { diagnostics: diags, filesChecked: rec.summary?.filesChecked ?? diags.length }
}

function findTsConfig(startFile: string): string | null {
  let dir = path.dirname(path.resolve(startFile))
  const root = path.parse(dir).root
  while (true) {
    const candidate = path.join(dir, "tsconfig.json")
    if (existsSync(candidate)) return candidate
    const jeslCandidate = path.join(dir, "jesl", "tsconfig.json")
    if (existsSync(jeslCandidate)) return jeslCandidate
    if (dir === root) break
    dir = path.dirname(dir)
  }
  const jeslFallback = path.resolve("jesl/tsconfig.json")
  if (existsSync(jeslFallback)) return jeslFallback
  return null
}

export function makeEffectLsp(opts?: { cliPath?: string; projectPath?: string }): { diagnose: (file: string) => Effect.Effect<ReadonlyArray<LspDiagnostic>, Error>; isAvailable: () => boolean } {
  const cli = resolveCliPath(opts?.cliPath)
  let binaryMissing = false
  if (cli !== null && cli !== "effect-language-service" && !existsSync(cli)) binaryMissing = true
  if (opts?.cliPath !== undefined && !existsSync(opts.cliPath)) binaryMissing = true
  if (cli === null) binaryMissing = true

  return {
    isAvailable: () => !binaryMissing,
    diagnose: (file: string) =>
      Effect.try({
        try: () => {
          if (binaryMissing || cli === null) {
            throw new Error("effect-language-service binary unavailable (fail-closed)")
          }
          const absFile = path.resolve(file)
          const project = opts?.projectPath ?? findTsConfig(absFile)
          const bin = cli
          const args = ["diagnostics", "--file", absFile, "--format", "json"]
          if (project && existsSync(project)) {
            const content = readFileSync(project, "utf-8")
            const hasPlugin = content.includes("@effect/language-service")
            if (!hasPlugin) {
              args.push("--lspconfig", JSON.stringify({}))
            }
          }
          const result = spawnSync(bin, args, {
            encoding: "utf-8",
            timeout: 15000,
            maxBuffer: 4 * 1024 * 1024,
          })
          if (result.error) {
            const err = result.error as NodeJS.ErrnoException
            if (err.code === "ENOENT") {
              binaryMissing = true
            }
            throw new Error(`effect-language-service spawn failed (${err.code ?? "ERR"}): ${err.message}`)
          }
          const stdout = result.stdout ?? ""
          if (!stdout.trim()) {
            const stderr = (result.stderr ?? "").trim()
            throw new Error(`effect-language-service produced empty output (status=${result.status ?? "null"}${stderr ? `, stderr=${stderr}` : ""})`)
          }
          const { diagnostics } = parseOutput(stdout)
          return diagnostics.filter((d) => d.severity === "error")
        },
        catch: (e) => (e instanceof Error ? e : new Error(String(e))),
      }),
  }
}

export const EffectLspLive = Layer.succeed(LspCap, makeEffectLsp())

export const makeEffectLspLayer = (opts?: { cliPath?: string; projectPath?: string }): Layer.Layer<LspCap> =>
  Layer.succeed(LspCap, makeEffectLsp(opts))

export const AbsentLspLive = Layer.succeed(LspCap, makeEffectLsp({ cliPath: "/nonexistent/effect-language-service-absent" }))
