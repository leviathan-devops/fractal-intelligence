import { Context, Effect } from "effect"

export interface HostTransport {
  readonly invokeTool: (tool: string, args: unknown, causationId: string) => Effect.Effect<unknown, unknown>
  readonly dispatchSubagent: (promptFile: string) => Effect.Effect<unknown, unknown>
  readonly callModel: (req: { system: string; prompt: string; maxTokens: number; thinking?: { budgetTokens: number } }) => Effect.Effect<unknown, unknown>
  readonly ask: (question: string, opts?: { timeoutMs?: number }) => Effect.Effect<string, unknown>
}

export class HostTransportTag extends Context.Tag("jesl/HostTransport")<HostTransportTag, HostTransport>() {}
