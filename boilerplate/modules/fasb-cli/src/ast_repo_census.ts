/**
 * ast_repo_census.ts — 100% AST-Wide Production File Census for FASB v2.2.
 *
 * Uses `@fac/brain-core`'s real TypeScript Compiler API and batched Python `ast`
 * extractors across 100% of production `.ts/.tsx/.js/.mjs/.cjs/.py` files.
 * Zero 8-file preview cap and zero 15% blind sampling drop:
 *   `coveredFiles === totalProdFiles` (or fail closed with `AST_CENSUS_INCOMPLETE`).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import ts from "typescript";
import {
  SIBLING_CLONE_RATIO,
  auditHardCopiedFacPackages,
  computeAstJaccard,
  extractPythonAstBatch,
  extractTsAstCandidatesFromSource,
  type AstArchCandidate,
  type HardCopyHit,
  type SiblingCloneHit,
} from "@fac/brain-core";
import type { AstCensusReceiptSummary, AstFileProfile } from "./contracts";

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "__pycache__",
  ".pytest_cache",
  "dist",
  ".venv",
  "venv",
  "fixtures",
  "testing",
  "tests",
  "test",
  "visual",
  "docs",
  "build",
  "out",
  ".next",
  ".turbo",
  "data",
  "reports",
  "baseline",
  "graphify-out",
  "cache",
  "artifacts",
]);

const PROD_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py"]);

export interface AstRepoCensusResult {
  readonly targetDir: string;
  readonly totalProdFiles: number;
  readonly coveredFiles: number;
  readonly tsFiles: number;
  readonly pyFiles: number;
  readonly profiles: ReadonlyArray<AstFileProfile>;
  readonly candidates: ReadonlyArray<AstArchCandidate>;
  readonly siblingClones: ReadonlyArray<SiblingCloneHit>;
  readonly hardCopies: ReadonlyArray<HardCopyHit>;
  readonly hazardRelPaths: ReadonlySet<string>;
  readonly summary: AstCensusReceiptSummary;
}

function collectProdFiles(rootPath: string): string[] {
  const abs = Path.resolve(rootPath);
  if (!Fs.existsSync(abs)) {
    throw new Error(`AST_CENSUS_INCOMPLETE: target path does not exist: ${abs}`);
  }
  const st = Fs.statSync(abs);
  if (st.isFile()) {
    return PROD_EXTS.has(Path.extname(abs).toLowerCase()) ? [abs] : [];
  }

  const out: string[] = [];
  const walk = (dir: string): void => {
    const entries = Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      const full = Path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && PROD_EXTS.has(Path.extname(entry.name).toLowerCase())) {
        out.push(full);
      }
    }
  };
  walk(abs);
  return out;
}

function countTsBroadCatches(source: string, filename: string): number[] {
  const sf = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.ES2022,
    true,
    filename.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const sites: number[] = [];
  const blockThrowsOrLogs = (block: ts.Block): boolean => {
    let found = false;
    const scan = (n: ts.Node): void => {
      if (found) return;
      if (
        n !== block &&
        (ts.isFunctionLike(n) || ts.isClassLike(n) || ts.isCatchClause(n))
      ) {
        return;
      }
      if (ts.isThrowStatement(n)) {
        found = true;
        return;
      }
      if (ts.isCallExpression(n)) {
        const expr = n.expression.getText(sf);
        if (
          expr.includes("stderr.write") ||
          expr.includes("console.error") ||
          expr.includes("console.warn") ||
          expr.includes("Effect.fail")
        ) {
          found = true;
          return;
        }
      }
      ts.forEachChild(n, scan);
    };
    scan(block);
    return found;
  };
  const visit = (node: ts.Node): void => {
    if (ts.isCatchClause(node)) {
      if (node.block.statements.length === 0 || !blockThrowsOrLogs(node.block)) {
        sites.push(sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return sites;
}

function extractPythonBroadCatchMap(
  pyBatch: ReadonlyArray<{ readonly path: string; readonly source: string }>,
): Map<string, number[]> {
  const out = new Map<string, number[]>();
  if (pyBatch.length === 0) return out;
  const pyScript = [
    "import ast, json, sys",
    "items = json.loads(sys.stdin.read())",
    "LOG_METHODS = {'error', 'warning', 'warn', 'exception', 'critical', 'write'}",
    "LOG_RECEIVERS = {'logging', 'logger', 'log', 'stderr'}",
    "SCOPE_BOUNDARIES = (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda, ast.ClassDef, ast.ExceptHandler)",
    "def handler_throws_or_logs(handler):",
    "    stack = list(handler.body)",
    "    while stack:",
    "        sub = stack.pop()",
    "        if isinstance(sub, SCOPE_BOUNDARIES):",
    "            continue",
    "        if isinstance(sub, ast.Raise):",
    "            return True",
    "        if isinstance(sub, ast.Call):",
    "            fn = sub.func",
    "            if isinstance(fn, ast.Attribute) and fn.attr in LOG_METHODS:",
    "                recv = fn.value",
    "                if isinstance(recv, ast.Name) and recv.id in LOG_RECEIVERS:",
    "                    return True",
    "                if isinstance(recv, ast.Attribute) and recv.attr in LOG_RECEIVERS:",
    "                    return True",
    "            if isinstance(fn, ast.Name) and fn.id == 'print':",
    "                for kw in sub.keywords:",
    "                    if kw.arg == 'file':",
    "                        val = kw.value",
    "                        if (isinstance(val, ast.Name) and val.id == 'stderr') or (isinstance(val, ast.Attribute) and val.attr == 'stderr'):",
    "                            return True",
    "        stack.extend(ast.iter_child_nodes(sub))",
    "    return False",
    "res = {}",
    "for item in items:",
    "    lines = []",
    "    try:",
    "        tree = ast.parse(item['source'], filename=item['path'])",
    "    except SyntaxError as exc:",
    "        sys.stderr.write(f\"SyntaxError in {item['path']}:{exc.lineno}: {exc.msg}\\n\")",
    "        sys.exit(1)",
    "    for node in ast.walk(tree):",
    "        if isinstance(node, ast.ExceptHandler):",
    "            is_broad = node.type is None or (isinstance(node.type, ast.Name) and node.type.id in ('Exception', 'BaseException'))",
    "            if is_broad and not handler_throws_or_logs(node):",
    "                lines.append(int(node.lineno))",
    "    res[item['path']] = sorted(set(lines))",
    "sys.stdout.write(json.dumps(res))",
  ].join("\n");
  const proc = Bun.spawnSync(["python3", "-c", pyScript], {
    stdin: new TextEncoder().encode(JSON.stringify(pyBatch)),
    stdout: "pipe",
    stderr: "pipe",
  });
  if (proc.exitCode === 0) {
    const parsed = JSON.parse(new TextDecoder().decode(proc.stdout)) as Record<string, number[]>;
    for (const [k, v] of Object.entries(parsed)) {
      out.set(k, Array.isArray(v) ? v : []);
    }
  } else {
    const errText = new TextDecoder().decode(proc.stderr).trim();
    throw new Error(`AST_CENSUS_INCOMPLETE: Python broad-catch AST pass failed (exit ${proc.exitCode}): ${errText}`);
  }
  return out;
}

function groupLinesByKind(
  candidates: ReadonlyArray<AstArchCandidate>,
): {
  wallClockTimerSites: number[];
  syncSleepOrPollSites: number[];
  stdoutScrapeSites: number[];
  regexSemanticCandidates: number[];
} {
  const wallClockTimerSites: number[] = [];
  const syncSleepOrPollSites: number[] = [];
  const stdoutScrapeSites: number[] = [];
  const regexSemanticCandidates: number[] = [];
  for (const c of candidates) {
    if (c.kind === "wallclock_stream_timer") wallClockTimerSites.push(c.line);
    else if (c.kind === "sync_sleep_or_busy_poll") syncSleepOrPollSites.push(c.line);
    else if (c.kind === "stdout_or_xml_scrape") stdoutScrapeSites.push(c.line);
    else if (c.kind === "regex_as_intelligence") regexSemanticCandidates.push(c.line);
  }
  return {
    wallClockTimerSites,
    syncSleepOrPollSites,
    stdoutScrapeSites,
    regexSemanticCandidates,
  };
}

/**
 * Scan 100% of production `.ts/.tsx/.js/.mjs/.cjs/.py` files under `targetDir`.
 * Guarantees `coveredFiles === totalProdFiles` with zero preview truncation.
 */
export async function runAstRepoCensus(targetDir: string): Promise<AstRepoCensusResult> {
  const absRoot = Path.resolve(targetDir);
  if (!Fs.existsSync(absRoot)) {
    throw new Error(`AST_CENSUS_INCOMPLETE: target path does not exist: ${absRoot}`);
  }
  const baseDir = Fs.statSync(absRoot).isFile() ? Path.dirname(absRoot) : absRoot;
  const allFiles = collectProdFiles(absRoot);
  const profiles: AstFileProfile[] = [];
  const candidates: AstArchCandidate[] = [];
  const hazardRelPaths = new Set<string>();
  const pyBatch: Array<{ path: string; source: string; relPath: string; loc: number }> = [];
  const tokenProfiles: Record<string, Record<string, number>> = {};
  let tsFiles = 0;

  for (const absPath of allFiles) {
    const relPath = Path.relative(baseDir, absPath).replace(/\\/g, "/");
    const source = Fs.readFileSync(absPath, "utf-8");
    const loc = source.length === 0 ? 0 : source.split(/\r?\n/).length;

    if (absPath.toLowerCase().endsWith(".py")) {
      pyBatch.push({ path: absPath, source, relPath, loc });
    } else {
      tsFiles += 1;
      const extracted = extractTsAstCandidatesFromSource(source, absPath);
      tokenProfiles[absPath] = extracted.tokenProfile;
      const broadCatchSites = countTsBroadCatches(source, absPath);
      const grouped = groupLinesByKind(extracted.candidates);
      candidates.push(...extracted.candidates);
      if (extracted.candidates.length > 0 || broadCatchSites.length > 0) {
        hazardRelPaths.add(relPath);
      }
      profiles.push({
        relPath,
        language: "ts",
        loc,
        wallClockTimerSites: grouped.wallClockTimerSites,
        syncSleepOrPollSites: grouped.syncSleepOrPollSites,
        stdoutScrapeSites: grouped.stdoutScrapeSites,
        broadCatchSites,
        regexSemanticCandidates: grouped.regexSemanticCandidates,
      });
    }
  }

  let pyFiles = 0;
  if (pyBatch.length > 0) {
    const pyResults = await extractPythonAstBatch(
      pyBatch.map((b) => ({ path: b.path, source: b.source })),
    );
    const pyBroadCatches = extractPythonBroadCatchMap(
      pyBatch.map((b) => ({ path: b.path, source: b.source })),
    );
    const pyByPath = new Map(pyBatch.map((b) => [b.path, b]));
    for (const item of pyResults) {
      pyFiles += 1;
      tokenProfiles[item.path] = { ...item.profile };
      const meta = pyByPath.get(item.path);
      if (!meta) {
        throw new Error(
          `AST_CENSUS_INCOMPLETE: Python AST batch returned unexpected path ${item.path}`,
        );
      }
      const relPath = meta.relPath;
      const loc = meta.loc;
      const grouped = groupLinesByKind(item.candidates);
      const broadCatchSites = pyBroadCatches.get(item.path) ?? [];
      candidates.push(...item.candidates);
      if (item.candidates.length > 0 || broadCatchSites.length > 0) {
        hazardRelPaths.add(relPath);
      }
      profiles.push({
        relPath,
        language: "py",
        loc,
        wallClockTimerSites: grouped.wallClockTimerSites,
        syncSleepOrPollSites: grouped.syncSleepOrPollSites,
        stdoutScrapeSites: grouped.stdoutScrapeSites,
        broadCatchSites,
        regexSemanticCandidates: grouped.regexSemanticCandidates,
      });
    }
  }

  const totalProdFiles = allFiles.length;
  const coveredFiles = profiles.length;
  if (coveredFiles !== totalProdFiles) {
    throw new Error(
      `AST_CENSUS_INCOMPLETE: coveredFiles=${coveredFiles} != totalProdFiles=${totalProdFiles}`,
    );
  }

  const siblingClones: SiblingCloneHit[] = [];
  const profileFiles = Object.keys(tokenProfiles).sort();
  for (let i = 0; i < profileFiles.length; i++) {
    const fA = profileFiles[i]!;
    const pA = tokenProfiles[fA]!;
    const sizeA = Object.values(pA).reduce((s, v) => s + v, 0);
    if (sizeA < 150) continue;
    for (let j = i + 1; j < profileFiles.length; j++) {
      const fB = profileFiles[j]!;
      if (Path.extname(fA) !== Path.extname(fB)) continue;
      const pB = tokenProfiles[fB]!;
      const sizeB = Object.values(pB).reduce((s, v) => s + v, 0);
      if (sizeB < 150) continue;
      const ratio = computeAstJaccard(pA, pB);
      if (ratio >= SIBLING_CLONE_RATIO) {
        siblingClones.push({
          fileA: fA,
          fileB: fB,
          jaccard: Number(ratio.toFixed(4)),
        });
      }
    }
  }

  const hardCopies = auditHardCopiedFacPackages([baseDir]);
  const archHazardSites = candidates.length + hardCopies.length;
  const denom = Math.max(1, totalProdFiles);
  const archHazardDensity = Number(Math.min(1, archHazardSites / denom).toFixed(6));

  profiles.sort((a, b) => a.relPath.localeCompare(b.relPath));

  return {
    targetDir: absRoot,
    totalProdFiles,
    coveredFiles,
    tsFiles,
    pyFiles,
    profiles,
    candidates,
    siblingClones,
    hardCopies,
    hazardRelPaths,
    summary: {
      totalProdFiles,
      coveredFiles,
      tsFiles,
      pyFiles,
      candidatesCount: candidates.length,
      archHazardSites,
      archHazardDensity,
      hardCopiesCount: hardCopies.length,
    },
  };
}

/**
 * Format a compact 100%-coverage census digest for Stage-0 & Stage-2 prompts.
 * Every single production file is accounted for (zero silent 8-file truncation).
 */
export function formatAstCensusDigest(census: AstRepoCensusResult, maxRows = 160): string {
  const lines: string[] = [
    `AST_REPO_CENSUS: coveredFiles=${census.coveredFiles}/${census.totalProdFiles} (ts=${census.tsFiles}, py=${census.pyFiles}) candidates=${census.candidates.length} hardCopies=${census.hardCopies.length} hazardDensity=${census.summary.archHazardDensity.toFixed(4)}`,
  ];
  const hotspots = census.profiles.filter(
    (p) =>
      p.wallClockTimerSites.length > 0 ||
      p.syncSleepOrPollSites.length > 0 ||
      p.stdoutScrapeSites.length > 0 ||
      p.broadCatchSites.length > 0 ||
      p.regexSemanticCandidates.length > 0,
  );
  if (hotspots.length > 0) {
    lines.push("AST_HAZARD_HOTSPOTS:");
    for (const h of hotspots.slice(0, maxRows)) {
      const parts: string[] = [];
      if (h.wallClockTimerSites.length) parts.push(`timers=${h.wallClockTimerSites.join(",")}`);
      if (h.syncSleepOrPollSites.length) parts.push(`sleep=${h.syncSleepOrPollSites.join(",")}`);
      if (h.stdoutScrapeSites.length) parts.push(`scrape=${h.stdoutScrapeSites.join(",")}`);
      if (h.broadCatchSites.length) parts.push(`emptyCatch=${h.broadCatchSites.join(",")}`);
      if (h.regexSemanticCandidates.length) parts.push(`reCand=${h.regexSemanticCandidates.join(",")}`);
      lines.push(`- ${h.relPath} (${h.loc}L): ${parts.join(" ")}`);
    }
  } else {
    lines.push("AST_HAZARD_HOTSPOTS: none (0 structural hazard sites across 100% of files)");
  }
  if (census.hardCopies.length > 0) {
    lines.push("STALE_HARD_COPIES:");
    for (const hc of census.hardCopies) {
      lines.push(`- ${hc.packageName} @ ${hc.packagePath}`);
    }
  }
  return lines.join("\n");
}
