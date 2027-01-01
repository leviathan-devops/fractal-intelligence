import { describe, expect, test } from "bun:test";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { ManagedRuntime } from "effect";
import {
  FAC_PARITY_TOLERANCE,
  FI_TOOL_NAMES,
  INLINE_PAYLOAD_CAP_BYTES,
  SEAL_CHECK_TOOL_TIMEOUT_MS,
  SQLITE_BUSY_TIMEOUT_MS,
  TRIAGE_TOOL_TIMEOUT_MS,
  resolveFiMcpPaths,
} from "../src/contracts";
import { BrainJobSupervisor } from "../src/brain_job_supervisor";
import { runFacEval, runFacGolden24Parity } from "../src/fac_sdk_bridge";
import { runPipedCommand } from "../src/fta_fia_bridge";
import { queryCanonReadOnly } from "../src/canon_reader";
import { JobStore } from "../src/job_store";
import { processJsonRpcLine } from "../src/mcp_server";
import { finalizeEnvelope, scanForYamlViolations } from "../src/output_firewall";
import { runRgSearch, runRipwireBlast } from "../src/rg_ripwire_bridge";
import { FiRuntimeService, makeFiRuntimeLayer } from "../src/runtime_layers";
import { SubstrateHealthMonitor } from "../src/substrate_health";
import { assertSafePath, validateToolArgs } from "../src/tool_validator";

describe("L1 · @fac/core parity, OutputFirewall, ToolValidator, SQLite WAL burst", () => {
  test("FAC golden_24 parity <= 1e-9 across @fac/core and @fac/effect", async () => {
    const paths = resolveFiMcpPaths();
    const res = await runFacGolden24Parity(paths);
    expect(res.ok).toBe(true);
    expect(res.fixture_count).toBe(24);
    expect(res.parity_max_diff).toBeLessThanOrEqual(FAC_PARITY_TOLERANCE);
    expect(res.total_params).toBe(272);
  });

  test("in-process DecisionMatrix enforces HARD_DENY -Infinity and FcpDag detects cycles", async () => {
    const deny = await runFacEval("matrix", {
      proof_class: "EXERCISED_EMPTY",
      hard_vetoes: ["EXERCISED_EMPTY"],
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
      nodes: ["a", "b", "c"],
      edges: [
        ["a", "b"],
        ["b", "c"],
        ["c", "a"],
      ],
      seeds: ["a"],
    });
    expect(cycle.ok).toBe(false);
    expect(cycle.errorToken).toBe("FAC_DAG_CYCLE");

    await expect(
      runFacEval("bmtca", { tensor_4x6: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] }),
    ).rejects.toThrow("FI_MCP_TENSOR_INVALID");

    await expect(
      runFacEval("matrix", {
        proof_class: "RUNTIME_PROVEN",
        hard_vetoes: "EXERCISED_EMPTY",
        tensor: {
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
          ],
        },
      }),
    ).rejects.toThrow("FI_MCP_TENSOR_INVALID");
  });

  test("OutputFirewall blocks YAML paths, YAML frontmatter, .jesl.md, and spills >32768B", () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-fw-"));
    try {
      const yamlPathHits = scanForYamlViolations({ out: "/tmp/evil.yaml" });
      expect(yamlPathHits.length).toBeGreaterThan(0);

      const jeslMdBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { file: "/tmp/BUG-0001.jesl.md" },
      });
      expect(jeslMdBlocked.envelope.ok).toBe(false);
      expect(jeslMdBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      const fmBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { body: "---\ntype: slop\nid: x\n---\nhello" },
      });
      expect(fmBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      // Regression for MF-02: multiline, >=1024-char YAML paths, and artifactUris must all be rejected
      const multilineBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { filename: "foo.yaml\nbar" },
      });
      expect(multilineBlocked.envelope.ok).toBe(false);
      expect(multilineBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      const longYamlBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { filename: `${"a/".repeat(600)}bad.yml` },
      });
      expect(longYamlBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      const uriBlocked = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 1,
        errorToken: null,
        data: { ok: true },
        artifactUris: ["file:///tmp/sneaky.yaml"],
      });
      expect(uriBlocked.envelope.ok).toBe(false);
      expect(uriBlocked.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");
      expect(uriBlocked.envelope.artifact_uris).toEqual([]);

      // C1-F3 embedded YAML paths with punctuation, query params, and trailing prose must fail closed,
      // while bare extension prose ('.yaml/.yml') must not false-positive.
      for (const badStr of [
        "saved /tmp/out.yaml.",
        "file:///tmp/x.yaml?raw=1",
        "artifact: /tmp/x.yml (generated)",
      ]) {
        const hit = scanForYamlViolations({ note: badStr });
        expect(hit.length).toBeGreaterThan(0);
      }
      expect(scanForYamlViolations({ prose: "YAML_FORBIDDEN enforces zero .yaml/.yml writes" })).toEqual([]);

      const bigItems = Array.from({ length: 800 }, (_, i) => ({
        idx: i,
        text: `payload-row-${i}-${"x".repeat(60)}`,
      }));
      const spilled = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test",
        ok: true,
        elapsedMs: 2,
        errorToken: null,
        data: { items: bigItems },
      });
      expect(Buffer.byteLength(spilled.json, "utf8")).toBeLessThanOrEqual(INLINE_PAYLOAD_CAP_BYTES);
      expect(spilled.spilledPath).not.toBeNull();
      expect(Fs.existsSync(spilled.spilledPath!)).toBe(true);
      expect(spilled.envelope.artifact_uris[0]).toStartWith("file://");

      // Regression for BUG-0001 (v4): object with 1500 keys must STILL stay <= 32768B inline
      const manyKeys: Record<string, string> = {};
      for (let k = 0; k < 1500; k++) {
        manyKeys[`key_${k}`] = `val_${k}_${"y".repeat(40)}`;
      }
      const spilledMany = finalizeEnvelope({
        artifactsDir: tmp,
        tool: "fi_test_many_keys",
        ok: true,
        elapsedMs: 3,
        errorToken: null,
        data: manyKeys,
      });
      expect(Buffer.byteLength(spilledMany.json, "utf8")).toBeLessThanOrEqual(INLINE_PAYLOAD_CAP_BYTES);
      expect(spilledMany.spilledPath).not.toBeNull();

      // Regression for BUG-0002 (v4): empty selected corpus must throw FI_MCP_AU_ZERO_RESULTS
      const fakeAu = Path.join(tmp, "au");
      Fs.mkdirSync(Path.join(fakeAu, "Fractal_Intelligence_Core"), { recursive: true });
      Fs.writeFileSync(Path.join(fakeAu, "Fractal_Intelligence_Core", "fic-ax-01.md"), "# Test", "utf8");
      const fakePaths = resolveFiMcpPaths({ ...process.env, FI_MCP_AU_DIR: fakeAu });
      expect(() => queryCanonReadOnly(fakePaths, { corpus: "jesl" })).toThrow("FI_MCP_AU_ZERO_RESULTS");
      expect(() => queryCanonReadOnly(fakePaths, { corpus: "mpse" })).toThrow("FI_MCP_AU_ZERO_RESULTS");
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("ToolValidator rejects unknown args, YAML paths, and /etc/shadow escapes", () => {
    expect(() => validateToolArgs("fi_fac_query", { mode: "list", bogus: 1 })).toThrow("FI_MCP_INVALID_INPUT");
    expect(() => validateToolArgs("fi_unknown_tool", {})).toThrow("FI_MCP_UNKNOWN_TOOL");
    expect(() => assertSafePath("/etc/shadow", "target")).toThrow("FI_MCP_PATH_OUT_OF_BOUNDS");
    expect(() => assertSafePath("/tmp/bad.yaml", "out")).toThrow("FI_MCP_YAML_FORBIDDEN");
    expect(() => assertSafePath("/tmp/bad.jesl.md", "out")).toThrow("FI_MCP_YAML_FORBIDDEN");
  });

  test("SQLite WAL runs.sqlite passes busy_timeout=15000 and N=6 concurrent burst with 0 SQLITE_BUSY", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-wal-"));
    const dbPath = Path.join(tmp, "runs.sqlite");
    const store = new JobStore(dbPath);
    try {
      expect(store.getBusyTimeoutMs()).toBe(SQLITE_BUSY_TIMEOUT_MS);
      expect(store.getJournalMode()).toBe("wal");

      // Spawn N=6 concurrent Bun processes hammering the same WAL DB
      const workers = Array.from({ length: 6 }, (_, i) => {
        const script = `
          import { JobStore } from ${JSON.stringify(Path.resolve(import.meta.dir, "../src/job_store.ts"))};
          const s = new JobStore(${JSON.stringify(dbPath)});
          for (let j = 0; j < 15; j++) {
            const id = "w${i}-" + j;
            s.createJob({ run_id: id, tool_name: "fi_fasb_audit", target_path: "/tmp", out_dir: "/tmp/" + id, status: "RUNNING" });
            s.appendEvent(id, "TICK", "burst-" + j);
            s.updateJob(id, { status: "DONE", exit_code: 0, verdict_status: "FRACTAL_VERIFIED", atomic_bug_count: 0 });
          }
          s.close();
          process.stdout.write("OK");
        `;
        const proc = Bun.spawn([process.execPath, "-e", script], { stdout: "pipe", stderr: "pipe" });
        return Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
      });

      const results = await Promise.all(workers);
      for (const [stdout, stderr, code] of results) {
        expect(stderr).not.toContain("SQLITE_BUSY");
        expect(code).toBe(0);
        expect(stdout).toBe("OK");
      }
      expect(store.listJobs(200).length).toBe(90);
    } finally {
      store.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("in-process runtime covers mcp_server, runtime_layers, brain_job_supervisor, rg_ripwire_bridge, and substrate_health inside bwrap", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-inproc-"));
    const sampleFile = Path.join(tmp, "sample.ts");
    const sampleLine = "export const inProcMarker = 42;";
    Fs.writeFileSync(sampleFile, `${sampleLine}\n`, "utf8");
    const managed = ManagedRuntime.make(
      makeFiRuntimeLayer({
        ...process.env,
        FI_MCP_STATE_DIR: tmp,
        FI_MCP_FASB_BIN: Path.join(tmp, "missing_fasb"),
        FI_MCP_FISB_BIN: Path.join(tmp, "missing_fisb"),
        FI_MCP_RIPWIRE_BIN: Path.join(tmp, "missing_ripwire"),
      }),
    );
    const runtime = await managed.runPromise(FiRuntimeService);
    try {
      const dispatch = (name: string, args: unknown) =>
        managed.runPromise(runtime.dispatchTool(name, args));

      const initResp = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } }),
        dispatch,
      );
      expect((initResp?.result as { serverInfo?: { name?: string } })?.serverInfo?.name).toBe("fractal-intel-mcp");

      const listResp = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
        dispatch,
      );
      expect(((listResp?.result as { tools?: unknown[] })?.tools ?? []).length).toBe(FI_TOOL_NAMES.length);

      const pingResp = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 3, method: "ping" }),
        dispatch,
      );
      expect(pingResp?.result).toEqual({});

      const unknownMethod = await processJsonRpcLine(
        JSON.stringify({ jsonrpc: "2.0", id: 4, method: "nope/missing" }),
        dispatch,
      );
      expect((unknownMethod?.error as { code?: number })?.code).toBe(-32601);

      const badJson = await processJsonRpcLine("{bad json", dispatch);
      expect((badJson?.error as { code?: number })?.code).toBe(-32700);

      const badFrame = await processJsonRpcLine("[]", dispatch);
      expect((badFrame?.error as { code?: number })?.code).toBe(-32600);

      const blank = await processJsonRpcLine("   ", dispatch);
      expect(blank).toBeNull();

      const facResp = await processJsonRpcLine(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 5,
          method: "tools/call",
          params: {
            name: "fi_fac_eval",
            arguments: {
              op: "bmtca",
              payload: {
                tensor_4x6: [
                  [0.01, 0, 0.02, 0, 0, 0.01],
                  [0.01, 0, 0.02, 0, 0, 0.01],
                  [0.01, 0, 0.02, 0, 0, 0.01],
                  [0.01, 0, 0.02, 0, 0, 0.01],
                ],
              },
            },
          },
        }),
        dispatch,
      );
      const facEnvelope = JSON.parse(
        String((facResp?.result as { content?: Array<{ text: string }> })?.content?.[0]?.text ?? "{}"),
      ) as { ok: boolean; data: { total_params: number } };
      expect(facEnvelope.ok).toBe(true);
      expect(facEnvelope.data.total_params).toBe(272);

      // Direct rg_ripwire_bridge exercise (in-sandbox /tmp file + missing ripwire fail-closed)
      const rgRes = await runRgSearch(runtime.paths, {
        pattern: "inProcMarker",
        path: sampleFile,
        verify_sha256: true,
      });
      expect(rgRes.matches.length).toBe(1);
      expect(rgRes.matches[0]!.quote_sha256).toBe(
        Crypto.createHash("sha256").update(sampleLine, "utf8").digest("hex"),
      );
      await expect(
        runRipwireBlast(runtime.paths, { repo: tmp, symbol: "inProcMarker", mode: "callers" }),
      ).rejects.toThrow("FI_MCP_RIPWIRE_UNAVAILABLE");

      // Direct brain_job_supervisor exercise (activeCount, missing run_id, missing sealed binary)
      const sup = new BrainJobSupervisor(runtime.paths, runtime.store);
      expect(sup.activeCount()).toBe(0);
      expect(() => sup.getJobStatus("fi-missing-inproc")).toThrow("FI_MCP_RUN_NOT_FOUND");
      await expect(
        sup.launchAudit({ tool: "fi_fasb_audit", target: tmp, wait_ms: 0 }),
      ).rejects.toThrow("FI_MCP_FASB_UNAVAILABLE");
      await sup.shutdownAll();

      // Direct substrate_health exercise (first uncached, second cached)
      const mon = new SubstrateHealthMonitor(runtime.paths);
      const r1 = await mon.check();
      const r2 = await mon.check();
      expect(Object.keys(r1.substrates).length).toBe(12);
      expect(r1.cached).toBe(false);
      expect(r2.cached).toBe(true);
      expect(r1.substrates.rg.ok).toBe(true);
      expect(r1.substrates.fasb.ok).toBe(false);
    } finally {
      await runtime.shutdown();
      await managed.dispose();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 30000);

  test("triage/seal timeout constants match schema defaults and fi_fasb_blast inspect succeeds on SHIP_BLOCKED audit", async () => {
    expect(TRIAGE_TOOL_TIMEOUT_MS).toBe(180000);
    expect(SEAL_CHECK_TOOL_TIMEOUT_MS).toBe(120000);

    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l1-blocked-inspect-"));
    const blockedAuditDir = Path.join(tmp, "blocked_audit");
    Fs.mkdirSync(blockedAuditDir, { recursive: true });
    Fs.writeFileSync(
      Path.join(blockedAuditDir, "audit_receipt.json"),
      JSON.stringify({
        schema: "AuditRunReceipt.v1",
        tool: "fasb",
        target: tmp,
        exitCode: 2,
        verdict: {
          status: "SHIP_BLOCKED",
          atomicBugCount: 1,
          matrixScore: "-Infinity",
          hardVetoes: ["ARCH_BRITTLE_DESIGN_VETO"],
        },
        atomicBugs: [
          {
            bugId: "BUG-0001",
            slug: "sync-sleep-or-busy-poll",
            severity: "CRITICAL",
            category: "ARCH_BRITTLE_DESIGN_VETO",
            filePath: "src/fixture.ts",
            lineStart: 1,
          },
        ],
      }),
      "utf8",
    );
    Fs.writeFileSync(
      Path.join(blockedAuditDir, "graphify_bugs.json"),
      JSON.stringify({
        nodes: [{ id: "node:src/fixture.ts::stall", file: "src/fixture.ts" }],
        edges: [],
        bugs: [{ bugId: "BUG-0001", nodeId: "node:src/fixture.ts::stall" }],
        cycles: [],
      }),
      "utf8",
    );
    try {
      const paths = resolveFiMcpPaths({ ...process.env, FI_MCP_STATE_DIR: tmp });
      const store = new JobStore(paths.runsDbPath);
      const sup = new BrainJobSupervisor(paths, store);
      try {
        const inspected = await sup.runFasbBlast({ audit_dir: blockedAuditDir, mode: "inspect" });
        expect(inspected.ok).toBe(true);
        expect(inspected.errorToken).toBeNull();
        expect((inspected.data.verdict as { status?: string })?.status).toBe("SHIP_BLOCKED");
        expect(Array.isArray(inspected.data.bugs) && inspected.data.bugs.length).toBeGreaterThan(0);
      } finally {
        await sup.shutdownAll();
        store.close();
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 20000);

  test("JobStore automatically migrates legacy runs.sqlite rows into fractal_jobs.sqlite on first boot", () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l1-legacy-mig-"));
    try {
      const legacyPath = Path.join(tmp, "runs.sqlite");
      const legacyStore = new JobStore(legacyPath);
      try {
        legacyStore.createJob({
          run_id: "fi-fasb-legacy-0001",
          tool_name: "fi_fasb_audit",
          target_path: "/tmp/legacy_target",
          out_dir: "/tmp/legacy_out",
          status: "QUEUED",
        });
        legacyStore.updateJob("fi-fasb-legacy-0001", {
          status: "DONE",
          exit_code: 0,
          verdict_status: "FRACTAL_VERIFIED",
          atomic_bug_count: 0,
          matrix_score: "0.95",
          receipt_path: "/tmp/legacy_out/audit_receipt.json",
        });
        legacyStore.appendEvent("fi-fasb-legacy-0001", "done", "legacy completed");
      } finally {
        legacyStore.close();
      }

      const canonicalPath = Path.join(tmp, "fractal_jobs.sqlite");
      const canonicalStore = new JobStore(canonicalPath);
      try {
        const migrated = canonicalStore.getJob("fi-fasb-legacy-0001");
        expect(migrated).not.toBeNull();
        expect(migrated!.status).toBe("DONE");
        expect(migrated!.verdict_status).toBe("FRACTAL_VERIFIED");
        const events = canonicalStore.getRecentEvents("fi-fasb-legacy-0001");
        expect(events.length).toBe(1);
        expect(events[0]!.message).toBe("legacy completed");
      } finally {
        canonicalStore.close();
      }
    } finally {
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("runPipedCommand fails closed with FTA_BRIDGE_STREAM_OVERFLOW on cumulative >1 MiB multi-line stdout", async () => {
    const res = await runPipedCommand(
      [
        process.execPath,
        "-e",
        "const chunk = 'x'.repeat(1023) + '\\n'; for (let i = 0; i < 1200; i++) process.stdout.write(chunk);",
      ],
      { idleMs: 10_000 },
    );
    expect(res.stdoutTruncated).toBe(true);
    expect(res.errorCode).toBe("FTA_BRIDGE_STREAM_OVERFLOW");
    expect(res.exitCode).toBe(-1);
  });
});
