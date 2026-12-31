/**
 * adapters/rg.ts — L0 Live Disk Truth Adapter backed by `/usr/bin/rg`.
 *
 * Fail-closed (`FASB_RG_UNAVAILABLE`) when the ripgrep binary is missing.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";

export interface RgMatch {
  readonly file: string;
  readonly line: number;
  readonly text: string;
}

export interface RgVerifyResult {
  readonly filePath: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly quote: string;
  readonly sha256: string;
  readonly verifiedByRg: boolean;
}

export function getRgBinary(): string {
  return process.env.FASB_RG_BIN?.trim() || "/usr/bin/rg";
}

const verifiedRgBinaries = new Set<string>();

export function ensureRgBinary(): string {
  const bin = getRgBinary();
  if (!Fs.existsSync(bin)) {
    throw new Error(`FASB_RG_UNAVAILABLE: ripgrep binary not found at ${bin}`);
  }
  if (!verifiedRgBinaries.has(bin)) {
    const verProc = Bun.spawnSync([bin, "--version"], {
      stdout: "pipe",
      stderr: "pipe",
    });
    const verOut = new TextDecoder().decode(verProc.stdout);
    if (verProc.exitCode !== 0 || !/ripgrep/i.test(verOut)) {
      const err = new TextDecoder().decode(verProc.stderr).trim();
      throw new Error(
        `FASB_RG_UNAVAILABLE: ripgrep --version check failed at ${bin} (exit=${verProc.exitCode}): ${err || verOut.slice(0, 120)}`
      );
    }
    const probeToken = "FASB_RG_POSITIVE_CONTROL";
    const probeProc = Bun.spawnSync([bin, "--fixed-strings", probeToken], {
      stdin: Buffer.from(`${probeToken}\n`, "utf-8"),
      stdout: "pipe",
      stderr: "pipe",
    });
    const probeOut = new TextDecoder().decode(probeProc.stdout);
    if (probeProc.exitCode !== 0 || !probeOut.includes(probeToken)) {
      throw new Error(
        `FASB_RG_UNAVAILABLE: ripgrep known-positive search control failed at ${bin} (exit=${probeProc.exitCode})`
      );
    }
    verifiedRgBinaries.add(bin);
  }
  return bin;
}

export function rgSearchPattern(
  targetPath: string,
  pattern: string,
  options: {
    readonly fixedStrings?: boolean;
    readonly globs?: ReadonlyArray<string>;
    readonly maxCount?: number;
  } = {}
): RgMatch[] {
  const bin = ensureRgBinary();
  const absTarget = Path.resolve(targetPath);
  const args = [
    "--line-number",
    "--no-heading",
    "--color=never",
    "--with-filename",
  ];
  if (options.fixedStrings) args.push("--fixed-strings");
  if (options.maxCount && options.maxCount > 0) {
    args.push("--max-count", String(options.maxCount));
  }
  if (options.globs) {
    for (const g of options.globs) {
      args.push("--glob", g);
    }
  }
  args.push("--", pattern, absTarget);

  const proc = Bun.spawnSync([bin, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });

  if (proc.exitCode !== 0 && proc.exitCode !== 1) {
    const err = new TextDecoder().decode(proc.stderr).trim();
    throw new Error(`FASB_RG_UNAVAILABLE: rg exited ${proc.exitCode}: ${err}`);
  }

  const out = new TextDecoder().decode(proc.stdout);
  if (!out.trim()) return [];

  const matches: RgMatch[] = [];
  for (const rawLine of out.split(/\r?\n/)) {
    if (!rawLine) continue;
    const firstColon = rawLine.indexOf(":");
    if (firstColon === -1) continue;
    const secondColon = rawLine.indexOf(":", firstColon + 1);
    if (secondColon === -1) continue;
    const file = rawLine.slice(0, firstColon);
    const lineNum = Number.parseInt(rawLine.slice(firstColon + 1, secondColon), 10);
    const text = rawLine.slice(secondColon + 1);
    if (Number.isFinite(lineNum) && lineNum > 0) {
      matches.push({ file, line: lineNum, text });
    }
  }
  return matches;
}

export function rgVerifyLineRange(
  filePath: string,
  lineStart: number,
  lineEnd: number
): RgVerifyResult {
  const bin = ensureRgBinary();
  const absPath = Path.resolve(filePath);
  if (!Fs.existsSync(absPath) || !Fs.statSync(absPath).isFile()) {
    throw new Error(`FASB_FABRICATED_CITATION: cited file does not exist on disk: ${absPath}`);
  }

  const rawText = Fs.readFileSync(absPath, "utf-8");
  const lines = rawText.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === "" && rawText.endsWith("\n")) {
    lines.pop();
  }

  if (
    !Number.isInteger(lineStart) ||
    !Number.isInteger(lineEnd) ||
    lineStart < 1 ||
    lineEnd < lineStart ||
    lineEnd > lines.length
  ) {
    throw new Error(
      `FASB_FABRICATED_CITATION: line range ${lineStart}-${lineEnd} out of bounds (1..${lines.length}) in ${absPath}`
    );
  }

  const quote = lines.slice(lineStart - 1, lineEnd).join("\n");
  const sha256 = Crypto.createHash("sha256").update(quote, "utf-8").digest("hex");

  // Confirm live disk line via real `rg` subprocess on first non-empty line in range.
  const anchorLine = lines.slice(lineStart - 1, lineEnd).find((l) => l.trim().length > 0);
  const fileHasNul = rawText.includes("\x00");
  let verifiedByRg = true;
  if (anchorLine !== undefined) {
    const safeAnchor = anchorLine.includes("\x00")
      ? anchorLine
          .split("\x00")
          .filter((seg) => seg.trim().length > 0)
          .sort((a, b) => b.length - a.length)[0] ?? ""
      : anchorLine;
    if (safeAnchor.length > 0) {
      const rgArgs = [
        bin,
        ...(fileHasNul ? ["--text"] : []),
        "--line-number",
        "--fixed-strings",
        "--color=never",
        "--",
        safeAnchor,
        absPath,
      ];
      const proc = Bun.spawnSync(rgArgs, { stdout: "pipe", stderr: "pipe" });
      if (proc.exitCode !== 0 && proc.exitCode !== 1) {
        verifiedByRg = false;
      } else {
        const stdout = new TextDecoder().decode(proc.stdout);
        verifiedByRg = stdout
          .split(/\r?\n/)
          .some((l) => {
            const idx = l.indexOf(":");
            if (idx <= 0) return false;
            const n = Number.parseInt(l.slice(0, idx), 10);
            return n >= lineStart && n <= lineEnd;
          });
      }
    }
  }

  if (!verifiedByRg) {
    throw new Error(
      `FASB_FABRICATED_CITATION: rg live disk check failed for ${absPath}:${lineStart}-${lineEnd}`
    );
  }

  return {
    filePath: absPath,
    lineStart,
    lineEnd,
    quote,
    sha256,
    verifiedByRg,
  };
}
