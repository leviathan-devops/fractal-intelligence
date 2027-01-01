/**
 * ast_arch_extractor.ts — Real TypeScript Compiler API & Batched Python `ast` Extractor.
 *
 * Extracts structural architecture candidates across 100% of `.ts/.tsx/.js/.mjs/.py`
 * source files with ZERO regex-as-intelligence (`FIC-AX-04`).
 * Also provides:
 *   - `computeAstJaccard` for cross-repo sibling clone detection (>0.75 ratio)
 *   - `auditHardCopiedFacPackages` for `node_modules/@fac/*` symlink parity
 *   - `auditTsAntiLobotomyAst` (real TS Compiler AST anti-lobotomy bridge for `fac-py/anti_lobotomy.py`)
 */

import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import ts from "typescript";

export const SIBLING_CLONE_RATIO = 0.75;

export type AstCandidateKind =
  | "wallclock_stream_timer"
  | "sync_sleep_or_busy_poll"
  | "stdout_or_xml_scrape"
  | "regex_as_intelligence";

export interface AstArchCandidate {
  readonly id: string;
  readonly kind: AstCandidateKind;
  readonly file: string;
  readonly line: number;
  readonly symbol: string;
  readonly snippet: string;
  readonly contextSnippet: string;
  readonly language: "ts" | "py";
  readonly detail: string;
}

export interface SiblingCloneHit {
  readonly fileA: string;
  readonly fileB: string;
  readonly jaccard: number;
}

export interface HardCopyHit {
  readonly repoRoot: string;
  readonly packagePath: string;
  readonly packageName: string;
}

export interface AstExtractionSummary {
  readonly filesScanned: number;
  readonly tsFiles: number;
  readonly pyFiles: number;
  readonly candidates: ReadonlyArray<AstArchCandidate>;
  readonly siblingClones: ReadonlyArray<SiblingCloneHit>;
  readonly hardCopies: ReadonlyArray<HardCopyHit>;
  readonly tokenProfiles: Readonly<Record<string, Readonly<Record<string, number>>>>;
}

export interface TsAntiLobotomyFinding {
  readonly rule_id: string;
  readonly bypass_class: "CONSTANT_RETURN" | "TAUTOLOGICAL_ASSERTION" | "UNTESTED_INFLUENCE_H1";
  readonly veto_code: "SELF_MIRROR_THEATER" | "TEST_PROVEN_ONLY" | "UNTESTED_INFLUENCE_H1";
  readonly file: string;
  readonly line: number;
  readonly symbol: string;
  readonly message: string;
  readonly snippet: string;
}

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
  "visual",
  "docs",
]);

const STREAM_PROC_IDENTIFIERS = new Set([
  "proc",
  "child",
  "subprocess",
  "stdout",
  "stderr",
  "stdin",
  "reader",
  "stream",
  "pipe",
  "socket",
  "spawn",
  "acp",
  "kill",
  "deadlineMs",
  "controller",
  "abort",
]);

const VALUE_PRODUCING_TS_FUNCTIONS = new Set([
  "solveCauchyFactorGraph",
  "evaluateDecisionMatrix",
  "evaluateDualPolarityField",
  "solveViterbi2Best",
  "transformGatewayAnchor",
  "matchArchetypes",
]);

function getLineNumber(sf: ts.SourceFile, pos: number): number {
  return sf.getLineAndCharacterOfPosition(pos).line + 1;
}

function getSlice(text: string, start: number, end: number, maxLen = 650): string {
  const raw = text.slice(Math.max(0, start), Math.min(text.length, end)).trim();
  return raw.length > maxLen ? `${raw.slice(0, maxLen - 3)}...` : raw;
}

function getEnclosingFunctionName(node: ts.Node): string {
  let cur: ts.Node | undefined = node.parent;
  while (cur) {
    if (ts.isFunctionDeclaration(cur) && cur.name) return cur.name.text;
    if (ts.isMethodDeclaration(cur) && ts.isIdentifier(cur.name)) return cur.name.text;
    if (ts.isVariableDeclaration(cur) && ts.isIdentifier(cur.name)) return cur.name.text;
    if (ts.isPropertyAssignment(cur) && ts.isIdentifier(cur.name)) return cur.name.text;
    if (ts.isClassDeclaration(cur) && cur.name) return cur.name.text;
    cur = cur.parent;
  }
  return "<module>";
}

function getEnclosingScopeNode(node: ts.Node): ts.Node {
  let cur: ts.Node | undefined = node.parent;
  while (cur) {
    if (
      ts.isFunctionDeclaration(cur) ||
      ts.isMethodDeclaration(cur) ||
      ts.isFunctionExpression(cur) ||
      ts.isArrowFunction(cur) ||
      ts.isSourceFile(cur)
    ) {
      return cur;
    }
    cur = cur.parent;
  }
  return node.getSourceFile();
}

function isInsideLoop(node: ts.Node): boolean {
  let cur: ts.Node | undefined = node.parent;
  while (cur) {
    if (
      ts.isWhileStatement(cur) ||
      ts.isDoStatement(cur) ||
      ts.isForStatement(cur) ||
      ts.isForOfStatement(cur) ||
      ts.isForInStatement(cur)
    ) {
      return true;
    }
    if (ts.isFunctionLike(cur)) {
      return false;
    }
    cur = cur.parent;
  }
  return false;
}

function isPromiseDelayWrapper(call: ts.CallExpression): boolean {
  // Check if parent chain is directly `new Promise((resolve) => setTimeout(resolve, ms))`
  const p = call.parent;
  if (!p) return false;
  if (ts.isArrowFunction(p) && ts.isNewExpression(p.parent)) {
    const ne = p.parent;
    if (ts.isIdentifier(ne.expression) && ne.expression.text === "Promise") {
      // Only treat as pure delay wrapper if callback doesn't call .kill()/.abort()/reject()
      const argsText = call.arguments.map((a) => a.getText()).join(",");
      if (/^resolve\b/.test(argsText.trim())) {
        return true;
      }
    }
  }
  return false;
}

function scopeHasStreamOrProcRefs(scope: ts.Node): { matched: boolean; refs: string[] } {
  const found = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isIdentifier(n) && STREAM_PROC_IDENTIFIERS.has(n.text)) {
      found.add(n.text);
    }
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
      const name = n.expression.name.text;
      if (
        name === "spawn" ||
        name === "spawnSync" ||
        name === "getReader" ||
        name === "read" ||
        name === "kill" ||
        name === "abort"
      ) {
        found.add(name);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(scope);
  return { matched: found.size > 0, refs: [...found].sort() };
}

function isInsidePromiseRace(node: ts.Node): boolean {
  let cur: ts.Node | undefined = node.parent;
  let depth = 0;
  while (cur && depth < 8) {
    if (
      ts.isCallExpression(cur) &&
      ts.isPropertyAccessExpression(cur.expression) &&
      ts.isIdentifier(cur.expression.expression) &&
      cur.expression.expression.text === "Promise" &&
      cur.expression.name.text === "race"
    ) {
      return true;
    }
    cur = cur.parent;
    depth += 1;
  }
  return false;
}

function extractRegexPatternText(node: ts.Node): string | null {
  if (ts.isRegularExpressionLiteral(node)) {
    const raw = node.text;
    const lastSlash = raw.lastIndexOf("/");
    return lastSlash > 0 ? raw.slice(1, lastSlash) : raw;
  }
  if (
    (ts.isNewExpression(node) || ts.isCallExpression(node)) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "RegExp" &&
    node.arguments &&
    node.arguments.length >= 1
  ) {
    const first = node.arguments[0]!;
    if (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) {
      return first.text;
    }
  }
  return null;
}

/**
 * Count structural pipe-separated plain-word alternatives in a regex pattern string.
 * Pure syntactic token counting (zero semantic keyword matching).
 */
function countWordAlternations(pattern: string): number {
  let words = 0;
  const parts = pattern.split("|");
  if (parts.length < 5) return 0;
  for (const part of parts) {
    let stripped = part.trim();
    // Iteratively peel outer anchors/grouping wrappers in any nesting order (e.g. `\b(?:foo` or `bar)\b`).
    let prev = "";
    while (stripped !== prev) {
      prev = stripped;
      stripped = stripped
        .replace(/^(?:\^|\\b|\(\?:|\()/, "")
        .replace(/(?:\$|\\b|\))$/, "")
        .trim();
    }
    if (/^[A-Za-z][A-Za-z0-9_\s-]{1,40}$/.test(stripped)) {
      words += 1;
    }
  }
  return words;
}

function hasXmlTagPattern(pattern: string): boolean {
  // Structural check for literal XML open/close tag syntax `<tagName` inside a regex pattern.
  return /<\\?\/?[A-Za-z][A-Za-z0-9_:-]*(?:\s|\\s|>)/.test(pattern);
}

function buildTsTokenProfile(sf: ts.SourceFile): Record<string, number> {
  const seq: string[] = [];
  const visit = (n: ts.Node): void => {
    const k = ts.SyntaxKind[n.kind];
    if (k && k !== "EndOfFileToken") {
      if (ts.isIdentifier(n)) {
        seq.push(`Id:${n.text}`);
      } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        seq.push(`Str:${n.text.slice(0, 24)}`);
      } else if (
        (ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) &&
        n.name
      ) {
        seq.push(`${k}:${n.name.text}`);
      } else {
        seq.push(k);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  const counts: Record<string, number> = {};
  const shingleLen = 4;
  if (seq.length < shingleLen) {
    for (const tok of seq) counts[tok] = (counts[tok] ?? 0) + 1;
    return counts;
  }
  for (let i = 0; i <= seq.length - shingleLen; i += 1) {
    const gram = `${seq[i]}|${seq[i + 1]}|${seq[i + 2]}|${seq[i + 3]}`;
    counts[gram] = (counts[gram] ?? 0) + 1;
  }
  return counts;
}

/**
 * Compute multiset Jaccard similarity between two AST SyntaxKind/node-type profiles.
 */
export function computeAstJaccard(
  a: Readonly<Record<string, number>>,
  b: Readonly<Record<string, number>>,
): number {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let inter = 0;
  let union = 0;
  for (const k of keys) {
    const av = a[k] ?? 0;
    const bv = b[k] ?? 0;
    inter += Math.min(av, bv);
    union += Math.max(av, bv);
  }
  return union === 0 ? 0 : inter / union;
}

function getScriptKind(filePath: string): ts.ScriptKind {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".tsx")) return ts.ScriptKind.TSX;
  if (lower.endsWith(".jsx")) return ts.ScriptKind.JSX;
  if (lower.endsWith(".js") || lower.endsWith(".mjs") || lower.endsWith(".cjs")) {
    return ts.ScriptKind.JS;
  }
  return ts.ScriptKind.TS;
}

/**
 * Extract structural AST architecture candidates from a single TypeScript/JavaScript source string.
 */
export function extractTsAstCandidatesFromSource(
  source: string,
  filename: string,
): { candidates: AstArchCandidate[]; tokenProfile: Record<string, number> } {
  const sf = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.ES2022,
    true,
    getScriptKind(filename),
  );
  const candidates: AstArchCandidate[] = [];
  let seq = 0;

  // Track brace-scrape indexOf("{") + lastIndexOf("}") per function scope.
  const scopeBraceOps = new Map<
    ts.Node,
    { hasIndexOpen: boolean; hasLastClose: boolean; firstNode: ts.Node }
  >();
  const reportedScopes = new Set<ts.Node>();

  const pushCandidate = (
    kind: AstCandidateKind,
    node: ts.Node,
    detail: string,
    overrideScope?: ts.Node,
  ): void => {
    seq += 1;
    const line = getLineNumber(sf, node.getStart(sf));
    const scope = overrideScope ?? getEnclosingScopeNode(node);
    const symbol = getEnclosingFunctionName(node);
    const snippet = getSlice(source, node.getStart(sf), node.getEnd(), 280);
    const scopeStart = scope.getStart(sf);
    const scopeEnd = scope.getEnd();
    const contextSnippet =
      scopeEnd - scopeStart <= 720
        ? getSlice(source, scopeStart, scopeEnd, 720)
        : getSlice(source, Math.max(0, node.getStart(sf) - 240), node.getEnd() + 240, 720);
    const fileHash8 = crypto
      .createHash("sha256")
      .update(path.resolve(filename))
      .digest("hex")
      .slice(0, 8);
    candidates.push({
      id: `${fileHash8}:${path.basename(filename)}:${line}:${kind}:${seq}`,
      kind,
      file: filename,
      line,
      symbol,
      snippet,
      contextSnippet,
      language: "ts",
      detail,
    });
  };

  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      const expr = node.expression;

      // 1. Sync sleep / blocking waits
      if (
        ts.isPropertyAccessExpression(expr) &&
        ts.isIdentifier(expr.expression) &&
        ((expr.expression.text === "Bun" && expr.name.text === "sleepSync") ||
          (expr.expression.text === "Atomics" && expr.name.text === "wait"))
      ) {
        pushCandidate(
          "sync_sleep_or_busy_poll",
          node,
          `blocking synchronous wait ${expr.expression.text}.${expr.name.text}()`,
        );
      }

      // 2. Async sleep inside a loop (busy-polling)
      if (
        isInsideLoop(node) &&
        ((ts.isPropertyAccessExpression(expr) &&
          ts.isIdentifier(expr.expression) &&
          expr.expression.text === "Bun" &&
          expr.name.text === "sleep") ||
          (ts.isIdentifier(expr) && expr.text === "sleep"))
      ) {
        pushCandidate(
          "sync_sleep_or_busy_poll",
          node,
          `polling sleep call inside loop`,
        );
      }

      // 3. Wall-clock timers wrapping stream/child process operations
      if (ts.isIdentifier(expr) && (expr.text === "setTimeout" || expr.text === "setInterval")) {
        if (!isPromiseDelayWrapper(node) || isInsidePromiseRace(node)) {
          const scope = getEnclosingScopeNode(node);
          const refs = scopeHasStreamOrProcRefs(scope);
          if (refs.matched) {
            pushCandidate(
              "wallclock_stream_timer",
              node,
              `${expr.text} in scope referencing [${refs.refs.slice(0, 6).join(", ")}]${isInsidePromiseRace(node) ? " inside Promise.race" : ""}`,
              scope,
            );
          }
        }
      }

      // 4. Loose JSON scraper or stdout brace scraping
      const bannedLooseJsonId = "parse" + "LooseJson";
      if (ts.isIdentifier(expr) && expr.text === bannedLooseJsonId) {
        pushCandidate("stdout_or_xml_scrape", node, `direct call to ${bannedLooseJsonId}()`);
      }
      if (
        ts.isPropertyAccessExpression(expr) &&
        (expr.name.text === "indexOf" || expr.name.text === "lastIndexOf") &&
        node.arguments.length >= 1
      ) {
        const arg = node.arguments[0]!;
        if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
          const scope = getEnclosingScopeNode(node);
          const entry = scopeBraceOps.get(scope) ?? {
            hasIndexOpen: false,
            hasLastClose: false,
            firstNode: node,
          };
          if (expr.name.text === "indexOf" && arg.text === "{") entry.hasIndexOpen = true;
          if (expr.name.text === "lastIndexOf" && arg.text === "}") entry.hasLastClose = true;
          scopeBraceOps.set(scope, entry);
          if (entry.hasIndexOpen && entry.hasLastClose && !reportedScopes.has(scope)) {
            reportedScopes.add(scope);
            pushCandidate(
              "stdout_or_xml_scrape",
              entry.firstNode,
              "function combines .indexOf('{') and .lastIndexOf('}') brace-scraping",
              scope,
            );
          }
        }
      }
    }

    // 5. Function declaration named parseLooseJson
    if (ts.isFunctionDeclaration(node) && node.name?.text === "parseLooseJson") {
      pushCandidate("stdout_or_xml_scrape", node, "declaration of parseLooseJson brace-scraper");
    }

    // 6. XML regex scrape & high-alternation regex-as-intelligence candidates
    const pat = extractRegexPatternText(node);
    if (pat !== null) {
      if (hasXmlTagPattern(pat)) {
        pushCandidate(
          "stdout_or_xml_scrape",
          node,
          `regex contains XML tag syntax '${pat.slice(0, 80)}'`,
        );
      } else {
        const altWords = countWordAlternations(pat);
        if (altWords >= 5) {
          pushCandidate(
            "regex_as_intelligence",
            node,
            `regex has ${altWords} pipe-separated word alternatives`,
          );
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sf);
  return { candidates, tokenProfile: buildTsTokenProfile(sf) };
}

const PYTHON_AST_EXTRACTOR_SCRIPT = String.raw`
import ast
import json
import sys

STREAM_REFS = {
    "proc", "child", "subprocess", "stdout", "stderr", "stdin", "reader",
    "stream", "pipe", "socket", "Popen", "ev", "event", "wait", "wait_for",
    "kill", "terminate", "acp", "session",
}

def enclosing_name(parents):
    for p in reversed(parents):
        if isinstance(p, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            return p.name
    return "<module>"

def enclosing_scope(parents, tree):
    for p in reversed(parents):
        if isinstance(p, (ast.FunctionDef, ast.AsyncFunctionDef)):
            return p
    return tree

def inside_loop(parents):
    for p in reversed(parents):
        if isinstance(p, (ast.For, ast.AsyncFor, ast.While)):
            return True
        if isinstance(p, (ast.FunctionDef, ast.AsyncFunctionDef)):
            return False
    return False

def scope_refs(scope):
    refs = set()
    for n in ast.walk(scope):
        if isinstance(n, ast.Name) and n.id in STREAM_REFS:
            refs.add(n.id)
        elif isinstance(n, ast.Attribute) and n.attr in STREAM_REFS:
            refs.add(n.attr)
    return sorted(refs)

def count_word_alts(pat):
    parts = pat.split("|")
    if len(parts) < 5:
        return 0
    count = 0
    for part in parts:
        s = part.strip()
        prev = None
        while s != prev:
            prev = s
            for prefix in ("^", "\\b", "(?:", "("):
                if s.startswith(prefix):
                    s = s[len(prefix):].strip()
            for suffix in ("$", "\\b", ")"):
                if s.endswith(suffix):
                    s = s[:-len(suffix)].strip()
        if 2 <= len(s) <= 42 and s.replace("_", "").replace("-", "").replace(" ", "").isalpha():
            count += 1
    return count

def has_xml_tag_syntax(pat):
    i = 0
    n = len(pat)
    while i < n:
        if pat[i] == "<":
            j = i + 1
            if j < n and pat[j] == "\\":
                j += 1
            if j < n and pat[j] == "/":
                j += 1
            if j < n and pat[j].isalpha():
                k = j
                while k < n and (pat[k].isalnum() or pat[k] in "_:-"):
                    k += 1
                if k < n and (pat[k].isspace() or pat[k] == ">" or pat[k:k+2] == "\\s"):
                    return True
        i += 1
    return False

def snippet_for(lines, lineno, pad=3):
    start = max(0, lineno - 1 - pad)
    end = min(len(lines), lineno + pad)
    txt = "\n".join(lines[start:end]).strip()
    return txt[:700]

payload = json.load(sys.stdin)
out = []
for item in payload:
    fpath = item["path"]
    src = item["source"]
    lines = src.splitlines()
    try:
        tree = ast.parse(src, filename=fpath)
    except SyntaxError as exc:
        out.append({"path": fpath, "error": str(exc), "candidates": [], "profile": {}})
        continue
    seq_toks = []
    def _collect_toks(n):
        if isinstance(n, ast.Name):
            seq_toks.append(f"Name:{n.id}")
        elif isinstance(n, ast.Attribute):
            seq_toks.append(f"Attr:{n.attr}")
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            seq_toks.append(f"{type(n).__name__}:{n.name}")
        else:
            seq_toks.append(type(n).__name__)
        for ch in ast.iter_child_nodes(n):
            _collect_toks(ch)
    _collect_toks(tree)
    profile = {}
    if len(seq_toks) < 4:
        for t in seq_toks:
            profile[t] = profile.get(t, 0) + 1
    else:
        for i in range(len(seq_toks) - 3):
            g = f"{seq_toks[i]}|{seq_toks[i+1]}|{seq_toks[i+2]}|{seq_toks[i+3]}"
            profile[g] = profile.get(g, 0) + 1
    cands = []
    seq_box = [0]
    reported_brace = set()

    def next_seq():
        seq_box[0] += 1
        return seq_box[0]

    def walk(node, parents):
        scope = enclosing_scope(parents, tree)
        if isinstance(node, ast.Call):
            fn_name = ""
            full_attr = ""
            if isinstance(node.func, ast.Name):
                fn_name = node.func.id
                full_attr = fn_name
            elif isinstance(node.func, ast.Attribute):
                fn_name = node.func.attr
                if isinstance(node.func.value, ast.Name):
                    full_attr = f"{node.func.value.id}.{fn_name}"
                else:
                    full_attr = fn_name

            # 1. time.sleep / un-awaited sleep in loop or async func (skip non-blocking await sleep(...) outside loops)
            in_async = any(isinstance(p, ast.AsyncFunctionDef) for p in parents)
            is_awaited = bool(parents) and isinstance(parents[-1], ast.Await)
            if (full_attr == "time.sleep" or (full_attr == "sleep" and not is_awaited)) and (inside_loop(parents) or in_async):
                seq = next_seq()
                ctx_kind = "loop" if inside_loop(parents) else "async_func"
                cands.append({
                    "id": f"{fpath}:{node.lineno}:sync_sleep_or_busy_poll:{seq}",
                    "kind": "sync_sleep_or_busy_poll",
                    "file": fpath,
                    "line": node.lineno,
                    "symbol": enclosing_name(parents),
                    "snippet": ast.unparse(node)[:280],
                    "contextSnippet": snippet_for(lines, node.lineno, 5),
                    "language": "py",
                    "detail": f"blocking {full_attr}() inside {ctx_kind}",
                })
            elif (full_attr == "asyncio.sleep" or (full_attr == "sleep" and is_awaited)) and inside_loop(parents):
                seq = next_seq()
                cands.append({
                    "id": f"{fpath}:{node.lineno}:sync_sleep_or_busy_poll:{seq}",
                    "kind": "sync_sleep_or_busy_poll",
                    "file": fpath,
                    "line": node.lineno,
                    "symbol": enclosing_name(parents),
                    "snippet": ast.unparse(node)[:280],
                    "contextSnippet": snippet_for(lines, node.lineno, 5),
                    "language": "py",
                    "detail": "polling asyncio.sleep() inside loop",
                })

            # 2. Fixed wall-clock ev.wait(timeout) / asyncio.wait_for(..., timeout=...) / proc.wait(timeout=...)
            if fn_name in {"wait", "wait_for"}:
                has_timeout = len(node.args) >= 1 and fn_name == "wait"
                has_kw_timeout = any(kw.arg == "timeout" for kw in node.keywords)
                if has_timeout or has_kw_timeout:
                    refs = scope_refs(scope)
                    if refs:
                        seq = next_seq()
                        cands.append({
                            "id": f"{fpath}:{node.lineno}:wallclock_stream_timer:{seq}",
                            "kind": "wallclock_stream_timer",
                            "file": fpath,
                            "line": node.lineno,
                            "symbol": enclosing_name(parents),
                            "snippet": ast.unparse(node)[:280],
                            "contextSnippet": snippet_for(lines, node.lineno, 6),
                            "language": "py",
                            "detail": f"{full_attr}() with timeout in scope referencing {refs[:6]}",
                        })

            # 3. re.compile / re.search / re.match / re.findall with XML or large word alternation
            if full_attr in {"re.compile", "re.search", "re.match", "re.findall", "re.finditer"} and node.args:
                arg0 = node.args[0]
                if isinstance(arg0, ast.Constant) and isinstance(arg0.value, str):
                    pat = arg0.value
                    if has_xml_tag_syntax(pat):
                        seq = next_seq()
                        cands.append({
                            "id": f"{fpath}:{node.lineno}:stdout_or_xml_scrape:{seq}",
                            "kind": "stdout_or_xml_scrape",
                            "file": fpath,
                            "line": node.lineno,
                            "symbol": enclosing_name(parents),
                            "snippet": ast.unparse(node)[:280],
                            "contextSnippet": snippet_for(lines, node.lineno, 4),
                            "language": "py",
                            "detail": f"regex contains XML tag syntax '{pat[:80]}'",
                        })
                    else:
                        alt_w = count_word_alts(pat)
                        if alt_w >= 5:
                            seq = next_seq()
                            cands.append({
                                "id": f"{fpath}:{node.lineno}:regex_as_intelligence:{seq}",
                                "kind": "regex_as_intelligence",
                                "file": fpath,
                                "line": node.lineno,
                                "symbol": enclosing_name(parents),
                                "snippet": ast.unparse(node)[:280],
                                "contextSnippet": snippet_for(lines, node.lineno, 4),
                                "language": "py",
                                "detail": f"regex has {alt_w} pipe-separated word alternatives",
                            })

            # 4. Python find("{") + rfind("}") brace-scraping
            if fn_name == "find" and node.args and isinstance(node.args[0], ast.Constant) and node.args[0].value == "{":
                has_rfind = any(
                    isinstance(m, ast.Call)
                    and isinstance(m.func, ast.Attribute)
                    and m.func.attr == "rfind"
                    and m.args
                    and isinstance(m.args[0], ast.Constant)
                    and m.args[0].value == "}"
                    for m in ast.walk(scope)
                )
                if has_rfind and id(scope) not in reported_brace:
                    reported_brace.add(id(scope))
                    seq = next_seq()
                    cands.append({
                        "id": f"{fpath}:{node.lineno}:stdout_or_xml_scrape:{seq}",
                        "kind": "stdout_or_xml_scrape",
                        "file": fpath,
                        "line": node.lineno,
                        "symbol": enclosing_name(parents),
                        "snippet": ast.unparse(node)[:280],
                        "contextSnippet": snippet_for(lines, node.lineno, 5),
                        "language": "py",
                        "detail": "function combines .find('{') and .rfind('}') brace-scraping",
                    })

        parents.append(node)
        for child in ast.iter_child_nodes(node):
            walk(child, parents)
        parents.pop()

    walk(tree, [])
    out.append({"path": fpath, "candidates": cands, "profile": profile})

sys.stdout.write(json.dumps(out))
`;

interface PythonBatchOutputItem {
  readonly path: string;
  readonly error?: string;
  readonly candidates: ReadonlyArray<AstArchCandidate>;
  readonly profile: Readonly<Record<string, number>>;
}

/**
 * Extract Python AST candidates for a batch of files in a SINGLE python3 subprocess.
 */
export async function extractPythonAstBatch(
  files: ReadonlyArray<{ readonly path: string; readonly source: string }>,
): Promise<PythonBatchOutputItem[]> {
  if (files.length === 0) return [];
  const proc = Bun.spawn(["python3", "-c", PYTHON_AST_EXTRACTOR_SCRIPT], {
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });
  proc.stdin.write(JSON.stringify(files));
  proc.stdin.flush();
  proc.stdin.end();
  const [stdoutText, stderrText, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) {
    throw new Error(
      `PY_AST_EXTRACTOR_FAILED (exit=${exitCode}): ${stderrText.trim().slice(0, 400)}`,
    );
  }
  const parsed = JSON.parse(stdoutText) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error("PY_AST_EXTRACTOR_CORRUPT: expected JSON array output");
  }
  return parsed as PythonBatchOutputItem[];
}

/**
 * Extract AST candidates from a single in-memory source string (`.ts`/`.tsx`/`.js`/`.py`).
 */
export async function extractAstCandidatesForSource(
  source: string,
  filename: string,
): Promise<AstArchCandidate[]> {
  if (filename.toLowerCase().endsWith(".py")) {
    const res = await extractPythonAstBatch([{ path: filename, source }]);
    return [...(res[0]?.candidates ?? [])];
  }
  return extractTsAstCandidatesFromSource(source, filename).candidates;
}

function collectSourceFiles(rootPath: string): string[] {
  const abs = path.resolve(rootPath);
  if (!fs.existsSync(abs)) return [];
  const st = fs.statSync(abs);
  if (st.isFile()) return [abs];

  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const lower = entry.name.toLowerCase();
        if (
          lower.endsWith(".ts") ||
          lower.endsWith(".tsx") ||
          lower.endsWith(".js") ||
          lower.endsWith(".mjs") ||
          lower.endsWith(".cjs") ||
          lower.endsWith(".py")
        ) {
          if (!lower.endsWith(".d.ts") && !lower.endsWith(".test.ts") && !lower.endsWith(".spec.ts")) {
            out.push(full);
          }
        }
      }
    }
  };
  walk(abs);
  return out.sort();
}

/**
 * Audit `node_modules/@fac/*` across target repositories for hard-copied directories
 * (every entry inside `node_modules/@fac/` must be a symlink).
 */
export function auditHardCopiedFacPackages(
  repoRoots: ReadonlyArray<string>,
): HardCopyHit[] {
  const hits: HardCopyHit[] = [];
  for (const repoRoot of repoRoots) {
    const resolvedRoot = path.resolve(repoRoot);
    const facDir = path.join(resolvedRoot, "node_modules", "@fac");
    const declaredFacPkgs = new Set<string>();
    const pkgJsonPath = path.join(resolvedRoot, "package.json");
    if (fs.existsSync(pkgJsonPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, "utf-8")) as Record<string, unknown>;
        for (const section of ["dependencies", "devDependencies", "optionalDependencies"]) {
          const deps = pkg[section];
          if (deps && typeof deps === "object" && !Array.isArray(deps)) {
            for (const depName of Object.keys(deps as Record<string, unknown>)) {
              if (depName.startsWith("@fac/")) {
                declaredFacPkgs.add(depName.slice("@fac/".length));
              }
            }
          }
        }
      } catch (err) {
        process.stderr.write(
          `[ast_arch_extractor] failed reading package.json at ${pkgJsonPath}: ${String(err)}\n`,
        );
      }
    }

    if (!fs.existsSync(facDir)) {
      for (const name of declaredFacPkgs) {
        hits.push({
          repoRoot: resolvedRoot,
          packagePath: path.join(facDir, name),
          packageName: `@fac/${name}`,
        });
      }
      continue;
    }
    let entries: string[];
    try {
      entries = fs.readdirSync(facDir);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === "ENOENT" || code === "EACCES" || code === "ENOTDIR") {
        for (const name of declaredFacPkgs) {
          hits.push({
            repoRoot: resolvedRoot,
            packagePath: path.join(facDir, name),
            packageName: `@fac/${name}`,
          });
        }
        continue;
      }
      throw err;
    }
    const seen = new Set<string>();
    for (const name of entries) {
      seen.add(name);
      const full = path.join(facDir, name);
      try {
        const lst = fs.lstatSync(full);
        if (!lst.isSymbolicLink()) {
          hits.push({
            repoRoot: resolvedRoot,
            packagePath: full,
            packageName: `@fac/${name}`,
          });
        }
      } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === "ENOENT" || code === "EACCES") continue;
        throw err;
      }
    }
    for (const name of declaredFacPkgs) {
      if (!seen.has(name)) {
        hits.push({
          repoRoot: resolvedRoot,
          packagePath: path.join(facDir, name),
          packageName: `@fac/${name}`,
        });
      }
    }
  }
  return hits;
}

/**
 * Run real TS Compiler AST + batched Python `ast` extraction over 100% of production
 * source files in the specified repository roots.
 */
export async function extractAstCandidatesForRepos(
  repoRoots: ReadonlyArray<string>,
  opts: {
    readonly detectSiblingClones?: boolean;
    readonly cloneThreshold?: number;
  } = {},
): Promise<AstExtractionSummary> {
  const candidates: AstArchCandidate[] = [];
  const tokenProfiles: Record<string, Record<string, number>> = {};
  const fileRepoMap = new Map<string, string>();
  const pyInputs: Array<{ path: string; source: string }> = [];
  let tsFiles = 0;
  let pyFiles = 0;

  for (const repoRoot of repoRoots) {
    const resolvedRoot = path.resolve(repoRoot);
    const files = collectSourceFiles(resolvedRoot);
    for (const file of files) {
      fileRepoMap.set(file, resolvedRoot);
      const source = fs.readFileSync(file, "utf-8");
      if (file.toLowerCase().endsWith(".py")) {
        pyFiles += 1;
        pyInputs.push({ path: file, source });
      } else {
        tsFiles += 1;
        const { candidates: tsCandidates, tokenProfile } = extractTsAstCandidatesFromSource(source, file);
        candidates.push(...tsCandidates);
        tokenProfiles[file] = tokenProfile;
      }
    }
  }

  if (pyInputs.length > 0) {
    const pyResults = await extractPythonAstBatch(pyInputs);
    for (const res of pyResults) {
      candidates.push(...res.candidates);
      tokenProfiles[res.path] = { ...res.profile };
    }
  }

  const siblingClones: SiblingCloneHit[] = [];
  if (opts.detectSiblingClones && repoRoots.length > 1) {
    const threshold = opts.cloneThreshold ?? SIBLING_CLONE_RATIO;
    const files = Object.keys(tokenProfiles).sort();
    for (let i = 0; i < files.length; i++) {
      const fA = files[i]!;
      const rA = fileRepoMap.get(fA);
      const pA = tokenProfiles[fA]!;
      const sizeA = Object.values(pA).reduce((s, v) => s + v, 0);
      if (sizeA < 150) continue;
      for (let j = i + 1; j < files.length; j++) {
        const fB = files[j]!;
        const rB = fileRepoMap.get(fB);
        if (rA === rB) continue;
        // Compare files sharing the same extension across sibling repos.
        if (path.extname(fA) !== path.extname(fB)) continue;
        const pB = tokenProfiles[fB]!;
        const sizeB = Object.values(pB).reduce((s, v) => s + v, 0);
        if (sizeB < 150) continue;
        const ratio = computeAstJaccard(pA, pB);
        if (ratio >= threshold) {
          siblingClones.push({
            fileA: fA,
            fileB: fB,
            jaccard: Number(ratio.toFixed(4)),
          });
        }
      }
    }
  }

  const hardCopies = auditHardCopiedFacPackages(repoRoots);

  return {
    filesScanned: tsFiles + pyFiles,
    tsFiles,
    pyFiles,
    candidates,
    siblingClones,
    hardCopies,
    tokenProfiles,
  };
}

// ---------------------------------------------------------------------------
// Real TypeScript Compiler AST Anti-Lobotomy Auditor (for fac-py/anti_lobotomy.py)
// ---------------------------------------------------------------------------

function isPureTsLiteral(expr: ts.Expression): boolean {
  if (
    ts.isNumericLiteral(expr) ||
    ts.isStringLiteral(expr) ||
    ts.isNoSubstitutionTemplateLiteral(expr) ||
    expr.kind === ts.SyntaxKind.TrueKeyword ||
    expr.kind === ts.SyntaxKind.FalseKeyword ||
    expr.kind === ts.SyntaxKind.NullKeyword ||
    (ts.isIdentifier(expr) && expr.text === "undefined")
  ) {
    return true;
  }
  if (
    ts.isPrefixUnaryExpression(expr) &&
    (expr.operator === ts.SyntaxKind.MinusToken ||
      expr.operator === ts.SyntaxKind.PlusToken ||
      expr.operator === ts.SyntaxKind.ExclamationToken)
  ) {
    return isPureTsLiteral(expr.operand);
  }
  if (ts.isParenthesizedExpression(expr)) {
    return isPureTsLiteral(expr.expression);
  }
  return false;
}

function unwrapConstantIfStatements(stmts: ReadonlyArray<ts.Statement>): ts.Statement[] {
  const out: ts.Statement[] = [];
  for (const stmt of stmts) {
    if (ts.isIfStatement(stmt)) {
      if (stmt.expression.kind === ts.SyntaxKind.TrueKeyword) {
        const inner = ts.isBlock(stmt.thenStatement) ? stmt.thenStatement.statements : [stmt.thenStatement];
        out.push(...unwrapConstantIfStatements(inner));
        continue;
      }
      if (stmt.expression.kind === ts.SyntaxKind.FalseKeyword) {
        if (stmt.elseStatement) {
          const inner = ts.isBlock(stmt.elseStatement) ? stmt.elseStatement.statements : [stmt.elseStatement];
          out.push(...unwrapConstantIfStatements(inner));
        }
        continue;
      }
    }
    out.push(stmt);
  }
  return out;
}

function checkFunctionBodyForConstReturn(
  body: ts.Block,
  symbol: string,
  sf: ts.SourceFile,
  filename: string,
  findings: TsAntiLobotomyFinding[],
): void {
  const effective = unwrapConstantIfStatements(body.statements);
  if (effective.length !== 1) return;
  const only = effective[0]!;
  if (!ts.isReturnStatement(only) || !only.expression) return;
  if (!isPureTsLiteral(only.expression)) return;
  findings.push({
    rule_id: "ANTI_LOBOTOMY_CONSTANT_RETURN",
    bypass_class: "CONSTANT_RETURN",
    veto_code: "SELF_MIRROR_THEATER",
    file: filename,
    line: getLineNumber(sf, only.getStart(sf)),
    symbol,
    message: `TS function '${symbol}' returns trivial constant literal: ${only.expression.getText(sf)}`,
    snippet: only.getText(sf).trim(),
  });
}

function isStaticEqualExpr(a: ts.Expression, b: ts.Expression): boolean {
  if (isPureTsLiteral(a) && isPureTsLiteral(b)) {
    return a.getText().trim() === b.getText().trim();
  }
  return (
    (ts.isIdentifier(a) || ts.isPropertyAccessExpression(a)) &&
    (ts.isIdentifier(b) || ts.isPropertyAccessExpression(b)) &&
    a.getText().trim() === b.getText().trim()
  );
}

/**
 * Pure TypeScript Compiler API AST anti-lobotomy auditor (ZERO regexes).
 * Catches CONSTANT_RETURN, TAUTOLOGICAL_ASSERTION, and UNTESTED_INFLUENCE_H1.
 */
export function auditTsAntiLobotomyAst(
  source: string,
  filename = "<ts>",
): TsAntiLobotomyFinding[] {
  const sf = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.ES2022,
    true,
    getScriptKind(filename),
  );
  const findings: TsAntiLobotomyFinding[] = [];

  const visit = (node: ts.Node): void => {
    // 1. CONSTANT_RETURN in functions, methods, and arrow/function expressions
    if (ts.isFunctionDeclaration(node) && node.body) {
      const sym = node.name?.text ?? "<anonymous>";
      checkFunctionBodyForConstReturn(node.body, sym, sf, filename, findings);
    } else if (ts.isMethodDeclaration(node) && node.body) {
      const sym = ts.isIdentifier(node.name) ? node.name.text : node.name.getText(sf);
      checkFunctionBodyForConstReturn(node.body, sym, sf, filename, findings);
    } else if (ts.isVariableDeclaration(node) && node.initializer && ts.isIdentifier(node.name)) {
      const init = node.initializer;
      if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
        if (ts.isBlock(init.body)) {
          checkFunctionBodyForConstReturn(init.body, node.name.text, sf, filename, findings);
        }
      }
    }

    // 2. TAUTOLOGICAL_ASSERTION: expect(x).toBe(x) / expect(true).toBe(true) / expect(1).toEqual(1)
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      (node.expression.name.text === "toBe" || node.expression.name.text === "toEqual") &&
      ts.isCallExpression(node.expression.expression) &&
      ts.isIdentifier(node.expression.expression.expression) &&
      node.expression.expression.expression.text === "expect" &&
      node.expression.expression.arguments.length >= 1 &&
      node.arguments.length >= 1
    ) {
      const lhs = node.expression.expression.arguments[0]!;
      const rhs = node.arguments[0]!;
      if (isStaticEqualExpr(lhs, rhs)) {
        findings.push({
          rule_id: "ANTI_LOBOTOMY_TAUTOLOGICAL_ASSERT",
          bypass_class: "TAUTOLOGICAL_ASSERTION",
          veto_code: "TEST_PROVEN_ONLY",
          file: filename,
          line: getLineNumber(sf, node.getStart(sf)),
          symbol: "expect",
          message: `Tautological assertion always passes: ${node.getText(sf).trim()}`,
          snippet: node.getText(sf).trim(),
        });
      }
    }

    // 3. UNTESTED_INFLUENCE_H1: bare expression statement calling value-producing function
    if (ts.isExpressionStatement(node)) {
      let expr: ts.Expression = node.expression;
      if (ts.isAwaitExpression(expr)) {
        expr = expr.expression;
      }
      if (ts.isCallExpression(expr)) {
        const calleeName = ts.isIdentifier(expr.expression)
          ? expr.expression.text
          : ts.isPropertyAccessExpression(expr.expression)
            ? expr.expression.name.text
            : "";
        if (VALUE_PRODUCING_TS_FUNCTIONS.has(calleeName)) {
          findings.push({
            rule_id: "ANTI_LOBOTOMY_UNTESTED_INFLUENCE_H1",
            bypass_class: "UNTESTED_INFLUENCE_H1",
            veto_code: "UNTESTED_INFLUENCE_H1",
            file: filename,
            line: getLineNumber(sf, node.getStart(sf)),
            symbol: calleeName,
            message: `UNTESTED_INFLUENCE_H1: bare TS call to '${calleeName}' discards return value`,
            snippet: node.getText(sf).trim(),
          });
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sf);
  return findings;
}

// CLI bridge mode for Python `fac_core/anti_lobotomy.py` (`bun run ast_arch_extractor.ts --anti-lobotomy-stdin`)
if (import.meta.main && process.argv.includes("--anti-lobotomy-stdin")) {
  const inputText = await new Response(Bun.stdin.stream()).text();
  const payload = JSON.parse(inputText) as { source: string; filename?: string };
  const findings = auditTsAntiLobotomyAst(payload.source, payload.filename ?? "<ts>");
  process.stdout.write(`${JSON.stringify({ ok: true, findings })}\n`);
}
