import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";

interface RpcResponse {
  readonly jsonrpc: string;
  readonly id: number | string | null;
  readonly result?: {
    readonly serverInfo?: { readonly name: string };
    readonly content?: ReadonlyArray<{ readonly type: string; readonly text: string }>;
    readonly isError?: boolean;
  };
  readonly error?: { readonly code: number; readonly message: string };
}

class LiveStdioMcpClient {
  private readonly proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
  private nextId = 1;
  private readonly pending = new Map<number, (resp: RpcResponse) => void>();
  readonly invalidStdoutLines: string[] = [];
  stderrBuf = "";
  private stdoutBuf = "";

  constructor(stateDir: string) {
    const serverPath = Path.resolve(import.meta.dir, "../src/mcp_server.ts");
    this.proc = Bun.spawn([process.execPath, "run", serverPath], {
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, FI_MCP_STATE_DIR: stateDir },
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

  request(method: string, params: Record<string, unknown> = {}, timeoutMs = 30000): Promise<RpcResponse> {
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

  async callTool(
    name: string,
    args: Record<string, unknown>,
    timeoutMs = 30000,
  ): Promise<{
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

  async close(): Promise<void> {
    this.proc.stdin.end();
    this.proc.kill("SIGTERM");
    await this.proc.exited;
  }
}

describe("L3b · Real sealed async audit jobs (fi_fasb_audit + fi_fisb_audit -> fractal_jobs.sqlite fi_jobs, AC-4)", () => {
  const blueprintPath =
    "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md";

  test("MCP stdio real sealed fi_fasb_audit + fi_fisb_audit persist live fi_jobs rows in fractal_jobs.sqlite (AC-4)", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l3-audits-"));
    const auditTarget = Path.join(tmp, "tiny_pkg");
    const specFile = Path.join(auditTarget, "SPEC.md");
    Fs.mkdirSync(auditTarget, { recursive: true });
    Fs.writeFileSync(
      Path.join(auditTarget, "math_add.ts"),
      [
        "/**",
        " * Pure deterministic addition helper for live fi_fasb_audit integration check.",
        " */",
        "export function addDeterministic(a: number, b: number): number {",
        "  if (!Number.isFinite(a) || !Number.isFinite(b)) {",
        "    throw new RangeError(\"FI_MATH_NON_FINITE_INPUT\");",
        "  }",
        "  return a + b;",
        "}",
        "",
      ].join("\n"),
      "utf8",
    );
    Fs.writeFileSync(
      specFile,
      [
        "# Tiny Math Package Spec",
        "",
        "Single pure module `math_add.ts` exporting `addDeterministic(a, b)`.",
        "",
        "## Invariants",
        "- Inputs `a` and `b` must be finite numbers; non-finite inputs throw `RangeError(\"FI_MATH_NON_FINITE_INPUT\")`.",
        "- No network, filesystem, shell, YAML, or swallowed errors.",
        "- Pure deterministic arithmetic returning `a + b`.",
        "",
      ].join("\n"),
      "utf8",
    );

    // Zero FI_MCP_FASB_BIN / FI_MCP_FISB_BIN overrides: invokes real sealed binaries.
    const client = new LiveStdioMcpClient(tmp);
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      const [fasbLaunch, fisbLaunch] = await Promise.all([
        client.callTool(
          "fi_fasb_audit",
          { target: auditTarget, spec: specFile, wait_ms: 500, timeout_sec: 300 },
          30000,
        ),
        client.callTool(
          "fi_fisb_audit",
          { target: blueprintPath, spec: blueprintPath, wait_ms: 500, timeout_sec: 300 },
          30000,
        ),
      ]);

      const fasbRunId = String(fasbLaunch.envelope.data.run_id ?? "");
      const fisbRunId = String(fisbLaunch.envelope.data.run_id ?? "");
      expect(fasbRunId).toStartWith("fi-fasb-");
      expect(fisbRunId).toStartWith("fi-fisb-");

      // While real sealed audits execute, fi_substrate_health must stay responsive (<500ms, AP-03 FI_MCP_LOOP_BLOCKED).
      const tHealth = performance.now();
      const healthDuringRun = await client.callTool("fi_substrate_health", {});
      const dtHealth = performance.now() - tHealth;
      expect(healthDuringRun.envelope.data.substrates).toBeDefined();
      if (dtHealth >= 500) {
        throw new Error(`FI_MCP_LOOP_BLOCKED: concurrent fi_substrate_health took ${dtHealth.toFixed(1)}ms (>= 500ms)`);
      }
      expect(dtHealth).toBeLessThan(500);

      const pollTerminal = async (runId: string) => {
        for (let i = 0; i < 150; i++) {
          const st = await client.callTool("fi_job_status", { run_id: runId, include_bugs: true });
          const job = st.envelope.data as {
            run_id: string;
            tool_name: string;
            status: string;
            verdict: string | null;
            exit_code: number | null;
            receipt_path: string | null;
            error_token: string | null;
            log_tail: string;
          };
          if (job.status !== "QUEUED" && job.status !== "RUNNING") {
            return { st, job };
          }
          await Bun.sleep(2000);
        }
        throw new Error(`Timed out polling fi_job_status for ${runId}`);
      };

      const [fasbDone, fisbDone] = await Promise.all([pollTerminal(fasbRunId), pollTerminal(fisbRunId)]);

      expect(fasbDone.job.status).toBe("DONE");
      expect(fasbDone.job.exit_code).toBe(0);
      expect(fasbDone.job.verdict).toBe("FRACTAL_VERIFIED");
      expect(fasbDone.job.receipt_path).toBeTruthy();
      expect(Fs.existsSync(fasbDone.job.receipt_path!)).toBe(true);
      const fasbReceipt = JSON.parse(Fs.readFileSync(fasbDone.job.receipt_path!, "utf8")) as {
        schema?: string;
        verdict?: { status?: string };
      };
      expect(fasbReceipt.schema).toBe("AuditRunReceipt.v1");
      expect(fasbReceipt.verdict?.status).toBe("FRACTAL_VERIFIED");

      expect(fisbDone.job.status).toBe("DONE");
      expect(fisbDone.job.exit_code).toBe(0);
      expect(fisbDone.job.verdict).toBe("FIC_ALIGNED");
      expect(fisbDone.job.receipt_path).toBeTruthy();
      expect(Fs.existsSync(fisbDone.job.receipt_path!)).toBe(true);
      const fisbReceipt = JSON.parse(Fs.readFileSync(fisbDone.job.receipt_path!, "utf8")) as {
        schema?: string;
        verdict?: { status?: string };
      };
      expect(fisbReceipt.schema).toBe("AuditRunReceipt.v1");
      expect(fisbReceipt.verdict?.status).toBe("FIC_ALIGNED");

      // Direct SQLite verification of persisted fi_jobs rows in fractal_jobs.sqlite (AC-4).
      const dbPath = Path.join(tmp, "fractal_jobs.sqlite");
      expect(Fs.existsSync(dbPath)).toBe(true);
      const db = new Database(dbPath, { readonly: true });
      try {
        const rows = db
          .query(
            "SELECT run_id, tool_name, status, verdict_status, exit_code, receipt_path FROM fi_jobs ORDER BY tool_name",
          )
          .all() as Array<{
          run_id: string;
          tool_name: string;
          status: string;
          verdict_status: string | null;
          exit_code: number | null;
          receipt_path: string | null;
        }>;
        expect(rows.length).toBe(2);
        const byTool = new Map(rows.map((r) => [r.tool_name, r]));
        expect(byTool.get("fi_fasb_audit")?.run_id).toBe(fasbRunId);
        expect(byTool.get("fi_fasb_audit")?.status).toBe("DONE");
        expect(byTool.get("fi_fasb_audit")?.verdict_status).toBe("FRACTAL_VERIFIED");
        expect(byTool.get("fi_fasb_audit")?.exit_code).toBe(0);
        expect(byTool.get("fi_fisb_audit")?.run_id).toBe(fisbRunId);
        expect(byTool.get("fi_fisb_audit")?.status).toBe("DONE");
        expect(byTool.get("fi_fisb_audit")?.verdict_status).toBe("FIC_ALIGNED");
        expect(byTool.get("fi_fisb_audit")?.exit_code).toBe(0);
      } finally {
        db.close();
      }

      expect(client.invalidStdoutLines).toEqual([]);
      expect(client.stderrBuf).toBe("");
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 360000);
});
