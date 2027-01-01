/**
 * tool_validator.ts — Input schema, path canonicalization, and YAML_FORBIDDEN pre-flight guard.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { isYamlPath, YAML_BANNED_MESSAGE } from "@fac/core";
import {
  FI_TOOL_DEFINITIONS,
  FiMcpError,
  type FiToolDefinition,
  type FiToolName,
} from "./contracts";

const TOOL_MAP = new Map<string, FiToolDefinition>(FI_TOOL_DEFINITIONS.map((t) => [t.name, t]));

const FORBIDDEN_PREFIXES = ["/etc/shadow", "/etc/gshadow", "/proc/", "/sys/", "/root/"] as const;

export function getAllowedRoots(env: NodeJS.ProcessEnv = process.env): ReadonlyArray<string> {
  const raw = env.FI_MCP_ALLOWED_ROOTS?.trim();
  if (raw) {
    return raw
      .split(":")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Path.resolve(s));
  }
  const home = Os.homedir();
  return [
    Path.resolve(Path.join(home, "JARVIS_WORKSPACE")),
    Path.resolve(Path.join(home, ".gemini")),
    Path.resolve(Path.join(home, ".local")),
    Path.resolve("/tmp"),
  ];
}

export function assertNoYamlPath(rawPath: string, label: string): void {
  const lower = rawPath.trim().toLowerCase();
  if (isYamlPath(lower) || lower.endsWith(".jesl.md")) {
    throw new FiMcpError("FI_MCP_YAML_FORBIDDEN", `${label}: ${YAML_BANNED_MESSAGE}`, {
      path: rawPath,
    });
  }
}

export function getDefaultProtectedWriteRoots(env: NodeJS.ProcessEnv = process.env): ReadonlyArray<string> {
  const home = Os.homedir();
  const workspaceRoot = Path.join(home, "JARVIS_WORKSPACE");
  const sharedRoot = Path.join(workspaceRoot, "Shared_Workspace");
  const agyReposRoot = Path.join(workspaceRoot, "Antigravity", "repos");
  const facRoot = Path.resolve(
    env.FI_MCP_FAC_ROOT?.trim() || Path.join(agyReposRoot, "fractal-architecture-core"),
  );
  const auDir = Path.resolve(
    env.FI_MCP_AU_DIR?.trim() || Path.join(sharedRoot, "KNOWLEDGE_GRAPHS"),
  );
  const semanticaDir = Path.resolve(
    env.FI_MCP_SEMANTICA_DIR?.trim() || Path.join(sharedRoot, "CONTEXT_GRAPHS"),
  );
  const jeslRoot = env.FI_MCP_JESL_CLI?.trim()
    ? (() => {
        const cliDir = Path.dirname(Path.resolve(env.FI_MCP_JESL_CLI.trim()));
        const base = Path.basename(cliDir);
        return base === "cli" || base === "bin" ? Path.dirname(cliDir) : cliDir;
      })()
    : Path.join(agyReposRoot, "jesl-v3-kernel");
  const fiaCoreRoot = env.FI_MCP_FIA_CORE_SRC?.trim()
    ? (() => {
        const raw = Path.resolve(env.FI_MCP_FIA_CORE_SRC.trim());
        const normalized = Fs.existsSync(raw) && Fs.statSync(raw).isFile() ? Path.dirname(raw) : raw;
        return Path.basename(normalized) === "src" ? Path.dirname(normalized) : normalized;
      })()
    : Path.join(agyReposRoot, "fia-fta-core");
  const ficRuntimeRoot = Path.resolve(
    env.FI_MCP_FIC_RUNTIME_DIR?.trim() || Path.join(agyReposRoot, "fic-runtime-v2"),
  );
  return [
    auDir,
    semanticaDir,
    facRoot,
    Path.join(agyReposRoot, "fasb-cli"),
    Path.join(agyReposRoot, "fisb-cli"),
    jeslRoot,
    fiaCoreRoot,
    Path.join(agyReposRoot, "fia-engine"),
    ficRuntimeRoot,
    Path.join(agyReposRoot, "afmc-v2"),
  ];
}

export function assertSafePath(
  rawPath: string,
  label: string,
  opts: {
    readonly mustExist?: boolean;
    readonly forbidYaml?: boolean;
    readonly forbidWriteToProtectedRoots?: boolean;
    readonly protectedWritePrefixes?: ReadonlyArray<string>;
    readonly env?: NodeJS.ProcessEnv;
  } = {},
): string {
  if (typeof rawPath !== "string" || !rawPath.trim()) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `${label} must be a non-empty path string`);
  }
  if (rawPath.includes("\0")) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `${label} contains forbidden NUL byte`);
  }
  if (opts.forbidYaml !== false) {
    assertNoYamlPath(rawPath, label);
  }
  const expanded = rawPath.replace(/^~(?=\/|$)/, Os.homedir());
  const abs = Path.resolve(expanded);
  for (const fp of FORBIDDEN_PREFIXES) {
    if (abs === fp || abs.startsWith(fp)) {
      throw new FiMcpError("FI_MCP_PATH_OUT_OF_BOUNDS", `${label} points into forbidden root: ${abs}`);
    }
  }
  let resolved = abs;
  if (Fs.existsSync(abs)) {
    resolved = Fs.realpathSync(abs);
  } else {
    let probe = Path.dirname(abs);
    while (probe !== Path.dirname(probe) && !Fs.existsSync(probe)) {
      probe = Path.dirname(probe);
    }
    if (Fs.existsSync(probe)) {
      const realBase = Fs.realpathSync(probe);
      resolved = Path.join(realBase, Path.relative(probe, abs));
    }
  }
  const roots = getAllowedRoots(opts.env);
  const insideAllowed = roots.some((root) => {
    const realRoot = Fs.existsSync(root) ? Fs.realpathSync(root) : root;
    return resolved === realRoot || resolved.startsWith(`${realRoot}${Path.sep}`);
  });
  if (!insideAllowed) {
    throw new FiMcpError(
      "FI_MCP_PATH_OUT_OF_BOUNDS",
      `${label} resolves outside allowed roots: ${resolved}`,
      { allowedRoots: roots },
    );
  }
  if (opts.forbidWriteToProtectedRoots) {
    const protectedRoots = [
      ...getDefaultProtectedWriteRoots(opts.env),
      ...(opts.protectedWritePrefixes ?? []),
    ];
    for (const pr of protectedRoots) {
      if (!pr) continue;
      const realPr = Fs.existsSync(pr) ? Fs.realpathSync(pr) : Path.resolve(pr);
      if (resolved === realPr || resolved.startsWith(`${realPr}${Path.sep}`)) {
        throw new FiMcpError(
          "FI_MCP_PATH_OUT_OF_BOUNDS",
          `${label} cannot write inside read-only canon or frozen substrate root: ${resolved}`,
          { protectedRoot: realPr },
        );
      }
    }
  }
  if (opts.mustExist && !Fs.existsSync(resolved)) {
    throw new FiMcpError("FI_MCP_PATH_NOT_FOUND", `${label} does not exist: ${resolved}`);
  }
  return resolved;
}

export function validateToolArgs(
  name: string,
  rawArgs: unknown,
): { readonly tool: FiToolName; readonly args: Record<string, unknown> } {
  const def = TOOL_MAP.get(name);
  if (!def) {
    throw new FiMcpError("FI_MCP_UNKNOWN_TOOL", `Unknown tool: ${name}`);
  }
  if (rawArgs === undefined || rawArgs === null) {
    rawArgs = {};
  }
  if (typeof rawArgs !== "object" || Array.isArray(rawArgs)) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `arguments for ${name} must be a JSON object`);
  }
  const args = rawArgs as Record<string, unknown>;
  const props = def.inputSchema.properties;

  for (const key of Object.keys(args)) {
    if (!Object.prototype.hasOwnProperty.call(props, key)) {
      throw new FiMcpError("FI_MCP_INVALID_INPUT", `Unknown argument '${key}' for ${name}`);
    }
  }
  for (const req of def.inputSchema.required ?? []) {
    if (args[req] === undefined || args[req] === null) {
      throw new FiMcpError("FI_MCP_INVALID_INPUT", `Missing required argument '${req}' for ${name}`);
    }
  }

  for (const [key, spec] of Object.entries(props)) {
    const val = args[key];
    if (val === undefined) continue;
    if (spec.type === "string") {
      if (typeof val !== "string") {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a string`);
      }
      if (spec.enum && !spec.enum.includes(val)) {
        throw new FiMcpError(
          "FI_MCP_INVALID_INPUT",
          `Argument '${key}' for ${name} must be one of ${JSON.stringify(spec.enum)}, got '${val}'`,
        );
      }
    } else if (spec.type === "number") {
      if (typeof val !== "number" || !Number.isFinite(val)) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a finite number`);
      }
      if (spec.minimum !== undefined && val < spec.minimum) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' must be >= ${spec.minimum}`);
      }
      if (spec.maximum !== undefined && val > spec.maximum) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' must be <= ${spec.maximum}`);
      }
    } else if (spec.type === "boolean") {
      if (typeof val !== "boolean") {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a boolean`);
      }
    } else if (spec.type === "object") {
      if (typeof val !== "object" || val === null || Array.isArray(val)) {
        throw new FiMcpError("FI_MCP_INVALID_INPUT", `Argument '${key}' for ${name} must be a JSON object`);
      }
    }
  }

  if (name === "fi_job_status") {
    const mode = typeof args.mode === "string" ? args.mode : "job";
    if (mode === "job") {
      if (typeof args.run_id !== "string" || !args.run_id.trim()) {
        throw new FiMcpError(
          "FI_MCP_INVALID_INPUT",
          "Argument 'run_id' is required for fi_job_status when mode is omitted or 'job'",
        );
      }
    } else if (mode === "session_show") {
      if (typeof args.agent_key !== "string" || !args.agent_key.trim()) {
        throw new FiMcpError(
          "FI_MCP_INVALID_INPUT",
          "Argument 'agent_key' is required for fi_job_status when mode='session_show'",
        );
      }
    }
  }

  return { tool: name as FiToolName, args };
}

export function assertProjectSlug(slug: string): string {
  const clean = slug.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(clean) || clean.includes("..")) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", `Invalid Semantica project slug: '${slug}'`);
  }
  return clean;
}
