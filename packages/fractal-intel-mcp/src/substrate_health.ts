/**
 * substrate_health.ts — Live positive-control (> 0) health probe across all 12 required substrates
 * (`sopk`, `acp`, `fac`, `fic`, `fasb`, `fisb`, `fta`, `fia`, `rg`, `ripwire`, `afmc_v2`, `fia_engine`).
 * Never returns empty [] as green; caches non-deep probes for HEALTH_CACHE_TTL_MS (30s).
 */

import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { getCanonCounts } from "./canon_reader";
import { FAC_PARITY_TOLERANCE, HEALTH_CACHE_TTL_MS, SQLITE_BUSY_TIMEOUT_MS, type FiMcpPaths } from "./contracts";
import { listFacCards, runFacGolden24Parity } from "./fac_sdk_bridge";
import { runPipedCommand } from "./fta_fia_bridge";
import type { LegacyMigrationWarning } from "./job_store";

export interface ProbeStatus {
  readonly ok: boolean;
  readonly count: number;
  readonly detail: string;
  readonly latency_ms: number;
}

export interface PersistentAgentsTelemetry {
  readonly registry_db_path: string;
  readonly registry_db_exists: boolean;
  readonly registry_count: number;
  readonly warm_broker_sock_path: string;
  readonly warm_broker_socket_present: boolean;
}

export interface HealthReport {
  readonly healthy: boolean;
  readonly cached: boolean;
  readonly checked_at: string;
  readonly substrates: {
    readonly sopk: ProbeStatus;
    readonly acp: ProbeStatus;
    readonly fac: ProbeStatus;
    readonly fic: ProbeStatus;
    readonly fasb: ProbeStatus;
    readonly fisb: ProbeStatus;
    readonly fta: ProbeStatus;
    readonly fia: ProbeStatus;
    readonly rg: ProbeStatus;
    readonly ripwire: ProbeStatus;
    readonly afmc_v2: ProbeStatus;
    readonly fia_engine: ProbeStatus;
  };
  readonly failed_substrates: ReadonlyArray<string>;
  readonly persistent_agents: PersistentAgentsTelemetry;
  readonly legacy_migration_warning?: LegacyMigrationWarning | null;
}

function probePersistentAgentsTelemetry(paths: FiMcpPaths): PersistentAgentsTelemetry {
  const dbPath = paths.agentRegistryDbPath;
  const dbExists = Fs.existsSync(dbPath);
  let registryCount = 0;
  if (dbExists) {
    let db: Database | null = null;
    try {
      db = new Database(dbPath, { readonly: true });
      db.exec(`PRAGMA busy_timeout = ${SQLITE_BUSY_TIMEOUT_MS};`);
      const tableRow = db
        .query("SELECT 1 AS ok FROM sqlite_master WHERE type='table' AND name='acp_persistent_agents' LIMIT 1")
        .get() as { ok?: number } | null;
      if (tableRow?.ok === 1) {
        const cntRow = db
          .query("SELECT COUNT(*) AS cnt FROM acp_persistent_agents")
          .get() as { cnt?: number } | null;
        registryCount = typeof cntRow?.cnt === "number" ? cntRow.cnt : 0;
      }
    } catch (err) {
      process.stderr.write(
        `[substrate_health] persistent_agents read-only probe warning (${dbPath}): ${err instanceof Error ? err.message : String(err)}\n`,
      );
    } finally {
      try {
        db?.close();
      } catch (closeErr) {
        process.stderr.write(
          `[substrate_health] persistent_agents close warning: ${closeErr instanceof Error ? closeErr.message : String(closeErr)}\n`,
        );
      }
    }
  }
  const sockPath = paths.brokerSockPath;
  const sockPresent = Fs.existsSync(sockPath);
  return {
    registry_db_path: dbPath,
    registry_db_exists: dbExists,
    registry_count: registryCount,
    warm_broker_sock_path: sockPath,
    warm_broker_socket_present: sockPresent,
  };
}

async function timedProbe(fn: () => Promise<{ ok: boolean; count: number; detail: string }>): Promise<ProbeStatus> {
  const t0 = performance.now();
  try {
    const res = await fn();
    return { ...res, latency_ms: Math.round((performance.now() - t0) * 100) / 100 };
  } catch (err) {
    return {
      ok: false,
      count: 0,
      detail: err instanceof Error ? err.message : String(err),
      latency_ms: Math.round((performance.now() - t0) * 100) / 100,
    };
  }
}

export class SubstrateHealthMonitor {
  private cachedReport: HealthReport | null = null;
  private cachedAtMs = 0;

  constructor(
    private readonly paths: FiMcpPaths,
    private readonly getLegacyMigrationWarning?: () => LegacyMigrationWarning | null,
  ) {}

  async check(opts: { readonly deep_parity?: boolean } = {}): Promise<HealthReport> {
    const force = Boolean(opts.deep_parity);
    if (!force && this.cachedReport && Date.now() - this.cachedAtMs <= HEALTH_CACHE_TTL_MS) {
      return {
        ...this.cachedReport,
        cached: true,
        persistent_agents: probePersistentAgentsTelemetry(this.paths),
      };
    }

    const [sopk, acp, fac, fic, fasb, fisb, fta, fia, rg, ripwire, afmc_v2, fia_engine] = await Promise.all([
      timedProbe(async () => {
        const res = await fetch(this.paths.sopkHealthUrl, { signal: AbortSignal.timeout(4000) });
        if (!res.ok) return { ok: false, count: 0, detail: `HTTP ${res.status}` };
        const body = (await res.json()) as { ready?: unknown; model?: unknown; requests_served?: unknown };
        const modelStr = typeof body.model === "string" ? body.model.trim() : "";
        const ready = body.ready === true && modelStr.length > 0;
        return {
          ok: ready,
          count: ready ? Math.max(1, Number(body.requests_served ?? 1)) : 0,
          detail: `model=${modelStr || "missing"} ready=${String(ready)}`,
        };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.acpBin)) {
          return { ok: false, count: 0, detail: `missing ${this.paths.acpBin}` };
        }
        const r = await runPipedCommand([this.paths.acpBin, "--version"], { timeoutMs: 4000 });
        return {
          ok: r.exitCode === 0 && r.stdout.trim().length > 0,
          count: r.exitCode === 0 ? 1 : 0,
          detail: r.stdout.trim().slice(0, 80) || r.stderr.trim().slice(0, 80),
        };
      }),
      timedProbe(async () => {
        const cards = listFacCards(this.paths);
        if (force) {
          const p = await runFacGolden24Parity(this.paths);
          return {
            ok: cards.length >= 12 && p.ok,
            count: cards.length,
            detail: `cards=${cards.length} golden24_max_diff=${p.parity_max_diff} params=${p.total_params}`,
          };
        }
        return {
          ok: cards.length >= 12,
          count: cards.length,
          detail: `cards=${cards.length}`,
        };
      }),
      timedProbe(async () => {
        const counts = getCanonCounts(this.paths);
        const ok = counts.fic >= 12 && counts.jesl > 0 && counts.mpse > 0 && counts.conduit_manifest_exists;
        return {
          ok,
          count: counts.total,
          detail: `fic=${counts.fic} jesl=${counts.jesl} mpse=${counts.mpse} conduit=${String(counts.conduit_manifest_exists)}`,
        };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.fasbBin)) return { ok: false, count: 0, detail: `missing ${this.paths.fasbBin}` };
        const r = await runPipedCommand([this.paths.fasbBin, "--help"], { timeoutMs: 15000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("fasb"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.fisbBin)) return { ok: false, count: 0, detail: `missing ${this.paths.fisbBin}` };
        const r = await runPipedCommand([this.paths.fisbBin, "--help"], { timeoutMs: 15000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("fisb"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.jeslCliPath)) return { ok: false, count: 0, detail: `missing ${this.paths.jeslCliPath}` };
        const r = await runPipedCommand([this.paths.bunBin, "run", this.paths.jeslCliPath, "--help"], { timeoutMs: 5000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("fta-eval"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        const modDir = Path.join(this.paths.fiaCoreSrcDir, "fia_fta_core");
        if (!Fs.existsSync(modDir)) return { ok: false, count: 0, detail: `missing ${modDir}` };
        const pyPath = [this.paths.fiaCoreSrcDir, this.paths.facPySrcDir].join(":");
        const r = await runPipedCommand([this.paths.pythonBin, "-m", "fia_fta_core", "--help"], {
          env: { PYTHONPATH: pyPath, PYTHONDONTWRITEBYTECODE: "1" },
          timeoutMs: 5000,
        });
        return { ok: r.exitCode === 0 && r.stdout.includes("viterbi-solve"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.rgBin)) return { ok: false, count: 0, detail: `missing ${this.paths.rgBin}` };
        const r = await runPipedCommand([this.paths.rgBin, "--version"], { timeoutMs: 4000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("ripgrep"), count: r.exitCode === 0 ? 1 : 0, detail: r.stdout.split("\n")[0] ?? "" };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.ripwireBin)) return { ok: false, count: 0, detail: `missing ${this.paths.ripwireBin}` };
        const r = await runPipedCommand([this.paths.ripwireBin, "--help"], { timeoutMs: 4000 });
        return { ok: r.exitCode === 0 && r.stdout.includes("ripwire"), count: r.exitCode === 0 ? 1 : 0, detail: `exit=${r.exitCode}` };
      }),
      timedProbe(async () => {
        const conduitPath = Path.join(this.paths.ficRuntimeDir, "conduits", "fic_l1_boot_conduit.afmc");
        if (!Fs.existsSync(this.paths.afmcV2Bin)) return { ok: false, count: 0, detail: `missing ${this.paths.afmcV2Bin}` };
        if (!Fs.existsSync(conduitPath)) return { ok: false, count: 0, detail: `missing ${conduitPath}` };
        const r = await runPipedCommand([this.paths.afmcV2Bin, "check", conduitPath, "--json"], { timeoutMs: 6000 });
        if (r.exitCode !== 0) return { ok: false, count: 0, detail: r.stderr.trim().slice(0, 120) || `exit=${r.exitCode}` };
        const doc = JSON.parse(r.stdout) as { ok?: boolean; refs_verified?: number; version?: string; l1_bytes?: number };
        const refs = typeof doc.refs_verified === "number" ? doc.refs_verified : 0;
        return {
          ok: doc.ok === true && refs > 0,
          count: refs,
          detail: `v=${doc.version ?? "?"} refs_verified=${refs} l1_bytes=${doc.l1_bytes ?? "?"}`,
        };
      }),
      timedProbe(async () => {
        if (!Fs.existsSync(this.paths.fiaEngineBin)) return { ok: false, count: 0, detail: `missing ${this.paths.fiaEngineBin}` };
        Fs.mkdirSync(this.paths.stateDir, { recursive: true });
        const fiaDb = Path.join(this.paths.stateDir, "fia_health.sqlite");
        const r = await runPipedCommand([this.paths.fiaEngineBin, "parity-check", "--db", fiaDb], {
          env: { FIA_FTA_CORE_BIN: this.paths.fiaFtaCoreBin },
          timeoutMs: 6000,
        });
        if (r.exitCode !== 0) return { ok: false, count: 0, detail: r.stderr.trim().slice(0, 120) || `exit=${r.exitCode}` };
        const doc = JSON.parse(r.stdout) as { ok?: boolean; maxAbsDiff?: number; matrixMatched?: boolean };
        const ok =
          doc.ok === true &&
          doc.matrixMatched === true &&
          typeof doc.maxAbsDiff === "number" &&
          doc.maxAbsDiff <= FAC_PARITY_TOLERANCE;
        return {
          ok,
          count: ok ? 1 : 0,
          detail: `maxAbsDiff=${String(doc.maxAbsDiff)} matrixMatched=${String(doc.matrixMatched)}`,
        };
      }),
    ]);

    const substrates = { sopk, acp, fac, fic, fasb, fisb, fta, fia, rg, ripwire, afmc_v2, fia_engine };
    const failed = Object.entries(substrates)
      .filter(([, st]) => !st.ok || st.count <= 0)
      .map(([name]) => name);

    const legacyWarning = this.getLegacyMigrationWarning?.() ?? null;
    const report: HealthReport = {
      healthy: failed.length === 0,
      cached: false,
      checked_at: new Date().toISOString(),
      substrates,
      failed_substrates: failed,
      persistent_agents: probePersistentAgentsTelemetry(this.paths),
      ...(legacyWarning ? { legacy_migration_warning: legacyWarning } : {}),
    };

    this.cachedReport = report;
    this.cachedAtMs = Date.now();
    return report;
  }
}
