/**
 * stage0_merkle_cache.ts — Fail-Closed Anti-Bypass Stage-0 Cryptographic Merkle Cache.
 *
 * Caches ONLY validated Stage-0 distillation outputs (`BUILD-MPSE-01.md` + `.json` + `J_in[]`)
 * keyed by `(tool, inputMerkleSha256)` over ALL 9 sorted input components.
 * Downstream stages (100% AST census, Stage-1 :8090 SOPK, Stage-2 Thanatos, Stage-3 FCP,
 * Chokepoint-3) ALWAYS execute live on every run.
 *
 * Mandatory Anti-Bypass Locks:
 *   1. Full 9-component cryptographic SHA-256 Merkle root (zero partial hashing).
 *   2. Re-validates `validateMpseCardPair` (G1..G5 + YAML_FORBIDDEN) on EVERY cache hit.
 *   3. Re-validates `validateStage0InputCard(card, false)` on EVERY cached J_in card.
 *   4. Re-verifies every referenced `targetFile` exists in the current `prodFiles` set.
 *   5. Quarantines & deletes corrupt/tampered rows (`CORRUPT_INVALIDATED`).
 *   6. Hard 7-day TTL (`604_800` s) + explicit `distillFresh` (`FORCED_FRESH`) override.
 */

import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import type { Database } from "bun:sqlite";
import { validateMpseCardPair } from "@fac/core";
import type { BrainToolName, Stage0InputCard } from "./contracts";
import { AsyncSqliteLock, SQLITE_BUSY_TIMEOUT_MS } from "./async_sqlite_lock";
import { validateStage0InputCard } from "./jesl_output_gate";

export const STAGE0_CACHE_TTL_SEC = 7 * 24 * 3600; // 604,800 seconds

export type Stage0CacheStatus =
  | "HIT"
  | "MISS"
  | "FORCED_FRESH"
  | "CORRUPT_INVALIDATED";

const CACHE_DDL = `
CREATE TABLE IF NOT EXISTS stage0_merkle_cache (
  tool TEXT NOT NULL,
  input_merkle_sha256 TEXT NOT NULL,
  component_digests_json TEXT NOT NULL,
  mpse_card_text TEXT NOT NULL,
  mpse_meta_json TEXT NOT NULL,
  stage0_cards_json TEXT NOT NULL,
  expected_md_path TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_at_epoch_sec INTEGER NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0,
  last_hit_at TEXT,
  PRIMARY KEY (tool, input_merkle_sha256)
);

CREATE TABLE IF NOT EXISTS stage0_merkle_quarantine (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tool TEXT NOT NULL,
  input_merkle_sha256 TEXT NOT NULL,
  reason TEXT NOT NULL,
  raw_mpse_card_text TEXT NOT NULL,
  raw_mpse_meta_json TEXT NOT NULL,
  raw_stage0_cards_json TEXT NOT NULL,
  original_created_at TEXT NOT NULL,
  quarantined_at TEXT NOT NULL
);
`;

export interface Stage0ProdFileInput {
  readonly relPath: string;
  readonly content?: string | Uint8Array;
  readonly absPath?: string;
}

export type Stage0OptionalBlob = string | Uint8Array | null | undefined;

export interface Stage0MerkleInputs {
  readonly prodFiles: ReadonlyArray<Stage0ProdFileInput>;
  readonly prodRootDir?: string;
  readonly specBytes?: Stage0OptionalBlob;
  readonly promptBytes?: Stage0OptionalBlob;
  readonly shipBytes?: Stage0OptionalBlob;
  readonly transcriptBytes?: Stage0OptionalBlob;
  readonly auCanonBytes?: Stage0OptionalBlob;
  readonly semanticaSealedBytes?: Stage0OptionalBlob;
  readonly astSchemaVersion: string;
  readonly stage0PromptVersion: string;
}

export interface Stage0ComponentDigests {
  readonly prodTreeSha256: string;
  readonly specSha256: string;
  readonly promptSha256: string;
  readonly shipSha256: string;
  readonly transcriptSha256: string;
  readonly auCanonSha256: string;
  readonly semanticaSealedSha256: string;
  readonly astSchemaVersion: string;
  readonly stage0PromptVersion: string;
}

export interface Stage0MerkleDigestResult {
  readonly inputMerkleSha256: string;
  readonly componentDigests: Stage0ComponentDigests;
  readonly normalizedProdPaths: ReadonlyArray<string>;
}

export interface Stage0CacheLookupParams {
  readonly tool: BrainToolName;
  readonly inputs: Stage0MerkleInputs;
  readonly distillFresh?: boolean;
  readonly dbPath?: string;
  readonly ttlSec?: number;
  readonly currentProdFiles?: ReadonlyArray<string>;
  readonly prodRootDir?: string;
  readonly expectedMdPath?: string;
}

export interface Stage0CacheLookupResult {
  readonly hit: boolean;
  readonly cacheStatus: Stage0CacheStatus;
  readonly inputMerkleSha256: string;
  readonly componentDigests: Stage0ComponentDigests;
  readonly revalidatedMpsePair: boolean;
  readonly ttlAgeSeconds: number;
  readonly mpseCardText?: string;
  readonly mpseMetaObj?: Record<string, unknown>;
  readonly stage0Cards?: ReadonlyArray<Stage0InputCard>;
  readonly invalidationReason?: string;
}

export interface Stage0CacheStoreParams {
  readonly tool: BrainToolName;
  readonly inputs: Stage0MerkleInputs;
  readonly mpseCardText: string;
  readonly mpseMetaObj: Record<string, unknown>;
  readonly stage0Cards: ReadonlyArray<Stage0InputCard>;
  readonly expectedMdPath?: string;
  readonly dbPath?: string;
  readonly prodRootDir?: string;
}

export function resolveDefaultStage0CacheDbPath(): string {
  const explicit = (process.env.FRACTAL_STAGE0_CACHE_DB ?? "").trim();
  if (explicit) return Path.resolve(explicit);
  const agyState = (process.env.AGY_STATE_DIR ?? "").trim();
  if (agyState) {
    return Path.join(Path.resolve(agyState), "fractal-intel", "stage0_merkle_cache.sqlite");
  }
  return Path.join(Os.homedir(), ".local", "state", "fractal-intel", "stage0_merkle_cache.sqlite");
}

function sha256Bytes(data: string | Uint8Array): string {
  return Crypto.createHash("sha256").update(data).digest("hex");
}

function sha256OptionalBlob(blob: Stage0OptionalBlob): string {
  if (blob === null || blob === undefined) return "NONE";
  if (typeof blob === "string") {
    return blob.length === 0 ? sha256Bytes("") : sha256Bytes(blob);
  }
  return sha256Bytes(blob);
}

function normalizeRelPath(raw: string): string {
  let s = raw.replaceAll("\\", "/").trim();
  while (s.startsWith("./")) {
    s = s.slice(2);
  }
  return s;
}

function resolveProdFileBytes(file: Stage0ProdFileInput, prodRootDir?: string): Uint8Array {
  if (file.content !== undefined) {
    return typeof file.content === "string" ? Buffer.from(file.content, "utf-8") : file.content;
  }
  const abs = file.absPath
    ? Path.resolve(file.absPath)
    : prodRootDir
      ? Path.resolve(prodRootDir, file.relPath)
      : Path.resolve(file.relPath);
  return Fs.readFileSync(abs);
}

export function computeStage0InputMerkle(inputs: Stage0MerkleInputs): Stage0MerkleDigestResult {
  const entries = inputs.prodFiles
    .map((f) => {
      const norm = normalizeRelPath(f.relPath);
      const bytes = resolveProdFileBytes(f, inputs.prodRootDir);
      return { norm, digest: sha256Bytes(bytes) };
    })
    .sort((a, b) => (a.norm < b.norm ? -1 : a.norm > b.norm ? 1 : 0));

  const prodTreePayload = entries.map((e) => `${e.norm}:${e.digest}`).join("\n");
  const componentDigests: Stage0ComponentDigests = {
    prodTreeSha256: sha256Bytes(prodTreePayload),
    specSha256: sha256OptionalBlob(inputs.specBytes),
    promptSha256: sha256OptionalBlob(inputs.promptBytes),
    shipSha256: sha256OptionalBlob(inputs.shipBytes),
    transcriptSha256: sha256OptionalBlob(inputs.transcriptBytes),
    auCanonSha256: sha256OptionalBlob(inputs.auCanonBytes),
    semanticaSealedSha256: sha256OptionalBlob(inputs.semanticaSealedBytes),
    astSchemaVersion: inputs.astSchemaVersion.trim(),
    stage0PromptVersion: inputs.stage0PromptVersion.trim(),
  };

  const sortedKeys = Object.keys(componentDigests).sort() as Array<keyof Stage0ComponentDigests>;
  const rootPayload = sortedKeys
    .map((k) => `${k}=${componentDigests[k]}`)
    .join("\n");

  return {
    inputMerkleSha256: sha256Bytes(rootPayload),
    componentDigests,
    normalizedProdPaths: entries.map((e) => e.norm),
  };
}

function ensureCacheSchema(db: Database): void {
  db.exec(CACHE_DDL);
}

interface CacheRow {
  readonly tool: string;
  readonly input_merkle_sha256: string;
  readonly component_digests_json: string;
  readonly mpse_card_text: string;
  readonly mpse_meta_json: string;
  readonly stage0_cards_json: string;
  readonly expected_md_path: string;
  readonly created_at: string;
  readonly created_at_epoch_sec: number;
  readonly hit_count: number;
  readonly last_hit_at: string | null;
}

function quarantineAndDeleteRow(db: Database, row: CacheRow, reason: string): void {
  const nowIso = new Date().toISOString();
  const tx = db.transaction(() => {
    db.query(
      `INSERT INTO stage0_merkle_quarantine (
        tool, input_merkle_sha256, reason, raw_mpse_card_text, raw_mpse_meta_json,
        raw_stage0_cards_json, original_created_at, quarantined_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      row.tool,
      row.input_merkle_sha256,
      reason,
      row.mpse_card_text,
      row.mpse_meta_json,
      row.stage0_cards_json,
      row.created_at,
      nowIso,
    );
    db.query("DELETE FROM stage0_merkle_cache WHERE tool = ? AND input_merkle_sha256 = ?").run(
      row.tool,
      row.input_merkle_sha256,
    );
  });
  tx();
}

function buildTargetLookupSets(
  prodPaths: ReadonlyArray<string>,
  prodRootDir?: string,
  inputs?: Stage0MerkleInputs,
): { readonly relSet: Set<string>; readonly absSet: Set<string> } {
  const relSet = new Set<string>();
  const absSet = new Set<string>();
  const root = prodRootDir ?? inputs?.prodRootDir;
  for (const p of prodPaths) {
    const norm = normalizeRelPath(p);
    relSet.add(norm);
    if (Path.isAbsolute(p)) {
      absSet.add(Path.resolve(p));
    } else if (root) {
      absSet.add(Path.resolve(root, norm));
    }
  }
  if (inputs) {
    for (const f of inputs.prodFiles) {
      if (f.absPath) {
        absSet.add(Path.resolve(f.absPath));
      } else if (root) {
        absSet.add(Path.resolve(root, normalizeRelPath(f.relPath)));
      }
    }
  }
  return { relSet, absSet };
}

function verifyStage0CardsAgainstProdFiles(
  cards: ReadonlyArray<Stage0InputCard>,
  prodPaths: ReadonlyArray<string>,
  prodRootDir?: string,
  inputs?: Stage0MerkleInputs,
): { ok: true } | { ok: false; reason: string } {
  const { relSet, absSet } = buildTargetLookupSets(prodPaths, prodRootDir, inputs);
  const rootResolved = prodRootDir ?? inputs?.prodRootDir ? Path.resolve(prodRootDir ?? inputs!.prodRootDir!) : null;
  for (const card of cards) {
    try {
      validateStage0InputCard(card, false);
    } catch (err) {
      return {
        ok: false,
        reason: `stage0 card ${String(card?.cardId ?? "?")} failed validation: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
    if (!Array.isArray(card.targetFiles) || card.targetFiles.length === 0) {
      return {
        ok: false,
        reason: `stage0 card ${card.cardId} has empty targetFiles`,
      };
    }
    for (const tf of card.targetFiles) {
      const normTf = normalizeRelPath(tf);
      if (relSet.has(normTf)) continue;
      if (Path.isAbsolute(tf)) {
        const resolvedTf = Path.resolve(tf);
        if (absSet.has(resolvedTf)) continue;
        if (rootResolved) {
          const relFromRoot = normalizeRelPath(Path.relative(rootResolved, resolvedTf));
          if (relSet.has(relFromRoot)) continue;
        }
      } else if (rootResolved && absSet.has(Path.resolve(rootResolved, normTf))) {
        continue;
      }
      return {
        ok: false,
        reason: `stage0 card ${card.cardId} references missing targetFile '${tf}'`,
      };
    }
  }
  return { ok: true };
}

function computeRowAgeSeconds(row: CacheRow, nowMs: number): number | null {
  const parsedMs = Date.parse(row.created_at);
  const hasParsedIso = Number.isFinite(parsedMs);
  const hasEpoch = Number.isFinite(row.created_at_epoch_sec) && row.created_at_epoch_sec > 0;
  if (!hasParsedIso && !hasEpoch) return null;
  const isoAge = hasParsedIso ? (nowMs - parsedMs) / 1000 : -Infinity;
  const epochAge = hasEpoch ? nowMs / 1000 - row.created_at_epoch_sec : -Infinity;
  return Math.max(0, Math.floor(Math.max(isoAge, epochAge)));
}

function digestsEqual(a: Record<string, unknown>, b: Stage0ComponentDigests): boolean {
  const keys = Object.keys(b) as Array<keyof Stage0ComponentDigests>;
  for (const k of keys) {
    if (a[k] !== b[k]) return false;
  }
  return true;
}

export async function lookupStage0MerkleCache(
  params: Stage0CacheLookupParams,
): Promise<Stage0CacheLookupResult> {
  const merkle = computeStage0InputMerkle(params.inputs);
  if (params.distillFresh === true) {
    return {
      hit: false,
      cacheStatus: "FORCED_FRESH",
      inputMerkleSha256: merkle.inputMerkleSha256,
      componentDigests: merkle.componentDigests,
      revalidatedMpsePair: false,
      ttlAgeSeconds: 0,
    };
  }

  const dbPath = params.dbPath ? Path.resolve(params.dbPath) : resolveDefaultStage0CacheDbPath();
  const ttlSec = params.ttlSec ?? STAGE0_CACHE_TTL_SEC;
  const currentProdPaths = params.currentProdFiles ?? merkle.normalizedProdPaths;
  const lock = new AsyncSqliteLock(dbPath, { busyTimeoutMs: SQLITE_BUSY_TIMEOUT_MS });

  return lock.withDatabase(
    (db) => {
      ensureCacheSchema(db);
      const row = db
        .query("SELECT * FROM stage0_merkle_cache WHERE tool = ? AND input_merkle_sha256 = ?")
        .get(params.tool, merkle.inputMerkleSha256) as CacheRow | null;
      if (!row) {
        return {
          hit: false,
          cacheStatus: "MISS",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: false,
          ttlAgeSeconds: 0,
        };
      }

      const ageSec = computeRowAgeSeconds(row, Date.now());
      if (ageSec === null) {
        const reason = `unparseable created_at='${row.created_at}'`;
        quarantineAndDeleteRow(db, row, reason);
        return {
          hit: false,
          cacheStatus: "CORRUPT_INVALIDATED",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: false,
          ttlAgeSeconds: 0,
          invalidationReason: reason,
        };
      }

      if (ageSec > ttlSec) {
        db.query("DELETE FROM stage0_merkle_cache WHERE tool = ? AND input_merkle_sha256 = ?").run(
          params.tool,
          merkle.inputMerkleSha256,
        );
        return {
          hit: false,
          cacheStatus: "MISS",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: false,
          ttlAgeSeconds: ageSec,
        };
      }

      let storedDigests: unknown;
      let mpseMetaParsed: unknown;
      let stage0CardsParsed: unknown;
      try {
        storedDigests = JSON.parse(row.component_digests_json);
        mpseMetaParsed = JSON.parse(row.mpse_meta_json);
        stage0CardsParsed = JSON.parse(row.stage0_cards_json);
      } catch (err) {
        const reason = `JSON parse error in cached row: ${err instanceof Error ? err.message : String(err)}`;
        quarantineAndDeleteRow(db, row, reason);
        return {
          hit: false,
          cacheStatus: "CORRUPT_INVALIDATED",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: false,
          ttlAgeSeconds: ageSec,
          invalidationReason: reason,
        };
      }

      if (
        !storedDigests ||
        typeof storedDigests !== "object" ||
        Array.isArray(storedDigests) ||
        !digestsEqual(storedDigests as Record<string, unknown>, merkle.componentDigests)
      ) {
        const reason = "component_digests_json mismatch against freshly computed Merkle components";
        quarantineAndDeleteRow(db, row, reason);
        return {
          hit: false,
          cacheStatus: "CORRUPT_INVALIDATED",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: false,
          ttlAgeSeconds: ageSec,
          invalidationReason: reason,
        };
      }

      if (!mpseMetaParsed || typeof mpseMetaParsed !== "object" || Array.isArray(mpseMetaParsed)) {
        const reason = "mpse_meta_json root is not a JSON object";
        quarantineAndDeleteRow(db, row, reason);
        return {
          hit: false,
          cacheStatus: "CORRUPT_INVALIDATED",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: false,
          ttlAgeSeconds: ageSec,
          invalidationReason: reason,
        };
      }

      const expectedMdPath = params.expectedMdPath || row.expected_md_path || "BUILD-MPSE-01.md";
      const mpseCheck = validateMpseCardPair(
        row.mpse_card_text,
        mpseMetaParsed as Record<string, unknown>,
        expectedMdPath,
      );
      if (!mpseCheck.passed) {
        const reason = `validateMpseCardPair failed on cache hit: ${mpseCheck.errors.join("; ")}`;
        quarantineAndDeleteRow(db, row, reason);
        return {
          hit: false,
          cacheStatus: "CORRUPT_INVALIDATED",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: true,
          ttlAgeSeconds: ageSec,
          invalidationReason: reason,
        };
      }

      if (!Array.isArray(stage0CardsParsed)) {
        const reason = "stage0_cards_json is not a JSON array";
        quarantineAndDeleteRow(db, row, reason);
        return {
          hit: false,
          cacheStatus: "CORRUPT_INVALIDATED",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: true,
          ttlAgeSeconds: ageSec,
          invalidationReason: reason,
        };
      }

      const cardCheck = verifyStage0CardsAgainstProdFiles(
        stage0CardsParsed as Stage0InputCard[],
        currentProdPaths,
        params.prodRootDir,
        params.inputs,
      );
      if (!cardCheck.ok) {
        quarantineAndDeleteRow(db, row, cardCheck.reason);
        return {
          hit: false,
          cacheStatus: "CORRUPT_INVALIDATED",
          inputMerkleSha256: merkle.inputMerkleSha256,
          componentDigests: merkle.componentDigests,
          revalidatedMpsePair: true,
          ttlAgeSeconds: ageSec,
          invalidationReason: cardCheck.reason,
        };
      }

      const nowIso = new Date().toISOString();
      db.query(
        `UPDATE stage0_merkle_cache
         SET hit_count = hit_count + 1, last_hit_at = ?
         WHERE tool = ? AND input_merkle_sha256 = ?`,
      ).run(nowIso, params.tool, merkle.inputMerkleSha256);

      return {
        hit: true,
        cacheStatus: "HIT",
        inputMerkleSha256: merkle.inputMerkleSha256,
        componentDigests: merkle.componentDigests,
        revalidatedMpsePair: true,
        ttlAgeSeconds: ageSec,
        mpseCardText: row.mpse_card_text,
        mpseMetaObj: mpseMetaParsed as Record<string, unknown>,
        stage0Cards: stage0CardsParsed as ReadonlyArray<Stage0InputCard>,
      };
    },
    { errorPrefix: "STAGE0_CACHE_CORRUPT" },
  );
}

export async function storeStage0MerkleCache(
  params: Stage0CacheStoreParams,
): Promise<{
  readonly inputMerkleSha256: string;
  readonly componentDigests: Stage0ComponentDigests;
  readonly createdAt: string;
}> {
  const merkle = computeStage0InputMerkle(params.inputs);
  const expectedMdPath = params.expectedMdPath || "BUILD-MPSE-01.md";

  const mpseCheck = validateMpseCardPair(params.mpseCardText, params.mpseMetaObj, expectedMdPath);
  if (!mpseCheck.passed) {
    throw new Error(
      `STAGE0_CACHE_STORE_INVALID: MPSE card pair failed G1..G5/YAML_FORBIDDEN before store (${mpseCheck.errors.join("; ")})`,
    );
  }
  const cardCheck = verifyStage0CardsAgainstProdFiles(
    params.stage0Cards,
    merkle.normalizedProdPaths,
    params.prodRootDir,
    params.inputs,
  );
  if (!cardCheck.ok) {
    throw new Error(`STAGE0_CACHE_STORE_INVALID: ${cardCheck.reason}`);
  }

  const dbPath = params.dbPath ? Path.resolve(params.dbPath) : resolveDefaultStage0CacheDbPath();
  const lock = new AsyncSqliteLock(dbPath, { busyTimeoutMs: SQLITE_BUSY_TIMEOUT_MS });
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const nowEpochSec = Math.floor(nowMs / 1000);

  await lock.withDatabase(
    (db) => {
      ensureCacheSchema(db);
      db.query(
        `INSERT INTO stage0_merkle_cache (
          tool, input_merkle_sha256, component_digests_json,
          mpse_card_text, mpse_meta_json, stage0_cards_json,
          expected_md_path, created_at, created_at_epoch_sec, hit_count, last_hit_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL)
        ON CONFLICT(tool, input_merkle_sha256) DO UPDATE SET
          component_digests_json = excluded.component_digests_json,
          mpse_card_text = excluded.mpse_card_text,
          mpse_meta_json = excluded.mpse_meta_json,
          stage0_cards_json = excluded.stage0_cards_json,
          expected_md_path = excluded.expected_md_path,
          created_at = excluded.created_at,
          created_at_epoch_sec = excluded.created_at_epoch_sec,
          hit_count = 0,
          last_hit_at = NULL`,
      ).run(
        params.tool,
        merkle.inputMerkleSha256,
        JSON.stringify(merkle.componentDigests),
        params.mpseCardText,
        JSON.stringify(params.mpseMetaObj),
        JSON.stringify(params.stage0Cards),
        expectedMdPath,
        nowIso,
        nowEpochSec,
      );
    },
    { errorPrefix: "STAGE0_CACHE_CORRUPT" },
  );

  return {
    inputMerkleSha256: merkle.inputMerkleSha256,
    componentDigests: merkle.componentDigests,
    createdAt: nowIso,
  };
}
