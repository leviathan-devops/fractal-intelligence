/**
 * store.ts — SQLite-WAL persistent state store for FiaSessionPlanner.
 *
 * Guarantees:
 * - PRAGMA journal_mode=WAL, busy_timeout=15000, foreign_keys=ON
 * - Immutable parent-container anchor freeze (FIC-AX-01)
 * - Exact IEEE-754 double verification on DualPolarityField weights:
 *   Math.abs(reloadedWeight - originalWeight) === 0 (FIC-AX-05)
 * - Deterministic SHA-256 state hash persisted on every atomic transaction
 */

import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  DEFAULT_SQLITE_BUSY_TIMEOUT_MS,
  DualPolarityField,
  FiaAnchorTamperError,
  FiaParityError,
  FiaSchemaError,
  FiaStateNotFoundError,
  decodeWireScore,
  encodeWireScore,
  isValidSha256Hex,
  toWireDecisionCell,
  toWireViterbi2Best,
  fromWireViterbi2Best,
  type DecisionCell,
  type FiaHistoryEntry,
  type FiaSessionDomain,
  type FiaSessionState,
  type HardVetoCode,
  type ParentAnchor,
  type ParentAnchorKind,
  type PolarityFieldSnapshot,
  type PolarityForceRecord,
  type Viterbi2BestResult,
  type WireDecisionCell,
  type WireViterbi2BestResult,
} from "./types";

interface SessionRow {
  session_id: string;
  domain: string;
  epoch: number;
  state_version: number;
  state_sha256: string;
  last_decision_json: string | null;
  last_trajectory_json: string | null;
  last_factor_solution_json: string | null;
  updated_at_iso: string;
}

interface AnchorRow {
  session_id: string;
  anchor_id: string;
  kind: string;
  frozen_at_turn: number;
  sha256: string;
  immutable: number;
  override_receipt_sha: string | null;
}

interface ForceRow {
  session_id: string;
  id: string;
  polarity: number;
  weight: number;
  original_weight: number;
  activation: number;
  reason: string;
  created_at_epoch: number;
}

interface HistoryRow {
  seq: number;
  session_id: string;
  state_version: number;
  epoch: number;
  event_kind: string;
  action: string | null;
  score_wire: string | null;
  codes_json: string | null;
  state_sha256: string;
  detail_json: string;
  created_at_iso: string;
}

const VALID_DOMAINS = new Set<string>(["swe", "plutus", "generic"]);
const VALID_ANCHOR_KINDS = new Set<string>([
  "schema",
  "port",
  "contract",
  "exit_wall",
  "baseline_sha",
]);

function computeStateSha256(payload: {
  sessionId: string;
  domain: FiaSessionDomain;
  epoch: number;
  stateVersion: number;
  parentAnchors: ReadonlyArray<ParentAnchor>;
  forces: ReadonlyArray<PolarityForceRecord>;
  lastDecision: WireDecisionCell | null;
  lastTrajectory: WireViterbi2BestResult | null;
  lastFactorSolution: ReadonlyArray<number> | null;
}): string {
  const canonical = JSON.stringify({
    sessionId: payload.sessionId,
    domain: payload.domain,
    epoch: payload.epoch,
    stateVersion: payload.stateVersion,
    parentAnchors: [...payload.parentAnchors]
      .sort((a, b) => a.anchorId.localeCompare(b.anchorId))
      .map((a) => ({
        anchorId: a.anchorId,
        kind: a.kind,
        frozenAtTurn: a.frozenAtTurn,
        sha256: a.sha256,
        immutable: a.immutable,
        overrideReceiptSha: a.overrideReceiptSha ?? null,
      })),
    forces: [...payload.forces]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((f) => ({
        id: f.id,
        polarity: f.polarity,
        weight: f.weight,
        originalWeight: f.originalWeight,
        activation: f.activation,
        reason: f.reason,
        createdAtEpoch: f.createdAtEpoch,
      })),
    lastDecision: payload.lastDecision,
    lastTrajectory: payload.lastTrajectory,
    lastFactorSolution: payload.lastFactorSolution,
  });
  return createHash("sha256").update(canonical, "utf-8").digest("hex");
}

function buildPolaritySnapshot(forces: ReadonlyArray<PolarityForceRecord>): PolarityFieldSnapshot {
  let maxWeightDrift = 0;
  for (const f of forces) {
    if (!Number.isFinite(f.weight) || !Number.isFinite(f.originalWeight)) {
      throw new FiaParityError({
        code: "SCHEMA_MISMATCH",
        metric: `polarity_force:${f.id}`,
        delta: Number.NaN,
        message: `FIC-AX-05 non-finite polarity weight for force '${f.id}': weight=${f.weight}, originalWeight=${f.originalWeight}`,
      });
    }
    const drift = Math.abs(f.weight - f.originalWeight);
    if (drift > 0) {
      throw new FiaParityError({
        code: "SCHEMA_MISMATCH",
        metric: `polarity_force:${f.id}`,
        delta: drift,
        message: `FIC-AX-05 zero-epoch-decay violation for force '${f.id}': weight=${f.weight}, originalWeight=${f.originalWeight}, drift=${drift}`,
      });
    }
    if (drift > maxWeightDrift) maxWeightDrift = drift;
  }
  const summary = DualPolarityField.score(
    forces.map((f) => ({
      id: f.id,
      polarity: f.polarity,
      weight: f.weight,
      activation: f.activation,
    }))
  );
  return { forces, summary, maxWeightDrift };
}

function parseDecisionCell(raw: string | null): DecisionCell | null {
  if (raw === null) return null;
  const wire = JSON.parse(raw) as WireDecisionCell;
  return {
    action: wire.action,
    score: decodeWireScore(wire.score),
    codes: wire.codes,
    reason: wire.reason,
  };
}

function parseTrajectory(raw: string | null): Viterbi2BestResult | null {
  if (raw === null) return null;
  const wire = JSON.parse(raw) as WireViterbi2BestResult;
  return fromWireViterbi2Best(wire);
}

function parseFactorSolution(raw: string | null): ReadonlyArray<number> | null {
  if (raw === null) return null;
  const arr = JSON.parse(raw) as unknown;
  if (!Array.isArray(arr)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "Persisted last_factor_solution_json must be an array",
    });
  }
  return arr.map((v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Persisted factor solution contains non-finite value: ${String(v)}`,
      });
    }
    return n;
  });
}

export class FiaStateStore {
  readonly dbPath: string;
  private readonly db: Database;

  constructor(dbPath: string, busyTimeoutMs = DEFAULT_SQLITE_BUSY_TIMEOUT_MS) {
    this.dbPath = dbPath;
    if (dbPath !== ":memory:") {
      Fs.mkdirSync(Path.dirname(Path.resolve(dbPath)), { recursive: true });
    }
    this.db = new Database(dbPath, { create: true });
    // H2 Law: busy_timeout MUST execute BEFORE journal_mode = WAL and quick_check.
    try {
      this.db.exec(`PRAGMA busy_timeout = ${Math.max(1000, Math.floor(busyTimeoutMs))};`);
      this.db.exec("PRAGMA journal_mode = WAL;");
      this.db.exec("PRAGMA foreign_keys = ON;");
      this.db.exec("PRAGMA synchronous = NORMAL;");
      const qc = this.db.query("PRAGMA quick_check;").get() as { quick_check?: string } | null;
      if (qc?.quick_check !== "ok") {
        throw new FiaParityError({
          code: "SCHEMA_MISMATCH",
          metric: "sqlite_quick_check",
          delta: 1,
          message: `SQLite quick_check failed for '${dbPath}': ${JSON.stringify(qc)}`,
        });
      }
      this.initSchema();
    } catch (err) {
      this.db.close();
      throw err;
    }
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        session_id TEXT PRIMARY KEY,
        domain TEXT NOT NULL CHECK (domain IN ('swe', 'plutus', 'generic')),
        epoch INTEGER NOT NULL,
        state_version INTEGER NOT NULL,
        state_sha256 TEXT NOT NULL,
        last_decision_json TEXT,
        last_trajectory_json TEXT,
        last_factor_solution_json TEXT,
        updated_at_iso TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS parent_anchors (
        session_id TEXT NOT NULL,
        anchor_id TEXT NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('schema', 'port', 'contract', 'exit_wall', 'baseline_sha')),
        frozen_at_turn INTEGER NOT NULL,
        sha256 TEXT NOT NULL,
        immutable INTEGER NOT NULL CHECK (immutable = 1),
        override_receipt_sha TEXT,
        PRIMARY KEY (session_id, anchor_id),
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS polarity_forces (
        session_id TEXT NOT NULL,
        id TEXT NOT NULL,
        polarity INTEGER NOT NULL CHECK (polarity IN (1, -1)),
        weight REAL NOT NULL,
        original_weight REAL NOT NULL,
        activation REAL NOT NULL,
        reason TEXT NOT NULL,
        created_at_epoch INTEGER NOT NULL,
        PRIMARY KEY (session_id, id),
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS decision_history (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        state_version INTEGER NOT NULL,
        epoch INTEGER NOT NULL,
        event_kind TEXT NOT NULL,
        action TEXT,
        score_wire TEXT,
        codes_json TEXT,
        state_sha256 TEXT NOT NULL,
        detail_json TEXT NOT NULL,
        created_at_iso TEXT NOT NULL,
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_fia_history_session
        ON decision_history (session_id, state_version);
    `);
  }

  getJournalMode(): string {
    const row = this.db.query("PRAGMA journal_mode;").get() as { journal_mode: string } | null;
    return row?.journal_mode ?? "";
  }

  getBusyTimeoutMs(): number {
    const row = this.db.query("PRAGMA busy_timeout;").get() as { timeout: number } | null;
    if (!row) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "PRAGMA busy_timeout returned no row",
      });
    }
    return Number(row.timeout);
  }

  close(): void {
    this.db.close();
  }

  private readAnchors(sessionId: string): ParentAnchor[] {
    const rows = this.db
      .query(
        `SELECT session_id, anchor_id, kind, frozen_at_turn, sha256, immutable, override_receipt_sha
         FROM parent_anchors WHERE session_id = ? ORDER BY anchor_id ASC`
      )
      .all(sessionId) as AnchorRow[];

    return rows.map((r) => {
      if (!VALID_ANCHOR_KINDS.has(r.kind)) {
        throw new FiaParityError({
          code: "SCHEMA_MISMATCH",
          metric: `parent_anchor:${r.anchor_id}`,
          delta: 1,
          message: `Invalid persisted anchor kind '${r.kind}' for ${sessionId}/${r.anchor_id}`,
        });
      }
      if (r.immutable !== 1 || !isValidSha256Hex(r.sha256)) {
        throw new FiaParityError({
          code: "SCHEMA_MISMATCH",
          metric: `parent_anchor:${r.anchor_id}`,
          delta: 1,
          message: `Corrupted persisted anchor ${sessionId}/${r.anchor_id}`,
        });
      }
      if (r.override_receipt_sha !== null && !isValidSha256Hex(r.override_receipt_sha)) {
        throw new FiaParityError({
          code: "SCHEMA_MISMATCH",
          metric: `parent_anchor:${r.anchor_id}`,
          delta: 1,
          message: `Corrupted persisted overrideReceiptSha for ${sessionId}/${r.anchor_id}`,
        });
      }
      const base: ParentAnchor = {
        anchorId: r.anchor_id,
        kind: r.kind as ParentAnchorKind,
        frozenAtTurn: r.frozen_at_turn,
        sha256: r.sha256,
        immutable: true,
      };
      return r.override_receipt_sha ? { ...base, overrideReceiptSha: r.override_receipt_sha } : base;
    });
  }

  private readForces(sessionId: string): PolarityForceRecord[] {
    const rows = this.db
      .query(
        `SELECT session_id, id, polarity, weight, original_weight, activation, reason, created_at_epoch
         FROM polarity_forces WHERE session_id = ? ORDER BY id ASC`
      )
      .all(sessionId) as ForceRow[];

    return rows.map((r) => {
      if (r.polarity !== 1 && r.polarity !== -1) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Invalid polarity ${r.polarity} for force '${r.id}'`,
        });
      }
      if (!Number.isFinite(r.weight) || !Number.isFinite(r.original_weight)) {
        throw new FiaParityError({
          code: "SCHEMA_MISMATCH",
          metric: `polarity_force:${r.id}`,
          delta: Number.NaN,
          message: `Non-finite weight persisted for force '${r.id}'`,
        });
      }
      return {
        id: r.id,
        polarity: r.polarity,
        weight: r.weight,
        originalWeight: r.original_weight,
        activation: r.activation,
        reason: r.reason,
        createdAtEpoch: r.created_at_epoch,
      };
    });
  }

  private readSessionRow(sessionId: string): SessionRow | null {
    return this.db
      .query(
        `SELECT session_id, domain, epoch, state_version, state_sha256,
                last_decision_json, last_trajectory_json, last_factor_solution_json, updated_at_iso
         FROM sessions WHERE session_id = ?`
      )
      .get(sessionId) as SessionRow | null;
  }

  private buildStateFromRow(row: SessionRow): FiaSessionState {
    if (!VALID_DOMAINS.has(row.domain)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid persisted domain '${row.domain}' for session '${row.session_id}'`,
      });
    }
    const parentAnchors = this.readAnchors(row.session_id);
    const forces = this.readForces(row.session_id);
    const polarityField = buildPolaritySnapshot(forces);
    const lastDecision = parseDecisionCell(row.last_decision_json);
    const lastTrajectory = parseTrajectory(row.last_trajectory_json);
    const lastFactorSolution = parseFactorSolution(row.last_factor_solution_json);
    const lastDecisionWire = row.last_decision_json
      ? (JSON.parse(row.last_decision_json) as WireDecisionCell)
      : null;
    const lastTrajectoryWire = row.last_trajectory_json
      ? (JSON.parse(row.last_trajectory_json) as WireViterbi2BestResult)
      : null;

    const expectedSha = computeStateSha256({
      sessionId: row.session_id,
      domain: row.domain as FiaSessionDomain,
      epoch: row.epoch,
      stateVersion: row.state_version,
      parentAnchors,
      forces,
      lastDecision: lastDecisionWire,
      lastTrajectory: lastTrajectoryWire,
      lastFactorSolution,
    });
    if (expectedSha !== row.state_sha256) {
      throw new FiaParityError({
        code: "SCHEMA_MISMATCH",
        metric: "state_sha256",
        delta: 1,
        message: `SQLite state_sha256 mismatch for session '${row.session_id}': persisted=${row.state_sha256}, computed=${expectedSha}`,
      });
    }

    return {
      sessionId: row.session_id,
      domain: row.domain as FiaSessionDomain,
      epoch: row.epoch,
      stateVersion: row.state_version,
      stateSha256: row.state_sha256,
      parentAnchors,
      polarityField,
      lastDecision,
      lastTrajectory,
      lastFactorSolution,
    };
  }

  loadState(sessionId: string): FiaSessionState {
    const row = this.readSessionRow(sessionId);
    if (!row) {
      throw new FiaStateNotFoundError({
        code: "SCHEMA_MISMATCH",
        sessionId,
        message: `FIA session '${sessionId}' not found in ${this.dbPath}`,
      });
    }
    return this.buildStateFromRow(row);
  }

  maybeLoadState(sessionId: string): FiaSessionState | null {
    const row = this.readSessionRow(sessionId);
    return row ? this.buildStateFromRow(row) : null;
  }

  freezeAnchor(
    sessionId: string,
    anchor: ParentAnchor,
    domain: FiaSessionDomain = "generic"
  ): FiaSessionState {
    if (!sessionId.trim()) {
      throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "sessionId must be non-empty" });
    }
    if (!anchor.anchorId.trim()) {
      throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "anchor.anchorId must be non-empty" });
    }
    if (!VALID_ANCHOR_KINDS.has(anchor.kind)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid anchor kind: ${String(anchor.kind)}`,
      });
    }
    if (!VALID_DOMAINS.has(domain)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `Invalid domain: ${String(domain)}`,
      });
    }
    if (!isValidSha256Hex(anchor.sha256)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `anchor.sha256 must be 64 lowercase hex characters, got '${anchor.sha256}'`,
      });
    }
    if (anchor.overrideReceiptSha !== undefined && !isValidSha256Hex(anchor.overrideReceiptSha)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `anchor.overrideReceiptSha must be 64 lowercase hex characters, got '${anchor.overrideReceiptSha}'`,
      });
    }
    if (anchor.immutable !== true) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `FIC-AX-01 violation: anchor '${anchor.anchorId}' must set immutable: true`,
      });
    }

    const tx = this.db.transaction((): FiaSessionState => {
      const nowIso = new Date().toISOString();
      const existingRow = this.readSessionRow(sessionId);
      const currentDomain: FiaSessionDomain = existingRow
        ? (existingRow.domain as FiaSessionDomain)
        : domain;
      const currentEpoch = existingRow ? existingRow.epoch : 0;
      const currentVersion = existingRow ? existingRow.state_version : 0;

      if (!existingRow) {
        const emptySha = computeStateSha256({
          sessionId,
          domain: currentDomain,
          epoch: 0,
          stateVersion: 0,
          parentAnchors: [],
          forces: [],
          lastDecision: null,
          lastTrajectory: null,
          lastFactorSolution: null,
        });
        this.db
          .query(
            `INSERT INTO sessions
             (session_id, domain, epoch, state_version, state_sha256, updated_at_iso)
             VALUES (?, ?, 0, 0, ?, ?)`
          )
          .run(sessionId, currentDomain, emptySha, nowIso);
      } else {
        this.buildStateFromRow(existingRow);
      }

      const existingAnchor = this.db
        .query(
          `SELECT session_id, anchor_id, kind, frozen_at_turn, sha256, immutable, override_receipt_sha
           FROM parent_anchors WHERE session_id = ? AND anchor_id = ?`
        )
        .get(sessionId, anchor.anchorId) as AnchorRow | null;

      let eventKind = "FREEZE_ANCHOR";
      if (existingAnchor) {
        const sameSpec =
          existingAnchor.sha256 === anchor.sha256 &&
          existingAnchor.kind === anchor.kind &&
          existingAnchor.frozen_at_turn === anchor.frozenAtTurn &&
          (existingAnchor.override_receipt_sha ?? null) === (anchor.overrideReceiptSha ?? null);
        if (sameSpec) {
          return this.loadState(sessionId);
        }
        const overrideSha = anchor.overrideReceiptSha ?? "";
        if (!isValidSha256Hex(overrideSha)) {
          throw new FiaAnchorTamperError({
            code: "SCHEMA_MISMATCH",
            sessionId,
            anchorId: anchor.anchorId,
            expectedSha256: existingAnchor.sha256,
            attemptedSha256: anchor.sha256,
            message: `FIC-AX-01 tamper blocked on frozen anchor '${anchor.anchorId}': sha256 mismatch without valid 64-hex overrideReceiptSha`,
          });
        }
        eventKind = "OVERRIDE_ANCHOR";
        this.db
          .query(
            `UPDATE parent_anchors
             SET kind = ?, frozen_at_turn = ?, sha256 = ?, override_receipt_sha = ?
             WHERE session_id = ? AND anchor_id = ?`
          )
          .run(
            anchor.kind,
            anchor.frozenAtTurn,
            anchor.sha256,
            overrideSha,
            sessionId,
            anchor.anchorId
          );
      } else {
        this.db
          .query(
            `INSERT INTO parent_anchors
             (session_id, anchor_id, kind, frozen_at_turn, sha256, immutable, override_receipt_sha)
             VALUES (?, ?, ?, ?, ?, 1, ?)`
          )
          .run(
            sessionId,
            anchor.anchorId,
            anchor.kind,
            anchor.frozenAtTurn,
            anchor.sha256,
            anchor.overrideReceiptSha ?? null
          );
      }

      const anchors = this.readAnchors(sessionId);
      const forces = this.readForces(sessionId);
      const refreshedRow = this.readSessionRow(sessionId)!;
      const nextVersion = currentVersion + 1;
      const lastDecisionWire = refreshedRow.last_decision_json
        ? (JSON.parse(refreshedRow.last_decision_json) as WireDecisionCell)
        : null;
      const lastTrajectoryWire = refreshedRow.last_trajectory_json
        ? (JSON.parse(refreshedRow.last_trajectory_json) as WireViterbi2BestResult)
        : null;
      const lastFactorSol = parseFactorSolution(refreshedRow.last_factor_solution_json);

      const nextSha = computeStateSha256({
        sessionId,
        domain: currentDomain,
        epoch: currentEpoch,
        stateVersion: nextVersion,
        parentAnchors: anchors,
        forces,
        lastDecision: lastDecisionWire,
        lastTrajectory: lastTrajectoryWire,
        lastFactorSolution: lastFactorSol,
      });

      this.db
        .query(
          `UPDATE sessions SET state_version = ?, state_sha256 = ?, updated_at_iso = ?
           WHERE session_id = ?`
        )
        .run(nextVersion, nextSha, nowIso, sessionId);

      this.db
        .query(
          `INSERT INTO decision_history
           (session_id, state_version, epoch, event_kind, action, score_wire, codes_json, state_sha256, detail_json, created_at_iso)
           VALUES (?, ?, ?, ?, NULL, NULL, '[]', ?, ?, ?)`
        )
        .run(
          sessionId,
          nextVersion,
          currentEpoch,
          eventKind,
          nextSha,
          JSON.stringify({
            anchorId: anchor.anchorId,
            kind: anchor.kind,
            sha256: anchor.sha256,
            overrideReceiptSha: anchor.overrideReceiptSha ?? null,
          }),
          nowIso
        );

      return this.loadState(sessionId);
    });

    return tx();
  }

  addPolarityForce(
    sessionId: string,
    id: string,
    polarity: 1 | -1,
    weight: number,
    reason: string,
    activation = 1.0
  ): FiaSessionState {
    if (!id.trim()) {
      throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: "polarity force id must be non-empty" });
    }
    if (!Number.isFinite(weight)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force weight must be finite, got ${String(weight)}`,
      });
    }
    if (weight <= 0) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force weight must be > 0, got ${String(weight)}`,
      });
    }
    if (!Number.isFinite(activation)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force activation must be finite, got ${String(activation)}`,
      });
    }
    if (activation < 0 || activation > 1) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `polarity force activation must be in [0, 1], got ${String(activation)}`,
      });
    }

    const tx = this.db.transaction((): FiaSessionState => {
      const existingRow = this.readSessionRow(sessionId);
      if (!existingRow) {
        throw new FiaStateNotFoundError({
          code: "SCHEMA_MISMATCH",
          sessionId,
          message: `Cannot add polarity force: session '${sessionId}' not found (freeze a parent anchor first)`,
        });
      }
      this.buildStateFromRow(existingRow);
      const existingForce = this.db
        .query(
          `SELECT id, polarity, weight, original_weight FROM polarity_forces WHERE session_id = ? AND id = ?`
        )
        .get(sessionId, id) as { id: string; polarity: number; weight: number; original_weight: number } | null;

      if (existingForce) {
        const drift = Math.abs(existingForce.weight - weight);
        if (existingForce.polarity !== polarity || drift !== 0) {
          throw new FiaParityError({
            code: "SCHEMA_MISMATCH",
            metric: `polarity_force:${id}`,
            delta: drift,
            message: `FIC-AX-05 violation: existing force '${id}' is persistent and immutable (stored=${existingForce.weight}, attempted=${weight})`,
          });
        }
        return this.loadState(sessionId);
      }

      const nowIso = new Date().toISOString();
      this.db
        .query(
          `INSERT INTO polarity_forces
           (session_id, id, polarity, weight, original_weight, activation, reason, created_at_epoch)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(sessionId, id, polarity, weight, weight, activation, reason, existingRow.epoch);

      const anchors = this.readAnchors(sessionId);
      const forces = this.readForces(sessionId);
      buildPolaritySnapshot(forces);
      const nextVersion = existingRow.state_version + 1;
      const lastDecisionWire = existingRow.last_decision_json
        ? (JSON.parse(existingRow.last_decision_json) as WireDecisionCell)
        : null;
      const lastTrajectoryWire = existingRow.last_trajectory_json
        ? (JSON.parse(existingRow.last_trajectory_json) as WireViterbi2BestResult)
        : null;
      const lastFactorSol = parseFactorSolution(existingRow.last_factor_solution_json);

      const nextSha = computeStateSha256({
        sessionId,
        domain: existingRow.domain as FiaSessionDomain,
        epoch: existingRow.epoch,
        stateVersion: nextVersion,
        parentAnchors: anchors,
        forces,
        lastDecision: lastDecisionWire,
        lastTrajectory: lastTrajectoryWire,
        lastFactorSolution: lastFactorSol,
      });

      this.db
        .query(
          `UPDATE sessions SET state_version = ?, state_sha256 = ?, updated_at_iso = ?
           WHERE session_id = ?`
        )
        .run(nextVersion, nextSha, nowIso, sessionId);

      const eventKind = polarity === -1 ? "ADD_REPULSION_WALL" : "ADD_ANCHOR_FORCE";
      this.db
        .query(
          `INSERT INTO decision_history
           (session_id, state_version, epoch, event_kind, action, score_wire, codes_json, state_sha256, detail_json, created_at_iso)
           VALUES (?, ?, ?, ?, NULL, NULL, '[]', ?, ?, ?)`
        )
        .run(
          sessionId,
          nextVersion,
          existingRow.epoch,
          eventKind,
          nextSha,
          JSON.stringify({ id, polarity, weight, activation, reason }),
          nowIso
        );

      return this.loadState(sessionId);
    });

    return tx();
  }

  recordStep(params: {
    sessionId: string;
    action: "INPAINT_LEAF" | "ESCALATE" | "HARD_VETO";
    decision: DecisionCell;
    factorSolution: ReadonlyArray<number> | null;
    trajectory: Viterbi2BestResult | null;
    detail?: Record<string, unknown>;
  }): { stateVersion: number; epoch: number; stateSha256: string } {
    const tx = this.db.transaction(() => {
      const existingRow = this.readSessionRow(params.sessionId);
      if (!existingRow) {
        throw new FiaStateNotFoundError({
          code: "SCHEMA_MISMATCH",
          sessionId: params.sessionId,
          message: `Cannot record step: session '${params.sessionId}' not found`,
        });
      }
      this.buildStateFromRow(existingRow);
      const anchors = this.readAnchors(params.sessionId);
      const forces = this.readForces(params.sessionId);
      buildPolaritySnapshot(forces);

      const nextEpoch = existingRow.epoch + 1;
      const nextVersion = existingRow.state_version + 1;
      const nowIso = new Date().toISOString();
      const decisionWire = toWireDecisionCell(params.decision);
      const trajectoryWire = params.trajectory ? toWireViterbi2Best(params.trajectory) : null;
      const factorSol = params.factorSolution ? [...params.factorSolution] : null;

      const nextSha = computeStateSha256({
        sessionId: params.sessionId,
        domain: existingRow.domain as FiaSessionDomain,
        epoch: nextEpoch,
        stateVersion: nextVersion,
        parentAnchors: anchors,
        forces,
        lastDecision: decisionWire,
        lastTrajectory: trajectoryWire,
        lastFactorSolution: factorSol,
      });

      this.db
        .query(
          `UPDATE sessions
           SET epoch = ?, state_version = ?, state_sha256 = ?,
               last_decision_json = ?, last_trajectory_json = ?, last_factor_solution_json = ?,
               updated_at_iso = ?
           WHERE session_id = ?`
        )
        .run(
          nextEpoch,
          nextVersion,
          nextSha,
          JSON.stringify(decisionWire),
          trajectoryWire ? JSON.stringify(trajectoryWire) : null,
          factorSol ? JSON.stringify(factorSol) : null,
          nowIso,
          params.sessionId
        );

      this.db
        .query(
          `INSERT INTO decision_history
           (session_id, state_version, epoch, event_kind, action, score_wire, codes_json, state_sha256, detail_json, created_at_iso)
           VALUES (?, ?, ?, 'STEP', ?, ?, ?, ?, ?, ?)`
        )
        .run(
          params.sessionId,
          nextVersion,
          nextEpoch,
          params.action,
          String(encodeWireScore(params.decision.score)),
          JSON.stringify(params.decision.codes),
          nextSha,
          JSON.stringify(params.detail ?? {}),
          nowIso
        );

      return { stateVersion: nextVersion, epoch: nextEpoch, stateSha256: nextSha };
    });

    return tx();
  }

  listHistory(sessionId: string): FiaHistoryEntry[] {
    const rows = this.db
      .query(
        `SELECT seq, session_id, state_version, epoch, event_kind, action,
                score_wire, codes_json, state_sha256, detail_json, created_at_iso
         FROM decision_history WHERE session_id = ? ORDER BY seq ASC`
      )
      .all(sessionId) as HistoryRow[];

    return rows.map((r) => ({
      seq: r.seq,
      sessionId: r.session_id,
      stateVersion: r.state_version,
      epoch: r.epoch,
      eventKind: r.event_kind,
      action: r.action,
      scoreWire: r.score_wire,
      codes: r.codes_json ? (JSON.parse(r.codes_json) as HardVetoCode[]) : [],
      stateSha256: r.state_sha256,
      detail: JSON.parse(r.detail_json) as Record<string, unknown>,
      createdAtIso: r.created_at_iso,
    }));
  }
}
