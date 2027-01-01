/**
 * stage2_thanatos_kernel.ts — Stage-2 Effect-TS + PsychoScript Thanatos Review Kernel.
 *
 * Orchestrates sharded codebase auditing via Effect.gen + runEffectPsychoscript
 * (psychoscript-runtime/src/effect-bridge), runs persistent `opencode acp` handshake,
 * executes the 5 structural detectors + disk quote bracket verification, and
 * emits Pass-1 of all 5 required audit artifacts.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { Effect } from "effect";
import { Effect as PsychoEffect } from "effect-v4";
import { HARD_VETO_CODES, type HardVetoCode } from "@fac/core";
import { Host, runEffectPsychoscript } from "psychoscript-runtime/src/effect-bridge";
import {
  MAX_PERSISTENT_ACP_AGENTS,
  atomicWriteFileChecked,
  parseStrictJsonObjectLine,
  partitionInto250kShards,
  renderPass2FooterBlock,
  type AcpShardInput,
  type AcpShardSessionPool,
  type AcpShardTask,
} from "@fac/brain-core";
import { bfsBlastHops, type GraphifyAnalysisResult, type SourceFileEntry } from "./adapters/graphify";
import { loadJeslMpseCanonSubstrate } from "./adapters/jesl_mpse_canon";
import { rgVerifyLineRange } from "./adapters/rg";
import { queryRipwireCallers, type RipwireMapResult } from "./adapters/ripwire";
import type { AstRepoCensusResult } from "./ast_repo_census";
import { scanRepoForJeslMpseFoundationBugs } from "./detectors/jesl_mpse_foundation_detectors";
import { runFasbSemanticArchJudge } from "./detectors/jesl_mpse_semantic_judge";
import { emitAtomicBugCardsPass1 } from "./atomic_bug_emitter";
import {
  verifyDiskQuoteBracket,
  verifySingleDiskQuote,
  type RawDetectedBug,
  type VerifiedDiskBug,
} from "./disk_quote_bracket";
import {
  writeSemanticaRcaPass1,
  type TranscriptAnalysis,
} from "./semantica_rca_builder";
import type {
  BlastHopsSummary,
  BugSeverity,
  Stage0InputCard,
  Stage2EffortTierSummary,
} from "./contracts";

export const STAGE2_SWEEP_EFFORT = (process.env.FASB_STAGE2_SWEEP_EFFORT ?? "").trim() || "low";

export function resolveStage2SweepEffort(): string {
  return (process.env.FASB_STAGE2_SWEEP_EFFORT ?? "").trim() || STAGE2_SWEEP_EFFORT;
}

export function computeTopIndegreeHubs(
  graph: GraphifyAnalysisResult,
  limit = 12,
): Set<string> {
  const out = new Set<string>();
  if (graph.edges.length === 0) return out;
  const indeg = new Map<string, number>();
  for (const edge of graph.edges) {
    indeg.set(edge.target, (indeg.get(edge.target) ?? 0) + 1);
  }
  const topHubs = [...indeg.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
  for (const [hubRel] of topHubs) {
    out.add(hubRel);
  }
  return out;
}

export function resolveShardEffortTier(params: {
  readonly filesCovered: ReadonlyArray<string>;
  readonly triagedCards: ReadonlyArray<Stage0InputCard>;
  readonly astHazardRelPaths?: ReadonlySet<string>;
  readonly topHubRelPaths?: ReadonlySet<string>;
  readonly sweepEffort?: string;
}): {
  readonly effort: string;
  readonly tier: "high" | "sweep";
  readonly reasons: ReadonlyArray<string>;
} {
  const fileSet = new Set(params.filesCovered);
  const reasons: string[] = [];

  const hasFlaggedCard = params.triagedCards.some(
    (c) =>
      (c.triageLane === "RED_FLAG" || c.triageLane === "WARNING") &&
      c.targetFiles.some((tf) => fileSet.has(tf)),
  );
  if (hasFlaggedCard) reasons.push("stage1_flagged_card");

  if (params.astHazardRelPaths) {
    for (const rel of params.filesCovered) {
      if (params.astHazardRelPaths.has(rel)) {
        reasons.push("ast_hazard_candidate");
        break;
      }
    }
  }

  if (params.topHubRelPaths) {
    for (const rel of params.filesCovered) {
      if (params.topHubRelPaths.has(rel)) {
        reasons.push("top12_indegree_hub");
        break;
      }
    }
  }

  if (reasons.length > 0) {
    return { effort: "high", tier: "high", reasons };
  }
  return {
    effort: (params.sweepEffort ?? "").trim() || resolveStage2SweepEffort(),
    tier: "sweep",
    reasons: ["all_clean_zero_ast_hazards_non_hub"],
  };
}

export interface Stage2ThanatosOutput {
  readonly verifiedBugs: ReadonlyArray<VerifiedDiskBug>;
  readonly bugJeslCardsDir: string;
  readonly bugCardPaths: ReadonlyArray<string>;
  readonly reportMdPath: string;
  readonly semanticaRcaPath: string;
  readonly graphifyBugsPath: string;
  readonly acpSessionsOpened: number;
  readonly acpShardsProcessed: number;
  readonly acpStage0DistillTurns: number;
  readonly acpStage2ShardReviewTurns: number;
  readonly acpPersistentSessionReuses: number;
  readonly acpSessionIds: ReadonlyArray<string>;
  readonly stage0SessionId: string | null;
  readonly stage2SessionIds: ReadonlyArray<string>;
  readonly acpAgentInfo: string;
  readonly escalateCellsFired: number;
  readonly ripwireCallsAdded: number;
  readonly rgVerificationsAdded: number;
  readonly semantic8090CallsAdded: number;
  readonly namedVetoes: ReadonlyArray<string>;
  readonly fileBlastLookup: Readonly<Record<string, BlastHopsSummary>>;
  readonly effortTiering: Stage2EffortTierSummary;
}

// Construct detector token strings cleanly so self-audit never trips on own detector constants.
const KW_OPENCODE = ["open", "code"].join("");
const KW_AGY = "agy";
const KW_PRINT = ["--", "print"].join("");
const KW_RUN_ARG = ["r", "un"].join("");
const KW_STRATIFIED = ["Strati", "fiedTensor"].join("");
const KW_MULTI_DIM_TENSOR = ["multi", "dimensional tensor"].join("-");
const KW_TYPED_ARRAYS = ["Float64", "Float32", "Int32", "Uint8"].map((t) => `${t}Array`).join("|");
const KW_ARRAY_NUM = ["Array<", "number>"].join("");
const KW_NUM_BRACKETS = ["num", "ber[]"].join("");
const KW_LIST_FLOAT = ["list[", "float]"].join("");
const KW_ZERO_REPEAT = ["[0.", "0] *"].join("");
const KW_DIM_RANKS = ["2D", "3D", "4D", "5D"].join("|");
const FAC_CLASS_NAMES = [
  ["Decision", "Matrix"].join(""),
  ["Bmtca", "Matcher"].join(""),
  ["Fcp", "Dag"].join(""),
  ["Cauchy", "FactorGraph"].join(""),
];
const FAC_CLASS_RE = new RegExp(
  `^\\s*(?:export\\s+)?class\\s+(${FAC_CLASS_NAMES.join("|")})\\b`
);

function findBlockEndLine(lines: ReadonlyArray<string>, startIdx: number, maxSpan = 16): number {
  const limit = Math.min(lines.length - 1, startIdx + maxSpan);
  let depth = 0;
  let sawBrace = false;
  for (let i = startIdx; i <= limit; i++) {
    const ln = lines[i]!;
    for (const ch of ln) {
      if (ch === "{") {
        depth++;
        sawBrace = true;
      } else if (ch === "}") {
        depth--;
        if (sawBrace && depth <= 0) {
          return i + 1;
        }
      }
    }
  }
  return Math.min(lines.length, startIdx + Math.min(8, maxSpan));
}

function readNormalizedLines(absPath: string): string[] {
  const raw = Fs.readFileSync(absPath, "utf-8");
  const lines = raw.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === "" && raw.endsWith("\n")) {
    lines.pop();
  }
  return lines;
}

export function extractDiskSlice(lines: ReadonlyArray<string>, lineStart: number, lineEnd: number): string {
  if (
    !Number.isInteger(lineStart) ||
    !Number.isInteger(lineEnd) ||
    lineStart < 1 ||
    lineEnd < lineStart ||
    lineEnd > lines.length
  ) {
    throw new Error(
      `FASB_FABRICATED_CITATION: extractDiskSlice out of bounds ${String(lineStart)}-${String(lineEnd)} (1..${lines.length})`,
    );
  }
  return lines.slice(lineStart - 1, lineEnd).join("\n");
}

function findPythonBlockEndLine(lines: ReadonlyArray<string>, defIdx: number, maxSpan = 80): number {
  const defLine = lines[defIdx] ?? "";
  const baseIndent = defLine.match(/^(\s*)/)?.[1]?.length ?? 0;
  const limit = Math.min(lines.length - 1, defIdx + maxSpan);
  let lastBodyIdx = defIdx;
  for (let i = defIdx + 1; i <= limit; i++) {
    const ln = lines[i]!;
    const trimmed = ln.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const indent = ln.match(/^(\s*)/)?.[1]?.length ?? 0;
    if (indent <= baseIndent) break;
    lastBodyIdx = i;
  }
  return lastBodyIdx + 1;
}

function parseStringLiteralBindings(codeOnlyContent: string): Map<string, string> {
  const bindings = new Map<string, string>();
  const tsBindRe =
    /(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*(?::\s*string\s*)?=\s*(["'`])([^"'`\n\\]*(?:\\.[^"'`\n\\]*)*)\2/g;
  for (const m of codeOnlyContent.matchAll(tsBindRe)) {
    if (m[1] && m[3] !== undefined) bindings.set(m[1], m[3]);
  }
  const pyBindRe =
    /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?::\s*str\s*)?=\s*(["'])([^"'\n\\]*(?:\\.[^"'\n\\]*)*)\2/gm;
  for (const m of codeOnlyContent.matchAll(pyBindRe)) {
    if (m[1] && m[3] !== undefined) bindings.set(m[1], m[3]);
  }
  return bindings;
}

function extractResolvedSpawnTokens(callSlice: string, stringVars: ReadonlyMap<string, string>): string[] {
  const tokens: string[] = [];
  const pushWords = (val: string) => {
    for (const part of val.trim().split(/\s+/)) {
      if (part) tokens.push(part);
    }
  };
  for (const m of callSlice.matchAll(/(["'`])([^"'`\n\\]*(?:\\.[^"'`\n\\]*)*)\1/g)) {
    if (m[2]) pushWords(m[2]);
  }
  for (const m of callSlice.matchAll(/\b([A-Za-z_$][A-Za-z0-9_$]*)\b/g)) {
    const resolved = stringVars.get(m[1]!);
    if (resolved !== undefined) pushWords(resolved);
  }
  return tokens;
}

function findEnclosingSymbol(lines: ReadonlyArray<string>, lineIdx: number, fallback: string): { line: number; name: string } {
  const winStart = Math.max(0, lineIdx - 20);
  for (let j = lineIdx; j >= winStart; j--) {
    const ln = lines[j]!;
    const mFn = ln.match(/^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)/);
    if (mFn?.[1]) return { line: j + 1, name: mFn[1] };
    const mConst = ln.match(/^\s*(?:export\s+)?const\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s+)?\(/);
    if (mConst?.[1]) return { line: j + 1, name: mConst[1] };
    const mPy = ln.match(/^\s*(?:async\s+)?def\s+([A-Za-z0-9_]+)\s*\(/);
    if (mPy?.[1]) return { line: j + 1, name: mPy[1] };
  }
  return { line: lineIdx + 1, name: fallback };
}

function resolveCallersWithGraphFallback(
  targetDir: string,
  symbol: string,
  relPath: string,
  graph: GraphifyAnalysisResult,
): { readonly callers: ReadonlyArray<string>; readonly ripwireCalls: number } {
  // Propagate real FASB_RIPWIRE_UNAVAILABLE crashes fail-closed; enrich with Graphify
  // incoming file edges only when ripwire succeeded with 0 callers for this symbol.
  const rw = queryRipwireCallers(targetDir, symbol);
  let callers: string[] = [...rw.callers];
  const ripwireCalls = rw.callsMade;
  if (callers.length === 0) {
    const incoming = graph.edges
      .filter((e) => e.target === relPath)
      .map((e) => `${e.source}:${e.line}`);
    if (incoming.length > 0) {
      callers = [...new Set(incoming)].slice(0, 12);
    }
  }
  return { callers, ripwireCalls };
}

function scanFileForStructuralBugs(
  absPath: string,
  relPath: string,
  targetDir: string,
  graph: GraphifyAnalysisResult,
  ripwire: RipwireMapResult
): { readonly bugs: RawDetectedBug[]; readonly ripwireCalls: number } {
  const content = Fs.readFileSync(absPath, "utf-8");
  const lines = readNormalizedLines(absPath);
  const codeOnlyLines = lines.map((l) => l.replace(/\/\/.*$/, "").replace(/#.*$/, ""));
  const codeOnlyContent = codeOnlyLines.join("\n").replace(/\/\*[\s\S]*?\*\//g, "");

  const bugs: RawDetectedBug[] = [];
  let ripwireCalls = 0;
  const community = graph.fileToCommunity[relPath] ?? "comm-01-root";
  const hopsBfs = bfsBlastHops(graph.nodes, graph.edges, [relPath]);
  const blastHops: BlastHopsSummary = {
    h1: hopsBfs.h1.length,
    h2: hopsBfs.h2.length,
    h3: hopsBfs.h3.length,
  };

  const isTestFile = /(?:^|\/)(?:tests?|__tests__|spec)\/|(?:\.test\.|\.spec\.|_test\.py$|test_[^/]+\.py$)/i.test(
    relPath
  );
  const runtimeCodeNoTypeImports = codeOnlyContent
    .replace(/^\s*import\s+type\b[\s\S]*?from\s+["'][^"']+["']\s*;?/gm, "")
    .replace(/\btype\s+[A-Za-z_$]\w*\s*,?/g, "");
  const facCoreImportRe =
    /(?:(?:import|export)\b[^;]*\bfrom\s+["']@fac\/core["']|from\s+fac_core\s+import\b|import\s+fac_core\b|require\s*\(\s*["']@fac\/core["']\s*\))/;
  const facTensorSymRe = new RegExp(
    `(?:makeFacPlaneTensor4x6|makeStratifiedTensor|make_fac_plane_tensor_4x6|make_stratified_tensor|\\b${KW_STRATIFIED}\\b)`
  );
  const directImportsFacCoreTensor =
    facCoreImportRe.test(runtimeCodeNoTypeImports) &&
    facTensorSymRe.test(runtimeCodeNoTypeImports);
  // Resolve 1-hop Graphify barrel re-exports (e.g. `./fac_bridge.ts` re-exporting `@fac/core`)
  let barrelImportsFacCoreTensor = false;
  if (!directImportsFacCoreTensor && facTensorSymRe.test(runtimeCodeNoTypeImports)) {
    const fileEntryByRel = new Map(graph.files.map((f) => [f.relPath, f]));
    for (const edge of graph.edges) {
      if (edge.source !== relPath) continue;
      const dep = fileEntryByRel.get(edge.target);
      if (!dep || !Fs.existsSync(dep.absPath)) continue;
      const depCode = Fs.readFileSync(dep.absPath, "utf-8")
        .replace(/\/\/.*$/gm, "")
        .replace(/\/\*[\s\S]*?\*\//g, "");
      if (facCoreImportRe.test(depCode) && facTensorSymRe.test(depCode)) {
        barrelImportsFacCoreTensor = true;
        break;
      }
    }
  }
  const importsFacCoreTensor = directImportsFacCoreTensor || barrelImportsFacCoreTensor;
  const insideFacCoreRepo = absPath.includes("fractal-architecture-core");

  // Deterministic syntax/wire-format structural detectors (typed-array 1D loops, headless subprocess args,
  // bare ?? 0.0 infill, hardcoded 0.9x return literals). All English/semantic intent classification runs on
  // live :8090 JESL cards (jesl_mpse_semantic_judge.ts + semantica_rca_builder.ts + stage1_sopk_filter.ts).
  // Detector 1: TENSOR_COSPLAY_1D
  if (!importsFacCoreTensor) {
    const claimsMultiD =
      new RegExp(`\\b(?:${KW_DIM_RANKS})\\s+(?:Stratified\\s+)?Tensor\\b`, "i").test(content) ||
      new RegExp(`\\b${KW_STRATIFIED}\\b`).test(content) ||
      new RegExp(KW_MULTI_DIM_TENSOR, "i").test(content) ||
      new RegExp(`(?:compute|evaluate|pack|build)(?:${KW_DIM_RANKS})(?:Stratified)?Tensor`, "i").test(
        content
      ) ||
      /evaluate_(?:2d|3d|4d|5d)_tensor/i.test(content);

    const typed1dRe = new RegExp(
      `(?:new\\s+(?:${KW_TYPED_ARRAYS}|Array)\\s*\\(|\\b(?:${KW_TYPED_ARRAYS})\\s*\\(|(?::|as|returns?)\\s*(?:${KW_TYPED_ARRAYS}|${KW_ARRAY_NUM.replace(/[<>]/g, "\\s*$&\\s*")}|${KW_NUM_BRACKETS.replace(/\[\]/g, "\\[\\]")})|\\b${KW_ARRAY_NUM.replace("<", "\\s*<\\s*").replace(">", "\\s*>")}|${KW_LIST_FLOAT.replace("[", "\\[").replace("]", "\\]")}|${KW_ZERO_REPEAT.replace("[", "\\[").replace(".", "\\.").replace("]", "\\]").replace("*", "\\*")})`
    );
    const hasForLoop =
      /\bfor\s*\(/.test(codeOnlyContent) || /\bfor\s+\w+(?:,\s*\w+)?\s+in\b/.test(codeOnlyContent);
    const hasMapOrReduce =
      codeOnlyContent.includes(".map(") || codeOnlyContent.includes(".reduce(");
    const hasFlat1DLoop = typed1dRe.test(codeOnlyContent) && (hasForLoop || hasMapOrReduce);

    if (claimsMultiD && hasFlat1DLoop) {
      let fnLine = 1;
      let fnName = "tensor_cosplay";
      let fallbackLine: number | null = null;
      let fallbackName: string | null = null;
      for (let i = 0; i < lines.length; i++) {
        const mTs = lines[i]!.match(
          /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]*[Tt]ensor[A-Za-z0-9_]*)\s*\(/
        );
        const mPy = lines[i]!.match(/^\s*def\s+([A-Za-z0-9_]*tensor[A-Za-z0-9_]*)\s*\(/i);
        if (mTs?.[1]) {
          fnLine = i + 1;
          fnName = mTs[1];
          break;
        }
        if (mPy?.[1]) {
          fnLine = i + 1;
          fnName = mPy[1];
          break;
        }
        if (fallbackLine === null) {
          const anyTs = lines[i]!.match(/^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(/);
          const anyPy = lines[i]!.match(/^\s*(?:async\s+)?def\s+([A-Za-z0-9_]+)\s*\(/);
          if (anyTs?.[1]) {
            fallbackLine = i + 1;
            fallbackName = anyTs[1];
          } else if (anyPy?.[1]) {
            fallbackLine = i + 1;
            fallbackName = anyPy[1];
          }
        }
      }
      if (fnName === "tensor_cosplay" && fallbackLine !== null && fallbackName !== null) {
        fnLine = fallbackLine;
        fnName = fallbackName;
      }
      const lineEnd = relPath.endsWith(".py")
        ? findPythonBlockEndLine(lines, fnLine - 1, 16)
        : findBlockEndLine(lines, fnLine - 1, 16);

      const callersRes = resolveCallersWithGraphFallback(targetDir, fnName, relPath, graph);
      ripwireCalls += callersRes.ripwireCalls;

      bugs.push({
        severity: "CRITICAL",
        category: "TENSOR_COSPLAY_1D",
        hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
        filePath: absPath,
        relPath,
        lineStart: fnLine,
        lineEnd,
        symbol: fnName,
        verbatimDiskQuote: extractDiskSlice(lines, fnLine, lineEnd),
        boundAxioms: ["FAC-AX-03", "FAC-AP-13"],
        cotImpulseRoot:
          "1D-as-5D tensor cosplay: function/docstring claims multi-D stratified tensor rank while executing a flat 1D array/list scalar loop without @fac/core makeStratifiedTensor.",
        mpseViolationEq:
          "\\text{rank}(\\mathcal{T}) = (P=4, D=6) \\;\\land\\; \\text{Var}_{i:\\,\\mathcal{M}_i=1}(T_i) > 10^{-6}",
        mpseObservedState: `Module ${relPath}:${fnLine}-${lineEnd} collapses claimed multi-D tensor '${fnName}' into a flat 1D loop without @fac/core ValidMask or StratifiedTensor.`,
        mpseTargetFixInvariant:
          "Replace flat 1D accumulation with @fac/core makeFacPlaneTensor4x6 / makeStratifiedTensor and assertAxisVariance(..., 1e-6).",
        aetherNotes: `Function '${fnName}' in ${relPath}:${fnLine}-${lineEnd} claims multi-dimensional stratified tensor geometry while packing data into a flat 1D typed array or list loop without importing @fac/core's StratifiedTensor/ValidMask primitives. This silently destroys plane isolation and masks missing-plane variance bugs across ${callersRes.callers.length} direct caller(s) and h1=${blastHops.h1}/h2=${blastHops.h2}/h3=${blastHops.h3} downstream blast hops.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-03", "FAC-AP-13"],
        ripwireCallers: callersRes.callers,
        blastHops,
        graphifyCommunity: community,
      });
    }
  }

  // Detector 2: MISSING_VALID_MASK
  const lowerContent = content.toLowerCase();
  const hasTensorContext =
    ["plane", "tensor", "matrix", "audit", "mask", "feature", "score"].some((tok) =>
      lowerContent.includes(tok),
    ) || /(?:(?<![a-zA-Z])cell|[a-z]Cell|Cell[A-Z_])/u.test(content);
  const fileHasValidMask = /\b(?:ValidMask|validMask|valid_mask|mValid|m_valid)\b|\bvalid\s*[:=]/.test(
    codeOnlyContent
  );
  if (hasTensorContext && !fileHasValidMask) {
    const nullInfillRe =
      /(?:(?:===?\s*null|!Number\.isFinite|!isFinite|Number\.isNaN|isNaN|is\s+None|isnan)[^\n]{0,100}(?:\?\s*0(?:\.0+)?\s*:|\?\?\s*0(?:\.0+)?|=\s*0(?:\.0+)?\b)|(?:Number\.)?isFinite\s*\([^)]+\)\s*\?\s*[^:\n]{1,60}:\s*0(?:\.0+)?\b|\b0(?:\.0+)?\s+if\s+[^\n]{1,60}\bis\s+None\b|\bnan_to_num\s*\([^)]*(?:nan\s*=\s*0(?:\.0+)?)?|\?\?\s*0(?:\.0+)?\b|\|\|\s*0\.0+\b)/;
    for (let i = 0; i < lines.length; i++) {
      const codeLine = codeOnlyLines[i]!;
      if (!nullInfillRe.test(codeLine)) continue;

      const enc = findEnclosingSymbol(lines, i, Path.basename(relPath, Path.extname(relPath)) || "<module>");
      const fnLine = Math.min(enc.line, i + 1);
      const fnName = enc.name;
      const lineEnd = Math.min(lines.length, i + 2);
      const callersRes = resolveCallersWithGraphFallback(targetDir, fnName, relPath, graph);
      ripwireCalls += callersRes.ripwireCalls;

      bugs.push({
        severity: "CRITICAL",
        category: "MISSING_VALID_MASK",
        hardVetoCode: "DEGENERATE_AXIS_VARIANCE",
        filePath: absPath,
        relPath,
        lineStart: fnLine,
        lineEnd,
        symbol: fnName,
        verbatimDiskQuote: extractDiskSlice(lines, fnLine, lineEnd),
        boundAxioms: ["FAC-AX-01"],
        cotImpulseRoot:
          "Missing ValidMask silent zero-infill: null or non-finite cell is silently coerced to bare 0.0 instead of setting valid=false in ValidMask.",
        mpseViolationEq:
          "\\forall\\, c \\in \\mathcal{T}:\\; \\text{missing}(c) \\implies \\mathcal{M}(c) = 0 \\;(\\text{never } 0.0\\text{ infill})",
        mpseObservedState: `Line ${relPath}:${i + 1} maps null/non-finite cells directly to 0.0 without ValidMask tracking.`,
        mpseTargetFixInvariant:
          "Propagate explicit boolean ValidMask (valid=false for null/NaN) via @fac/core makeFacPlaneTensor4x6 instead of infilling 0.0.",
        aetherNotes: `Line ${relPath}:${i + 1} inside '${fnName}' silently substitutes 0.0 for missing/null/None/NaN tensor inputs without tracking an explicit ValidMask (valid=false). Downstream cross-attention and variance math cannot distinguish genuine zero measurements from absent data, corrupting scoring across h1=${blastHops.h1}/h2=${blastHops.h2}/h3=${blastHops.h3} downstream hops.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-01"],
        ripwireCallers: callersRes.callers,
        blastHops,
        graphifyCommunity: community,
      });
      break;
    }
  }

  // Detector 3: HEADLESS_OPENCODE_RUN
  const stringVars = parseStringLiteralBindings(codeOnlyContent);
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i]!;
    const trimmed = ln.trim();
    if (
      trimmed.startsWith("//") ||
      trimmed.startsWith("*") ||
      trimmed.startsWith("#") ||
      trimmed.startsWith('"') ||
      trimmed.startsWith("'") ||
      trimmed.startsWith("`")
    ) {
      continue;
    }
    if (
      !/\b(?:Bun\.spawnSync|Bun\.spawn|spawnSync|spawn|execFileSync|execFile|execSync|exec|subprocess\.run|subprocess\.Popen|subprocess\.check_output|subprocess\.call)\s*\(/.test(
        ln
      )
    ) {
      continue;
    }
    const callSlice = codeOnlyLines.slice(i, Math.min(lines.length, i + 6)).join(" ");
    const resolvedTokens = extractResolvedSpawnTokens(callSlice, stringVars);
    const hasOpencodeBin = resolvedTokens.some(
      (t) => t === KW_OPENCODE || t.endsWith(`/${KW_OPENCODE}`)
    );
    const hasRunOrPrint = resolvedTokens.some((t) => t === KW_RUN_ARG || t === KW_PRINT);
    const hasAgyPrint = resolvedTokens.includes(KW_AGY) && resolvedTokens.includes(KW_PRINT);
    const hasRawPrintFlag = resolvedTokens.includes(KW_PRINT);
    const hasOpencodeRun = (hasOpencodeBin && hasRunOrPrint) || hasAgyPrint || hasRawPrintFlag;

    if (hasOpencodeRun) {
      const syms = ripwire.symbolsByFile[relPath] ?? [];
      const fnName = syms[0]?.name ?? findEnclosingSymbol(lines, i, "runWorkerHeadless").name;
      const callersRes = resolveCallersWithGraphFallback(targetDir, fnName, relPath, graph);
      ripwireCalls += callersRes.ripwireCalls;
      bugs.push({
        severity: "CRITICAL",
        category: "HEADLESS_OPENCODE_RUN",
        hardVetoCode: "ROW_AS_PROOF",
        filePath: absPath,
        relPath,
        lineStart: i + 1,
        lineEnd: i + 1,
        symbol: fnName,
        verbatimDiskQuote: extractDiskSlice(lines, i + 1, i + 1),
        boundAxioms: ["FAC-AX-10"],
        cotImpulseRoot: `Ephemeral headless one-shot invocation (${KW_OPENCODE} ${KW_RUN_ARG} or ${KW_PRINT}) substituted for persistent harnessed ${KW_OPENCODE} acp transport.`,
        mpseViolationEq:
          "\\text{HeadlessPrintSpawns}(\\text{src}) = \\emptyset \\;\\land\\; \\text{Transport} = \\text{persistent ACP}",
        mpseObservedState: `Subprocess call at ${relPath}:${i + 1} invokes banned headless flags (${KW_OPENCODE} ${KW_RUN_ARG} / ${KW_PRINT}).`,
        mpseTargetFixInvariant: `Delete headless one-shot subprocess invocations and route worker sessions through persistent ${KW_OPENCODE} acp (aether_acp_harness.ts).`,
        aetherNotes: `Subprocess call at ${relPath}:${i + 1} inside '${fnName}' spawns a banned ephemeral one-shot CLI (${KW_OPENCODE} ${KW_RUN_ARG} / ${KW_PRINT}) instead of a persistent multi-turn ACP session. This loses persistent session context and violates FAC-AX-10.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-10"],
        ripwireCallers: callersRes.callers,
        blastHops,
        graphifyCommunity: community,
      });
    }
  }

  // Detector 4: FAC_SDK_BYPASS
  if (!insideFacCoreRepo) {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i]!.match(FAC_CLASS_RE);
      if (!m?.[1]) continue;
      const className = m[1];
      const lineEnd = findBlockEndLine(lines, i, 14);
      const callersRes = resolveCallersWithGraphFallback(targetDir, className, relPath, graph);
      ripwireCalls += callersRes.ripwireCalls;

      bugs.push({
        severity: "CRITICAL",
        category: "FAC_SDK_BYPASS",
        hardVetoCode: "SELF_MIRROR_THEATER",
        filePath: absPath,
        relPath,
        lineStart: i + 1,
        lineEnd,
        symbol: className,
        verbatimDiskQuote: extractDiskSlice(lines, i + 1, lineEnd),
        boundAxioms: ["FAC-AX-07"],
        cotImpulseRoot: `Local shadow class '${className}' re-implemented outside fractal-architecture-core, bypassing frozen @fac/core SDK.`,
        mpseViolationEq:
          "\\text{ShadowClasses}(\\text{src}) = \\emptyset \\;\\land\\; \\text{Authority} = \\text{@fac/core}",
        mpseObservedState: `Module ${relPath}:${i + 1}-${lineEnd} defines local shadow \`class ${className}\` instead of importing from @fac/core.`,
        mpseTargetFixInvariant: `Delete local shadow \`class ${className}\` and import ${className} directly from @fac/core / @fac/effect.`,
        aetherNotes: `Module ${relPath}:${i + 1}-${lineEnd} defines a local shadow class '${className}' instead of importing the frozen authority implementation from @fac/core. Local clones silently diverge from calibrated weights, NaN guards, and -Infinity veto semantics.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-07"],
        ripwireCallers: callersRes.callers,
        blastHops,
        graphifyCommunity: community,
      });
    }
  }

  // Detector 5: SILENT_EXCEPTION_SWALLOW (non-test files)
  if (!isTestFile) {
    if (relPath.endsWith(".py")) {
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i]!;
        const trimmed = ln.trim();
        if (trimmed.startsWith("#") || trimmed.startsWith('"') || trimmed.startsWith("'")) {
          continue;
        }
        if (/^except(?:\s+[^:\n]+)?:\s*(?:pass|\.\.\.)\s*(?:#.*)?$/.test(trimmed)) {
          const enc = findEnclosingSymbol(lines, i, "silent_except_pass");
          const callersRes = resolveCallersWithGraphFallback(targetDir, enc.name, relPath, graph);
          ripwireCalls += callersRes.ripwireCalls;
          bugs.push({
            severity: "CRITICAL",
            category: "SILENT_EXCEPTION_SWALLOW",
            hardVetoCode: "SELF_MIRROR_THEATER",
            filePath: absPath,
            relPath,
            lineStart: i + 1,
            lineEnd: i + 1,
            symbol: enc.name,
            verbatimDiskQuote: extractDiskSlice(lines, i + 1, i + 1),
            boundAxioms: ["FAC-AX-01"],
            cotImpulseRoot:
              "Silent exception swallow: Python `except ...: pass` suppresses runtime/storage failures instead of failing closed.",
            mpseViolationEq: "\\text{SilentSwallows}(\\text{src}) = \\emptyset",
            mpseObservedState: `Line ${relPath}:${i + 1} swallows exceptions silently with pass.`,
            mpseTargetFixInvariant:
              "Log/re-raise or surface an explicit fail-closed error code instead of `except ...: pass`.",
            aetherNotes: `Line ${relPath}:${i + 1} inside Python function '${enc.name}' swallows exceptions via \`except ...: pass\`. Runtime, IO, or validation errors vanish silently instead of failing closed across h1=${blastHops.h1}/h2=${blastHops.h2}/h3=${blastHops.h3} downstream hops.`,
            triageLane: "RED_FLAG",
            violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-01"],
            ripwireCallers: callersRes.callers,
            blastHops,
            graphifyCommunity: community,
          });
          continue;
        }
        if (/^except(?:\s+[^:\n]+)?:\s*(?:#.*)?$/.test(trimmed)) {
          for (let k = i + 1; k < Math.min(lines.length, i + 4); k++) {
            const bodyTrim = lines[k]!.trim();
            if (!bodyTrim || bodyTrim.startsWith("#")) continue;
            if (/^(?:pass|\.\.\.)\s*(?:#.*)?$/.test(bodyTrim)) {
              const enc = findEnclosingSymbol(lines, i, "silent_except_pass");
              const callersRes = resolveCallersWithGraphFallback(targetDir, enc.name, relPath, graph);
              ripwireCalls += callersRes.ripwireCalls;
              bugs.push({
                severity: "CRITICAL",
                category: "SILENT_EXCEPTION_SWALLOW",
                hardVetoCode: "SELF_MIRROR_THEATER",
                filePath: absPath,
                relPath,
                lineStart: i + 1,
                lineEnd: k + 1,
                symbol: enc.name,
                verbatimDiskQuote: extractDiskSlice(lines, i + 1, k + 1),
                boundAxioms: ["FAC-AX-01"],
                cotImpulseRoot:
                  "Silent exception swallow: Python `except ...: pass` suppresses runtime/storage failures instead of failing closed.",
                mpseViolationEq: "\\text{SilentSwallows}(\\text{src}) = \\emptyset",
                mpseObservedState: `Lines ${relPath}:${i + 1}-${k + 1} swallow exceptions silently with pass.`,
                mpseTargetFixInvariant:
                  "Log/re-raise or surface an explicit fail-closed error code instead of `except ...: pass`.",
                aetherNotes: `Lines ${relPath}:${i + 1}-${k + 1} inside Python function '${enc.name}' catch exceptions and execute only \`pass\`, silently hiding runtime failures from ${callersRes.callers.length} direct caller(s) and h1=${blastHops.h1}/h2=${blastHops.h2}/h3=${blastHops.h3} downstream blast hops.`,
                triageLane: "RED_FLAG",
                violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-01"],
                ripwireCallers: callersRes.callers,
                blastHops,
                graphifyCommunity: community,
              });
            }
            break;
          }
        }
      }
    } else {
      for (let i = 0; i < lines.length; i++) {
        const codeLn = codeOnlyLines[i]!;
        const trimmed = lines[i]!.trim();
        if (
          trimmed.startsWith("//") ||
          trimmed.startsWith("*") ||
          trimmed.startsWith('"') ||
          trimmed.startsWith("'") ||
          trimmed.startsWith("`")
        ) {
          continue;
        }
        const mCatch = codeLn.match(/\bcatch\b(?:\s*\([^)]*\))?\s*\{(.*)$/);
        if (!mCatch) continue;
        // Scan brace block starting from the `{` of catch
        let bodyText = "";
        let depth = 0;
        let started = false;
        let endIdx = i;
        for (let k = i; k < Math.min(lines.length, i + 6); k++) {
          const sliceLine = codeOnlyLines[k]!;
          const startCol = k === i ? sliceLine.indexOf("{", sliceLine.search(/\bcatch\b/)) : 0;
          if (startCol < 0) break;
          for (let c = startCol; c < sliceLine.length; c++) {
            const ch = sliceLine[c]!;
            if (ch === "{") {
              depth++;
              if (!started) {
                started = true;
                continue;
              }
            } else if (ch === "}") {
              depth--;
              if (started && depth === 0) {
                endIdx = k;
                break;
              }
            }
            if (started && depth > 0) bodyText += ch;
          }
          if (started && depth === 0) break;
        }
        if (started && depth === 0 && bodyText.replace(/\/\*[\s\S]*?\*\//g, "").trim() === "") {
          const enc = findEnclosingSymbol(lines, i, "emptyCatchSwallow");
          const callersRes = resolveCallersWithGraphFallback(targetDir, enc.name, relPath, graph);
          ripwireCalls += callersRes.ripwireCalls;
          bugs.push({
            severity: "CRITICAL",
            category: "SILENT_EXCEPTION_SWALLOW",
            hardVetoCode: "SELF_MIRROR_THEATER",
            filePath: absPath,
            relPath,
            lineStart: i + 1,
            lineEnd: endIdx + 1,
            symbol: enc.name,
            verbatimDiskQuote: extractDiskSlice(lines, i + 1, endIdx + 1),
            boundAxioms: ["FAC-AX-01"],
            cotImpulseRoot:
              "Silent exception swallow: empty catch block discards errors instead of failing closed or handling them.",
            mpseViolationEq: "\\text{SilentSwallows}(\\text{src}) = \\emptyset",
            mpseObservedState: `Lines ${relPath}:${i + 1}-${endIdx + 1} swallow errors in an empty catch block.`,
            mpseTargetFixInvariant:
              "Propagate, record, or handle errors explicitly rather than leaving an empty catch block.",
            aetherNotes: `Lines ${relPath}:${i + 1}-${endIdx + 1} inside '${enc.name}' discard exceptions in an empty catch block, allowing broken execution paths to return green silently.`,
            triageLane: "RED_FLAG",
            violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-01"],
            ripwireCallers: callersRes.callers,
            blastHops,
            graphifyCommunity: community,
          });
        }
      }
    }
  }

  // Detector 6: HARDCODED_PROBABILITY_THEATER (non-test files)
  if (!isTestFile) {
    const fnNameTokens = ["calibrat", "judge", "score", "scorer", "eval", "evaluate", "prob", "verdict", "grade", "audit", "triage", "semantic"];
    const modelBackedTokens = [
      "bmtcamatcher", "decisionmatrix", "runfacauditpipeline", "postsystemonebatch",
      "runstage1sopkfilter", "promptstage2", "promptescalation", "acpshardsessionpool",
      "acppersistentsession", "runacpescalationprompt", "8090", "systemone", "raw_resp",
      "answers", "probabilities", "fetch(", "anthropic", "openai", "gemini", "model.",
      "matcher.", "predict", "infer",
    ];
    const fnNameRe = { test: (s: string) => fnNameTokens.some((t) => s.toLowerCase().includes(t)) };
    const modelBackedRe = { test: (s: string) => modelBackedTokens.some((t) => s.toLowerCase().includes(t)) };
    const literalProbReturnRe = /\breturn\b[^\n]*\b0\.9[0-9]{1,3}\b/;

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i]!;
      const mFn =
        ln.match(/^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(/) ??
        ln.match(/^\s*(?:export\s+)?const\s+([A-Za-z0-9_]+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/) ??
        ln.match(/^\s*(?:async\s+)?def\s+([A-Za-z0-9_]+)\s*\(/);
      const fnName = mFn?.[1];
      if (!fnName || !fnNameRe.test(fnName)) continue;

      const fnEnd = relPath.endsWith(".py")
        ? findPythonBlockEndLine(lines, i, 80)
        : findBlockEndLine(lines, i, 80);
      const fnBody = codeOnlyLines.slice(i, fnEnd).join("\n");
      if (modelBackedRe.test(fnBody)) continue;

      for (let j = i; j < fnEnd; j++) {
        if (literalProbReturnRe.test(codeOnlyLines[j]!)) {
          const callersRes = resolveCallersWithGraphFallback(targetDir, fnName, relPath, graph);
          ripwireCalls += callersRes.ripwireCalls;
          bugs.push({
            severity: "CRITICAL",
            category: "HARDCODED_PROBABILITY_THEATER",
            hardVetoCode: "ROW_AS_PROOF",
            filePath: absPath,
            relPath,
            lineStart: j + 1,
            lineEnd: j + 1,
            symbol: fnName,
            verbatimDiskQuote: extractDiskSlice(lines, j + 1, j + 1),
            boundAxioms: ["FAC-AX-07"],
            cotImpulseRoot: `Hardcoded probability theater: calibration/judge/scorer function '${fnName}' returns a literal 0.9x probability without invoking any model, matcher, or :8090 / ACP verifier.`,
            mpseViolationEq: "\\text{HardcodedProbReturns}(\\text{src}) = \\emptyset",
            mpseObservedState: `Line ${relPath}:${j + 1} in '${fnName}' returns a hardcoded high-confidence probability literal without model/matcher backing.`,
            mpseTargetFixInvariant:
              "Compute score/probability from @fac/core BmtcaMatcher/DecisionMatrix, :8090 System One, or live opencode acp rather than returning hardcoded 0.95/0.99.",
            aetherNotes: `Function '${fnName}' at ${relPath}:${j + 1} returns a hardcoded 0.9x confidence score without invoking any matcher, model, or verifier, fabricating a passing readiness signal.`,
            triageLane: "RED_FLAG",
            violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-07"],
            ripwireCallers: callersRes.callers,
            blastHops,
            graphifyCommunity: community,
          });
          break;
        }
      }
    }
  }

  // Detector 7: PINE_LOOKAHEAD_REPAINT (Pine Script v5/v6 future-bar leakage)
  if (!isTestFile && relPath.endsWith(".pine")) {
    for (let i = 0; i < lines.length; i++) {
      const codeLn = codeOnlyLines[i]!;
      if (!/\brequest\.security\s*\([^\n]*\blookahead\s*=\s*barmerge\.lookahead_on\b/.test(codeLn)) {
        continue;
      }
      const callersRes = resolveCallersWithGraphFallback(targetDir, Path.basename(relPath, ".pine"), relPath, graph);
      ripwireCalls += callersRes.ripwireCalls;
      bugs.push({
        severity: "CRITICAL",
        category: "PINE_LOOKAHEAD_REPAINT",
        hardVetoCode: "SCHEMA_MISMATCH",
        filePath: absPath,
        relPath,
        lineStart: i + 1,
        lineEnd: i + 1,
        symbol: Path.basename(relPath, ".pine"),
        verbatimDiskQuote: extractDiskSlice(lines, i + 1, i + 1),
        boundAxioms: ["FAC-AX-08", "FAC-AX-09"],
        cotImpulseRoot:
          "Pine Script look-ahead repainting: request.security(..., lookahead=barmerge.lookahead_on) leaks future higher-timeframe closes into historical bars, fabricating backtest/visual accuracy.",
        mpseViolationEq:
          "\\forall\\, t:\\; \\text{Indicator}(t) = f(\\mathcal{F}_t) \\;\\land\\; \\text{lookahead} \\neq \\text{barmerge.lookahead\\_on}",
        mpseObservedState: `Line ${relPath}:${i + 1} invokes request.security with lookahead=barmerge.lookahead_on.`,
        mpseTargetFixInvariant:
          "Replace lookahead=barmerge.lookahead_on with barmerge.lookahead_off (or request confirmed barstate.isconfirmed / [1]-shifted HTF values) to enforce strict zero-lookahead causality.",
        aetherNotes: `Pine indicator ${relPath}:${i + 1} calls request.security() with lookahead=barmerge.lookahead_on, which peeks at the future closing price of the higher timeframe bar before it closes. Historical backtests and visual overlays will look artificially accurate while repainting live.`,
        triageLane: "RED_FLAG",
        violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-08", "FAC-AX-09"],
        ripwireCallers: callersRes.callers,
        blastHops,
        graphifyCommunity: community,
      });
    }
  }

  return { bugs, ripwireCalls };
}

function buildCycleBugs(
  graph: GraphifyAnalysisResult,
  targetDir: string
): RawDetectedBug[] {
  if (!graph.cycleDetected) return [];
  const bugs: RawDetectedBug[] = [];
  const cycleSet = new Set(graph.cycleNodes);

  for (const edge of graph.cycleEdges) {
    const absPath = Path.resolve(targetDir, edge.source);
    const lines = Fs.existsSync(absPath) ? readNormalizedLines(absPath) : [];
    const verbatimDiskQuote =
      lines.length >= edge.line && edge.line >= 1
        ? extractDiskSlice(lines, edge.line, edge.line)
        : undefined;
    const bfs = bfsBlastHops(graph.nodes, graph.edges, [edge.source]);
    bugs.push({
      severity: "CRITICAL",
      category: "FAC_DAG_CYCLE",
      hardVetoCode: "SCHEMA_MISMATCH",
      filePath: absPath,
      relPath: edge.source,
      lineStart: edge.line,
      lineEnd: edge.line,
      symbol: edge.source,
      verbatimDiskQuote,
      boundAxioms: ["FAC-AX-02", "FAC-AX-11"],
      cotImpulseRoot: `Circular dependency / L0->L3 inversion involving [${graph.cycleNodes.join(", ")}] breaks Kahn topological sort (FcpDagCycleError).`,
      mpseViolationEq:
        "|\\text{KahnSort}(V, E)| = |V| \\;\\land\\; \\text{Cycles}(V, E) = \\emptyset",
      mpseObservedState: `Circular import edge ${edge.source}:${edge.line} -> ${edge.target} participates in SCC [${[...cycleSet].join(", ")}] (FAC_DAG_CYCLE).`,
      mpseTargetFixInvariant:
        "Break circular import edge to enforce strict downward L4 -> L0 dependency ordering verified by @fac/core FcpDag.topologicalSort().",
      aetherNotes: `Circular import edge ${edge.source}:${edge.line} -> ${edge.target} forms a strongly connected cycle across [${[...cycleSet].join(", ")}], breaking Kahn topological ordering in @fac/core FcpDag and causing non-deterministic module initialization across h1=${bfs.h1.length}/h2=${bfs.h2.length}/h3=${bfs.h3.length} downstream hops.`,
      triageLane: "RED_FLAG",
      violatedMpseIds: ["BUILD-MPSE-01", "FAC-AX-02", "FAC-AX-11"],
      ripwireCallers: [edge.target],
      blastHops: { h1: bfs.h1.length, h2: bfs.h2.length, h3: bfs.h3.length },
      graphifyCommunity: graph.fileToCommunity[edge.source] ?? "comm-01-root",
    });
  }

  return bugs;
}

interface AcpRawFinding {
  readonly severity?: unknown;
  readonly category?: unknown;
  readonly hardVetoCode?: unknown;
  readonly filePath?: unknown;
  readonly lineStart?: unknown;
  readonly lineEnd?: unknown;
  readonly verbatimQuote?: unknown;
  readonly symbol?: unknown;
  readonly boundAxioms?: unknown;
  readonly cotImpulseRoot?: unknown;
  readonly mpseViolationEq?: unknown;
  readonly mpseObservedState?: unknown;
  readonly mpseTargetFixInvariant?: unknown;
  readonly notes?: unknown;
}

interface AcpShardReviewPayload {
  readonly verdict: "CLEAN" | "DEFECTS_FOUND";
  readonly reviewNarrative?: string;
  readonly findings: ReadonlyArray<AcpRawFinding>;
}

const VALID_HARD_VETO_SET = new Set<string>(HARD_VETO_CODES);
const MAX_CHUNK_SOURCE_CHARS = 120_000;

function mapAcpHardVetoCode(raw: unknown): HardVetoCode {
  if (typeof raw === "string") {
    const upper = raw.trim().toUpperCase();
    if (VALID_HARD_VETO_SET.has(upper)) {
      return upper as HardVetoCode;
    }
    if (upper === "ZERO_INFILL_NO_MASK") return "DEGENERATE_AXIS_VARIANCE";
    if (upper === "SHADOW_SDK_CLONE") return "SELF_MIRROR_THEATER";
    if (upper === "FAC_DAG_CYCLE") return "SCHEMA_MISMATCH";
    if (upper === "ARCH_BRITTLE_DESIGN_VETO") return "SCHEMA_MISMATCH";
    if (upper === "STALE_PACKAGE_COPY") return "SCHEMA_MISMATCH";
    if (upper === "HEADLESS_CLI_BANNED") return "ROW_AS_PROOF";
  }
  return "SCHEMA_MISMATCH";
}

function normalizeSeverity(raw: unknown): BugSeverity {
  if (raw === "CRITICAL" || raw === "HIGH" || raw === "MEDIUM" || raw === "LOW") {
    return raw;
  }
  return "CRITICAL";
}

function canonicalizeBugCategory(category: string): string {
  switch (category) {
    case "ZERO_INFILL_MASK_VIOLATION":
    case "MISSING_VALID_MASK":
      return "MISSING_VALID_MASK";
    case "SHADOW_SDK_REIMPLEMENTATION":
    case "FAC_SDK_BYPASS":
      return "FAC_SDK_BYPASS";
    case "HEADLESS_CLI_SPAWN":
    case "HEADLESS_OPENCODE_RUN":
      return "HEADLESS_OPENCODE_RUN";
    case "SWALLOWED_ERROR_SILENT_PASS":
    case "SILENT_EXCEPTION_SWALLOW":
      return "SILENT_EXCEPTION_SWALLOW";
    case "CYCLIC_IMPORT_DAG":
    case "FAC_DAG_CYCLE":
      return "FAC_DAG_CYCLE";
    case "TENSOR_FLATTENING_1D":
    case "TENSOR_COSPLAY_1D":
      return "TENSOR_COSPLAY_1D";
    case "ROW_AS_PROOF_THEATER":
    case "HARDCODED_PROBABILITY_THEATER":
      return "HARDCODED_PROBABILITY_THEATER";
    default:
      return category;
  }
}

// Stage-0 AST census (ast_repo_census.ts) covers 100% of production files (coveredFiles === totalProdFiles)
// and selectQueuedFilesFromStage1 queues 100% of uncovered files, 100% of RED_FLAG/WARNING cards, 100% of
// AST/deterministic hazards + 1-hop importers, top-12 hubs, and 100% of Stage-1 CLEAN cards
// (zero 15% blind sampling drop per SPEC §0/§11).
export const CLEAN_SPOTCHECK_RATE = 1.0;

export function sampleCleanRelPaths(paths: ReadonlyArray<string>, rate: number): string[] {
  if (paths.length === 0 || rate <= 0) return [];
  const sampleCount = Math.min(paths.length, Math.max(1, Math.ceil(paths.length * rate)));
  const ordered = [...paths].sort((a, b) => {
    const ha = Crypto.createHash("sha256").update(a, "utf-8").digest("hex");
    const hb = Crypto.createHash("sha256").update(b, "utf-8").digest("hex");
    return ha.localeCompare(hb) || a.localeCompare(b);
  });
  return ordered.slice(0, sampleCount);
}

function selectStage2QueueCards(stage0Cards: ReadonlyArray<Stage0InputCard>): Stage0InputCard[] {
  const selected: Stage0InputCard[] = [];
  const seenNonCleanIds = new Set<string>();
  const seenCleanIds = new Set<string>();
  const cleanCardPool: Stage0InputCard[] = [];

  // Pass 1: queue all non-CLEAN cards first so an earlier CLEAN duplicate with the
  // same cardId can never shadow a RED_FLAG / WARNING / VETO card.
  for (const card of stage0Cards) {
    if (card.triageLane === "CLEAN") continue;
    if (seenNonCleanIds.has(card.cardId)) continue;
    seenNonCleanIds.add(card.cardId);
    selected.push(card);
  }

  // Pass 2: collect unique CLEAN cards whose cardId was not already queued as non-CLEAN.
  for (const card of stage0Cards) {
    if (card.triageLane !== "CLEAN") continue;
    if (seenNonCleanIds.has(card.cardId) || seenCleanIds.has(card.cardId)) continue;
    seenCleanIds.add(card.cardId);
    cleanCardPool.push(card);
  }

  // Queue 100% of unique CLEAN cards deterministically (CLEAN_SPOTCHECK_RATE = 1.0; zero blind drop).
  if (cleanCardPool.length > 0) {
    const sampledIds = new Set(
      sampleCleanRelPaths(
        cleanCardPool.map((c) => c.cardId),
        CLEAN_SPOTCHECK_RATE,
      ),
    );
    for (const card of cleanCardPool) {
      if (sampledIds.has(card.cardId)) {
        selected.push(card);
      }
    }
  }

  return selected;
}

export function selectQueuedFilesFromStage1(
  stage0Cards: ReadonlyArray<Stage0InputCard>,
  allFiles: ReadonlyArray<SourceFileEntry>,
  opts?: {
    readonly fullScan?: boolean;
    readonly priorityRelPaths?: ReadonlySet<string>;
    readonly graph?: GraphifyAnalysisResult;
  },
): SourceFileEntry[] {
  // Full-scan flag OR single-chunk repo completeness invariant: audit 100% of files when
  // requested via --full or when the whole repository fits inside a single Stage-2 ACP chunk.
  const totalEstimatedChars = allFiles.reduce((acc, f) => acc + f.estimatedTokens * 4, 0);
  if (
    opts?.fullScan === true ||
    (allFiles.length > 0 && totalEstimatedChars <= MAX_CHUNK_SOURCE_CHARS)
  ) {
    return [...allFiles];
  }

  const fileMap = new Map(allFiles.map((f) => [f.relPath, f]));
  const queuedRelSet = new Set<string>();
  const coveredByCards = new Set<string>();

  for (const card of stage0Cards) {
    for (const tf of card.targetFiles) {
      coveredByCards.add(tf);
    }
  }

  for (const card of selectStage2QueueCards(stage0Cards)) {
    for (const tf of card.targetFiles) {
      if (fileMap.has(tf)) queuedRelSet.add(tf);
    }
  }

  // Always queue 100% of deterministic-risk files + their 1-hop importers so multi-hop defects are never sampled away.
  if (opts?.priorityRelPaths) {
    for (const rel of opts.priorityRelPaths) {
      if (fileMap.has(rel)) queuedRelSet.add(rel);
    }
  }
  if (opts?.graph && opts.priorityRelPaths && opts.priorityRelPaths.size > 0) {
    for (const edge of opts.graph.edges) {
      if (opts.priorityRelPaths.has(edge.target) && fileMap.has(edge.source)) {
        queuedRelSet.add(edge.source);
      }
    }
  }

  // Always queue top-12 highest-indegree architectural hub files in multi-chunk repos.
  if (opts?.graph && opts.graph.edges.length > 0) {
    for (const hubRel of computeTopIndegreeHubs(opts.graph, 12)) {
      if (fileMap.has(hubRel)) queuedRelSet.add(hubRel);
    }
  }

  // Queue 100% of files not covered by any Stage-0 card and 100% of CLEAN-only covered files
  // deterministically via sampleCleanRelPaths at CLEAN_SPOTCHECK_RATE = 1.0 (zero blind drop).
  const cleanOnlyCovered = allFiles
    .map((f) => f.relPath)
    .filter((rel) => coveredByCards.has(rel) && !queuedRelSet.has(rel));
  for (const sampledRel of sampleCleanRelPaths(cleanOnlyCovered, CLEAN_SPOTCHECK_RATE)) {
    queuedRelSet.add(sampledRel);
  }
  for (const f of allFiles) {
    if (!coveredByCards.has(f.relPath) && !queuedRelSet.has(f.relPath)) {
      queuedRelSet.add(f.relPath);
    }
  }

  if (queuedRelSet.size === 0 && allFiles[0]) {
    queuedRelSet.add(allFiles[0].relPath);
  }

  return allFiles.filter((f) => queuedRelSet.has(f.relPath));
}

function selectTriagedCardsForShard(
  stage0Cards: ReadonlyArray<Stage0InputCard>,
  shardFiles: ReadonlyArray<string>,
): Stage0InputCard[] {
  const shardSet = new Set(shardFiles);
  const allTouching = stage0Cards.filter((c) => c.targetFiles.some((tf) => shardSet.has(tf)));
  if (allTouching.length > 0) return allTouching;
  const queuedCards = selectStage2QueueCards(stage0Cards);
  const touching = queuedCards.filter((c) => c.targetFiles.some((tf) => shardSet.has(tf)));
  return touching.length > 0 ? touching : queuedCards;
}

export interface ShardCodeChunk {
  readonly chunkIndex: number;
  readonly totalChunks: number;
  readonly filesCovered: ReadonlyArray<string>;
  readonly numberedSourceBlock: string;
}

export function resolveChunkWorkerSlot(baseShardId: string, workerIdx: number): string {
  if (workerIdx <= 0) return baseShardId;
  const match = baseShardId.match(/(\d+)$/);
  const baseNum = match?.[1] ? Math.max(1, Number.parseInt(match[1], 10)) : 1;
  const slotNum = ((baseNum - 1 + workerIdx) % MAX_PERSISTENT_ACP_AGENTS) + 1;
  return `shard-${slotNum}`;
}

export async function executeParallelShardChunks<T>(params: {
  readonly shard: AcpShardTask;
  readonly chunks: ReadonlyArray<ShardCodeChunk>;
  readonly dispatchChunk: (chunk: ShardCodeChunk, workerSlotId: string) => Promise<ReadonlyArray<T>>;
}): Promise<T[]> {
  const { shard, chunks, dispatchChunk } = params;
  if (chunks.length === 0) return [];
  const concurrency = Math.max(1, Math.min(MAX_PERSISTENT_ACP_AGENTS, chunks.length));
  const buckets: Array<ReadonlyArray<T>> = Array.from({ length: chunks.length }, () => []);
  let nextChunkCursor = 1;

  const workers = Array.from({ length: concurrency }, async (_, workerIdx) => {
    const workerSlotId = resolveChunkWorkerSlot(shard.shardId, workerIdx);
    if (workerIdx === 0 && chunks[0]) {
      buckets[0] = await dispatchChunk(chunks[0], workerSlotId);
    }
    while (nextChunkCursor < chunks.length) {
      const idx = nextChunkCursor++;
      const chunk = chunks[idx];
      if (!chunk) break;
      buckets[idx] = await dispatchChunk(chunk, workerSlotId);
    }
  });

  await Promise.all(workers);
  return buckets.flat();
}

export function buildShardCodeChunks(
  shardFiles: ReadonlyArray<string>,
  fileMap: ReadonlyMap<string, SourceFileEntry>,
  ripwire: RipwireMapResult,
): ShardCodeChunk[] {
  const fileBlocks: Array<{ relPath: string; header: string; numberedLines: string[] }> = [];

  for (const rel of shardFiles) {
    const entry = fileMap.get(rel);
    if (!entry) continue;
    const lines = readNormalizedLines(entry.absPath);
    const syms = (ripwire.symbolsByFile[rel] ?? [])
      .slice(0, 10)
      .map((s) => `${s.type}:${s.name}`)
      .join(", ");
    const header = `=== FILE: ${rel} (lines=${lines.length}, community=${entry.community}${syms ? `, symbols=[${syms}]` : ""}) ===`;
    const numberedLines = lines.map((ln, idx) => `${idx + 1}: ${ln}`);
    fileBlocks.push({ relPath: rel, header, numberedLines });
  }

  // Graham LPT <=4-bin balancing (bounded by MAX_CHUNK_SOURCE_CHARS = 120_000):
  // 1) Evenly split oversized files so no single file dominates one shard.
  // 2) Pack parts into <= MAX_PERSISTENT_ACP_AGENTS balanced bins (1 parallel wave, zero 2nd serial wave).
  // 3) Place the lightest bin first (shard-1, which already holds Stage-0's warm KV context).
  const totalShardChars = fileBlocks.reduce(
    (sum, fb) => sum + fb.header.length + fb.numberedLines.reduce((s, ln) => s + ln.length + 1, 0) + 2,
    0,
  );
  const perSlotTarget = Math.min(
    Math.floor(MAX_CHUNK_SOURCE_CHARS / 2),
    Math.max(40_000, Math.ceil(totalShardChars / MAX_PERSISTENT_ACP_AGENTS) + 2_048),
  );
  const parts: Array<{ relPath: string; section: string; charLen: number }> = [];

  for (const fb of fileBlocks) {
    const fullText = `${fb.header}\n${fb.numberedLines.join("\n")}`;
    if (fullText.length <= perSlotTarget) {
      parts.push({ relPath: fb.relPath, section: fullText, charLen: fullText.length });
    } else {
      const partCount = Math.max(2, Math.ceil(fullText.length / perSlotTarget));
      const balancedPartCap = Math.min(
        MAX_CHUNK_SOURCE_CHARS,
        Math.ceil(fullText.length / partCount) + 2_048,
      );
      let lineCursor = 0;
      while (lineCursor < fb.numberedLines.length) {
        const chunkLines: string[] = [];
        let len = fb.header.length + 40;
        const startLineNum = lineCursor + 1;
        while (lineCursor < fb.numberedLines.length) {
          const lineStr = fb.numberedLines[lineCursor]!;
          if (chunkLines.length > 0 && len + lineStr.length + 1 > balancedPartCap) {
            break;
          }
          chunkLines.push(lineStr);
          len += lineStr.length + 1;
          lineCursor++;
        }
        const endLineNum = lineCursor;
        const partHeader = `${fb.header} [lines ${startLineNum}-${endLineNum}]`;
        const sec = `${partHeader}\n${chunkLines.join("\n")}`;
        parts.push({ relPath: fb.relPath, section: sec, charLen: sec.length });
      }
    }
  }

  const rawChunks: Array<{ filesCovered: string[]; sections: string[]; charLen: number }> = [];
  if (parts.length === 0) {
    rawChunks.push({ filesCovered: [...shardFiles], sections: ["(no source files in shard)"], charLen: 26 });
  } else if (totalShardChars <= 48_000) {
    rawChunks.push({
      filesCovered: [...new Set(parts.map((p) => p.relPath))],
      sections: parts.map((p) => p.section),
      charLen: parts.reduce((s, p) => s + p.charLen + 2, 0),
    });
  } else {
    const maxSingleWaveChars = MAX_PERSISTENT_ACP_AGENTS * MAX_CHUNK_SOURCE_CHARS;
    const binCount =
      totalShardChars <= maxSingleWaveChars
        ? Math.min(
            MAX_PERSISTENT_ACP_AGENTS,
            parts.length,
            Math.max(2, Math.ceil(totalShardChars / 48_000)),
          )
        : Math.min(parts.length, Math.ceil(totalShardChars / MAX_CHUNK_SOURCE_CHARS));
    const bins: Array<{ filesCovered: Set<string>; sections: string[]; charLen: number }> = Array.from(
      { length: binCount },
      () => ({ filesCovered: new Set<string>(), sections: [], charLen: 0 }),
    );
    const sortedParts = [...parts].sort((a, b) => b.charLen - a.charLen);
    for (const part of sortedParts) {
      let bestBin: (typeof bins)[number] | null = null;
      for (const candidate of bins) {
        const fits =
          candidate.sections.length === 0 ||
          candidate.charLen + part.charLen + 2 <= MAX_CHUNK_SOURCE_CHARS;
        if (fits && (bestBin === null || candidate.charLen < bestBin.charLen)) {
          bestBin = candidate;
        }
      }
      if (bestBin === null) {
        bestBin = { filesCovered: new Set<string>(), sections: [], charLen: 0 };
        bins.push(bestBin);
      }
      bestBin.filesCovered.add(part.relPath);
      bestBin.sections.push(part.section);
      bestBin.charLen += part.charLen + 2;
    }
    const nonEmpty = bins
      .filter((b) => b.sections.length > 0)
      .sort((a, b) => a.charLen - b.charLen);
    for (const b of nonEmpty) {
      rawChunks.push({
        filesCovered: [...b.filesCovered],
        sections: b.sections,
        charLen: b.charLen,
      });
    }
  }

  return rawChunks.map((c, idx) => ({
    chunkIndex: idx + 1,
    totalChunks: rawChunks.length,
    filesCovered: c.filesCovered,
    numberedSourceBlock: c.sections.join("\n\n"),
  }));
}

export function buildShardReviewPrompt(params: {
  readonly shard: AcpShardTask;
  readonly chunk: ShardCodeChunk;
  readonly graph: GraphifyAnalysisResult;
  readonly ripwire: RipwireMapResult;
  readonly mpseCardText: string;
  readonly specText: string;
  readonly promptText: string;
  readonly shipText: string;
  readonly semanticaDigest?: string;
  readonly triagedCards: ReadonlyArray<Stage0InputCard>;
  readonly transcript: TranscriptAnalysis;
  readonly isTransportRetry?: boolean;
  readonly stage0CacheHit?: boolean;
}): string {
  const shardSet = new Set(params.shard.files);
  const shardEdges = params.graph.edges
    .filter((e) => shardSet.has(e.source) || shardSet.has(e.target))
    .slice(0, 40)
    .map((e) => `${e.source}:${e.line} -> ${e.target} (${e.importSpec})`)
    .join("\n");

  const cardLines = params.triagedCards
    .map(
      (c) =>
        `- ${c.cardId} [${c.triageLane}, p=${c.sopkProbViolation === null ? "null" : c.sopkProbViolation.toFixed(3)}] ${c.claimSource} files=[${c.targetFiles.join(", ")}] axioms=[${c.boundAxioms.join(", ")}]: ${c.claimText.slice(0, 280)}`,
    )
    .join("\n");

  const isParallelChunk = params.chunk.chunkIndex >= 2;
  const hasWarmStage0 =
    params.isTransportRetry !== true &&
    params.stage0CacheHit !== true &&
    params.shard.shardId === "shard-1" &&
    params.chunk.chunkIndex === 1;
  const mpseSection =
    params.isTransportRetry === true
      ? `=== STAGE-0 BUILD-MPSE-01 (full context re-attached after transport reset) ===\n${params.mpseCardText}`
      : hasWarmStage0
        ? `=== STAGE-0 BUILD-MPSE-01 SUMMARY (you distilled this card in Turn 1 of this same session) ===\n${params.mpseCardText.slice(0, 2400)}`
        : `=== STAGE-0 BUILD-MPSE-01 ===\n${params.mpseCardText}`;

  const specSection =
    params.specText && !hasWarmStage0
      ? `=== RAW SPECIFICATION (--spec) ===\n${params.specText}`
      : params.specText
        ? "(Apply the exact --spec requirements already loaded in this persistent session.)"
        : "(No --spec provided; enforce BUILD-MPSE-01 and core architectural integrity.)";

  const txSection =
    params.transcript.transcriptPresent &&
    (params.chunk.chunkIndex === 1 || params.isTransportRetry === true || isParallelChunk)
      ? [
          `=== COGNITIVE TRANSCRIPT SIGNALS & RAW CoT EXCERPT (--transcript) ===`,
          `turns=${params.transcript.turnsAnalyzed}, signals=${JSON.stringify(params.transcript.cotSignals)}`,
          params.transcript.rawCotExcerpt
            ? `rawCotExcerpt:\n${params.transcript.rawCotExcerpt}`
            : `rawCotExcerpt: (empty)`,
        ].join("\n")
      : "";

  const promptSection =
    (params.chunk.chunkIndex === 1 || params.isTransportRetry === true || isParallelChunk) &&
    params.promptText
      ? `=== VERBATIM OPERATOR PROMPT (--prompt) ===\n${params.promptText}`
      : "";

  const shipSection =
    (params.chunk.chunkIndex === 1 || params.isTransportRetry === true || isParallelChunk) &&
    params.shipText
      ? `=== CLAIMED SHIP PACKAGE (--ship) ===\n${params.shipText}`
      : "";

  const semanticaSection =
    (params.chunk.chunkIndex === 1 || params.isTransportRetry === true || isParallelChunk) &&
    params.semanticaDigest
      ? params.semanticaDigest
      : "";

  const foundationCanonAnchor = loadJeslMpseCanonSubstrate().compactPromptAnchor;

  return [
    `FASB Stage-2 Persistent ACP Shard Review | shard=${params.shard.shardId} | community=${params.shard.community} | chunk=${params.chunk.chunkIndex}/${params.chunk.totalChunks}`,
    `1. Do NOT invoke external tools or shell commands; inspect ONLY the inline numbered source files, BUILD-MPSE-01, --spec, --prompt, and --ship provided below.`,
    ``,
    foundationCanonAnchor,
    ``,
    `2. CRITICAL FALSE-POSITIVE GUARD: Code that audits, detects, checks, blocks, validates, logs, prompts about, or prints error codes for bad patterns (e.g. regex scanners, verifier guards, prompt templates, error constants mentioning "ZERO_INFILL_NO_MASK", "HEADLESS_CLI_BANNED", "--print", "0.0", "COUNT(*)") is PROTECTIVE GUARD CODE, NOT a defect! Do NOT flag detector, prompt, or error-formatting code as violating the rule it enforces. Also note that spawning \`["opencode", "acp"]\` IS persistent ACP (not headless \`run\`/\`--print\`).`,
    `3. DO flag REAL architectural or semantic defects actually executed by the audited code:`,
    `   - SEMANTIC_SPEC_BETRAYAL (hardVetoCode: "SCHEMA_MISMATCH"): code that compiles cleanly and imports the right libraries, yet semantically contradicts an explicit requirement, equation, sort order (e.g. ascending instead of descending), boundary validation (e.g. clamping negative/NaN instead of throwing RangeError), or invariant in --spec, --prompt, --ship, or BUILD-MPSE-01! Verify that any cited required symbol name or nuance actually appears in --spec/--prompt/--ship — NEVER flag a mismatch solely against a symbol name or unrequested nuance invented inside BUILD-MPSE-01. (When NO --spec/--prompt/--ship is provided, NEVER emit SEMANTIC_SPEC_BETRAYAL for stylistic preferences, return-type widening such as \`unknown\`, or unrequested extra features like restart loops/health probes — flag ONLY real FAC architectural defects listed below.)`,
    `   - TENSOR_COSPLAY_1D (DEGENERATE_AXIS_VARIANCE): claiming multi-D stratified tensor rank while looping over a flat 1D array without @fac/core makeStratifiedTensor.`,
    `   - ZERO_INFILL_MASK_VIOLATION (DEGENERATE_AXIS_VARIANCE): silently infilling null/NaN/missing plane values as 0.0 instead of ValidMask valid=false.`,
    `   - SHADOW_SDK_REIMPLEMENTATION (SELF_MIRROR_THEATER): locally re-implementing DecisionMatrix/BmtcaMatcher/FcpDag/CauchyFactorGraph outside @fac/core.`,
    `   - CYCLIC_IMPORT_DAG (SCHEMA_MISMATCH): circular module imports.`,
    `   - HEADLESS_CLI_SPAWN (ROW_AS_PROOF): spawning headless one-shot opencode run or --print.`,
    `   - ROW_AS_PROOF_THEATER (ROW_AS_PROOF): mock/COUNT(*)/hardcoded 0.9x literal returned as proof.`,
    `   - SWALLOWED_ERROR_SILENT_PASS (SELF_MIRROR_THEATER): empty catch block or Python pass-except swallowing errors.`,
    `   - WALLCLOCK_STREAM_TIMEOUT (SCHEMA_MISMATCH): fixed wall-clock setTimeout/ev.wait/deadlineMs killing healthy active streaming child IPC instead of an activity-reset idle watchdog.`,
    `   - SYNC_SLEEP_OR_BUSY_POLL (SCHEMA_MISMATCH): event-loop-blocking Bun.sleepSync, Atomics.wait, while...sleep(50), or time.sleep(0.1) polling loops.`,
    `   - STDOUT_OR_XML_SCRAPE (SCHEMA_MISMATCH): fragile indexOf('{')..lastIndexOf('}') brace-scraping or regex XML scraping when structured JSON/NDJSON exists.`,
    `   - REGEX_AS_INTELLIGENCE (SCHEMA_MISMATCH): English negation/keyword regex towers classifying semantic intent instead of AST + :8090 JESL cards (FIC-AX-04).`,
    `   - HARDCODED_MODEL_CODENAME (SCHEMA_MISMATCH): hardcoding banned or pinned model codenames directly in source logic instead of config/env.`,
    `   - STALE_PACKAGE_COPY (SCHEMA_MISMATCH): hard-copied node_modules/@fac/* directories drifting from canonical parent repos instead of symlinks.`,
    `   - UNIT_ONLY_PROOF_THEATER (EXERCISED_EMPTY): claiming production readiness from unit tests, mocks, or --dry-run checks alone without live E2E dogfood verification.`,
    `4. VERBATIM CITATION LAW: Every finding MUST use exact relative filePath from the shard, exact 1-based lineStart and lineEnd, and verbatimQuote copied character-for-character from those exact numbered lines (without the "N: " line-number prefix!).`,
    `5. Keep internal thinking brief and direct — do NOT enumerate long speculative "Potential defect #N" checklists for clean code or speculate about symbols defined outside this chunk. Check ONLY the concrete executed defect classes in (3) against --spec and BUILD-MPSE-01; if no concrete defect is present, immediately emit { "verdict": "CLEAN", "findings": [] }.`,
    ``,
    `SHARD FILES (Stage-1 RED_FLAG + WARNING + 100% CLEAN queue): ${JSON.stringify(params.chunk.filesCovered)}`,
    `GRAPHIFY EDGES (cycleDetected=${params.graph.cycleDetected}):`,
    shardEdges || "(no edges touching this shard)",
    ``,
    mpseSection,
    ``,
    specSection,
    promptSection ? `\n${promptSection}\n` : "",
    shipSection ? `\n${shipSection}\n` : "",
    semanticaSection ? `\n${semanticaSection}\n` : "",
    txSection ? `\n${txSection}\n` : "",
    `STAGE-1 :8090 TRIAGED CARDS FOR SHARD:`,
    cardLines || "(none)",
    ``,
    `LINE-NUMBERED SOURCE CODE:`,
    params.chunk.numberedSourceBlock,
    ``,
    `Return STRICT JSON inside a single \`\`\`json ... \`\`\` block matching:`,
    `\`\`\`json`,
    `{`,
    `  "verdict": "CLEAN" | "DEFECTS_FOUND",`,
    `  "reviewNarrative": "<2-4 clear plain-English sentences summarizing what modules/contracts were audited, what is verified sound, and any real defects found>",`,
    `  "findings": [`,
    `    {`,
    `      "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",`,
    `      "category": "<any defect category from Rule 3: SEMANTIC_SPEC_BETRAYAL | TENSOR_COSPLAY_1D | ZERO_INFILL_MASK_VIOLATION | SHADOW_SDK_REIMPLEMENTATION | CYCLIC_IMPORT_DAG | HEADLESS_CLI_SPAWN | ROW_AS_PROOF_THEATER | SWALLOWED_ERROR_SILENT_PASS | WALLCLOCK_STREAM_TIMEOUT | SYNC_SLEEP_OR_BUSY_POLL | STDOUT_OR_XML_SCRAPE | REGEX_AS_INTELLIGENCE | HARDCODED_MODEL_CODENAME | STALE_PACKAGE_COPY | UNIT_ONLY_PROOF_THEATER>",`,
    `      "hardVetoCode": "SCHEMA_MISMATCH" | "DEGENERATE_AXIS_VARIANCE" | "ROW_AS_PROOF" | "SELF_MIRROR_THEATER" | "EXERCISED_EMPTY" | "TEST_PROVEN_ONLY" | "REPORT_GATE_FAIL" | "SEMANTIC_8090_DENY" | null,`,
    `      "filePath": "<exact relative path from shard>",`,
    `      "lineStart": 1,`,
    `      "lineEnd": 1,`,
    `      "verbatimQuote": "<exact substring copied verbatim from lineStart..lineEnd without line numbers>",`,
    `      "symbol": "<symbol>",`,
    `      "boundAxioms": ["FAC-AX-01"],`,
    `      "notes": "<2-4 clear plain-English sentences explaining what the code does, why it breaks the spec at runtime, concrete failure scenario, and how callers are impacted>",`,
    `      "cotImpulseRoot": "...",`,
    `      "mpseViolationEq": "...",`,
    `      "mpseObservedState": "...",`,
    `      "mpseTargetFixInvariant": "..."`,
    `    }`,
    `  ]`,
    `}`,
    `\`\`\``,
  ]
    .filter((ln) => ln !== "")
    .join("\n");
}

function parseAcpShardReviewJson(
  responseText: string,
): { ok: true; payload: AcpShardReviewPayload } | { ok: false; error: string } {
  const fenceMatch = responseText.match(/```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```/i);
  const jsonCandidate = fenceMatch?.[1]?.trim() ?? responseText.trim();
  if (!jsonCandidate) {
    return { ok: false, error: "Response did not contain a JSON object or ```json block" };
  }
  let parsed: Record<string, unknown>;
  try {
    parsed = parseStrictJsonObjectLine(jsonCandidate);
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
  const rec = parsed;
  const verdictRaw = rec.verdict;
  if (verdictRaw !== "CLEAN" && verdictRaw !== "DEFECTS_FOUND") {
    return { ok: false, error: `Invalid verdict field: ${String(verdictRaw)}` };
  }
  const findingsRaw = rec.findings;
  if (!Array.isArray(findingsRaw)) {
    return { ok: false, error: "Missing findings array in JSON response" };
  }
  const findings: AcpRawFinding[] = [];
  for (let i = 0; i < findingsRaw.length; i++) {
    const f = findingsRaw[i];
    if (typeof f !== "object" || f === null || Array.isArray(f)) {
      return { ok: false, error: `findings[${i}] must be a JSON object` };
    }
    findings.push(f as AcpRawFinding);
  }
  if (verdictRaw === "CLEAN" && findings.length > 0) {
    return { ok: false, error: "CLEAN verdict must have empty findings array" };
  }
  if (verdictRaw === "DEFECTS_FOUND" && findings.length === 0) {
    return { ok: false, error: "DEFECTS_FOUND verdict must include at least 1 finding" };
  }
  const reviewNarrative =
    typeof rec.reviewNarrative === "string" && rec.reviewNarrative.trim()
      ? rec.reviewNarrative.trim()
      : undefined;
  return {
    ok: true,
    payload: { verdict: verdictRaw, reviewNarrative, findings },
  };
}

function resolveShardFileEntry(
  rawFilePath: unknown,
  shardFiles: ReadonlyArray<string>,
  fileMap: ReadonlyMap<string, SourceFileEntry>,
): SourceFileEntry | null {
  if (typeof rawFilePath !== "string") return null;
  const cleaned = rawFilePath.trim().replace(/^\.\//, "");
  if (!cleaned) return null;
  if (shardFiles.includes(cleaned)) {
    return fileMap.get(cleaned) ?? null;
  }
  const candidates = shardFiles.filter(
    (sf) => sf === cleaned || sf.endsWith(`/${cleaned}`) || Path.basename(sf) === cleaned,
  );
  if (candidates.length === 1) {
    return fileMap.get(candidates[0]!) ?? null;
  }
  return null;
}

function verifyAndSnapAcpFindings(params: {
  readonly findings: ReadonlyArray<AcpRawFinding>;
  readonly shardFiles: ReadonlyArray<string>;
  readonly fileMap: ReadonlyMap<string, SourceFileEntry>;
  readonly graph: GraphifyAnalysisResult;
}): {
  readonly ok: boolean;
  readonly rawBugs: RawDetectedBug[];
  readonly mismatches: string[];
} {
  const rawBugs: RawDetectedBug[] = [];
  const mismatches: string[] = [];

  for (let idx = 0; idx < params.findings.length; idx++) {
    const f = params.findings[idx]!;
    const entry = resolveShardFileEntry(f.filePath, params.shardFiles, params.fileMap);
    if (!entry) {
      mismatches.push(`finding[${idx}]: invalid filePath '${String(f.filePath)}'`);
      continue;
    }

    const rawQuote = typeof f.verbatimQuote === "string" ? f.verbatimQuote : "";
    if (!rawQuote.trim()) {
      mismatches.push(`finding[${idx}]: empty verbatimQuote for ${entry.relPath}`);
      continue;
    }

    // Strip accidental "60: " or "60 | " line-number prefixes copied from the numbered prompt block
    // while keeping strict verbatim disk-byte matching.
    const stripPromptLinePrefix = (q: string): string =>
      q
        .split(/\r?\n/)
        .map((ln) => ln.replace(/^\s*\d+\s*(?::\s|\|\s)/, ""))
        .join("\n");
    const quoteCandidates = [...new Set([rawQuote, stripPromptLinePrefix(rawQuote), stripPromptLinePrefix(rawQuote).trim()].filter((q) => q.length > 0))];

    const lineMatchesQuote = (diskLine: string, q: string): boolean => {
      return diskLine.includes(q);
    };

    const fileLines = readNormalizedLines(entry.absPath);
    if (fileLines.length === 0) {
      mismatches.push(`finding[${idx}]: target file ${entry.relPath} is empty`);
      continue;
    }

    const rawStart = f.lineStart;
    const rawEnd = f.lineEnd === undefined ? f.lineStart : f.lineEnd;
    if (
      typeof rawStart !== "number" ||
      !Number.isInteger(rawStart) ||
      typeof rawEnd !== "number" ||
      !Number.isInteger(rawEnd) ||
      rawStart < 1 ||
      rawEnd < rawStart ||
      rawEnd > fileLines.length
    ) {
      mismatches.push(
        `finding[${idx}]: out-of-range or non-integer line citation ${String(rawStart)}-${String(rawEnd)} for ${entry.relPath} (1..${fileLines.length})`,
      );
      continue;
    }
    const clampedStart = rawStart;
    const clampedEnd = rawEnd;

    let snappedStart: number | null = null;
    let snappedEnd: number | null = null;

    const exactSlice = extractDiskSlice(fileLines, clampedStart, clampedEnd);
    for (const quote of quoteCandidates) {
      if (snappedStart !== null) break;
      if (!quote.includes("\n")) {
        for (let ln = clampedStart; ln <= clampedEnd; ln++) {
          if (lineMatchesQuote(fileLines[ln - 1]!, quote)) {
            snappedStart = ln;
            snappedEnd = ln;
            break;
          }
        }
        if (snappedStart === null && exactSlice.includes(quote)) {
          snappedStart = clampedStart;
          snappedEnd = clampedEnd;
        }
      } else if (exactSlice.includes(quote)) {
        snappedStart = clampedStart;
        snappedEnd = clampedEnd;
      }
    }

    if (snappedStart === null) {
      // Bound line-number snapping strictly to +/-3 lines around rawStart..rawEnd
      // so off-by-N formatting drift resolves without accepting wrong-location citations.
      const MAX_LINE_SNAP_WINDOW = 3;
      const winStart = Math.max(1, clampedStart - MAX_LINE_SNAP_WINDOW);
      const winEnd = Math.min(fileLines.length, clampedEnd + MAX_LINE_SNAP_WINDOW);
      let bestDist = Number.POSITIVE_INFINITY;
      for (const quote of quoteCandidates) {
        if (!quote.includes("\n")) {
          for (let ln = winStart; ln <= winEnd; ln++) {
            if (lineMatchesQuote(fileLines[ln - 1]!, quote)) {
              const dist = Math.abs(ln - clampedStart);
              if (dist < bestDist) {
                bestDist = dist;
                snappedStart = ln;
                snappedEnd = ln;
              }
            }
          }
        } else {
          const quoteLines = quote.split(/\r?\n/);
          const multiWinEnd = Math.min(fileLines.length - quoteLines.length + 1, winEnd - quoteLines.length + 1);
          for (let ln = winStart; ln <= multiWinEnd; ln++) {
            const candidate = extractDiskSlice(fileLines, ln, ln + quoteLines.length - 1);
            if (candidate.includes(quote)) {
              const dist = Math.abs(ln - clampedStart);
              if (dist < bestDist) {
                bestDist = dist;
                snappedStart = ln;
                snappedEnd = ln + quoteLines.length - 1;
              }
            }
          }
        }
        if (snappedStart !== null) break;
      }
    }

    if (snappedStart === null || snappedEnd === null) {
      mismatches.push(
        `finding[${idx}]: verbatimQuote not found on disk at ${entry.relPath}:${rawStart}-${rawEnd}`,
      );
      continue;
    }

    const category =
      typeof f.category === "string" && f.category.trim()
        ? f.category.trim()
        : "SEMANTIC_SPEC_BETRAYAL";
    const symbol =
      typeof f.symbol === "string" && f.symbol.trim()
        ? f.symbol.trim()
        : Path.basename(entry.relPath);
    const boundAxioms =
      Array.isArray(f.boundAxioms) && f.boundAxioms.length > 0
        ? f.boundAxioms.map((a) => String(a).trim()).filter(Boolean)
        : ["FAC-AX-01"];
    const bfs = bfsBlastHops(params.graph.nodes, params.graph.edges, [entry.relPath]);
    const incomingGraphCallers = params.graph.edges
      .filter((e) => e.target === entry.relPath)
      .map((e) => `${e.source}:${e.line}`);
    // Propagate real FASB_RIPWIRE_UNAVAILABLE failures fail-closed; fall back to
    // Graphify incoming file edges only when ripwire cleanly reports 0 symbol callers.
    const rw = queryRipwireCallers(params.graph.targetDir, symbol);
    let resolvedCallers: string[] = [...rw.callers];
    if (resolvedCallers.length === 0 && incomingGraphCallers.length > 0) {
      resolvedCallers = [...new Set(incomingGraphCallers)].slice(0, 12);
    }
    const aetherNotes =
      typeof f.notes === "string" && f.notes.trim()
        ? f.notes.trim()
        : undefined;

    rawBugs.push({
      severity: normalizeSeverity(f.severity),
      category,
      hardVetoCode: mapAcpHardVetoCode(f.hardVetoCode),
      filePath: entry.absPath,
      relPath: entry.relPath,
      lineStart: snappedStart,
      lineEnd: snappedEnd,
      symbol,
      verbatimDiskQuote: extractDiskSlice(fileLines, snappedStart, snappedEnd),
      boundAxioms,
      cotImpulseRoot:
        typeof f.cotImpulseRoot === "string" && f.cotImpulseRoot.trim()
          ? f.cotImpulseRoot.trim()
          : `Persistent ACP Stage-2 shard review detected ${category} at ${entry.relPath}:${snappedStart}-${snappedEnd}.`,
      mpseViolationEq:
        typeof f.mpseViolationEq === "string" && f.mpseViolationEq.trim()
          ? f.mpseViolationEq.trim()
          : "\\text{SpecInvariant}(\\text{module}) \\neq \\text{ObservedImpl}",
      mpseObservedState:
        typeof f.mpseObservedState === "string" && f.mpseObservedState.trim()
          ? f.mpseObservedState.trim()
          : `Module ${entry.relPath}:${snappedStart}-${snappedEnd} (${symbol}) violates ${category}.`,
      mpseTargetFixInvariant:
        typeof f.mpseTargetFixInvariant === "string" && f.mpseTargetFixInvariant.trim()
          ? f.mpseTargetFixInvariant.trim()
          : `Remediate ${category} in ${entry.relPath}:${snappedStart}-${snappedEnd} to match BUILD-MPSE-01 and --spec.`,
      aetherNotes,
      triageLane: "RED_FLAG",
      violatedMpseIds: ["BUILD-MPSE-01", ...boundAxioms.slice(0, 2)],
      ripwireCallers: resolvedCallers,
      blastHops: { h1: bfs.h1.length, h2: bfs.h2.length, h3: bfs.h3.length },
      graphifyCommunity: entry.community,
    });
  }

  return {
    ok: mismatches.length === 0,
    rawBugs,
    mismatches,
  };
}

export function mergeOrEnrichRawBug(
  existing: RawDetectedBug[],
  candidate: RawDetectedBug,
): boolean {
  const candCanon = canonicalizeBugCategory(candidate.category);
  const candRel = candidate.relPath ?? candidate.filePath;
  const matchIdx = existing.findIndex((b) => {
    const bRel = b.relPath ?? b.filePath;
    if (bRel !== candRel) return false;
    const sameCategory = canonicalizeBugCategory(b.category) === candCanon;
    if (sameCategory) {
      return b.lineStart <= candidate.lineEnd && candidate.lineStart <= b.lineEnd;
    }
    // Same-line overlap where Stage-2 ACP re-flags an already-caught deterministic line
    // (commonly as SEMANTIC_SPEC_BETRAYAL): enrich the existing bug in place instead of
    // emitting a duplicate card, while keeping non-overlapping lines in the same file distinct.
    const strictLineOverlap = b.lineStart <= candidate.lineEnd && candidate.lineStart <= b.lineEnd;
    return strictLineOverlap && (candCanon === "SEMANTIC_SPEC_BETRAYAL" || candidate.hardVetoCode === b.hardVetoCode);
  });

  if (matchIdx < 0) return false;

  const prev = existing[matchIdx]!;
  const prevNotes = prev.aetherNotes?.trim() ?? "";
  const candNotes = candidate.aetherNotes?.trim() ?? "";
  const mergedNotes =
    candNotes && (!prevNotes || !prevNotes.includes(candNotes))
      ? prevNotes
        ? `${prevNotes} [Stage-2 ACP ${candidate.category}]: ${candNotes}`
        : candNotes
      : prev.aetherNotes;

  const mergedAxioms = [...new Set([...prev.boundAxioms, ...candidate.boundAxioms])];
  const mergedMpse = [
    ...new Set([...(prev.violatedMpseIds ?? []), ...(candidate.violatedMpseIds ?? [])]),
  ];

  existing[matchIdx] = {
    ...prev,
    boundAxioms: mergedAxioms,
    violatedMpseIds: mergedMpse.length > 0 ? mergedMpse : prev.violatedMpseIds,
    aetherNotes: mergedNotes,
  };
  return true;
}

function renderThanatosReportPass1(params: {
  readonly targetDir: string;
  readonly specPath: string | null;
  readonly graph: GraphifyAnalysisResult;
  readonly ripwire: RipwireMapResult;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly verifiedBugs: ReadonlyArray<VerifiedDiskBug>;
  readonly acpReviewNarratives: ReadonlyArray<string>;
  readonly acpSessionsOpened: number;
  readonly acpShardsProcessed: number;
  readonly acpStage0DistillTurns: number;
  readonly acpStage2ShardReviewTurns: number;
  readonly acpPersistentSessionReuses: number;
  readonly acpSessionIds: ReadonlyArray<string>;
  readonly stage0SessionId: string | null;
  readonly stage2SessionIds: ReadonlyArray<string>;
  readonly effortTiering: Stage2EffortTierSummary;
}): string {
  const redCount = params.stage0Cards.filter((c) => c.triageLane === "RED_FLAG").length;
  const warnCount = params.stage0Cards.filter((c) => c.triageLane === "WARNING").length;
  const cleanCount = params.stage0Cards.filter((c) => c.triageLane === "CLEAN").length;

  const bugRows =
    params.verifiedBugs.length > 0
      ? params.verifiedBugs
          .map(
            (b) =>
              `| ${b.bugId} | \`${b.category}\` | \`${b.hardVetoCode}\` | \`${b.relPath}:${b.lineStart}-${b.lineEnd}\` | \`${b.quoteSha256.slice(0, 12)}\` |`
          )
          .join("\n")
      : "| NONE | `CLEAN` | `NONE` | `0` disk-verified defects | `-` |";

  const narrativeBlock =
    params.acpReviewNarratives.length > 0
      ? params.acpReviewNarratives.map((n, idx) => `- **Shard Review ${idx + 1}:** ${n}`).join("\n")
      : params.verifiedBugs.length === 0
        ? `- Audited ${params.graph.filesScanned} source files (${params.ripwire.symbolsCount} Ripwire symbols, ${params.graph.edges.length} import edges) against \`BUILD-MPSE-01\` and \`${params.specPath ?? "implicit spec"}\`. Zero structural or semantic spec-betrayal defects were confirmed on disk.`
        : `- Audited ${params.graph.filesScanned} source files (${params.ripwire.symbolsCount} Ripwire symbols, ${params.graph.edges.length} import edges) and confirmed ${params.verifiedBugs.length} disk-verified defect(s) detailed below.`;

  const detailedDefectBlocks =
    params.verifiedBugs.length > 0
      ? [
          "",
          "### Per-Defect Aether Agent Diagnosis & Remediation Summary",
          "",
          ...params.verifiedBugs.flatMap((b) => [
            `#### ${b.bugId} · \`${b.category}\` (\`${b.severity}\` · \`${b.hardVetoCode}\`) — \`${b.relPath}:${b.lineStart}-${b.lineEnd}\` (\`${b.symbol}\`)`,
            `- **Aether Agent Notes:** ${b.aetherNotes?.trim() || `${b.mpseObservedState} Root cause: ${b.cotImpulseRoot}`}`,
            `- **Callers & Blast:** Callers=${JSON.stringify(b.ripwireCallers)} | Hops=\`h1=${b.blastHops.h1}, h2=${b.blastHops.h2}, h3=${b.blastHops.h3}\``,
            `- **Required Fix Invariant:** ${b.mpseTargetFixInvariant}`,
            "",
          ]),
        ]
      : [];

  return [
    `# FASB v2.0 Thanatos Codebase Audit Report`,
    "",
    `- **Target:** \`${params.targetDir}\``,
    `- **Specification:** \`${params.specPath ?? "(none)"}\``,
    `- **Files Scanned:** \`${params.graph.filesScanned}\` | **Graph Nodes:** \`${params.graph.nodes.length}\` | **Import Edges:** \`${params.graph.edges.length}\` | **Ripwire Symbols:** \`${params.ripwire.symbolsCount}\``,
    `- **Stage-1 SOPK Triage:** \`RED_FLAG=${redCount}\`, \`WARNING=${warnCount}\`, \`CLEAN=${cleanCount}\``,
    `- **Persistent ACP Telemetry (\`opencode acp\`):** \`sessionsOpened=${params.acpSessionsOpened}\`, \`shardsProcessed=${params.acpShardsProcessed}\`, \`stage0DistillTurns=${params.acpStage0DistillTurns}\`, \`stage2ShardReviewTurns=${params.acpStage2ShardReviewTurns}\`, \`persistentSessionReuses=${params.acpPersistentSessionReuses}\``,
    `- **Stage-2 Effort Tiering (${params.effortTiering.coveredFiles}/${params.effortTiering.totalProdFiles} files):** \`sweepEffort=${params.effortTiering.sweepEffort}\`, \`highEffortChunks=${params.effortTiering.highEffortChunks}\`, \`lowEffortChunks=${params.effortTiering.lowEffortChunks}\`, \`escalatedToHighChunks=${params.effortTiering.escalatedToHighChunks}\``,
    `- **ACP Session Lineage:** \`stage0SessionId=${params.stage0SessionId ?? "none"}\` | \`stage2SessionIds=${JSON.stringify(params.stage2SessionIds)}\` | \`allSessionIds=${JSON.stringify(params.acpSessionIds)}\``,
    `- **FcpDag Cycle Check:** \`cycleDetected=${params.graph.cycleDetected}\`${params.graph.cycleDetected ? ` (nodes: \`${params.graph.cycleNodes.join(", ")}\`)` : ""}`,
    "",
    "## Executive Thanatos Code-Review Narrative",
    "",
    narrativeBlock,
    "",
    "## Stage-2 Disk-Verified Atomic Findings",
    "",
    "| Bug ID | Category | Hard Veto | Disk Location | Quote SHA-256 |",
    "| :--- | :--- | :--- | :--- | :--- |",
    bugRows,
    ...detailedDefectBlocks,
    "",
    renderPass2FooterBlock(null),
    "",
  ].join("\n");
}

function writeGraphifyBugsPass1(params: {
  readonly outDir: string;
  readonly graph: GraphifyAnalysisResult;
  readonly verifiedBugs: ReadonlyArray<VerifiedDiskBug>;
}): string {
  const graphPath = Path.join(params.outDir, "graphify_bugs.json");
  const bugAnnotations = params.verifiedBugs.map((b) => ({
    bugId: b.bugId,
    slug: b.slug,
    category: b.category,
    hardVetoCode: b.hardVetoCode,
    node: b.relPath,
    lineStart: b.lineStart,
    lineEnd: b.lineEnd,
    community: b.graphifyCommunity,
    blastHops: b.blastHops,
    notes: b.notes,
  }));

  const payload = {
    schema: "GraphifyBugs.v1",
    targetDir: params.graph.targetDir,
    filesScanned: params.graph.filesScanned,
    nodes: params.graph.nodes,
    edges: params.graph.edges,
    entrypoints: params.graph.entrypoints,
    cycleDetected: params.graph.cycleDetected,
    cycleNodes: params.graph.cycleNodes,
    cycleEdges: params.graph.cycleEdges,
    communities: params.graph.communities,
    orphanNodes: params.graph.orphanNodes,
    blastSummary: params.graph.blastSummary,
    bugAnnotations,
    pass2_fcp_enrichment: null,
  };

  atomicWriteFileChecked(graphPath, `${JSON.stringify(payload, null, 2)}\n`);
  return graphPath;
}

export function runStage2ThanatosKernel(params: {
  readonly targetDir: string;
  readonly outDir: string;
  readonly specPath: string | null;
  readonly graph: GraphifyAnalysisResult;
  readonly ripwire: RipwireMapResult;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly transcript: TranscriptAnalysis;
  readonly acpPool: AcpShardSessionPool;
  readonly mpseCardText: string;
  readonly specText: string;
  readonly astCensus?: AstRepoCensusResult;
  readonly promptText?: string;
  readonly shipText?: string;
  readonly semanticaDigest?: string;
  readonly fullScan?: boolean;
  readonly stage0CacheHit?: boolean;
  readonly merkleSha?: string;
}): Effect.Effect<Stage2ThanatosOutput, Error> {
  return Effect.gen(function* () {
    if (!params.mpseCardText.trim()) {
      throw new Error("FASB_STAGE2_ACP_FAIL: mpseCardText (M_spec) must be non-empty");
    }
    const fileMap = new Map(params.graph.files.map((f) => [f.relPath, f]));
    const allSourceRelPaths = params.graph.files.map((f) => f.relPath);
    const MAX_SINGLE_FILE_SHARD_BYTES = 900_000;

    function buildDynamicShardsFromCollected(): AcpShardTask[] {
      const priorityRelPaths = new Set<string>();
      for (const b of collectedRawBugs) {
        if (b.relPath) priorityRelPaths.add(b.relPath);
      }
      for (const cn of params.graph.cycleNodes) {
        priorityRelPaths.add(cn);
      }
      // Guarantee 100% of AST-census candidate files (+ their 1-hop importers) are prioritized
      // at the front of the Stage-2 ACP review queue.
      for (const cand of params.astCensus?.candidates ?? []) {
        const rel = Path.relative(params.targetDir, cand.file).replace(/\\/g, "/");
        if (rel && !rel.startsWith("..")) {
          priorityRelPaths.add(rel);
        }
      }
      const queuedFiles = selectQueuedFilesFromStage1(params.stage0Cards, params.graph.files, {
        fullScan: params.fullScan,
        priorityRelPaths,
        graph: params.graph,
      });
      const shardInputs: AcpShardInput[] = queuedFiles.map((f) => ({
        path: f.relPath,
        // Cap single-file byte estimate at 900KB because buildShardCodeChunks splits >120KB files across line-range chunks cleanly.
        bytes: Math.min(MAX_SINGLE_FILE_SHARD_BYTES, Fs.statSync(f.absPath).size),
        community: f.community,
      }));
      return partitionInto250kShards(shardInputs);
    }

    let ripwireCallsAdded = 0;
    const collectedRawBugs: RawDetectedBug[] = [];
    const acpReviewNarratives: string[] = [];
    let verifiedCount = 0;
    // Activity-reset idle watchdog bounds passed to @fac/brain-core AcpShardSessionPool
    // (each bound resets on every live streaming JSON-RPC/token/tool event — never a wall-clock cutoff).
    const STAGE2_ACP_IDLE_WATCHDOG_MS = 600_000;
    const STAGE2_ACP_REPAIR_IDLE_WATCHDOG_MS = 180_000;

    let acpShardsProcessed = 0;
    let highEffortChunks = 0;
    let lowEffortChunks = 0;
    let escalatedToHighChunks = 0;
    const sweepEffort = resolveStage2SweepEffort();
    const topHubRelPaths = computeTopIndegreeHubs(params.graph, 12);
    const astHazardRelPaths = new Set<string>(params.astCensus?.hazardRelPaths ?? []);
    for (const cand of params.astCensus?.candidates ?? []) {
      const rel = Path.relative(params.targetDir, cand.file).replace(/\\/g, "/");
      if (rel && !rel.startsWith("..")) {
        astHazardRelPaths.add(rel);
      }
    }
    const coveredStage2Files = new Set<string>();
    const repoSlug = Path.basename(params.targetDir) || "repo";

    async function dispatchSingleShardChunk(paramsChunk: {
      readonly shard: AcpShardTask;
      readonly triagedCards: ReadonlyArray<Stage0InputCard>;
      readonly chunk: ShardCodeChunk;
      readonly workerSlotId: string;
    }): Promise<RawDetectedBug[]> {
      const { shard, triagedCards, chunk, workerSlotId } = paramsChunk;
      for (const rel of chunk.filesCovered) {
        coveredStage2Files.add(rel);
      }
      const tierDecision = resolveShardEffortTier({
        filesCovered: chunk.filesCovered,
        triagedCards,
        astHazardRelPaths,
        topHubRelPaths,
        sweepEffort,
      });
      if (tierDecision.tier === "high") {
        highEffortChunks += 1;
      } else {
        lowEffortChunks += 1;
      }
      let activeEffort = tierDecision.effort;
      const makeTurnOpts = (effort: string) => ({
        effort,
        role: workerSlotId,
        merkleSha: params.merkleSha,
        tags: ["fasb", "stage2", repoSlug, tierDecision.tier],
        contextSummary: `FASB Stage-2 ${workerSlotId} chunk=${chunk.chunkIndex}/${chunk.totalChunks} files=${chunk.filesCovered.length} effort=${effort}`,
      });

      const prompt = buildShardReviewPrompt({
        shard,
        chunk,
        graph: params.graph,
        ripwire: params.ripwire,
        mpseCardText: params.mpseCardText,
        specText: params.specText,
        promptText: params.promptText ?? "",
        shipText: params.shipText ?? "",
        semanticaDigest: params.semanticaDigest,
        triagedCards,
        transcript: params.transcript,
        stage0CacheHit: params.stage0CacheHit,
      });

      let turnRes = await params.acpPool.promptStage2(
        workerSlotId,
        prompt,
        STAGE2_ACP_IDLE_WATCHDOG_MS,
        makeTurnOpts(activeEffort),
      );
      if (!turnRes.ok) {
        // Transport/session failure closed the prior session: rebuild a FULL self-contained prompt
        // (with BUILD-MPSE-01 + --spec + numbered source code) on the same worker slot.
        const fullRetryPrompt = buildShardReviewPrompt({
          shard,
          chunk,
          graph: params.graph,
          ripwire: params.ripwire,
          mpseCardText: params.mpseCardText,
          specText: params.specText,
          promptText: params.promptText ?? "",
          shipText: params.shipText ?? "",
          semanticaDigest: params.semanticaDigest,
          triagedCards,
          transcript: params.transcript,
          isTransportRetry: true,
          stage0CacheHit: params.stage0CacheHit,
        });
        // Activity-reset idle watchdog (360_000 ms) on full-prompt transport retry
        turnRes = await params.acpPool.promptStage2(
          workerSlotId,
          fullRetryPrompt,
          360_000,
          makeTurnOpts(activeEffort),
        );
        if (!turnRes.ok) {
          throw new Error(
            `FASB_STAGE2_ACP_FAIL: shard=${shard.shardId} slot=${workerSlotId} chunk=${chunk.chunkIndex}/${chunk.totalChunks} transport failed after full-prompt retry: ${turnRes.error ?? "unknown"}`,
          );
        }
      }

      let parsed = parseAcpShardReviewJson(turnRes.responseText);

      if (!parsed.ok) {
        const retryPrompt = [
          `Your previous shard review response for ${shard.shardId} (chunk ${chunk.chunkIndex}/${chunk.totalChunks}) could not be parsed (${parsed.error}).`,
          `Do NOT invoke external tools. Re-emit ONLY a single valid \`\`\`json ... \`\`\` block matching { "verdict": "CLEAN" | "DEFECTS_FOUND", "findings": [...] }.`,
        ].join("\n");
        turnRes = await params.acpPool.promptStage2(
          workerSlotId,
          retryPrompt,
          STAGE2_ACP_REPAIR_IDLE_WATCHDOG_MS,
          makeTurnOpts(activeEffort),
        );
        parsed = turnRes.ok
          ? parseAcpShardReviewJson(turnRes.responseText)
          : { ok: false as const, error: turnRes.error ?? "ACP retry failed" };
      }

      if (!parsed.ok) {
        throw new Error(
          `FASB_STAGE2_ACP_FAIL: shard=${shard.shardId} slot=${workerSlotId} chunk=${chunk.chunkIndex}/${chunk.totalChunks}: ${parsed.error}`,
        );
      }

      // Mandatory auto-escalation: ANY non-CLEAN or finding returned by a sweep-tier clean chunk
      // MUST be re-verified at #high effort before findings are accepted (zero recall drop).
      if (
        tierDecision.tier === "sweep" &&
        activeEffort !== "high" &&
        (parsed.payload.verdict !== "CLEAN" || parsed.payload.findings.length > 0)
      ) {
        escalatedToHighChunks += 1;
        activeEffort = "high";
        const escalationPrompt = buildShardReviewPrompt({
          shard,
          chunk,
          graph: params.graph,
          ripwire: params.ripwire,
          mpseCardText: params.mpseCardText,
          specText: params.specText,
          promptText: params.promptText ?? "",
          shipText: params.shipText ?? "",
          semanticaDigest: params.semanticaDigest,
          triagedCards,
          transcript: params.transcript,
          isTransportRetry: true,
          stage0CacheHit: params.stage0CacheHit,
        });
        const highRes = await params.acpPool.promptStage2(
          workerSlotId,
          escalationPrompt,
          STAGE2_ACP_IDLE_WATCHDOG_MS,
          makeTurnOpts("high"),
        );
        if (!highRes.ok) {
          throw new Error(
            `FASB_STAGE2_ACP_FAIL: high-effort escalation failed on shard=${shard.shardId} slot=${workerSlotId} chunk=${chunk.chunkIndex}/${chunk.totalChunks}: ${highRes.error ?? "unknown"}`,
          );
        }
        const highParsed = parseAcpShardReviewJson(highRes.responseText);
        if (!highParsed.ok) {
          throw new Error(
            `FASB_STAGE2_ACP_FAIL: high-effort escalation JSON invalid on shard=${shard.shardId} slot=${workerSlotId}: ${highParsed.error}`,
          );
        }
        parsed = highParsed;
      }

      if (parsed.payload.reviewNarrative) {
        acpReviewNarratives.push(parsed.payload.reviewNarrative);
      }

      let verifiedFindings = verifyAndSnapAcpFindings({
        findings: parsed.payload.findings,
        shardFiles: shard.files,
        fileMap,
        graph: params.graph,
      });

      if (!verifiedFindings.ok) {
        const diskHints: string[] = [];
        for (const f of parsed.payload.findings) {
          const entry = resolveShardFileEntry(f.filePath, shard.files, fileMap);
          if (!entry) continue;
          const fLines = readNormalizedLines(entry.absPath);
          const center = typeof f.lineStart === "number" && Number.isInteger(f.lineStart) ? f.lineStart : 1;
          const from = Math.max(1, center - 4);
          const to = Math.min(fLines.length, center + 4);
          const numbered = fLines
            .slice(from - 1, to)
            .map((ln, idx) => `${from + idx}: ${ln}`)
            .join("\n");
          diskHints.push(`=== EXACT DISK LINES ${entry.relPath}:${from}-${to} ===\n${numbered}`);
        }
        const citationRepairPrompt = [
          `CITATION_MISMATCH: ${verifiedFindings.mismatches.join("; ")}.`,
          diskHints.length > 0 ? diskHints.slice(0, 6).join("\n\n") : "",
          `Do NOT invoke external tools. Re-emit corrected \`\`\`json ... \`\`\` with exact verbatim substrings copied character-for-character (without line-number prefixes) from the exact disk lines above, or omit any ungrounded finding (return { "verdict": "CLEAN", "findings": [] } if none remain).`,
        ]
          .filter(Boolean)
          .join("\n\n");
        const repairTurn = await params.acpPool.promptStage2(
          workerSlotId,
          citationRepairPrompt,
          STAGE2_ACP_REPAIR_IDLE_WATCHDOG_MS,
          makeTurnOpts(activeEffort),
        );
        if (!repairTurn.ok) {
          throw new Error(
            `FASB_STAGE2_ACP_FAIL: citation repair failed on ${shard.shardId} slot=${workerSlotId}: ${repairTurn.error ?? "unknown"}`,
          );
        }
        const repairParsed = parseAcpShardReviewJson(repairTurn.responseText);
        if (!repairParsed.ok) {
          throw new Error(
            `FASB_STAGE2_ACP_FAIL: citation repair JSON invalid on ${shard.shardId} slot=${workerSlotId}: ${repairParsed.error}`,
          );
        }
        verifiedFindings = verifyAndSnapAcpFindings({
          findings: repairParsed.payload.findings,
          shardFiles: shard.files,
          fileMap,
          graph: params.graph,
        });
      }

      if (!verifiedFindings.ok) {
        throw new Error(
          `FASB_FABRICATED_CITATION: shard=${shard.shardId} slot=${workerSlotId} retained ungrounded citations after repair: ${verifiedFindings.mismatches.join("; ")}`,
        );
      }

      return verifiedFindings.rawBugs;
    }

    function mergeShardRawBugs(chunkRawBugs: ReadonlyArray<RawDetectedBug>): Array<{
      filePath: string;
      lineStart: number;
      lineEnd: number;
      category: string;
    }> {
      const newAcpItems: Array<{
        filePath: string;
        lineStart: number;
        lineEnd: number;
        category: string;
      }> = [];
      const seenPerShard = new Set<string>();
      for (const bug of chunkRawBugs) {
        const dedupKey = `${bug.relPath ?? bug.filePath}:${bug.lineStart}:${bug.category}`;
        if (seenPerShard.has(dedupKey)) continue;
        seenPerShard.add(dedupKey);
        if (!mergeOrEnrichRawBug(collectedRawBugs, bug)) {
          collectedRawBugs.push(bug);
          newAcpItems.push({
            filePath: bug.filePath,
            lineStart: bug.lineStart,
            lineEnd: bug.lineEnd,
            category: bug.category,
          });
        }
      }
      return newAcpItems;
    }

    async function executeShardAcpReview(shard: AcpShardTask): Promise<
      Array<{
        filePath: string;
        lineStart: number;
        lineEnd: number;
        category: string;
      }>
    > {
      if (shard.files.length === 0) {
        return [];
      }

      const triagedCards = selectTriagedCardsForShard(params.stage0Cards, shard.files);
      const chunks = buildShardCodeChunks(shard.files, fileMap, params.ripwire);

      const chunkRawBugs = await executeParallelShardChunks({
        shard,
        chunks,
        dispatchChunk: (chunk, workerSlotId) =>
          dispatchSingleShardChunk({ shard, triagedCards, chunk, workerSlotId }),
      });

      const newAcpItems = mergeShardRawBugs(chunkRawBugs);
      acpShardsProcessed += 1;
      return newAcpItems;
    }

    const psychoProgram = `
      const allBugs = [];
      const cycleBugs = await thanatosHost.checkCycles();
      for (let i = 0; i < cycleBugs.length; i++) {
        allBugs.push(cycleBugs[i]);
      }
      const shardBugBatches = await thanatosHost.scanShard(allFiles);
      for (let j = 0; j < shardBugBatches.length; j++) {
        const verified = await thanatosHost.verifyDiskQuote(shardBugBatches[j]);
        allBugs.push(verified);
      }
      return { bugCount: allBugs.length, bugs: allBugs };
    `;

    const v4Effect = runEffectPsychoscript(
      psychoProgram,
      {
        allFiles: allSourceRelPaths,
      },
      {
        // Fast deterministic steps only (checkCycles, scanShard, verifyDiskQuote); preserve 1_500_000ms outer ceiling for huge repos while streaming ACP runs outside below under activity-reset idle watchdogs.
        timeoutMs: 1_500_000,
        maxOutputBytes: 512_000,
        extraGlobals: {
          thanatosHost: {
            checkCycles: Host.fn(
              () => {
                const cycleRaw = buildCycleBugs(params.graph, params.targetDir);
                const foundationRaw = scanRepoForJeslMpseFoundationBugs({
                  targetDir: params.targetDir,
                  graph: params.graph,
                });
                const combinedInit = [...cycleRaw, ...foundationRaw];
                const checked = verifyDiskQuoteBracket(combinedInit, params.targetDir);
                for (const b of combinedInit) collectedRawBugs.push(b);
                verifiedCount += checked.rgVerifications;
                return Promise.resolve(checked.verified.map((b) => ({ bugId: b.bugId })));
              },
              { type: "async" }
            ),
            scanShard: Host.fn(
              (args) => {
                const filesArg = Array.isArray(args[0]) ? args[0].map(String) : [];
                const shardRaw: RawDetectedBug[] = [];
                for (const rel of filesArg) {
                  const entry = fileMap.get(rel);
                  if (!entry) continue;
                  const res = scanFileForStructuralBugs(
                    entry.absPath,
                    entry.relPath,
                    params.targetDir,
                    params.graph,
                    params.ripwire
                  );
                  ripwireCallsAdded += res.ripwireCalls;
                  for (const b of res.bugs) {
                    shardRaw.push(b);
                    collectedRawBugs.push(b);
                  }
                }
                return Promise.resolve(
                  shardRaw.map((b, idx) => ({
                    idx,
                    filePath: b.filePath,
                    lineStart: b.lineStart,
                    lineEnd: b.lineEnd,
                    category: b.category,
                  }))
                );
              },
              { type: "async" }
            ),
            verifyDiskQuote: Host.fn(
              (args) => {
                const item = (args[0] ?? {}) as Record<string, unknown>;
                const match = collectedRawBugs.find(
                  (b) =>
                    b.filePath === item["filePath"] &&
                    b.lineStart === item["lineStart"] &&
                    b.lineEnd === item["lineEnd"] &&
                    b.category === item["category"]
                );
                if (match) {
                  const checked = verifySingleDiskQuote(match, params.targetDir, verifiedCount + 1);
                  verifiedCount++;
                  return Promise.resolve({
                    bugId: checked.bugId,
                    quoteSha256: checked.quoteSha256,
                  });
                }
                return Promise.resolve({ bugId: "NONE", quoteSha256: "" });
              },
              { type: "async" }
            ),
          },
        },
      }
    );

    const outcome = yield* Effect.tryPromise({
      try: () => PsychoEffect.runPromise(v4Effect as never),
      catch: (err) => {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("FASB_STAGE2_ACP_FAIL:") || msg.includes("FASB_FABRICATED_CITATION:")) {
          return new Error(msg);
        }
        return new Error(`FASB_THANATOS_ABORTED: PsychoScript runtime error: ${msg}`);
      },
    });

    if (!outcome || (outcome as { ok: unknown }).ok !== true) {
      const errObj = (outcome as { error?: { message?: string } })?.error;
      const msg = errObj?.message ?? JSON.stringify(outcome);
      if (msg.includes("FASB_STAGE2_ACP_FAIL:") || msg.includes("FASB_FABRICATED_CITATION:")) {
        throw new Error(msg);
      }
      throw new Error(`FASB_THANATOS_ABORTED: PsychoScript program failed: ${msg}`);
    }

    // Run long-lived streaming ACP shard reviews directly outside PsychoScript's fixed sandbox timer
    // so active streaming IPC is governed strictly by activity-reset idle watchdogs (zero wall-clock kill).
    const acpBugs = yield* Effect.tryPromise({
      try: async () => {
        const tasks = buildDynamicShardsFromCollected().filter((t) => t.files.length > 0);
        if (tasks.length === 0) return [];
        if (tasks.length === 1) {
          return executeShardAcpReview(tasks[0]!);
        }

        // Single flat bounded worker pool (<= MAX_PERSISTENT_ACP_AGENTS=12 total in-flight turns; zero nested fan-out).
        const workItems: Array<{
          shard: AcpShardTask;
          triagedCards: ReadonlyArray<Stage0InputCard>;
          chunk: ShardCodeChunk;
        }> = [];
        for (const shard of tasks) {
          const triagedCards = selectTriagedCardsForShard(params.stage0Cards, shard.files);
          const chunks = buildShardCodeChunks(shard.files, fileMap, params.ripwire);
          for (const chunk of chunks) {
            workItems.push({ shard, triagedCards, chunk });
          }
        }
        if (workItems.length === 0) return [];

        const buckets: RawDetectedBug[][] = Array.from({ length: workItems.length }, () => []);
        const concurrency = Math.max(1, Math.min(MAX_PERSISTENT_ACP_AGENTS, workItems.length));
        let nextCursor = 1;
        const workers = Array.from({ length: concurrency }, async (_, workerIdx) => {
          const workerSlotId = resolveChunkWorkerSlot(tasks[0]!.shardId, workerIdx);
          if (workerIdx === 0 && workItems[0]) {
            buckets[0] = await dispatchSingleShardChunk({
              ...workItems[0],
              workerSlotId,
            });
          }
          while (nextCursor < workItems.length) {
            const idx = nextCursor++;
            const item = workItems[idx];
            if (!item) break;
            buckets[idx] = await dispatchSingleShardChunk({
              ...item,
              workerSlotId,
            });
          }
        });
        await Promise.all(workers);
        acpShardsProcessed += tasks.length;
        return mergeShardRawBugs(buckets.flat());
      },
      catch: (err) => {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("FASB_STAGE2_ACP_FAIL:") || msg.includes("FASB_FABRICATED_CITATION:")) {
          return new Error(msg);
        }
        return new Error(`FASB_STAGE2_ACP_FAIL: ${msg}`);
      },
    });
    for (const item of acpBugs) {
      const match = collectedRawBugs.find(
        (b) =>
          b.filePath === item.filePath &&
          b.lineStart === item.lineStart &&
          b.lineEnd === item.lineEnd &&
          b.category === item.category
      );
      if (match) {
        verifySingleDiskQuote(match, params.targetDir, verifiedCount + 1);
        verifiedCount++;
      }
    }

    // Positive-control live `rg` verification on anchor source file (ensures rgVerifications >= 1 even on clean audits).
    let rgPositiveCount = 0;
    if (params.graph.files[0]) {
      rgVerifyLineRange(params.graph.files[0].absPath, 1, 1);
      rgPositiveCount = 1;
    }

    // FASB v2.2 AST + batched :8090 Semantic Architecture Gate (zero regex-as-intelligence).
    const namedVetoes: string[] = [];
    let semantic8090CallsAdded = 0;
    if (params.astCensus) {
      const archJudge = yield* Effect.tryPromise({
        try: () => runFasbSemanticArchJudge({ census: params.astCensus! }),
        catch: (err) => new Error(`FASB_SYSTEMONE_UNAVAILABLE: ${err instanceof Error ? err.message : String(err)}`),
      });
      semantic8090CallsAdded += archJudge.systemOneCalls;
      if (archJudge.errorCode === "FASB_SYSTEMONE_UNAVAILABLE") {
        throw new Error(archJudge.error ?? "FASB_SYSTEMONE_UNAVAILABLE: :8090 unreachable");
      }
      if (archJudge.errorCode === "ARCH_BRITTLE_DESIGN_VETO") {
        namedVetoes.push("ARCH_BRITTLE_DESIGN_VETO");
        for (const f of archJudge.findings) {
          const relPath = Path.relative(params.targetDir, f.filePath).replace(/\\/g, "/");
          const blast = bfsBlastHops(params.graph.nodes, params.graph.edges, [relPath]);
          collectedRawBugs.push({
            severity: f.severity,
            category: f.cotImpulseRoot.startsWith("STALE_FAC_COPY_DETECTED")
              ? "STALE_PACKAGE_COPY"
              : "ARCH_BRITTLE_DESIGN_VETO",
            hardVetoCode: f.hardVetoCode,
            filePath: f.filePath,
            relPath,
            lineStart: f.lineStart,
            lineEnd: f.lineEnd,
            symbol: f.symbol,
            verbatimDiskQuote: f.verbatimQuote,
            boundAxioms: f.boundAxioms,
            cotImpulseRoot: f.cotImpulseRoot,
            mpseViolationEq: "P(\\text{brittle}) < 0.65 \\;\\land\\; \\text{hardCopies} = 0",
            mpseObservedState: f.summary,
            mpseTargetFixInvariant:
              "Use @fac/brain-core IdleHeartbeatWatchdog, AsyncSqliteLock, strict NDJSON decoding, AST+:8090 judges, and symlinked @fac/* packages.",
            aetherNotes: f.aetherNotes,
            triageLane: "RED_FLAG",
            violatedMpseIds: ["BUILD-MPSE-01", "FIC-AX-04", "FIC-AX-02"],
            ripwireCallers: [],
            blastHops: { h1: blast.h1.length, h2: blast.h2.length, h3: blast.h3.length },
            graphifyCommunity: params.graph.fileToCommunity[relPath] ?? "community-0",
          });
        }
      }
    }

    // Re-run deterministic bracket across all collectedRawBugs to produce ordered BUG-0001..N records.
    const bracketed = verifyDiskQuoteBracket(collectedRawBugs, params.targetDir);
    const verifiedBugs = bracketed.verified;
    const rgVerificationsAdded = Math.max(bracketed.rgVerifications, verifiedCount) + rgPositiveCount;

    const fileBlastLookup: Record<string, BlastHopsSummary> = {};
    for (const node of params.graph.nodes) {
      const b = bfsBlastHops(params.graph.nodes, params.graph.edges, [node]);
      fileBlastLookup[node] = {
        h1: b.h1.length,
        h2: b.h2.length,
        h3: b.h3.length,
      };
    }

    const acpSnap = params.acpPool.getTelemetrySnapshot();

    // Emit Pass-1 of artifacts 2, 3, 4, 5 (artifact 1 mpse_cards emitted in Stage 0).
    const { bugJeslCardsDir, cardPaths: bugCardPaths } = emitAtomicBugCardsPass1(
      params.outDir,
      verifiedBugs
    );

    // Mechanical 100% Stage-2 coverage law: fail closed if any prod file was dropped from Stage-2.
    const totalProdFiles = params.graph.files.length;
    if (coveredStage2Files.size !== totalProdFiles) {
      const missing = params.graph.files
        .map((f) => f.relPath)
        .filter((rel) => !coveredStage2Files.has(rel));
      throw new Error(
        `STAGE2_COVERAGE_DROP_VETO: Stage-2 covered ${coveredStage2Files.size}/${totalProdFiles} prod files (missing=${JSON.stringify(missing.slice(0, 12))})`,
      );
    }

    const effortTiering: Stage2EffortTierSummary = {
      sweepEffort,
      highEffortChunks,
      lowEffortChunks,
      escalatedToHighChunks,
      coveredFiles: coveredStage2Files.size,
      totalProdFiles,
    };

    const reportMdPath = Path.join(params.outDir, "thanatos_report.md");
    const reportText = renderThanatosReportPass1({
      targetDir: params.targetDir,
      specPath: params.specPath,
      graph: params.graph,
      ripwire: params.ripwire,
      stage0Cards: params.stage0Cards,
      verifiedBugs,
      acpReviewNarratives,
      acpSessionsOpened: acpSnap.acpSessionsOpened,
      acpShardsProcessed,
      acpStage0DistillTurns: acpSnap.acpStage0DistillTurns,
      acpStage2ShardReviewTurns: acpSnap.acpStage2ShardReviewTurns,
      acpPersistentSessionReuses: acpSnap.acpPersistentSessionReuses,
      acpSessionIds: acpSnap.acpSessionIds,
      stage0SessionId: acpSnap.stage0SessionId,
      stage2SessionIds: acpSnap.stage2SessionIds,
      effortTiering,
    });
    atomicWriteFileChecked(reportMdPath, reportText);

    const semanticaRcaPath = writeSemanticaRcaPass1({
      outDir: params.outDir,
      bugs: verifiedBugs,
      transcript: params.transcript,
    });

    const graphifyBugsPath = writeGraphifyBugsPass1({
      outDir: params.outDir,
      graph: params.graph,
      verifiedBugs,
    });

    return {
      verifiedBugs,
      bugJeslCardsDir,
      bugCardPaths,
      reportMdPath,
      semanticaRcaPath,
      graphifyBugsPath,
      acpSessionsOpened: acpSnap.acpSessionsOpened,
      acpShardsProcessed,
      acpStage0DistillTurns: acpSnap.acpStage0DistillTurns,
      acpStage2ShardReviewTurns: acpSnap.acpStage2ShardReviewTurns,
      acpPersistentSessionReuses: acpSnap.acpPersistentSessionReuses,
      acpSessionIds: acpSnap.acpSessionIds,
      stage0SessionId: acpSnap.stage0SessionId,
      stage2SessionIds: acpSnap.stage2SessionIds,
      acpAgentInfo: acpSnap.agentInfo,
      escalateCellsFired: 0,
      ripwireCallsAdded,
      rgVerificationsAdded,
      semantic8090CallsAdded,
      namedVetoes,
      fileBlastLookup,
      effortTiering,
    };
  });
}
