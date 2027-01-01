import { Effect } from "effect"
import { decodeDoc, validateDoc } from "../core/schema"
import type { WorkflowDoc } from "../core/schema"
import type { JeslError } from "../core/errors"
import { getRegisteredImplSync } from "../core/registry"
import { checkUnbracketed } from "../core/compiler"
import "../nodes/index"

export const isKnownKindSync = (kind: string): boolean => getRegisteredImplSync(kind) !== undefined

export type ValidatedDoc = WorkflowDoc

export const validatedDoc = (raw: unknown): Effect.Effect<ValidatedDoc, JeslError> =>
  Effect.gen(function* () {
    const doc = yield* decodeDoc(raw)
    yield* validateDoc(doc, isKnownKindSync)
    const ub = checkUnbracketed(doc)
    if (ub) return yield* Effect.fail(ub)
    return doc
  })

export interface ToolManifest {
  $schema: "trident-workflow-v1"
  name: string
  description: string
  inputSchema: {
    vars: Record<string, string>
    seedChannel?: string
    channels: string[]
  }
  command: string
  doc: ValidatedDoc
}

export interface ChainStep {
  id: string
  tool: string
  args: unknown
  via?: string
  inboundVia?: string[]
  outboundVia?: string[]
}

export interface ChainDescriptor {
  $schema: "trident-workflow-v1"
  name: string
  description: string
  steps: ChainStep[]
  edges: ReadonlyArray<{ from: string; to: string; via: string }>
}

export interface SkillWriter {
  write: (path: string, content: string) => Effect.Effect<void, unknown>
}

export class InMemoryWriter implements SkillWriter {
  readonly files = new Map<string, string>()
  write = (path: string, content: string): Effect.Effect<void, unknown> =>
    Effect.sync(() => { this.files.set(path, content) })
  has = (path: string) => this.files.has(path)
  get = (path: string) => this.files.get(path)
  list = () => [...this.files.keys()].sort()
  dump = () => new Map(this.files)
}

export const revalidateDoc = (raw: unknown): Effect.Effect<ValidatedDoc, JeslError> =>
  validatedDoc(raw)

export const canonicalJson = (value: unknown): string =>
  JSON.stringify(value, null, 2)
