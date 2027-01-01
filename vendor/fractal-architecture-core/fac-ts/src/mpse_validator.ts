/**
 * mpse_validator.ts — Mechanical G1..G5 + YAML_FORBIDDEN validator (Pure JSON + Pure MD).
 *
 * YAML is permanently banned: every Mode-A MPSE card is a paired `<stem>.json`
 * (pure RFC 8259 JSON metadata carrying all 13 required keys) + `<stem>.md`
 * (pure Markdown body with 80..350 lines, >=1 formal LaTeX equation, <=76-col
 * Unicode box-drawing schematic, concrete failure counterexample + verification gate,
 * and ZERO `---` YAML frontmatter).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";

export const YAML_BANNED_MESSAGE =
  "YAML is BANNED. Write the output in either JSON or MD format - whichever is better suited for this task";

export const REQUIRED_METADATA_KEYS = [
  "type",
  "id",
  "name",
  "weight_tier",
  "importance_weight",
  "relevance_score",
  "memory_layer",
  "fcp_axis",
  "jesl_guard",
  "csa_ref",
  "tldr",
  "impulse_root_cured",
  "anchor",
] as const;

/** Backward-compatible alias pointing to REQUIRED_METADATA_KEYS (JSON sidecar keys). */
export const REQUIRED_FRONTMATTER_KEYS = REQUIRED_METADATA_KEYS;

const BOX_CHARS_RE = /[┌┐└┘│─├┤┬┴┼═║╔╗╚╝▼▲►◄]/;
const ASCII_BOX_SLOP_RE = /\+[-=]{2,}\+/;
const DISPLAY_MATH_RE = /\$\$([\s\S]+?)\$\$/g;
const INLINE_MATH_RE = /(?<!\$)\$(?!\$)([^\n$]+?)(?<!\$)\$(?!\$)/g;
const MATH_OP_RE = /(?:=|<=|>=|!=|<|>|\\le|\\ge|\\neq|\\equiv|\\approx|\\in|\\implies|\\sum|\\forall|\\exists|\\arg|\\max|\\min|\\cdot|\\times|\+|-|\/)/;
const COUNTEREXAMPLE_HDR_RE = /^#+\s*.*(?:counterexample|failure|broken|violation|gate)/im;
const GATE_CODE_FENCES = ["```bash", "```sh", "```shell", "```python", "```ts", "```typescript", "```json"] as const;
const GATE_CONTRACT_TOKENS = ["exit 0", "exit 1", "exit 2", "assert ", "assert(", "fac-ctl", "jesl", "fasb", "fisb", "hard_deny", "-infinity", "veto"] as const;
const YAML_KV_LINE_RE = /^[A-Za-z_][A-Za-z0-9_-]*\s*:/;

function hasStructuralVerificationGate(lines: ReadonlyArray<string>, bodyText: string): boolean {
  const hasExecutableFence = lines.some((ln) => {
    const t = ln.trim().toLowerCase();
    return GATE_CODE_FENCES.some((f) => t.startsWith(f));
  });
  if (hasExecutableFence) return true;
  const lower = bodyText.toLowerCase();
  return GATE_CONTRACT_TOKENS.some((tok) => lower.includes(tok));
}

export interface MpseCardCheckResult {
  readonly file: string;
  readonly passed: boolean;
  readonly lineCount: number;
  readonly equationsCount: number;
  readonly missingFrontmatterKeys: ReadonlyArray<string>;
  readonly schematicMaxWidth: number;
  readonly errors: ReadonlyArray<string>;
}

export interface MpseDirReport {
  readonly directory: string;
  readonly passed: boolean;
  readonly totalCards: number;
  readonly passedCards: number;
  readonly failedCards: number;
  readonly cards: ReadonlyArray<MpseCardCheckResult>;
}

export function isYamlPath(filePath: string): boolean {
  const lower = filePath.trim().toLowerCase();
  return lower.endsWith(".yaml") || lower.endsWith(".yml");
}

export function hasYamlFrontmatter(text: string): boolean {
  const lines = text.split(/\r?\n/);
  if (lines.length < 3 || lines[0]!.trim() !== "---") {
    return false;
  }
  let hasKv = false;
  for (let i = 1; i < Math.min(lines.length, 80); i++) {
    const trimmed = lines[i]!.trim();
    if (trimmed === "---") {
      return hasKv;
    }
    if (YAML_KV_LINE_RE.test(trimmed)) {
      hasKv = true;
    }
  }
  return false;
}

function parseJsonMetadata(
  metaJsonOrObj: string | Record<string, unknown> | undefined
): { data: Record<string, string>; parseError: string | null } {
  if (metaJsonOrObj === undefined) {
    return { data: {}, parseError: null };
  }
  let rawObj: unknown = metaJsonOrObj;
  if (typeof metaJsonOrObj === "string") {
    try {
      rawObj = JSON.parse(metaJsonOrObj);
    } catch (err) {
      return {
        data: {},
        parseError: `invalid JSON metadata (${err instanceof Error ? err.message : String(err)})`,
      };
    }
  }
  if (!rawObj || typeof rawObj !== "object" || Array.isArray(rawObj)) {
    return { data: {}, parseError: "companion metadata must be a JSON object" };
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawObj as Record<string, unknown>)) {
    if (typeof v === "string") {
      out[k] = v.trim();
    } else if (typeof v === "number" || typeof v === "boolean") {
      out[k] = String(v);
    }
  }
  return { data: out, parseError: null };
}

function extractSchematicBlocks(lines: ReadonlyArray<string>): { blocks: string[][]; hasAsciiSlop: boolean } {
  const blocks: string[][] = [];
  let cur: string[] = [];
  let hasAsciiSlop = false;
  for (const line of lines) {
    if (ASCII_BOX_SLOP_RE.test(line)) hasAsciiSlop = true;
    if (BOX_CHARS_RE.test(line)) {
      cur.push(line);
    } else if (cur.length > 0) {
      blocks.push(cur);
      cur = [];
    }
  }
  if (cur.length > 0) blocks.push(cur);
  return { blocks, hasAsciiSlop };
}

export function validateMpseCardPair(
  mdText: string,
  metaJsonOrObj: string | Record<string, unknown> | undefined,
  filename = "<card>"
): MpseCardCheckResult {
  const lines = mdText.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === "" && mdText.endsWith("\n")) {
    lines.pop();
  }
  const lineCount = lines.length;
  const errors: string[] = [];

  // Hard Binary YAML Write Ban
  if (isYamlPath(filename) || hasYamlFrontmatter(mdText)) {
    errors.push(`YAML_FORBIDDEN: ${YAML_BANNED_MESSAGE}`);
  }

  // G1: Line density window 80 <= lines <= 350
  if (lineCount < 80 || lineCount > 350) {
    errors.push(`MPSE_CARD_DENSITY_OUT_OF_RANGE: line_count=${lineCount} outside [80, 350]`);
  }

  // G3: Companion pure JSON metadata completeness (13 required keys)
  const { data: meta, parseError } = parseJsonMetadata(metaJsonOrObj);
  const missingKeys = REQUIRED_METADATA_KEYS.filter((k) => !(meta[k] ?? "").trim());
  if (parseError) {
    errors.push(`MPSE_CARD_SCHEMA_INCOMPLETE: ${parseError}`);
  } else if (metaJsonOrObj === undefined || missingKeys.length > 0) {
    errors.push(
      `MPSE_CARD_SCHEMA_INCOMPLETE: missing/empty JSON metadata keys ${metaJsonOrObj !== undefined ? JSON.stringify(missingKeys) : "ALL (missing companion .json metadata)"}`
    );
  }

  const bodyText = lines.join("\n");

  // G2: Formal math presence
  let eqCount = 0;
  for (const m of bodyText.matchAll(DISPLAY_MATH_RE)) {
    if (m[1] && MATH_OP_RE.test(m[1])) eqCount++;
  }
  for (const m of bodyText.matchAll(INLINE_MATH_RE)) {
    if (m[1] && MATH_OP_RE.test(m[1])) eqCount++;
  }
  if (eqCount < 1) {
    errors.push("MPSE_CARD_NO_FORMAL_EQUATION: 0 formal equations with explicit operators found");
  }

  // G4: <=76-col Unicode box-drawing schematic, zero +---+
  const { blocks, hasAsciiSlop } = extractSchematicBlocks(lines);
  let maxWidth = 0;
  for (const blk of blocks) {
    for (const ln of blk) {
      if (ln.length > maxWidth) maxWidth = ln.length;
    }
  }
  if (hasAsciiSlop) {
    errors.push("MPSE_CARD_SCHEMATIC_INVALID: prohibited +---+ ASCII-hyphen box detected");
  } else if (blocks.length === 0) {
    errors.push("MPSE_CARD_SCHEMATIC_INVALID: 0 Unicode box-drawing schematics found");
  } else if (maxWidth > 76) {
    errors.push(`MPSE_CARD_SCHEMATIC_INVALID: schematic width ${maxWidth} exceeds 76 cols`);
  }

  // G5: Falsifiable counterexample + verification gate
  const hasCounterexample = COUNTEREXAMPLE_HDR_RE.test(bodyText);
  const hasGate = hasStructuralVerificationGate(lines, bodyText);
  if (!(hasCounterexample && hasGate)) {
    errors.push("MPSE_CARD_UNFALSIFIABLE: missing concrete failure counterexample or verification gate");
  }

  return {
    file: filename,
    passed: errors.length === 0,
    lineCount,
    equationsCount: eqCount,
    missingFrontmatterKeys: missingKeys,
    schematicMaxWidth: maxWidth,
    errors,
  };
}

export function validateMpseCardText(
  text: string,
  filename = "<card>",
  metaJsonOrObj?: string | Record<string, unknown>
): MpseCardCheckResult {
  return validateMpseCardPair(text, metaJsonOrObj, filename);
}

export function companionJsonPathForMd(mdFilePath: string): string {
  return mdFilePath.replace(/\.md$/i, ".json");
}

export function validateMpseCardFile(filePath: string): MpseCardCheckResult {
  if (isYamlPath(filePath)) {
    return {
      file: filePath,
      passed: false,
      lineCount: 0,
      equationsCount: 0,
      missingFrontmatterKeys: [...REQUIRED_METADATA_KEYS],
      schematicMaxWidth: 0,
      errors: [`YAML_FORBIDDEN: ${YAML_BANNED_MESSAGE}`],
    };
  }
  const text = Fs.readFileSync(filePath, "utf-8");
  const jsonPath = companionJsonPathForMd(filePath);
  const metaText = Fs.existsSync(jsonPath) && Fs.statSync(jsonPath).isFile()
    ? Fs.readFileSync(jsonPath, "utf-8")
    : undefined;
  return validateMpseCardPair(text, metaText, filePath);
}

export function validateMpseDir(dirPath: string): MpseDirReport {
  if (!Fs.existsSync(dirPath) || !Fs.statSync(dirPath).isDirectory()) {
    return {
      directory: dirPath,
      passed: false,
      totalCards: 0,
      passedCards: 0,
      failedCards: 1,
      cards: [],
    };
  }
  const allEntries = Fs.readdirSync(dirPath).sort();
  const yamlFiles = allEntries
    .filter((f) => isYamlPath(f))
    .map((f) => Path.join(dirPath, f))
    .filter((p) => Fs.statSync(p).isFile());
  const mdFiles = allEntries
    .filter((f) => f.endsWith(".md"))
    .map((f) => Path.join(dirPath, f))
    .filter((p) => Fs.statSync(p).isFile());

  if (mdFiles.length === 0 && yamlFiles.length === 0) {
    return {
      directory: dirPath,
      passed: false,
      totalCards: 0,
      passedCards: 0,
      failedCards: 1,
      cards: [],
    };
  }
  const cards: MpseCardCheckResult[] = [
    ...yamlFiles.map((yf) => validateMpseCardFile(yf)),
    ...mdFiles.map((mf) => validateMpseCardFile(mf)),
  ];
  const passedCards = cards.filter((c) => c.passed).length;
  const failedCards = cards.length - passedCards;
  return {
    directory: dirPath,
    passed: failedCards === 0 && mdFiles.length > 0 && yamlFiles.length === 0,
    totalCards: cards.length,
    passedCards,
    failedCards,
    cards,
  };
}
