import { Layer } from "effect"
import { ShellLive as CoreShellLive, FsLive as CoreFsLive, HttpLive as CoreHttpLive, JournalLive } from "../core/caps"
import { HashCap } from "../core/journal"
import { createHash } from "node:crypto"

function realHash(input: string): string {
  return createHash("sha256").update(input).digest("hex")
}

const HashCapLiveReal = Layer.succeed(HashCap, { hash: realHash })

export const ShellLive = CoreShellLive
export const FsLive = CoreFsLive
export const HttpLive = CoreHttpLive
export const JournalLiveReal = JournalLive
export const HashReal = HashCapLiveReal

export const CliLive = Layer.mergeAll(ShellLive, FsLive, HttpLive, JournalLive, HashCapLiveReal) as Layer.Layer<never>

export const VerifyLedger = {
  shell: "reused core/caps.ts realShellService (detached process-group spawn + activity-reset idle watchdog + SIGTERM->1s->SIGKILL)",
  fs: "reused core/caps.ts realFsService (node:fs/promises mkdir -p + readFile/writeFile)",
  http: "reused core/caps.ts realHttpService (global fetch wrapped in Effect.tryPromise)",
  hash: "node:crypto createHash sha256",
  platformProbed: "@effect/platform Command/FileSystem/HttpClient available but driver uses node: bindings for determinism (VERIFY-ON-INSTALL: @effect/platform 0.84.11 + platform-node 0.108.1 present, fallback to node: chosen for Shell idle watchdog control)"
}
