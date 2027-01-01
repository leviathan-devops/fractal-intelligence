/**
 * semantica_loader.ts — Shared Read-Only Brain-4 Semantica Decision Loader for @fac/brain-core.
 *
 * Reads `lifecycle_state.json` and `context_graph.json` from CONTEXT_GRAPHS/<project>/
 * without mutating any Brain-4 files. Shared by FASB and FISB so `--project <slug>`
 * loads and enforces Brain-4 SEALED architectural laws consistently across both brains.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";

const PROJECT_SLUG_RE = /^[A-Za-z0-9._-]+$/;

export function resolveDefaultSemanticaRoot(env: NodeJS.ProcessEnv = process.env): string {
  const fromEnv =
    env.FASB_SEMANTICA_ROOT?.trim() ||
    env.FISB_SEMANTICA_ROOT?.trim() ||
    env.FI_MCP_SEMANTICA_DIR?.trim() ||
    env.FRACTAL_SEMANTICA_DIR?.trim() ||
    env.OMP_CONTEXT_GRAPHS_ROOT?.trim();
  if (fromEnv) return Path.resolve(fromEnv);
  const home = Os.homedir();
  const jarvisPath = Path.join(home, "JARVIS_WORKSPACE", "Shared_Workspace", "CONTEXT_GRAPHS");
  if (Fs.existsSync(jarvisPath)) return jarvisPath;
  return Path.join(home, ".fractal-intelligence", "brains", "semantica");
}

export class BrainSemanticaError extends Error {
  readonly code: "SEMANTICA_UNAVAILABLE";
  readonly detail: Record<string, unknown>;

  constructor(message: string, detail: Record<string, unknown> = {}) {
    super(`SEMANTICA_UNAVAILABLE: ${message}`);
    this.name = "BrainSemanticaError";
    this.code = "SEMANTICA_UNAVAILABLE";
    this.detail = detail;
  }
}

export interface BrainSemanticaDecision {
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

export interface BrainSemanticaSubstrate {
  readonly rootDir: string;
  readonly projectSlug: string | null;
  readonly projectDir: string | null;
  readonly available: boolean;
  readonly decisions: ReadonlyArray<BrainSemanticaDecision>;
  readonly sealedDecisions: ReadonlyArray<BrainSemanticaDecision>;
  readonly provisionalDecisions: ReadonlyArray<BrainSemanticaDecision>;
  readonly decisionsLoaded: number;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.map((x) => String(x ?? "").trim()).filter(Boolean);
}

function normalizeDecision(
  id: string,
  raw: Record<string, unknown>,
  project: string,
): BrainSemanticaDecision {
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

export function loadBrainSemanticaSubstrate(
  projectSlug?: string | null,
  opts: { readonly overrideRoot?: string; readonly allowMissingProjectDir?: boolean } = {},
): BrainSemanticaSubstrate {
  const rootDir = opts.overrideRoot?.trim() || resolveDefaultSemanticaRoot();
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
    throw new BrainSemanticaError(`Invalid Semantica project slug: ${slug}`, { projectSlug: slug });
  }

  const projectDir = Path.join(rootDir, slug);
  const lifecyclePath = Path.join(projectDir, "lifecycle_state.json");
  const graphPath = Path.join(projectDir, "context_graph.json");

  if (!Fs.existsSync(projectDir) || (!Fs.existsSync(lifecyclePath) && !Fs.existsSync(graphPath))) {
    if (opts.allowMissingProjectDir) {
      process.stderr.write(
        `[semantica_loader] WARN: Brain-4 Semantica project '${slug}' not found under ${rootDir}; proceeding with 0 loaded decisions.\n`,
      );
      return {
        rootDir,
        projectSlug: slug,
        projectDir,
        available: false,
        decisions: [],
        sealedDecisions: [],
        provisionalDecisions: [],
        decisionsLoaded: 0,
      };
    }
    throw new BrainSemanticaError(
      `Semantica project '${slug}' missing or lacks lifecycle_state.json / context_graph.json in ${projectDir}`,
      { projectSlug: slug, projectDir },
    );
  }

  const byId = new Map<string, BrainSemanticaDecision>();

  if (Fs.existsSync(lifecyclePath)) {
    let raw: { decisions?: Record<string, Record<string, unknown>> };
    try {
      const parsed: unknown = JSON.parse(Fs.readFileSync(lifecyclePath, "utf-8"));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("root JSON must be an object");
      }
      raw = parsed as { decisions?: Record<string, Record<string, unknown>> };
    } catch (err) {
      throw new BrainSemanticaError(
        `Malformed JSON in Semantica lifecycle_state.json (${lifecyclePath}): ${err instanceof Error ? err.message : String(err)}`,
        { projectSlug: slug, lifecyclePath },
      );
    }
    for (const [id, rec] of Object.entries(raw.decisions ?? {})) {
      if (rec && typeof rec === "object") {
        byId.set(id, normalizeDecision(id, rec, slug));
      }
    }
  }

  if (Fs.existsSync(graphPath)) {
    let graphRaw: {
      nodes?: Array<{ id?: string; type?: string; properties?: Record<string, unknown> }>;
    };
    try {
      const parsed: unknown = JSON.parse(Fs.readFileSync(graphPath, "utf-8"));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("root JSON must be an object");
      }
      graphRaw = parsed as {
        nodes?: Array<{ id?: string; type?: string; properties?: Record<string, unknown> }>;
      };
    } catch (err) {
      throw new BrainSemanticaError(
        `Malformed JSON in Semantica context_graph.json (${graphPath}): ${err instanceof Error ? err.message : String(err)}`,
        { projectSlug: slug, graphPath },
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

export function formatSemanticaSealedLawsDigest(
  substrate: BrainSemanticaSubstrate,
  maxChars = 6_000,
): string {
  if (!substrate.available || substrate.sealedDecisions.length === 0) {
    return "";
  }
  const lines: string[] = [
    `=== BRAIN-4 SEMANTICA SEALED ARCHITECTURAL LAWS (project=${substrate.projectSlug}, sealed=${substrate.sealedDecisions.length}/${substrate.decisionsLoaded}) ===`,
    "Code MUST NOT contradict any active SEALED decision below (flag contradictions as SEMANTICA_SEAL_VIOLATION):",
  ];
  let used = lines.join("\n").length;
  for (const d of substrate.sealedDecisions) {
    const syms = d.boundSymbols.length > 0 ? ` | symbols=[${d.boundSymbols.slice(0, 4).join(", ")}]` : "";
    const inv = d.invariantExpr ? ` | invariant=${d.invariantExpr.slice(0, 220)}` : "";
    const rej =
      d.rejectedAlternatives.length > 0
        ? ` | rejected=[${d.rejectedAlternatives.slice(0, 2).join("; ").slice(0, 180)}]`
        : "";
    const row = `- [${d.decisionId.slice(0, 8)}|${d.weightTier}] ${d.scenario.slice(0, 140)} => ${d.outcome.slice(0, 200)}${inv}${syms}${rej}`;
    if (used + row.length + 1 > maxChars) {
      lines.push(`... (+remaining SEALED laws truncated at ${maxChars} chars)`);
      break;
    }
    lines.push(row);
    used += row.length + 1;
  }
  return lines.join("\n");
}
