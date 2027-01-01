/**
 * adapters/jesl_mpse_canon.ts — Strictly Read-Only Brain-2 Ars Umbris JESL + MPSE Canon Loader (FASB v2.1.0).
 *
 * Enforces mandatory positive controls:
 *   - AU: JESL -> `jesl-kernel-runtime.md` > 0 bytes
 *   - AU: MPSE -> `mpse-math-wins.md` > 0 bytes
 * Fails closed with `FASB_JESL_MPSE_CANON_ZERO` if either positive control is missing or 0 bytes.
 * Strictly read-only: ZERO writes to KNOWLEDGE_GRAPHS/.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";

export const DEFAULT_AU_JESL_CARDS_DIR =
  `${process.env.FRACTAL_AU_DIR || `${process.env.HOME || "."}/.fractal-intelligence/brains/ars-umbris`}/JESL/graph/cards`;

export const DEFAULT_AU_MPSE_DIR =
  `${process.env.FRACTAL_AU_DIR || `${process.env.HOME || "."}/.fractal-intelligence/brains/ars-umbris`}/MPSE`;

export class JeslMpseCanonError extends Error {
  readonly code: "FASB_JESL_MPSE_CANON_ZERO";
  readonly detail: Record<string, unknown>;

  constructor(message: string, detail: Record<string, unknown> = {}) {
    super(`FASB_JESL_MPSE_CANON_ZERO: ${message}`);
    this.name = "JeslMpseCanonError";
    this.code = "FASB_JESL_MPSE_CANON_ZERO";
    this.detail = detail;
  }
}

export interface CanonCardSummary {
  readonly graph: "JESL" | "MPSE";
  readonly id: string;
  readonly relPath: string;
  readonly filePath: string;
  readonly byteLength: number;
  readonly sha256: string;
}

export interface JeslMpseCanonSubstrate {
  readonly jeslRootDir: string;
  readonly mpseRootDir: string;
  readonly jeslCards: ReadonlyArray<CanonCardSummary>;
  readonly mpseCards: ReadonlyArray<CanonCardSummary>;
  readonly jeslCardsLoaded: number;
  readonly mpseCardsLoaded: number;
  readonly jeslPositiveControlPassed: boolean;
  readonly mpsePositiveControlPassed: boolean;
  readonly compactPromptAnchor: string;
}

function walkMarkdownCards(rootDir: string, graph: "JESL" | "MPSE"): CanonCardSummary[] {
  if (!Fs.existsSync(rootDir) || !Fs.statSync(rootDir).isDirectory()) {
    return [];
  }
  const out: CanonCardSummary[] = [];
  const walk = (dir: string, depth: number) => {
    if (depth > 5) return;
    for (const entry of Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name)
    )) {
      if (entry.isDirectory()) {
        if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
        walk(Path.join(dir, entry.name), depth + 1);
      } else if (
        entry.isFile() &&
        entry.name.toLowerCase().endsWith(".md") &&
        !entry.name.toLowerCase().endsWith(".jesl.md")
      ) {
        const full = Path.join(dir, entry.name);
        const stat = Fs.statSync(full);
        if (stat.size <= 0) continue;
        const content = Fs.readFileSync(full, "utf-8");
        if (content.includes("\0")) continue;
        const relPath = Path.relative(rootDir, full).replace(/\\/g, "/");
        const id = Path.basename(entry.name, ".md");
        out.push({
          graph,
          id,
          relPath,
          filePath: full,
          byteLength: stat.size,
          sha256: Crypto.createHash("sha256").update(content, "utf-8").digest("hex"),
        });
      }
    }
  };
  walk(rootDir, 0);
  return out;
}

export function loadJeslMpseCanonSubstrate(opts?: {
  readonly jeslDir?: string;
  readonly mpseDir?: string;
}): JeslMpseCanonSubstrate {
  const jeslRootDir = (
    opts?.jeslDir ??
    process.env.FASB_AU_JESL_DIR ??
    DEFAULT_AU_JESL_CARDS_DIR
  ).trim();
  const mpseRootDir = (
    opts?.mpseDir ??
    process.env.FASB_AU_MPSE_DIR ??
    DEFAULT_AU_MPSE_DIR
  ).trim();

  const jeslCards = walkMarkdownCards(jeslRootDir, "JESL");
  const mpseCards = walkMarkdownCards(mpseRootDir, "MPSE");

  const jeslPos = jeslCards.find(
    (c) => c.id.toLowerCase() === "jesl-kernel-runtime" && c.byteLength > 0
  );
  if (!jeslPos) {
    throw new JeslMpseCanonError(
      `AU: JESL positive control failed: 'jesl-kernel-runtime.md' missing or 0 bytes under ${jeslRootDir}`,
      { jeslRootDir, jeslCardsLoaded: jeslCards.length }
    );
  }

  const mpsePos = mpseCards.find(
    (c) => c.id.toLowerCase() === "mpse-math-wins" && c.byteLength > 0
  );
  if (!mpsePos) {
    throw new JeslMpseCanonError(
      `AU: MPSE positive control failed: 'mpse-math-wins.md' missing or 0 bytes under ${mpseRootDir}`,
      { mpseRootDir, mpseCardsLoaded: mpseCards.length }
    );
  }

  const compactPromptAnchor = [
    `=== BRAIN-2 FOUNDATION CANON (JESL=${jeslCards.length} cards, MPSE=${mpseCards.length} cards · Read-Only Verified) ===`,
    `- JESL-LAW-01 (YAML_FORBIDDEN): Zero .yaml/.yml files, zero .jesl.md hybrids, zero YAML frontmatter in JESL/MPSE/reports (pure JSON or pure MD only).`,
    `- AU:JESL D-11 / token-03: trident-workflow-v1 cards MUST be RFC 8259 JSON; tier=1 MUST contain zero LLM/prompt/agent nodes; tier=2 generative nodes MUST declare bracket(contract, repair.max<=2, confidenceFloor>=0.55).`,
    `- AU:JESL D-10 / F023 / KCL: Live Effect Layers (ShellLive/FsLive/HttpLive/LlmLive) MUST NOT return dummy constants; channels.write MUST NOT swallow failures with catchAll(() => Effect.void) or infill missing outputs with { ok: 1 }; journal hash preimage MUST include ts.`,
    `- AU:MPSE MPSE-MATH-WINS / KB-MPSE-02: MPSE equations MUST be falsifiable math (no prose stuffed in $$...$$, no tautologies x=x/1=1, balanced $$, paired .json+.md, zero raw NUL bytes \\x00).`,
  ].join("\n");

  return {
    jeslRootDir,
    mpseRootDir,
    jeslCards,
    mpseCards,
    jeslCardsLoaded: jeslCards.length,
    mpseCardsLoaded: mpseCards.length,
    jeslPositiveControlPassed: true,
    mpsePositiveControlPassed: true,
    compactPromptAnchor,
  };
}
