/**
 * acp_warm_broker_daemon.ts — Out-of-process Persistent Warm ACP Broker Daemon Entrypoint.
 *
 * Spawned detached by `WarmBrokerClient.ensureBrokerRunning()` (or started manually).
 * Shares live warm `opencode acp` sessions across independent CLI invocations over
 * an NDJSON Unix domain socket and parks idle OS procs cleanly after `idleTtlMs`.
 */

import {
  GLOBAL_MAX_ACP_SLOTS,
  WARM_BROKER_IDLE_TTL_MS,
  startWarmBrokerDaemon,
} from "./acp_warm_broker";

function parseFlag(args: ReadonlyArray<string>, name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx < 0 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const sockPath = parseFlag(args, "--sock") || process.env.FRACTAL_ACP_BROKER_SOCK;
  const registryDbPath = parseFlag(args, "--registry") || process.env.FRACTAL_AGENT_REGISTRY_DB;
  const opencodeDbPath = parseFlag(args, "--opencode-db") || process.env.FRACTAL_OPENCODE_DB;
  const idleTtlMs = parsePositiveInt(
    parseFlag(args, "--idle-ttl-ms") || process.env.FRACTAL_ACP_BROKER_IDLE_TTL_MS,
    WARM_BROKER_IDLE_TTL_MS,
  );
  const maxGlobalSlots = parsePositiveInt(
    parseFlag(args, "--max-slots") || process.env.FRACTAL_ACP_MAX_SLOTS,
    GLOBAL_MAX_ACP_SLOTS,
  );

  const handle = await startWarmBrokerDaemon({
    sockPath,
    registryDbPath,
    opencodeDbPath,
    idleTtlMs,
    maxGlobalSlots,
    onShutdown: () => {
      process.exit(0);
    },
  });

  process.stderr.write(
    `[acp_warm_broker_daemon] listening pid=${handle.pid} sock=${handle.sockPath} registry=${handle.registryDbPath} maxSlots=${maxGlobalSlots} idleTtlMs=${idleTtlMs}\n`,
  );

  const onSignal = (sig: string): void => {
    process.stderr.write(`[acp_warm_broker_daemon] received ${sig}, parking warm sessions\n`);
    void handle.shutdown().finally(() => {
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => onSignal("SIGTERM"));
  process.on("SIGINT", () => onSignal("SIGINT"));
}

main().catch((err) => {
  process.stderr.write(
    `[acp_warm_broker_daemon] FATAL: ${err instanceof Error ? err.message : String(err)}\n`,
  );
  process.exit(1);
});
