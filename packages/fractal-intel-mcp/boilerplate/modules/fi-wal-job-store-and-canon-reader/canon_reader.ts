/**
 * canon_reader.ts — Strictly READ-ONLY (O_RDONLY) Brain-2 Ars Umbris FIC/JESL/MPSE + fic-runtime-v2 reader.
 * Hard Invariant (AP-05): All filesystem access is strictly immutable and read-only.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import { FiMcpError, type FiMcpPaths } from "./contracts";
import { toFileUri } from "./output_firewall";

export type CanonCorpus = "fic" | "jesl" | "mpse" | "conduit" | "all";

export interface CanonCardEntry {
  readonly corpus: "fic" | "jesl" | "mpse";
  readonly id: string;
  readonly relpath: string;
  readonly abs_path: string;
  readonly uri: string;
  readonly bytes: number;
  readonly title: string;
  readonly snippet: string;
}

function readTextReadOnly(absPath: string): string {
  const fd = Fs.openSync(absPath, Fs.constants.O_RDONLY);
  try {
    const stat = Fs.fstatSync(fd);
    if (!stat.isFile()) {
      throw new FiMcpError("FI_MCP_CANON_READ_ERROR", `Not a regular file: ${absPath}`);
    }
    const buf = Buffer.allocUnsafe(stat.size);
    let offset = 0;
    while (offset < stat.size) {
      const readBytes = Fs.readSync(fd, buf, offset, stat.size - offset, offset);
      if (readBytes === 0) break;
      offset += readBytes;
    }
    return buf.subarray(0, offset).toString("utf8");
  } finally {
    Fs.closeSync(fd);
  }
}

function walkMarkdownFilesReadOnly(rootDir: string): string[] {
  if (!Fs.existsSync(rootDir)) return [];
  const results: string[] = [];
  const stack: string[] = [rootDir];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const entries = Fs.readdirSync(cur, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.name === ".git" || ent.name === ".arsumbris" || ent.name === "node_modules") continue;
      const full = Path.join(cur, ent.name);
      if (ent.isDirectory()) {
        stack.push(full);
      } else if (ent.isFile() && ent.name.toLowerCase().endsWith(".md")) {
        results.push(full);
      }
    }
  }
  results.sort();
  return results;
}

function extractTitleAndSnippet(mdText: string, fallbackId: string, needle?: string): { title: string; snippet: string } {
  const lines = mdText.split(/\r?\n/);
  let title = fallbackId;
  for (const raw of lines) {
    const t = raw.trim();
    if (t.startsWith("#")) {
      title = t.replace(/^#+\s*/, "").slice(0, 140);
      break;
    }
  }
  if (needle) {
    const lowNeedle = needle.toLowerCase();
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      if (line.toLowerCase().includes(lowNeedle)) {
        const start = Math.max(0, i - 1);
        const end = Math.min(lines.length, i + 2);
        return { title, snippet: lines.slice(start, end).join(" ").trim().slice(0, 320) };
      }
    }
  }
  const bodyLines = lines
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l !== "---" && !l.startsWith("#"))
    .slice(0, 3);
  return { title, snippet: bodyLines.join(" ").slice(0, 320) };
}

function loadCorpusFiles(paths: FiMcpPaths): {
  readonly fic: ReadonlyArray<string>;
  readonly jesl: ReadonlyArray<string>;
  readonly mpse: ReadonlyArray<string>;
} {
  return {
    fic: walkMarkdownFilesReadOnly(paths.auFicDir),
    jesl: walkMarkdownFilesReadOnly(paths.auJeslDir),
    mpse: walkMarkdownFilesReadOnly(paths.auMpseDir),
  };
}

export function getCanonCounts(paths: FiMcpPaths): {
  readonly fic: number;
  readonly jesl: number;
  readonly mpse: number;
  readonly total: number;
  readonly conduit_manifest_exists: boolean;
} {
  const files = loadCorpusFiles(paths);
  const manifestPath = Path.join(paths.ficRuntimeDir, "conduits", "fic_l1_conduit_manifest.json");
  return {
    fic: files.fic.length,
    jesl: files.jesl.length,
    mpse: files.mpse.length,
    total: files.fic.length + files.jesl.length + files.mpse.length,
    conduit_manifest_exists: Fs.existsSync(manifestPath),
  };
}

export function queryCanonReadOnly(
  paths: FiMcpPaths,
  params: {
    readonly corpus: CanonCorpus;
    readonly query?: string;
    readonly card_id?: string;
    readonly limit?: number;
  },
): {
  readonly counts: { readonly fic: number; readonly jesl: number; readonly mpse: number; readonly total: number };
  readonly matches: ReadonlyArray<CanonCardEntry>;
  readonly card_md?: string;
  readonly card_uri?: string;
  readonly conduit_manifest?: Record<string, unknown>;
} {
  const files = loadCorpusFiles(paths);
  const counts = {
    fic: files.fic.length,
    jesl: files.jesl.length,
    mpse: files.mpse.length,
    total: files.fic.length + files.jesl.length + files.mpse.length,
  };

  const manifestPath = Path.join(paths.ficRuntimeDir, "conduits", "fic_l1_conduit_manifest.json");
  if (params.corpus === "conduit") {
    if (!Fs.existsSync(manifestPath)) {
      throw new FiMcpError("FI_MCP_AU_ZERO_RESULTS", `Missing fic-runtime-v2 conduit manifest: ${manifestPath}`);
    }
    const manifest = JSON.parse(readTextReadOnly(manifestPath)) as Record<string, unknown>;
    return {
      counts,
      matches: [],
      conduit_manifest: manifest,
      card_uri: toFileUri(manifestPath),
    };
  }

  const selectedEmpty =
    (params.corpus === "all" && counts.total === 0) ||
    (params.corpus === "fic" && counts.fic === 0) ||
    (params.corpus === "jesl" && counts.jesl === 0) ||
    (params.corpus === "mpse" && counts.mpse === 0);
  if (selectedEmpty) {
    throw new FiMcpError(
      "FI_MCP_AU_ZERO_RESULTS",
      `Brain-2 Ars Umbris returned 0 markdown cards for corpus='${params.corpus}' under ${paths.auKnowledgeGraphsDir}`,
    );
  }

  const targets: Array<{ corpus: "fic" | "jesl" | "mpse"; root: string; absPath: string }> = [];
  if (params.corpus === "fic" || params.corpus === "all") {
    for (const f of files.fic) targets.push({ corpus: "fic", root: paths.auFicDir, absPath: f });
  }
  if (params.corpus === "jesl" || params.corpus === "all") {
    for (const f of files.jesl) targets.push({ corpus: "jesl", root: paths.auJeslDir, absPath: f });
  }
  if (params.corpus === "mpse" || params.corpus === "all") {
    for (const f of files.mpse) targets.push({ corpus: "mpse", root: paths.auMpseDir, absPath: f });
  }

  const limit = Math.max(1, Math.min(50, Math.trunc(params.limit ?? 20)));
  const cardNeedle = params.card_id?.trim().toLowerCase() ?? "";
  const queryNeedle = params.query?.trim().toLowerCase() ?? "";

  if (cardNeedle) {
    const hit = targets.find((t) => {
      const stem = Path.basename(t.absPath, ".md").toLowerCase();
      return stem === cardNeedle || stem.includes(cardNeedle);
    });
    if (!hit) {
      throw new FiMcpError(
        "FI_MCP_CANON_CARD_NOT_FOUND",
        `No card matching card_id='${params.card_id}' in corpus='${params.corpus}'`,
      );
    }
    const rawMd = readTextReadOnly(hit.absPath);
    const { title, snippet } = extractTitleAndSnippet(rawMd, Path.basename(hit.absPath, ".md"));
    const stat = Fs.statSync(hit.absPath);
    return {
      counts,
      matches: [
        {
          corpus: hit.corpus,
          id: Path.basename(hit.absPath, ".md"),
          relpath: Path.relative(hit.root, hit.absPath),
          abs_path: hit.absPath,
          uri: toFileUri(hit.absPath),
          bytes: stat.size,
          title,
          snippet,
        },
      ],
      card_md: rawMd,
      card_uri: toFileUri(hit.absPath),
    };
  }

  const matches: CanonCardEntry[] = [];
  for (const t of targets) {
    const rawMd = readTextReadOnly(t.absPath);
    const stem = Path.basename(t.absPath, ".md");
    const rel = Path.relative(t.root, t.absPath);
    if (queryNeedle) {
      const haystack = `${stem}\n${rel}\n${rawMd}`.toLowerCase();
      if (!haystack.includes(queryNeedle)) continue;
    }
    const stat = Fs.statSync(t.absPath);
    const { title, snippet } = extractTitleAndSnippet(rawMd, stem, queryNeedle || undefined);
    matches.push({
      corpus: t.corpus,
      id: stem,
      relpath: rel,
      abs_path: t.absPath,
      uri: toFileUri(t.absPath),
      bytes: stat.size,
      title,
      snippet,
    });
    if (matches.length >= limit) break;
  }

  const conduitManifest =
    params.corpus === "all" && Fs.existsSync(manifestPath)
      ? (JSON.parse(readTextReadOnly(manifestPath)) as Record<string, unknown>)
      : undefined;

  return {
    counts,
    matches,
    ...(conduitManifest ? { conduit_manifest: conduitManifest } : {}),
  };
}
