/**
 * adapters/rg.ts — Live Disk Truth Adapter (`/usr/bin/rg` primary + `$HOME/.local/bin/ripwire` secondary).
 *
 * Uses Bun.spawnSync with explicit binary paths and zero headless ephemeral CLI flags.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";

export const DEFAULT_RG_BIN = "/usr/bin/rg";
export const DEFAULT_RIPWIRE_BIN = `${process.env.HOME || "."}/.local/bin/ripwire`;

export interface RgLineMatch {
  readonly file: string;
  readonly line: number;
  readonly text: string;
  readonly sha256: string;
}

export interface RgDiskVerification {
  readonly verified: boolean;
  readonly filePath: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly verbatimDiskQuote: string;
  readonly quoteSha256: string;
  readonly reason?: string;
}

export interface RipwireVerification {
  readonly invoked: boolean;
  readonly verified: boolean;
  readonly symbolOrClaim: string;
  readonly outputSnippet: string;
}

export interface RipwireTopSymbolsResult {
  readonly invoked: boolean;
  readonly verified: boolean;
  readonly binaryPath: string;
  readonly targetDir: string;
  readonly symbols: ReadonlyArray<string>;
  readonly outputSnippet: string;
}

export interface RgAdapterTelemetry {
  rgVerifications: number;
  ripwireCalls: number;
}

function getRgBin(): string {
  const envBin = process.env.FISB_RG_BIN?.trim();
  if (envBin) return envBin;
  return Fs.existsSync(DEFAULT_RG_BIN) ? DEFAULT_RG_BIN : "rg";
}

function getRipwireBin(): string {
  const envBin = process.env.FISB_RIPWIRE_BIN?.trim();
  if (envBin) return envBin;
  return Fs.existsSync(DEFAULT_RIPWIRE_BIN) ? DEFAULT_RIPWIRE_BIN : "ripwire";
}

export function sha256Hex(text: string): string {
  return Crypto.createHash("sha256").update(text, "utf-8").digest("hex");
}

/**
 * Run `/usr/bin/rg` cleanly on disk for live pattern scanning.
 */
export function runRgSearch(
  pattern: string,
  targetPath: string,
  telemetry: RgAdapterTelemetry,
  opts: { fixedStrings?: boolean; maxCount?: number; globs?: ReadonlyArray<string> } = {}
): RgLineMatch[] {
  telemetry.rgVerifications++;
  if (!Fs.existsSync(targetPath)) return [];

  const args = [
    "--line-number",
    "--with-filename",
    "--no-heading",
    "--color",
    "never",
  ];
  if (opts.fixedStrings) args.push("--fixed-strings");
  if (opts.maxCount && opts.maxCount > 0) args.push("--max-count", String(opts.maxCount));
  for (const g of opts.globs ?? []) {
    args.push("--glob", g);
  }
  args.push("--", pattern, targetPath);

  const proc = Bun.spawnSync([getRgBin(), ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const out = proc.stdout ? Buffer.from(proc.stdout).toString("utf-8") : "";
  if (!out.trim()) return [];

  const matches: RgLineMatch[] = [];
  for (const rawLine of out.split(/\r?\n/)) {
    if (!rawLine) continue;
    const firstColon = rawLine.indexOf(":");
    if (firstColon === -1) continue;
    const secondColon = rawLine.indexOf(":", firstColon + 1);
    if (secondColon === -1) continue;
    const file = rawLine.slice(0, firstColon);
    const lineNum = Number.parseInt(rawLine.slice(firstColon + 1, secondColon), 10);
    const text = rawLine.slice(secondColon + 1);
    if (!Number.isInteger(lineNum) || lineNum <= 0) continue;
    matches.push({
      file,
      line: lineNum,
      text,
      sha256: sha256Hex(text),
    });
  }
  return matches;
}

/**
 * Verify a specific file + line range exists on disk and confirm its verbatim quote
 * using live `/usr/bin/rg` + SHA-256 verification.
 */
export function verifyDiskLineQuote(
  filePath: string,
  lineStart: number,
  lineEnd: number,
  telemetry: RgAdapterTelemetry,
  expectedSnippet?: string
): RgDiskVerification {
  telemetry.rgVerifications++;
  const resolved = Path.resolve(filePath);
  if (!Fs.existsSync(resolved) || !Fs.statSync(resolved).isFile()) {
    return {
      verified: false,
      filePath: resolved,
      lineStart,
      lineEnd,
      verbatimDiskQuote: "",
      quoteSha256: sha256Hex(""),
      reason: `File missing on disk: ${resolved}`,
    };
  }

  if (
    !Number.isInteger(lineStart) ||
    !Number.isInteger(lineEnd) ||
    lineStart < 1 ||
    lineEnd < 1 ||
    lineEnd < lineStart
  ) {
    return {
      verified: false,
      filePath: resolved,
      lineStart,
      lineEnd,
      verbatimDiskQuote: "",
      quoteSha256: sha256Hex(""),
      reason: `FISB_PHANTOM_CLAIM: invalid line range ${lineStart}-${lineEnd} in ${resolved}`,
    };
  }

  const content = Fs.readFileSync(resolved, "utf-8");
  const lines = content.split(/\r?\n/);
  if (lineStart > lines.length || lineEnd > lines.length) {
    return {
      verified: false,
      filePath: resolved,
      lineStart,
      lineEnd,
      verbatimDiskQuote: "",
      quoteSha256: sha256Hex(""),
      reason: `FISB_PHANTOM_CLAIM: line range ${lineStart}-${lineEnd} exceeds EOF (${lines.length} lines) in ${resolved}`,
    };
  }
  const start = lineStart;
  const end = lineEnd;
  const sliceText = lines.slice(start - 1, end).join("\n");
  const quoteSha256 = sha256Hex(sliceText);

  if (expectedSnippet !== undefined) {
    const expectedLines = expectedSnippet
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (expectedLines.length === 0) {
      return {
        verified: false,
        filePath: resolved,
        lineStart: start,
        lineEnd: end,
        verbatimDiskQuote: sliceText,
        quoteSha256,
        reason: `Empty/whitespace expectedSnippet rejected at ${resolved}:${start}-${end}`,
      };
    }
    const anchorLine = expectedLines.find((s) => s.length >= 6) ?? expectedLines[0]!;
    const rgHits = runRgSearch(anchorLine, resolved, telemetry, { fixedStrings: true, maxCount: 20 });
    const anchorInRange = rgHits.some((h) => h.line >= start && h.line <= end) || sliceText.includes(anchorLine);

    // AP-4 strict multi-line verification: EVERY non-empty line in expectedSnippet must match in order inside sliceLines.
    const sliceTrimmedLines = lines.slice(start - 1, end).map((l) => l.trim());
    let allLinesMatchInOrder = anchorInRange;
    if (allLinesMatchInOrder) {
      let lineCursor = 0;
      for (const expectedLn of expectedLines) {
        let matched = false;
        for (let i = lineCursor; i < sliceTrimmedLines.length; i++) {
          if (sliceTrimmedLines[i]!.includes(expectedLn)) {
            lineCursor = expectedLines.length === 1 ? i : i + 1;
            matched = true;
            break;
          }
        }
        if (!matched) {
          allLinesMatchInOrder = false;
          break;
        }
      }
    }

    if (!allLinesMatchInOrder) {
      return {
        verified: false,
        filePath: resolved,
        lineStart: start,
        lineEnd: end,
        verbatimDiskQuote: sliceText,
        quoteSha256,
        reason: `Verbatim snippet mismatch at ${resolved}:${start}-${end}`,
      };
    }
  }

  return {
    verified: true,
    filePath: resolved,
    lineStart: start,
    lineEnd: end,
    verbatimDiskQuote: sliceText,
    quoteSha256,
  };
}

export function resolvePathOnDisk(rawPath: string, searchRoots: ReadonlyArray<string>): string | null {
  const cleaned = rawPath.trim().replace(/^["'`]+|["'`]+$/g, "");
  if (!cleaned) return null;
  if (Path.isAbsolute(cleaned)) {
    return Fs.existsSync(cleaned) ? cleaned : null;
  }
  for (const root of searchRoots) {
    if (!root) continue;
    const candidate = Path.resolve(root, cleaned);
    if (Fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function parseRipwireJsonSymbols(jsonOut: string): { ok: boolean; symbols: string[] } {
  const symbols: string[] = [];
  const seen = new Set<string>();
  const trimmed = jsonOut.trim();
  if (!trimmed) return { ok: false, symbols };
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { ok: false, symbols };
    }
    const files = (parsed as { r?: unknown }).r;
    if (!Array.isArray(files)) return { ok: false, symbols };
    for (const fRaw of files) {
      if (typeof fRaw !== "object" || fRaw === null) continue;
      const syms = (fRaw as { s?: unknown }).s;
      if (!Array.isArray(syms)) continue;
      for (const sRaw of syms) {
        if (typeof sRaw !== "object" || sRaw === null) continue;
        const n = (sRaw as { n?: unknown }).n;
        if (typeof n === "string" && n.trim() && !seen.has(n.trim())) {
          seen.add(n.trim());
          symbols.push(n.trim());
        }
      }
    }
    return { ok: true, symbols };
  } catch {
    return { ok: false, symbols };
  }
}

/**
 * Run `$HOME/.local/bin/ripwire <target> --json --top-k=<N>` on a repository directory
 * to extract and cross-verify live AST symbol names, incrementing `telemetry.ripwireCalls`.
 */
export function runRipwireTopSymbols(
  repoDir: string,
  telemetry: RgAdapterTelemetry,
  topK = 30
): RipwireTopSymbolsResult {
  telemetry.ripwireCalls++;
  const bin = getRipwireBin();
  const resolvedDir = Path.resolve(repoDir);
  if (!Fs.existsSync(resolvedDir) || !Fs.statSync(resolvedDir).isDirectory()) {
    return {
      invoked: false,
      verified: false,
      binaryPath: bin,
      targetDir: resolvedDir,
      symbols: [],
      outputSnippet: `Target is not a directory: ${resolvedDir}`,
    };
  }
  if (!Fs.existsSync(bin) && bin.startsWith("/")) {
    return {
      invoked: false,
      verified: false,
      binaryPath: bin,
      targetDir: resolvedDir,
      symbols: [],
      outputSnippet: `ripwire binary missing at ${bin}`,
    };
  }
  const proc = Bun.spawnSync([bin, resolvedDir, "--json", `--top-k=${topK}`], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const out = proc.stdout ? Buffer.from(proc.stdout).toString("utf-8") : "";
  const parsed = parseRipwireJsonSymbols(out);
  return {
    invoked: true,
    verified: proc.exitCode === 0 && parsed.ok,
    binaryPath: bin,
    targetDir: resolvedDir,
    symbols: parsed.symbols,
    outputSnippet: out.slice(0, 400),
  };
}

/**
 * Secondary symbol/claim verification via `$HOME/.local/bin/ripwire`.
 */
export function verifySymbolWithRipwire(
  repoDir: string,
  symbolOrClaim: string,
  telemetry: RgAdapterTelemetry
): RipwireVerification {
  const res = runRipwireTopSymbols(repoDir, telemetry, 30);
  if (!res.invoked) {
    return {
      invoked: false,
      verified: false,
      symbolOrClaim,
      outputSnippet: res.outputSnippet,
    };
  }
  const verified =
    res.verified &&
    (res.symbols.includes(symbolOrClaim) || res.outputSnippet.includes(symbolOrClaim));
  return {
    invoked: true,
    verified,
    symbolOrClaim,
    outputSnippet: res.outputSnippet,
  };
}
