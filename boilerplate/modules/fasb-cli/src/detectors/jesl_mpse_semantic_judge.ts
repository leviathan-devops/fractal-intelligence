/**
 * detectors/jesl_mpse_semantic_judge.ts — FASB v2.2 AST + Batched `:8090` Semantic Arch Judge.
 *
 * Replaces heuristic code-splitting regex classification with `@fac/brain-core`'s
 * `evaluateCandidatesWithSemanticGate` backed by live `127.0.0.1:8090/v1/systemone`
 * (`gemini-decision-2`) JESL v2.1 adjudication.
 *
 * Fails closed (`FASB_SYSTEMONE_UNAVAILABLE`, EXIT 2) when `:8090` is unreachable.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  DEFAULT_GATE_SYSTEMONE_URL,
  evaluateCandidatesWithSemanticGate,
  type SemanticArchGateResult,
} from "@fac/brain-core";
import type { AstRepoCensusResult } from "../ast_repo_census";
import type { RawDerailmentFinding } from "../contracts";

export interface FasbSemanticJudgeResult {
  readonly ok: boolean;
  readonly errorCode: "FASB_SYSTEMONE_UNAVAILABLE" | "ARCH_BRITTLE_DESIGN_VETO" | null;
  readonly error?: string;
  readonly gateResult: SemanticArchGateResult;
  readonly findings: ReadonlyArray<RawDerailmentFinding>;
  readonly systemOneCalls: number;
}

function readSnippetSpan(
  absPath: string,
  lineNum: number,
): { lineStart: number; lineEnd: number; quote: string } {
  try {
    if (!Fs.existsSync(absPath)) {
      return { lineStart: lineNum, lineEnd: lineNum, quote: "" };
    }
    const lines = Fs.readFileSync(absPath, "utf-8").split(/\r?\n/);
    let startIdx = Math.max(0, Math.min(lines.length - 1, lineNum - 1));
    let endIdx = Math.min(lines.length - 1, startIdx + 2);
    while (startIdx < endIdx && !(lines[startIdx] ?? "").trim()) startIdx += 1;
    while (endIdx > startIdx && !(lines[endIdx] ?? "").trim()) endIdx -= 1;
    const slice = lines.slice(startIdx, endIdx + 1);
    return {
      lineStart: startIdx + 1,
      lineEnd: endIdx + 1,
      quote: slice.join("\n"),
    };
  } catch (err) {
    process.stderr.write(`[jesl_mpse_semantic_judge] readSnippetSpan failed for ${absPath}:${lineNum}: ${String(err)}\n`);
    return { lineStart: lineNum, lineEnd: lineNum, quote: "" };
  }
}

/**
 * Adjudicate 100%-census AST candidates and stale hard-copied `@fac/*` packages
 * via a single batched `:8090` JESL v2.1 request (`arch_brittle_design_gate.jesl.json`).
 */
export async function runFasbSemanticArchJudge(params: {
  readonly census: AstRepoCensusResult;
  readonly systemOneUrl?: string;
}): Promise<FasbSemanticJudgeResult> {
  const url = params.systemOneUrl || process.env.AGY_SYSTEMONE_URL || DEFAULT_GATE_SYSTEMONE_URL;
  const gateResult = await evaluateCandidatesWithSemanticGate(params.census.candidates, {
    systemOneUrl: url,
    filesScanned: params.census.coveredFiles,
    hardCopies: params.census.hardCopies,
    siblingClones: params.census.siblingClones,
  });

  if (gateResult.verdict === "SYSTEMONE_GATE_UNAVAILABLE") {
    return {
      ok: false,
      errorCode: "FASB_SYSTEMONE_UNAVAILABLE",
      error: gateResult.error ?? "FASB_SYSTEMONE_UNAVAILABLE: :8090 unreachable",
      gateResult,
      findings: [],
      systemOneCalls: gateResult.systemOneCalls,
    };
  }

  const baseDir = Fs.statSync(params.census.targetDir).isFile()
    ? Path.dirname(params.census.targetDir)
    : params.census.targetDir;
  const findings: RawDerailmentFinding[] = [];

  for (const v of gateResult.vetoedFindings) {
    const c = v.candidate;
    const relPath = Path.relative(baseDir, c.file).replace(/\\/g, "/");
    const span = readSnippetSpan(c.file, c.line);
    const quote = span.quote || c.snippet;
    findings.push({
      category: "SEMANTIC_COGNITIVE_DERAILMENT",
      severity: "CRITICAL",
      hardVetoCode: "SCHEMA_MISMATCH",
      boundAxioms: ["FIC-AX-04", "FIC-AX-02"],
      filePath: c.file,
      lineStart: span.lineStart,
      lineEnd: span.lineEnd,
      verbatimQuote: quote,
      cotImpulseRoot: `ARCH_BRITTLE_DESIGN_VETO (${c.kind}): ${c.detail}`,
      cotPsychologyClass: "brittle_runtime_architecture",
      symbol: c.symbol,
      summary: `Semantic :8090 arch gate vetoed ${relPath}:${c.line} (${c.kind}, p_brittle=${v.probBrittle.toFixed(4)}): ${c.detail}`,
      aetherNotes: `Adjudicated by live :8090 JESL v2.1 card arch_brittle_design_gate.jesl.json (p_brittle=${v.probBrittle.toFixed(4)} >= ${gateResult.thresholdPBrittle}). Replace brittle IPC/timer/sleep/scrape/regex-as-intelligence with event-driven @fac/brain-core primitives.`,
    });
  }

  for (const hc of params.census.hardCopies) {
    const pkgJsonInCopy = Path.join(hc.packagePath, "package.json");
    const rootPkgJson = Path.join(hc.repoRoot, "package.json");
    const targetFile =
      Fs.existsSync(pkgJsonInCopy) && Fs.statSync(pkgJsonInCopy).isFile()
        ? pkgJsonInCopy
        : Fs.existsSync(rootPkgJson) && Fs.statSync(rootPkgJson).isFile()
          ? rootPkgJson
          : hc.packagePath;
    const span = readSnippetSpan(targetFile, 1);
    findings.push({
      category: "SEALED_INVARIANT_CONFLICT",
      severity: "CRITICAL",
      hardVetoCode: "SCHEMA_MISMATCH",
      boundAxioms: ["FIC-AX-02", "FIC-AX-07"],
      filePath: targetFile,
      lineStart: span.lineStart,
      lineEnd: span.lineEnd,
      verbatimQuote: span.quote || hc.packagePath,
      cotImpulseRoot: `STALE_FAC_COPY_DETECTED: hard-copied or missing symlink ${hc.packageName} inside node_modules`,
      cotPsychologyClass: "stale_package_copy_drift",
      symbol: hc.packageName,
      summary: `Hard-copied package ${hc.packageName} at ${hc.packagePath} drifts silently from canonical parent repo.`,
      aetherNotes: `Replace hard-copied directory ${hc.packagePath} with a symlink pointing to the canonical package directory in fractal-architecture-core.`,
    });
  }

  return {
    ok: !gateResult.vetoedFindings.length && !params.census.hardCopies.length,
    errorCode:
      gateResult.vetoedFindings.length > 0 || params.census.hardCopies.length > 0
        ? "ARCH_BRITTLE_DESIGN_VETO"
        : null,
    gateResult,
    findings,
    systemOneCalls: gateResult.systemOneCalls,
  };
}
