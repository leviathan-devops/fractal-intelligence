/**
 * adapters/graphify.ts — L0 Source Import Graph + @fac/core FcpDag Cycle & Blast Adapter.
 *
 * Parses real TS/JS/Py import edges across source files (excluding node_modules,
 * .git, dist, tests, scripts), constructs a real @fac/core FcpDag to detect
 * circular imports (FcpDagCycleError -> FAC_DAG_CYCLE), computes 1/2/3-hop blast
 * neighborhoods + communities, and enforces positive control (> 0 files & nodes).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import { FcpDag, FcpDagCycleError, type DagEdge } from "@fac/core";

export interface SourceImportEdge {
  readonly source: string;
  readonly target: string;
  readonly line: number;
  readonly importSpec: string;
  readonly kind: string;
}

export type SourceLanguage = "typescript" | "javascript" | "python" | "pine";

export interface SourceFileEntry {
  readonly relPath: string;
  readonly absPath: string;
  readonly language: SourceLanguage;
  readonly lineCount: number;
  readonly estimatedTokens: number;
  readonly community: string;
}

export interface GraphifyAnalysisResult {
  readonly targetDir: string;
  readonly filesScanned: number;
  readonly files: ReadonlyArray<SourceFileEntry>;
  readonly nodes: ReadonlyArray<string>;
  readonly edges: ReadonlyArray<SourceImportEdge>;
  readonly entrypoints: ReadonlyArray<string>;
  readonly cycleDetected: boolean;
  readonly cycleNodes: ReadonlyArray<string>;
  readonly cycleEdges: ReadonlyArray<SourceImportEdge>;
  readonly topologicalOrder: ReadonlyArray<string>;
  readonly communities: Readonly<Record<string, ReadonlyArray<string>>>;
  readonly fileToCommunity: Readonly<Record<string, string>>;
  readonly orphanNodes: ReadonlyArray<string>;
  readonly blastSummary: {
    readonly h1: number;
    readonly h2: number;
    readonly h3: number;
    readonly totalImpacted: number;
  };
  readonly symbolCount: number;
  readonly positiveControlPassed: boolean;
  readonly facDagCalls: number;
}

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "tests",
  "test",
  "testing",
  ".venv",
  "venv",
  "__pycache__",
  "build",
  "out",
  ".next",
  ".turbo",
  "data",
  "visual",
  "reports",
  "baseline",
  "graphify-out",
  "fixtures",
  "cache",
  "artifacts",
]);

const SOURCE_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".pine"]);

function detectLanguage(filePath: string): SourceLanguage {
  const ext = Path.extname(filePath).toLowerCase();
  if (ext === ".py") return "python";
  if (ext === ".pine") return "pine";
  if (ext === ".ts" || ext === ".tsx") return "typescript";
  return "javascript";
}

function walkSourceFiles(rootDir: string): string[] {
  const absRoot = Path.resolve(rootDir);
  if (!Fs.existsSync(absRoot)) {
    throw new Error(`FASB_GRAPH_POSITIVE_ZERO: target path does not exist: ${absRoot}`);
  }
  const stat = Fs.statSync(absRoot);
  if (stat.isFile()) {
    return SOURCE_EXTS.has(Path.extname(absRoot).toLowerCase()) ? [absRoot] : [];
  }

  const collected: string[] = [];
  const stack = [absRoot];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const entries = Fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    for (const ent of entries) {
      if (ent.isDirectory()) {
        if (SKIP_DIRS.has(ent.name) || ent.name.startsWith(".")) continue;
        stack.push(Path.join(cur, ent.name));
      } else if (ent.isFile()) {
        const ext = Path.extname(ent.name).toLowerCase();
        if (SOURCE_EXTS.has(ext)) {
          collected.push(Path.join(cur, ent.name));
        }
      }
    }
  }
  return collected.sort();
}

function resolveImportTarget(
  fromAbs: string,
  spec: string,
  relSet: Set<string>,
  rootDir: string,
  lang: SourceLanguage
): string | null {
  if (lang === "pine") {
    // Pine Script library import: `import user/lib_name/1 as alias` -> match `<lib_name>.pine` if local
    const parts = spec.split("/").filter(Boolean);
    const libName = parts.length >= 2 ? parts[1] : parts[0];
    if (!libName) return null;
    for (const rel of relSet) {
      if (rel.endsWith(`/${libName}.pine`) || rel === `${libName}.pine`) {
        return rel;
      }
    }
    return null;
  }

  if (lang === "python") {
    const dotMatch = spec.match(/^(\.+)(.*)$/);
    const dotDepth = dotMatch?.[1]?.length ?? 0;
    const remainder = dotMatch ? dotMatch[2] ?? "" : spec;
    const parts = remainder.split(".").filter(Boolean);
    let baseDir = rootDir;
    if (dotDepth >= 1) {
      baseDir = Path.dirname(fromAbs);
      for (let d = 1; d < dotDepth; d++) {
        baseDir = Path.dirname(baseDir);
      }
    }
    const candidates: string[] = [];
    if (parts.length > 0) {
      const joined = Path.join(baseDir, ...parts);
      candidates.push(`${joined}.py`, Path.join(joined, "__init__.py"));
      if (dotDepth === 0) {
        const fromSrc = Path.join(rootDir, "src", ...parts);
        candidates.push(`${fromSrc}.py`, Path.join(fromSrc, "__init__.py"));
        // Also resolve sibling/ancestor-package absolute imports (e.g. `from plutus_v4.foo import bar` inside `plutus_py/src/plutus_v4/`).
        let walkDir = Path.dirname(fromAbs);
        while (walkDir.startsWith(rootDir)) {
          const fromAncestor = Path.join(walkDir, ...parts);
          candidates.push(`${fromAncestor}.py`, Path.join(fromAncestor, "__init__.py"));
          if (walkDir === rootDir) break;
          const parent = Path.dirname(walkDir);
          if (parent === walkDir) break;
          walkDir = parent;
        }
      }
    } else if (dotDepth >= 1) {
      candidates.push(Path.join(baseDir, "__init__.py"));
    }
    for (const cand of candidates) {
      const rel = Path.relative(rootDir, cand).replace(/\\/g, "/");
      if (relSet.has(rel)) return rel;
    }
    return null;
  }

  if (!spec.startsWith(".")) return null;
  const base = Path.resolve(Path.dirname(fromAbs), spec);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.cjs`,
    Path.join(base, "index.ts"),
    Path.join(base, "index.tsx"),
    Path.join(base, "index.js"),
  ];
  for (const cand of candidates) {
    const rel = Path.relative(rootDir, cand).replace(/\\/g, "/");
    if (relSet.has(rel)) return rel;
  }
  return null;
}

function countSourceSymbols(
  raw: string,
  lang: SourceLanguage,
): number {
  const lines = raw.split(/\r?\n/);
  let count = 0;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("/*") || trimmed.startsWith("*")) {
      continue;
    }
    if (lang === "pine") {
      if (
        /^(?:indicator|strategy|library)\s*\(/.test(trimmed) ||
        /^(?:export\s+)?(?:method\s+)?[A-Za-z_][A-Za-z0-9_]*\s*\([^)]*\)\s*=>/.test(trimmed) ||
        /^(?:export\s+)?type\s+[A-Za-z_][A-Za-z0-9_]*/.test(trimmed) ||
        /^(?:var\s+|varip\s+)?(?:float|int|bool|string|color|series|simple|const|[A-Za-z_][A-Za-z0-9_]*)\s*=/.test(trimmed)
      ) {
        count++;
      }
    } else if (lang === "python") {
      if (
        /^(?:async\s+)?def\s+[A-Za-z_][A-Za-z0-9_]*\s*\(/.test(trimmed) ||
        /^class\s+[A-Za-z_][A-Za-z0-9_]*/.test(trimmed) ||
        /^[A-Za-z_][A-Za-z0-9_]*\s*(?::[^=]+)?=\s*\S/.test(trimmed)
      ) {
        count++;
      }
    } else {
      if (
        /^(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+[A-Za-z_$][A-Za-z0-9_$]*/.test(trimmed) ||
        /^(?:export\s+(?:default\s+)?)?(?:abstract\s+)?class\s+[A-Za-z_$][A-Za-z0-9_$]*/.test(trimmed) ||
        /^(?:export\s+)?(?:interface|type|enum)\s+[A-Za-z_$][A-Za-z0-9_$]*/.test(trimmed) ||
        /^(?:export\s+)?(?:const|let|var)\s+[A-Za-z_$][A-Za-z0-9_$]*/.test(trimmed)
      ) {
        count++;
      }
    }
  }
  return count;
}

function hasRelativeImportStatement(
  raw: string,
  lang: SourceLanguage,
): boolean {
  if (lang === "pine") return false;
  const lines = stripCommentsPreserveLines(raw, lang).split(/\r?\n/);
  for (const line of lines) {
    if (lang === "python") {
      if (/^\s*from\s+\.[.\w]*\s+import\b/.test(line)) {
        return true;
      }
    } else {
      if (
        /(?:import|export)\s+(?:type\s+)?(?:[^"'`\n]*?\s+from\s+)?["']\.\.?\/[^"']+["']/.test(line) ||
        /^\s*(?:}|\*\s+as\s+\w+)?\s*from\s+["']\.\.?\/[^"']+["']/.test(line) ||
        /(?:import|require)\s*\(\s*["']\.\.?\/[^"']+["']\s*\)/.test(line)
      ) {
        return true;
      }
    }
  }
  return false;
}

function verifyGraphifyPositiveControl(): void {
  const probeSymbols = countSourceSymbols(
    'import { depFn } from "./dep";\nexport function positiveProbe(): number { return depFn(); }\n',
    "typescript",
  );
  const probeRel = hasRelativeImportStatement('import { depFn } from "./dep";', "typescript");
  const probeDag = new FcpDag(
    ["a.ts", "dep.ts"],
    [{ source: "a.ts", target: "dep.ts", kind: "imports" }],
    ["a.ts"],
  );
  const topo = probeDag.topologicalSort();
  const reverseBlast = bfsBlastHops(
    ["a.ts", "dep.ts"],
    [{ source: "a.ts", target: "dep.ts", line: 1, importSpec: "./dep", kind: "imports" }],
    ["dep.ts"],
  );
  if (
    probeSymbols < 1 ||
    !probeRel ||
    topo.length !== 2 ||
    reverseBlast.h1.length !== 1 ||
    reverseBlast.h1[0] !== "a.ts"
  ) {
    throw new Error(
      "FASB_GRAPH_POSITIVE_ZERO: Graphify known-positive self-probe failed to resolve symbols/edges/reverse-blast",
    );
  }
}

function stripCommentsPreserveLines(
  raw: string,
  lang: SourceLanguage,
): string {
  if (lang === "python") {
    return raw
      .split(/\r?\n/)
      .map((ln) => ln.replace(/#.*$/, ""))
      .join("\n");
  }
  const withoutBlock = raw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return withoutBlock
    .split(/\r?\n/)
    .map((ln) => {
      let inSingle = false;
      let inDouble = false;
      let inTick = false;
      for (let idx = 0; idx < ln.length - 1; idx++) {
        const ch = ln[idx]!;
        const prev = idx > 0 ? ln[idx - 1] : "";
        if (prev === "\\") continue;
        if (!inDouble && !inTick && ch === "'") inSingle = !inSingle;
        else if (!inSingle && !inTick && ch === '"') inDouble = !inDouble;
        else if (!inSingle && !inDouble && ch === "`") inTick = !inTick;
        else if (!inSingle && !inDouble && !inTick && ch === "/" && ln[idx + 1] === "/") {
          return ln.slice(0, idx);
        }
      }
      return ln;
    })
    .join("\n");
}

function parseFileImports(
  absPath: string,
  relPath: string,
  relSet: Set<string>,
  rootDir: string,
  lang: SourceLanguage,
  rawContent?: string,
): SourceImportEdge[] {
  const raw = rawContent ?? Fs.readFileSync(absPath, "utf-8");
  const lines = stripCommentsPreserveLines(raw, lang).split(/\r?\n/);
  const edges: SourceImportEdge[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const lineNum = i + 1;
    const specs: string[] = [];

    if (lang === "pine") {
      const mPine = line.match(/^\s*import\s+([A-Za-z0-9_/-]+)(?:\s+as\s+[A-Za-z0-9_]+)?/);
      if (mPine?.[1]) specs.push(mPine[1]);
    } else if (lang === "python") {
      const mFrom = line.match(/^\s*from\s+([.\w]+)\s+import\b/);
      if (mFrom?.[1]) specs.push(mFrom[1]);
      const mImp = line.match(/^\s*import\s+([.\w,\s]+)/);
      if (mImp?.[1]) {
        for (const part of mImp[1].split(",")) {
          const mod = part.trim().split(/\s+as\s+/)[0]?.trim();
          if (mod) specs.push(mod);
        }
      }
    } else {
      const tsRe =
        /(?:import|export)\s+(?:type\s+)?(?:[^"'`;\n]*?\s+from\s+)?["']([^"']+)["']|(?:import|require)\s*\(\s*["']([^"']+)["']\s*\)/g;
      let matchedAny = false;
      for (const m of line.matchAll(tsRe)) {
        const s = m[1] ?? m[2];
        if (s) {
          specs.push(s);
          matchedAny = true;
        }
      }
      if (!matchedAny && /^\s*(?:import|export)\b/.test(line) && !/["']/.test(line)) {
        let combined = line;
        let endIdx = i;
        while (endIdx + 1 < lines.length && endIdx - i < 25) {
          endIdx++;
          const nextLine = lines[endIdx]!;
          combined += " " + nextLine;
          if (/from\s+["'][^"']+["']/.test(nextLine) || nextLine.includes(";")) {
            break;
          }
        }
        const multiRe = /(?:import|export)\s+(?:type\s+)?[^"'`;]*?\s+from\s+["']([^"']+)["']/g;
        for (const m of combined.matchAll(multiRe)) {
          if (m[1]) specs.push(m[1]);
        }
        i = endIdx;
      }
    }

    for (const spec of specs) {
      const target = resolveImportTarget(absPath, spec, relSet, rootDir, lang);
      if (!target || target === relPath) continue;
      const key = `${relPath}->${target}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({
        source: relPath,
        target,
        line: lineNum,
        importSpec: spec,
        kind: "imports",
      });
    }
  }
  return edges;
}

function computeConnectedCommunities(
  nodes: ReadonlyArray<string>,
  edges: ReadonlyArray<SourceImportEdge>
): { communities: Record<string, string[]>; fileToCommunity: Record<string, string> } {
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) adj.set(n, new Set<string>());
  for (const e of edges) {
    adj.get(e.source)?.add(e.target);
    adj.get(e.target)?.add(e.source);
  }

  const visited = new Set<string>();
  const communities: Record<string, string[]> = {};
  const fileToCommunity: Record<string, string> = {};
  let idx = 1;

  for (const n of nodes) {
    if (visited.has(n)) continue;
    const comp: string[] = [];
    const stack = [n];
    visited.add(n);
    while (stack.length > 0) {
      const cur = stack.pop()!;
      comp.push(cur);
      for (const nb of adj.get(cur) ?? []) {
        if (!visited.has(nb)) {
          visited.add(nb);
          stack.push(nb);
        }
      }
    }
    comp.sort();
    const label = `comm-${String(idx).padStart(2, "0")}-${Path.dirname(comp[0]!).replace(/[/.]+/g, "_") || "root"}`;
    idx++;
    communities[label] = comp;
    for (const item of comp) fileToCommunity[item] = label;
  }
  return { communities, fileToCommunity };
}

export function bfsBlastHops(
  nodes: ReadonlyArray<string>,
  edges: ReadonlyArray<SourceImportEdge>,
  seeds: ReadonlyArray<string>
): { h1: string[]; h2: string[]; h3: string[]; totalImpacted: number } {
  const adj = new Map<string, string[]>();
  const nodeSet = new Set(nodes);
  for (const n of nodes) adj.set(n, []);
  for (const e of edges) {
    // Reverse import edge (target -> source): changing an imported module impacts its importers.
    adj.get(e.target)?.push(e.source);
  }

  const validSeeds = [...new Set(seeds.filter((s) => nodeSet.has(s)))].sort();
  const seen = new Set<string>(validSeeds);
  let frontier = new Set<string>(validSeeds);
  const hops: string[][] = [];

  for (let h = 0; h < 3; h++) {
    const next = new Set<string>();
    for (const u of frontier) {
      for (const v of adj.get(u) ?? []) {
        if (!seen.has(v)) next.add(v);
      }
    }
    for (const v of next) seen.add(v);
    hops.push([...next].sort());
    frontier = next;
  }

  return {
    h1: hops[0] ?? [],
    h2: hops[1] ?? [],
    h3: hops[2] ?? [],
    totalImpacted: (hops[0]?.length ?? 0) + (hops[1]?.length ?? 0) + (hops[2]?.length ?? 0),
  };
}

export function runGraphifyAnalysis(targetPath: string): GraphifyAnalysisResult {
  verifyGraphifyPositiveControl();

  const absInput = Path.resolve(targetPath);
  const rootDir =
    Fs.existsSync(absInput) && Fs.statSync(absInput).isFile()
      ? Path.dirname(absInput)
      : absInput;

  const absFiles = walkSourceFiles(absInput);
  if (absFiles.length === 0) {
    throw new Error(
      `FASB_GRAPH_POSITIVE_ZERO: 0 source files (.ts/.js/.py) scanned under ${absInput}`
    );
  }

  const relFiles = absFiles.map((f) => Path.relative(rootDir, f).replace(/\\/g, "/"));
  const relSet = new Set(relFiles);

  const edges: SourceImportEdge[] = [];
  const fileContents: string[] = [];
  let symbolCount = 0;
  let hasRelativeImports = false;

  for (let i = 0; i < absFiles.length; i++) {
    const absPath = absFiles[i]!;
    const relPath = relFiles[i]!;
    const lang = detectLanguage(absPath);
    const content = Fs.readFileSync(absPath, "utf-8");
    fileContents.push(content);
    symbolCount += countSourceSymbols(content, lang);
    if (hasRelativeImportStatement(content, lang)) {
      hasRelativeImports = true;
    }
    edges.push(...parseFileImports(absPath, relPath, relSet, rootDir, lang, content));
  }

  const nodes = [...relSet].sort();
  if (nodes.length === 0) {
    throw new Error(`FASB_GRAPH_POSITIVE_ZERO: 0 nodes in Graphify graph for ${absInput}`);
  }
  if (symbolCount === 0) {
    throw new Error(
      `FASB_GRAPH_POSITIVE_ZERO: 0 symbols/declarations extracted across ${absFiles.length} file(s) in ${absInput}`
    );
  }
  if (hasRelativeImports && edges.length === 0) {
    throw new Error(
      `FASB_GRAPH_POSITIVE_ZERO: relative import statements present across ${absFiles.length} file(s) but 0 edges resolved for ${absInput}`
    );
  }

  const indegree = new Map<string, number>();
  for (const n of nodes) indegree.set(n, 0);
  for (const e of edges) {
    indegree.set(e.target, (indegree.get(e.target) ?? 0) + 1);
  }
  const entrypoints = nodes.filter((n) => (indegree.get(n) ?? 0) === 0);
  const effectiveEntries = entrypoints.length > 0 ? entrypoints : [nodes[0]!];

  const { communities, fileToCommunity } = computeConnectedCommunities(nodes, edges);

  const files: SourceFileEntry[] = absFiles.map((absPath, idx) => {
    const relPath = relFiles[idx]!;
    const content = fileContents[idx]!;
    const lineCount = content.split(/\r?\n/).length;
    const estimatedTokens = Math.max(1, Math.ceil(content.length / 4));
    return {
      relPath,
      absPath,
      language: detectLanguage(absPath),
      lineCount,
      estimatedTokens,
      community: fileToCommunity[relPath] ?? "comm-01-root",
    };
  });

  const dagEdges: DagEdge[] = edges.map((e) => ({
    source: e.source,
    target: e.target,
    kind: e.kind,
  }));
  const dag = new FcpDag(nodes, dagEdges, effectiveEntries);

  let cycleDetected = false;
  let cycleNodes: string[] = [];
  let cycleEdges: SourceImportEdge[] = [];
  let topologicalOrder: string[] = [];
  let orphanNodes: string[] = [];
  let blastSummary = { h1: 0, h2: 0, h3: 0, totalImpacted: 0 };

  try {
    topologicalOrder = dag.topologicalSort();
    const blast = dag.propagateBlast(effectiveEntries, 3);
    orphanNodes = [...blast.orphanNodes];
    blastSummary = {
      h1: blast.h1.length,
      h2: blast.h2.length,
      h3: blast.h3.length,
      totalImpacted: blast.totalImpacted,
    };
  } catch (err) {
    if (err instanceof FcpDagCycleError) {
      cycleDetected = true;
      cycleNodes = [...err.cycleNodes];
      const cycleSet = new Set(cycleNodes);
      cycleEdges = edges.filter((e) => cycleSet.has(e.source) && cycleSet.has(e.target));
      const bfs = bfsBlastHops(nodes, edges, cycleNodes.length > 0 ? cycleNodes : effectiveEntries);
      blastSummary = {
        h1: bfs.h1.length,
        h2: bfs.h2.length,
        h3: bfs.h3.length,
        totalImpacted: bfs.totalImpacted,
      };
      const reachable = new Set(dag.reachableFromEntrypoints());
      orphanNodes = nodes.filter((n) => !reachable.has(n));
    } else {
      throw err;
    }
  }

  return {
    targetDir: rootDir,
    filesScanned: files.length,
    files,
    nodes,
    edges,
    entrypoints: effectiveEntries,
    cycleDetected,
    cycleNodes,
    cycleEdges,
    topologicalOrder,
    communities,
    fileToCommunity,
    orphanNodes,
    blastSummary,
    symbolCount,
    positiveControlPassed: true,
    facDagCalls: 1,
  };
}
