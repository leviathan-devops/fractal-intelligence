#!/usr/bin/env bun
/**
 * mcp_server.ts — Unified Fractal Intelligence MCP Server (stdio JSON-RPC 2.0).
 * Hard Invariant (AP-02): ZERO stray non-JSON-RPC bytes on FD 1 (process.stdout).
 * Concurrent dispatch: long FASB/FISB audits never block fast health/math/query calls.
 */

import { Effect, ManagedRuntime } from "effect";
import {
  FI_MCP_SERVER_NAME,
  FI_MCP_SERVER_VERSION,
  FI_TOOL_DEFINITIONS,
} from "./contracts";
import { FiRuntimeService, makeFiRuntimeLayer } from "./runtime_layers";

const send = (obj: unknown): void => {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
};

export interface JsonRpcRequest {
  readonly jsonrpc?: string;
  readonly id?: string | number | null;
  readonly method?: string;
  readonly params?: Record<string, unknown>;
}

export type ToolDispatcher = (
  name: string,
  rawArgs: unknown,
) => Promise<{ readonly ok: boolean; readonly json: string }>;

export async function handleRpcMessage(
  msg: JsonRpcRequest,
  dispatchTool: ToolDispatcher,
): Promise<Record<string, unknown> | null> {
  const method = String(msg.method ?? "");
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id: msg.id ?? null,
      result: {
        protocolVersion:
          typeof msg.params?.protocolVersion === "string"
            ? msg.params.protocolVersion
            : "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: {
          name: FI_MCP_SERVER_NAME,
          version: FI_MCP_SERVER_VERSION,
        },
      },
    };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id: msg.id ?? null,
      result: { tools: FI_TOOL_DEFINITIONS },
    };
  }

  if (method === "tools/call") {
    const toolName = String(msg.params?.name ?? "");
    const toolArgs = msg.params?.arguments ?? {};
    const out = await dispatchTool(toolName, toolArgs);
    return {
      jsonrpc: "2.0",
      id: msg.id ?? null,
      result: {
        content: [{ type: "text", text: out.json }],
        isError: !out.ok,
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id: msg.id ?? null, result: {} };
  }

  if (msg.id !== undefined && !method.startsWith("notifications/")) {
    return {
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  }
  return null;
}

export async function processJsonRpcLine(
  rawLine: string,
  dispatchTool: ToolDispatcher,
): Promise<Record<string, unknown> | null> {
  const line = rawLine.trim();
  if (!line) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: `Invalid JSON: ${String(err)}` },
    };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Invalid Request: JSON-RPC frame must be an object" },
    };
  }
  const req = parsed as JsonRpcRequest;
  try {
    return await handleRpcMessage(req, dispatchTool);
  } catch (err) {
    process.stderr.write(`[fractal-intel-mcp] dispatch error: ${String(err)}\n`);
    if (req && typeof req === "object" && "id" in req && req.id !== undefined) {
      return {
        jsonrpc: "2.0",
        id: req.id,
        error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
      };
    }
    return null;
  }
}

const CLI_USAGE = `fractal-intel-mcp — Unified Fractal Intelligence MCP Server (v${FI_MCP_SERVER_VERSION})

USAGE:
  fractal-intel-mcp            Start stdio JSON-RPC 2.0 MCP server (16 fi_* tools)
  fractal-intel-mcp --help     Show this usage text and exit 0
  fractal-intel-mcp --version  Print server version and exit 0

ENV:
  FI_MCP_STATE_DIR             SQLite WAL state directory (fractal_jobs.sqlite; legacy alias runs.sqlite)
  FI_MCP_JOBS_DB_NAME          SQLite WAL job registry filename (default: fractal_jobs.sqlite; legacy alias: runs.sqlite)
  FI_MCP_ALLOWED_ROOTS         Colon-separated allowed filesystem roots
`;

export function handleCliFlags(argv: ReadonlyArray<string>): number | null {
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(CLI_USAGE);
      return 0;
    }
    if (arg === "--version" || arg === "-v") {
      process.stdout.write(`${FI_MCP_SERVER_NAME} ${FI_MCP_SERVER_VERSION}\n`);
      return 0;
    }
  }
  return null;
}

async function main(): Promise<void> {
  const flagExit = handleCliFlags(process.argv.slice(2));
  if (flagExit !== null) {
    process.exit(flagExit);
  }
  const managed = ManagedRuntime.make(makeFiRuntimeLayer(process.env));
  const runtime = await managed.runPromise(FiRuntimeService);

  let cleanedUp = false;
  const cleanup = async (): Promise<void> => {
    if (cleanedUp) return;
    cleanedUp = true;
    await runtime.shutdown();
    await managed.dispose();
  };

  process.on("SIGTERM", () => {
    void cleanup().finally(() => process.exit(0));
  });
  process.on("SIGINT", () => {
    void cleanup().finally(() => process.exit(0));
  });

  const dispatchTool: ToolDispatcher = (name, rawArgs) =>
    managed.runPromise(runtime.dispatchTool(name, rawArgs));

  let buf = "";
  process.stdin.setEncoding("utf8");

  process.stdin.on("data", (chunk: string) => {
    buf += chunk;
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      void processJsonRpcLine(line, dispatchTool).then((resp) => {
        if (resp !== null) {
          send(resp);
        }
      });
    }
  });

  process.stdin.on("end", () => {
    void cleanup().finally(() => process.exit(0));
  });
}

if (import.meta.main) {
  main().catch((err) => {
    process.stderr.write(`[fractal-intel-mcp] fatal boot error: ${String(err)}\n`);
    process.exit(1);
  });
}
