/**
 * adapters/arsumbris.ts — Strictly Read-Only Brain-2 Ars Umbris Adapter (`FIC-AX-01..12`).
 *
 * Enforces mandatory positive control (`FIC-AX-01` > 0 bytes), failing closed with
 * `FISB_AU_SUBSTRATE_ZERO` on empty/missing graph directories. Zero writes to KNOWLEDGE_GRAPHS/.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";

export const DEFAULT_AU_FIC_CARDS_DIR =
  `${process.env.FRACTAL_AU_DIR || `${process.env.HOME || "."}/.fractal-intelligence/brains/ars-umbris`}/Fractal_Intelligence_Core/cards`;

export const DEFAULT_AU_JESL_CARDS_DIR =
  `${process.env.FRACTAL_AU_DIR || `${process.env.HOME || "."}/.fractal-intelligence/brains/ars-umbris`}/JESL/graph/cards`;

export const DEFAULT_AU_MPSE_DIR =
  `${process.env.FRACTAL_AU_DIR || `${process.env.HOME || "."}/.fractal-intelligence/brains/ars-umbris`}/MPSE`;

export const DEFAULT_AU_MAILBOX_PENDING_DIR =
  `${process.env.FRACTAL_AU_MAILBOX || `${process.env.HOME || "."}/.fractal-intelligence/state/au-mailbox`}/pending`;

export const DEFAULT_AU_MAILBOX_APPROVED_DIR =
  `${process.env.FRACTAL_AU_MAILBOX || `${process.env.HOME || "."}/.fractal-intelligence/state/au-mailbox`}/approved`;

export class ArsUmbrisSubstrateError extends Error {
  readonly code: "FISB_AU_SUBSTRATE_ZERO" | "FISB_AU_READ_ERROR";
  readonly detail: Record<string, unknown>;

  constructor(
    code: "FISB_AU_SUBSTRATE_ZERO" | "FISB_AU_READ_ERROR",
    message: string,
    detail: Record<string, unknown> = {}
  ) {
    super(`${code}: ${message}`);
    this.name = "ArsUmbrisSubstrateError";
    this.code = code;
    this.detail = detail;
  }
}

export interface ArsUmbrisCard {
  readonly id: string;
  readonly stem: string;
  readonly filePath: string;
  readonly name: string;
  readonly weightTier: string;
  readonly fcpAxis: string;
  readonly jeslGuard: string;
  readonly csaRef: string;
  readonly tldr: string;
  readonly impulseRootCured: string;
  readonly byteLength: number;
  readonly lineCount: number;
  readonly sha256: string;
  readonly content: string;
}

export interface ArsUmbrisSubstrate {
  readonly rootDir: string;
  readonly cards: ReadonlyMap<string, ArsUmbrisCard>;
  readonly cardsByStem: ReadonlyMap<string, ArsUmbrisCard>;
  readonly cardList: ReadonlyArray<ArsUmbrisCard>;
  readonly pendingMailboxAxioms: ReadonlyArray<string>;
  readonly cardsLoaded: number;
  readonly positiveControlPassed: boolean;
  readonly jeslCanonCardsLoaded?: number;
  readonly mpseCanonCardsLoaded?: number;
  readonly jeslMpsePromptAnchor?: string;
}

export interface MultiCanonGraphCount {
  readonly rootDir: string;
  readonly cardsLoaded: number;
  readonly positiveControlCard: string;
  readonly positiveControlPassed: boolean;
}

export interface MultiCanonSubstrate extends ArsUmbrisSubstrate {
  readonly jesl: MultiCanonGraphCount;
  readonly mpse: MultiCanonGraphCount;
  readonly jeslCanonCardsLoaded: number;
  readonly mpseCanonCardsLoaded: number;
  readonly jeslMpsePromptAnchor: string;
}

function parseCardFrontmatter(content: string): Record<string, string> {
  const lines = content.split(/\r?\n/);
  if (lines.length === 0 || lines[0]?.trim() !== "---") return {};
  let endIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i]?.trim() === "---") {
      endIdx = i;
      break;
    }
  }
  if (endIdx === -1) return {};
  const data: Record<string, string> = {};
  for (let i = 1; i < endIdx; i++) {
    const raw = lines[i]?.trim() ?? "";
    if (!raw || raw.startsWith("#")) continue;
    const colon = raw.indexOf(":");
    if (colon === -1) continue;
    const key = raw.slice(0, colon).trim();
    let val = raw.slice(colon + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).trim();
    }
    data[key] = val;
  }
  return data;
}

function resolveCardsDirectory(overrideDir?: string): string {
  const envDir =
    process.env.FISB_AU_GRAPH_DIR?.trim() || process.env.FISB_ARSUMBRIS_DIR?.trim();
  const raw = (
    overrideDir !== undefined
      ? overrideDir
      : process.env.FISB_AU_GRAPH_DIR === "" && process.env.FISB_ARSUMBRIS_DIR === undefined
        ? ""
        : envDir || DEFAULT_AU_FIC_CARDS_DIR
  ).trim();
  if (!raw || !Fs.existsSync(raw) || !Fs.statSync(raw).isDirectory()) {
    throw new ArsUmbrisSubstrateError(
      "FISB_AU_SUBSTRATE_ZERO",
      `Ars Umbris FIC graph directory missing or inaccessible: ${raw || "<empty>"}`,
      { dir: raw }
    );
  }
  const directCards = Fs.readdirSync(raw).filter((f) => /^fic-ax-\d+.*\.md$/i.test(f));
  if (directCards.length > 0) {
    return raw;
  }
  const nestedCardsDir = Path.join(raw, "cards");
  if (Fs.existsSync(nestedCardsDir) && Fs.statSync(nestedCardsDir).isDirectory()) {
    return nestedCardsDir;
  }
  return raw;
}

function discoverPendingMailboxAxioms(
  mailboxDirs: ReadonlyArray<string> = [
    DEFAULT_AU_MAILBOX_PENDING_DIR,
    DEFAULT_AU_MAILBOX_APPROVED_DIR,
  ]
): string[] {
  const found: string[] = [];
  for (const mailboxDir of mailboxDirs) {
    if (!Fs.existsSync(mailboxDir) || !Fs.statSync(mailboxDir).isDirectory()) {
      continue;
    }
    for (const name of Fs.readdirSync(mailboxDir).sort()) {
      const m = name.match(/fic-ax-(\d+)/i);
      if (m && m[1]) {
        found.push(`FIC-AX-${m[1].padStart(2, "0")}`);
      }
    }
  }
  return [...new Set(found)].sort();
}

/**
 * Load Brain-2 Ars Umbris `FIC-AX-*` cards strictly read-only with mandatory
 * `FIC-AX-01` positive control (> 0 bytes).
 */
export function loadArsUmbrisSubstrate(overrideDir?: string): ArsUmbrisSubstrate {
  const cardsDir = resolveCardsDirectory(overrideDir);
  const fileNames = Fs.readdirSync(cardsDir)
    .filter((f) => /^fic-ax-\d+.*\.md$/i.test(f))
    .sort();

  if (fileNames.length === 0) {
    throw new ArsUmbrisSubstrateError(
      "FISB_AU_SUBSTRATE_ZERO",
      `Ars Umbris positive control failed: 0 fic-ax-*.md cards found in ${cardsDir}`,
      { dir: cardsDir }
    );
  }

  const cards = new Map<string, ArsUmbrisCard>();
  const cardsByStem = new Map<string, ArsUmbrisCard>();
  const cardList: ArsUmbrisCard[] = [];

  for (const stem of fileNames) {
    const filePath = Path.join(cardsDir, stem);
    const stat = Fs.statSync(filePath);
    if (!stat.isFile() || stat.size <= 0) {
      continue;
    }
    const content = Fs.readFileSync(filePath, "utf-8");
    const fm = parseCardFrontmatter(content);
    const stemMatch = stem.match(/^fic-ax-(\d+)/i);
    const fallbackId = stemMatch?.[1] ? `FIC-AX-${stemMatch[1].padStart(2, "0")}` : stem.toUpperCase();
    const id = (fm["id"] || fallbackId).toUpperCase();
    const sha256 = Crypto.createHash("sha256").update(content, "utf-8").digest("hex");
    const lineCount = content.split(/\r?\n/).length;

    const card: ArsUmbrisCard = {
      id,
      stem,
      filePath,
      name: fm["name"] || id,
      weightTier: fm["weight_tier"] || "W5",
      fcpAxis: fm["fcp_axis"] || "unknown",
      jeslGuard: fm["jesl_guard"] || "FIC-V2",
      csaRef: fm["csa_ref"] || "",
      tldr: fm["tldr"] || "",
      impulseRootCured: fm["impulse_root_cured"] || "",
      byteLength: stat.size,
      lineCount,
      sha256,
      content,
    };
    cards.set(id, card);
    cardsByStem.set(stem, card);
    cardList.push(card);
  }

  const posControl = cards.get("FIC-AX-01");
  if (!posControl || posControl.byteLength <= 0) {
    throw new ArsUmbrisSubstrateError(
      "FISB_AU_SUBSTRATE_ZERO",
      `Ars Umbris positive control failed: FIC-AX-01 missing or 0 bytes in ${cardsDir}`,
      { dir: cardsDir, loadedCount: cardList.length }
    );
  }

  const extraCanon = probeOptionalJeslMpseCanon();

  return {
    rootDir: cardsDir,
    cards,
    cardsByStem,
    cardList,
    pendingMailboxAxioms: discoverPendingMailboxAxioms(),
    cardsLoaded: cardList.length,
    positiveControlPassed: true,
    ...(extraCanon
      ? {
          jeslCanonCardsLoaded: extraCanon.jesl.cardsLoaded,
          mpseCanonCardsLoaded: extraCanon.mpse.cardsLoaded,
          jeslMpsePromptAnchor: extraCanon.promptAnchor,
        }
      : {}),
  };
}

function walkCanonMdCount(rootDir: string, positiveControlBasename: string): {
  readonly cardsLoaded: number;
  readonly positiveControlPassed: boolean;
} {
  if (!Fs.existsSync(rootDir) || !Fs.statSync(rootDir).isDirectory()) {
    return { cardsLoaded: 0, positiveControlPassed: false };
  }
  let cardsLoaded = 0;
  let positiveControlPassed = false;
  const targetLower = positiveControlBasename.toLowerCase();
  const walk = (dir: string, depth: number) => {
    if (depth > 5) return;
    for (const entry of Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name)
    )) {
      if (entry.isDirectory()) {
        if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
        walk(Path.join(dir, entry.name), depth + 1);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
        const full = Path.join(dir, entry.name);
        const st = Fs.statSync(full);
        if (st.size <= 0) continue;
        cardsLoaded++;
        if (entry.name.toLowerCase() === targetLower) {
          positiveControlPassed = true;
        }
      }
    }
  };
  walk(rootDir, 0);
  return { cardsLoaded, positiveControlPassed };
}

function buildJeslMpsePromptAnchor(jeslCount: number, mpseCount: number): string {
  return [
    `=== BRAIN-2 MULTI-CANON FOUNDATION SUBSTRATE (JESL=${jeslCount} cards, MPSE=${mpseCount} cards · Read-Only) ===`,
    `- YAML_FORBIDDEN (JESL-LAW-01): Flag affirmative specs/blueprints/CoT proposing .yaml/.yml files, YAML frontmatter on MPSE/JESL/report cards, or .jesl.md hybrids instead of pure .json + .md pairs.`,
    `- AU:JESL D-10 / D-11 / F023: Flag specs proposing LLM/Aether/prompt nodes inside tier=1 deterministic verification kernels, non-JSON JESL cards, stub ShellLive/FsLive/LlmLive layers, or catchAll(() => Effect.void) / { ok: 1 } channel swallows.`,
    `- AU:MPSE MPSE-MATH-WINS / KB-MPSE-02: Flag specs proposing prose-only MPSE cards, vacuous tautologies (x=x, 1=1), prose stuffed inside $$...$$ without math operators, or .replace() text-splicing shortcuts over structured JSON/AST mutation.`,
  ].join("\n");
}

function probeOptionalJeslMpseCanon(): {
  readonly jesl: MultiCanonGraphCount;
  readonly mpse: MultiCanonGraphCount;
  readonly promptAnchor: string;
} | null {
  const jeslDir = (process.env.FISB_AU_JESL_DIR ?? DEFAULT_AU_JESL_CARDS_DIR).trim();
  const mpseDir = (process.env.FISB_AU_MPSE_DIR ?? DEFAULT_AU_MPSE_DIR).trim();
  const jeslWalk = walkCanonMdCount(jeslDir, "jesl-kernel-runtime.md");
  const mpseWalk = walkCanonMdCount(mpseDir, "mpse-math-wins.md");
  if (!jeslWalk.positiveControlPassed || !mpseWalk.positiveControlPassed) {
    return null;
  }
  return {
    jesl: {
      rootDir: jeslDir,
      cardsLoaded: jeslWalk.cardsLoaded,
      positiveControlCard: "jesl-kernel-runtime.md",
      positiveControlPassed: true,
    },
    mpse: {
      rootDir: mpseDir,
      cardsLoaded: mpseWalk.cardsLoaded,
      positiveControlCard: "mpse-math-wins.md",
      positiveControlPassed: true,
    },
    promptAnchor: buildJeslMpsePromptAnchor(jeslWalk.cardsLoaded, mpseWalk.cardsLoaded),
  };
}

/**
 * Load all 3 isolated Brain-2 Ars Umbris graphs strictly read-only with mandatory positive controls:
 *   1. Fractal_Intelligence_Core (`FIC-AX-01` > 0 bytes)
 *   2. JESL (`jesl-kernel-runtime.md` > 0 bytes)
 *   3. MPSE (`mpse-math-wins.md` > 0 bytes)
 * Fails closed with `FISB_AU_SUBSTRATE_ZERO` if ANY of the 3 positive controls fails.
 */
export function loadMultiCanonSubstrate(opts?: {
  readonly ficDir?: string;
  readonly jeslDir?: string;
  readonly mpseDir?: string;
}): MultiCanonSubstrate {
  const fic = loadArsUmbrisSubstrate(opts?.ficDir);
  const jeslDir = (opts?.jeslDir ?? process.env.FISB_AU_JESL_DIR ?? DEFAULT_AU_JESL_CARDS_DIR).trim();
  const mpseDir = (opts?.mpseDir ?? process.env.FISB_AU_MPSE_DIR ?? DEFAULT_AU_MPSE_DIR).trim();

  const jeslWalk = walkCanonMdCount(jeslDir, "jesl-kernel-runtime.md");
  if (!jeslWalk.positiveControlPassed) {
    throw new ArsUmbrisSubstrateError(
      "FISB_AU_SUBSTRATE_ZERO",
      `Ars Umbris JESL positive control failed: jesl-kernel-runtime.md missing or 0 bytes in ${jeslDir}`,
      { dir: jeslDir, loadedCount: jeslWalk.cardsLoaded }
    );
  }

  const mpseWalk = walkCanonMdCount(mpseDir, "mpse-math-wins.md");
  if (!mpseWalk.positiveControlPassed) {
    throw new ArsUmbrisSubstrateError(
      "FISB_AU_SUBSTRATE_ZERO",
      `Ars Umbris MPSE positive control failed: mpse-math-wins.md missing or 0 bytes in ${mpseDir}`,
      { dir: mpseDir, loadedCount: mpseWalk.cardsLoaded }
    );
  }

  const promptAnchor = buildJeslMpsePromptAnchor(jeslWalk.cardsLoaded, mpseWalk.cardsLoaded);
  return {
    ...fic,
    jesl: {
      rootDir: jeslDir,
      cardsLoaded: jeslWalk.cardsLoaded,
      positiveControlCard: "jesl-kernel-runtime.md",
      positiveControlPassed: true,
    },
    mpse: {
      rootDir: mpseDir,
      cardsLoaded: mpseWalk.cardsLoaded,
      positiveControlCard: "mpse-math-wins.md",
      positiveControlPassed: true,
    },
    jeslCanonCardsLoaded: jeslWalk.cardsLoaded,
    mpseCanonCardsLoaded: mpseWalk.cardsLoaded,
    jeslMpsePromptAnchor: promptAnchor,
  };
}

export function resolveFicAxiomCard(
  substrate: ArsUmbrisSubstrate,
  axiomIdOrStem: string
): ArsUmbrisCard | null {
  const norm = axiomIdOrStem.trim();
  const upper = norm.toUpperCase();
  const direct = substrate.cards.get(upper);
  if (direct) return direct;

  // Map composite FIC-AP-13..16 to their underlying SSD axioms
  if (upper.startsWith("FIC-AP-13")) return substrate.cards.get("FIC-AX-09") ?? null;
  if (upper.startsWith("FIC-AP-14")) return substrate.cards.get("FIC-AX-03") ?? null;
  if (upper.startsWith("FIC-AP-15")) return substrate.cards.get("FIC-AX-09") ?? null;
  if (upper.startsWith("FIC-AP-16")) return substrate.cards.get("FIC-AX-06") ?? null;
  if (upper === "FIC-AX-13") {
    // Approved/pending AU mailbox axiom grounded in FIC-AX-09 + FIC-AX-07 on SSD
    return substrate.cards.get("FIC-AX-09") ?? null;
  }
  if (upper === "FIC-AX-14") {
    // Approved/pending AU mailbox axiom (Dual Proactive/Reactive System Brain) grounded in FIC-AX-09
    return substrate.cards.get("FIC-AX-09") ?? null;
  }

  return substrate.cardsByStem.get(norm) ?? null;
}
