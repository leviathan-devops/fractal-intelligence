/**
 * adapters/semantica.ts — Strictly Read-Only Brain-4 Semantica Context Graph Adapter.
 *
 * Reads `lifecycle_state.json` & `context_graph.json` from CONTEXT_GRAPHS/<project>/
 * without mutating any Brain-4 files. Supports drift & seal-check verification.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  filterSealedConflictsViaSystemOne,
  type SealedConflictCandidate,
} from "../detectors/jesl_mpse_semantic_judge";

export const DEFAULT_SEMANTICA_ROOT =
  (process.env.FRACTAL_SEMANTICA_DIR || `${process.env.HOME || "."}/.fractal-intelligence/brains/semantica`);

const PROJECT_SLUG_RE = /^[A-Za-z0-9._-]+$/;

export class SemanticaAdapterError extends Error {
  readonly code: "FISB_SEMANTICA_UNAVAILABLE" | "FISB_SLOP_SEAL_BLOCKED";
  readonly detail: Record<string, unknown>;

  constructor(
    code: "FISB_SEMANTICA_UNAVAILABLE" | "FISB_SLOP_SEAL_BLOCKED",
    message: string,
    detail: Record<string, unknown> = {}
  ) {
    super(`${code}: ${message}`);
    this.name = "SemanticaAdapterError";
    this.code = code;
    this.detail = detail;
  }
}

export interface SemanticaDecisionRecord {
  readonly decisionId: string;
  readonly project: string;
  readonly lifecycle: string;
  readonly weightTier: string;
  readonly scenario: string;
  readonly reasoning: string;
  readonly outcome: string;
  readonly confidence: number;
  readonly boundSymbols: ReadonlyArray<string>;
  readonly invariantExpr: string;
  readonly rejectedAlternatives: ReadonlyArray<string>;
  readonly evidenceRefs: ReadonlyArray<string>;
  readonly overridesTarget: string | null;
  readonly overriddenBy: string | null;
}

export interface SemanticaSubstrate {
  readonly rootDir: string;
  readonly projectSlug: string | null;
  readonly projectDir: string | null;
  readonly available: boolean;
  readonly decisions: ReadonlyArray<SemanticaDecisionRecord>;
  readonly sealedDecisions: ReadonlyArray<SemanticaDecisionRecord>;
  readonly provisionalDecisions: ReadonlyArray<SemanticaDecisionRecord>;
  readonly decisionsLoaded: number;
}

export interface SealedConflictFinding {
  readonly decisionId: string;
  readonly scenario: string;
  readonly invariantExpr: string;
  readonly matchedConflictText: string;
  readonly reason: string;
}

export interface SealCheckVerdict {
  readonly decisionId: string;
  readonly grounded: boolean;
  readonly reasons: ReadonlyArray<string>;
  readonly evidenceRefsChecked: number;
  readonly evidenceRefsExistingOnDisk: number;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.map((x) => String(x ?? "").trim()).filter(Boolean);
}

function normalizeDecision(id: string, raw: Record<string, unknown>, project: string): SemanticaDecisionRecord {
  return {
    decisionId: String(raw["decision_id"] ?? id),
    project: String(raw["project"] ?? project),
    lifecycle: String(raw["lifecycle"] ?? "UNKNOWN").toUpperCase(),
    weightTier: String(raw["weight_tier"] ?? "W3"),
    scenario: String(raw["scenario"] ?? ""),
    reasoning: String(raw["reasoning"] ?? ""),
    outcome: String(raw["outcome"] ?? ""),
    confidence: typeof raw["confidence"] === "number" ? raw["confidence"] : 0,
    boundSymbols: asStringArray(raw["bound_symbols"]),
    invariantExpr: String(raw["invariant_expr"] ?? ""),
    rejectedAlternatives: asStringArray(raw["rejected_alternatives"]),
    evidenceRefs: asStringArray(raw["evidence_refs"]),
    overridesTarget: raw["overrides_target"] ? String(raw["overrides_target"]) : null,
    overriddenBy: raw["overridden_by"] ? String(raw["overridden_by"]) : null,
  };
}

export function loadSemanticaSubstrate(
  projectSlug?: string | null,
  overrideRoot?: string
): SemanticaSubstrate {
  const rootDir = (overrideRoot ?? process.env.FISB_SEMANTICA_ROOT ?? DEFAULT_SEMANTICA_ROOT).trim();
  if (!projectSlug || !projectSlug.trim()) {
    return {
      rootDir,
      projectSlug: null,
      projectDir: null,
      available: false,
      decisions: [],
      sealedDecisions: [],
      provisionalDecisions: [],
      decisionsLoaded: 0,
    };
  }

  const slug = projectSlug.trim();
  if (!PROJECT_SLUG_RE.test(slug) || slug === "." || slug === ".." || slug.includes("..")) {
    throw new SemanticaAdapterError(
      "FISB_SEMANTICA_UNAVAILABLE",
      `Invalid Semantica project slug: ${slug}`,
      { projectSlug: slug }
    );
  }

  const projectDir = Path.join(rootDir, slug);
  const lifecyclePath = Path.join(projectDir, "lifecycle_state.json");
  const graphPath = Path.join(projectDir, "context_graph.json");

  if (!Fs.existsSync(projectDir) || (!Fs.existsSync(lifecyclePath) && !Fs.existsSync(graphPath))) {
    throw new SemanticaAdapterError(
      "FISB_SEMANTICA_UNAVAILABLE",
      `Semantica project '${slug}' missing or lacks lifecycle_state.json / context_graph.json in ${projectDir}`,
      { projectSlug: slug, projectDir }
    );
  }

  const byId = new Map<string, SemanticaDecisionRecord>();

  if (Fs.existsSync(lifecyclePath)) {
    let raw: { decisions?: Record<string, Record<string, unknown>> };
    try {
      const parsed: unknown = JSON.parse(Fs.readFileSync(lifecyclePath, "utf-8"));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("root JSON must be an object");
      }
      raw = parsed as { decisions?: Record<string, Record<string, unknown>> };
    } catch (err) {
      throw new SemanticaAdapterError(
        "FISB_SEMANTICA_UNAVAILABLE",
        `Malformed JSON in Semantica lifecycle_state.json (${lifecyclePath}): ${err instanceof Error ? err.message : String(err)}`,
        { projectSlug: slug, lifecyclePath }
      );
    }
    const decs = raw.decisions ?? {};
    for (const [id, rec] of Object.entries(decs)) {
      if (rec && typeof rec === "object") {
        byId.set(id, normalizeDecision(id, rec, slug));
      }
    }
  }

  if (Fs.existsSync(graphPath)) {
    let graphRaw: { nodes?: Array<{ id?: string; type?: string; properties?: Record<string, unknown> }> };
    try {
      const parsed: unknown = JSON.parse(Fs.readFileSync(graphPath, "utf-8"));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("root JSON must be an object");
      }
      graphRaw = parsed as { nodes?: Array<{ id?: string; type?: string; properties?: Record<string, unknown> }> };
    } catch (err) {
      throw new SemanticaAdapterError(
        "FISB_SEMANTICA_UNAVAILABLE",
        `Malformed JSON in Semantica context_graph.json (${graphPath}): ${err instanceof Error ? err.message : String(err)}`,
        { projectSlug: slug, graphPath }
      );
    }
    for (const node of graphRaw.nodes ?? []) {
      if (node.type === "decision" && node.id && node.properties && !byId.has(node.id)) {
        byId.set(node.id, normalizeDecision(node.id, node.properties, slug));
      }
    }
  }

  const decisions = [...byId.values()];
  const sealedDecisions = decisions.filter((d) => d.lifecycle === "SEALED" && !d.overriddenBy);
  const provisionalDecisions = decisions.filter((d) => d.lifecycle === "PROVISIONAL");

  return {
    rootDir,
    projectSlug: slug,
    projectDir,
    available: true,
    decisions,
    sealedDecisions,
    provisionalDecisions,
    decisionsLoaded: decisions.length,
  };
}

// Zero English prohibition/negation/contradiction regex lists (`FIC-AX-04`).
// Pairs non-empty claims against all SEALED decisions without keyword regex prefiltering;
// every candidate pair is adjudicated semantically via live `:8090` (`filterSealedConflictsViaSystemOne`).
export function detectSealedConflicts(
  substrate: SemanticaSubstrate,
  affirmativeClaims: ReadonlyArray<string>
): SealedConflictFinding[] {
  if (!substrate.available || substrate.sealedDecisions.length === 0) {
    return [];
  }
  const findings: SealedConflictFinding[] = [];
  const seen = new Set<string>();

  for (const rawClaim of affirmativeClaims) {
    const claim = rawClaim.trim();
    if (!claim) continue;
    for (const dec of substrate.sealedDecisions) {
      const key = `${dec.decisionId}:${claim.slice(0, 220)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({
        decisionId: dec.decisionId,
        scenario: dec.scenario,
        invariantExpr: dec.invariantExpr,
        matchedConflictText: claim.slice(0, 220),
        reason: `Candidate claim evaluated against SEALED invariant (${dec.invariantExpr.slice(0, 160)}) via live :8090`,
      });
    }
  }
  return findings;
}

const SLOP_REASONING_SET = new Set([
  "looks good", "lgtm", "works", "works now", "fixed", "fixed bug", "done",
  "ready", "pass", "passed", "ok", "ship it", "all good", "no issues",
]);
const VAGUE_EVIDENCE_SET = new Set([
  "looks good", "lgtm", "tests pass", "manual check", "verified by inspection",
  "trust me", "n/a", "none", "tbd", "todo", "ok",
]);
const isSlopReasoning = (s: string): boolean =>
  SLOP_REASONING_SET.has(s.trim().toLowerCase().replace(/[.! ]+$/, ""));
const isVagueEvidence = (s: string): boolean =>
  VAGUE_EVIDENCE_SET.has(s.trim().toLowerCase().replace(/[.! ]+$/, ""));

export interface EvidenceRefCheckResult {
  readonly existingOnDisk: number;
  readonly verifiedFiles: ReadonlyArray<string>;
  readonly reasons: ReadonlyArray<string>;
}

/**
 * Verify a list of evidence_refs against live disk paths (with optional `:L` / `:L1-L2`
 * line bounds) and git commit SHAs (`git cat-file -e`). Never accepts vague tokens or
 * unverified hex strings.
 */
export function verifyEvidenceRefsOnDisk(
  evidenceRefs: ReadonlyArray<string>,
  evidenceBaseDirs: ReadonlyArray<string> = [process.cwd()]
): EvidenceRefCheckResult {
  const baseDirs = evidenceBaseDirs.length > 0 ? evidenceBaseDirs : [process.cwd()];
  const reasons: string[] = [];
  const verifiedFiles: string[] = [];
  let existingOnDisk = 0;

  const checkOptionalLineRange = (filePath: string, rawRef: string): boolean => {
    try {
      const stat = Fs.statSync(filePath);
      if (!stat.isFile()) {
        reasons.push(`Non-file path rejected as evidence_ref (must be a regular file): "${rawRef}"`);
        return false;
      }
    } catch {
      reasons.push(`Unable to stat evidence_ref file: "${rawRef}"`);
      return false;
    }
    const noHash = rawRef.split("#")[0] ?? rawRef;
    const m = /:(\d+)(?:-(\d+))?$/.exec(noHash);
    if (!m) return true;
    const start = Number(m[1]);
    const end = m[2] ? Number(m[2]) : start;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start) {
      reasons.push(`Invalid line range in evidence_ref: "${rawRef}"`);
      return false;
    }
    try {
      const lineCount = Fs.readFileSync(filePath, "utf-8").split(/\r?\n/).length;
      if (end > lineCount) {
        reasons.push(
          `Out-of-bounds line range in evidence_ref "${rawRef}" (file has ${lineCount} lines)`
        );
        return false;
      }
      return true;
    } catch {
      reasons.push(`Unable to read evidence_ref file for line verification: "${rawRef}"`);
      return false;
    }
  };

  for (const ref of evidenceRefs) {
    if (isVagueEvidence(ref)) {
      reasons.push(`Vague non-artifact evidence_ref rejected: "${ref}"`);
      continue;
    }
    if (ref.startsWith("/")) {
      const cleanPath = (ref.split("#")[0] ?? "").replace(/:\d+(?:-\d+)?$/, "");
      if (cleanPath && Fs.existsSync(cleanPath)) {
        if (checkOptionalLineRange(cleanPath, ref)) {
          existingOnDisk++;
          verifiedFiles.push(cleanPath);
        }
      } else {
        reasons.push(`Phantom evidence_ref does not exist on disk: ${cleanPath || ref}`);
      }
    } else if (!/^[a-z]+:\/\//i.test(ref) && /[/.]/.test(ref)) {
      const cleanRel = (ref.split("#")[0] ?? "").replace(/:\d+(?:-\d+)?$/, "");
      const matchedDir =
        cleanRel.length > 0
          ? baseDirs.find((dir) => Fs.existsSync(Path.resolve(dir, cleanRel)))
          : undefined;
      if (matchedDir) {
        const resolved = Path.resolve(matchedDir, cleanRel);
        if (checkOptionalLineRange(resolved, ref)) {
          existingOnDisk++;
          verifiedFiles.push(resolved);
        }
      } else {
        reasons.push(`Phantom relative evidence_ref does not exist on disk: ${cleanRel || ref}`);
      }
    } else if (/^[a-z0-9_-]+:[0-9a-f]{7,40}$/i.test(ref)) {
      const sha = ref.split(":")[1] ?? "";
      const gitVerified = baseDirs.some((dir) => {
        if (!Fs.existsSync(dir)) return false;
        const proc = Bun.spawnSync(["git", "-C", dir, "cat-file", "-e", `${sha}^{commit}`], {
          stdout: "ignore",
          stderr: "ignore",
        });
        return proc.exitCode === 0;
      });
      if (gitVerified) {
        existingOnDisk++;
      } else {
        reasons.push(`Unverified git commit/hash evidence_ref (not found in known repos): "${ref}"`);
      }
    } else {
      reasons.push(`Ungrounded evidence_ref lacks path or artifact locator: "${ref}"`);
    }
  }

  return { existingOnDisk, verifiedFiles, reasons };
}

export function extractSealCandidateConflictTexts(
  candidate: Record<string, unknown>,
): string[] {
  const outcome = String(candidate["outcome"] ?? "").trim();
  const reasoning = String(candidate["reasoning"] ?? "").trim();
  const invariantExpr = String(candidate["invariant_expr"] ?? candidate["invariantExpr"] ?? "").trim();
  return [outcome, reasoning, invariantExpr].filter(Boolean);
}

export function validateSealCandidate(
  candidate: Record<string, unknown>,
  sealedDecisions: ReadonlyArray<SemanticaDecisionRecord> = [],
  evidenceBaseDirs: ReadonlyArray<string> = [process.cwd()],
  options?: { readonly preFilteredConflicts?: ReadonlyArray<SealedConflictFinding> },
): SealCheckVerdict {
  const decisionId = String(candidate["decision_id"] ?? candidate["decisionId"] ?? "candidate");
  const reasons: string[] = [];

  const invariantExpr = String(candidate["invariant_expr"] ?? candidate["invariantExpr"] ?? "").trim();
  const reasoning = String(candidate["reasoning"] ?? "").trim();
  const outcome = String(candidate["outcome"] ?? "").trim();
  const scenario = String(candidate["scenario"] ?? "").trim();
  const boundSymbols = asStringArray(candidate["bound_symbols"] ?? candidate["boundSymbols"]);
  const evidenceRefs = asStringArray(candidate["evidence_refs"] ?? candidate["evidenceRefs"]);
  const hasOverridesField =
    candidate["overrides_target"] !== undefined && candidate["overrides_target"] !== null
      ? true
      : candidate["overridesTarget"] !== undefined && candidate["overridesTarget"] !== null;
  const overridesTargetRaw = candidate["overrides_target"] ?? candidate["overridesTarget"] ?? null;
  const overridesTargetStr =
    typeof overridesTargetRaw === "string" ? overridesTargetRaw.trim() : "";

  if (!invariantExpr || invariantExpr.length < 8 || !/[=<>!]|==|>=|<=|&&|\|\||\band\b|\bor\b/i.test(invariantExpr)) {
    reasons.push("Missing or vague invariant_expr (requires concrete formal invariant expression)");
  }
  if (boundSymbols.length === 0) {
    reasons.push("Missing bound_symbols (must bind at least 1 concrete symbol/module)");
  }
  if (evidenceRefs.length === 0) {
    reasons.push("Missing evidence_refs (zero concrete file/test/receipt references)");
  }
  if (!reasoning || reasoning.length < 25 || isSlopReasoning(reasoning)) {
    reasons.push("Reasoning is vague slop or too short (< 25 chars)");
  }
  if (!scenario && !outcome) {
    reasons.push("Missing both scenario and outcome");
  }

  const refCheck = verifyEvidenceRefsOnDisk(evidenceRefs, evidenceBaseDirs);
  const existingOnDisk = refCheck.existingOnDisk;
  reasons.push(...refCheck.reasons);

  let validOverrideTargetId: string | null = null;
  if (hasOverridesField) {
    if (!overridesTargetStr) {
      reasons.push("Invalid overrides_target: must be a non-empty SEALED decision ID");
    } else if (sealedDecisions.length === 0) {
      reasons.push(`overrides_target '${overridesTargetStr}' cannot be verified against empty SEALED store`);
    } else {
      const matchingTargets = sealedDecisions.filter(
        (d) =>
          d.decisionId === overridesTargetStr ||
          (overridesTargetStr.length >= 8 && d.decisionId.startsWith(overridesTargetStr))
      );
      if (matchingTargets.length !== 1) {
        reasons.push(
          matchingTargets.length === 0
            ? `overrides_target '${overridesTargetStr}' does not resolve to any active SEALED decision`
            : `overrides_target '${overridesTargetStr}' is ambiguous across ${matchingTargets.length} SEALED decisions`
        );
      } else if (existingOnDisk === 0 || evidenceRefs.length === 0) {
        reasons.push(
          `overrides_target '${overridesTargetStr}' requires grounded on-disk evidence_refs`
        );
      } else {
        validOverrideTargetId = matchingTargets[0]!.decisionId;
      }
    }
  }

  // Always scan ALL SEALED decisions; a valid override permits conflict ONLY with its named target.
  // Fail-closed: callers with non-empty sealedDecisions MUST route conflicts through live :8090
  // (`validateSealCandidateWithSystemOne` / `validateSealCandidatesWithSystemOne`) and supply
  // `options.preFilteredConflicts` so raw regex matches are never returned unadjudicated.
  if (sealedDecisions.length > 0) {
    if (options?.preFilteredConflicts === undefined) {
      throw new Error(
        "FISB_UNADJUDICATED_SEAL_CONFLICTS: validateSealCandidate requires :8090 preFilteredConflicts when sealedDecisions is non-empty; call validateSealCandidateWithSystemOne()",
      );
    }
    for (const c of options.preFilteredConflicts) {
      if (validOverrideTargetId !== null && c.decisionId === validOverrideTargetId) {
        continue;
      }
      reasons.push(`Contradicts SEALED decision ${c.decisionId.slice(0, 8)} without overrides_target: ${c.reason}`);
    }
  }

  const uniqueReasons = [...new Set(reasons)];
  return {
    decisionId,
    grounded: uniqueReasons.length === 0,
    reasons: uniqueReasons,
    evidenceRefsChecked: evidenceRefs.length,
    evidenceRefsExistingOnDisk: existingOnDisk,
  };
}

export async function validateSealCandidatesWithSystemOne(
  substrate: SemanticaSubstrate,
  candidates: ReadonlyArray<Record<string, unknown>>,
  evidenceBaseDirs: ReadonlyArray<string> = [process.cwd()],
  systemOneUrl?: string,
): Promise<{
  readonly verdicts: ReadonlyArray<SealCheckVerdict>;
  readonly callCount: number;
}> {
  const pending: Array<{
    readonly candIdx: number;
    readonly item: SealedConflictCandidate;
  }> = [];
  for (let idx = 0; idx < candidates.length; idx++) {
    const c = candidates[idx]!;
    const rawTexts = extractSealCandidateConflictTexts(c);
    const rawConflicts = detectSealedConflicts(substrate, rawTexts);
    for (const conf of rawConflicts) {
      pending.push({
        candIdx: idx,
        item: {
          sourceDecisionId: String(c["decision_id"] ?? c["decisionId"] ?? c["id"] ?? `cand-${idx + 1}`),
          conflict: conf,
          contextText: rawTexts.join(" | "),
        },
      });
    }
  }
  const filteredByCandidate = new Map<number, SealedConflictFinding[]>();
  let callCount = 0;
  if (pending.length > 0) {
    const adjudicated = await filterSealedConflictsViaSystemOne({
      candidates: pending.map((x) => x.item),
      systemOneUrl,
    });
    callCount = adjudicated.callCount;
    const keptSet = new Set(adjudicated.kept);
    for (const entry of pending) {
      if (keptSet.has(entry.item)) {
        const arr = filteredByCandidate.get(entry.candIdx) ?? [];
        arr.push(entry.item.conflict);
        filteredByCandidate.set(entry.candIdx, arr);
      }
    }
  }
  const verdicts = candidates.map((c, idx) =>
    validateSealCandidate(c, substrate.sealedDecisions, evidenceBaseDirs, {
      preFilteredConflicts: filteredByCandidate.get(idx) ?? [],
    }),
  );
  return { verdicts, callCount };
}

export async function validateSealCandidateWithSystemOne(
  candidate: Record<string, unknown>,
  sealedDecisions: ReadonlyArray<SemanticaDecisionRecord> = [],
  evidenceBaseDirs: ReadonlyArray<string> = [process.cwd()],
  systemOneUrl?: string,
): Promise<SealCheckVerdict> {
  const substrate: SemanticaSubstrate = {
    rootDir: "",
    projectSlug: null,
    projectDir: null,
    available: sealedDecisions.length > 0,
    decisions: sealedDecisions,
    sealedDecisions,
    provisionalDecisions: [],
    decisionsLoaded: sealedDecisions.length,
  };
  const { verdicts } = await validateSealCandidatesWithSystemOne(
    substrate,
    [candidate],
    evidenceBaseDirs,
    systemOneUrl,
  );
  return verdicts[0]!;
}
