/**
 * jesl_output_gate.ts — Consolidated 3-Chokepoint Mechanical Output-Gate Firewall.
 *
 * Shared single source of truth for both `fasb-cli` and `fisb-cli`:
 *   1. Global binary YAML write ban (`YAML_FORBIDDEN` — zero `.yaml`/`.yml`, zero `---` YAML frontmatter).
 *   2. Hard ban on `.jesl.md` hybrids (`JESL_OUTPUT_GATE_FIREWALL_BLOCKED`).
 *   3. Exact 1:1 atomic pairing: `BUG-NNNN-<slug>.jesl.json` <-> `BUG-NNNN-<slug>.md`.
 *   4. Pass-2 JSON-only mutation + bounded footer update (zero `.replace()` splicing).
 *   5. Chokepoint 3 pre-stdout/pre-exit full bundle verification across `--out`.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  YAML_BANNED_MESSAGE,
  companionJsonPathForMd,
  hasYamlFrontmatter,
  isYamlPath,
  validateMpseCardPair,
} from "@fac/core";
import type {
  AtomicBugRecord,
  BlastHopsSummary,
  BrainToolName,
  BugSeverity,
  Pass2FcpEnrichment,
  Stage0InputCard,
  TriageLane,
} from "./contracts";

export const PASS2_FCP_START = "<!-- PASS2_FCP_START -->";
export const PASS2_FCP_END = "<!-- PASS2_FCP_END -->";

export const MAX_JSON_NOTES_CHARS = 1600;
export const MIN_JSON_NOTES_CHARS = 24;

const GENERATION_NODE_TYPES = new Set([
  "prompt",
  "shadow-agent",
  "subagent-dispatch",
  "generation",
  "systemone-8090-judge",
]);

const KNOWN_TIER1_JESL_NODE_TYPES = new Set([
  "event-filter",
  "capture-engine",
  "machine",
  "gate",
  "oracle-gate",
  "circuit-breaker",
  "state-machine",
  "journal-sink",
  "triplet-writer",
  "sqlite-sink",
  "replay-source",
  "pipeline",
  "parallel",
  "retry-chain",
  "fallback-chain",
  "pause",
  "cron-trigger",
  "event-reactivate",
  "ratio-classifier",
  "synapse",
  "intent-classifier",
  "escalation-memory",
  "evidence-gate",
  "layer-loader",
  "math-eval",
  "oracle-discharge",
  "claim-gate",
  "config-lock",
  "workflow-machine",
  "mpse-discharge",
  "fta-input-transformer",
  "fta-decision-gate",
  "evidence-machine",
  "audit-registry",
  "shell-exec",
  "python-exec",
  "http-request",
  "file-io",
]);

const VALID_GATEWAY_ANCHOR_KINDS = new Set([
  "mpse",
  "afmc",
  "stdout",
  "sqlite_outcome",
  "report_gate",
  "hook_cwd",
  "composite",
]);

export type FirewallErrorCode =
  | "YAML_FORBIDDEN"
  | "JESL_OUTPUT_GATE_FIREWALL_BLOCKED";

export class JeslOutputGateError extends Error {
  readonly code: FirewallErrorCode;
  readonly detail: Record<string, unknown>;

  constructor(
    code: FirewallErrorCode,
    message: string,
    detail: Record<string, unknown> = {},
  ) {
    super(`${code}: ${message}`);
    this.name = "JeslOutputGateError";
    this.code = code;
    this.detail = detail;
  }
}

export interface JeslVerifyWorkflowNode {
  readonly id: string;
  readonly type: string;
  readonly config?: Record<string, unknown>;
}

export interface JeslVerifyWorkflowEdge {
  readonly from: string;
  readonly to: string;
  readonly via: string;
}

export interface JeslVerifyCardV1 {
  readonly $schema: "trident-workflow-v1";
  readonly meta: {
    readonly name: string;
    readonly tier: 1;
    readonly description: string;
  };
  readonly nodes: ReadonlyArray<JeslVerifyWorkflowNode>;
  readonly edges: ReadonlyArray<JeslVerifyWorkflowEdge>;
  readonly vars: Readonly<Record<string, string>>;
}

export interface FtaEvalSpecV1 {
  readonly anchor: {
    readonly kind: "stdout" | "mpse" | "afmc" | "sqlite_outcome" | "report_gate" | "hook_cwd" | "composite";
    readonly id: string;
    readonly [key: string]: unknown;
  };
}

export interface AtomicJeslBugCardV2 {
  readonly $schema: "AtomicJeslBugCard.v2";
  readonly bug_id: string;
  readonly slug: string;
  readonly brain: "FASB" | "FISB";
  readonly triage_lane: TriageLane;
  readonly severity: BugSeverity;
  readonly category: string;
  readonly hard_veto_code: string;
  readonly file: string;
  readonly line_start: number;
  readonly line_end: number;
  readonly symbol: string;
  readonly quote_sha256: string;
  readonly ripwire_callers: ReadonlyArray<string>;
  readonly ripwire_blast_hops: BlastHopsSummary;
  readonly graphify_node_id: string;
  readonly graphify_community: string;
  readonly cot_psychology_class: string;
  readonly violated_mpse_ids: ReadonlyArray<string>;
  readonly notes: string;
  readonly notes_author: "aether_acp" | "deterministic_analyzer";
  readonly companion_md: string;
  readonly jesl_verify_card: JeslVerifyCardV1;
  readonly fta_eval_spec: FtaEvalSpecV1;
  readonly pass2_fcp_enrichment: Pass2FcpEnrichment | null;
}

function parseJsonOrFirewallError(filePath: string, label: string): unknown {
  try {
    return JSON.parse(Fs.readFileSync(filePath, "utf-8"));
  } catch (e) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${label} ${filePath} failed RFC 8259 parse: ${e instanceof Error ? e.message : String(e)}`,
    );
  }
}

export function slugifyBugCategory(category: string): string {
  const cleaned = category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "defect";
}

export function bugPairFilenames(bugId: string, slug: string): {
  readonly jsonName: string;
  readonly mdName: string;
} {
  const normSlug = slugifyBugCategory(slug);
  return {
    jsonName: `${bugId}-${normSlug}.jesl.json`,
    mdName: `${bugId}-${normSlug}.md`,
  };
}

/** Binary deterministic YAML write gate — zero SOPK, zero regex intent classification. */
export function assertNoYamlWrite(filePath: string, content: string): void {
  if (isYamlPath(filePath)) {
    throw new JeslOutputGateError("YAML_FORBIDDEN", `${YAML_BANNED_MESSAGE} (path=${filePath})`, {
      filePath,
    });
  }
  if (filePath.toLowerCase().endsWith(".jesl.md")) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `Hybrid '.jesl.md' files are permanently banned; emit paired '.jesl.json' + '.md' (${filePath})`,
      { filePath },
    );
  }
  if (hasYamlFrontmatter(content)) {
    throw new JeslOutputGateError(
      "YAML_FORBIDDEN",
      `${YAML_BANNED_MESSAGE} (YAML frontmatter detected in ${filePath})`,
      { filePath },
    );
  }
}

let atomicWriteCounter = 0;

/** Atomic write via sibling temp file + rename, guarded by binary YAML write ban. */
export function atomicWriteFileChecked(filePath: string, content: string): void {
  assertNoYamlWrite(filePath, content);
  Fs.mkdirSync(Path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}.${++atomicWriteCounter}`;
  Fs.writeFileSync(tmpPath, content, "utf-8");
  Fs.renameSync(tmpPath, filePath);
}

/** Build a lean, executive 1-paragraph plain-English `notes` string suitable for `.jesl.json`. */
export function normalizeLeanJsonNotes(params: {
  readonly rawNotes?: string;
  readonly fallbackSummary: string;
  readonly targetFix: string;
}): string {
  const cleanedRaw = (params.rawNotes ?? "")
    .replace(/\r?\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const base = cleanedRaw.length >= MIN_JSON_NOTES_CHARS
    ? cleanedRaw
    : `${params.fallbackSummary} Required fix: ${params.targetFix}`
        .replace(/\r?\n+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
  if (base.length <= MAX_JSON_NOTES_CHARS) {
    return base;
  }
  return `${base.slice(0, MAX_JSON_NOTES_CHARS - 3).trimEnd()}...`;
}

/** Build a deterministic, zero-LLM `tier: 1` `trident-workflow-v1` + `fta_eval_spec` contract for a bug. */
export function buildDeterministicJeslVerifyContracts(params: {
  readonly bugId: string;
  readonly slug: string;
  readonly brain: "FASB" | "FISB";
  readonly relPath: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly hardVetoCode: string;
  readonly category: string;
  readonly quoteSha256: string;
  readonly verbatimQuote: string;
}): { readonly jeslVerifyCard: JeslVerifyCardV1; readonly ftaEvalSpec: FtaEvalSpecV1 } {
  const safeName = `verify-${params.bugId.toLowerCase()}-${slugifyBugCategory(params.slug)}`;
  const quoteSnippet = params.verbatimQuote.replace(/\r?\n/g, " ").trim().slice(0, 180);

  const jeslVerifyCard: JeslVerifyCardV1 = {
    $schema: "trident-workflow-v1",
    meta: {
      name: safeName,
      tier: 1,
      description: `Deterministic 0-LLM verification contract for ${params.bugId} (${params.category} / ${params.hardVetoCode}) at ${params.relPath}:${params.lineStart}-${params.lineEnd}`,
    },
    nodes: [
      {
        id: "n_anchor",
        type: "fta-input-transformer",
        config: {
          anchor: {
            kind: "stdout",
            id: `${params.bugId.toLowerCase()}-anchor`,
            exitCode: 2,
            stdout: `${params.hardVetoCode}:${params.relPath}:${params.lineStart}-${params.lineEnd}:${quoteSnippet}`,
            forbiddenSubstrings: [params.hardVetoCode],
            isMockedFixture: false,
          },
        },
      },
      {
        id: "n_gate",
        type: "fta-decision-gate",
        config: {
          requireProofClass: "RUNTIME_PROVEN",
          forbidVetoes: [params.hardVetoCode],
        },
      },
    ],
    edges: [
      {
        from: "n_anchor",
        to: "n_gate",
        via: "anchor_out",
      },
    ],
    vars: {
      bug_id: params.bugId,
      brain: params.brain,
      target_file: params.relPath,
      line_range: `${params.lineStart}-${params.lineEnd}`,
      hard_veto_code: params.hardVetoCode,
      quote_sha256: params.quoteSha256,
    },
  };

  const ftaEvalSpec: FtaEvalSpecV1 = {
    anchor: {
      kind: "stdout",
      id: `${params.bugId.toLowerCase()}-fta-anchor`,
      exitCode: 2,
      stdout: `${params.hardVetoCode}:${params.relPath}:${params.lineStart}-${params.lineEnd}:${quoteSnippet}`,
      forbiddenSubstrings: [params.hardVetoCode],
      isMockedFixture: false,
    },
  };

  return { jeslVerifyCard, ftaEvalSpec };
}

/** Validate `tier: 1` `trident-workflow-v1` schema + acyclicity (zero generative nodes). */
export function validateJeslVerifyCardTier1(card: unknown, context: string): void {
  if (!card || typeof card !== "object" || Array.isArray(card)) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: jesl_verify_card must be a JSON object`,
    );
  }
  const doc = card as Record<string, unknown>;
  if (doc["$schema"] !== "trident-workflow-v1") {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: jesl_verify_card.$schema must equal "trident-workflow-v1" (got ${String(doc["$schema"])})`,
    );
  }
  const meta = doc["meta"] as Record<string, unknown> | undefined;
  if (!meta || typeof meta !== "object" || meta["tier"] !== 1 || typeof meta["name"] !== "string" || !meta["name"].trim()) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: jesl_verify_card.meta must declare tier=1 (0-LLM deterministic) and non-empty name`,
    );
  }
  const nodes = doc["nodes"];
  if (!Array.isArray(nodes) || nodes.length === 0) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: jesl_verify_card.nodes must be a non-empty array`,
    );
  }
  const nodeIds = new Set<string>();
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const rawNode of nodes) {
    if (!rawNode || typeof rawNode !== "object" || Array.isArray(rawNode)) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: invalid node entry`);
    }
    const n = rawNode as Record<string, unknown>;
    const id = typeof n["id"] === "string" ? n["id"].trim() : "";
    const type = typeof n["type"] === "string" ? n["type"].trim() : "";
    if (!id || nodeIds.has(id)) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: missing or duplicate node id '${id}'`);
    }
    if (GENERATION_NODE_TYPES.has(type) || n["class"] === "generation") {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${context}: [JESL TIER-VIOLATION] generative node '${type}' forbidden inside tier=1 jesl_verify_card`,
      );
    }
    if (!KNOWN_TIER1_JESL_NODE_TYPES.has(type)) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${context}: [JESL UNKNOWN-NODE] unknown tier=1 node type '${type}'`,
      );
    }
    nodeIds.add(id);
    inDegree.set(id, 0);
    adj.set(id, []);
  }

  const edges = doc["edges"];
  if (!Array.isArray(edges)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: jesl_verify_card.edges must be an array`);
  }
  for (const rawEdge of edges) {
    if (!rawEdge || typeof rawEdge !== "object" || Array.isArray(rawEdge)) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: invalid edge entry`);
    }
    const e = rawEdge as Record<string, unknown>;
    const from = typeof e["from"] === "string" ? e["from"] : "";
    const to = typeof e["to"] === "string" ? e["to"] : "";
    const via = typeof e["via"] === "string" ? e["via"] : "";
    if (!nodeIds.has(from) || !nodeIds.has(to) || !via.trim()) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${context}: edge (${from} -> ${to} via ${via}) references unknown node or empty via`,
      );
    }
    adj.get(from)!.push(to);
    inDegree.set(to, inDegree.get(to)! + 1);
  }

  const queue = [...inDegree.entries()].filter(([, deg]) => deg === 0).map(([id]) => id);
  let visited = 0;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    visited++;
    for (const nxt of adj.get(cur) ?? []) {
      const nextDeg = inDegree.get(nxt)! - 1;
      inDegree.set(nxt, nextDeg);
      if (nextDeg === 0) queue.push(nxt);
    }
  }
  if (visited !== nodeIds.size) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: [JESL CYCLE] cyclic edges in jesl_verify_card`,
    );
  }

  const vars = doc["vars"];
  if (vars !== undefined) {
    if (!vars || typeof vars !== "object" || Array.isArray(vars)) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: jesl_verify_card.vars must be string record`);
    }
    for (const [k, v] of Object.entries(vars as Record<string, unknown>)) {
      if (typeof v !== "string") {
        throw new JeslOutputGateError(
          "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
          `${context}: jesl_verify_card.vars['${k}'] must be a string (got ${typeof v})`,
        );
      }
    }
  }
}

export function validateFtaEvalSpec(spec: unknown, context: string): void {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: fta_eval_spec must be an object`);
  }
  const rec = spec as Record<string, unknown>;
  if ("systemOneCard" in rec && rec["systemOneCard"] !== undefined && rec["systemOneCard"] !== null) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: fta_eval_spec must be 0-LLM deterministic (systemOneCard forbidden)`,
    );
  }
  const anchor = rec["anchor"] as Record<string, unknown> | undefined;
  if (!anchor || typeof anchor !== "object" || !VALID_GATEWAY_ANCHOR_KINDS.has(String(anchor["kind"] ?? ""))) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: fta_eval_spec.anchor.kind invalid (${String(anchor?.["kind"])})`,
    );
  }
  if (typeof anchor["id"] !== "string" || !anchor["id"].trim()) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: fta_eval_spec.anchor.id missing`);
  }
}

export function validateAtomicBugCardJson(card: unknown, context: string): AtomicJeslBugCardV2 {
  if (!card || typeof card !== "object" || Array.isArray(card)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: bug card must be a JSON object`);
  }
  const c = card as Record<string, unknown>;
  if (c["$schema"] !== "AtomicJeslBugCard.v2") {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: $schema must be "AtomicJeslBugCard.v2" (got ${String(c["$schema"])})`,
    );
  }
  const bugId = String(c["bug_id"] ?? "");
  if (!/^BUG-[0-9]{4,}$/.test(bugId)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: invalid bug_id '${bugId}'`);
  }
  const slug = String(c["slug"] ?? "");
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: invalid slug '${slug}'`);
  }
  const sha = String(c["quote_sha256"] ?? "");
  if (!/^[a-f0-9]{64}$/i.test(sha)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: invalid quote_sha256 '${sha}'`);
  }
  const notes = typeof c["notes"] === "string" ? c["notes"].trim() : "";
  if (notes.length < MIN_JSON_NOTES_CHARS) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: mandatory plain-English 'notes' missing or too short (${notes.length} < ${MIN_JSON_NOTES_CHARS} chars)`,
    );
  }
  if (notes.length > MAX_JSON_NOTES_CHARS) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: 'notes' exceeds lean JSON cap (${notes.length} > ${MAX_JSON_NOTES_CHARS} chars); full dense prose belongs in companion .md`,
    );
  }
  if (/^#{1,3}\s+/m.test(notes) || notes.includes("```")) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: 'notes' in .jesl.json must be a concise plain-English paragraph, not a full Markdown document`,
    );
  }
  const expectedMd = `${bugId}-${slug}.md`;
  if (c["companion_md"] !== expectedMd) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: companion_md must equal '${expectedMd}' (got '${String(c["companion_md"])}')`,
    );
  }
  if (c["brain"] !== "FASB" && c["brain"] !== "FISB") {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: brain must be "FASB" or "FISB" (got ${String(c["brain"])})`,
    );
  }
  const validLanes = new Set(["CLEAN", "WARNING", "RED_FLAG", "UNTRIAGED"]);
  if (typeof c["triage_lane"] !== "string" || !validLanes.has(c["triage_lane"])) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: invalid triage_lane '${String(c["triage_lane"])}'`,
    );
  }
  const validSeverities = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
  if (typeof c["severity"] !== "string" || !validSeverities.has(c["severity"])) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: invalid severity '${String(c["severity"])}'`,
    );
  }
  for (const strKey of ["category", "hard_veto_code", "file"] as const) {
    if (typeof c[strKey] !== "string" || !(c[strKey] as string).trim()) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${context}: required non-empty string field '${strKey}' missing or invalid`,
      );
    }
  }
  for (const optStrKey of ["symbol", "graphify_node_id", "graphify_community", "cot_psychology_class"] as const) {
    if (typeof c[optStrKey] !== "string") {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${context}: required string field '${optStrKey}' missing or invalid`,
      );
    }
  }
  const lineStart = c["line_start"];
  const lineEnd = c["line_end"];
  if (
    typeof lineStart !== "number" ||
    !Number.isInteger(lineStart) ||
    lineStart < 0 ||
    typeof lineEnd !== "number" ||
    !Number.isInteger(lineEnd) ||
    lineEnd < lineStart
  ) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: line_start/line_end must be integers with 0 <= line_start <= line_end (got ${String(lineStart)}..${String(lineEnd)})`,
    );
  }
  if (!Array.isArray(c["ripwire_callers"]) || !c["ripwire_callers"].every((x) => typeof x === "string")) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: ripwire_callers must be an array of strings`,
    );
  }
  const hops = c["ripwire_blast_hops"] as Record<string, unknown> | undefined;
  if (
    !hops ||
    typeof hops !== "object" ||
    Array.isArray(hops) ||
    typeof hops["h1"] !== "number" ||
    !Number.isInteger(hops["h1"]) ||
    hops["h1"] < 0 ||
    typeof hops["h2"] !== "number" ||
    !Number.isInteger(hops["h2"]) ||
    hops["h2"] < 0 ||
    typeof hops["h3"] !== "number" ||
    !Number.isInteger(hops["h3"]) ||
    hops["h3"] < 0
  ) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: ripwire_blast_hops must be { h1, h2, h3 } of non-negative integers`,
    );
  }
  if (c["notes_author"] !== "aether_acp" && c["notes_author"] !== "deterministic_analyzer") {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: notes_author must be "aether_acp" or "deterministic_analyzer" (got ${String(c["notes_author"])})`,
    );
  }
  const p2 = c["pass2_fcp_enrichment"];
  if (p2 !== null) {
    const p2Obj = p2 as Record<string, unknown> | undefined;
    const p2Hops = p2Obj?.["blast_hops"] as Record<string, unknown> | undefined;
    const p2Score = p2Obj?.["matrix_score"];
    const p2ScoreValid =
      (typeof p2Score === "number" && !Number.isNaN(p2Score)) ||
      p2Score === "-Infinity" ||
      p2Score === "Infinity";
    const p2HopsValid =
      Boolean(p2Hops) &&
      typeof p2Hops === "object" &&
      !Array.isArray(p2Hops) &&
      typeof p2Hops?.["h1"] === "number" &&
      Number.isInteger(p2Hops["h1"]) &&
      p2Hops["h1"] >= 0 &&
      typeof p2Hops?.["h2"] === "number" &&
      Number.isInteger(p2Hops["h2"]) &&
      p2Hops["h2"] >= 0 &&
      typeof p2Hops?.["h3"] === "number" &&
      Number.isInteger(p2Hops["h3"]) &&
      p2Hops["h3"] >= 0;
    if (
      !p2Obj ||
      typeof p2Obj !== "object" ||
      Array.isArray(p2Obj) ||
      typeof p2Obj["status"] !== "string" ||
      !p2ScoreValid ||
      (p2Obj["matrix_action"] !== "ALLOW" && p2Obj["matrix_action"] !== "ESCALATE" && p2Obj["matrix_action"] !== "HARD_DENY") ||
      !Array.isArray(p2Obj["hard_vetoes"]) ||
      typeof p2Obj["matched_archetype"] !== "string" ||
      typeof p2Obj["risk_prob"] !== "number" ||
      !Number.isFinite(p2Obj["risk_prob"]) ||
      !p2HopsValid
    ) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${context}: pass2_fcp_enrichment must be null or a valid Pass2FcpEnrichment object with finite/signed-infinity matrix_score and non-negative integer blast_hops {h1,h2,h3}`,
      );
    }
  }
  if (!Array.isArray(c["violated_mpse_ids"]) || c["violated_mpse_ids"].length === 0 || !c["violated_mpse_ids"].every((x) => typeof x === "string" && x.trim().length > 0)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${context}: violated_mpse_ids must be non-empty strings`);
  }

  validateJeslVerifyCardTier1(c["jesl_verify_card"], context);
  validateFtaEvalSpec(c["fta_eval_spec"], context);

  return card as AtomicJeslBugCardV2;
}

export function renderPass2FooterBlock(pass2: Pass2FcpEnrichment | null): string {
  if (!pass2) {
    return [
      PASS2_FCP_START,
      "## Pass-2 · Phase-2 FCP Matrix & Blast Verdict",
      "- **Status:** Pending Stage-3 Phase-2 FCP matrix resolution.",
      PASS2_FCP_END,
    ].join("\n");
  }
  return [
    PASS2_FCP_START,
    "## Pass-2 · Phase-2 FCP Matrix & Blast Verdict",
    `- **Verdict:** \`${pass2.status}\` · \`${pass2.matrix_action}\` (\`matrix_score=${String(pass2.matrix_score)}\`)`,
    `- **Matched Archetype (272w BM-TCA):** \`${pass2.matched_archetype}\` (\`p=${pass2.risk_prob.toFixed(4)}\`)`,
    `- **Hard Vetoes:** \`${JSON.stringify(pass2.hard_vetoes)}\``,
    `- **Downstream Blast Hops:** \`h1=${pass2.blast_hops.h1}\`, \`h2=${pass2.blast_hops.h2}\`, \`h3=${pass2.blast_hops.h3}\``,
    PASS2_FCP_END,
  ].join("\n");
}

export function hasStandalonePass2Block(mdText: string): boolean {
  const lines = mdText.replace(/\r\n/g, "\n").split("\n");
  const startIdx = lines.findIndex((l) => l.trim() === PASS2_FCP_START);
  const endIdx = lines.findIndex((l) => l.trim() === PASS2_FCP_END);
  return startIdx !== -1 && endIdx !== -1 && endIdx > startIdx;
}

export function replaceBoundedPass2Block(mdText: string, newBlock: string, context: string): string {
  const normalized = mdText.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const startLines: number[] = [];
  const endLines: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    const t = (lines[i] ?? "").trim();
    if (t === PASS2_FCP_START) startLines.push(i);
    else if (t === PASS2_FCP_END) endLines.push(i);
  }
  if (startLines.length === 0 || endLines.length === 0 || endLines[0]! < startLines[0]!) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: companion .md missing bounded ${PASS2_FCP_START}..${PASS2_FCP_END} markers`,
    );
  }
  if (startLines.length > 1 || endLines.length > 1) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `${context}: duplicate ${PASS2_FCP_START} block detected in companion .md`,
    );
  }
  const s = startLines[0]!;
  const e = endLines[0]!;
  const replacementLines = newBlock.replace(/\r\n/g, "\n").split("\n");
  const merged = [...lines.slice(0, s), ...replacementLines, ...lines.slice(e + 1)].join("\n");
  return merged.endsWith("\n") ? merged : `${merged}\n`;
}

export function assertJsonMdFactParity(card: AtomicJeslBugCardV2, mdText: string, context: string): void {
  assertNoYamlWrite(card.companion_md, mdText);
  const { jsonName } = bugPairFilenames(card.bug_id, card.slug);
  const requiredTokens = [
    card.bug_id,
    jsonName,
    card.quote_sha256,
    card.hard_veto_code,
    PASS2_FCP_START,
    PASS2_FCP_END,
    ...card.violated_mpse_ids,
  ];
  for (const tok of requiredTokens) {
    if (!mdText.includes(tok)) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${context}: companion .md fact-parity drift — missing '${tok}' from ${jsonName}`,
      );
    }
  }
  if (card.pass2_fcp_enrichment) {
    const p2 = card.pass2_fcp_enrichment;
    const p2Tokens = [
      p2.status,
      p2.matched_archetype,
      `p=${p2.risk_prob.toFixed(4)}`,
      `matrix_score=${String(p2.matrix_score)}`,
      `h1=${p2.blast_hops.h1}`,
      `h2=${p2.blast_hops.h2}`,
      `h3=${p2.blast_hops.h3}`,
    ];
    for (const tok of p2Tokens) {
      if (!mdText.includes(tok)) {
        throw new JeslOutputGateError(
          "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
          `${context}: Pass-2 .md drift — missing '${tok}' matching ${jsonName}`,
        );
      }
    }
  }
}

/** CHOKEPOINT 1: Validate & atomically emit BOTH `BUG-NNNN-<slug>.jesl.json` + `BUG-NNNN-<slug>.md`. */
export function emitValidatedJeslBugPair(params: {
  readonly bugJeslCardsDir: string;
  readonly card: AtomicJeslBugCardV2;
  readonly denseMarkdown: string;
}): { readonly jsonPath: string; readonly mdPath: string } {
  const { jsonName, mdName } = bugPairFilenames(params.card.bug_id, params.card.slug);
  const jsonPath = Path.join(params.bugJeslCardsDir, jsonName);
  const mdPath = Path.join(params.bugJeslCardsDir, mdName);

  const validated = validateAtomicBugCardJson(params.card, jsonName);
  assertJsonMdFactParity(validated, params.denseMarkdown, mdName);

  const jsonText = `${JSON.stringify(validated, null, 2)}\n`;
  JSON.parse(jsonText);

  atomicWriteFileChecked(jsonPath, jsonText);
  atomicWriteFileChecked(mdPath, params.denseMarkdown.endsWith("\n") ? params.denseMarkdown : `${params.denseMarkdown}\n`);
  return { jsonPath, mdPath };
}

/** CHOKEPOINT 2: Pass-2 JSON-only mutation + bounded `.md` footer update. */
export function updateValidatedJeslBugPairPass2(params: {
  readonly bugJeslCardsDir: string;
  readonly bugId: string;
  readonly slug: string;
  readonly pass2: Pass2FcpEnrichment;
}): { readonly jsonPath: string; readonly mdPath: string; readonly updatedCard: AtomicJeslBugCardV2 } {
  const { jsonName, mdName } = bugPairFilenames(params.bugId, params.slug);
  const jsonPath = Path.join(params.bugJeslCardsDir, jsonName);
  const mdPath = Path.join(params.bugJeslCardsDir, mdName);

  if (!Fs.existsSync(jsonPath) || !Fs.existsSync(mdPath)) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `Pass-2 missing atomic pair in ${params.bugJeslCardsDir}: ${jsonName} / ${mdName}`,
    );
  }
  const existingJson = validateAtomicBugCardJson(
    JSON.parse(Fs.readFileSync(jsonPath, "utf-8")),
    jsonName,
  );
  const existingMd = Fs.readFileSync(mdPath, "utf-8");

  const updatedCard: AtomicJeslBugCardV2 = {
    ...existingJson,
    ripwire_blast_hops: { ...params.pass2.blast_hops },
    pass2_fcp_enrichment: {
      ...params.pass2,
      risk_prob: Number(params.pass2.risk_prob.toFixed(4)),
      hard_vetoes: [...params.pass2.hard_vetoes],
      blast_hops: { ...params.pass2.blast_hops },
    },
  };

  const updatedMd = replaceBoundedPass2Block(
    existingMd,
    renderPass2FooterBlock(updatedCard.pass2_fcp_enrichment),
    mdName,
  );

  emitValidatedJeslBugPair({
    bugJeslCardsDir: params.bugJeslCardsDir,
    card: updatedCard,
    denseMarkdown: updatedMd,
  });

  return { jsonPath, mdPath, updatedCard };
}

export function validateStage0InputCard(card: Stage0InputCard, requireTriaged: boolean): void {
  const validSchemas = new Set([
    "FasbInputJeslCard.v1",
    "FisbInputClaimCard.v1",
    "FisbDriftDecisionCard.v1",
    "FisbSealCandidateCard.v1",
  ]);
  if (!validSchemas.has(card.schema)) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `Invalid Stage-0 card schema '${card.schema}' on ${card.cardId}`,
    );
  }
  if (!/^[JCDS]-[0-9]{4,}$/.test(card.cardId)) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `Invalid Stage-0 cardId '${card.cardId}'`,
    );
  }
  if (!card.claimText.trim() || !card.claimSource.trim() || card.boundAxioms.length === 0) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `Incomplete Stage-0 card ${card.cardId}`,
    );
  }
  if (requireTriaged && (card.triageLane === "UNTRIAGED" || card.sopkProbViolation === null)) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `Stale UNTRIAGED Stage-0 card ${card.cardId} persisted after Stage-1 SOPK`,
    );
  }
}

export function assertZeroYamlInTree(rootDir: string): void {
  if (!Fs.existsSync(rootDir) || !Fs.statSync(rootDir).isDirectory()) return;
  const walk = (dir: string): void => {
    for (const entry of Fs.readdirSync(dir, { withFileTypes: true })) {
      const full = Path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (isYamlPath(entry.name)) {
        throw new JeslOutputGateError("YAML_FORBIDDEN", `${YAML_BANNED_MESSAGE} (found ${full})`);
      }
      if (entry.name.toLowerCase().endsWith(".jesl.md")) {
        throw new JeslOutputGateError(
          "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
          `Forbidden hybrid '.jesl.md' found in output tree: ${full}`,
        );
      }
      if (entry.name.toLowerCase().endsWith(".md")) {
        const txt = Fs.readFileSync(full, "utf-8");
        if (hasYamlFrontmatter(txt)) {
          throw new JeslOutputGateError(
            "YAML_FORBIDDEN",
            `${YAML_BANNED_MESSAGE} (YAML frontmatter found in ${full})`,
          );
        }
      }
    }
  };
  walk(rootDir);
}

/** CHOKEPOINT 3: Pre-stdout / pre-exit full `--out` bundle verification firewall. */
export function verifyOutputBundleBeforeExit(params: {
  readonly outDir: string;
  readonly tool: BrainToolName;
  readonly expectedBugs: ReadonlyArray<AtomicBugRecord>;
  readonly requirePass2: boolean;
  readonly graphFilename: "graphify_bugs.json" | "claim_graph.json";
  readonly requireTriagedStage0?: boolean;
}): {
  readonly checkedBugPairs: number;
  readonly checkedMpseCards: number;
  readonly zeroYamlVerified: true;
} {
  const outDir = Path.resolve(params.outDir);
  assertZeroYamlInTree(outDir);

  const mpseDir = Path.join(outDir, "mpse_cards");
  if (!Fs.existsSync(mpseDir) || !Fs.statSync(mpseDir).isDirectory()) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `Missing mpse_cards/ at ${mpseDir}`);
  }
  const mpseMdFiles = Fs.readdirSync(mpseDir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => Path.join(mpseDir, f));
  if (mpseMdFiles.length === 0) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `0 MPSE .md cards in ${mpseDir}`);
  }
  for (const mdFile of mpseMdFiles) {
    const companionJson = companionJsonPathForMd(mdFile);
    if (!Fs.existsSync(companionJson)) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `MPSE card ${mdFile} is missing required companion pure-JSON contract ${companionJson}`,
      );
    }
    const parsedMeta = parseJsonOrFirewallError(companionJson, "MPSE companion JSON");
    if (!parsedMeta || typeof parsedMeta !== "object" || Array.isArray(parsedMeta)) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `MPSE companion JSON ${companionJson} root must be an object`,
      );
    }
    const mdText = Fs.readFileSync(mdFile, "utf-8");
    const check = validateMpseCardPair(mdText, parsedMeta as Record<string, unknown>, mdFile);
    if (!check.passed) {
      throw new JeslOutputGateError(
        check.errors.some((e) => e.includes("YAML_FORBIDDEN"))
          ? "YAML_FORBIDDEN"
          : "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `MPSE card pair ${mdFile} + ${companionJson} failed gate: ${check.errors.join("; ")}`,
      );
    }
  }

  const jInPath = Path.join(
    mpseDir,
    params.tool === "fasb" ? "input_jesl_cards.json" : "input_claim_cards.json",
  );
  if (params.requireTriagedStage0 !== false) {
    if (!Fs.existsSync(jInPath)) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `Missing required Stage-0 triaged J_in manifest at ${jInPath}`,
      );
    }
    const rawJIn = parseJsonOrFirewallError(jInPath, "Stage-0 J_in manifest") as Stage0InputCard[];
    if (!Array.isArray(rawJIn)) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${jInPath} must be a JSON array`);
    }
    for (const c of rawJIn) {
      validateStage0InputCard(c, true);
    }
  }

  const bugDir = Path.join(outDir, "bug_jesl_cards");
  if (!Fs.existsSync(bugDir) || !Fs.statSync(bugDir).isDirectory()) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `Missing bug_jesl_cards/ at ${bugDir}`);
  }
  const entries = Fs.readdirSync(bugDir).sort();
  const jeslJsonFiles = entries.filter((f) => f.endsWith(".jesl.json"));
  const bugMdFiles = entries.filter((f) => f.endsWith(".md"));

  if (jeslJsonFiles.length !== params.expectedBugs.length || bugMdFiles.length !== params.expectedBugs.length) {
    throw new JeslOutputGateError(
      "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
      `Bug card pair count mismatch in ${bugDir}: .jesl.json=${jeslJsonFiles.length}, .md=${bugMdFiles.length}, expected=${params.expectedBugs.length}`,
    );
  }

  for (const jf of jeslJsonFiles) {
    const stem = jf.slice(0, -".jesl.json".length);
    const companionMd = `${stem}.md`;
    if (!bugMdFiles.includes(companionMd)) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `Missing companion Markdown file '${companionMd}' for '${jf}'`,
      );
    }
    const card = validateAtomicBugCardJson(
      parseJsonOrFirewallError(Path.join(bugDir, jf), `Atomic bug card ${jf}`),
      jf,
    );
    if (params.requirePass2 && !card.pass2_fcp_enrichment) {
      throw new JeslOutputGateError(
        "JESL_OUTPUT_GATE_FIREWALL_BLOCKED",
        `${jf}: missing pass2_fcp_enrichment after Stage-3 Pass-2`,
      );
    }
    const mdText = Fs.readFileSync(Path.join(bugDir, companionMd), "utf-8");
    assertJsonMdFactParity(card, mdText, companionMd);
  }

  const reportPath = Path.join(outDir, "thanatos_report.md");
  const rcaPath = Path.join(outDir, "semantica_rca.json");
  const graphPath = Path.join(outDir, params.graphFilename);
  for (const reqPath of [reportPath, rcaPath, graphPath]) {
    if (!Fs.existsSync(reqPath)) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `Missing required artifact ${reqPath}`);
    }
  }
  const rcaParsed = parseJsonOrFirewallError(rcaPath, "semantica_rca.json");
  const graphParsed = parseJsonOrFirewallError(graphPath, params.graphFilename);
  if (!rcaParsed || typeof rcaParsed !== "object" || Array.isArray(rcaParsed)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `semantica_rca.json root must be a JSON object`);
  }
  if (!graphParsed || typeof graphParsed !== "object" || Array.isArray(graphParsed)) {
    throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${params.graphFilename} root must be a JSON object`);
  }
  const rcaObj = rcaParsed as Record<string, unknown>;
  const graphObj = graphParsed as Record<string, unknown>;
  if (params.requirePass2) {
    if (!rcaObj["pass2_fcp_enrichment"]) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `semantica_rca.json missing pass2_fcp_enrichment`);
    }
    if (!graphObj["pass2_fcp_enrichment"]) {
      throw new JeslOutputGateError("JESL_OUTPUT_GATE_FIREWALL_BLOCKED", `${params.graphFilename} missing pass2_fcp_enrichment`);
    }
  }

  return {
    checkedBugPairs: jeslJsonFiles.length,
    checkedMpseCards: mpseMdFiles.length,
    zeroYamlVerified: true,
  };
}

/**
 * Class facade over the consolidated 3-chokepoint JESL output-gate firewall
 * (satisfies blueprint §2/§13 `JeslOutputGateFirewall` contract symbol).
 */
export class JeslOutputGateFirewall {
  checkNoYamlWrite(filePath: string, content: string): void {
    assertNoYamlWrite(filePath, content);
  }

  validateCard(card: unknown, context: string): AtomicJeslBugCardV2 {
    return validateAtomicBugCardJson(card, context);
  }

  emitPair(params: {
    readonly bugJeslCardsDir: string;
    readonly card: AtomicJeslBugCardV2;
    readonly denseMarkdown: string;
  }): { readonly jsonPath: string; readonly mdPath: string } {
    return emitValidatedJeslBugPair(params);
  }

  updatePass2(params: {
    readonly bugJeslCardsDir: string;
    readonly bugId: string;
    readonly slug: string;
    readonly pass2: Pass2FcpEnrichment;
  }): { readonly jsonPath: string; readonly mdPath: string; readonly updatedCard: AtomicJeslBugCardV2 } {
    return updateValidatedJeslBugPairPass2(params);
  }

  assertZeroYaml(rootDir: string): void {
    assertZeroYamlInTree(rootDir);
  }

  verifyBundleBeforeExit(
    params: Parameters<typeof verifyOutputBundleBeforeExit>[0],
  ): ReturnType<typeof verifyOutputBundleBeforeExit> {
    return verifyOutputBundleBeforeExit(params);
  }
}
