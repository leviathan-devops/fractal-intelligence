#!/usr/bin/env bun
/**
 * psychoscript-runtime MCP server (stdio JSON-RPC 2.0)
 *
 * Exposes Anomaly/OpenCode's confined, resumable JS bytecode VM as a first-class
 * Antigravity tool suite backed by SQLite-WAL snapshots.
 */
import { checkPsychoscript, PsychoscriptEngine } from "./runtime.ts";

const engine = new PsychoscriptEngine();
const SELF_CONTAINED = process.env.PSYCHOSCRIPT_SELF_CONTAINED === "1";

const TOOLS = [
  {
    name: "psycho_run",
    description: SELF_CONTAINED
      ? "Run a self-contained Psychoscript 0.21.0 JS/TS program in a local bytecode VM (// @input: heredocs, TS erasure, auto-await). Local namespaces only: fs, git, local, kv, gate, shell, sys. Zero ACP/external APIs."
      : "Execute a confined, deterministic Psychoscript (0.21.0) JS/TS program inside a bytecode VM with // @input: heredocs, TS type erasure, and auto-awaited promises. Namespaces: fs, git, tdai, local, kv, gate, jesl, acp (OpenCode engineer/orchestrator bridge), afmc (afmc-v2 compile), ao (AO :7607 API), shell (bounded shell), sys.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "Pure JavaScript program body (top-level await supported; final expression or return value is returned)." },
        bindings: { type: "object", description: "Optional read-only JSON variables injected into the program scope." },
        label: { type: "string", description: "Optional human-readable label for this run in SQLite-WAL history." },
        timeoutMs: { type: "number", description: "Active execution budget in ms (500..120000, default 30000)." },
        maxOutputBytes: { type: "number", description: "Max output/log UTF-8 bytes (1024..512000, default 64000)." },
      },
      required: ["code"],
      additionalProperties: false,
    },
  },
  {
    name: "psycho_resume",
    description:
      "Resume a suspended Psychoscript run from its persisted SQLite-WAL bytecode snapshot (~5 KB), delivering a resolution value (or rejection reason) straight into the awaited gate.approve() or gate.waitFor() call. Works even across process or IDE restarts.",
    inputSchema: {
      type: "object",
      properties: {
        runId: { type: "string", description: "Run ID returned by psycho_run when status was 'suspended'." },
        resolution: { description: "JSON value returned to the suspended await gate.approve()/waitFor() expression (defaults to true)." },
        rejectReason: { type: "string", description: "If provided, rejects the pending gate with a HostFailure instead of resolving it." },
        timeoutMs: { type: "number", description: "Active execution budget in ms for resumed run." },
        maxOutputBytes: { type: "number", description: "Max output bytes for resumed run." },
      },
      required: ["runId"],
      additionalProperties: false,
    },
  },
  {
    name: "psycho_check",
    description: "Parse-check and lint a Psychoscript program without executing it (catches syntax errors, TypeScript annotations, or forbidden ambient globals like fetch/process/setTimeout).",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "JavaScript source to validate." },
      },
      required: ["code"],
      additionalProperties: false,
    },
  },
  {
    name: "psycho_list",
    description: "List recent or suspended Psychoscript runs stored in SQLite-WAL.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["running", "suspended", "completed", "failed", "cancelled"], description: "Optional status filter." },
        limit: { type: "number", description: "Max runs to return (1..100, default 20)." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "psycho_inspect",
    description: "Inspect full details of a Psychoscript run by runId, including snapshot byte size, pending gate payload, logs, and result/error.",
    inputSchema: {
      type: "object",
      properties: {
        runId: { type: "string", description: "Run ID to inspect." },
      },
      required: ["runId"],
      additionalProperties: false,
    },
  },
  {
    name: "psycho_repl",
    description: "Evaluate a Psychoscript 0.21.0 cell inside a persistent SQLite-backed REPL session whose top-level bindings survive across calls.",
    inputSchema: {
      type: "object",
      properties: {
        sessionKey: { type: "string", description: "Stable session key for REPL persistence." },
        code: { type: "string", description: "JS/TS cell source (supports // @input: heredocs)." },
        bindings: { type: "object", description: "Optional read-only JSON variables." },
        timeoutMs: { type: "number" },
        maxOutputBytes: { type: "number" },
      },
      required: ["sessionKey", "code"],
      additionalProperties: false,
    },
  },
  {
    name: "psycho_cancel",
    description: "Cancel a suspended Psychoscript run and clear its persisted snapshot and pending gate.",
    inputSchema: {
      type: "object",
      properties: {
        runId: { type: "string", description: "Run ID to cancel." },
      },
      required: ["runId"],
      additionalProperties: false,
    },
  },
];

async function handleToolCall(name: string, args: Record<string, any>): Promise<{ ok: boolean; data: unknown }> {
  switch (name) {
    case "psycho_run": {
      const res = await engine.run({
        code: String(args.code ?? ""),
        bindings: args.bindings,
        label: args.label,
        timeoutMs: args.timeoutMs,
        maxOutputBytes: args.maxOutputBytes,
      });
      return { ok: res.ok !== false, data: res };
    }
    case "psycho_resume": {
      const res = await engine.resume({
        runId: String(args.runId ?? ""),
        resolution: args.resolution,
        rejectReason: args.rejectReason,
        timeoutMs: args.timeoutMs,
        maxOutputBytes: args.maxOutputBytes,
      });
      return { ok: res.ok !== false, data: res };
    }
    case "psycho_check": {
      const res = checkPsychoscript(String(args.code ?? ""));
      return { ok: res.ok, data: res };
    }
    case "psycho_list": {
      const rows = engine.store.listRuns(args.status, args.limit ?? 20);
      return { ok: true, data: { ok: true, dbPath: engine.store.dbPath, count: rows.length, runs: rows } };
    }
    case "psycho_inspect": {
      const row = engine.store.getRun(String(args.runId ?? ""));
      if (!row) return { ok: false, data: { ok: false, error: "RUN_NOT_FOUND" } };
      const gate = row.pending_gate_id ? engine.store.getGate(row.pending_gate_id) : null;
      return {
        ok: true,
        data: {
          ok: true,
          runId: row.run_id,
          label: row.label,
          status: row.status,
          snapshotBytes: row.snapshot_size,
          code: row.code,
          gate: gate
            ? {
                gateId: gate.gate_id,
                kind: gate.kind,
                title: gate.title,
                status: gate.status,
                payload: gate.payload_json ? JSON.parse(gate.payload_json) : null,
              }
            : null,
          result: row.result_json ? JSON.parse(row.result_json) : null,
          error: row.error_json ? JSON.parse(row.error_json) : null,
          logs: row.logs_json ? JSON.parse(row.logs_json) : [],
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        },
      };
    }
    case "psycho_repl": {
      const res = await engine.replEval(
        String(args.sessionKey ?? "default"),
        String(args.code ?? ""),
        args.bindings,
        args.timeoutMs,
        args.maxOutputBytes,
      );
      return { ok: res.ok !== false, data: res };
    }
    case "psycho_cancel": {
      const cancelled = engine.store.markCancelled(String(args.runId ?? ""));
      return { ok: cancelled, data: { ok: cancelled, runId: args.runId } };
    }
    default:
      return { ok: false, data: { ok: false, error: `Unknown tool: ${name}` } };
  }
}

const send = (obj: unknown) => process.stdout.write(JSON.stringify(obj) + "\n");
let chain = Promise.resolve();
let buf = "";

process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk: string) => {
  buf += chunk;
  let nl: number;
  while ((nl = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    let msg: any;
    try {
      msg = JSON.parse(line);
    } catch {
      send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON" } });
      continue;
    }

    const dispatch = async () => {
      if (msg.method === "initialize") {
        send({
          jsonrpc: "2.0",
          id: msg.id,
          result: {
            protocolVersion: msg.params?.protocolVersion ?? "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: { name: "psychoscript-runtime", version: "1.0.0" },
          },
        });
      } else if (msg.method === "tools/list") {
        send({ jsonrpc: "2.0", id: msg.id, result: { tools: TOOLS } });
      } else if (msg.method === "tools/call") {
        try {
          const out = await handleToolCall(msg.params?.name, msg.params?.arguments ?? {});
          send({
            jsonrpc: "2.0",
            id: msg.id,
            result: {
              content: [{ type: "text", text: JSON.stringify(out.data) }],
              isError: !out.ok,
            },
          });
        } catch (err) {
          send({
            jsonrpc: "2.0",
            id: msg.id,
            result: {
              content: [{ type: "text", text: JSON.stringify({ ok: false, error: String(err) }) }],
              isError: true,
            },
          });
        }
      } else if (msg.method === "ping") {
        send({ jsonrpc: "2.0", id: msg.id, result: {} });
      } else if (msg.id !== undefined && !String(msg.method ?? "").startsWith("notifications/")) {
        send({ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: `Method not found: ${msg.method}` } });
      }
    };

    if (msg.method === "tools/call") {
      chain = chain.then(dispatch);
    } else {
      dispatch();
    }
  }
});
