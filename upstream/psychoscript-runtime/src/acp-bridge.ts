/**
 * OpenCode ACP / Code Mode Bridge, AFMC v2.1 Compiler Bridge & AO Loopback Helper (ACEF v2.0 T-8)
 *
 * Lets Gemini-4 in-process PsychoScript workflows dispatch OpenCode `engineer` /
 * `codemode-orchestrator` sessions, compile <=950B AFMC conduits, run bounded shell checks,
 * and query local Agent Orchestrator (AO :7607) directly from bytecode.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const DEFAULT_OPENCODE_BIN = process.env.OPENCODE_BIN || "$HOME/.local/bin/opencode";
const DEFAULT_AFMC_BIN = process.env.AFMC_BIN || "$HOME/.local/bin/afmc-v2";
const DEFAULT_AO_URL = process.env.AO_BASE_URL || "http://127.0.0.1:7607";
const REQUIRED_OC_FLAGS = "full_codemode,codemode_repl,codemode_agents,codemode_shell_timeout";

export interface AcpRunOptions {
  agent?: "engineer" | "codemode-orchestrator" | string;
  model?: string;
  cwd?: string;
  file?: string;
  innerTimeoutMs?: number;
  outerTimeoutMs?: number;
  archived?: boolean;
}

export interface AcpRunResult {
  ok: boolean;
  exitCode: number;
  elapsedMs: number;
  sessionID: string | null;
  agent: string;
  model: string;
  toolOutputs: Array<{ tool: string; status: string; output: string }>;
  finalText: string;
  stderrTail: string;
}

export function computeSafeOuterTimeoutMs(innerTimeoutMs = 120_000, explicitOuterMs?: number): number {
  const safeInner = Math.max(10_000, Math.min(600_000, Number(innerTimeoutMs) || 120_000));
  const minOuter = safeInner * 2;
  if (explicitOuterMs !== undefined) {
    return Math.max(minOuter, Math.min(1_200_000, Number(explicitOuterMs) || minOuter));
  }
  return Math.min(1_200_000, minOuter);
}

export function runOpenCodeAcp(prompt: string, opts: AcpRunOptions = {}): AcpRunResult {
  const agent = String(opts.agent || "engineer").trim() || "engineer";
  const model = String(
    opts.model || (agent === "codemode-orchestrator" ? "opencode-go/deepseek-v4.1-flash#max" : "opencode-go/deepseek-v4.1-flash#high"),
  );
  const cwd = resolve(opts.cwd || process.cwd());
  const outerTimeoutMs = computeSafeOuterTimeoutMs(opts.innerTimeoutMs ?? 60_000, opts.outerTimeoutMs);

  const argv = [
    "run",
    "--standalone",
    "--auto",
    ...(opts.archived !== false ? ["--archived"] : []),
    "--agent",
    agent,
    "--model",
    model,
    "--format",
    "json",
  ];
  if (opts.file) {
    argv.push("--file", resolve(cwd, opts.file));
  }
  argv.push(prompt);

  const startedAt = Date.now();
  const res = spawnSync(DEFAULT_OPENCODE_BIN, argv, {
    cwd,
    encoding: "utf8",
    timeout: outerTimeoutMs,
    maxBuffer: 8 * 1024 * 1024,
    env: {
      ...process.env,
      OPENCODE_FLAGS: process.env.OPENCODE_FLAGS || REQUIRED_OC_FLAGS,
    },
  });
  const elapsedMs = Date.now() - startedAt;

  let sessionID: string | null = null;
  const toolOutputs: Array<{ tool: string; status: string; output: string }> = [];
  const textChunks: string[] = [];

  for (const rawLine of (res.stdout || "").split("\n")) {
    const line = rawLine.trim();
    if (!line || !line.startsWith("{")) continue;
    try {
      const ev = JSON.parse(line) as Record<string, any>;
      if (!sessionID && typeof ev.sessionID === "string") sessionID = ev.sessionID;
      if (ev.type === "tool_use") {
        const part = ev.part || {};
        const st = part.state || {};
        toolOutputs.push({
          tool: String(part.tool || ""),
          status: String(st.status || ""),
          output: String(st.output ?? st.error ?? "").slice(0, 8000),
        });
      } else if (ev.type === "text" && ev.part?.text) {
        textChunks.push(String(ev.part.text));
      }
    } catch {
      /* ignore non-JSON progress lines */
    }
  }

  const exitCode = typeof res.status === "number" ? res.status : res.error ? 124 : 1;
  return {
    ok: exitCode === 0,
    exitCode,
    elapsedMs,
    sessionID,
    agent,
    model,
    toolOutputs,
    finalText: textChunks.join("\n").slice(0, 16_000),
    stderrTail: (res.stderr || (res.error ? String(res.error) : "")).slice(-1200),
  };
}

export function compileAfmcConduit(afmcPath: string, outPath?: string): {
  ok: boolean;
  bytes: number;
  compiled: string;
  checkJson: unknown;
  error?: string;
} {
  const abs = resolve(afmcPath);
  if (!existsSync(abs)) {
    return { ok: false, bytes: 0, compiled: "", checkJson: null, error: `ENOENT: ${abs}` };
  }
  const chk = spawnSync(DEFAULT_AFMC_BIN, ["check", abs], { encoding: "utf8", timeout: 15_000 });
  let checkJson: unknown = null;
  try {
    checkJson = JSON.parse((chk.stdout || "").trim() || "null");
  } catch {
    checkJson = chk.stdout;
  }
  if (chk.status !== 0) {
    return { ok: false, bytes: 0, compiled: "", checkJson, error: (chk.stderr || chk.stdout || "").slice(0, 600) };
  }
  const args = ["compile", abs];
  if (outPath) args.push("--out", resolve(outPath));
  const cmp = spawnSync(DEFAULT_AFMC_BIN, args, { encoding: "utf8", timeout: 15_000 });
  if (cmp.status !== 0) {
    return { ok: false, bytes: 0, compiled: "", checkJson, error: (cmp.stderr || cmp.stdout || "").slice(0, 600) };
  }
  const compiled = outPath ? readFileSync(resolve(outPath), "utf8") : (cmp.stdout || "").trim();
  return {
    ok: true,
    bytes: Buffer.byteLength(compiled, "utf8"),
    compiled,
    checkJson,
  };
}

export function runBoundedShell(command: string, cwd?: string, timeoutMs = 60_000): {
  ok: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
  elapsedMs: number;
} {
  const safeTimeout = Math.max(500, Math.min(300_000, Number(timeoutMs) || 60_000));
  const t0 = Date.now();
  const res = spawnSync("bash", ["-lc", command], {
    cwd: resolve(cwd || process.cwd()),
    encoding: "utf8",
    timeout: safeTimeout,
    maxBuffer: 4 * 1024 * 1024,
  });
  const exitCode = typeof res.status === "number" ? res.status : 124;
  return {
    ok: exitCode === 0,
    exitCode,
    stdout: (res.stdout || "").slice(-16_000),
    stderr: (res.stderr || (res.error ? String(res.error) : "")).slice(-8_000),
    elapsedMs: Date.now() - t0,
  };
}

export async function callAoLocal(route: string, method = "GET", body?: unknown): Promise<{
  ok: boolean;
  status: number;
  json: unknown;
}> {
  const cleanRoute = route.startsWith("/") ? route : `/${route}`;
  const url = `${DEFAULT_AO_URL.replace(/\/+$/, "")}${cleanRoute}`;
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text.slice(0, 4000);
  }
  return { ok: res.ok, status: res.status, json };
}
