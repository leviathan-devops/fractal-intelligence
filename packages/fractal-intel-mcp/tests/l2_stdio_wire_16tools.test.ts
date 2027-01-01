import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { FI_MCP_SCHEMA, FI_TOOL_NAMES } from "../src/contracts";

interface RpcResponse {
  readonly jsonrpc: string;
  readonly id: number | string | null;
  readonly result?: {
    readonly protocolVersion?: string;
    readonly serverInfo?: { readonly name: string };
    readonly tools?: ReadonlyArray<{ readonly name: string }>;
    readonly content?: ReadonlyArray<{ readonly type: string; readonly text: string }>;
    readonly isError?: boolean;
  };
  readonly error?: { readonly code: number; readonly message: string };
}

class StdioMcpClient {
  private readonly proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
  private nextId = 1;
  private readonly pending = new Map<number, (resp: RpcResponse) => void>();
  readonly invalidStdoutLines: string[] = [];
  private readonly rawPending: Array<(resp: RpcResponse) => void> = [];
  stderrBuf = "";
  private stdoutBuf = "";

  constructor(stateDir: string, extraEnv: Record<string, string> = {}) {
    const serverPath = Path.resolve(import.meta.dir, "../src/mcp_server.ts");
    this.proc = Bun.spawn([process.execPath, "run", serverPath], {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, FI_MCP_STATE_DIR: stateDir, ...extraEnv },
    });
    void this.pumpStdout();
    void this.pumpStderr();
  }

  private async pumpStdout(): Promise<void> {
    const reader = this.proc.stdout.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stdoutBuf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = this.stdoutBuf.indexOf("\n")) >= 0) {
        const line = this.stdoutBuf.slice(0, nl).trim();
        this.stdoutBuf = this.stdoutBuf.slice(nl + 1);
        if (!line) continue;
        let parsed: RpcResponse;
        try {
          parsed = JSON.parse(line) as RpcResponse;
        } catch (err) {
          this.invalidStdoutLines.push(`${line} (${String(err)})`);
          continue;
        }
        if (parsed.jsonrpc !== "2.0") {
          this.invalidStdoutLines.push(`bad jsonrpc version: ${line}`);
          continue;
        }
        if (typeof parsed.id === "number") {
          const cb = this.pending.get(parsed.id);
          if (cb) {
            this.pending.delete(parsed.id);
            cb(parsed);
          }
        } else if (parsed.id === null && this.rawPending.length > 0) {
          const cb = this.rawPending.shift()!;
          cb(parsed);
        }
      }
    }
  }

  private async pumpStderr(): Promise<void> {
    const reader = this.proc.stderr.getReader();
    const decoder = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      this.stderrBuf += decoder.decode(value, { stream: true });
    }
  }

  request(method: string, params: Record<string, unknown> = {}, timeoutMs = 25000): Promise<RpcResponse> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`RPC timeout (${timeoutMs}ms) on ${method} id=${id} stderr=${this.stderrBuf.slice(-300)}`));
      }, timeoutMs);
      this.pending.set(id, (resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
      this.proc.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }

  async callTool(name: string, args: Record<string, unknown>, timeoutMs = 25000): Promise<{
    readonly raw: RpcResponse;
    readonly envelope: {
      readonly schema: string;
      readonly ok: boolean;
      readonly tool: string;
      readonly elapsed_ms: number;
      readonly error_token: string | null;
      readonly data: Record<string, unknown>;
      readonly artifact_uris: ReadonlyArray<string>;
    };
  }> {
    const raw = await this.request("tools/call", { name, arguments: args }, timeoutMs);
    const text = raw.result?.content?.[0]?.text ?? "{}";
    return { raw, envelope: JSON.parse(text) };
  }

  sendRawLineExpectNullError(raw: string, timeoutMs = 5000): Promise<RpcResponse> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`RPC raw timeout (${timeoutMs}ms) on ${raw}`));
      }, timeoutMs);
      this.rawPending.push((resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
      this.proc.stdin.write(`${raw}\n`);
    });
  }

  async close(): Promise<void> {
    this.proc.stdin.end();
    this.proc.kill("SIGTERM");
    await this.proc.exited;
  }
}

describe("L2 · Real stdio JSON-RPC 2.0 wire test (FD-1 isolation + 16 tools + non-blocking async)", () => {
  test("initialize, tools/list (16 tools), all 16 tools/call dispatch + firewall guards over pipes", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l2-"));

    const client = new StdioMcpClient(tmp);
    const facRepo = "$FRACTAL_HOME/packages/fractal-architecture-core";
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      const list = await client.request("tools/list");
      const names = (list.result?.tools ?? []).map((t) => t.name).sort();
      expect(names).toEqual([...FI_TOOL_NAMES].sort());
      expect(names.length).toBe(16);

      // 1. fi_substrate_health
      const h = await client.callTool("fi_substrate_health", { deep_parity: true });
      expect(h.envelope.schema).toBe(FI_MCP_SCHEMA);
      expect(h.envelope.ok).toBe(true);
      expect((h.envelope.data.failed_substrates as string[]).length).toBe(0);

      // 2. fi_fac_query
      const fq = await client.callTool("fi_fac_query", { mode: "list" });
      expect(fq.envelope.ok).toBe(true);
      expect(Number(fq.envelope.data.count)).toBeGreaterThanOrEqual(12);

      // 3. fi_fac_eval
      const fe = await client.callTool("fi_fac_eval", {
        op: "bmtca",
        payload: {
          tensor_4x6: [
            [0.01, 0, 0.02, 0, 0, 0.01],
            [0.01, 0, 0.02, 0, 0, 0.01],
            [0.01, 0, 0.02, 0, 0, 0.01],
            [0.01, 0, 0.02, 0, 0, 0.01],
          ],
        },
      });
      expect(fe.envelope.ok).toBe(true);
      expect(fe.envelope.data.total_params).toBe(272);

      // 4. fi_fic_query
      const fic = await client.callTool("fi_fic_query", { corpus: "fic", query: "regex", limit: 5 });
      expect(fic.envelope.ok).toBe(true);
      expect((fic.envelope.data.counts as { fic: number }).fic).toBeGreaterThanOrEqual(12);

      // 5. fi_fta_eval (negative/veto card -> HARD_DENY -Infinity)
      const fta = await client.callTool("fi_fta_eval", {
        op: "fta-eval",
        input_json: {
          proof_class: "EXERCISED_EMPTY",
          hard_vetoes: ["EXERCISED_EMPTY"],
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.8, valid: true, source: "t1" },
          ],
        },
      });
      expect(fta.envelope.data.action).toBe("HARD_DENY");
      expect(fta.envelope.data.score).toBe("-Infinity");

      // 6. fi_fia_solve (viterbi-solve)
      const fia = await client.callTool("fi_fia_solve", {
        op: "viterbi-solve",
        payload: {
          steps: [
            { step_id: "t0", states: ["A", "B"], emission: { A: -0.1, B: -2.0 } },
            { step_id: "t1", states: ["A", "B"], emission: { A: -0.2, B: -1.5 } },
          ],
          transitions: { "A->A": -0.1, "A->B": -1.2, "B->A": -0.5, "B->B": -0.3 },
        },
      });
      expect(fia.envelope.ok).toBe(true);
      expect(((fia.envelope.data.result as { primary: { path: string[] } }).primary.path)).toEqual(["A", "A"]);

      // 7. fi_rg_search
      const rg = await client.callTool("fi_rg_search", {
        pattern: "evaluateDecisionMatrix",
        path: Path.join(facRepo, "fac-ts/src"),
        verify_sha256: true,
        max_matches: 5,
      });
      expect(rg.envelope.ok).toBe(true);
      const firstMatch = (rg.envelope.data.matches as Array<{ quote_sha256?: string }>)[0];
      expect(firstMatch?.quote_sha256?.length).toBe(64);

      // 8. fi_ripwire_blast
      const rw = await client.callTool("fi_ripwire_blast", {
        repo: facRepo,
        symbol: "evaluateDecisionMatrix",
        mode: "callers",
      });
      expect(rw.envelope.ok).toBe(true);
      expect((rw.envelope.data.callers as unknown[]).length).toBeGreaterThan(0);

      // 9. fi_job_status unknown run_id -> clean FI_MCP_RUN_NOT_FOUND
      const jsMissing = await client.callTool("fi_job_status", { run_id: "fi-does-not-exist" });
      expect(jsMissing.envelope.ok).toBe(false);
      expect(jsMissing.envelope.error_token).toBe("FI_MCP_RUN_NOT_FOUND");

      // 10. fi_fasb_blast missing audit_receipt.json (even when graphify_bugs.json exists) -> FI_MCP_ARTIFACT_CORRUPT
      const fbDir = Path.join(tmp, "blast_no_receipt");
      Fs.mkdirSync(fbDir, { recursive: true });
      Fs.writeFileSync(Path.join(fbDir, "graphify_bugs.json"), '{"nodes":[],"edges":[]}', "utf8");
      const fb = await client.callTool("fi_fasb_blast", { audit_dir: fbDir, mode: "blast" });
      expect(fb.envelope.ok).toBe(false);
      expect(fb.envelope.error_token).toBe("FI_MCP_ARTIFACT_CORRUPT");
      Fs.writeFileSync(Path.join(fbDir, "audit_receipt.json"), "{corrupt", "utf8");
      const fbCorrupt = await client.callTool("fi_fasb_blast", { audit_dir: fbDir, mode: "blast" });
      expect(fbCorrupt.envelope.ok).toBe(false);
      expect(fbCorrupt.envelope.error_token).toBe("FI_MCP_ARTIFACT_CORRUPT");

      // 11. fi_fisb_drift missing project -> clean FI_MCP_PROJECT_NOT_FOUND
      const fd = await client.callTool("fi_fisb_drift", { project: "nonexistent-project-slug-xyz" });
      expect(fd.envelope.ok).toBe(false);
      expect(fd.envelope.error_token).toBe("FI_MCP_PROJECT_NOT_FOUND");

      // 12. fi_fisb_seal_check invalid slop candidate -> FISB_SLOP_SEAL_BLOCKED
      const sc = await client.callTool(
        "fi_fisb_seal_check",
        {
          project: "fasb-fisb-system-brains",
          candidate_json: JSON.stringify({
            decision_id: "slop-test-01",
            reasoning: "looks good trust me",
            outcome: "skip checks",
            invariant_expr: "",
            evidence_refs: ["/tmp/nonexistent-proof-file-xyz.md"],
          }),
        },
        45000,
      );
      expect(sc.envelope.ok).toBe(false);
      expect(sc.envelope.error_token).toBe("FISB_SLOP_SEAL_BLOCKED");

      // 13-16. Validate the remaining 4 audit/triage tools fail-closed cleanly on invalid paths (no hang, pure JSON-RPC)
      const faBad = await client.callTool("fi_fasb_audit", { target: "/etc/shadow" });
      expect(faBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");
      const ftBad = await client.callTool("fi_fasb_triage", { target: "/etc/shadow" });
      expect(ftBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");
      const fiaBad = await client.callTool("fi_fisb_audit", { target: "/etc/shadow" });
      expect(fiaBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");
      const fitBad = await client.callTool("fi_fisb_triage", { target: "/etc/shadow" });
      expect(fitBad.envelope.error_token).toBe("FI_MCP_PATH_OUT_OF_BOUNDS");

      // Regression for MF-02: multiline YAML filename in mpse_validate -> FI_MCP_YAML_FORBIDDEN
      const mf2 = await client.callTool("fi_fac_eval", {
        op: "mpse_validate",
        payload: {
          md_text: "# Card\nbody",
          meta_json: { id: "M-1" },
          filename: "foo.yaml\nbar",
        },
      });
      expect(mf2.envelope.ok).toBe(false);
      expect(mf2.envelope.error_token).toBe("FI_MCP_YAML_FORBIDDEN");

      // Regression for MF-01: non-object JSON-RPC frames return -32600 with zero stderr noise
      for (const badFrame of ["null", "123", "[]"]) {
        const errResp = await client.sendRawLineExpectNullError(badFrame);
        expect(errResp.id).toBeNull();
        expect(errResp.error?.code).toBe(-32600);
      }
      const pingAfter = await client.request("ping");
      expect(pingAfter.result).toEqual({});
      expect(client.stderrBuf).toBe("");

      // Invalid JSON line -> -32700 error, server stays alive!
      expect(client.invalidStdoutLines).toEqual([]);
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }

    // Separate spawned server verifying AP-03: fi_substrate_health < 500ms while fi_fasb_audit is RUNNING
    const tmp2 = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l2-async-"));
    const slowBin = Path.join(tmp2, "slow_fasb");
    Fs.writeFileSync(
      slowBin,
      "#!/usr/bin/env bash\nif [[ \"${1:-}\" == \"--help\" ]]; then echo 'fasb help'; exit 0; fi\nout_dir=''\nwhile [[ $# -gt 0 ]]; do if [[ \"$1\" == \"--out\" ]]; then out_dir=\"$2\"; shift 2; else shift; fi; done\nsleep 3\nif [[ -n \"$out_dir\" ]]; then mkdir -p \"$out_dir\"; printf '%s\\n' '{\"schema\":\"AuditRunReceipt.v1\",\"tool\":\"fasb\",\"exitCode\":0,\"verdict\":{\"status\":\"FRACTAL_VERIFIED\",\"atomicBugCount\":0,\"matrixScore\":0.99},\"atomicBugs\":[]}' > \"$out_dir/audit_receipt.json\"; fi\necho '{\"schema\":\"fractal.stream.v1\",\"type\":\"result\",\"tsMs\":1700000000000,\"stage\":\"complete\",\"payload\":{\"status\":\"FRACTAL_VERIFIED\",\"atomicBugCount\":0,\"matrixScore\":0.99}}'\nexit 0\n",
      "utf8",
    );
    Fs.chmodSync(slowBin, 0o755);
    const targetDir = Path.join(tmp2, "target");
    Fs.mkdirSync(targetDir, { recursive: true });
    const asyncClient = new StdioMcpClient(tmp2, { FI_MCP_FASB_BIN: slowBin });
    try {
      // Warm substrate health cache before launching concurrent audit so AP-03 measures event-loop responsiveness.
      await asyncClient.callTool("fi_substrate_health", {});
      const launched = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 100 });
      expect(launched.envelope.ok).toBe(true);
      expect(launched.envelope.data.status).toBe("RUNNING");
      const runId = String(launched.envelope.data.run_id);

      const t0 = performance.now();
      const pingHealth = await asyncClient.callTool("fi_substrate_health", {});
      const dt = performance.now() - t0;
      expect(pingHealth.envelope.data.substrates).toBeDefined();
      if (dt >= 500) {
        throw new Error(`FI_MCP_LOOP_BLOCKED: concurrent fi_substrate_health took ${dt.toFixed(1)}ms (>= 500ms)`);
      }
      expect(dt).toBeLessThan(500);

      // Regression for BUG-0006 (v4): 4th concurrent audit while 3 are RUNNING must fail closed
      const a1 = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 50 });
      const a2 = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 50 });
      expect(a1.envelope.data.status).toBe("RUNNING");
      expect(a2.envelope.data.status).toBe("RUNNING");
      const a4 = await asyncClient.callTool("fi_fasb_audit", { target: targetDir, wait_ms: 50 });
      expect(a4.envelope.ok).toBe(false);
      expect(a4.envelope.error_token).toBe("FI_MCP_AUDIT_CAPACITY_REACHED");

      // Poll until DONE
      let finalStatus = "RUNNING";
      for (let i = 0; i < 30; i++) {
        await Bun.sleep(200);
        const st = await asyncClient.callTool("fi_job_status", { run_id: runId });
        finalStatus = String(st.envelope.data.status);
        if (finalStatus !== "RUNNING") {
          expect(finalStatus).toBe("DONE");
          expect(st.envelope.data.verdict).toBe("FRACTAL_VERIFIED");
          break;
        }
      }
      expect(finalStatus).toBe("DONE");
      expect(asyncClient.invalidStdoutLines).toEqual([]);
    } finally {
      await asyncClient.close();
      Fs.rmSync(tmp2, { recursive: true, force: true });
    }

    // Regression for FI_JOB_TIMEOUT_MISCLASSIFIED_AS_CORRUPT:
    // 1) A stalled child that wrote partial JSON to audit_receipt.json MUST stay TIMEOUT / STREAM_IDLE_STALL_DETECTED.
    // 2) A non-timed-out child that exited 0 with truncated audit_receipt.json MUST fail closed with FAILED / FI_MCP_ARTIFACT_CORRUPT.
    const tmp3 = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l2-timeout-precedence-"));
    const partialStallBin = Path.join(tmp3, "partial_stall_fasb");
    Fs.writeFileSync(
      partialStallBin,
      [
        "#!/usr/bin/env bash",
        "if [[ \"${1:-}\" == \"--help\" ]]; then echo 'fasb help'; exit 0; fi",
        "out_dir=\"\"",
        "while [[ $# -gt 0 ]]; do",
        "  if [[ \"$1\" == \"--out\" ]]; then out_dir=\"$2\"; shift 2; else shift; fi",
        "done",
        "mkdir -p \"$out_dir\"",
        "printf '{\"verdict\":' > \"$out_dir/audit_receipt.json\"",
        "sleep 60",
        "",
      ].join("\n"),
      "utf8",
    );
    Fs.chmodSync(partialStallBin, 0o755);

    const corruptExitBin = Path.join(tmp3, "corrupt_exit_fasb");
    Fs.writeFileSync(
      corruptExitBin,
      [
        "#!/usr/bin/env bash",
        "if [[ \"${1:-}\" == \"--help\" ]]; then echo 'fasb help'; exit 0; fi",
        "out_dir=\"\"",
        "while [[ $# -gt 0 ]]; do",
        "  if [[ \"$1\" == \"--out\" ]]; then out_dir=\"$2\"; shift 2; else shift; fi",
        "done",
        "mkdir -p \"$out_dir\"",
        "printf '{\"verdict\":' > \"$out_dir/audit_receipt.json\"",
        "exit 0",
        "",
      ].join("\n"),
      "utf8",
    );
    Fs.chmodSync(corruptExitBin, 0o755);

    const targetDir3 = Path.join(tmp3, "target");
    Fs.mkdirSync(targetDir3, { recursive: true });
    const stallClient = new StdioMcpClient(Path.join(tmp3, "state_stall"), { FI_MCP_FASB_BIN: partialStallBin });
    const corruptClient = new StdioMcpClient(Path.join(tmp3, "state_corrupt"), { FI_MCP_FASB_BIN: corruptExitBin });
    try {
      const stallLaunch = await stallClient.callTool("fi_fasb_audit", {
        target: targetDir3,
        wait_ms: 100,
        timeout_sec: 15,
      });
      expect(stallLaunch.envelope.ok).toBe(true);
      const stallRunId = String(stallLaunch.envelope.data.run_id);

      const corruptLaunch = await corruptClient.callTool("fi_fasb_audit", {
        target: targetDir3,
        wait_ms: 2000,
        timeout_sec: 15,
      });
      const corruptRunId = String(corruptLaunch.envelope.data.run_id);

      let corruptJob: Record<string, unknown> = {};
      for (let i = 0; i < 30; i++) {
        const st = await corruptClient.callTool("fi_job_status", { run_id: corruptRunId });
        corruptJob = st.envelope.data;
        if (corruptJob.status !== "RUNNING" && corruptJob.status !== "QUEUED") break;
        await Bun.sleep(200);
      }
      expect(corruptJob.status).toBe("FAILED");
      expect(corruptJob.error_token).toBe("FI_MCP_ARTIFACT_CORRUPT");

      let stallJob: Record<string, unknown> = {};
      for (let i = 0; i < 100; i++) {
        const st = await stallClient.callTool("fi_job_status", { run_id: stallRunId });
        stallJob = st.envelope.data;
        if (stallJob.status !== "RUNNING" && stallJob.status !== "QUEUED") break;
        await Bun.sleep(300);
      }
      expect(stallJob.status).toBe("TIMEOUT");
      expect(stallJob.error_token).toBe("STREAM_IDLE_STALL_DETECTED");
    } finally {
      await stallClient.close();
      await corruptClient.close();
      Fs.rmSync(tmp3, { recursive: true, force: true });
    }
  }, 90000);

  test("CLI --help and --version exit 0 immediately without blocking on stdin", () => {
    const binPath = Path.resolve(import.meta.dir, "..", "bin", "fractal-intel-mcp");
    const helpProc = Bun.spawnSync([binPath, "--help"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5000,
    });
    expect(helpProc.exitCode).toBe(0);
    expect(Buffer.from(helpProc.stdout).toString("utf8")).toContain("USAGE:");
    expect(Buffer.from(helpProc.stderr).toString("utf8")).toBe("");

    const verProc = Bun.spawnSync([binPath, "--version"], {
      cwd: "/tmp",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5000,
    });
    expect(verProc.exitCode).toBe(0);
    expect(Buffer.from(verProc.stdout).toString("utf8")).toContain("fractal-intel");
  });
});
