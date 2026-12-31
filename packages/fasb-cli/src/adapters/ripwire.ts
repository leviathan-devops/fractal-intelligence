/**
 * adapters/ripwire.ts — L0 Ripwire AST Symbol & Call-Graph Adapter (Structured JSON).
 *
 * Invokes `$HOME/.local/bin/ripwire` (or `FASB_RIPWIRE_BIN`) with `--json`
 * via Bun.spawnSync — ZERO XML regex scraping.
 * Fails closed (`FASB_RIPWIRE_UNAVAILABLE`) when binary is missing or fails.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";

export interface RipwireSymbolInfo {
  readonly file: string;
  readonly type: string;
  readonly name: string;
  readonly rank: number;
}

export interface RipwireMapResult {
  readonly binaryPath: string;
  readonly targetDir: string;
  readonly filesCount: number;
  readonly symbolsCount: number;
  readonly edgesCount: number;
  readonly symbols: ReadonlyArray<RipwireSymbolInfo>;
  readonly symbolsByFile: Readonly<Record<string, ReadonlyArray<RipwireSymbolInfo>>>;
  readonly rawXml: string;
  readonly callsMade: number;
}

export interface RipwireCallerResult {
  readonly symbol: string;
  readonly callers: ReadonlyArray<string>;
  readonly callsMade: number;
}

export function getRipwireBinary(): string {
  return process.env.FASB_RIPWIRE_BIN?.trim() || `${process.env.HOME || "."}/.local/bin/ripwire`;
}

export function ensureRipwireBinary(): string {
  const bin = getRipwireBinary();
  if (!Fs.existsSync(bin)) {
    throw new Error(`FASB_RIPWIRE_UNAVAILABLE: ripwire binary not found at ${bin}`);
  }
  return bin;
}

interface RipwireJsonSymbol {
  readonly t?: unknown;
  readonly n?: unknown;
  readonly k?: unknown;
  readonly p?: unknown;
}

interface RipwireJsonFileBlock {
  readonly p?: unknown;
  readonly s?: unknown;
}

interface RipwireJsonMapPayload {
  readonly files?: unknown;
  readonly symbols?: unknown;
  readonly edges?: unknown;
  readonly r?: unknown;
}

interface RipwireJsonCallersPayload {
  readonly callers?: unknown;
}

export function runRipwireMap(targetPath: string, topK = 60): RipwireMapResult {
  const bin = ensureRipwireBinary();
  const absTarget = Path.resolve(targetPath);
  const scanDir =
    Fs.existsSync(absTarget) && Fs.statSync(absTarget).isFile()
      ? Path.dirname(absTarget)
      : absTarget;

  if (!Fs.existsSync(scanDir)) {
    throw new Error(`FASB_RIPWIRE_UNAVAILABLE: target directory missing: ${scanDir}`);
  }

  const proc = Bun.spawnSync([bin, scanDir, "--json", `--top-k=${topK}`], {
    stdout: "pipe",
    stderr: "pipe",
  });

  if (proc.exitCode !== 0) {
    const stderr = new TextDecoder().decode(proc.stderr).trim();
    throw new Error(`FASB_RIPWIRE_UNAVAILABLE: ripwire exited ${proc.exitCode}: ${stderr}`);
  }

  const rawJson = new TextDecoder().decode(proc.stdout).trim();
  let parsed: RipwireJsonMapPayload;
  try {
    const obj: unknown = JSON.parse(rawJson);
    if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
      throw new Error("root is not an object");
    }
    parsed = obj as RipwireJsonMapPayload;
  } catch (err) {
    throw new Error(
      `FASB_RIPWIRE_UNAVAILABLE: ripwire --json returned invalid JSON (len=${rawJson.length}): ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  const filesCount = typeof parsed.files === "number" ? parsed.files : 0;
  const symbolsCount = typeof parsed.symbols === "number" ? parsed.symbols : 0;
  const edgesCount = typeof parsed.edges === "number" ? parsed.edges : 0;

  if (!Array.isArray(parsed.r)) {
    throw new Error(
      `FASB_RIPWIRE_UNAVAILABLE: ripwire --json missing 'r' file array (len=${rawJson.length})`,
    );
  }

  const symbols: RipwireSymbolInfo[] = [];
  const symbolsByFile: Record<string, RipwireSymbolInfo[]> = {};

  for (const item of parsed.r) {
    if (typeof item !== "object" || item === null) continue;
    const fBlock = item as RipwireJsonFileBlock;
    const fileRel = typeof fBlock.p === "string" ? fBlock.p : "";
    const symList = Array.isArray(fBlock.s) ? fBlock.s : [];
    for (const sRaw of symList) {
      if (typeof sRaw !== "object" || sRaw === null) continue;
      const s = sRaw as RipwireJsonSymbol;
      const name = typeof s.n === "string" ? s.n : "";
      if (!name) continue;
      const type = typeof s.t === "string" && s.t ? s.t : "sym";
      const rank = typeof s.k === "number" && Number.isFinite(s.k) ? s.k : 0;
      const info: RipwireSymbolInfo = { file: fileRel, type, name, rank };
      symbols.push(info);
      if (!symbolsByFile[fileRel]) symbolsByFile[fileRel] = [];
      symbolsByFile[fileRel]!.push(info);
    }
  }

  return {
    binaryPath: bin,
    targetDir: scanDir,
    filesCount,
    symbolsCount,
    edgesCount,
    symbols,
    symbolsByFile,
    rawXml: rawJson,
    callsMade: 1,
  };
}

export function queryRipwireCallers(targetPath: string, symbolName: string): RipwireCallerResult {
  const bin = ensureRipwireBinary();
  const absTarget = Path.resolve(targetPath);
  const scanDir =
    Fs.existsSync(absTarget) && Fs.statSync(absTarget).isFile()
      ? Path.dirname(absTarget)
      : absTarget;

  const proc = Bun.spawnSync([bin, scanDir, "--json", `--callers=${symbolName}`], {
    stdout: "pipe",
    stderr: "pipe",
  });

  if (proc.exitCode !== 0) {
    const stderr = new TextDecoder().decode(proc.stderr).trim();
    if (proc.exitCode === 1 && /symbol not found/i.test(stderr)) {
      return {
        symbol: symbolName,
        callers: [],
        callsMade: 1,
      };
    }
    throw new Error(
      `FASB_RIPWIRE_UNAVAILABLE: ripwire --callers=${symbolName} --json exited ${proc.exitCode}: ${stderr || "unknown error"}`,
    );
  }

  const out = new TextDecoder().decode(proc.stdout).trim();
  const callers = new Set<string>();
  let parsed: RipwireJsonCallersPayload;
  try {
    const obj: unknown = JSON.parse(out);
    if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
      throw new Error("root is not an object");
    }
    parsed = obj as RipwireJsonCallersPayload;
  } catch (err) {
    throw new Error(
      `FASB_RIPWIRE_UNAVAILABLE: ripwire --callers=${symbolName} --json invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (!Array.isArray(parsed.callers)) {
    throw new Error(
      `FASB_RIPWIRE_UNAVAILABLE: ripwire --callers=${symbolName} --json missing required callers array`,
    );
  }
  for (const raw of parsed.callers) {
    if (typeof raw !== "object" || raw === null) continue;
    const entry = raw as RipwireJsonSymbol;
    const callerSym = typeof entry.n === "string" ? entry.n : "";
    const callerPath = typeof entry.p === "string" ? entry.p : "";
    if (callerSym && callerSym !== symbolName) {
      callers.add(callerPath ? `${callerPath}::${callerSym}` : callerSym);
    } else if (callerPath) {
      callers.add(callerPath);
    }
  }

  return {
    symbol: symbolName,
    callers: [...callers].sort(),
    callsMade: 1,
  };
}
