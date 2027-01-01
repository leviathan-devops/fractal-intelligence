/**
 * contracts.ts — Shared FiMcpEnvelope, constants, pinned substrate paths, and 16 fi_* MCP tool schemas.
 * Pure RFC 8259 JSON schemas only; zero YAML, zero shadow math classes.
 */

import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";

export const FI_MCP_SCHEMA = "antigravity.fractal-intel-mcp.v1" as const;
export const FI_MCP_SERVER_NAME = "fractal-intel-mcp" as const;
export const FI_MCP_SERVER_VERSION = "1.0.0" as const;

// Thresholds derived in FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md §8
export const INLINE_PAYLOAD_CAP_BYTES = 32768;
export const SQLITE_BUSY_TIMEOUT_MS = 15000;
export const SOPK_RED_FLAG_FLOOR = 0.65;
export const FAC_PARITY_TOLERANCE = 1e-9;
export const FAST_TOOL_TIMEOUT_MS = 20000;
export const TRIAGE_TOOL_TIMEOUT_MS = 180000;
export const SEAL_CHECK_TOOL_TIMEOUT_MS = 120000;
export const LONG_JOB_DEFAULT_WAIT_MS = 5000;
export const MAX_CONCURRENT_FAST = 8;
export const MAX_CONCURRENT_AUDITS = 3;
export const HEALTH_CACHE_TTL_MS = 30000;
export const REAP_SIGKILL_GRACE_MS = 3000;

const REPO_DERIVED_WORKSPACE = Path.resolve(import.meta.dir, "../../../..");
const REPO_DERIVED_HOME = Path.dirname(REPO_DERIVED_WORKSPACE);

export const DEFAULT_HOME = Os.homedir();
export const WORKSPACE_ROOT = Fs.existsSync(Path.join(DEFAULT_HOME, "JARVIS_WORKSPACE"))
  ? Path.join(DEFAULT_HOME, "JARVIS_WORKSPACE")
  : REPO_DERIVED_WORKSPACE;
export const AGY_REPOS_ROOT = Path.join(WORKSPACE_ROOT, "Antigravity", "repos");
export const SHARED_ROOT = Path.join(WORKSPACE_ROOT, "Shared_Workspace");

export interface FiMcpPaths {
  readonly stateDir: string;
  readonly runsDbPath: string;
  readonly artifactsDir: string;
  readonly fasbBin: string;
  readonly fisbBin: string;
  readonly facRoot: string;
  readonly facCardsDir: string;
  readonly facGolden24Path: string;
  readonly jeslCliPath: string;
  readonly fiaCoreSrcDir: string;
  readonly facPySrcDir: string;
  readonly ficRuntimeDir: string;
  readonly afmcV2Dir: string;
  readonly afmcV2Bin: string;
  readonly fiaEngineDir: string;
  readonly fiaEngineBin: string;
  readonly fiaFtaCoreBin: string;
  readonly auKnowledgeGraphsDir: string;
  readonly auFicDir: string;
  readonly auJeslDir: string;
  readonly auMpseDir: string;
  readonly semanticaDir: string;
  readonly rgBin: string;
  readonly ripwireBin: string;
  readonly acpBin: string;
  readonly sopkHealthUrl: string;
  readonly pythonBin: string;
  readonly bunBin: string;
  readonly intercomCliPath: string;
  readonly agentRegistryDbPath: string;
  readonly brokerSockPath: string;
}

export const CANONICAL_JOBS_DB_NAME = "fractal_jobs.sqlite";
export const LEGACY_JOBS_DB_ALIAS = "runs.sqlite";
export const FRACTAL_JOBS_DB_ALIAS = "fractal_jobs.sqlite";

export function resolveFiMcpPaths(env: NodeJS.ProcessEnv = process.env): FiMcpPaths {
  const effectiveHome = env.HOME?.trim() || DEFAULT_HOME;
  const resolveHomeBin = (override: string | undefined, ...relParts: string[]): string => {
    const trimmed = override?.trim();
    if (trimmed) return trimmed;
    const inEffective = Path.join(effectiveHome, ...relParts);
    if (Fs.existsSync(inEffective)) return inEffective;
    return Path.join(REPO_DERIVED_HOME, ...relParts);
  };
  const workspaceRoot = Path.resolve(
    env.FI_WORKSPACE_ROOT?.trim() ||
      env.JARVIS_WORKSPACE?.trim() ||
      (Fs.existsSync(Path.join(effectiveHome, "JARVIS_WORKSPACE"))
        ? Path.join(effectiveHome, "JARVIS_WORKSPACE")
        : WORKSPACE_ROOT),
  );
  const agyReposRoot = Path.join(workspaceRoot, "Antigravity", "repos");
  const sharedRoot = Path.join(workspaceRoot, "Shared_Workspace");
  const stateDir = Path.resolve(
    env.FI_MCP_STATE_DIR?.trim() ||
      (env.AGY_STATE_DIR?.trim()
        ? Path.join(env.AGY_STATE_DIR.trim(), "fractal-intel-mcp")
        : Path.join(workspaceRoot, "Antigravity", "state", "fractal-intel-mcp")),
  );
  const facRoot = Path.resolve(
    env.FI_MCP_FAC_ROOT?.trim() || Path.join(agyReposRoot, "fractal-architecture-core"),
  );
  const auKnowledgeGraphsDir = Path.resolve(
    env.FI_MCP_AU_DIR?.trim() || Path.join(sharedRoot, "KNOWLEDGE_GRAPHS"),
  );
  const sopkBase = (env.FI_MCP_SOPK_URL?.trim() || env.PARAGON_SYSTEMONE_URL?.trim() || "http://127.0.0.1:8090")
    .replace(/\/v1\/systemone\/?$/, "")
    .replace(/\/+$/, "");

  const rawJobsDbName = env.FI_MCP_JOBS_DB_NAME?.trim();
  const jobsDbName =
    rawJobsDbName && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}\.sqlite$/.test(rawJobsDbName) && !rawJobsDbName.includes("..")
      ? rawJobsDbName
      : CANONICAL_JOBS_DB_NAME;

  return {
    stateDir,
    runsDbPath: Path.join(stateDir, jobsDbName),
    artifactsDir: Path.join(stateDir, "artifacts"),
    fasbBin: env.FI_MCP_FASB_BIN?.trim() || Path.join(agyReposRoot, "fasb-cli", "bin", "fasb"),
    fisbBin: env.FI_MCP_FISB_BIN?.trim() || Path.join(agyReposRoot, "fisb-cli", "bin", "fisb"),
    facRoot,
    facCardsDir: Path.join(facRoot, "cards"),
    facGolden24Path: Path.join(facRoot, "fixtures", "golden_24.json"),
    jeslCliPath: env.FI_MCP_JESL_CLI?.trim() || Path.join(agyReposRoot, "jesl-v3-kernel", "cli", "main.ts"),
    fiaCoreSrcDir: env.FI_MCP_FIA_CORE_SRC?.trim() || Path.join(agyReposRoot, "fia-fta-core", "src"),
    facPySrcDir: Path.join(facRoot, "fac-py", "src"),
    ficRuntimeDir: env.FI_MCP_FIC_RUNTIME_DIR?.trim() || Path.join(agyReposRoot, "fic-runtime-v2"),
    afmcV2Dir: env.FI_MCP_AFMC_V2_DIR?.trim() || Path.join(agyReposRoot, "afmc-v2"),
    afmcV2Bin: resolveHomeBin(env.FI_MCP_AFMC_V2_BIN, ".local", "bin", "afmc-v2"),
    fiaEngineDir: env.FI_MCP_FIA_ENGINE_DIR?.trim() || Path.join(agyReposRoot, "fia-engine"),
    fiaEngineBin: resolveHomeBin(env.FI_MCP_FIA_ENGINE_BIN, ".local", "bin", "fia-engine"),
    fiaFtaCoreBin: resolveHomeBin(env.FI_MCP_FIA_FTA_CORE_BIN, ".local", "bin", "fia-fta-core"),
    auKnowledgeGraphsDir,
    auFicDir: Path.join(auKnowledgeGraphsDir, "Fractal_Intelligence_Core"),
    auJeslDir: Path.join(auKnowledgeGraphsDir, "JESL"),
    auMpseDir: Path.join(auKnowledgeGraphsDir, "MPSE"),
    semanticaDir: env.FI_MCP_SEMANTICA_DIR?.trim() || Path.join(sharedRoot, "CONTEXT_GRAPHS"),
    rgBin: env.FI_MCP_RG_BIN?.trim() || "/usr/bin/rg",
    ripwireBin: resolveHomeBin(env.FI_MCP_RIPWIRE_BIN, ".local", "bin", "ripwire"),
    acpBin: (() => {
      const explicit = env.FI_MCP_ACP_BIN?.trim();
      if (explicit) return explicit;
      const localBridge = resolveHomeBin(undefined, ".local", "bin", "opencode");
      if (Fs.existsSync(localBridge)) return localBridge;
      return resolveHomeBin(undefined, ".opencode", "bin", "opencode");
    })(),
    sopkHealthUrl: `${sopkBase}/health`,
    pythonBin: env.FI_MCP_PYTHON_BIN?.trim() || "/usr/bin/python3",
    bunBin: resolveHomeBin(env.FI_MCP_BUN_BIN, ".bun", "bin", "bun"),
    intercomCliPath:
      env.FI_MCP_INTERCOM_CLI?.trim() ||
      resolveHomeBin(
        undefined,
        ".gemini",
        "config",
        "plugins",
        "antigravity-intercom",
        "scripts",
        "cross_session_intercom_cli.py",
      ),
    agentRegistryDbPath:
      env.FRACTAL_AGENT_REGISTRY_DB?.trim() ||
      (env.AGY_STATE_DIR?.trim()
        ? Path.join(Path.resolve(env.AGY_STATE_DIR.trim()), "fractal-intel", "acp_agent_registry.sqlite")
        : Path.join(effectiveHome, ".local", "state", "fractal-intel", "acp_agent_registry.sqlite")),
    brokerSockPath:
      env.FRACTAL_ACP_BROKER_SOCK?.trim() ||
      (env.AGY_STATE_DIR?.trim()
        ? Path.join(Path.resolve(env.AGY_STATE_DIR.trim()), "fractal-intel", "acp_warm_broker.sock")
        : Path.join(effectiveHome, ".local", "state", "fractal-intel", "acp_warm_broker.sock")),
  };
}

export interface FiMcpEnvelope<T = unknown> {
  readonly schema: typeof FI_MCP_SCHEMA;
  readonly ok: boolean;
  readonly tool: string;
  readonly elapsed_ms: number;
  readonly error_token: string | null;
  readonly data: T;
  readonly artifact_uris: ReadonlyArray<string>;
}

export function makeEnvelope<T>(params: {
  readonly tool: string;
  readonly ok: boolean;
  readonly elapsedMs: number;
  readonly errorToken: string | null;
  readonly data: T;
  readonly artifactUris?: ReadonlyArray<string>;
}): FiMcpEnvelope<T> {
  return {
    schema: FI_MCP_SCHEMA,
    ok: params.ok,
    tool: params.tool,
    elapsed_ms: Math.max(0, Math.round(params.elapsedMs * 100) / 100),
    error_token: params.errorToken,
    data: params.data,
    artifact_uris: params.artifactUris ? [...params.artifactUris] : [],
  };
}

export interface FiToolResult {
  readonly ok: boolean;
  readonly errorToken: string | null;
  readonly data: unknown;
  readonly artifactUris?: ReadonlyArray<string>;
}

export class FiMcpError extends Error {
  readonly token: string;
  readonly details: Record<string, unknown>;

  constructor(token: string, message: string, details: Record<string, unknown> = {}) {
    super(`${token}: ${message}`);
    this.name = "FiMcpError";
    this.token = token;
    this.details = details;
  }
}

export interface JsonSchemaProperty {
  readonly type?: string | ReadonlyArray<string>;
  readonly description?: string;
  readonly enum?: ReadonlyArray<string>;
  readonly items?: Record<string, unknown>;
  readonly minimum?: number;
  readonly maximum?: number;
}

export interface FiToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: {
    readonly type: "object";
    readonly properties: Readonly<Record<string, JsonSchemaProperty>>;
    readonly required?: ReadonlyArray<string>;
    readonly additionalProperties: false;
  };
}

export const FI_TOOL_NAMES = [
  "fi_fasb_audit",
  "fi_fasb_triage",
  "fi_fasb_blast",
  "fi_fisb_audit",
  "fi_fisb_triage",
  "fi_fisb_drift",
  "fi_fisb_seal_check",
  "fi_job_status",
  "fi_fac_query",
  "fi_fac_eval",
  "fi_fic_query",
  "fi_fta_eval",
  "fi_fia_solve",
  "fi_rg_search",
  "fi_ripwire_blast",
  "fi_substrate_health",
] as const;

export type FiToolName = (typeof FI_TOOL_NAMES)[number];

export const FI_TOOL_DEFINITIONS: ReadonlyArray<FiToolDefinition> = [
  {
    name: "fi_fasb_audit",
    description:
      "Execute sealed FASB v2.2 reactive codebase audit asynchronously via fractal_jobs.sqlite WAL (never blocks MCP stdio). Waits up to wait_ms (default 5000ms) for early completion, otherwise returns run_id for polling with fi_job_status.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target repo/directory path to audit" },
        spec: { type: "string", description: "Optional spec/blueprint markdown path" },
        prompt: { type: "string", description: "Optional operator prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        transcript: { type: "string", description: "Optional transcript JSONL path" },
        project: { type: "string", description: "Optional Semantica project slug" },
        out: { type: "string", description: "Optional isolated output dir (defaults to state/artifacts/<run_id>)" },
        runtime_proof: { type: "string", description: "Optional fractal.e2e_dogfood_proof.v1 JSON receipt path (--runtime-proof)" },
        require_dogfood: { type: "boolean", description: "Enforce E2E_DOGFOOD_PROOF_MISSING (-Infinity, EXIT 2) without valid live proof (--require-dogfood)" },
        dogfood_mode: { type: "string", enum: ["auto", "require", "static-triage"], description: "Dogfood proof enforcement mode (--dogfood-mode auto|require|static-triage)" },
        full: { type: "boolean", description: "Queue 100% of source files into Stage-2 ACP shards" },
        distill_fresh: { type: "boolean", description: "Bypass Stage-0 Merkle cache and force fresh ACP BUILD-MPSE-01 distillation (--distill-fresh)" },
        ephemeral: { type: "boolean", description: "Run isolated ephemeral ACP sessions instead of default persistent warm pool (--ephemeral)" },
        notify_session: { type: "string", description: "Target session ID (AGY UUID, OMP sid, MiMoCode sid) to wake via sanctioned Intercom push on completion or macro phase" },
        notify_mode: { type: "string", enum: ["final", "macro_phase"], description: "Batch push cadence: 'final' (default: 1 push on done) or 'macro_phase' (2 coalesced pushes: S0+S1 triage, S2+S3 final verdict). Zero 200ms heartbeat spam." },
        wait_ms: { type: "number", description: "Milliseconds to wait inline before returning RUNNING run_id (0..30000, default 5000)", minimum: 0, maximum: 30000 },
        timeout_sec: { type: "number", description: "Subprocess timeout in seconds before PGID reap (15..1800, default 600)", minimum: 15, maximum: 1800 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fasb_triage",
    description:
      "Run sealed FASB Stage-0 + Stage-1 (:8090 SOPK, RED_FLAG >= 0.65) triage over a target repo/directory. Fails closed if :8090 is unreachable.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target repo/directory path" },
        spec: { type: "string", description: "Optional spec/blueprint markdown path" },
        prompt: { type: "string", description: "Optional prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        out: { type: "string", description: "Optional output directory" },
        distill_fresh: { type: "boolean", description: "Bypass Stage-0 Merkle cache and force fresh ACP BUILD-MPSE-01 distillation (--distill-fresh)" },
        ephemeral: { type: "boolean", description: "Run isolated ephemeral ACP sessions instead of default persistent warm pool (--ephemeral)" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..600, default 180)", minimum: 10, maximum: 600 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fasb_blast",
    description:
      "Inspect a completed FASB audit directory via `fasb blast` (H1/H2/H3 propagation) or `fasb inspect` (verdict + atomic bugs + open findings).",
    inputSchema: {
      type: "object",
      properties: {
        audit_dir: { type: "string", description: "Completed FASB audit directory containing graphify_bugs.json / audit_receipt.json" },
        mode: { type: "string", enum: ["blast", "inspect"], description: "Inspection mode (default: blast)" },
      },
      required: ["audit_dir"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_audit",
    description:
      "Execute sealed FISB v2.2 proactive cognitive/spec audit asynchronously via fractal_jobs.sqlite WAL (never blocks MCP stdio). Waits up to wait_ms (default 5000ms) for early completion, otherwise returns run_id for polling with fi_job_status.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target spec/doc/repo path" },
        spec: { type: "string", description: "Optional spec/blueprint path" },
        prompt: { type: "string", description: "Optional prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        transcript: { type: "string", description: "Optional transcript JSONL path" },
        project: { type: "string", description: "Optional Semantica project slug" },
        out: { type: "string", description: "Optional isolated output dir" },
        dogfood_proof_score: { type: "number", description: "Optional verified E2E dogfood proof score in [0, 1] (--dogfood-proof-score)", minimum: 0, maximum: 1 },
        full: { type: "boolean", description: "Queue 100% of files into Stage-2 ACP shards" },
        distill_fresh: { type: "boolean", description: "Bypass Stage-0 Merkle cache and force fresh ACP BUILD-MPSE-01 distillation (--distill-fresh)" },
        ephemeral: { type: "boolean", description: "Run isolated ephemeral ACP sessions instead of default persistent warm pool (--ephemeral)" },
        notify_session: { type: "string", description: "Target session ID (AGY UUID, OMP sid, MiMoCode sid) to wake via sanctioned Intercom push on completion or macro phase" },
        notify_mode: { type: "string", enum: ["final", "macro_phase"], description: "Batch push cadence: 'final' (default: 1 push on done) or 'macro_phase' (2 coalesced pushes: S0+S1 triage, S2+S3 final verdict). Zero 200ms heartbeat spam." },
        wait_ms: { type: "number", description: "Inline wait window in ms (0..30000, default 5000)", minimum: 0, maximum: 30000 },
        timeout_sec: { type: "number", description: "Subprocess timeout in seconds before PGID reap (15..1800, default 600)", minimum: 15, maximum: 1800 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_triage",
    description:
      "Run sealed FISB Stage-0 + Stage-1 (:8090 SOPK + AU multi-canon) triage over a target spec/repo/transcript. Fails closed if AU cards == 0 or :8090 is unreachable.",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target spec/doc/repo path" },
        spec: { type: "string", description: "Optional spec path" },
        prompt: { type: "string", description: "Optional prompt file path" },
        ship: { type: "string", description: "Optional ship doc/dir path" },
        transcript: { type: "string", description: "Optional transcript JSONL path" },
        project: { type: "string", description: "Optional Semantica project slug" },
        distill_fresh: { type: "boolean", description: "Bypass Stage-0 Merkle cache and force fresh ACP BUILD-MPSE-01 distillation (--distill-fresh)" },
        ephemeral: { type: "boolean", description: "Run isolated ephemeral ACP sessions instead of default persistent warm pool (--ephemeral)" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..600, default 180)", minimum: 10, maximum: 600 },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_drift",
    description:
      "Audit Brain-4 Semantica SEALED decisions for override-link breakage, phantom evidence_refs, and FIC-AX contradictions via `fisb drift --json` (read-only on CONTEXT_GRAPHS).",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Semantica project slug under CONTEXT_GRAPHS/" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..600, default 180)", minimum: 10, maximum: 600 },
      },
      required: ["project"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fisb_seal_check",
    description:
      "Fail-closed anti-slop grounding gate over candidate Semantica decision JSON via `fisb seal-check --json`. Rejects ungrounded candidates with FISB_SLOP_SEAL_BLOCKED.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Semantica project slug" },
        candidate_json: { type: "string", description: "Inline JSON object/array string or path to candidate JSON file" },
        timeout_sec: { type: "number", description: "Optional timeout in seconds (10..300, default 120)", minimum: 10, maximum: 300 },
      },
      required: ["project", "candidate_json"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_job_status",
    description:
      "Query async FASB/FISB audit job status (plus event-push delivery records), or browse/search persistent warm ACP agent sessions via optional mode.",
    inputSchema: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          enum: ["job", "sessions", "session_search", "session_show"],
          description: "Query mode: 'job' (default: audit job status by run_id), 'sessions' (list persistent ACP agents), 'session_search' (FTS5 search), or 'session_show' (inspect single agent_key/session_id)",
        },
        run_id: { type: "string", description: "Job run_id returned by fi_fasb_audit or fi_fisb_audit (required when mode is omitted or 'job')" },
        include_bugs: { type: "boolean", description: "Include compact atomic bug summaries from audit_receipt.json (default: false)" },
        query: { type: "string", description: "FTS5 search query when mode='session_search'" },
        project: { type: "string", description: "Optional project slug filter for persistent session queries" },
        tool: { type: "string", description: "Optional tool filter (fasb|fisb|jesl|fic|afmc|mcp) for persistent session queries" },
        agent_key: { type: "string", description: "Semantic agent_key or session_id when mode='session_show'" },
        include_archived: { type: "boolean", description: "Include ARCHIVED persistent agent sessions (default: false)" },
        limit: { type: "number", description: "Max persistent session records returned (1..100, default 25)", minimum: 1, maximum: 100 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "fi_fac_query",
    description:
      "Query frozen FAC-v1.0.2 axiom cards (FAC-AX-01..12 JSON+MD), 272-param BM-TCA archetypes manifest, or live golden_24 cross-runtime parity check (<= 1e-9).",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["list", "card", "archetypes", "parity"], description: "Query mode" },
        id: { type: "string", description: "Card ID prefix (e.g. FAC-AX-09) when mode='card'" },
      },
      required: ["mode"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fac_eval",
    description:
      "Zero-LLM in-process evaluation on @fac/core + @fac/effect: bmtca (272-param matcher), matrix (unforgeable -Infinity DecisionMatrix), dag_blast (Kahn cycle + H1/H2/H3), or mpse_validate (G1..G5 + YAML_FORBIDDEN).",
    inputSchema: {
      type: "object",
      properties: {
        op: { type: "string", enum: ["bmtca", "matrix", "dag_blast", "mpse_validate"], description: "FAC kernel operation" },
        payload: { type: "object", description: "Operation-specific JSON input object" },
      },
      required: ["op", "payload"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fic_query",
    description:
      "Strictly read-only (O_RDONLY) search and card retrieval across Brain-2 Ars Umbris FIC (24), JESL (111+), MPSE (115+) markdown cards and fic-runtime-v2 L1 conduit manifest.",
    inputSchema: {
      type: "object",
      properties: {
        corpus: { type: "string", enum: ["fic", "jesl", "mpse", "conduit", "all"], description: "Target read-only canon corpus" },
        query: { type: "string", description: "Optional case-insensitive literal substring filter" },
        card_id: { type: "string", description: "Optional card stem/id to return full pure Markdown body" },
        limit: { type: "number", description: "Max match summaries returned (1..50, default 20)", minimum: 1, maximum: 50 },
      },
      required: ["corpus"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fta_eval",
    description:
      "Zero-LLM deterministic jesl-v3-kernel execution (`validate`, `fta-eval`, `diagnose`, `replay`) over pure RFC 8259 JSON payloads via Bun pipe (strict FD-1 isolation).",
    inputSchema: {
      type: "object",
      properties: {
        op: { type: "string", enum: ["validate", "fta-eval", "diagnose", "replay"], description: "jesl-v3-kernel subcommand" },
        input_json: { type: "object", description: "Pure JSON document, GatewayAnchor/card spec, or journal payload (array wrapped as {rows:[...]})" },
      },
      required: ["op", "input_json"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_fia_solve",
    description:
      "Deterministic Python 3.12 fia-fta-core solver (`tensor-check`, `matrix-eval`, `viterbi-solve`, `cauchy-solve`, `anti-lobotomy`) with piped stdout/stderr.",
    inputSchema: {
      type: "object",
      properties: {
        op: {
          type: "string",
          enum: ["tensor-check", "matrix-eval", "viterbi-solve", "cauchy-solve", "anti-lobotomy"],
          description: "fia-fta-core CLI subcommand",
        },
        payload: { type: "object", description: "Operation JSON payload (for anti-lobotomy pass {path} or {diff})" },
      },
      required: ["op", "payload"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_rg_search",
    description:
      "NUL-byte-safe ripgrep literal disk search (`rg --json --fixed-strings`) with optional exact SHA-256 disk bracketing (`quote_sha256`) over matched lines.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string", description: "Literal search string (`--fixed-strings`)" },
        path: { type: "string", description: "Absolute or workspace-relative file/directory to search" },
        glob: { type: "string", description: "Optional ripgrep --glob filter" },
        max_matches: { type: "number", description: "Max match records to return (1..200, default 50)", minimum: 1, maximum: 200 },
        verify_sha256: { type: "boolean", description: "Compute quote_sha256 over each matched exact raw disk line (default: true)" },
        flag_yaml: { type: "boolean", description: "Report YAML_FORBIDDEN hits if matched files are .yaml/.yml" },
      },
      required: ["pattern", "path"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_ripwire_blast",
    description:
      "AST-only structural symbol lookup, direct callers, transitive impact, and @fac/core FcpDag H1/H2/H3 blast propagation via live `ripwire`.",
    inputSchema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "Repository directory path" },
        symbol: { type: "string", description: "Symbol name (or task description when mode='explore')" },
        mode: { type: "string", enum: ["find", "callers", "impact", "explore"], description: "AST query mode" },
        max_hops: { type: "number", description: "Max FcpDag blast hops (1..6, default 3)", minimum: 1, maximum: 6 },
      },
      required: ["repo", "symbol", "mode"],
      additionalProperties: false,
    },
  },
  {
    name: "fi_substrate_health",
    description:
      "Live positive-control (>0) health probe across all 12 required substrates (sopk, acp, fac, fic, fasb, fisb, fta, fia, rg, ripwire, afmc_v2, fia_engine).",
    inputSchema: {
      type: "object",
      properties: {
        deep_parity: { type: "boolean", description: "Bypass 30s TTL cache and run live golden_24 parity check <= 1e-9" },
      },
      additionalProperties: false,
    },
  },
];
