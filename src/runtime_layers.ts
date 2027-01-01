/**
 * runtime_layers.ts — Effect-TS service graph, bounded semaphores, and unified 16-tool router.
 * Downward dependency law (FAC-AX-11): L3 -> L2/L1 -> L0.
 */

import { getPersistentAgent, listPersistentAgents, searchPersistentAgents } from "@fac/brain-core";
import { Context, Effect, Layer } from "effect";
import { BrainJobSupervisor } from "./brain_job_supervisor";
import type { PushNotifyMode } from "./event_push_dispatcher";
import { getCanonCounts, queryCanonReadOnly, type CanonCorpus } from "./canon_reader";
import {
  FiMcpError,
  MAX_CONCURRENT_AUDITS,
  MAX_CONCURRENT_FAST,
  resolveFiMcpPaths,
  type FiMcpPaths,
  type FiToolName,
  type FiToolResult,
} from "./contracts";
import { runFacEval, runFacQuery } from "./fac_sdk_bridge";
import { runFiaSolve, runFtaEval, type FiaOp, type FtaOp } from "./fta_fia_bridge";
import { JobStore } from "./job_store";
import { finalizeEnvelope } from "./output_firewall";
import { runRgSearch, runRipwireBlast, type RipwireMode } from "./rg_ripwire_bridge";
import { SubstrateHealthMonitor, type HealthReport } from "./substrate_health";
import { validateToolArgs } from "./tool_validator";

const TOOL_REQUIRED_SUBSTRATES: Record<FiToolName, ReadonlyArray<keyof HealthReport["substrates"]>> = {
  fi_fasb_audit: ["fasb", "sopk", "acp", "ripwire"],
  fi_fasb_triage: ["fasb", "sopk", "ripwire"],
  fi_fasb_blast: ["fasb"],
  fi_fisb_audit: ["fisb", "sopk", "acp", "fic"],
  fi_fisb_triage: ["fisb", "sopk", "fic"],
  fi_fisb_drift: ["fisb", "sopk", "fic"],
  fi_fisb_seal_check: ["fisb", "sopk", "fic"],
  fi_fac_query: ["fac"],
  fi_fac_eval: ["fac"],
  fi_fic_query: ["fic"],
  fi_fta_eval: ["fta"],
  fi_fia_solve: ["fia"],
  fi_rg_search: ["rg"],
  fi_ripwire_blast: ["ripwire", "fac"],
  fi_job_status: [],
  fi_substrate_health: [],
};

export interface FiRuntimeApi {
  readonly paths: FiMcpPaths;
  readonly store: JobStore;
  readonly supervisor: BrainJobSupervisor;
  readonly health: SubstrateHealthMonitor;
  readonly dispatchTool: (name: string, rawArgs: unknown) => Effect.Effect<{
    readonly ok: boolean;
    readonly json: string;
  }>;
  readonly shutdown: () => Promise<void>;
}

export class FiRuntimeService extends Context.Tag("@fractal-intel-mcp/FiRuntimeService")<
  FiRuntimeService,
  FiRuntimeApi
>() {}

async function executeToolInner(
  runtime: {
    readonly paths: FiMcpPaths;
    readonly supervisor: BrainJobSupervisor;
    readonly health: SubstrateHealthMonitor;
  },
  tool: FiToolName,
  args: Record<string, unknown>,
): Promise<FiToolResult> {
  switch (tool) {
    case "fi_fasb_audit": {
      const launched = await runtime.supervisor.launchAudit({
        tool: "fi_fasb_audit",
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        transcript: args.transcript as string | undefined,
        project: args.project as string | undefined,
        out: args.out as string | undefined,
        runtime_proof: args.runtime_proof as string | undefined,
        require_dogfood: args.require_dogfood as boolean | undefined,
        dogfood_mode: args.dogfood_mode as "auto" | "require" | "static-triage" | undefined,
        full: args.full as boolean | undefined,
        distill_fresh: args.distill_fresh as boolean | undefined,
        ephemeral: args.ephemeral as boolean | undefined,
        notify_session: args.notify_session as string | undefined,
        notify_mode: args.notify_mode as PushNotifyMode | undefined,
        wait_ms: args.wait_ms as number | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      const jobExitCode = launched.job.exit_code;
      const hasNonZeroExit = typeof jobExitCode === "number" && jobExitCode !== 0;
      const isDoneFail =
        launched.job.status === "FAILED" ||
        launched.job.status === "TIMEOUT" ||
        hasNonZeroExit;
      return {
        ok: !isDoneFail,
        errorToken: isDoneFail ? (launched.job.error_token ?? "SHIP_BLOCKED") : null,
        data: {
          run_id: launched.job.run_id,
          status: launched.job.status,
          waited_ms: launched.waitedMs,
          verdict: launched.job.verdict_status,
          exit_code: launched.job.exit_code,
          bug_count: launched.job.atomic_bug_count,
          matrix_score: launched.job.matrix_score,
          receipt_path: launched.job.receipt_path,
          report_path: launched.reportPath,
          out_dir: launched.job.out_dir,
          report_uri: launched.artifactUris[0] ?? null,
          notify_session: launched.notify_session,
          notify_mode: launched.notify_mode,
          event_push_armed: launched.event_push_armed,
        },
        artifactUris: launched.artifactUris,
      };
    }

    case "fi_fasb_triage": {
      const res = await runtime.supervisor.runFasbTriage({
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        out: args.out as string | undefined,
        distill_fresh: args.distill_fresh as boolean | undefined,
        ephemeral: args.ephemeral as boolean | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data, artifactUris: res.artifactUris };
    }

    case "fi_fasb_blast": {
      const res = await runtime.supervisor.runFasbBlast({
        audit_dir: String(args.audit_dir),
        mode: (args.mode as "blast" | "inspect" | undefined) ?? "blast",
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data, artifactUris: res.artifactUris };
    }

    case "fi_fisb_audit": {
      const launched = await runtime.supervisor.launchAudit({
        tool: "fi_fisb_audit",
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        transcript: args.transcript as string | undefined,
        project: args.project as string | undefined,
        out: args.out as string | undefined,
        dogfood_proof_score: args.dogfood_proof_score as number | undefined,
        full: args.full as boolean | undefined,
        distill_fresh: args.distill_fresh as boolean | undefined,
        ephemeral: args.ephemeral as boolean | undefined,
        notify_session: args.notify_session as string | undefined,
        notify_mode: args.notify_mode as PushNotifyMode | undefined,
        wait_ms: args.wait_ms as number | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      const jobExitCode = launched.job.exit_code;
      const hasNonZeroExit = typeof jobExitCode === "number" && jobExitCode !== 0;
      const isDoneFail =
        launched.job.status === "FAILED" ||
        launched.job.status === "TIMEOUT" ||
        hasNonZeroExit;
      return {
        ok: !isDoneFail,
        errorToken: isDoneFail ? (launched.job.error_token ?? "COGNITIVE_VIOLATION") : null,
        data: {
          run_id: launched.job.run_id,
          status: launched.job.status,
          waited_ms: launched.waitedMs,
          verdict: launched.job.verdict_status,
          exit_code: launched.job.exit_code,
          bug_count: launched.job.atomic_bug_count,
          matrix_score: launched.job.matrix_score,
          receipt_path: launched.job.receipt_path,
          report_path: launched.reportPath,
          out_dir: launched.job.out_dir,
          report_uri: launched.artifactUris[0] ?? null,
          notify_session: launched.notify_session,
          notify_mode: launched.notify_mode,
          event_push_armed: launched.event_push_armed,
        },
        artifactUris: launched.artifactUris,
      };
    }

    case "fi_fisb_triage": {
      const res = await runtime.supervisor.runFisbTriage({
        target: String(args.target),
        spec: args.spec as string | undefined,
        prompt: args.prompt as string | undefined,
        ship: args.ship as string | undefined,
        transcript: args.transcript as string | undefined,
        project: args.project as string | undefined,
        distill_fresh: args.distill_fresh as boolean | undefined,
        ephemeral: args.ephemeral as boolean | undefined,
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fisb_drift": {
      const res = await runtime.supervisor.runFisbDrift({
        project: String(args.project),
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fisb_seal_check": {
      const res = await runtime.supervisor.runFisbSealCheck({
        project: String(args.project),
        candidate_json: String(args.candidate_json),
        timeout_sec: args.timeout_sec as number | undefined,
      });
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_job_status": {
      const mode = (args.mode as "job" | "sessions" | "session_search" | "session_show" | undefined) ?? "job";
      if (mode === "sessions") {
        const rows = await listPersistentAgents(
          {
            projectSlug: args.project as string | undefined,
            tool: args.tool as string | undefined,
            includeArchived: Boolean(args.include_archived),
            limit: typeof args.limit === "number" ? args.limit : 25,
          },
          runtime.paths.agentRegistryDbPath,
        );
        return {
          ok: true,
          errorToken: null,
          data: {
            mode: "sessions",
            registry_db_path: runtime.paths.agentRegistryDbPath,
            count: rows.length,
            sessions: rows,
          },
        };
      }
      if (mode === "session_search") {
        const query = String(args.query ?? "");
        const rows = await searchPersistentAgents(
          query,
          {
            projectSlug: args.project as string | undefined,
            tool: args.tool as string | undefined,
            includeArchived: Boolean(args.include_archived),
            limit: typeof args.limit === "number" ? args.limit : 25,
          },
          runtime.paths.agentRegistryDbPath,
        );
        return {
          ok: true,
          errorToken: null,
          data: {
            mode: "session_search",
            query,
            registry_db_path: runtime.paths.agentRegistryDbPath,
            count: rows.length,
            sessions: rows,
          },
        };
      }
      if (mode === "session_show") {
        const agentKey = String(args.agent_key ?? "").trim();
        const row = await getPersistentAgent(agentKey, runtime.paths.agentRegistryDbPath);
        if (!row) {
          return {
            ok: false,
            errorToken: "FI_MCP_SESSION_NOT_FOUND",
            data: {
              mode: "session_show",
              agent_key: agentKey,
              registry_db_path: runtime.paths.agentRegistryDbPath,
              error: `No persistent ACP agent session found for '${agentKey}'`,
            },
          };
        }
        return {
          ok: true,
          errorToken: null,
          data: {
            mode: "session_show",
            registry_db_path: runtime.paths.agentRegistryDbPath,
            session: row,
          },
        };
      }
      const status = runtime.supervisor.getJobStatus(String(args.run_id), Boolean(args.include_bugs));
      return {
        ok: true,
        errorToken: null,
        data: {
          mode: "job",
          run_id: status.job.run_id,
          tool_name: status.job.tool_name,
          status: status.job.status,
          pid: status.job.pid,
          pid_alive: status.pid_alive,
          exit_code: status.job.exit_code,
          verdict: status.job.verdict_status,
          bug_count: status.job.atomic_bug_count,
          matrix_score: status.job.matrix_score,
          error_token: status.job.error_token,
          receipt_path: status.job.receipt_path,
          report_path: status.report_path,
          out_dir: status.job.out_dir,
          receipt: status.receipt_summary,
          bugs: status.bugs,
          events: status.events,
          pushes: status.pushes,
          log_tail: status.log_tail,
          ...(status.legacy_migration_warning ? { legacy_migration_warning: status.legacy_migration_warning } : {}),
        },
        artifactUris: status.artifact_uris,
      };
    }

    case "fi_fac_query": {
      const res = await runFacQuery(runtime.paths, {
        mode: args.mode as "list" | "card" | "archetypes" | "parity",
        id: args.id as string | undefined,
      });
      return { ok: true, errorToken: null, data: res.data, artifactUris: res.artifactUris };
    }

    case "fi_fac_eval": {
      const res = await runFacEval(
        args.op as "bmtca" | "matrix" | "dag_blast" | "mpse_validate",
        args.payload as Record<string, unknown>,
      );
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fic_query": {
      const res = queryCanonReadOnly(runtime.paths, {
        corpus: args.corpus as CanonCorpus,
        query: args.query as string | undefined,
        card_id: args.card_id as string | undefined,
        limit: args.limit as number | undefined,
      });
      return {
        ok: true,
        errorToken: null,
        data: res,
        artifactUris: res.card_uri ? [res.card_uri] : [],
      };
    }

    case "fi_fta_eval": {
      const res = await runFtaEval(
        runtime.paths,
        args.op as FtaOp,
        args.input_json as Record<string, unknown>,
      );
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_fia_solve": {
      const res = await runFiaSolve(
        runtime.paths,
        args.op as FiaOp,
        args.payload as Record<string, unknown>,
      );
      return { ok: res.ok, errorToken: res.errorToken, data: res.data };
    }

    case "fi_rg_search": {
      const res = await runRgSearch(runtime.paths, {
        pattern: String(args.pattern),
        path: String(args.path),
        glob: args.glob as string | undefined,
        max_matches: args.max_matches as number | undefined,
        verify_sha256: args.verify_sha256 as boolean | undefined,
        flag_yaml: args.flag_yaml as boolean | undefined,
      });
      return { ok: true, errorToken: null, data: res };
    }

    case "fi_ripwire_blast": {
      const res = await runRipwireBlast(runtime.paths, {
        repo: String(args.repo),
        symbol: String(args.symbol),
        mode: args.mode as RipwireMode,
        max_hops: args.max_hops as number | undefined,
      });
      return { ok: true, errorToken: null, data: res };
    }

    case "fi_substrate_health": {
      const report = await runtime.health.check({ deep_parity: Boolean(args.deep_parity) });
      return {
        ok: report.healthy,
        errorToken: report.healthy ? null : "FI_MCP_SUBSTRATE_DEGRADED",
        data: report,
      };
    }
  }
}

export const makeFiRuntimeLayer = (env: NodeJS.ProcessEnv = process.env): Layer.Layer<FiRuntimeService> =>
  Layer.effect(
    FiRuntimeService,
    Effect.gen(function* () {
      const paths = resolveFiMcpPaths(env);
      const store = new JobStore(paths.runsDbPath);
      const supervisor = new BrainJobSupervisor(paths, store);
      const health = new SubstrateHealthMonitor(paths, () => store.getLegacyMigrationWarning());
      const fastSemaphore = yield* Effect.makeSemaphore(MAX_CONCURRENT_FAST);
      // Full-lifetime audit concurrency (MAX_CONCURRENT_AUDITS=3) is enforced inside
      // BrainJobSupervisor.active around the detached child PGID lifetime (NOT released at wait_ms).
      const auditCapacity = MAX_CONCURRENT_AUDITS;

      const dispatchTool = (
        name: string,
        rawArgs: unknown,
      ): Effect.Effect<{ readonly ok: boolean; readonly json: string }> =>
        Effect.gen(function* () {
          const t0 = performance.now();
          let validated: { readonly tool: FiToolName; readonly args: Record<string, unknown> };
          try {
            validated = validateToolArgs(name, rawArgs);
          } catch (err) {
            const token = err instanceof FiMcpError ? err.token : "FI_MCP_INVALID_INPUT";
            const msg = err instanceof Error ? err.message : String(err);
            const finalized = finalizeEnvelope({
              artifactsDir: paths.artifactsDir,
              tool: name,
              ok: false,
              elapsedMs: performance.now() - t0,
              errorToken: token,
              data: { error: msg },
            });
            return { ok: false, json: finalized.json };
          }

          const isUnboundedControl =
            validated.tool === "fi_job_status" ||
            validated.tool === "fi_substrate_health" ||
            validated.tool === "fi_fasb_audit" ||
            validated.tool === "fi_fisb_audit";

          const requiredSubstrates = TOOL_REQUIRED_SUBSTRATES[validated.tool] ?? [];
          const runEffect = Effect.tryPromise({
            try: async () => {
              if (requiredSubstrates.length > 0) {
                const report = await health.check({ deep_parity: false });
                for (const sub of requiredSubstrates) {
                  const st = report.substrates[sub];
                  let failedPreflight = !st.ok || st.count <= 0;
                  if (sub === "fic" && validated.tool === "fi_fic_query") {
                    const corpus = String(validated.args["corpus"] ?? "all");
                    const counts = getCanonCounts(paths);
                    failedPreflight =
                      corpus === "jesl"
                        ? counts.jesl <= 0
                        : corpus === "mpse"
                          ? counts.mpse <= 0
                          : corpus === "conduit"
                            ? !counts.conduit_manifest_exists
                            : corpus === "fic"
                              ? counts.fic <= 0
                              : counts.total <= 0;
                  }
                  if (failedPreflight) {
                    const token =
                      sub === "sopk"
                        ? "FI_MCP_SYSTEMONE_UNAVAILABLE"
                        : sub === "acp"
                          ? "FI_MCP_ACP_UNAVAILABLE"
                          : sub === "fic"
                          ? "FI_MCP_AU_ZERO_RESULTS"
                          : sub === "fasb"
                            ? "FI_MCP_FASB_UNAVAILABLE"
                            : sub === "fisb"
                              ? "FI_MCP_FISB_UNAVAILABLE"
                              : sub === "ripwire"
                                ? "FI_MCP_RIPWIRE_UNAVAILABLE"
                                : sub === "fta"
                                  ? "FI_MCP_FTA_UNAVAILABLE"
                                  : sub === "fia"
                                    ? "FI_MCP_FIA_UNAVAILABLE"
                                    : sub === "rg"
                                      ? "FI_MCP_RG_UNAVAILABLE"
                                      : sub === "fac"
                                        ? "FI_MCP_FAC_UNAVAILABLE"
                                        : "FI_MCP_SUBSTRATE_DEGRADED";
                    throw new FiMcpError(
                      token,
                      `Substrate preflight failed for '${sub}' (cached=${String(report.cached)}): ${st.detail}`,
                      { substrate: sub, cached: report.cached, detail: st.detail },
                    );
                  }
                }
              }
              return await executeToolInner({ paths, supervisor, health }, validated.tool, validated.args);
            },
            catch: (err) => err,
          });

          const guarded =
            validated.tool === "fi_fasb_audit" || validated.tool === "fi_fisb_audit"
              ? supervisor.activeCount() >= auditCapacity
                ? Effect.fail(
                    new FiMcpError(
                      "FI_MCP_AUDIT_CAPACITY_REACHED",
                      `Max concurrent audits (${auditCapacity}) active; poll fi_job_status before launching another audit`,
                    ),
                  )
                : runEffect
              : isUnboundedControl
                ? runEffect
                : fastSemaphore.withPermits(1)(runEffect);

          const result = yield* guarded.pipe(
            Effect.match({
              onSuccess: (res) => res,
              onFailure: (err): FiToolResult => {
                if (err instanceof FiMcpError) {
                  return {
                    ok: false,
                    errorToken: err.token,
                    data: { error: err.message, details: err.details },
                  };
                }
                const message = err instanceof Error ? err.message : String(err);
                return {
                  ok: false,
                  errorToken: "FI_MCP_INTERNAL_ERROR",
                  data: { error: message },
                };
              },
            }),
          );

          const allowYamlRefs =
            validated.tool === "fi_rg_search" && Boolean(validated.args.flag_yaml);
          const finalized = finalizeEnvelope({
            artifactsDir: paths.artifactsDir,
            tool: validated.tool,
            ok: result.ok,
            elapsedMs: performance.now() - t0,
            errorToken: result.errorToken,
            data: result.data,
            artifactUris: result.artifactUris,
            allowYamlRefs,
          });
          return { ok: finalized.envelope.ok, json: finalized.json };
        });

      const shutdown = async (): Promise<void> => {
        await supervisor.shutdownAll();
        store.close();
      };

      return { paths, store, supervisor, health, dispatchTool, shutdown };
    }),
  );
