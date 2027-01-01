/**
 * swe.ts — SweFiaConnector: ingests real FASB/FISB AtomicJeslBugCard.v2 pure-JSON
 * bug cards + optional ripwire caller counts, freezes baseline SHA & schema parent
 * anchors (FIC-AX-01), installs -1 repulsion walls on regressed fix attempts
 * (FIC-AX-05), orders remediation upstream-to-downstream via @fac/core FcpDag, and
 * emits stateful FiaPlanStep receipts via FiaSessionPlanner.
 */

import { createHash } from "node:crypto";
import * as Fs from "node:fs";
import * as Path from "node:path";
import { Effect } from "effect";
import { IdleHeartbeatWatchdog, terminateProcessGroupCleanly } from "@fac/brain-core";
import {
  FcpDag,
  FiaPlannerService,
  FiaSchemaError,
  HARD_VETO_CODES,
  decodeWireScore,
  isValidSha256Hex,
  type FiaEngineError,
  type FiaPlanStep,
  type FiaSessionState,
  type HardVetoCode,
  type ParentAnchor,
  type RawTensorCell,
} from "../types";

export interface AtomicJeslBugCardV2 {
  readonly $schema: "AtomicJeslBugCard.v2";
  readonly bug_id: string;
  readonly slug: string;
  readonly brain: "FASB" | "FISB";
  readonly triage_lane: "CLEAN" | "WARNING" | "RED_FLAG" | "UNTRIAGED";
  readonly severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  readonly category: string;
  readonly hard_veto_code: string;
  readonly file: string;
  readonly line_start: number;
  readonly line_end: number;
  readonly symbol: string;
  readonly quote_sha256: string;
  readonly ripwire_callers: ReadonlyArray<string>;
  readonly ripwire_blast_hops: {
    readonly h1: number;
    readonly h2: number;
    readonly h3: number;
  };
  readonly graphify_node_id: string;
  readonly graphify_community: string;
  readonly cot_psychology_class: string;
  readonly violated_mpse_ids: ReadonlyArray<string>;
  readonly notes: string;
  readonly notes_author: "aether_acp" | "deterministic_analyzer";
  readonly companion_md: string;
  readonly jesl_verify_card: Record<string, unknown>;
  readonly fta_eval_spec: Record<string, unknown>;
  readonly pass2_fcp_enrichment: {
    readonly status: string;
    readonly matrix_score: number | "-Infinity" | "Infinity";
    readonly matrix_action: string;
    readonly hard_vetoes: ReadonlyArray<string>;
    readonly matched_archetype: string;
    readonly risk_prob: number;
    readonly blast_hops: Record<string, unknown>;
  } | null;
}

export interface SweDependencyEdge {
  readonly upstream: string;
  readonly downstream: string;
}

export interface SweRegressedAttempt {
  readonly id: string;
  readonly bugId?: string;
  readonly weight: number;
  readonly reason: string;
}

const KNOWN_HARD_VETO_SET = new Set<string>(HARD_VETO_CODES);

function wallMatchesBugId(wall: SweRegressedAttempt, bugId: string): boolean {
  if (wall.bugId !== undefined) {
    return wall.bugId === bugId;
  }
  const tokens = wall.id.split(/[^A-Za-z0-9-]+/);
  return tokens.some((tok) => tok === bugId);
}

export interface SwePlanRequest {
  readonly sessionId: string;
  readonly baselineSha256: string;
  readonly schemaSha256?: string;
  readonly cards: ReadonlyArray<unknown>;
  readonly dependencies?: ReadonlyArray<SweDependencyEdge>;
  readonly regressedAttempts?: ReadonlyArray<SweRegressedAttempt>;
  readonly ripwireExtraCallers?: Readonly<Record<string, number>>;
  readonly hardVetoes?: ReadonlyArray<HardVetoCode>;
  readonly semanticScore?: number;
  readonly repoRootForRipwire?: string;
}

export interface SweRemediationItem {
  readonly rank: number;
  readonly bugId: string;
  readonly file: string;
  readonly lineStart: number;
  readonly symbol: string;
  readonly severity: AtomicJeslBugCardV2["severity"];
  readonly totalCallers: number;
  readonly blastScore: number;
  readonly recommendedAction: string;
}

export interface SwePlanResult {
  readonly sessionId: string;
  readonly cardCount: number;
  readonly orderedBugIds: ReadonlyArray<string>;
  readonly remediationPlan: ReadonlyArray<SweRemediationItem>;
  readonly repulsionWallCount: number;
  readonly step: FiaPlanStep;
  readonly state: FiaSessionState;
}

const SEVERITY_WEIGHT: Readonly<Record<AtomicJeslBugCardV2["severity"], number>> = {
  CRITICAL: 0.95,
  HIGH: 0.85,
  MEDIUM: 0.72,
  LOW: 0.55,
};

const VALID_BRAINS = new Set(["FASB", "FISB"]);
const VALID_LANES = new Set(["CLEAN", "WARNING", "RED_FLAG", "UNTRIAGED"]);
const VALID_SEVERITIES = new Set(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
const VALID_AUTHORS = new Set(["aether_acp", "deterministic_analyzer"]);
const BUG_ID_RE = /^BUG-[0-9]{4,}$/;

function assertString(obj: Record<string, unknown>, key: string): string {
  const val = obj[key];
  if (typeof val !== "string" || val.length === 0) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `AtomicJeslBugCard.v2 missing or empty string field '${key}'`,
    });
  }
  return val;
}

function assertNonNegInt(obj: Record<string, unknown>, key: string, min = 0): number {
  const val = obj[key];
  if (typeof val !== "number" || !Number.isInteger(val) || val < min) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `AtomicJeslBugCard.v2 field '${key}' must be integer >= ${min}, got ${String(val)}`,
    });
  }
  return val;
}

export function validateAtomicBugCard(raw: unknown): AtomicJeslBugCardV2 {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "AtomicJeslBugCard.v2 must be a JSON object",
    });
  }
  const obj = raw as Record<string, unknown>;
  if (obj["$schema"] !== "AtomicJeslBugCard.v2") {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Expected $schema='AtomicJeslBugCard.v2', got '${String(obj["$schema"])}'`,
    });
  }
  const bugId = assertString(obj, "bug_id");
  if (!BUG_ID_RE.test(bugId)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid bug_id format '${bugId}' (expected ^BUG-[0-9]{4,}$)`,
    });
  }
  const brain = assertString(obj, "brain");
  if (!VALID_BRAINS.has(brain)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid brain '${brain}'` });
  }
  const lane = assertString(obj, "triage_lane");
  if (!VALID_LANES.has(lane)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid triage_lane '${lane}'` });
  }
  const severity = assertString(obj, "severity");
  if (!VALID_SEVERITIES.has(severity)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid severity '${severity}'` });
  }
  const author = assertString(obj, "notes_author");
  if (!VALID_AUTHORS.has(author)) {
    throw new FiaSchemaError({ code: "SCHEMA_MISMATCH", message: `Invalid notes_author '${author}'` });
  }
  const quoteSha = assertString(obj, "quote_sha256");
  if (!isValidSha256Hex(quoteSha)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Invalid quote_sha256 '${quoteSha}' (expected 64 lowercase hex)`,
    });
  }
  const callersRaw = obj["ripwire_callers"];
  if (!Array.isArray(callersRaw) || callersRaw.some((c) => typeof c !== "string")) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "ripwire_callers must be an array of strings",
    });
  }
  const hopsRaw = obj["ripwire_blast_hops"];
  if (!hopsRaw || typeof hopsRaw !== "object" || Array.isArray(hopsRaw)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "ripwire_blast_hops must be an object with h1, h2, h3",
    });
  }
  const hops = hopsRaw as Record<string, unknown>;
  const h1 = assertNonNegInt(hops, "h1", 0);
  const h2 = assertNonNegInt(hops, "h2", 0);
  const h3 = assertNonNegInt(hops, "h3", 0);

  const mpseRaw = obj["violated_mpse_ids"];
  if (!Array.isArray(mpseRaw) || mpseRaw.length === 0 || mpseRaw.some((m) => typeof m !== "string" || m.length === 0)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "violated_mpse_ids must be a non-empty string array",
    });
  }

  const jeslCard = obj["jesl_verify_card"];
  if (!jeslCard || typeof jeslCard !== "object" || Array.isArray(jeslCard)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "jesl_verify_card must be a JSON object",
    });
  }
  const ftaSpec = obj["fta_eval_spec"];
  if (!ftaSpec || typeof ftaSpec !== "object" || Array.isArray(ftaSpec)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: "fta_eval_spec must be a JSON object",
    });
  }

  const pass2Raw = obj["pass2_fcp_enrichment"];
  let pass2: AtomicJeslBugCardV2["pass2_fcp_enrichment"] = null;
  if (pass2Raw !== null && pass2Raw !== undefined) {
    if (typeof pass2Raw !== "object" || Array.isArray(pass2Raw)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment must be an object or null",
      });
    }
    const p2 = pass2Raw as Record<string, unknown>;
    const rawScore = p2["matrix_score"];
    if (typeof rawScore !== "number" && rawScore !== "-Infinity" && rawScore !== "Infinity") {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment.matrix_score must be a number or '-Infinity'/'Infinity'",
      });
    }
    decodeWireScore(rawScore);
    const rawVetoes = p2["hard_vetoes"];
    if (!Array.isArray(rawVetoes) || rawVetoes.some((v) => typeof v !== "string")) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment.hard_vetoes must be an array of strings",
      });
    }
    for (const v of rawVetoes) {
      if (!KNOWN_HARD_VETO_SET.has(v)) {
        throw new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `Unknown pass2_fcp_enrichment.hard_vetoes code '${v}' on ${bugId}`,
        });
      }
    }
    const p2Status = assertString(p2, "status");
    const p2Action = assertString(p2, "matrix_action");
    if (p2Action !== "ALLOW" && p2Action !== "ESCALATE" && p2Action !== "HARD_DENY") {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `pass2_fcp_enrichment.matrix_action must be ALLOW|ESCALATE|HARD_DENY, got '${p2Action}'`,
      });
    }
    const p2Arch = assertString(p2, "matched_archetype");
    const p2Risk = p2["risk_prob"];
    if (typeof p2Risk !== "number" || !Number.isFinite(p2Risk) || p2Risk < 0 || p2Risk > 1) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment.risk_prob must be a finite number in [0, 1]",
      });
    }
    const p2Hops = p2["blast_hops"];
    if (!p2Hops || typeof p2Hops !== "object" || Array.isArray(p2Hops)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: "pass2_fcp_enrichment.blast_hops must be a JSON object",
      });
    }
    pass2 = {
      status: p2Status,
      matrix_score: rawScore,
      matrix_action: p2Action,
      hard_vetoes: rawVetoes as string[],
      matched_archetype: p2Arch,
      risk_prob: p2Risk,
      blast_hops: p2Hops as Record<string, unknown>,
    };
  }

  const hardVetoCode = assertString(obj, "hard_veto_code");
  if (!KNOWN_HARD_VETO_SET.has(hardVetoCode)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `Unknown hard_veto_code '${hardVetoCode}' on ${bugId}`,
    });
  }

  return {
    $schema: "AtomicJeslBugCard.v2",
    bug_id: bugId,
    slug: assertString(obj, "slug"),
    brain: brain as "FASB" | "FISB",
    triage_lane: lane as AtomicJeslBugCardV2["triage_lane"],
    severity: severity as AtomicJeslBugCardV2["severity"],
    category: assertString(obj, "category"),
    hard_veto_code: hardVetoCode,
    file: assertString(obj, "file"),
    line_start: assertNonNegInt(obj, "line_start", 1),
    line_end: assertNonNegInt(obj, "line_end", 1),
    symbol: assertString(obj, "symbol"),
    quote_sha256: quoteSha,
    ripwire_callers: callersRaw as string[],
    ripwire_blast_hops: { h1, h2, h3 },
    graphify_node_id: assertString(obj, "graphify_node_id"),
    graphify_community: assertString(obj, "graphify_community"),
    cot_psychology_class: assertString(obj, "cot_psychology_class"),
    violated_mpse_ids: mpseRaw as string[],
    notes: assertString(obj, "notes"),
    notes_author: author as "aether_acp" | "deterministic_analyzer",
    companion_md: assertString(obj, "companion_md"),
    jesl_verify_card: jeslCard as Record<string, unknown>,
    fta_eval_spec: ftaSpec as Record<string, unknown>,
    pass2_fcp_enrichment: pass2,
  };
}

/**
 * Invoke live ripwire CLI with strict piped JSON output (`--json`, ZERO XML regex scraping).
 * Fails closed with RIPWIRE_JSON_UNAVAILABLE if ripwire fails or emits invalid JSON.
 */
export async function queryRipwireCallersJson(
  repoRoot: string,
  symbol: string,
  idleMs = 30_000,
): Promise<{ readonly of: string; readonly defs: number; readonly count: number; readonly callers: ReadonlyArray<{ readonly t: string; readonly n: string; readonly p: string }> }> {
  const absRoot = Path.resolve(repoRoot);
  if (!Fs.existsSync(absRoot)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `RIPWIRE_JSON_UNAVAILABLE: repoRoot does not exist: ${absRoot}`,
    });
  }
  const ripwireBin = Bun.which("ripwire") ?? Path.join(process.env.HOME ?? "", ".local", "bin", "ripwire");
  if (!Fs.existsSync(ripwireBin)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `RIPWIRE_JSON_UNAVAILABLE: ripwire binary not found at ${ripwireBin}`,
    });
  }
  const proc = Bun.spawn([ripwireBin, absRoot, `--callers=${symbol}`, "--json"], {
    stdout: "pipe",
    stderr: "pipe",
    detached: true,
  });
  let stalled = false;
  let terminatePromise: Promise<number | null> | null = null;
  const watchdog = new IdleHeartbeatWatchdog({
    idleMs,
    onIdleStall: () => {
      stalled = true;
      if (!terminatePromise) {
        terminatePromise = terminateProcessGroupCleanly(proc, 1_500, true);
      }
    },
  });
  const readBounded = async (stream: ReadableStream<Uint8Array>, maxChars: number): Promise<string> => {
    const decoder = new TextDecoder("utf-8", { fatal: false });
    const reader = stream.getReader();
    let out = "";
    try {
      while (!stalled) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        watchdog.bump();
        const chunk = decoder.decode(value, { stream: true });
        if (out.length + chunk.length <= maxChars) {
          out += chunk;
        } else {
          out = (out + chunk).slice(-maxChars);
        }
      }
      const tail = decoder.decode();
      if (tail) out = (out + tail).slice(-maxChars);
      return out;
    } finally {
      reader.releaseLock();
    }
  };
  watchdog.start();
  let exitCode: number | null = null;
  let outText = "";
  let errText = "";
  try {
    [outText, errText, exitCode] = await Promise.all([
      readBounded(proc.stdout, 262_144),
      readBounded(proc.stderr, 65_536),
      proc.exited,
    ]);
    if (terminatePromise) {
      await terminatePromise;
    }
  } finally {
    watchdog.dispose();
  }
  if (stalled) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `RIPWIRE_JSON_UNAVAILABLE: STREAM_IDLE_STALL_DETECTED after ${idleMs}ms for symbol '${symbol}'`,
    });
  }
  if (exitCode !== 0) {
    // ripwire exits 1 with "symbol not found" when a bug card references a top-level module
    // expression, anonymous closure, or deleted symbol; treat cleanly as 0 callers while
    // failing closed on every genuine ripwire binary/IO/parse failure.
    if (exitCode === 1 && /symbol not found/i.test(errText)) {
      return { of: symbol, defs: 0, count: 0, callers: [] };
    }
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `RIPWIRE_JSON_UNAVAILABLE: ripwire --json failed (exit=${String(exitCode)}) for symbol '${symbol}': ${errText.trim()}`,
    });
  }
  const trimmedOut = outText.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmedOut);
  } catch (err) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `RIPWIRE_JSON_UNAVAILABLE: invalid JSON from ripwire --callers=${symbol} --json: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `RIPWIRE_JSON_UNAVAILABLE: expected JSON object from ripwire --callers=${symbol} --json`,
    });
  }
  const rec = parsed as Record<string, unknown>;
  const count = rec["count"];
  const callersRaw = rec["callers"];
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0 || !Array.isArray(callersRaw)) {
    throw new FiaSchemaError({
      code: "SCHEMA_MISMATCH",
      message: `RIPWIRE_JSON_UNAVAILABLE: ripwire --callers=${symbol} --json missing integer 'count' or 'callers' array`,
    });
  }
  const callers = callersRaw.map((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new FiaSchemaError({
        code: "SCHEMA_MISMATCH",
        message: `RIPWIRE_JSON_UNAVAILABLE: malformed caller entry in ripwire --json for '${symbol}'`,
      });
    }
    const e = entry as Record<string, unknown>;
    return {
      t: typeof e["t"] === "string" ? e["t"] : "sym",
      n: typeof e["n"] === "string" ? e["n"] : "",
      p: typeof e["p"] === "string" ? e["p"] : "",
    };
  });
  return {
    of: typeof rec["of"] === "string" ? rec["of"] : symbol,
    defs: typeof rec["defs"] === "number" && Number.isInteger(rec["defs"]) ? rec["defs"] : 0,
    count,
    callers,
  };
}

export async function queryRipwireCallerCount(repoRoot: string, symbol: string): Promise<number> {
  return (await queryRipwireCallersJson(repoRoot, symbol)).count;
}

function defaultSchemaSha256(cards: ReadonlyArray<AtomicJeslBugCardV2>): string {
  return createHash("sha256")
    .update(JSON.stringify(cards.map((c) => `${c.$schema}:${c.bug_id}:${c.quote_sha256}`)), "utf-8")
    .digest("hex");
}

export const planSweRemediation = (
  req: SwePlanRequest
): Effect.Effect<SwePlanResult, FiaEngineError, FiaPlannerService> =>
  Effect.gen(function* () {
    const planner = yield* FiaPlannerService;

    if (!Array.isArray(req.cards) || req.cards.length === 0) {
      return yield* Effect.fail(
        new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: "SwePlanRequest.cards must contain at least 1 AtomicJeslBugCard.v2",
        })
      );
    }

    const cards = yield* Effect.try({
      try: () => req.cards.map((c) => validateAtomicBugCard(c)),
      catch: (err) =>
        err instanceof FiaSchemaError
          ? err
          : new FiaSchemaError({
              code: "SCHEMA_MISMATCH",
              message: err instanceof Error ? err.message : String(err),
            }),
    });

    const schemaSha = req.schemaSha256 ?? defaultSchemaSha256(cards);
    const baselineAnchor: ParentAnchor = {
      anchorId: "swe:baseline_sha",
      kind: "baseline_sha",
      frozenAtTurn: 0,
      sha256: req.baselineSha256,
      immutable: true,
    };
    const schemaAnchor: ParentAnchor = {
      anchorId: "swe:card_schema",
      kind: "schema",
      frozenAtTurn: 0,
      sha256: schemaSha,
      immutable: true,
    };

    yield* planner.freezeAnchor(req.sessionId, baselineAnchor, "swe");
    yield* planner.freezeAnchor(req.sessionId, schemaAnchor, "swe");

    const regressed = req.regressedAttempts ?? [];
    for (const wall of regressed) {
      yield* planner.addRepulsionWall(req.sessionId, wall.id, wall.weight, wall.reason, 1.0);
    }

    const cardById = new Map<string, AtomicJeslBugCardV2>();
    for (const c of cards) {
      if (cardById.has(c.bug_id)) {
        return yield* Effect.fail(
          new FiaSchemaError({
            code: "SCHEMA_MISMATCH",
            message: `Duplicate bug_id '${c.bug_id}' in SwePlanRequest`,
          })
        );
      }
      cardById.set(c.bug_id, c);
    }

    // Topological upstream-to-downstream ordering via @fac/core FcpDag (fails closed on cycle!)
    const bugIds = [...cardById.keys()].sort((a, b) => a.localeCompare(b));
    const dagEdges = (req.dependencies ?? []).map((d) => [d.upstream, d.downstream] as const);
    const orderedBugIds = yield* Effect.try({
      try: () => new FcpDag(bugIds, dagEdges).topologicalSort(),
      catch: (err) =>
        new FiaSchemaError({
          code: "SCHEMA_MISMATCH",
          message: `FcpDag cycle or invalid edge in SweFiaConnector: ${err instanceof Error ? err.message : String(err)}`,
        }),
    });

    const callerTotals = new Map<string, number>();
    const blastScores = new Map<string, number>();
    for (const bugId of orderedBugIds) {
      const card = cardById.get(bugId)!;
      const extra =
        req.ripwireExtraCallers?.[bugId] !== undefined
          ? req.ripwireExtraCallers[bugId]!
          : req.repoRootForRipwire
            ? yield* Effect.tryPromise({
                try: () => queryRipwireCallerCount(req.repoRootForRipwire!, card.symbol),
                catch: (err) =>
                  err instanceof FiaSchemaError
                    ? err
                    : new FiaSchemaError({
                        code: "SCHEMA_MISMATCH",
                        message: `Ripwire caller query failed for ${card.symbol}: ${err instanceof Error ? err.message : String(err)}`,
                      }),
              })
            : 0;
      const totalCallers = card.ripwire_callers.length + extra;
      callerTotals.set(bugId, totalCallers);
      const { h1, h2, h3 } = card.ripwire_blast_hops;
      const blastRaw = 0.35 * h1 + 0.2 * h2 + 0.1 * h3 + 0.03 * totalCallers;
      const blastScore = 1.0 - 0.45 / (1.0 + blastRaw);
      blastScores.set(bugId, blastScore);
    }

    const propagatedVetoes = new Set<HardVetoCode>(req.hardVetoes ?? []);
    for (const c of cards) {
      if (c.pass2_fcp_enrichment !== null) {
        const p2Score = decodeWireScore(c.pass2_fcp_enrichment.matrix_score);
        let sawKnownVeto = false;
        for (const v of c.pass2_fcp_enrichment.hard_vetoes) {
          if (KNOWN_HARD_VETO_SET.has(v)) {
            propagatedVetoes.add(v as HardVetoCode);
            sawKnownVeto = true;
          } else {
            return yield* Effect.fail(
              new FiaSchemaError({
                code: "SCHEMA_MISMATCH",
                message: `Unknown pass2_fcp_enrichment.hard_vetoes code '${v}' on ${c.bug_id}`,
              })
            );
          }
        }
        if (
          (!Number.isFinite(p2Score) || c.pass2_fcp_enrichment.matrix_action === "HARD_DENY") &&
          !sawKnownVeto
        ) {
          propagatedVetoes.add("SCHEMA_MISMATCH");
        }
      }
    }

    const hasAnyPass2 = cards.some(
      (c) =>
        c.pass2_fcp_enrichment !== null &&
        Number.isFinite(decodeWireScore(c.pass2_fcp_enrichment.matrix_score))
    );
    const axes = hasAnyPass2
      ? ["severity", "blast_radius", "caller_fanout", "triage_confidence"]
      : ["severity", "blast_radius", "caller_fanout"];
    const cells: RawTensorCell[] = [];
    for (const bugId of orderedBugIds) {
      const card = cardById.get(bugId)!;
      const sev = SEVERITY_WEIGHT[card.severity];
      const blast = blastScores.get(bugId)!;
      const callers = Math.min(1.0, 0.50 + 0.12 * callerTotals.get(bugId)!);
      cells.push({ axis: "severity", scale: bugId, value: sev, valid: true, source: card.brain });
      cells.push({ axis: "blast_radius", scale: bugId, value: blast, valid: true, source: card.file });
      cells.push({ axis: "caller_fanout", scale: bugId, value: callers, valid: true, source: "ripwire" });
      if (hasAnyPass2) {
        if (card.pass2_fcp_enrichment !== null) {
          const decodedScore = decodeWireScore(card.pass2_fcp_enrichment.matrix_score);
          if (Number.isFinite(decodedScore)) {
            const scoreNorm = Math.max(
              0.0,
              Math.min(1.0, 0.5 + 0.5 * Math.tanh(decodedScore))
            );
            cells.push({
              axis: "triage_confidence",
              scale: bugId,
              value: scoreNorm,
              valid: true,
              source: "pass2_fcp_enrichment",
            });
          } else {
            cells.push({
              axis: "triage_confidence",
              scale: bugId,
              value: null,
              valid: false,
              source: "pass2_non_finite_wire",
            });
          }
        } else {
          cells.push({
            axis: "triage_confidence",
            scale: bugId,
            value: null,
            valid: false,
            source: "pass2_missing",
          });
        }
      }
    }

    // Build Cauchy anchors & pairwise coupling along upstream -> downstream chain
    const rootBug = cardById.get(orderedBugIds[0]!)!;
    const rootTarget = SEVERITY_WEIGHT[rootBug.severity] * 10.0;
    const anchorConstraints = [{ node: 0, target: rootTarget, weight: 8.0 }];
    const pairwiseEdges = orderedBugIds.slice(1).map((bugId, idx) => {
      const prevId = orderedBugIds[idx]!;
      const prevPrio = SEVERITY_WEIGHT[cardById.get(prevId)!.severity] * 10.0;
      const currPrio = SEVERITY_WEIGHT[cardById.get(bugId)!.severity] * 10.0;
      return {
        i: idx,
        j: idx + 1,
        delta: currPrio - prevPrio,
        weight: 5.0,
      };
    });

    // Build Viterbi2Best remediation lattice (FIX_FIRST / DEFER / ESCALATE)
    const candidateActions = orderedBugIds.map((bugId, idx) => {
      const card = cardById.get(bugId)!;
      const sev = SEVERITY_WEIGHT[card.severity];
      const blast = blastScores.get(bugId)!;
      const isRegressedBlocked = regressed.some((w) => wallMatchesBugId(w, bugId));
      const fixScore = isRegressedBlocked ? Number.NEGATIVE_INFINITY : 2.0 * sev + blast + (orderedBugIds.length - idx) * 0.25;
      const deferScore = 1.0 - sev + idx * 0.05;
      const escalateScore = card.triage_lane === "RED_FLAG" ? 1.45 * sev : 0.8 * sev;
      return {
        stepId: bugId,
        states: ["FIX_FIRST", "DEFER", "ESCALATE"],
        emission: {
          FIX_FIRST: fixScore,
          DEFER: deferScore,
          ESCALATE: escalateScore,
        },
      };
    });

    const transitions: Record<string, number> = {
      "FIX_FIRST->FIX_FIRST": 0.4,
      "FIX_FIRST->ESCALATE": 0.25,
      "FIX_FIRST->DEFER": 0.1,
      "ESCALATE->FIX_FIRST": 0.2,
      "ESCALATE->ESCALATE": 0.3,
      "DEFER->FIX_FIRST": -0.35,
    };

    const distinctBlastScores = new Set(orderedBugIds.map((id) => blastScores.get(id)!));
    const spreadAxes = distinctBlastScores.size >= 2 ? ["blast_radius"] : [];
    const step = yield* planner.step({
      sessionId: req.sessionId,
      evidenceTensor: { axes, scales: orderedBugIds, cells },
      proofClass: "RUNTIME_PROVEN",
      hardVetoes: [...propagatedVetoes],
      semanticScore: req.semanticScore,
      requiredSpreadAxes: spreadAxes,
      candidateActions,
      transitions,
      nodeCount: orderedBugIds.length,
      anchorConstraints,
      pairwiseEdges,
    });

    const state = yield* planner.loadState(req.sessionId);
    const remediationPlan: SweRemediationItem[] = orderedBugIds.map((bugId, idx) => {
      const card = cardById.get(bugId)!;
      const recommendedAction = step.trajectory?.primary.path[idx] ?? step.action;
      return {
        rank: idx + 1,
        bugId,
        file: card.file,
        lineStart: card.line_start,
        symbol: card.symbol,
        severity: card.severity,
        totalCallers: callerTotals.get(bugId)!,
        blastScore: blastScores.get(bugId)!,
        recommendedAction,
      };
    });

    return {
      sessionId: req.sessionId,
      cardCount: cards.length,
      orderedBugIds,
      remediationPlan,
      repulsionWallCount: state.polarityField.forces.filter((f) => f.polarity === -1).length,
      step,
      state,
    };
  });
