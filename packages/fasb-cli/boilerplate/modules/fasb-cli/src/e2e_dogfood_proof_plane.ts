/**
 * e2e_dogfood_proof_plane.ts — L2 E2E Dogfood Proof Plane Verifier (`fractal.e2e_dogfood_proof.v1`).
 *
 * Enforces the 5 mechanical E2E dogfood gates:
 *   1. Fresh HEAD SHA match (proof `repo_head_sha` matches live git HEAD)
 *   2. Real consumer surface (rejects unit-test-only / mock / dry-run claims)
 *   3. PID lstart >= file mtime (`pid_lstart_ge_mtime === true`)
 *   4. Negative control verified (`negative_control_exit_code !== 0`)
 *   5. Out-of-band persistence artifacts non-empty + `zombie_count === 0`
 *
 * When `--require-dogfood` is set (or `--dogfood-mode auto` detects a claimed-prod
 * target without valid proof), fires FAC `-Infinity` hard veto `E2E_DOGFOOD_PROOF_MISSING`
 * (`EXIT 2`). In `--static-triage` mode without proof, sets `score = null` and
 * `validMaskBit = false` (honest masking, zero fake 0.0 infill).
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import { Database } from "bun:sqlite";
import type { DogfoodMode, DogfoodProofVerdict } from "./contracts";

export const DOGFOOD_PROOF_SCHEMA = "fractal.e2e_dogfood_proof.v1" as const;

const UNIT_ONLY_SURFACES = new Set([
  "unit",
  "unit_test",
  "unit_tests",
  "unit_only",
  "mock",
  "mocked",
  "dry_run",
  "dry-run",
  "static",
  "static_only",
  "none",
  "",
]);

function readLiveGitHeadSha(targetDir: string): string | null {
  try {
    const abs = Path.resolve(targetDir);
    const dir = Fs.existsSync(abs) && Fs.statSync(abs).isFile() ? Path.dirname(abs) : abs;
    const proc = Bun.spawnSync(["git", "-C", dir, "rev-parse", "HEAD"], {
      stdout: "pipe",
      stderr: "ignore",
    });
    if (proc.exitCode !== 0) return null;
    const sha = new TextDecoder().decode(proc.stdout).trim();
    return sha.length >= 7 ? sha : null;
  } catch (gitErr) {
    process.stderr.write(`[e2e_dogfood_proof_plane] git HEAD probe failed: ${String(gitErr)}\n`);
    return null;
  }
}

function shaPrefixMatches(proofSha: string, liveSha: string): boolean {
  const a = proofSha.trim().toLowerCase();
  const b = liveSha.trim().toLowerCase();
  if (a.length < 7 || b.length < 7) return false;
  return b.startsWith(a) || a.startsWith(b);
}

/**
 * Detect whether the target's ship package or explicit prompt claims production readiness.
 */
export function detectClaimedProdGrade(params: {
  readonly shipText?: string;
  readonly promptText?: string;
}): boolean {
  const combined = `${params.shipText ?? ""}\n${params.promptText ?? ""}`;
  if (!combined.trim()) return false;
  return /"claimed_grade"\s*:\s*"PROD_READY"|claimed_grade\s*=\s*PROD_READY|\bSTATUS:\s*PROD_READY\b/i.test(
    combined,
  );
}

/**
 * Evaluate the E2E Dogfood Proof Plane strictly against `fractal.e2e_dogfood_proof.v1`.
 */
export function evaluateDogfoodProofPlane(params: {
  readonly targetDir: string;
  readonly runtimeProofPath: string | null;
  readonly mode: DogfoodMode;
  readonly claimedProd?: boolean;
}): DogfoodProofVerdict {
  const liveHead = readLiveGitHeadSha(params.targetDir);
  const mustRequire =
    params.mode === "require" || (params.mode === "auto" && params.claimedProd === true);

  if (!params.runtimeProofPath) {
    if (mustRequire) {
      return {
        schema: DOGFOOD_PROOF_SCHEMA,
        mode: params.mode,
        status: "UNIT_ONLY_FAIL",
        proofPath: null,
        score: 0,
        validMaskBit: true,
        hardVeto: "E2E_DOGFOOD_PROOF_MISSING",
        gatesPassed: 0,
        gatesTotal: 5,
        repoHeadSha: liveHead,
        proofHeadSha: null,
        consumerSurface: null,
        reasons: [
          params.mode === "require"
            ? "E2E_DOGFOOD_PROOF_MISSING: --require-dogfood set without --runtime-proof artifact"
            : "E2E_DOGFOOD_PROOF_MISSING: claimed PROD_READY target lacks --runtime-proof artifact",
        ],
      };
    }
    return {
      schema: DOGFOOD_PROOF_SCHEMA,
      mode: params.mode,
      status: "UNMEASURED_STATIC_TRIAGE",
      proofPath: null,
      score: null,
      validMaskBit: false,
      hardVeto: null,
      gatesPassed: 0,
      gatesTotal: 5,
      repoHeadSha: liveHead,
      proofHeadSha: null,
      consumerSurface: null,
      reasons: ["No --runtime-proof provided; dogfood axis masked (validMask=false)"],
    };
  }

  const absProof = Path.resolve(params.runtimeProofPath);
  if (!Fs.existsSync(absProof) || !Fs.statSync(absProof).isFile()) {
    return {
      schema: DOGFOOD_PROOF_SCHEMA,
      mode: params.mode,
      status: "UNIT_ONLY_FAIL",
      proofPath: absProof,
      score: 0,
      validMaskBit: true,
      hardVeto: "E2E_DOGFOOD_PROOF_MISSING",
      gatesPassed: 0,
      gatesTotal: 5,
      repoHeadSha: liveHead,
      proofHeadSha: null,
      consumerSurface: null,
      reasons: [`E2E_DOGFOOD_PROOF_MISSING: proof file not found at ${absProof}`],
    };
  }

  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(Fs.readFileSync(absProof, "utf-8"));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("proof root must be a JSON object");
    }
    raw = parsed as Record<string, unknown>;
  } catch (err) {
    return {
      schema: DOGFOOD_PROOF_SCHEMA,
      mode: params.mode,
      status: "UNIT_ONLY_FAIL",
      proofPath: absProof,
      score: 0,
      validMaskBit: true,
      hardVeto: "E2E_DOGFOOD_PROOF_MISSING",
      gatesPassed: 0,
      gatesTotal: 5,
      repoHeadSha: liveHead,
      proofHeadSha: null,
      consumerSurface: null,
      reasons: [
        `E2E_DOGFOOD_PROOF_MISSING: invalid proof JSON (${err instanceof Error ? err.message : String(err)})`,
      ],
    };
  }

  const reasons: string[] = [];
  let gatesPassed = 0;

  if (raw["schema"] !== DOGFOOD_PROOF_SCHEMA) {
    reasons.push(`Invalid schema '${String(raw["schema"])}' (expected '${DOGFOOD_PROOF_SCHEMA}')`);
  }

  // Gate 1: Fresh HEAD SHA match (fail closed when live git HEAD cannot be verified)
  const proofHeadSha = typeof raw["repo_head_sha"] === "string" ? raw["repo_head_sha"].trim() : "";
  if (!proofHeadSha) {
    reasons.push("Gate 1 failed: missing repo_head_sha");
  } else if (!liveHead) {
    reasons.push("Gate 1 failed: live git HEAD unavailable (cannot verify proof freshness)");
  } else if (!shaPrefixMatches(proofHeadSha, liveHead)) {
    reasons.push(`Gate 1 failed: stale proof SHA '${proofHeadSha}' != live HEAD '${liveHead.slice(0, 12)}'`);
  } else {
    gatesPassed += 1;
  }

  // Gate 2: Real consumer entrypoint surface (strict token allowlist + strict unit/mock/dry-run/static banlist)
  const consumerSurface =
    typeof raw["consumer_surface"] === "string" ? raw["consumer_surface"].trim() : "";
  const normSurface = consumerSurface.toLowerCase();
  const surfaceTokens = new Set(normSurface.split(/[^a-z0-9]+/).filter(Boolean));
  const LIVE_SURFACE_TOKENS = [
    "cli",
    "mcp",
    "acp",
    "daemon",
    "discord",
    "http",
    "bwrap",
    "container",
    "host",
    "tui",
    "rpc",
    "api",
    "runtime",
    "hook",
    "stdio",
    "server",
  ];
  const BANNED_SURFACE_TOKENS = new Set([
    "unit",
    "mock",
    "mocked",
    "dry",
    "synthetic",
    "fake",
    "stub",
    "static",
    "none",
    "fixture",
    "simulated",
  ]);
  const isLiveSurface = LIVE_SURFACE_TOKENS.some((tok) => surfaceTokens.has(tok));
  const hasBannedToken = [...surfaceTokens].some((tok) => BANNED_SURFACE_TOKENS.has(tok));
  const isBannedSurface =
    !normSurface ||
    UNIT_ONLY_SURFACES.has(normSurface) ||
    hasBannedToken ||
    normSurface.includes("unit_test") ||
    normSurface.includes("unit_only") ||
    normSurface.includes("mock_only") ||
    normSurface.includes("dry_run") ||
    normSurface.includes("dry-run") ||
    normSurface.includes("synthetic") ||
    normSurface.includes("fake");
  if (isBannedSurface || !isLiveSurface) {
    reasons.push(`Gate 2 failed: consumer_surface='${consumerSurface}' is missing, non-live, or contains unit/mock/dry-run/static tokens`);
  } else {
    gatesPassed += 1;
  }

  // Gate 3: Verifiable PID lstart >= edited file mtime (requires positive integer pid,
  // rejects bare honor-system booleans and forged future timestamps, verifies strict targetDir containment
  // and +/-2s OS clock-resolution disk stat, and cross-checks live kernel `ps -p <pid> -o lstart=`
  // when alive or real post-edit artifact mtime when exited)
  const MIN_VALID_EPOCH_MS = 1_600_000_000_000;
  const nowEpochMs = Date.now();
  const MAX_CLOCK_RESOLUTION_MS = 2_000;
  const reportedPid = raw["pid"];
  const hasValidPid =
    typeof reportedPid === "number" &&
    Number.isInteger(reportedPid) &&
    reportedPid > 0;
  const pidLstartMs = raw["pid_lstart_epoch_ms"];
  const editedMtimeMs = raw["edited_file_mtime_ms"];
  const editedFilePath = typeof raw["edited_file_path"] === "string" ? raw["edited_file_path"].trim() : "";
  const hasNumericMtimeProof =
    hasValidPid &&
    typeof pidLstartMs === "number" &&
    Number.isFinite(pidLstartMs) &&
    pidLstartMs >= MIN_VALID_EPOCH_MS &&
    pidLstartMs <= nowEpochMs + MAX_CLOCK_RESOLUTION_MS &&
    typeof editedMtimeMs === "number" &&
    Number.isFinite(editedMtimeMs) &&
    editedMtimeMs >= MIN_VALID_EPOCH_MS &&
    editedMtimeMs <= nowEpochMs + MAX_CLOCK_RESOLUTION_MS &&
    pidLstartMs >= editedMtimeMs;
  let diskMtimeOk = false;
  let resolvedEditedActualMtimeMs: number | null = null;
  let pidCrossCheckedLive = false;
  if (hasNumericMtimeProof && editedFilePath.length > 0) {
    const absTargetRoot = Path.resolve(params.targetDir);
    const resolvedEdited = Path.isAbsolute(editedFilePath)
      ? Path.resolve(editedFilePath)
      : Path.resolve(absTargetRoot, editedFilePath);
    const relEdited = Path.relative(absTargetRoot, resolvedEdited);
    const insideTargetRepo =
      relEdited.length > 0 && !relEdited.startsWith("..") && !Path.isAbsolute(relEdited);
    try {
      const st = Fs.statSync(resolvedEdited);
      const actualMtimeMs = Math.floor(st.mtimeMs);
      resolvedEditedActualMtimeMs = actualMtimeMs;
      diskMtimeOk =
        insideTargetRepo &&
        st.isFile() &&
        pidLstartMs >= actualMtimeMs - 1000 &&
        pidLstartMs <= nowEpochMs + MAX_CLOCK_RESOLUTION_MS &&
        Math.abs(editedMtimeMs - actualMtimeMs) <= MAX_CLOCK_RESOLUTION_MS;
      if (diskMtimeOk && Fs.existsSync(`/proc/${reportedPid}`)) {
        const psProc = Bun.spawnSync(["ps", "-p", String(reportedPid), "-o", "lstart="], {
          stdout: "pipe",
          stderr: "ignore",
        });
        if (psProc.exitCode !== 0) {
          diskMtimeOk = false;
        } else {
          const parsedLiveLstart = Date.parse(new TextDecoder().decode(psProc.stdout).trim());
          if (
            !Number.isFinite(parsedLiveLstart) ||
            parsedLiveLstart < actualMtimeMs - 1000 ||
            Math.abs(parsedLiveLstart - pidLstartMs) > MAX_CLOCK_RESOLUTION_MS
          ) {
            diskMtimeOk = false;
          } else {
            pidCrossCheckedLive = true;
          }
        }
      }
    } catch (statErr) {
      process.stderr.write(
        `[e2e_dogfood_proof_plane] edited_file_path stat failed (${resolvedEdited}): ${String(statErr)}\n`,
      );
      diskMtimeOk = false;
    }
  }
  const gate3PreArtifactOk =
    raw["pid_lstart_ge_mtime"] === true &&
    hasNumericMtimeProof &&
    editedFilePath.length > 0 &&
    diskMtimeOk;

  // Gate 4: Verifiable negative control (non-zero exit code + executed command + observed failure evidence)
  const negExit = raw["negative_control_exit_code"];
  const negCmd = typeof raw["negative_control_cmd"] === "string" ? raw["negative_control_cmd"].trim() : "";
  const negEvidence =
    typeof raw["negative_control_evidence"] === "string" ? raw["negative_control_evidence"].trim() : "";
  if (
    typeof negExit === "number" &&
    Number.isInteger(negExit) &&
    negExit !== 0 &&
    negCmd.length >= 3 &&
    negEvidence.length >= 4
  ) {
    gatesPassed += 1;
  } else {
    reasons.push(
      `Gate 4 failed: requires non-zero integer negative_control_exit_code plus non-empty negative_control_cmd and negative_control_evidence (got exit=${String(negExit)}, cmdLen=${negCmd.length}, evidenceLen=${negEvidence.length})`,
    );
  }

  // Gate 5: Out-of-band runtime artifacts verified on disk (rejects source/config files like package.json)
  // SQLite: PRAGMA quick_check === "ok" && total user-table rows > 0; PNG: 8-byte PNG signature && >=256B;
  // JSON/NDJSON: valid JSON carrying runtime execution anchors; Log/trace: non-empty runtime output.
  const artifacts = Array.isArray(raw["out_of_band_artifacts"])
    ? raw["out_of_band_artifacts"].filter((a): a is string => typeof a === "string" && a.trim().length > 0)
    : [];
  const SQLITE_ROWS_SUFFIX = "#rows>0";
  const REJECTED_SOURCE_BASENAMES = new Set([
    "package.json",
    "tsconfig.json",
    "bun.lock",
    "bun.lockb",
    "readme.md",
    "skill.md",
    "checkpoint_manifest.md",
  ]);
  const REJECTED_SOURCE_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".pine", ".md"]);
  const RUNTIME_LOG_ANCHOR_RE =
    /\b(?:pid=\d+|exit(?:Code|_code)?=\d+|verdict=|RUNTIME_PROVEN|SHIP_BLOCKED|FRACTAL_VERIFIED|schema|hmac_sig|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})\b/i;
  const verifyRuntimeLogArtifact = (logPath: string): boolean => {
    try {
      const text = Fs.readFileSync(logPath, "utf-8").trim();
      return text.length > 0 && RUNTIME_LOG_ANCHOR_RE.test(text);
    } catch (readErr) {
      process.stderr.write(
        `[e2e_dogfood_proof_plane] runtime log artifact read failed (${logPath}): ${String(readErr)}\n`,
      );
      return false;
    }
  };
  const RUNTIME_JSON_ANCHOR_KEYS = [
    "schema",
    "verdict",
    "run_id",
    "hmac_sig",
    "repo_head_sha",
    "exitCode",
    "exit_code",
    "status",
    "receiptPath",
    "pb1_hmac",
    "tree_sha256",
  ];
  const verifySqliteHasRows = (dbPath: string): boolean => {
    let db: Database | null = null;
    try {
      db = new Database(dbPath, { readonly: true });
      const qc = db.query("PRAGMA quick_check").get() as Record<string, unknown> | null;
      const qcVal = qc ? String(Object.values(qc)[0] ?? "").toLowerCase() : "";
      if (qcVal !== "ok") {
        process.stderr.write(
          `[e2e_dogfood_proof_plane] out_of_band_artifact SQLite failed quick_check (${dbPath}: ${qcVal})\n`,
        );
        return false;
      }
      const tables = db
        .query("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
        .all() as Array<{ name: string }>;
      let totalRows = 0;
      for (const tbl of tables) {
        if (!tbl.name) continue;
        const quoted = `"${tbl.name.replace(/"/g, '""')}"`;
        const row = db.query(`SELECT COUNT(*) AS cnt FROM ${quoted}`).get() as { cnt?: number } | null;
        totalRows += Number(row?.cnt ?? 0);
      }
      if (totalRows <= 0) {
        process.stderr.write(
          `[e2e_dogfood_proof_plane] out_of_band_artifact SQLite has 0 user-table rows (${dbPath})\n`,
        );
        return false;
      }
      return true;
    } catch (dbErr) {
      process.stderr.write(
        `[e2e_dogfood_proof_plane] out_of_band_artifact SQLite verification failed (${dbPath}): ${String(dbErr)}\n`,
      );
      return false;
    } finally {
      if (db !== null) {
        db.close();
      }
    }
  };
  const verifyPngMagic = (pngPath: string, size: number): boolean => {
    if (size < 256) return false;
    const fd = Fs.openSync(pngPath, "r");
    try {
      const hdr = Buffer.alloc(8);
      Fs.readSync(fd, hdr, 0, 8, 0);
      return (
        hdr[0] === 0x89 &&
        hdr[1] === 0x50 &&
        hdr[2] === 0x4e &&
        hdr[3] === 0x47 &&
        hdr[4] === 0x0d &&
        hdr[5] === 0x0a &&
        hdr[6] === 0x1a &&
        hdr[7] === 0x0a
      );
    } finally {
      Fs.closeSync(fd);
    }
  };
  const verifyRuntimeJsonArtifact = (jsonPath: string): boolean => {
    try {
      const text = Fs.readFileSync(jsonPath, "utf-8").trim();
      if (!text) return false;
      const firstLine = jsonPath.endsWith(".jsonl") || jsonPath.endsWith(".ndjson")
        ? text.split(/\r?\n/).find((ln) => ln.trim().length > 0) ?? ""
        : text;
      const doc: unknown = JSON.parse(firstLine);
      if (!doc || typeof doc !== "object" || Array.isArray(doc)) return false;
      const obj = doc as Record<string, unknown>;
      return RUNTIME_JSON_ANCHOR_KEYS.some((k) => Object.prototype.hasOwnProperty.call(obj, k));
    } catch (parseErr) {
      process.stderr.write(
        `[e2e_dogfood_proof_plane] runtime JSON artifact verification failed (${jsonPath}): ${String(parseErr)}\n`,
      );
      return false;
    }
  };
  const verifiedArtifacts = artifacts.filter((rawArtifact) => {
    const trimmed = rawArtifact.trim();
    const isSqliteRowsAssertion = trimmed.endsWith(SQLITE_ROWS_SUFFIX);
    const artifactPath = isSqliteRowsAssertion
      ? trimmed.slice(0, -SQLITE_ROWS_SUFFIX.length)
      : trimmed;
    if (!artifactPath) {
      process.stderr.write(
        `[e2e_dogfood_proof_plane] out_of_band_artifact empty path before ${SQLITE_ROWS_SUFFIX}: ${rawArtifact}\n`,
      );
      return false;
    }
    const baseLower = Path.basename(artifactPath).toLowerCase();
    const extLower = Path.extname(artifactPath).toLowerCase();
    if (REJECTED_SOURCE_BASENAMES.has(baseLower) || REJECTED_SOURCE_EXTS.has(extLower)) {
      process.stderr.write(
        `[e2e_dogfood_proof_plane] out_of_band_artifact rejected repo source/config file: ${artifactPath}\n`,
      );
      return false;
    }
    const resolved = Path.isAbsolute(artifactPath)
      ? artifactPath
      : Path.resolve(params.targetDir, artifactPath);
    try {
      const st = Fs.statSync(resolved);
      if (!st.isFile() || st.size <= 0) {
        process.stderr.write(
          `[e2e_dogfood_proof_plane] out_of_band_artifact missing or empty (${resolved})\n`,
        );
        return false;
      }
      if (isSqliteRowsAssertion || extLower === ".sqlite" || extLower === ".db") {
        return verifySqliteHasRows(resolved);
      }
      if (extLower === ".png") {
        return verifyPngMagic(resolved, st.size);
      }
      if (extLower === ".json" || extLower === ".jsonl" || extLower === ".ndjson") {
        return verifyRuntimeJsonArtifact(resolved);
      }
      if (extLower === ".log" || extLower === ".txt") {
        return verifyRuntimeLogArtifact(resolved);
      }
      return false;
    } catch (statErr) {
      process.stderr.write(
        `[e2e_dogfood_proof_plane] out_of_band_artifact missing or unreadable (${resolved}): ${String(statErr)}\n`,
      );
      return false;
    }
  });
  const hasExitedPidAnchoredArtifact =
    raw["process_exited"] === true &&
    hasValidPid &&
    resolvedEditedActualMtimeMs !== null &&
    verifiedArtifacts.some((rawArtifact) => {
      const trimmed = rawArtifact.trim();
      const artifactPath = trimmed.endsWith(SQLITE_ROWS_SUFFIX)
        ? trimmed.slice(0, -SQLITE_ROWS_SUFFIX.length)
        : trimmed;
      const extLower = Path.extname(artifactPath).toLowerCase();
      if (extLower !== ".log" && extLower !== ".txt" && extLower !== ".json" && extLower !== ".jsonl" && extLower !== ".ndjson") {
        return false;
      }
      const resolved = Path.isAbsolute(artifactPath)
        ? artifactPath
        : Path.resolve(params.targetDir, artifactPath);
      try {
        const st = Fs.statSync(resolved);
        if (Math.floor(st.mtimeMs) < resolvedEditedActualMtimeMs! - 1000) return false;
        const body = Fs.readFileSync(resolved, "utf-8");
        const pidStr = String(reportedPid);
        return (
          body.includes(`pid=${pidStr}`) ||
          body.includes(`"pid":${pidStr}`) ||
          body.includes(`"pid": ${pidStr}`)
        );
      } catch (statErr) {
        process.stderr.write(
          `[e2e_dogfood_proof_plane] exited-pid artifact verification failed (${resolved}): ${String(statErr)}\n`,
        );
        return false;
      }
    });
  if (gate3PreArtifactOk && (pidCrossCheckedLive || hasExitedPidAnchoredArtifact)) {
    gatesPassed += 1;
  } else {
    reasons.push(
      `Gate 3 failed: requires live positive integer pid verified via kernel ps (or process_exited=true with a post-edit runtime artifact recording that exact pid), pid_lstart_ge_mtime=true, edited_file_path inside repo within +/-2s of disk mtime, and non-future pid_lstart_epoch_ms>=edited_file_mtime_ms (got pid=${String(reportedPid)}, exited=${String(raw["process_exited"])}, flag=${String(raw["pid_lstart_ge_mtime"])}, path='${editedFilePath}', lstart=${String(pidLstartMs)}, mtime=${String(editedMtimeMs)}, diskOk=${String(diskMtimeOk)}, livePs=${String(pidCrossCheckedLive)}, exitedPidArtifact=${String(hasExitedPidAnchoredArtifact)})`,
    );
  }
  const zombies = raw["zombie_count"];
  if (artifacts.length > 0 && verifiedArtifacts.length === artifacts.length && zombies === 0) {
    gatesPassed += 1;
  } else {
    reasons.push(
      `Gate 5 failed: out_of_band_artifacts=${artifacts.length}, verified_on_disk=${verifiedArtifacts.length}, zombie_count=${String(zombies)} (requires >=1 verified runtime artifact — never repo source/config/static .md files — and 0 zombies)`,
    );
  }

  const schemaOk = raw["schema"] === DOGFOOD_PROOF_SCHEMA;
  const allPassed = schemaOk && gatesPassed === 5;
  const score = Number((gatesPassed / 5).toFixed(4));

  return {
    schema: DOGFOOD_PROOF_SCHEMA,
    mode: params.mode,
    status: allPassed ? "RUNTIME_PROVEN" : "UNIT_ONLY_FAIL",
    proofPath: absProof,
    score: allPassed ? Math.max(0.8, score) : Math.min(0.4, score),
    validMaskBit: true,
    hardVeto: allPassed ? null : "E2E_DOGFOOD_PROOF_MISSING",
    gatesPassed,
    gatesTotal: 5,
    repoHeadSha: liveHead,
    proofHeadSha: proofHeadSha || null,
    consumerSurface: consumerSurface || null,
    reasons: allPassed ? ["All 5 E2E dogfood proof gates verified"] : reasons,
  };
}
