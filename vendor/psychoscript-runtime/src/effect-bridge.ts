/**
 * Effect-TS bridge over `psychoscript/effect`.
 *
 * Ready-to-import substrate for Effect-TS engines (JESL, AetherMachine, PARAGON, LASME,
 * Cloudflare Durable Objects) where host functions return native `Effect` values and
 * fiber interruption propagates directly into in-flight host calls.
 */
import { Effect } from "effect";
import { Host, Runtime, toBytes, type Json, type Snapshot } from "psychoscript/effect";

// psychoscript/effect 0.17.x does not root-export Outcome; mirror the shapes
// (fields per dist/runtime/execute.d.ts), named at this module.
interface EffectSuspended {
  readonly ok: "suspended";
  readonly state: Snapshot;
}
interface EffectResultOk {
  readonly ok: true;
  readonly value: Json;
  readonly warnings?: ReadonlyArray<unknown>;
  readonly logs?: ReadonlyArray<string>;
  readonly truncated?: boolean;
  readonly metadata: Json;
}
interface EffectResultErr {
  readonly ok: false;
  readonly error: { readonly kind: string; readonly message: string; readonly location?: unknown; readonly suggestions?: ReadonlyArray<string> };
  readonly warnings?: ReadonlyArray<unknown>;
  readonly logs?: ReadonlyArray<string>;
  readonly truncated?: boolean;
  readonly metadata: Json;
}
type EffectOutcome = EffectResultOk | EffectResultErr | EffectSuspended;

export interface EffectSandboxOptions {
  timeoutMs?: number;
  maxOutputBytes?: number;
  extraGlobals?: Record<string, unknown>;
}

export function makeEffectPsychoscriptRuntime(options: EffectSandboxOptions = {}) {
  return Runtime.make({
    limits: {
      timeoutMs: options.timeoutMs ?? 15_000,
      maxOutputBytes: options.maxOutputBytes ?? 64_000,
    },
    globals: () => ({
      effectHost: {
        pure: Host.fn((args) => Effect.succeed((args[0] ?? null) as Json)),
        now: Host.fn(() => Effect.sync(() => new Date().toISOString())),
      },
      ...(options.extraGlobals ?? {}),
    }),
  });
}

export function runEffectPsychoscript(
  code: string,
  bindings?: Record<string, Json>,
  options?: EffectSandboxOptions
): Effect.Effect<EffectOutcome, unknown> {
  const runtime = makeEffectPsychoscriptRuntime(options);
  return runtime.program(code, { bindings }).run();
}

export { Host, Runtime, toBytes };
