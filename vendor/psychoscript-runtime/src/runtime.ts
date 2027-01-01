import { Host, Runtime, parseProgram, toBytes, type Json, type Snapshot } from "psychoscript";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { PsychoStore } from "./db.ts";
import { runJeslFtaEval, runJeslWorkflowDoc } from "./jesl-bridge.ts";
import { parseInputBlocks } from "./input-blocks.ts";
import { callAoLocal, compileAfmcConduit, runBoundedShell, runOpenCodeAcp, type AcpRunOptions } from "./acp-bridge.ts";

// Keep local narrow Outcome/Program aliases compatible across psychoscript 0.21.x
interface PsychoSuspended {
  readonly ok: "suspended";
  readonly state: Snapshot;
}
interface PsychoResultOk {
  readonly ok: true;
  readonly value: Json;
  readonly warnings?: ReadonlyArray<unknown>;
  readonly logs?: ReadonlyArray<string>;
  readonly truncated?: boolean;
  readonly metadata: Json;
}
interface PsychoResultErr {
  readonly ok: false;
  readonly error: { readonly kind: string; readonly message: string; readonly location?: unknown; readonly suggestions?: ReadonlyArray<string> };
  readonly warnings?: ReadonlyArray<unknown>;
  readonly logs?: ReadonlyArray<string>;
  readonly truncated?: boolean;
  readonly metadata: Json;
}
type PsychoOutcome = PsychoResultOk | PsychoResultErr | PsychoSuspended;
interface PsychoProgram {
  run(): Promise<PsychoOutcome>;
  suspend(): Promise<PsychoOutcome>;
}

const TDAI_SCRIPTS_DIR = join(homedir(), ".gemini", "config", "plugins", "tencentdb-memory", "scripts");
const isSelfContained = (): boolean => process.env.PSYCHOSCRIPT_SELF_CONTAINED === "1";
const denyExternalInSelfContained = (ns: string): never => {
  throw Host.fail(
    "SELF_CONTAINED_EXTERNAL_DISABLED",
    `Namespace '${ns}' is disabled in self-contained mode (PSYCHOSCRIPT_SELF_CONTAINED=1; no ACP, subagents, or external API models).`,
    ["Use local in-process namespaces instead: fs, git, local, kv, gate, shell, sys."],
  );
};
const MAX_READ_BYTES = 128_000;
const BLOCKED_PATH_PATTERNS = [
  /(^|\/)\.ssh\/id_/i,
  /(^|\/)\.env($|\.)/i,
  /(^|\/)secrets?(\/|$|\.)/i,
  /(^|\/).*\.pem$/i,
  /(^|\/).*\.key$/i,
  /tdai-identity\.json$/i,
  /credentials\.json$/i,
];

function expandPath(raw: string): string {
  const p = String(raw || "").trim();
  if (!p) throw Host.fail("INVALID_PATH", "Path must be a non-empty string");
  if (p.startsWith("~/")) return resolve(join(homedir(), p.slice(2)));
  return isAbsolute(p) ? resolve(p) : resolve(process.cwd(), p);
}

function assertReadablePath(raw: string): string {
  const full = expandPath(raw);
  for (const re of BLOCKED_PATH_PATTERNS) {
    if (re.test(full)) {
      throw Host.fail("SECRET_PATH_BLOCKED", `Refused to read sensitive path: ${full}`, [
        "Psychoscript fs namespace is confined and blocks SSH keys, .env files, private keys, and credentials.",
      ]);
    }
  }
  return full;
}

function assertLoopbackUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(String(raw || ""));
  } catch {
    throw Host.fail("INVALID_URL", `Invalid URL: ${raw}`);
  }
  const host = u.hostname.toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost" && host !== "::1") {
    throw Host.fail(
      "NON_LOOPBACK_BLOCKED",
      `local.* HTTP only allows loopback (127.0.0.1 / localhost), got host '${host}'`,
      ["Use local.* for local control planes (:8420 TencentDB, :8090 System One, :18080 OpenGrok, :18100 GLM-5.3-Flash)."]
    );
  }
  return u;
}

function runGit(repoPath: string, args: string[]): string {
  const cwd = assertReadablePath(repoPath);
  const res = spawnSync("git", args, { cwd, encoding: "utf8", timeout: 10_000, maxBuffer: 512 * 1024 });
  if (res.error) throw Host.fail("GIT_EXEC_FAILED", String(res.error));
  if (res.status !== 0) {
    throw Host.fail("GIT_FAILED", (res.stderr || res.stdout || `git exited ${res.status}`).trim().slice(0, 600));
  }
  return (res.stdout || "").trim();
}

function callTdaiPython(fnExpr: string, payload: Record<string, unknown>): unknown {
  const pyCode = `
import json, sys
sys.path.insert(0, ${JSON.stringify(TDAI_SCRIPTS_DIR)})
try:
    import tdai_client
except ModuleNotFoundError:
    import tencentdb_client as tdai_client
args = json.loads(sys.argv[1])
res = ${fnExpr}
print(json.dumps(res, default=str))
`;
  const res = spawnSync("python3", ["-c", pyCode, JSON.stringify(payload)], {
    encoding: "utf8",
    timeout: 12_000,
    maxBuffer: 512 * 1024,
  });
  if (res.error) throw Host.fail("TDAI_SPAWN_FAILED", String(res.error));
  if (res.status !== 0) {
    throw Host.fail("TDAI_CALL_FAILED", (res.stderr || res.stdout || `exit ${res.status}`).trim().slice(0, 600));
  }
  try {
    return JSON.parse(res.stdout.trim() || "null");
  } catch {
    return res.stdout.trim();
  }
}

export interface PsychoRunOptions {
  code: string;
  bindings?: Record<string, Json>;
  timeoutMs?: number;
  maxOutputBytes?: number;
  label?: string;
  runId?: string;
}

export interface PsychoResumeOptions {
  runId: string;
  resolution?: Json;
  rejectReason?: string;
  timeoutMs?: number;
  maxOutputBytes?: number;
}

export interface PsychoCheckResult {
  ok: boolean;
  parseError?: unknown;
  warnings: string[];
}

export function checkPsychoscript(code: string): PsychoCheckResult {
  const warnings: string[] = [];
  const blocks = parseInputBlocks(code);
  if (!blocks.ok) {
    return { ok: false, parseError: blocks.error, warnings };
  }
  const cleanCode = blocks.code;
  if (/\b(setTimeout|setInterval|clearTimeout)\b/.test(cleanCode)) {
    warnings.push("Timers (setTimeout/setInterval) do not exist in Psychoscript. Use await gate.waitFor(...) for durable waits.");
  }
  if (/\b(require\s*\(|process\.|Bun\.|Deno\.)/.test(cleanCode)) {
    warnings.push("Ambient host globals (require/process/Bun) are confined out. Use fs, git, tdai, local, kv, gate, jesl, acp, afmc, ao, shell, sys.");
  }
  if (/\bfetch\s*\(/.test(cleanCode)) {
    warnings.push("Ambient fetch() is blocked. Use local.httpGet(url) / local.httpPost(url, body) for loopback services.");
  }
  const parsed = parseProgram(cleanCode, { typescript: true });
  if (!parsed.ok) {
    return { ok: false, parseError: parsed.error, warnings };
  }
  return { ok: true, warnings };
}

interface ActiveSuspendHooks {
  triggerSuspend: (gateId: string) => void;
}

export class PsychoscriptEngine {
  readonly store: PsychoStore;
  private readonly activeHooks = new Map<string, ActiveSuspendHooks>();

  constructor(store?: PsychoStore) {
    this.store = store ?? new PsychoStore();
  }

  makeRuntime(timeoutMs = 30_000, maxOutputBytes = 64_000): Runtime {
    const store = this.store;
    const activeHooks = this.activeHooks;

    const makeGateDurableFn = (kind: "approve" | "waitFor") =>
      Host.durableFn<{ gateId: string; runId: string; callKey: string; kind: string; title: string }>({
        start: (args, call) => {
          const title = String(args[0] ?? (kind === "approve" ? "Approval required" : "External event"));
          const payload = args.length > 1 ? args[1] : null;
          const gateId = `gate-${randomUUID().slice(0, 12)}`;
          const runId = call.key.split(":")[0] || "unknown";
          const row = store.upsertGate(gateId, runId, call.key, kind, title, payload);
          return {
            gateId: row.gate_id,
            runId: row.run_id,
            callKey: row.call_key,
            kind: row.kind,
            title: row.title,
          };
        },
        wait: (data, call) => {
          const row = store.getGate(data.gateId);
          if (!row) {
            throw Host.fail("GATE_NOT_FOUND", `Gate ${data.gateId} missing from store`);
          }
          if (row.status === "resolved") {
            return row.resolution_json ? JSON.parse(row.resolution_json) : true;
          }
          if (row.status === "rejected") {
            throw Host.fail("GATE_REJECTED", row.reject_reason || `Gate '${row.title}' was rejected`);
          }
          if (row.status === "cancelled") {
            throw Host.fail("GATE_CANCELLED", `Gate '${row.title}' was cancelled`);
          }
          // Still pending: notify driver to cleanly suspend VM to bytes!
          const hook = activeHooks.get(data.runId);
          if (hook) {
            queueMicrotask(() => hook.triggerSuspend(data.gateId));
          }
          return new Promise<never>((_resolve, reject) => {
            if (call.signal.aborted) {
              reject(new Error("suspended"));
              return;
            }
            call.signal.addEventListener("abort", () => reject(new Error("suspended")), { once: true });
          });
        },
        cancel: (data) => {
          store.cancelGate(data.gateId);
        },
      });

    return Runtime.make({
      typescript: true,
      translate: { functions: "drop", promises: "await", arrayBuffers: "preserve" },
      limits: {
        timeoutMs: Math.max(500, Math.min(300_000, Number(timeoutMs) || 30_000)),
        maxOutputBytes: Math.max(1024, Math.min(512_000, Number(maxOutputBytes) || 64_000)),
        maxValueDepth: 256,
      },
      globals: () => ({
        fs: {
          read: Host.fn(
            (args) => {
              const p = assertReadablePath(String(args[0] ?? ""));
              if (!existsSync(p)) throw Host.fail("ENOENT", `File not found: ${p}`);
              const st = statSync(p);
              if (st.isDirectory()) throw Host.fail("EISDIR", `Path is a directory: ${p}`);
              const startLine = args[1] !== undefined ? Math.max(1, Number(args[1])) : undefined;
              const endLine = args[2] !== undefined ? Math.max(1, Number(args[2])) : undefined;
              const raw = readFileSync(p, "utf8");
              if (startLine !== undefined || endLine !== undefined) {
                const lines = raw.split(/\r?\n/);
                const s = (startLine ?? 1) - 1;
                const e = endLine ?? lines.length;
                const slice = lines.slice(s, e).join("\n");
                return slice.length > MAX_READ_BYTES ? slice.slice(0, MAX_READ_BYTES) + "\n...[truncated]" : slice;
              }
              return raw.length > MAX_READ_BYTES ? raw.slice(0, MAX_READ_BYTES) + "\n...[truncated]" : raw;
            },
            { type: "async", idempotent: true }
          ),
          readJson: Host.fn(
            (args) => {
              const p = assertReadablePath(String(args[0] ?? ""));
              if (!existsSync(p)) throw Host.fail("ENOENT", `File not found: ${p}`);
              const raw = readFileSync(p, "utf8");
              if (raw.length > MAX_READ_BYTES * 4) throw Host.fail("FILE_TOO_LARGE", `JSON exceeds limit: ${p}`);
              return JSON.parse(raw);
            },
            { type: "async", idempotent: true }
          ),
          stat: Host.fn(
            (args) => {
              const p = assertReadablePath(String(args[0] ?? ""));
              if (!existsSync(p)) return { exists: false, path: p };
              const st = statSync(p);
              return {
                exists: true,
                path: p,
                size: st.size,
                isDir: st.isDirectory(),
                isFile: st.isFile(),
                mtimeMs: st.mtimeMs,
              };
            },
            { type: "async", idempotent: true }
          ),
          list: Host.fn(
            (args) => {
              const p = assertReadablePath(String(args[0] ?? "."));
              const limit = Math.max(1, Math.min(500, Number(args[1] ?? 200)));
              if (!existsSync(p)) throw Host.fail("ENOENT", `Directory not found: ${p}`);
              return readdirSync(p, { withFileTypes: true })
                .slice(0, limit)
                .map((d) => ({ name: d.name, isDir: d.isDirectory(), isFile: d.isFile() }));
            },
            { type: "async", idempotent: true }
          ),
          glob: Host.fn(
            async (args) => {
              const dir = assertReadablePath(String(args[0] ?? "."));
              const pattern = String(args[1] ?? "**/*");
              const limit = Math.max(1, Math.min(500, Number(args[2] ?? 100)));
              const glob = new Bun.Glob(pattern);
              const out: string[] = [];
              for await (const match of glob.scan({ cwd: dir, onlyFiles: true })) {
                out.push(match);
                if (out.length >= limit) break;
              }
              return out;
            },
            { type: "async", idempotent: true }
          ),
          grep: Host.fn(
            async (args) => {
              const dir = assertReadablePath(String(args[0] ?? "."));
              const pattern = String(args[1] ?? "");
              if (!pattern) throw Host.fail("INVALID_PATTERN", "grep pattern must be non-empty");
              const opts = (args[2] && typeof args[2] === "object" ? args[2] : {}) as Record<string, unknown>;
              const globPat = String(opts.glob ?? "**/*");
              const maxMatches = Math.max(1, Math.min(200, Number(opts.maxMatches ?? 50)));
              const re = new RegExp(pattern, opts.caseSensitive === false ? "i" : "");
              const glob = new Bun.Glob(globPat);
              const hits: Array<{ file: string; line: number; text: string }> = [];
              for await (const rel of glob.scan({ cwd: dir, onlyFiles: true })) {
                if (rel.includes("node_modules/") || rel.includes(".git/")) continue;
                const full = join(dir, rel);
                if (BLOCKED_PATH_PATTERNS.some((bp) => bp.test(full))) continue;
                try {
                  const st = statSync(full);
                  if (st.size > 512_000) continue;
                  const lines = readFileSync(full, "utf8").split(/\r?\n/);
                  for (let i = 0; i < lines.length; i++) {
                  const lineText = lines[i] ?? "";
                  if (re.test(lineText)) {
                    hits.push({ file: rel, line: i + 1, text: lineText.slice(0, 240) });
                      if (hits.length >= maxMatches) return hits;
                    }
                  }
                } catch {
                  // skip binary/unreadable
                }
              }
              return hits;
            },
            { type: "async", idempotent: true }
          ),
        },
        git: {
          status: Host.fn((args) => runGit(String(args[0] ?? "."), ["status", "--short"]), {
            type: "async",
            idempotent: true,
          }),
          branch: Host.fn((args) => runGit(String(args[0] ?? "."), ["rev-parse", "--abbrev-ref", "HEAD"]), {
            type: "async",
            idempotent: true,
          }),
          log: Host.fn(
            (args) => {
              const limit = Math.max(1, Math.min(50, Number(args[1] ?? 10)));
              return runGit(String(args[0] ?? "."), ["log", `-${limit}`, "--oneline"]);
            },
            { type: "async", idempotent: true }
          ),
          diffStat: Host.fn(
            (args) => {
              const ref = args[1] ? [String(args[1])] : [];
              return runGit(String(args[0] ?? "."), ["diff", "--stat", ...ref]);
            },
            { type: "async", idempotent: true }
          ),
        },
        tdai: {
          health: Host.fn(
            () => (isSelfContained() ? denyExternalInSelfContained("tdai") : callTdaiPython("tdai_client.health()", {})),
            { type: "async", idempotent: true },
          ),
          recall: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("tdai")
                : callTdaiPython("tdai_client.recall(args['query'], limit=args['limit'])", {
                    query: String(args[0] ?? ""),
                    limit: Math.max(1, Math.min(20, Number(args[1] ?? 5))),
                  }),
            { type: "async", idempotent: true },
          ),
          kbLookup: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("tdai")
                : callTdaiPython("tdai_client.kb_lookup(args['query'], limit=args['limit'])", {
                    query: String(args[0] ?? ""),
                    limit: Math.max(1, Math.min(20, Number(args[1] ?? 5))),
                  }),
            { type: "async", idempotent: true },
          ),
          csaLookup: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("tdai")
                : callTdaiPython("tdai_client.csa_lookup(args['query'], limit=args['limit'])", {
                    query: String(args[0] ?? ""),
                    limit: Math.max(1, Math.min(20, Number(args[1] ?? 5))),
                  }),
            { type: "async", idempotent: true },
          ),
        },
        local: {
          httpGet: Host.fn(
            async (args) => {
              const u = assertLoopbackUrl(String(args[0] ?? ""));
              const headers = (args[1] && typeof args[1] === "object" ? args[1] : {}) as Record<string, string>;
              const res = await fetch(u.toString(), { method: "GET", headers, signal: AbortSignal.timeout(10_000) });
              const text = await res.text();
              let json: unknown = undefined;
              try {
                json = JSON.parse(text);
              } catch {}
              return { status: res.status, ok: res.ok, json: json ?? null, text: json ? undefined : text.slice(0, 32_000) };
            },
            { type: "async", idempotent: true }
          ),
          httpPost: Host.fn(
            async (args) => {
              const u = assertLoopbackUrl(String(args[0] ?? ""));
              const body = args[1] ?? {};
              const headers = {
                "content-type": "application/json",
                ...((args[2] && typeof args[2] === "object" ? args[2] : {}) as Record<string, string>),
              };
              const res = await fetch(u.toString(), {
                method: "POST",
                headers,
                body: typeof body === "string" ? body : JSON.stringify(body),
                signal: AbortSignal.timeout(20_000),
              });
              const text = await res.text();
              let json: unknown = undefined;
              try {
                json = JSON.parse(text);
              } catch {}
              return { status: res.status, ok: res.ok, json: json ?? null, text: json ? undefined : text.slice(0, 32_000) };
            },
            { type: "async" }
          ),
        },
        kv: {
          get: Host.fn((args) => store.kvGet(String(args[0] ?? "")), { type: "async", idempotent: true }),
          set: Host.fn((args) => {
            store.kvSet(String(args[0] ?? ""), args[1] ?? null);
            return true;
          }),
          delete: Host.fn((args) => store.kvDelete(String(args[0] ?? ""))),
          list: Host.fn((args) => store.kvList(String(args[0] ?? "")), { type: "async", idempotent: true }),
        },
        gate: {
          approve: makeGateDurableFn("approve"),
          waitFor: makeGateDurableFn("waitFor"),
        },
        jesl: {
          evalFta: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("jesl")
                : runJeslFtaEval(args[0], args[1] !== undefined ? Number(args[1]) : 45_000),
            { type: "async", idempotent: true },
          ),
          evalWorkflow: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("jesl")
                : runJeslWorkflowDoc(
                    args[0],
                    args[1] && typeof args[1] === "object" ? (args[1] as Record<string, unknown>) : undefined,
                    args[2] !== undefined ? Number(args[2]) : 60_000,
                  ),
            { type: "async", idempotent: true },
          ),
        },
        acp: {
          run: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("acp")
                : runOpenCodeAcp(
                    String(args[0] ?? ""),
                    (args[1] && typeof args[1] === "object" ? args[1] : {}) as AcpRunOptions,
                  ),
            { type: "async" },
          ),
        },
        afmc: {
          compile: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("afmc")
                : compileAfmcConduit(String(args[0] ?? ""), args[1] ? String(args[1]) : undefined),
            { type: "async", idempotent: true },
          ),
        },
        ao: {
          api: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("ao")
                : callAoLocal(String(args[0] ?? "/healthz"), String(args[1] ?? "GET"), args[2]),
            { type: "async", idempotent: true },
          ),
        },
        shell: {
          run: Host.fn(
            (args) =>
              runBoundedShell(
                String(args[0] ?? ""),
                args[1] ? String(args[1]) : undefined,
                args[2] !== undefined ? Number(args[2]) : 60_000,
              ),
            { type: "async" },
          ),
        },
        sys: {
          nowIso: Host.fn(() => new Date().toISOString()),
          hash: Host.fn((args) => createHash("sha256").update(String(args[0] ?? "")).digest("hex")),
          envInfo: Host.fn(() => ({
            platform: process.platform,
            bunVersion: Bun.version,
            cwd: process.cwd(),
            dbPath: store.dbPath,
          })),
        },
      }),
    });
  }

  private async executeProgram(runId: string, program: PsychoProgram, startedAt: number): Promise<Record<string, unknown>> {
    let pendingGateId: string | null = null;
    const suspendHolder: { promise: Promise<PsychoOutcome> | null } = { promise: null };

    this.activeHooks.set(runId, {
      triggerSuspend: (gateId: string) => {
        pendingGateId = gateId;
        if (!suspendHolder.promise) {
          suspendHolder.promise = program.suspend();
        }
      },
    });

    try {
      const outcome = await program.run();
      if (suspendHolder.promise) await suspendHolder.promise.catch(() => {});
      const elapsedMs = Date.now() - startedAt;

      if (outcome.ok === "suspended") {
        const bytes = toBytes(outcome.state);
        const gate = pendingGateId
          ? this.store.getGate(pendingGateId)
          : this.store.getPendingGateForRun(runId);
        this.store.markSuspended(runId, bytes, gate?.gate_id ?? null);
        return {
          ok: "suspended",
          runId,
          elapsedMs,
          snapshotBytes: bytes.byteLength,
          gate: gate
            ? {
                gateId: gate.gate_id,
                kind: gate.kind,
                title: gate.title,
                payload: gate.payload_json ? JSON.parse(gate.payload_json) : null,
              }
            : null,
          nextStep: `Call psycho_resume({ runId: "${runId}", resolution: <value> }) to resume from SQLite-WAL snapshot.`,
        };
      }

      if (outcome.ok === true) {
        this.store.markCompleted(runId, outcome.value, outcome.logs);
        return {
          ok: true,
          runId,
          elapsedMs,
          value: outcome.value,
          logs: outcome.logs ?? [],
          warnings: outcome.warnings ?? [],
          truncated: outcome.truncated ?? false,
        };
      }

      this.store.markFailed(runId, outcome.error, outcome.logs);
      return {
        ok: false,
        runId,
        elapsedMs,
        error: outcome.error,
        logs: outcome.logs ?? [],
        truncated: outcome.truncated ?? false,
      };
    } finally {
      this.activeHooks.delete(runId);
    }
  }

  async run(opts: PsychoRunOptions): Promise<Record<string, unknown>> {
    const runId = opts.runId || `psy-${randomUUID().slice(0, 12)}`;
    const startedAt = Date.now();
    const parsedBlocks = parseInputBlocks(opts.code);
    if (!parsedBlocks.ok) {
      return {
        ok: false,
        runId,
        elapsedMs: Date.now() - startedAt,
        error: parsedBlocks.error,
        logs: [],
        truncated: false,
      };
    }
    const effectiveBindings: Record<string, Json> = {
      ...(opts.bindings ?? {}),
      ...(parsedBlocks.inputs ? { inputs: parsedBlocks.inputs } : {}),
    };
    this.store.createRun(runId, opts.code, opts.label);
    const runtime = this.makeRuntime(opts.timeoutMs, opts.maxOutputBytes);
    const program = runtime.program(parsedBlocks.code, {
      bindings: effectiveBindings,
      runId,
    });
    return this.executeProgram(runId, program, startedAt);
  }

  async replEval(
    sessionKey: string,
    code: string,
    bindings?: Record<string, Json>,
    timeoutMs = 30_000,
    maxOutputBytes = 64_000,
  ): Promise<Record<string, unknown>> {
    const startedAt = Date.now();
    const parsedBlocks = parseInputBlocks(code);
    if (!parsedBlocks.ok) {
      return { ok: false, sessionKey, elapsedMs: Date.now() - startedAt, error: parsedBlocks.error };
    }
    const effectiveBindings: Record<string, Json> = {
      ...(bindings ?? {}),
      ...(parsedBlocks.inputs ? { inputs: parsedBlocks.inputs } : {}),
    };
    const runtime = Runtime.make({
      typescript: true,
      translate: { functions: "drop", promises: "await", arrayBuffers: "preserve" },
      globalObject: { name: "globalThis" },
      limits: {
        timeoutMs: Math.max(500, Math.min(300_000, Number(timeoutMs) || 30_000)),
        maxOutputBytes: Math.max(1024, Math.min(512_000, Number(maxOutputBytes) || 64_000)),
        maxValueDepth: 256,
      },
      globals: () => ({
        sys: {
          nowIso: Host.fn(() => new Date().toISOString()),
          hash: Host.fn((args) => createHash("sha256").update(String(args[0] ?? "")).digest("hex")),
        },
        kv: {
          get: Host.fn((args) => this.store.kvGet(String(args[0] ?? "")), { type: "async", idempotent: true }),
          set: Host.fn((args) => {
            this.store.kvSet(String(args[0] ?? ""), args[1] ?? null);
            return true;
          }),
        },
        afmc: {
          compile: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("afmc")
                : compileAfmcConduit(String(args[0] ?? ""), args[1] ? String(args[1]) : undefined),
            { type: "async", idempotent: true },
          ),
        },
        ao: {
          api: Host.fn(
            (args) =>
              isSelfContained()
                ? denyExternalInSelfContained("ao")
                : callAoLocal(String(args[0] ?? "/healthz"), String(args[1] ?? "GET"), args[2]),
            { type: "async", idempotent: true },
          ),
        },
        shell: {
          run: Host.fn(
            (args) =>
              runBoundedShell(
                String(args[0] ?? ""),
                args[1] ? String(args[1]) : undefined,
                args[2] !== undefined ? Number(args[2]) : 60_000,
              ),
            { type: "async" },
          ),
        },
      }),
    });
    const prevBytes = this.store.getReplSnapshot(sessionKey);
    const session = prevBytes
      ? await runtime.experimental.restore(prevBytes)
      : runtime.experimental.session({ bindings: effectiveBindings });
    const outcome = await session.eval(parsedBlocks.code, { bindings: effectiveBindings });
    const snap = await session.save();
    const bytes = toBytes(snap);
    this.store.saveReplSnapshot(sessionKey, bytes);
    return {
      ok: outcome.ok,
      sessionKey,
      elapsedMs: Date.now() - startedAt,
      snapshotBytes: bytes.byteLength,
      value: outcome.ok ? outcome.value : undefined,
      error: !outcome.ok ? outcome.error : undefined,
      logs: outcome.logs ?? [],
    };
  }

  async resume(opts: PsychoResumeOptions): Promise<Record<string, unknown>> {
    const row = this.store.getRun(opts.runId);
    if (!row) {
      return { ok: false, error: { kind: "RUN_NOT_FOUND", message: `No run found with runId='${opts.runId}'` } };
    }
    if (row.status !== "suspended" || !row.snapshot_bytes) {
      return {
        ok: false,
        error: {
          kind: "RUN_NOT_SUSPENDED",
          message: `Run '${opts.runId}' has status '${row.status}' and cannot be resumed.`,
        },
      };
    }
    const gate = row.pending_gate_id ? this.store.getGate(row.pending_gate_id) : this.store.getPendingGateForRun(opts.runId);
    if (gate && gate.status === "pending") {
      if (opts.rejectReason !== undefined) {
        this.store.rejectGate(gate.gate_id, opts.rejectReason);
      } else {
        this.store.resolveGate(gate.gate_id, opts.resolution ?? true);
      }
    }

    const startedAt = Date.now();
    const runtime = this.makeRuntime(opts.timeoutMs, opts.maxOutputBytes);
    const snapBytes = new Uint8Array(row.snapshot_bytes);
    const program = runtime.resume(snapBytes);
    return this.executeProgram(opts.runId, program, startedAt);
  }
}
