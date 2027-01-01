/**
 * rg_ripwire_bridge.ts — Literal disk truth (rg --json + NUL check + SHA-256 bracket)
 * and AST-only call-graph blast analysis (ripwire + @fac/core FcpDag H1/H2/H3).
 * Strict FIC-AX-04 separation: ZERO regex approximation of callers/callees.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { FcpDag, isYamlPath } from "@fac/core";
import { FAST_TOOL_TIMEOUT_MS, FiMcpError, type FiMcpPaths } from "./contracts";
import { runPipedCommand } from "./fta_fia_bridge";
import { assertSafePath } from "./tool_validator";

export interface RgMatchRecord {
  readonly file: string;
  readonly line: number;
  readonly text: string;
  readonly quote_sha256?: string;
  readonly yaml_forbidden?: boolean;
}

function computeExactLineSha256(filePath: string, lineNumber: number): string {
  let raw: Buffer;
  try {
    raw = Fs.readFileSync(filePath);
  } catch (err) {
    throw new FiMcpError(
      "FI_MCP_RG_HASH_MISMATCH",
      `Failed to read disk file for exact quote_sha256 at ${filePath}:${lineNumber}: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  if (raw.includes(0)) {
    return "";
  }
  const lines = raw.toString("utf8").split(/\r?\n/);
  if (lineNumber < 1 || lineNumber > lines.length) {
    throw new FiMcpError(
      "FI_MCP_RG_HASH_MISMATCH",
      `Line number ${lineNumber} out of bounds (1..${lines.length}) for exact quote_sha256 at ${filePath}`,
    );
  }
  const exact = lines[lineNumber - 1]!;
  return Crypto.createHash("sha256").update(exact, "utf8").digest("hex");
}

export async function runRgSearch(
  paths: FiMcpPaths,
  params: {
    readonly pattern: string;
    readonly path: string;
    readonly glob?: string;
    readonly max_matches?: number;
    readonly verify_sha256?: boolean;
    readonly flag_yaml?: boolean;
  },
): Promise<{
  readonly matches: ReadonlyArray<RgMatchRecord>;
  readonly truncated: boolean;
  readonly binary_files_skipped: ReadonlyArray<string>;
  readonly yaml_forbidden_hits: ReadonlyArray<string>;
  readonly total_returned: number;
}> {
  if (!Fs.existsSync(paths.rgBin)) {
    throw new FiMcpError("FI_MCP_RG_UNAVAILABLE", `ripgrep binary missing: ${paths.rgBin}`);
  }
  if (!params.pattern.trim()) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", "fi_rg_search pattern must be non-empty");
  }
  const safeTarget = assertSafePath(params.path, "path", { mustExist: true, forbidYaml: false });
  const maxMatches = Math.max(1, Math.min(200, Math.trunc(params.max_matches ?? 50)));
  const verifySha = params.verify_sha256 !== false;

  const argv: string[] = [
    paths.rgBin,
    "--json",
    "--fixed-strings",
    "--no-heading",
    "--line-number",
    "--max-count",
    String(maxMatches),
  ];
  if (params.glob?.trim()) {
    argv.push("--glob", params.glob.trim());
  }
  argv.push("--", params.pattern, safeTarget);

  const matches: RgMatchRecord[] = [];
  const binarySkipped = new Set<string>();
  const yamlHits = new Set<string>();
  let truncated = false;
  let lineParseError: Error | null = null;

  const res = await runPipedCommand(argv, {
    timeoutMs: FAST_TOOL_TIMEOUT_MS,
    onStdoutLine: (rawLine) => {
      if (lineParseError || truncated) return;
      if (!rawLine.trim()) return;
      if (rawLine.includes("\0")) {
        binarySkipped.add(safeTarget);
        return;
      }
      try {
        const evt = JSON.parse(rawLine) as {
          type?: string;
          data?: {
            path?: { text?: string };
            line_number?: number;
            lines?: { text?: string };
          };
        };
        if (evt.type !== "match" || !evt.data) return;
        const file = evt.data.path?.text ?? "";
        if (
          typeof evt.data.line_number !== "number" ||
          !Number.isInteger(evt.data.line_number) ||
          evt.data.line_number <= 0
        ) {
          lineParseError = new FiMcpError("FI_MCP_RG_ERROR", `rg emitted invalid line_number for ${file}`);
          return;
        }
        const lineNum = evt.data.line_number;
        const lineText = (evt.data.lines?.text ?? "").replace(/\r?\n$/, "");
        if (lineText.includes("\0")) {
          binarySkipped.add(file);
          return;
        }
        if (params.flag_yaml && isYamlPath(file)) {
          yamlHits.add(file);
        }
        if (matches.length >= maxMatches) {
          truncated = true;
          return;
        }
        const sha = verifySha ? computeExactLineSha256(file, lineNum) : undefined;
        if (verifySha && sha === "") {
          binarySkipped.add(file);
          return;
        }
        matches.push({
          file,
          line: lineNum,
          text: lineText.slice(0, 500),
          ...(verifySha ? { quote_sha256: sha } : {}),
          ...(params.flag_yaml && isYamlPath(file) ? { yaml_forbidden: true } : {}),
        });
      } catch (err) {
        lineParseError =
          err instanceof FiMcpError
            ? err
            : new FiMcpError(
                "FI_MCP_RG_ERROR",
                `rg emitted corrupt JSON line: ${err instanceof Error ? err.message : String(err)}`,
              );
      }
    },
  });
  if (res.timedOut) {
    throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `rg exceeded ${FAST_TOOL_TIMEOUT_MS}ms`);
  }
  const isOverflow = res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW";
  if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR" || (isOverflow && !truncated)) {
    throw new FiMcpError(
      isOverflow ? "FTA_BRIDGE_STREAM_OVERFLOW" : (res.errorCode ?? "FTA_BRIDGE_STREAM_ERROR"),
      `rg stream read failed (${isOverflow ? "FTA_BRIDGE_STREAM_OVERFLOW" : res.errorCode})`,
    );
  }
  // rg exit 0 = matches found, exit 1 = no matches, exit 2 = error
  if (res.exitCode >= 2) {
    throw new FiMcpError("FI_MCP_RG_ERROR", res.stderr.trim() || `rg failed with exit ${res.exitCode}`);
  }
  if (lineParseError) {
    throw lineParseError;
  }

  return {
    matches,
    truncated,
    binary_files_skipped: [...binarySkipped],
    yaml_forbidden_hits: [...yamlHits],
    total_returned: matches.length,
  };
}

export type RipwireMode = "find" | "callers" | "impact" | "explore";

interface RipwireNodeRef {
  readonly kind: string;
  readonly name: string;
  readonly path: string;
}

function parseStrictRipwireJson(stdout: string, label: string): Record<string, unknown> {
  const trimmed = stdout.trim();
  if (!trimmed) {
    throw new FiMcpError("RIPWIRE_JSON_UNAVAILABLE", `ripwire ${label} emitted empty stdout`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    throw new FiMcpError(
      "RIPWIRE_JSON_UNAVAILABLE",
      `ripwire ${label} emitted invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new FiMcpError("RIPWIRE_JSON_UNAVAILABLE", `ripwire ${label} root must be a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

function normalizeRipwireRefs(raw: unknown): RipwireNodeRef[] {
  if (!Array.isArray(raw)) return [];
  const out: RipwireNodeRef[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec["n"] === "string" ? rec["n"] : "";
    if (!name) continue;
    out.push({
      kind: typeof rec["t"] === "string" ? rec["t"] : "sym",
      name,
      path: typeof rec["p"] === "string" ? rec["p"] : "",
    });
  }
  return out;
}

export async function runRipwireBlast(
  paths: FiMcpPaths,
  params: {
    readonly repo: string;
    readonly symbol: string;
    readonly mode: RipwireMode;
    readonly max_hops?: number;
  },
): Promise<{
  readonly mode: RipwireMode;
  readonly symbol: string;
  readonly repo: string;
  readonly definitions: ReadonlyArray<RipwireNodeRef>;
  readonly callers: ReadonlyArray<RipwireNodeRef>;
  readonly impact: ReadonlyArray<RipwireNodeRef>;
  readonly blast: {
    readonly h1: ReadonlyArray<string>;
    readonly h2: ReadonlyArray<string>;
    readonly h3: ReadonlyArray<string>;
    readonly total: number;
  };
  readonly cycles: ReadonlyArray<string>;
  readonly raw_excerpt: string;
}> {
  if (!Fs.existsSync(paths.ripwireBin)) {
    throw new FiMcpError("FI_MCP_RIPWIRE_UNAVAILABLE", `ripwire binary missing: ${paths.ripwireBin}`);
  }
  const safeRepo = assertSafePath(params.repo, "repo", { mustExist: true });
  if (!params.symbol.trim()) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", "fi_ripwire_blast symbol must be non-empty");
  }
  const maxHops = Math.max(1, Math.min(6, Math.trunc(params.max_hops ?? 3)));

  if (params.mode === "explore") {
    const res = await runPipedCommand([paths.ripwireBin, safeRepo, `--for=${params.symbol}`, "--json"], {
      idleMs: FAST_TOOL_TIMEOUT_MS,
    });
    if (res.timedOut) {
      throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `ripwire --for exceeded idle ${FAST_TOOL_TIMEOUT_MS}ms`);
    }
    if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", "ripwire --for stdout exceeded 1 MiB cap");
    }
    if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError(res.errorCode, `ripwire --for stream read failed (${res.errorCode})`);
    }
    if (res.exitCode !== 0) {
      throw new FiMcpError("RIPWIRE_JSON_UNAVAILABLE", res.stderr.trim() || `ripwire exit=${res.exitCode}`);
    }
    const obj = parseStrictRipwireJson(res.stdout, `--for=${params.symbol}`);
    const defs = normalizeRipwireRefs(obj["sigs"]).slice(0, 30);
    return {
      mode: "explore",
      symbol: params.symbol,
      repo: safeRepo,
      definitions: defs,
      callers: [],
      impact: [],
      blast: { h1: [], h2: [], h3: [], total: 0 },
      cycles: [],
      raw_excerpt: res.stdout.slice(0, 2000),
    };
  }

  const [callersRes, calleesRes, impactRes, forRes] = await Promise.all([
    runPipedCommand([paths.ripwireBin, safeRepo, `--callers=${params.symbol}`, "--json"], {
      idleMs: FAST_TOOL_TIMEOUT_MS,
    }),
    runPipedCommand([paths.ripwireBin, safeRepo, `--callees=${params.symbol}`, "--json"], {
      idleMs: FAST_TOOL_TIMEOUT_MS,
    }),
    runPipedCommand([paths.ripwireBin, safeRepo, `--impact=${params.symbol}`, "--json"], {
      idleMs: FAST_TOOL_TIMEOUT_MS,
    }),
    runPipedCommand([paths.ripwireBin, safeRepo, `--for=${params.symbol}`, "--json"], {
      idleMs: FAST_TOOL_TIMEOUT_MS,
    }),
  ]);

  if (callersRes.timedOut || calleesRes.timedOut || impactRes.timedOut || forRes.timedOut) {
    throw new FiMcpError("FI_MCP_TIMEOUT_EXCEEDED", `ripwire exceeded idle ${FAST_TOOL_TIMEOUT_MS}ms`);
  }
  for (const r of [callersRes, calleesRes, impactRes, forRes]) {
    if (r.stdoutTruncated || r.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
      throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", "ripwire stdout exceeded 1 MiB cap");
    }
    if (r.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
      throw new FiMcpError(r.errorCode, `ripwire stream read failed (${r.errorCode})`);
    }
  }
  const missingCallers = callersRes.exitCode === 1 && callersRes.stderr.includes("symbol not found");
  const missingCallees = calleesRes.exitCode === 1 && calleesRes.stderr.includes("symbol not found");
  const missingImpact = impactRes.exitCode === 1 && impactRes.stderr.includes("symbol not found");
  if (
    (callersRes.exitCode !== 0 && !missingCallers) ||
    (calleesRes.exitCode !== 0 && !missingCallees) ||
    (impactRes.exitCode !== 0 && !missingImpact) ||
    forRes.exitCode !== 0
  ) {
    const details = [
      callersRes.exitCode !== 0 && !missingCallers ? `--callers exit=${callersRes.exitCode}: ${callersRes.stderr.trim()}` : "",
      calleesRes.exitCode !== 0 && !missingCallees ? `--callees exit=${calleesRes.exitCode}: ${calleesRes.stderr.trim()}` : "",
      impactRes.exitCode !== 0 && !missingImpact ? `--impact exit=${impactRes.exitCode}: ${impactRes.stderr.trim()}` : "",
      forRes.exitCode !== 0 ? `--for exit=${forRes.exitCode}: ${forRes.stderr.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
    throw new FiMcpError("RIPWIRE_JSON_UNAVAILABLE", details || "ripwire --json subcommand failed");
  }

  const callersJson = missingCallers ? { callers: [] } : parseStrictRipwireJson(callersRes.stdout, `--callers=${params.symbol}`);
  const calleesJson = missingCallees ? { callees: [] } : parseStrictRipwireJson(calleesRes.stdout, `--callees=${params.symbol}`);
  const impactJson = missingImpact ? { impact: [] } : parseStrictRipwireJson(impactRes.stdout, `--impact=${params.symbol}`);
  const forJson = parseStrictRipwireJson(forRes.stdout, `--for=${params.symbol}`);

  const callers = normalizeRipwireRefs(callersJson["callers"]);
  const callees = normalizeRipwireRefs(calleesJson["callees"]);
  const impact = normalizeRipwireRefs(impactJson["impact"]);
  const definitions = normalizeRipwireRefs(forJson["sigs"]);

  // Build directed graph (callee -> caller for downstream change blast propagation via @fac/core FcpDag)
  const dagNodes = new Set<string>();
  const dagEdges: Array<[string, string]> = [];
  const exactDef = definitions.find((d) => d.name === params.symbol);
  const seedNode = exactDef && exactDef.path ? `${exactDef.path}::${params.symbol}` : `sym::${params.symbol}`;
  dagNodes.add(seedNode);

  for (const d of definitions) {
    dagNodes.add(d.path ? `${d.path}::${d.name}` : `sym::${d.name}`);
  }
  for (const callee of callees) {
    const calleeId = callee.path ? `${callee.path}::${callee.name}` : `sym::${callee.name}`;
    dagNodes.add(calleeId);
    dagEdges.push([calleeId, seedNode]);
  }
  for (const c of callers) {
    const cid = c.path ? `${c.path}::${c.name}` : `sym::${c.name}`;
    dagNodes.add(cid);
    dagEdges.push([seedNode, cid]);
  }
  // Real AST-backed multi-hop expansion (H1 -> H2 -> H3) using bounded parallel ripwire --callers queries.
  if (maxHops >= 2 && callers.length > 0) {
    type CallerRef = (typeof callers)[number];
    const seenHopSyms = new Set<string>([params.symbol]);
    let frontier: CallerRef[] = callers.slice(0, 12);
    for (let hop = 2; hop <= Math.min(maxHops, 3) && frontier.length > 0; hop++) {
      const nextFrontier: CallerRef[] = [];
      const batch = frontier.filter((ref) => {
        if (!ref.name || seenHopSyms.has(ref.name)) return false;
        seenHopSyms.add(ref.name);
        return true;
      });
      if (batch.length === 0) break;
      const hopResults = await Promise.all(
        batch.map(async (ref) => {
          const fromId = ref.path ? `${ref.path}::${ref.name}` : `sym::${ref.name}`;
          const r = await runPipedCommand(
            [paths.ripwireBin, safeRepo, `--callers=${ref.name}`, "--json"],
            { idleMs: FAST_TOOL_TIMEOUT_MS },
          );
          if (r.timedOut) {
            throw new FiMcpError(
              "FI_MCP_TIMEOUT_EXCEEDED",
              `ripwire hop --callers=${ref.name} exceeded idle ${FAST_TOOL_TIMEOUT_MS}ms`,
            );
          }
          if (r.stdoutTruncated || r.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
            throw new FiMcpError(
              "FTA_BRIDGE_STREAM_OVERFLOW",
              `ripwire hop --callers=${ref.name} stdout exceeded 1 MiB cap`,
            );
          }
          if (r.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
            throw new FiMcpError(
              "FTA_BRIDGE_STREAM_ERROR",
              `ripwire hop --callers=${ref.name} stream read failed`,
            );
          }
          if (r.exitCode === 1 && r.stderr.includes("symbol not found")) {
            return { fromId, refs: [] as CallerRef[] };
          }
          if (r.exitCode !== 0) {
            throw new FiMcpError(
              "RIPWIRE_JSON_UNAVAILABLE",
              `ripwire hop --callers=${ref.name} exit=${r.exitCode}: ${r.stderr.trim()}`,
            );
          }
          const parsed = parseStrictRipwireJson(r.stdout, `--callers=${ref.name}`);
          return { fromId, refs: normalizeRipwireRefs(parsed["callers"]) };
        }),
      );
      for (const hr of hopResults) {
        for (const nextCaller of hr.refs) {
          const nid = nextCaller.path ? `${nextCaller.path}::${nextCaller.name}` : `sym::${nextCaller.name}`;
          dagNodes.add(nid);
          dagEdges.push([hr.fromId, nid]);
          if (nextFrontier.length < 12 && !seenHopSyms.has(nextCaller.name)) {
            nextFrontier.push(nextCaller);
          }
        }
      }
      frontier = nextFrontier;
    }
  }
  // Include impact symbol nodes without inventing synthetic anchor edges (AST-only FIC-AX-04 contract)
  for (const imp of impact) {
    const iid = imp.path ? `${imp.path}::${imp.name}` : `sym::${imp.name}`;
    dagNodes.add(iid);
  }

  // Deduplicate edges and drop self-loops cleanly; if a call cycle exists, report cycle nodes explicitly
  const seenEdges = new Set<string>();
  const cleanEdges: Array<[string, string]> = [];
  for (const [u, v] of dagEdges) {
    if (u === v) continue;
    const key = `${u}->${v}`;
    if (!seenEdges.has(key)) {
      seenEdges.add(key);
      cleanEdges.push([u, v]);
    }
  }

  const cycles: string[] = [];
  let h1: string[] = [];
  let h2: string[] = [];
  let h3: string[] = [];
  try {
    const dag = new FcpDag([...dagNodes], cleanEdges, []);
    const blast = dag.propagateBlast([seedNode], maxHops);
    h1 = [...blast.h1];
    h2 = [...blast.h2];
    h3 = [...blast.h3];
  } catch (err) {
    const cycleNodes = (err as { cycleNodes?: ReadonlyArray<string> }).cycleNodes;
    if (Array.isArray(cycleNodes) && cycleNodes.length > 0) {
      const callerNames = new Set(callers.map((c) => c.name));
      cycles.push(...cycleNodes);
      h1 = callers.map((c) => (c.path ? `${c.path}::${c.name}` : c.name));
      h2 = impact
        .filter((imp) => !callerNames.has(imp.name))
        .map((imp) => (imp.path ? `${imp.path}::${imp.name}` : imp.name));
    } else {
      throw err;
    }
  }

  const allUnique = new Set([...h1, ...h2, ...h3]);
  const primaryExcerpt =
    params.mode === "callers"
      ? callersRes.stdout
      : params.mode === "impact"
        ? impactRes.stdout
        : forRes.stdout;

  return {
    mode: params.mode,
    symbol: params.symbol,
    repo: safeRepo,
    definitions: definitions.slice(0, 30),
    callers: callers.slice(0, 50),
    impact: impact.slice(0, 50),
    blast: {
      h1: h1.slice(0, 50),
      h2: h2.slice(0, 50),
      h3: h3.slice(0, 50),
      total: allUnique.size,
    },
    cycles,
    raw_excerpt: primaryExcerpt.slice(0, 1800),
  };
}
