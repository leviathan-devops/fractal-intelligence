/**
 * output_firewall.ts — Pure RFC 8259 JSON / Pure MD output firewall.
 * Rejects YAML paths, YAML frontmatter, and legacy .jesl.md artifacts (YAML_FORBIDDEN).
 * Enforces INLINE_PAYLOAD_CAP_BYTES (32768 B) and spills oversized payloads cleanly to disk
 * under artifacts/<spill_id>.json with clickable file:// URIs.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { pathToFileURL } from "node:url";
import { hasYamlFrontmatter, isYamlPath, YAML_BANNED_MESSAGE } from "@fac/core";
import {
  FiMcpError,
  INLINE_PAYLOAD_CAP_BYTES,
  makeEnvelope,
  type FiMcpEnvelope,
} from "./contracts";

// Only match explicit filesystem paths or file:// URIs ending in forbidden extensions (.yaml/.yml/.jesl.md),
// so bare filename mentions or prose references in rg/audit summaries do not false-positive.
const EMBEDDED_FORBIDDEN_ARTIFACT_RE = /^(?:file:\/\/|\/|~\/|\.\.?\/)[^\s"'()[\]{}<>,;]*[A-Za-z0-9_-]\.(?:ya?ml|jesl\.md)$/i;

function extractArtifactCandidates(line: string): string[] {
  const out: string[] = [];
  const trimmed = line.trim();
  if (!trimmed) return out;
  for (const rawTok of trimmed.split(/[\s"'()[\]{}<>,;]+/)) {
    if (!rawTok) continue;
    const withoutQuery = rawTok.split(/[?#]/, 1)[0] ?? "";
    const cleaned = withoutQuery.replace(/[.:;,]+$/g, "");
    if (cleaned.length > 0) {
      out.push(cleaned);
    }
  }
  return out;
}

export function scanForYamlViolations(
  value: unknown,
  trail = "$",
  opts: { readonly exemptFieldPaths?: ReadonlySet<string> } = {},
): string[] {
  const hits: string[] = [];
  if (typeof value === "string") {
    const allowYamlPathOnly = opts.exemptFieldPaths?.has(trail) ?? false;
    for (const rawLine of value.split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (trimmed.length > 0 && (/\.jesl\.md$/i.test(trimmed) || (!allowYamlPathOnly && isYamlPath(trimmed)))) {
        hits.push(`${trail}: forbidden artifact path '${trimmed.slice(0, 120)}'`);
        if (hits.length >= 10) break;
        continue;
      }
      for (const candidate of extractArtifactCandidates(rawLine)) {
        if (
          EMBEDDED_FORBIDDEN_ARTIFACT_RE.test(candidate) &&
          (!allowYamlPathOnly || /\.jesl\.md$/i.test(candidate))
        ) {
          hits.push(`${trail}: forbidden artifact path '${candidate.slice(0, 120)}'`);
          break;
        }
      }
      if (hits.length >= 10) break;
    }
    if (hasYamlFrontmatter(value)) {
      hits.push(`${trail}: YAML frontmatter detected`);
    }
    return hits;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const wildcardTrail = `${trail}[*]`;
      const itemExempt = opts.exemptFieldPaths?.has(wildcardTrail);
      const nextOpts = itemExempt
        ? { exemptFieldPaths: new Set([...(opts.exemptFieldPaths ?? []), `${trail}[${i}]`]) }
        : opts;
      hits.push(...scanForYamlViolations(value[i], `${trail}[${i}]`, nextOpts));
      if (hits.length >= 10) break;
    }
    return hits;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const childTrail = `${trail}.${k}`;
      const wildcardTrail = trail.replace(/\[\d+\]/g, "[*]") + `.${k}`;
      const fieldExempt = opts.exemptFieldPaths?.has(wildcardTrail);
      const nextOpts = fieldExempt
        ? { exemptFieldPaths: new Set([...(opts.exemptFieldPaths ?? []), childTrail]) }
        : opts;
      hits.push(...scanForYamlViolations(v, childTrail, nextOpts));
      if (hits.length >= 10) break;
    }
  }
  return hits;
}

const RG_FLAG_YAML_EXEMPT_FIELDS = new Set<string>([
  "$.matches[*].text",
  "$.matches[*].file",
  "$.yaml_forbidden_hits[*]",
]);

export function assertOutputClean(
  value: unknown,
  opts: { readonly allowYamlRefs?: boolean } = {},
): void {
  const hits = scanForYamlViolations(
    value,
    "$",
    opts.allowYamlRefs ? { exemptFieldPaths: RG_FLAG_YAML_EXEMPT_FIELDS } : {},
  );
  if (hits.length > 0) {
    throw new FiMcpError("FI_MCP_YAML_FORBIDDEN", `${YAML_BANNED_MESSAGE} (${hits[0]})`, {
      hits,
    });
  }
}

export function toFileUri(absPath: string): string {
  return pathToFileURL(Path.resolve(absPath)).href;
}

export interface SpillOptions {
  readonly artifactsDir: string;
  readonly tool: string;
  readonly ok: boolean;
  readonly elapsedMs: number;
  readonly errorToken: string | null;
  readonly data: unknown;
  readonly artifactUris?: ReadonlyArray<string>;
  readonly maxInlineBytes?: number;
  readonly allowYamlRefs?: boolean;
}

export function finalizeEnvelope(opts: SpillOptions): {
  readonly envelope: FiMcpEnvelope;
  readonly json: string;
  readonly spilledPath: string | null;
} {
  const cap = opts.maxInlineBytes ?? INLINE_PAYLOAD_CAP_BYTES;
  const baseUris = [...(opts.artifactUris ?? [])];

  // Always scan EVERY tool output and artifact_uris (zero blanket bypass).
  // For fi_rg_search(flag_yaml=true), the three reporting fields (`$.yaml_forbidden_hits[*]`,
  // `$.matches[*].file`, `$.matches[*].text`) are exempt from `.yaml/.yml` path rejection so
  // reporting detected YAML files does not self-block; YAML frontmatter, `.jesl.md`,
  // `artifact_uris`, and all other fields stay hard-blocked unconditionally.
  const scanOpts =
    opts.allowYamlRefs && opts.tool === "fi_rg_search"
      ? { exemptFieldPaths: RG_FLAG_YAML_EXEMPT_FIELDS }
      : {};
  const hits = [
    ...scanForYamlViolations(opts.data, "$", scanOpts),
    ...scanForYamlViolations(baseUris, "$.artifact_uris"),
  ];
  if (hits.length > 0) {
    const blocked = makeEnvelope({
      tool: opts.tool,
      ok: false,
      elapsedMs: opts.elapsedMs,
      errorToken: "FI_MCP_YAML_FORBIDDEN",
      data: {
        error: YAML_BANNED_MESSAGE,
        hits,
      },
      artifactUris: [],
    });
    return { envelope: blocked, json: JSON.stringify(blocked), spilledPath: null };
  }

  const candidate = makeEnvelope({
    tool: opts.tool,
    ok: opts.ok,
    elapsedMs: opts.elapsedMs,
    errorToken: opts.errorToken,
    data: opts.data,
    artifactUris: baseUris,
  });
  const candidateJson = JSON.stringify(candidate);
  if (Buffer.byteLength(candidateJson, "utf8") <= cap) {
    return { envelope: candidate, json: candidateJson, spilledPath: null };
  }

  // Spill oversized payload deterministically to disk and return bounded summary + file:// URI
  Fs.mkdirSync(opts.artifactsDir, { recursive: true });
  const digest = Crypto.createHash("sha256").update(candidateJson, "utf8").digest("hex").slice(0, 12);
  const spillDir = Path.join(opts.artifactsDir, `spill-${opts.tool}-${digest}`);
  Fs.mkdirSync(spillDir, { recursive: true });
  const spillFile = Path.join(spillDir, "payload.json");
  const tmpFile = `${spillFile}.tmp.${process.pid}`;
  Fs.writeFileSync(tmpFile, candidateJson, "utf8");
  Fs.renameSync(tmpFile, spillFile);
  const spillUri = toFileUri(spillFile);
  const uris = baseUris.includes(spillUri) ? baseUris : [spillUri, ...baseUris];

  const compactPreview = buildCompactSummary(opts.data, candidateJson.length);
  let spilled = makeEnvelope({
    tool: opts.tool,
    ok: opts.ok,
    elapsedMs: opts.elapsedMs,
    errorToken: opts.errorToken,
    data: {
      truncated: true,
      original_bytes: Buffer.byteLength(candidateJson, "utf8"),
      inline_cap_bytes: cap,
      spill_path: spillFile,
      spill_uri: spillUri,
      preview: compactPreview,
    },
    artifactUris: uris,
  });
  let spilledJson = JSON.stringify(spilled);
  if (Buffer.byteLength(spilledJson, "utf8") > cap) {
    spilled = makeEnvelope({
      tool: opts.tool,
      ok: opts.ok,
      elapsedMs: opts.elapsedMs,
      errorToken: opts.errorToken,
      data: {
        truncated: true,
        original_bytes: Buffer.byteLength(candidateJson, "utf8"),
        inline_cap_bytes: cap,
        spill_path: spillFile,
        spill_uri: spillUri,
        preview: { omitted: true, reason: "preview exceeded inline_cap_bytes" },
      },
      artifactUris: uris,
    });
    spilledJson = JSON.stringify(spilled);
  }
  return { envelope: spilled, json: spilledJson, spilledPath: spillFile };
}

function buildCompactSummary(data: unknown, rawLen: number): unknown {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const entries = Object.entries(data as Record<string, unknown>);
    const maxKeys = 24;
    const out: Record<string, unknown> = {};
    for (const [k, v] of entries.slice(0, maxKeys)) {
      if (Array.isArray(v)) {
        out[k] = { _kind: "array", count: v.length, sample: v.slice(0, 2) };
      } else if (typeof v === "string" && v.length > 400) {
        out[k] = `${v.slice(0, 400)}… [truncated ${v.length - 400} chars]`;
      } else if (v && typeof v === "object") {
        const s = JSON.stringify(v);
        out[k] = s.length > 400 ? { _kind: "object", bytes: s.length, keys: Object.keys(v).slice(0, 12) } : v;
      } else {
        out[k] = v;
      }
    }
    if (entries.length > maxKeys) {
      out._omitted_keys = entries.length - maxKeys;
    }
    return out;
  }
  const s = JSON.stringify(data);
  return { _kind: typeof data, raw_bytes: rawLen, head: s.slice(0, 1024) };
}
