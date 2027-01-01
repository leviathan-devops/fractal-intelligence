/**
 * tests/l1_sandbox_runtime.test.ts — 100% bwrap-safe (no /home dependencies), unfiltered runtime test suite.
 * Functionally invokes real code paths across ALL 12 src/*.ts modules (including JSON-RPC tools/call
 * dispatch through FiRuntimeService) inside isolated FATE Phase B bwrap containers with zero `-t` filters
 * and zero `typeof` placeholder assertions.
 */
import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { ManagedRuntime } from "effect";
import {
  FI_TOOL_NAMES,
  INLINE_PAYLOAD_CAP_BYTES,
  SQLITE_BUSY_TIMEOUT_MS,
  resolveFiMcpPaths,
} from "../src/contracts";
import { BrainJobSupervisor } from "../src/brain_job_supervisor";
import { getCanonCounts, queryCanonReadOnly } from "../src/canon_reader";
import {
  listFacCards,
  readFacArchetypesManifest,
  readFacCard,
  runFacEval,
  runFacQuery,
} from "../src/fac_sdk_bridge";
import { runFiaSolve, runFtaEval } from "../src/fta_fia_bridge";
import { JobStore } from "../src/job_store";
import { handleCliFlags, processJsonRpcLine } from "../src/mcp_server";
import { assertOutputClean, finalizeEnvelope, scanForYamlViolations } from "../src/output_firewall";
import { runRgSearch, runRipwireBlast } from "../src/rg_ripwire_bridge";
import { FiRuntimeService, makeFiRuntimeLayer } from "../src/runtime_layers";
import { SubstrateHealthMonitor } from "../src/substrate_health";
import { assertProjectSlug, assertSafePath, validateToolArgs } from "../src/tool_validator";

function seedSandboxFixtures(tmp: string): NodeJS.ProcessEnv {
  const auFicDir = Path.join(tmp, "au", "Fractal_Intelligence_Core", "axioms");
  const auJeslDir = Path.join(tmp, "au", "JESL");
  const auMpseDir = Path.join(tmp, "au", "MPSE");
  Fs.mkdirSync(auFicDir, { recursive: true });
  Fs.mkdirSync(auJeslDir, { recursive: true });
  Fs.mkdirSync(auMpseDir, { recursive: true });
  Fs.writeFileSync(
    Path.join(auFicDir, "fic-ax-01-parent-container.md"),
    "# FIC-AX-01 Parent Container\nPin parent anchors before leaf inpainting.\n",
    "utf8",
  );
  Fs.writeFileSync(
    Path.join(auJeslDir, "jesl-core.md"),
    "# JESL Core\nDeterministic RFC 8259 JSON execution.\n",
    "utf8",
  );
  Fs.writeFileSync(
    Path.join(auMpseDir, "mpse-core.md"),
    "# MPSE Core\nMathematical principle and structural equations.\n",
    "utf8",
  );

  const facCardsDir = Path.join(tmp, "fac", "cards");
  Fs.mkdirSync(facCardsDir, { recursive: true });
  Fs.writeFileSync(
    Path.join(facCardsDir, "FAC-AX-01-parent-container.json"),
    JSON.stringify({ id: "FAC-AX-01", name: "Parent Container", tldr: "Freeze parent before leaf" }),
    "utf8",
  );
  Fs.writeFileSync(
    Path.join(facCardsDir, "FAC-AX-01-parent-container.md"),
    "# FAC-AX-01\nFreeze parent before leaf.\n",
    "utf8",
  );

  const ficConduitDir = Path.join(tmp, "fic_rt", "conduits");
  Fs.mkdirSync(ficConduitDir, { recursive: true });
  Fs.writeFileSync(
    Path.join(ficConduitDir, "fic_l1_conduit_manifest.json"),
    JSON.stringify({ schema: "fic-v2.1-l1-manifest", total_anchored_count: 21 }),
    "utf8",
  );

  const probeFile = Path.join(tmp, "sample.ts");
  Fs.writeFileSync(probeFile, "export const SANDBOX_TOKEN = 42;\n", "utf8");

  return {
    ...process.env,
    FI_MCP_STATE_DIR: Path.join(tmp, "state"),
    FI_MCP_AU_DIR: Path.join(tmp, "au"),
    FI_MCP_FAC_ROOT: Path.join(tmp, "fac"),
    FI_MCP_FIC_RUNTIME_DIR: Path.join(tmp, "fic_rt"),
    FI_MCP_JESL_CLI: Path.join(tmp, "missing_jesl_cli.ts"),
    FI_MCP_FIA_CORE_SRC: Path.join(tmp, "missing_fia_core"),
    FI_MCP_RIPWIRE_BIN: Path.join(tmp, "missing_ripwire"),
    FI_MCP_SOPK_URL: "http://127.0.0.1:1",
  };
}

describe("L1 Sandbox Runtime (bwrap-safe, unfiltered, all 12 src modules)", () => {
  test("FAC eval/query, OutputFirewall YAML + 32KB spill, ToolValidator, CanonReader, and JobStore", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-sbx-l1-"));
    try {
      const env = seedSandboxFixtures(tmp);
      const paths = resolveFiMcpPaths(env);

      // 1. fac_sdk_bridge.ts: DecisionMatrix HARD_DENY -Infinity, FcpDag cycle, list/read/archetypes/query
      const deny = await runFacEval("matrix", {
        proof_class: "RUNTIME_PROVEN",
        hard_vetoes: ["EXERCISED_EMPTY"],
        semantic_score: 0.99,
        tensor: {
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
          ],
        },
      });
      expect(deny.ok).toBe(false);
      expect(deny.data.action).toBe("HARD_DENY");
      expect(deny.data.score).toBe("-Infinity");

      const cycle = await runFacEval("dag_blast", {
        nodes: ["a", "b"],
        edges: [
          ["a", "b"],
          ["b", "a"],
        ],
        seeds: ["a"],
      });
      expect(cycle.ok).toBe(false);
      expect(cycle.errorToken).toBe("FAC_DAG_CYCLE");

      const facList = listFacCards(paths);
      expect(facList.length).toBe(1);
      expect(facList[0]?.id).toBe("FAC-AX-01");
      const facRead = readFacCard(paths, "FAC-AX-01");
      expect(facRead.card_md).toContain("Freeze parent before leaf");
      const archetypes = readFacArchetypesManifest();
      expect(archetypes.archetype_count).toBeGreaterThan(0);
      const qList = await runFacQuery(paths, { mode: "list" });
      expect(qList.data.count).toBe(1);
      const qCard = await runFacQuery(paths, { mode: "card", id: "FAC-AX-01" });
      expect((qCard.data.card as any)?.id).toBe("FAC-AX-01");

      // 2. output_firewall.ts: YAML ban + assertOutputClean + 32KB spill
      expect(scanForYamlViolations({ path: "/tmp/bad.yaml" }).length).toBeGreaterThan(0);
      expect(scanForYamlViolations({ path: "/tmp/bad.jesl.md" }).length).toBeGreaterThan(0);
      expect(() => assertOutputClean({ path: "/tmp/bad.yml" })).toThrow();
      const big = finalizeEnvelope({
        tool: "fi_fac_query",
        ok: true,
        elapsedMs: 1.0,
        errorToken: null,
        data: { blob: "Z".repeat(INLINE_PAYLOAD_CAP_BYTES + 4096) },
        artifactsDir: paths.artifactsDir,
      });
      expect(big.envelope.ok).toBe(true);
      expect(Buffer.byteLength(big.json, "utf8")).toBeLessThanOrEqual(INLINE_PAYLOAD_CAP_BYTES);
      expect(big.spilledPath).not.toBeNull();

      // 3. tool_validator.ts: confinement, NUL byte, unknown args, slug validation
      expect(() => assertSafePath("/etc/shadow", "path", { mustExist: false })).toThrow();
      expect(() => assertSafePath("/tmp/x\0.json", "path", { mustExist: false })).toThrow();
      expect(() => validateToolArgs("fi_rg_search", { unknown_key: 1 })).toThrow();
      expect(assertProjectSlug("fractal-intel-mcp")).toBe("fractal-intel-mcp");
      expect(() => assertProjectSlug("../bad")).toThrow();

      // 4. canon_reader.ts: real read-only walk, counts, query, snippet extraction, and conduit manifest read
      const counts = getCanonCounts(paths);
      expect(counts.fic).toBe(1);
      expect(counts.jesl).toBe(1);
      expect(counts.mpse).toBe(1);
      expect(counts.total).toBe(3);
      expect(counts.conduit_manifest_exists).toBe(true);
      const canonHit = queryCanonReadOnly(paths, { corpus: "fic", query: "Parent" });
      expect(canonHit.matches.length).toBe(1);
      expect(canonHit.matches[0]?.title).toContain("FIC-AX-01");
      const conduitRes = queryCanonReadOnly(paths, { corpus: "conduit" });
      expect((conduitRes.conduit_manifest as any)?.total_anchored_count).toBe(21);

      // 5. job_store.ts & brain_job_supervisor.ts: full WAL job lifecycle + status queries
      const store = new JobStore(paths.runsDbPath);
      try {
        expect(store.getBusyTimeoutMs()).toBe(SQLITE_BUSY_TIMEOUT_MS);
        expect(store.getJournalMode().toLowerCase()).toBe("wal");
        const created = store.createJob({
          run_id: "fi-sbx-run-001",
          tool_name: "fi_fisb_audit",
          target_path: tmp,
          out_dir: Path.join(tmp, "out"),
          status: "RUNNING",
        });
        expect(created.status).toBe("RUNNING");
        store.appendEvent("fi-sbx-run-001", "STAGE1", "triage started");
        const updated = store.updateJob("fi-sbx-run-001", { status: "DONE", exit_code: 0, verdict_status: "FIC_ALIGNED" });
        expect(updated.status).toBe("DONE");
        expect(store.getJob("fi-sbx-run-001")?.verdict_status).toBe("FIC_ALIGNED");
        expect(store.listJobs(10).length).toBe(1);
        expect(store.getRecentEvents("fi-sbx-run-001", 10).length).toBe(1);

        const sup = new BrainJobSupervisor(paths, store);
        const st = sup.getJobStatus("fi-sbx-run-001", false);
        expect(st.job.status).toBe("DONE");
        expect(st.events.length).toBe(1);
        expect(() => sup.getJobStatus("fi-sbx-missing")).toThrow();
      } finally {
        store.close();
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("CLI flags, SubstrateHealthMonitor, Ripwire/FTA/FIA fail-closed paths, and JSON-RPC tools/call dispatch", async () => {
    const origWrite = process.stdout.write.bind(process.stdout);
    let helpBuf = "";
    (process.stdout as any).write = (c: string) => {
      helpBuf += String(c);
      return true;
    };
    try {
      expect(handleCliFlags(["--help"])).toBe(0);
      expect(helpBuf).toContain("USAGE:");
      expect(handleCliFlags(["--version"])).toBe(0);
      expect(handleCliFlags([])).toBeNull();
    } finally {
      process.stdout.write = origWrite;
    }

    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-sbx-rpc-"));
    try {
      const env = seedSandboxFixtures(tmp);
      const paths = resolveFiMcpPaths(env);
      const probeFile = Path.join(tmp, "sample.ts");

      // rg_ripwire_bridge.ts: positive rg search + fail-closed ripwire missing binary
      const rgRes = await runRgSearch(paths, { pattern: "SANDBOX_TOKEN", path: probeFile, verify_sha256: true });
      expect(rgRes.total_returned).toBe(1);
      await expect(runRipwireBlast(paths, { repo: tmp, symbol: "SANDBOX_TOKEN", mode: "find" })).rejects.toThrow();

      // fta_fia_bridge.ts: fail-closed when CLI / source unavailable inside sandbox
      await expect(runFtaEval(paths, "validate", { $schema: "trident-workflow-v1" })).rejects.toThrow();
      await expect(runFiaSolve(paths, "viterbi-solve", {})).rejects.toThrow();

      // substrate_health.ts: live check invocation returning structured substrate report
      const mon = new SubstrateHealthMonitor(paths);
      const health = await mon.check({ deep_parity: false });
      expect(Object.keys(health.substrates).length).toBe(12);

      // runtime_layers.ts + mcp_server.ts: real JSON-RPC tools/list, tools/call (success + fail-closed), and bad JSON
      // Seed full >=12-card FAC/FIC canon floor so strict uniform !st.ok substrate preflight passes without exemption.
      const rtAuFicDir = Path.join(tmp, "au", "Fractal_Intelligence_Core", "axioms");
      const rtFacCardsDir = Path.join(tmp, "fac", "cards");
      for (let i = 2; i <= 12; i++) {
        const nn = String(i).padStart(2, "0");
        Fs.writeFileSync(
          Path.join(rtAuFicDir, `fic-ax-${nn}-axiom.md`),
          `# FIC-AX-${nn} Axiom ${nn}\nCanonical invariant ${nn}.\n`,
          "utf8",
        );
        Fs.writeFileSync(
          Path.join(rtFacCardsDir, `FAC-AX-${nn}-axiom.json`),
          JSON.stringify({ id: `FAC-AX-${nn}`, name: `Axiom ${nn}`, tldr: `Canonical invariant ${nn}` }),
          "utf8",
        );
      }
      const managed = ManagedRuntime.make(makeFiRuntimeLayer(env));
      try {
        const rt = await managed.runPromise(FiRuntimeService);
        const dispatch = (name: string, args: unknown) => managed.runPromise(rt.dispatchTool(name, args));

        const listResp = await processJsonRpcLine(
          JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
          dispatch,
        );
        expect((listResp?.result as any)?.tools?.length).toBe(FI_TOOL_NAMES.length);

        const facCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 2,
            method: "tools/call",
            params: { name: "fi_fac_query", arguments: { mode: "list" } },
          }),
          dispatch,
        );
        const facText = String((facCall?.result as any)?.content?.[0]?.text ?? "");
        const facEnv = JSON.parse(facText);
        expect(facEnv.ok).toBe(true);
        expect(facEnv.data.count).toBe(12);

        const ficCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 3,
            method: "tools/call",
            params: { name: "fi_fic_query", arguments: { corpus: "fic", query: "Parent" } },
          }),
          dispatch,
        );
        const ficEnv = JSON.parse(String((ficCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(ficEnv.ok).toBe(true);
        expect(ficEnv.data.matches.length).toBe(1);

        const rgCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 4,
            method: "tools/call",
            params: { name: "fi_rg_search", arguments: { pattern: "SANDBOX_TOKEN", path: probeFile, verify_sha256: true } },
          }),
          dispatch,
        );
        const rgEnv = JSON.parse(String((rgCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(rgEnv.ok).toBe(true);
        expect(rgEnv.data.total_returned).toBe(1);

        const denyCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 5,
            method: "tools/call",
            params: { name: "fi_rg_search", arguments: { pattern: "root", path: "/etc/shadow" } },
          }),
          dispatch,
        );
        const denyEnv = JSON.parse(String((denyCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(denyEnv.ok).toBe(false);
        expect(denyEnv.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");

        const healthCall = await processJsonRpcLine(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 6,
            method: "tools/call",
            params: { name: "fi_substrate_health", arguments: { deep_parity: false } },
          }),
          dispatch,
        );
        const healthEnv = JSON.parse(String((healthCall?.result as any)?.content?.[0]?.text ?? ""));
        expect(healthEnv.tool).toBe("fi_substrate_health");

        const badJson = await processJsonRpcLine("{not-json", dispatch);
        expect((badJson?.error as any)?.code).toBe(-32700);
        await rt.shutdown();
      } finally {
        await managed.dispose();
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
