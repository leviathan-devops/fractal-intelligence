/**
 * detectors/jesl_mpse_foundation_detectors.ts — FASB v2.1.0 Strictly Additive JESL + MPSE + YAML Foundation Detectors.
 *
 * Implements all 8 mechanical foundation detectors grounded in Brain-2 Ars Umbris (AU: JESL & AU: MPSE):
 *   1. YAML_FORBIDDEN
 *   2. JESL_TIER1_LLM_LEAK
 *   3. JESL_NON_JSON_OR_INVALID_WORKFLOW
 *   4. JESL_STUB_CAPABILITY_LIVE
 *   5. JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL
 *   6. JESL_UNHASHED_JOURNAL_OR_UNBOUND_CAP
 *   7. MPSE_PROSE_AS_MATH_OR_VACUOUS
 *   8. BINARY_NUL_IN_SOURCE
 *
 * Emits standard RawDetectedBug[] records that pass through DiskQuoteBracket ->
 * JeslOutputGateFirewall (Chokepoint 1..3) -> Stage-3 FCP DecisionMatrix with zero regressions.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import ts from "typescript";
import { hasYamlFrontmatter, isYamlPath, validateMpseCardPair } from "@fac/core";
import type { BlastHopsSummary } from "../contracts";
import type { RawDetectedBug } from "../disk_quote_bracket";
import { bfsBlastHops, type GraphifyAnalysisResult } from "../adapters/graphify";

function readNormalizedLines(absPath: string): string[] {
  return Fs.readFileSync(absPath, "utf-8").replace(/\r\n/g, "\n").split("\n");
}

function extractDiskSlice(lines: ReadonlyArray<string>, lineStart: number, lineEnd: number): string {
  const s = Math.max(1, lineStart);
  const e = Math.min(lines.length, Math.max(s, lineEnd));
  return lines.slice(s - 1, e).join("\n");
}

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".venv",
  "__pycache__",
  ".next",
  ".turbo",
  ".cache",
  ".arsumbris",
  ".pytest_cache",
]);

const TEXT_SOURCE_EXTS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".json",
  ".md",
  ".pine",
  ".sh",
]);

const TIER1_FORBIDDEN_NODE_TYPES = new Set([
  "prompt",
  "shadow-agent",
  "subagent-dispatch",
  "generation",
  "agent",
  "llm-call",
  "aether-eval",
]);

const KNOWN_GATEWAY_ANCHOR_KINDS = new Set([
  "stdout",
  "file_exists",
  "json_field",
  "git_clean",
  "http_200",
  "sqlite_query",
  "afmc_live",
  "numeric_threshold",
  "process_exit",
]);

const LIVE_CAP_EXPORT_NAMES = new Set([
  "ShellLive",
  "FsLive",
  "HttpLive",
  "ToolClientLive",
  "SubagentLive",
  "LlmLive",
  "JournalLive",
]);

const PLATFORM_YAML_FRONTMATTER_ALLOWLIST_RE =
  /(?:^|\/)(?:skill\/SKILL\.md|skills\/[^/]+\/SKILL\.md|plugins\/[^/]+\/(?:rules|agents)\/[^/]+\.md)$/i;

const MATH_OP_RE =
  /(?:=|<=|>=|<|>|\\le|\\ge|\\ne|\\neq|\\in|\\notin|\\implies|\\iff|\\land|\\lor|\\sum|\\prod|\\forall|\\exists|\\arg\\max|\\arg\\min|\\top|\\odot|\\subset|\\subseteq|\\emptyset|\\to|\\rightarrow|\\cdot|\+|-|\*|\/|\^)/;

const TAUTOLOGY_RE =
  /\b(?:([a-zA-Z])\s*=\s*\1|1\s*=\s*1|0\s*=\s*0|true\s*=\s*true|false\s*=\s*false)\b/i;

function isTestFilePath(relPath: string): boolean {
  return /(?:^|\/)(?:tests?|__tests__|spec)\/|(?:\.test\.|\.spec\.|_test\.py$|test_[^/]+\.py$)/i.test(
    relPath
  );
}

function blastForRelPath(
  relPath: string,
  graph: GraphifyAnalysisResult
): { readonly blastHops: BlastHopsSummary; readonly community: string } {
  const community = graph.fileToCommunity[relPath] ?? "comm-01-root";
  if (graph.nodes.includes(relPath)) {
    const hops = bfsBlastHops(graph.nodes, graph.edges, [relPath]);
    return {
      blastHops: { h1: hops.h1.length, h2: hops.h2.length, h3: hops.h3.length },
      community,
    };
  }
  return { blastHops: { h1: 0, h2: 0, h3: 0 }, community };
}

function walkRepoAllFiles(targetDir: string): string[] {
  const absRoot = Path.resolve(targetDir);
  if (!Fs.existsSync(absRoot)) return [];
  const stat = Fs.statSync(absRoot);
  if (stat.isFile()) return [absRoot];
  if (!stat.isDirectory()) return [];

  const out: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (depth > 8) return;
    let entries: Fs.Dirent[];
    try {
      entries = Fs.readdirSync(dir, { withFileTypes: true });
    } catch (readErr) {
      const code = (readErr as NodeJS.ErrnoException)?.code;
      if (code === "ENOENT" || code === "EACCES" || code === "ENOTDIR") return;
      throw readErr;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
        walk(Path.join(dir, entry.name), depth + 1);
      } else if (entry.isFile()) {
        out.push(Path.join(dir, entry.name));
      }
    }
  };
  walk(absRoot, 0);
  return out;
}

function firstNonEmptyLineSlice(absPath: string): { lineStart: number; quote: string } {
  const lines = readNormalizedLines(absPath);
  for (let i = 0; i < Math.min(lines.length, 20); i++) {
    if ((lines[i] ?? "").trim().length > 0) {
      return { lineStart: i + 1, quote: extractDiskSlice(lines, i + 1, i + 1) };
    }
  }
  return { lineStart: 1, quote: lines[0] ?? "" };
}

function checkWorkflowDagCycle(
  nodeIds: ReadonlySet<string>,
  edges: ReadonlyArray<{ from: string; to: string }>
): boolean {
  const indeg = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const id of nodeIds) {
    indeg.set(id, 0);
    adj.set(id, []);
  }
  for (const e of edges) {
    if (!nodeIds.has(e.from) || !nodeIds.has(e.to)) continue;
    adj.get(e.from)!.push(e.to);
    indeg.set(e.to, indeg.get(e.to)! + 1);
  }
  const q: string[] = [];
  for (const [id, d] of indeg.entries()) {
    if (d === 0) q.push(id);
  }
  let visited = 0;
  while (q.length > 0) {
    const cur = q.shift()!;
    visited++;
    for (const nxt of adj.get(cur) ?? []) {
      const nd = indeg.get(nxt)! - 1;
      indeg.set(nxt, nd);
      if (nd === 0) q.push(nxt);
    }
  }
  return visited < nodeIds.size;
}

function findLineOfPattern(lines: ReadonlyArray<string>, pattern: RegExp, fallbackLine = 1): number {
  for (let i = 0; i < lines.length; i++) {
    if (pattern.test(lines[i] ?? "")) return i + 1;
  }
  return fallbackLine;
}

function stripCommentsFromTs(lines: ReadonlyArray<string>): string[] {
  let inBlock = false;
  return lines.map((raw) => {
    let out = "";
    let i = 0;
    let quote: string | null = null;
    while (i < raw.length) {
      const ch = raw[i]!;
      const nxt = raw[i + 1] ?? "";
      if (inBlock) {
        if (ch === "*" && nxt === "/") {
          inBlock = false;
          i += 2;
        } else {
          i++;
        }
        continue;
      }
      if (quote) {
        out += ch;
        if (ch === "\\" && i + 1 < raw.length) {
          out += nxt;
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
        i++;
        continue;
      }
      if (ch === "/" && nxt === "/") break;
      if (ch === "/" && nxt === "*") {
        inBlock = true;
        i += 2;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
      }
      out += ch;
      i++;
    }
    return out;
  });
}

function extractConstBindingBody(code: string, ident: string): string | null {
  const re = new RegExp(`\\bconst\\s+${ident}\\b[^=]*=\\s*\\{`);
  const m = re.exec(code);
  if (!m) return null;
  let depth = 0;
  const start = m.index + m[0].length - 1;
  for (let i = start; i < code.length; i++) {
    const ch = code[i]!;
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return code.slice(start, i + 1);
      }
    }
  }
  return null;
}

const REAL_IO_CALL_NAMES = new Set([
  "spawn",
  "spawnSync",
  "exec",
  "execFile",
  "execSync",
  "fetch",
  "readFile",
  "readFileSync",
  "writeFile",
  "writeFileSync",
  "openSync",
  "unlink",
  "rename",
  "mkdir",
  "createHash",
]);

const REAL_IO_IDENTIFIERS = new Set(["Database", "ChildProcess", "opencode", "agy"]);
const REAL_IO_NS_PREFIXES = new Set(["Bun", "Fs", "Crypto"]);
const DUMMY_OBJECT_KEYS = new Set(["stdout", "status", "ok", "text"]);

function isDummyEffectSucceedArg(arg: ts.Expression): boolean {
  if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
    return arg.text.length === 0;
  }
  if (ts.isArrayLiteralExpression(arg)) {
    return arg.elements.length === 0;
  }
  if (ts.isObjectLiteralExpression(arg)) {
    if (arg.properties.length === 0) return true;
    return arg.properties.some((prop) => {
      if (!ts.isPropertyAssignment(prop)) return false;
      const keyName = ts.isIdentifier(prop.name)
        ? prop.name.text
        : ts.isStringLiteral(prop.name)
          ? prop.name.text
          : "";
      return DUMMY_OBJECT_KEYS.has(keyName);
    });
  }
  return false;
}

function isDummyConstantServiceBody(body: string): boolean {
  const sf = ts.createSourceFile(
    "service_body.ts",
    `const __service = ${body};`,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TS,
  );
  let hasRealIo = false;
  let hasDummyReturn = false;

  const visit = (node: ts.Node): void => {
    if (hasRealIo) return;

    if (ts.isCallExpression(node)) {
      const expr = node.expression;
      if (ts.isIdentifier(expr) && REAL_IO_CALL_NAMES.has(expr.text)) {
        hasRealIo = true;
        return;
      }
      if (ts.isPropertyAccessExpression(expr)) {
        const member = expr.name.text;
        if (REAL_IO_CALL_NAMES.has(member)) {
          hasRealIo = true;
          return;
        }
        if (
          ts.isIdentifier(expr.expression) &&
          expr.expression.text === "Effect" &&
          (member === "tryPromise" || member === "async")
        ) {
          hasRealIo = true;
          return;
        }
        if (
          ts.isIdentifier(expr.expression) &&
          expr.expression.text === "Effect" &&
          member === "succeed" &&
          node.arguments.length >= 1 &&
          isDummyEffectSucceedArg(node.arguments[0]!)
        ) {
          hasDummyReturn = true;
        }
      }
    }

    if (ts.isPropertyAccessExpression(node)) {
      if (ts.isIdentifier(node.expression)) {
        const obj = node.expression.text;
        if (REAL_IO_NS_PREFIXES.has(obj)) {
          hasRealIo = true;
          return;
        }
        if (obj === "process" && node.name.text === "env") {
          hasRealIo = true;
          return;
        }
        if (obj === "Effect" && node.name.text === "void") {
          hasDummyReturn = true;
        }
      }
    }

    if (ts.isIdentifier(node) && REAL_IO_IDENTIFIERS.has(node.text)) {
      hasRealIo = true;
      return;
    }

    if (
      (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) &&
      (node.text === "opencode" || node.text === "agy")
    ) {
      hasRealIo = true;
      return;
    }

    ts.forEachChild(node, visit);
  };

  visit(sf);
  return !hasRealIo && hasDummyReturn;
}

function scanMpseMarkdownFile(params: {
  readonly absPath: string;
  readonly relPath: string;
  readonly graph: GraphifyAnalysisResult;
  readonly bugs: RawDetectedBug[];
}): void {
  const { absPath, relPath, graph, bugs } = params;
  const content = Fs.readFileSync(absPath, "utf-8");
  const lines = readNormalizedLines(absPath);
  const { blastHops, community } = blastForRelPath(relPath, graph);

  // 1. Check unbalanced $$ delimiters outside fenced code blocks
  let inFence = false;
  let openDisplayLine: number | null = null;
  const displayBlocks: Array<{ startLine: number; endLine: number; body: string }> = [];
  let acc: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = (lines[i] ?? "").trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const singleLine = trimmed.match(/^\$\$(.+)\$\$$/);
    if (singleLine && openDisplayLine === null) {
      displayBlocks.push({ startLine: i + 1, endLine: i + 1, body: singleLine[1]!.trim() });
      continue;
    }
    if (trimmed === "$$" || trimmed.startsWith("$$")) {
      if (openDisplayLine === null) {
        openDisplayLine = i + 1;
        acc = [];
        const rest = trimmed.slice(2).trim();
        if (rest) acc.push(rest);
      } else {
        const before = trimmed.replace(/\$\$$/, "").trim();
        if (before) acc.push(before);
        displayBlocks.push({ startLine: openDisplayLine, endLine: i + 1, body: acc.join(" ").trim() });
        openDisplayLine = null;
        acc = [];
      }
      continue;
    }
    if (openDisplayLine !== null) {
      acc.push(trimmed);
    }
  }

  if (openDisplayLine !== null) {
    bugs.push({
      severity: "HIGH",
      category: "MPSE_PROSE_AS_MATH_OR_VACUOUS",
      hardVetoCode: "REPORT_GATE_FAIL",
      filePath: absPath,
      relPath,
      lineStart: openDisplayLine,
      lineEnd: openDisplayLine,
      symbol: Path.basename(relPath),
      verbatimDiskQuote: extractDiskSlice(lines, openDisplayLine, openDisplayLine),
      boundAxioms: ["FAC-AX-08"],
      cotImpulseRoot:
        "Unbalanced $$ math delimiter corrupts MPSE equation extraction (AU: MPSE KB-MPSE-02).",
      mpseViolationEq: "\\text{Count}(\\$\\$) \\bmod 2 = 0",
      mpseObservedState: `${relPath}:${openDisplayLine} opens $$ display math block without a closing $$.`,
      mpseTargetFixInvariant: "Close every $$ display math block cleanly and validate via validateMpseCardPair.",
      aetherNotes: `MPSE card ${relPath}:${openDisplayLine} contains an unclosed $$ delimiter, breaking deterministic LaTeX/MPSE equation extraction and falsifiability checks.`,
      triageLane: "RED_FLAG",
      violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
      ripwireCallers: [],
      blastHops,
      graphifyCommunity: community,
    });
  }

  for (const blk of displayBlocks) {
    const isTautology = TAUTOLOGY_RE.test(blk.body);
    const words = blk.body
      .replace(/\\[a-zA-Z]+/g, " ")
      .split(/\s+/)
      .filter((w) => /^[A-Za-z]{3,}$/.test(w));
    const isProseAsMath = words.length >= 5 && !MATH_OP_RE.test(blk.body);

    if (isTautology || isProseAsMath) {
      bugs.push({
        severity: "HIGH",
        category: "MPSE_PROSE_AS_MATH_OR_VACUOUS",
        hardVetoCode: "REPORT_GATE_FAIL",
        filePath: absPath,
        relPath,
        lineStart: blk.startLine,
        lineEnd: blk.endLine,
        symbol: Path.basename(relPath),
        verbatimDiskQuote: extractDiskSlice(lines, blk.startLine, blk.endLine),
        boundAxioms: ["FAC-AX-08", "FAC-AX-09"],
        cotImpulseRoot: isTautology
          ? "Vacuous mathematical tautology (e.g. x = x, 1 = 1) masquerades as a falsifiable MPSE invariant (AU: MPSE MPSE-MATH-WINS)."
          : "Natural-language prose stuffed inside $$...$$ delimiters without mathematical operators violates AU: MPSE MPSE-MATH-WINS (H(S_math) > 0).",
        mpseViolationEq: "H(S_{\\text{math}}) > 0 \\land \\text{Operators}(E) \\neq \\emptyset",
        mpseObservedState: `${relPath}:${blk.startLine}-${blk.endLine} contains ${isTautology ? "a vacuous tautology" : "prose-as-math without formal operators"} inside $$...$$.`,
        mpseTargetFixInvariant:
          "Replace vacuous or prose math blocks with falsifiable mathematical invariants using explicit operators, domains, and bounds.",
        aetherNotes: `MPSE card ${relPath}:${blk.startLine}-${blk.endLine} violates AU: MPSE MPSE-MATH-WINS by placing ${isTautology ? "a vacuous tautology" : "plain prose with zero mathematical operators"} inside $$...$$ delimiters. Replace with a concrete falsifiable equation bound to an executable gate.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
        ripwireCallers: [],
        blastHops,
        graphifyCommunity: community,
      });
    }
  }

  // 2. If a Mode-A MPSE card has a companion .json, run validateMpseCardPair (skipping non-YAML errors only if not Mode-A)
  const companionJson = absPath.replace(/\.md$/i, ".json");
  if (Fs.existsSync(companionJson)) {
    try {
      const meta = JSON.parse(Fs.readFileSync(companionJson, "utf-8")) as Record<string, unknown>;
      const check = validateMpseCardPair(content, meta, absPath);
      if (!check.passed) {
        const firstLine = firstNonEmptyLineSlice(absPath);
        bugs.push({
          severity: "HIGH",
          category: "MPSE_PROSE_AS_MATH_OR_VACUOUS",
          hardVetoCode: "REPORT_GATE_FAIL",
          filePath: absPath,
          relPath,
          lineStart: firstLine.lineStart,
          lineEnd: firstLine.lineStart,
          symbol: Path.basename(relPath),
          verbatimDiskQuote: firstLine.quote,
          boundAxioms: ["FAC-AX-08"],
          cotImpulseRoot: `Mode-A MPSE card pair failed validateMpseCardPair: ${check.errors.join("; ")}`,
          mpseViolationEq: "G0 \\land G1 \\land G2 \\land G3 \\land G4 \\land G5 = \\text{true}",
          mpseObservedState: `${relPath} failed FAC validateMpseCardPair: ${check.errors.join("; ")}`,
          mpseTargetFixInvariant:
            "Satisfy all Mode-A MPSE pair gates (pure JSON companion, 80-350 lines, >=1 equation, <=76-col Unicode schematic, counterexample + gate).",
          aetherNotes: `Mode-A MPSE card pair ${relPath} failed FAC validateMpseCardPair (${check.errors.join("; ")}). Repair the card and its companion JSON so G0..G5 pass deterministically.`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
      }
    } catch {
      const firstLine = firstNonEmptyLineSlice(companionJson);
      bugs.push({
        severity: "CRITICAL",
        category: "JESL_NON_JSON_OR_INVALID_WORKFLOW",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: companionJson,
        relPath: relPath.replace(/\.md$/i, ".json"),
        lineStart: firstLine.lineStart,
        lineEnd: firstLine.lineStart,
        symbol: Path.basename(companionJson),
        verbatimDiskQuote: firstLine.quote,
        boundAxioms: ["FAC-AX-08"],
        cotImpulseRoot: "Companion MPSE metadata JSON is malformed and fails RFC 8259 JSON.parse.",
        mpseViolationEq: "\\text{JsonParse}(\\text{companion}) \\neq \\bot",
        mpseObservedState: `Companion metadata file ${relPath.replace(/\.md$/i, ".json")} failed JSON.parse.`,
        mpseTargetFixInvariant: "Write strictly valid RFC 8259 JSON for the companion MPSE metadata contract.",
        aetherNotes: `Companion MPSE metadata file ${relPath.replace(/\.md$/i, ".json")} failed RFC 8259 JSON.parse and cannot be consumed deterministically by FAC or JESL kernels.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
        ripwireCallers: [],
        blastHops,
        graphifyCommunity: community,
      });
    }
  }
}

/**
 * Scan the entire audited target directory for all 8 JESL + MPSE + YAML + NUL foundation defects.
 * Strictly additive: never modifies or weakens existing FAC structural detectors.
 */
export function scanRepoForJeslMpseFoundationBugs(params: {
  readonly targetDir: string;
  readonly graph: GraphifyAnalysisResult;
}): RawDetectedBug[] {
  const { targetDir, graph } = params;
  const absRoot = Path.resolve(targetDir);
  const allFiles = walkRepoAllFiles(absRoot);
  const bugs: RawDetectedBug[] = [];

  for (const absPath of allFiles) {
    const relPath =
      Fs.statSync(absRoot).isFile()
        ? Path.basename(absPath)
        : Path.relative(absRoot, absPath).replace(/\\/g, "/");
    const lowerRel = relPath.toLowerCase();
    const ext = Path.extname(lowerRel);
    const isTest = isTestFilePath(relPath);
    const { blastHops, community } = blastForRelPath(relPath, graph);

    // Detector F2: BINARY_NUL_IN_SOURCE (check raw bytes before UTF-8 parsing!)
    if (TEXT_SOURCE_EXTS.has(ext)) {
      const rawBuf = Fs.readFileSync(absPath);
      const nulIdx = rawBuf.indexOf(0x00);
      if (nulIdx >= 0) {
        let nulCount = 0;
        for (let i = nulIdx; i < rawBuf.length; i++) {
          if (rawBuf[i] === 0x00) nulCount++;
        }
        let lineNo = 1;
        for (let i = 0; i < nulIdx; i++) {
          if (rawBuf[i] === 0x0a) lineNo++;
        }
        const lines = readNormalizedLines(absPath);
        const exactLineQuote = extractDiskSlice(lines, lineNo, lineNo);

        bugs.push({
          severity: "CRITICAL",
          category: "BINARY_NUL_IN_SOURCE",
          hardVetoCode: "SCHEMA_MISMATCH",
          filePath: absPath,
          relPath,
          lineStart: lineNo,
          lineEnd: lineNo,
          symbol: Path.basename(relPath),
          verbatimDiskQuote: exactLineQuote,
          boundAxioms: ["FAC-AX-08", "FAC-AX-09"],
          cotImpulseRoot:
            "Literal 0x00 NUL byte embedded in text source causes ripgrep (rg) and downstream scanners to treat the file as binary and silently skip auditing it.",
          mpseViolationEq: "\\forall\\, b \\in \\text{Bytes}(\\text{src}):\\; b \\neq \\text{0x00}",
          mpseObservedState: `${relPath}:${lineNo} contains ${nulCount} literal 0x00 NUL byte(s) (first offset=${nulIdx}), blinding rg text indexing.`,
          mpseTargetFixInvariant:
            "Remove all literal 0x00 NUL bytes from text source files so UTF-8 disk scanners and ripgrep never skip them.",
          aetherNotes: `Source file ${relPath}:${lineNo} contains ${nulCount} literal 0x00 NUL byte(s) starting at byte offset ${nulIdx}. Ripgrep treats NUL-containing files as binary and skips them silently, blinding structural and semantic audits.`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08", "FAC-AX-09"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
      }
    }

    // Detector F1: YAML_FORBIDDEN (any .yaml/.yml file, any .jesl.md hybrid, or YAML frontmatter in non-platform .md)
    if (isYamlPath(absPath)) {
      const first = firstNonEmptyLineSlice(absPath);
      bugs.push({
        severity: "CRITICAL",
        category: "YAML_FORBIDDEN",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: absPath,
        relPath,
        lineStart: first.lineStart,
        lineEnd: first.lineStart,
        symbol: Path.basename(relPath),
        verbatimDiskQuote: first.quote.length > 0 ? first.quote : undefined,
        boundAxioms: ["FAC-AX-08"],
        cotImpulseRoot:
          "Global YAML_FORBIDDEN violation: agent-authored .yaml/.yml files are permanently banned; emit pure RFC 8259 .json or pure .md.",
        mpseViolationEq: "\\text{Ext}(f) \\notin \\{\\text{.yaml}, \\text{.yml}\\} \\land \\text{YamlFrontmatter}(f) = \\emptyset",
        mpseObservedState: `Forbidden YAML file ${relPath} exists in audited repository (YAML_FORBIDDEN).`,
        mpseTargetFixInvariant:
          "Delete the .yaml/.yml file and replace with pure RFC 8259 .json (machine contract) or pure .md (human report).",
        aetherNotes: `Forbidden YAML file ${relPath} violates the global YAML_FORBIDDEN law (JESL-LAW-01). Replace with pure RFC 8259 JSON for structured configuration/contracts or pure Markdown for documentation.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
        ripwireCallers: [],
        blastHops,
        graphifyCommunity: community,
      });
      continue;
    }

    if (lowerRel.endsWith(".jesl.md")) {
      const first = firstNonEmptyLineSlice(absPath);
      bugs.push({
        severity: "CRITICAL",
        category: "JESL_NON_JSON_OR_INVALID_WORKFLOW",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: absPath,
        relPath,
        lineStart: first.lineStart,
        lineEnd: first.lineStart,
        symbol: Path.basename(relPath),
        verbatimDiskQuote: first.quote.length > 0 ? first.quote : undefined,
        boundAxioms: ["FAC-AX-08"],
        cotImpulseRoot:
          "Hybrid .jesl.md file mashes YAML/Markdown together and fails RFC 8259 JSON.parse in jesl-v3-kernel (AU: JESL packets-two-languages).",
        mpseViolationEq: "\\text{Ext}(\\text{JESL}) = \\text{.jesl.json} \\land \\text{JsonParse}(\\text{JESL}) \\neq \\bot",
        mpseObservedState: `Forbidden .jesl.md hybrid file found at ${relPath}.`,
        mpseTargetFixInvariant:
          "Split into a lean pure-JSON .jesl.json machine contract plus a companion pure-Markdown .md report with zero YAML.",
        aetherNotes: `Hybrid file ${relPath} violates AU: JESL packets-two-languages and YAML_FORBIDDEN because JESL cards must be pure RFC 8259 .jesl.json consumable with zero LLM inference, paired with a separate pure .md human view.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
        ripwireCallers: [],
        blastHops,
        graphifyCommunity: community,
      });
      continue;
    }

    if (ext === ".md") {
      const mdContent = Fs.readFileSync(absPath, "utf-8");
      const isPlatformAllowed = PLATFORM_YAML_FRONTMATTER_ALLOWLIST_RE.test(relPath);
      if (!isPlatformAllowed && !isTest && hasYamlFrontmatter(mdContent)) {
        const lines = readNormalizedLines(absPath);
        const endFm = Math.min(lines.length, 4);
        bugs.push({
          severity: "CRITICAL",
          category: "YAML_FORBIDDEN",
          hardVetoCode: "SCHEMA_MISMATCH",
          filePath: absPath,
          relPath,
          lineStart: 1,
          lineEnd: endFm,
          symbol: Path.basename(relPath),
          verbatimDiskQuote: extractDiskSlice(lines, 1, endFm),
          boundAxioms: ["FAC-AX-08"],
          cotImpulseRoot:
            "Markdown file begins with --- YAML frontmatter in violation of global YAML_FORBIDDEN law.",
          mpseViolationEq: "\\text{YamlFrontmatter}(f) = \\text{false}",
          mpseObservedState: `${relPath}:1-${endFm} embeds YAML frontmatter instead of a pure .json + .md pair.`,
          mpseTargetFixInvariant:
            "Remove YAML frontmatter and store machine metadata in a pure RFC 8259 .json sidecar alongside pure Markdown.",
          aetherNotes: `Markdown file ${relPath} starts with banned YAML frontmatter (YAML_FORBIDDEN). Strip the --- YAML header and place machine-indexed metadata in a companion pure .json file.`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
      }

      // Detector F8: MPSE_PROSE_AS_MATH_OR_VACUOUS (Mode-A MPSE cards)
      const base = Path.basename(relPath);
      if (!isTest && /^(?:BUILD-MPSE-|FAC-AX-|MPSE-)/i.test(base)) {
        scanMpseMarkdownFile({ absPath, relPath, graph, bugs });
      }
      continue;
    }

    // Detectors F3 & F4: JESL_NON_JSON_OR_INVALID_WORKFLOW + JESL_TIER1_LLM_LEAK (JSON workflow cards)
    if (ext === ".json" && !isTest) {
      const isJeslJson = lowerRel.endsWith(".jesl.json");
      const rawJson = Fs.readFileSync(absPath, "utf-8");
      if (!isJeslJson && !rawJson.includes("trident-workflow-v1")) {
        continue;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch (e) {
        const first = firstNonEmptyLineSlice(absPath);
        bugs.push({
          severity: "CRITICAL",
          category: "JESL_NON_JSON_OR_INVALID_WORKFLOW",
          hardVetoCode: "SCHEMA_MISMATCH",
          filePath: absPath,
          relPath,
          lineStart: first.lineStart,
          lineEnd: first.lineStart,
          symbol: Path.basename(relPath),
          verbatimDiskQuote: first.quote,
          boundAxioms: ["FAC-AX-08"],
          cotImpulseRoot: `Malformed JESL JSON fails RFC 8259 JSON.parse (${e instanceof Error ? e.message : String(e)}).`,
          mpseViolationEq: "\\text{JsonParse}(\\text{JESL}) \\neq \\bot",
          mpseObservedState: `${relPath} failed JSON.parse.`,
          mpseTargetFixInvariant: "Repair JSON syntax so jesl-v3-kernel validate accepts the card deterministically.",
          aetherNotes: `JESL card ${relPath} is invalid JSON and fails RFC 8259 parsing (${e instanceof Error ? e.message : String(e)}), breaking deterministic zero-LLM execution.`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
        continue;
      }

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
      const rootObj = parsed as Record<string, unknown>;
      const wfObj =
        rootObj["$schema"] === "trident-workflow-v1"
          ? rootObj
          : rootObj["jesl_verify_card"] &&
              typeof rootObj["jesl_verify_card"] === "object" &&
              !Array.isArray(rootObj["jesl_verify_card"])
            ? (rootObj["jesl_verify_card"] as Record<string, unknown>)
            : null;
      if (!wfObj) continue;

      const lines = readNormalizedLines(absPath);
      const wfSchema = wfObj["$schema"];
      const meta =
        wfObj["meta"] && typeof wfObj["meta"] === "object" && !Array.isArray(wfObj["meta"])
          ? (wfObj["meta"] as Record<string, unknown>)
          : null;
      const nodes = Array.isArray(wfObj["nodes"]) ? wfObj["nodes"] : null;
      const edges = Array.isArray(wfObj["edges"]) ? wfObj["edges"] : null;

      const structuralErrors: string[] = [];
      if (wfSchema !== "trident-workflow-v1") {
        structuralErrors.push(`$schema must be "trident-workflow-v1"`);
      }
      if (!meta || typeof meta["name"] !== "string" || !meta["name"].trim()) {
        structuralErrors.push("meta.name missing");
      }
      const tier = typeof meta?.["tier"] === "number" ? meta["tier"] : null;
      if (tier !== 1 && tier !== 2 && tier !== 3) {
        structuralErrors.push(`meta.tier invalid (${String(meta?.["tier"])})`);
      }

      const nodeIds = new Set<string>();
      const validEdges: Array<{ from: string; to: string }> = [];

      if (!nodes || nodes.length === 0) {
        structuralErrors.push("nodes[] missing or empty");
      } else {
        for (const n of nodes) {
          if (!n || typeof n !== "object" || Array.isArray(n)) {
            structuralErrors.push("non-object entry in nodes[]");
            continue;
          }
          const rec = n as Record<string, unknown>;
          const id = typeof rec["id"] === "string" ? rec["id"].trim() : "";
          const nType = typeof rec["type"] === "string" ? rec["type"].trim() : "";
          const legacyKind = typeof rec["kind"] === "string" ? rec["kind"].trim() : "";
          const effType = nType || legacyKind;
          if (!id) structuralErrors.push("node missing id");
          else nodeIds.add(id);
          if (!nType) {
            structuralErrors.push(
              `node '${id || "?"}' missing required 'type' field${legacyKind ? ` (used legacy 'kind'='${legacyKind}')` : ""}`
            );
          }

          // Check GatewayAnchorSpec kind if config.anchor exists
          const cfg =
            rec["config"] && typeof rec["config"] === "object" && !Array.isArray(rec["config"])
              ? (rec["config"] as Record<string, unknown>)
              : null;
          const anchor =
            cfg?.["anchor"] && typeof cfg["anchor"] === "object" && !Array.isArray(cfg["anchor"])
              ? (cfg["anchor"] as Record<string, unknown>)
              : null;
          if (anchor && typeof anchor["kind"] === "string" && !KNOWN_GATEWAY_ANCHOR_KINDS.has(anchor["kind"])) {
            structuralErrors.push(`unknown GatewayAnchorSpec kind '${anchor["kind"]}' on node '${id}'`);
          }

          // Detector F4: JESL_TIER1_LLM_LEAK (tier=1 generative node OR tier=2 generative node missing bracket)
          if (tier === 1 && TIER1_FORBIDDEN_NODE_TYPES.has(effType)) {
            const ln = findLineOfPattern(lines, new RegExp(`"${effType.replace(/[-/]/g, "\\$&")}"`), 1);
            bugs.push({
              severity: "CRITICAL",
              category: "JESL_TIER1_LLM_LEAK",
              hardVetoCode: "SCHEMA_MISMATCH",
              filePath: absPath,
              relPath,
              lineStart: ln,
              lineEnd: ln,
              symbol: id || effType,
              verbatimDiskQuote: extractDiskSlice(lines, ln, ln),
              boundAxioms: ["FAC-AX-06", "FAC-AX-08"],
              cotImpulseRoot: `AU: JESL D-11 / token-03 violation: tier-1 deterministic workflow embeds generative/LLM node '${effType}'.`,
              mpseViolationEq:
                "\\text{meta.tier} = 1 \\implies \\forall\\, n \\in \\text{nodes}:\\; n.\\text{type} \\notin \\mathcal{T}_{\\text{LLM}}",
              mpseObservedState: `${relPath}:${ln} declares meta.tier=1 yet node '${id}' uses generative type '${effType}'.`,
              mpseTargetFixInvariant:
                "Remove all LLM/prompt/agent nodes from tier-1 workflows (or promote to tier=2 with a valid bracket contract).",
              aetherNotes: `JESL workflow ${relPath}:${ln} declares meta.tier=1 (zero-LLM deterministic kernel) yet includes generative node '${id}' (type='${effType}'), violating AU: JESL D-11.`,
              triageLane: "RED_FLAG",
              violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-06", "FAC-AX-08"],
              ripwireCallers: [],
              blastHops,
              graphifyCommunity: community,
            });
          } else if (tier === 2 && TIER1_FORBIDDEN_NODE_TYPES.has(effType)) {
            const bracket =
              cfg?.["bracket"] && typeof cfg["bracket"] === "object" && !Array.isArray(cfg["bracket"])
                ? (cfg["bracket"] as Record<string, unknown>)
                : null;
            const repair =
              bracket?.["repair"] && typeof bracket["repair"] === "object" && !Array.isArray(bracket["repair"])
                ? (bracket["repair"] as Record<string, unknown>)
                : null;
            const maxRepair = typeof repair?.["max"] === "number" ? repair["max"] : Infinity;
            const confFloor =
              typeof bracket?.["confidenceFloor"] === "number" ? bracket["confidenceFloor"] : 0;
            const bracketValid =
              bracket !== null &&
              typeof bracket["contract"] === "string" &&
              bracket["contract"].trim().length > 0 &&
              maxRepair <= 2 &&
              confFloor >= 0.55;
            if (!bracketValid) {
              const ln = findLineOfPattern(lines, new RegExp(`"${effType.replace(/[-/]/g, "\\$&")}"`), 1);
              bugs.push({
                severity: "CRITICAL",
                category: "JESL_TIER1_LLM_LEAK",
                hardVetoCode: "SCHEMA_MISMATCH",
                filePath: absPath,
                relPath,
                lineStart: ln,
                lineEnd: ln,
                symbol: id || effType,
                verbatimDiskQuote: extractDiskSlice(lines, ln, ln),
                boundAxioms: ["FAC-AX-06", "FAC-AX-08"],
                cotImpulseRoot: `AU: JESL D-11 violation: tier-2 generative node '${id}' ('${effType}') lacks bounded bracket (contract, repair.max<=2, confidenceFloor>=0.55).`,
                mpseViolationEq:
                  "\\text{meta.tier} = 2 \\land n.\\text{type} \\in \\mathcal{T}_{\\text{LLM}} \\implies \\text{repair.max} \\le 2 \\land \\text{confidenceFloor} \\ge 0.55",
                mpseObservedState: `${relPath}:${ln} tier-2 generative node '${id}' is unbracketed or exceeds D-11 bounds.`,
                mpseTargetFixInvariant:
                  "Attach a valid config.bracket { contract, repair: { max <= 2 }, confidenceFloor >= 0.55 } to every tier-2 generative node.",
                aetherNotes: `Tier-2 JESL generative node '${id}' ('${effType}') at ${relPath}:${ln} violates AU: JESL D-11 because it lacks a bounded verification bracket (contract, repair.max <= 2, confidenceFloor >= 0.55).`,
                triageLane: "RED_FLAG",
                violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-06", "FAC-AX-08"],
                ripwireCallers: [],
                blastHops,
                graphifyCommunity: community,
              });
            }
          }
        }
      }

      if (edges) {
        for (const e of edges) {
          if (!e || typeof e !== "object" || Array.isArray(e)) continue;
          const rec = e as Record<string, unknown>;
          const from = typeof rec["from"] === "string" ? rec["from"] : "";
          const to = typeof rec["to"] === "string" ? rec["to"] : "";
          if (!from || !to || !nodeIds.has(from) || !nodeIds.has(to)) {
            structuralErrors.push(`dangling edge '${from}' -> '${to}'`);
          } else {
            validEdges.push({ from, to });
          }
        }
      }

      if (nodeIds.size > 0 && checkWorkflowDagCycle(nodeIds, validEdges)) {
        structuralErrors.push("workflow edges[] contain a cycle (breaks Kahn DAG acyclicity)");
      }

      if (structuralErrors.length > 0) {
        const first = firstNonEmptyLineSlice(absPath);
        bugs.push({
          severity: "CRITICAL",
          category: "JESL_NON_JSON_OR_INVALID_WORKFLOW",
          hardVetoCode: "SCHEMA_MISMATCH",
          filePath: absPath,
          relPath,
          lineStart: first.lineStart,
          lineEnd: first.lineStart,
          symbol: Path.basename(relPath),
          verbatimDiskQuote: first.quote,
          boundAxioms: ["FAC-AX-02", "FAC-AX-08"],
          cotImpulseRoot: `Invalid trident-workflow-v1 JESL contract: ${structuralErrors.join("; ")}`,
          mpseViolationEq:
            "\\text{ValidSchema}(W) \\land \\text{DanglingEdges}(W) = \\emptyset \\land \\text{Cycles}(W) = \\emptyset",
          mpseObservedState: `${relPath} failed JESL workflow validation: ${structuralErrors.join("; ")}`,
          mpseTargetFixInvariant:
            "Repair workflow schema ($schema='trident-workflow-v1', nodes[].type, valid GatewayAnchorSpec, acyclic non-dangling edges[]).",
          aetherNotes: `JESL workflow card ${relPath} fails structural validation (${structuralErrors.join("; ")}), preventing deterministic execution by jesl-v3-kernel.`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-02", "FAC-AX-08"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
      }
      continue;
    }

    // TS/JS Source-level JESL Kernel Foundation Detectors (F5, F6, F7 — production files only!)
    if (isTest || ![".ts", ".tsx", ".js", ".mjs", ".cjs"].includes(ext)) {
      continue;
    }

    const lines = readNormalizedLines(absPath);
    const codeLines = stripCommentsFromTs(lines);
    const codeOnly = codeLines.join("\n");

    // Detector F5: JESL_STUB_CAPABILITY_LIVE (AU: JESL D-10)
    for (let i = 0; i < codeLines.length; i++) {
      const codeLn = codeLines[i] ?? "";
      const mLive = codeLn.match(
        /^\s*export\s+const\s+([A-Za-z0-9_]+Live)\s*=\s*Layer\.succeed\s*\(\s*([A-Za-z0-9_]+)\s*,\s*([^)]+)\)/
      );
      if (!mLive) continue;
      const exportName = mLive[1]!;
      const implExpr = mLive[3]!.trim();
      if (!LIVE_CAP_EXPORT_NAMES.has(exportName)) continue;

      let implBody = implExpr;
      const identMatch = implExpr.match(/^([A-Za-z_$][A-Za-z0-9_$]*)(?:\s+as\s+\w+)?$/);
      if (identMatch?.[1]) {
        const resolved = extractConstBindingBody(codeOnly, identMatch[1]);
        if (resolved) implBody = resolved;
      }

      if (isDummyConstantServiceBody(implBody)) {
        bugs.push({
          severity: "CRITICAL",
          category: "JESL_STUB_CAPABILITY_LIVE",
          hardVetoCode: "SELF_MIRROR_THEATER",
          filePath: absPath,
          relPath,
          lineStart: i + 1,
          lineEnd: i + 1,
          symbol: exportName,
          verbatimDiskQuote: extractDiskSlice(lines, i + 1, i + 1),
          boundAxioms: ["FAC-AX-07", "FAC-AX-09"],
          cotImpulseRoot: `AU: JESL D-10 violation: production '${exportName}' Layer binds a dummy/no-op implementation returning hardcoded constants instead of live I/O.`,
          mpseViolationEq: "\\text{LiveCap}(L) \\implies I_{\\text{live}}(L) > 0 \\land \\text{MockDepth}(L) = 0",
          mpseObservedState: `${relPath}:${i + 1} exports '${exportName}' via Layer.succeed using a hardcoded dummy service (${implExpr}).`,
          mpseTargetFixInvariant:
            "Wire live runtime execution (real subprocess/fs/http/llm/journal I/O) into *Live layers and isolate dummy mocks strictly to test helpers (*Test).",
          aetherNotes: `Production capability layer '${exportName}' at ${relPath}:${i + 1} binds '${implExpr}', whose implementation returns hardcoded dummy constants with zero real I/O. Any workflow executed under '${exportName}' silently manufactures passing receipts without touching live runtime state (AU: JESL D-10).`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-07", "FAC-AX-09"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
      }
    }

    // Detector F6: JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL (AU: JESL F023 & jesl-channel-physics-kcl)
    for (let i = 0; i < codeLines.length; i++) {
      const rawTrim = (lines[i] ?? "").trim();
      if (
        rawTrim.startsWith('"') ||
        rawTrim.startsWith("'") ||
        rawTrim.startsWith("`") ||
        /^(?:aetherNotes|cotImpulseRoot|mpseObservedState|mpseTargetFixInvariant|notes|description)\s*:/.test(
          rawTrim
        )
      ) {
        continue;
      }
      const codeLn = (codeLines[i] ?? "").replace(/`[^`]*`/g, '""');
      // Pattern A: channels.write(...) swallowed with Effect.catchAll(() => Effect.void)
      if (
        /channels(?:\?\.|\.)write\s*\(/.test(codeLn) &&
        /catchAll\s*\(\s*\([^)]*\)\s*=>\s*Effect\.(?:void|succeed\s*\()/.test(codeLn)
      ) {
        bugs.push({
          severity: "CRITICAL",
          category: "JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL",
          hardVetoCode: "EXERCISED_EMPTY",
          filePath: absPath,
          relPath,
          lineStart: i + 1,
          lineEnd: i + 1,
          symbol: "channels.write",
          verbatimDiskQuote: extractDiskSlice(lines, i + 1, i + 1),
          boundAxioms: ["FAC-AX-01", "FAC-AX-09"],
          cotImpulseRoot:
            "AU: JESL F023 violation: channels.write() failure is silently swallowed via Effect.catchAll(() => Effect.void), hiding persistence loss.",
          mpseViolationEq:
            "\\text{WriteFail}(\\text{channel}) \\implies \\text{PropagateError} \\land \\text{SilentSwallow} = \\emptyset",
          mpseObservedState: `${relPath}:${i + 1} wraps channels.write(...) in Effect.catchAll(() => Effect.void).`,
          mpseTargetFixInvariant:
            "Propagate channel write failures explicitly through typed Effect error channels instead of swallowing them with Effect.void.",
          aetherNotes: `Line ${relPath}:${i + 1} wraps channels.write(...) in Effect.catchAll(() => Effect.void), violating AU: JESL F023. If channel persistence fails mid-workflow, downstream nodes read stale or missing state with zero error surfaced.`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-01", "FAC-AX-09"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
      }

      // Pattern B: synthetic `{ ok: 1 }` / `{ ok: true }` fallback infill masking missing upstream channel output
      if (
        /\boutputs\b/.test(codeLn) &&
        /\?\?\s*\{\s*ok\s*:\s*(?:1|true)\s*\}/.test(codeLn)
      ) {
        bugs.push({
          severity: "CRITICAL",
          category: "JESL_CHANNEL_SWALLOW_OR_ZERO_INFILL",
          hardVetoCode: "EXERCISED_EMPTY",
          filePath: absPath,
          relPath,
          lineStart: i + 1,
          lineEnd: i + 1,
          symbol: "channel_output_infill",
          verbatimDiskQuote: extractDiskSlice(lines, i + 1, i + 1),
          boundAxioms: ["FAC-AX-01", "FAC-AX-09"],
          cotImpulseRoot:
            "AU: JESL KCL violation: missing upstream node output is silently infilled with synthetic `{ ok: 1 }` instead of marking the channel absent or failing closed.",
          mpseViolationEq:
            "\\text{MissingOutput}(e.\\text{via}) \\implies \\mathcal{M}(e.\\text{via}) = 0 \\land \\text{SyntheticOkInfill} = \\emptyset",
          mpseObservedState: `${relPath}:${i + 1} infills missing channel output with synthetic \`{ ok: 1 }\` fallback.`,
          mpseTargetFixInvariant:
            "Preserve explicit absence (Option.none / ValidMask=false) or fail closed when a declared edge channel output is missing.",
          aetherNotes: `Line ${relPath}:${i + 1} substitutes a synthetic \`{ ok: 1 }\` object whenever an upstream node fails to emit its declared edge channel output, fabricating downstream channel data in violation of AU: JESL channel conservation (KCL) and FAC-AX-01.`,
          triageLane: "RED_FLAG",
          violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-01", "FAC-AX-09"],
          ripwireCallers: [],
          blastHops,
          graphifyCommunity: community,
        });
      }
    }

    // Detector F7: JESL_UNHASHED_JOURNAL_OR_UNBOUND_CAP (AU: JESL jesl-kernel-runtime / journal-truth-spine)
    const isJournalModule =
      /\bJournalRow\b|\bverifyChain\b/.test(codeOnly) && /\bprev\b/.test(codeOnly) && /\bself\b/.test(codeOnly);
    if (isJournalModule) {
      for (let i = 0; i < codeLines.length; i++) {
        const rawTrim = (lines[i] ?? "").trim();
        if (
          rawTrim.startsWith('"') ||
          rawTrim.startsWith("'") ||
          rawTrim.startsWith("`") ||
          /^(?:aetherNotes|cotImpulseRoot|mpseObservedState|mpseTargetFixInvariant|notes|description)\s*:/.test(
            rawTrim
          )
        ) {
          continue;
        }
        const codeLn = (codeLines[i] ?? "").replace(/`[^`]*`/g, '""');
        if (/\bif\s*\(\s*(?:k|key)\s*===\s*["']ts["']\s*\)\s*continue\b/.test(codeLn)) {
          bugs.push({
            severity: "HIGH",
            category: "JESL_UNHASHED_JOURNAL_OR_UNBOUND_CAP",
            hardVetoCode: "REPORT_GATE_FAIL",
            filePath: absPath,
            relPath,
            lineStart: i + 1,
            lineEnd: i + 1,
            symbol: "canonicalSerialize",
            verbatimDiskQuote: extractDiskSlice(lines, i + 1, i + 1),
            boundAxioms: ["FAC-AX-08", "FAC-AX-09"],
            cotImpulseRoot:
              "AU: JESL journal-truth-spine violation: hash-chain canonical preimage omits 'ts', allowing timestamp tampering without breaking chain verification.",
            mpseViolationEq:
              "\\text{self}_i = \\text{SHA256}(\\text{prev}_i \\parallel \\text{ts}_i \\parallel \\text{payload}_i)",
            mpseObservedState: `${relPath}:${i + 1} explicitly skips 'ts' from canonicalSerialize hash preimage.`,
            mpseTargetFixInvariant:
              "Include immutable 'ts' in the SHA-256 hash-chain preimage and use node:crypto SHA-256 rather than ad-hoc 32-bit FNV hashing.",
            aetherNotes: `Journal hash-chain serializer at ${relPath}:${i + 1} excludes the 'ts' timestamp field from canonical serialization (if (k === "ts") continue), allowing row timestamps to be altered without invalidating verifyChain().`,
            triageLane: "RED_FLAG",
            violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08", "FAC-AX-09"],
            ripwireCallers: [],
            blastHops,
            graphifyCommunity: community,
          });
        }
      }
    }
  }

  return bugs;
}
