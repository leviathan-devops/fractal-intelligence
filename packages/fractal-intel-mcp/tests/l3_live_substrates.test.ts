import { describe, expect, test } from "bun:test";
import * as Crypto from "node:crypto";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { queryCanonReadOnly } from "../src/canon_reader";
import { FI_MCP_SCHEMA, resolveFiMcpPaths } from "../src/contracts";
import { runRgSearch, runRipwireBlast } from "../src/rg_ripwire_bridge";
import { SubstrateHealthMonitor } from "../src/substrate_health";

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

describe("L3 · Live host substrates (:8090, AU FIC>=12, FTA -Infinity, FIA Viterbi+Cauchy, rg SHA-256, ripwire callers>0)", () => {
  const repoRoot = Path.resolve(import.meta.dir, "..");
  const paths = resolveFiMcpPaths();
  const facRepo = "$FRACTAL_HOME/packages/fractal-architecture-core";
  const jeslRepo = "$FRACTAL_HOME/packages/jesl-v3-kernel";
  const fiaCoreRepo = "$FRACTAL_HOME/packages/fia-fta-core";
  const blueprintPath =
    "$FRACTAL_HOME/docs/FRACTAL_INTELLIGENCE_UNIFIED_MCP_CAD_BLUEPRINT_v1.md";

  test("fi_substrate_health passes all 12 live positive controls (>0) including deep golden_24 parity + afmc_v2 + fia_engine", async () => {
    const mon = new SubstrateHealthMonitor(paths);
    const rep = await mon.check({ deep_parity: true });
    expect(rep.healthy).toBe(true);
    expect(rep.failed_substrates).toEqual([]);
    expect(rep.substrates.sopk.count).toBeGreaterThan(0);
    expect(rep.substrates.fac.count).toBeGreaterThanOrEqual(12);
    expect(rep.substrates.fic.count).toBeGreaterThanOrEqual(200);
    expect(rep.substrates.acp.ok).toBe(true);
    expect(rep.substrates.fasb.ok).toBe(true);
    expect(rep.substrates.fisb.ok).toBe(true);
    expect(rep.substrates.fta.ok).toBe(true);
    expect(rep.substrates.fia.ok).toBe(true);
    expect(rep.substrates.rg.ok).toBe(true);
    expect(rep.substrates.ripwire.ok).toBe(true);
    expect(rep.substrates.afmc_v2.ok).toBe(true);
    expect(rep.substrates.afmc_v2.count).toBeGreaterThanOrEqual(18);
    expect(rep.substrates.fia_engine.ok).toBe(true);
    expect(rep.substrates.fia_engine.count).toBeGreaterThan(0);
  }, 30000);

  test("fi_fic_query reads Brain-2 AU FIC (>=12), JESL, MPSE, and conduit manifest strictly RO", () => {
    const fic = queryCanonReadOnly(paths, { corpus: "fic", limit: 24 });
    expect(fic.counts.fic).toBeGreaterThanOrEqual(12);
    expect(fic.counts.jesl).toBeGreaterThanOrEqual(100);
    expect(fic.counts.mpse).toBeGreaterThanOrEqual(100);

    const card = queryCanonReadOnly(paths, { corpus: "fic", card_id: "fic-ax-04" });
    expect(card.card_md?.length).toBeGreaterThan(500);

    const conduit = queryCanonReadOnly(paths, { corpus: "conduit" });
    expect(String(conduit.conduit_manifest?.schema ?? "")).toMatch(/^fic-v2(?:\.\d+)?-l1-manifest$/);

    // Verify AP-05: ZERO write APIs exist inside src/canon_reader.ts
    const src = Fs.readFileSync(Path.resolve(import.meta.dir, "../src/canon_reader.ts"), "utf8");
    expect(src).not.toMatch(/\b(writeFile|appendFile|unlink|rmSync|mkdirSync)\b/);
  });

  test("fi_rg_search quote_sha256 matches raw disk line bytes verbatim", async () => {
    const targetFile = Path.join(facRepo, "fac-ts/src/decision_matrix.ts");
    const res = await runRgSearch(paths, {
      pattern: "export function evaluateDecisionMatrix",
      path: targetFile,
      verify_sha256: true,
    });
    expect(res.matches.length).toBe(1);
    const m = res.matches[0]!;
    const diskLine = Fs.readFileSync(targetFile, "utf8").split(/\r?\n/)[m.line - 1]!;
    const expectedSha = Crypto.createHash("sha256").update(diskLine, "utf8").digest("hex");
    expect(m.quote_sha256).toBe(expectedSha);
  });

  test("fi_ripwire_blast returns real AST callers > 0 and H1/H2/H3 blast", async () => {
    const res = await runRipwireBlast(paths, {
      repo: facRepo,
      symbol: "evaluateDecisionMatrix",
      mode: "impact",
      max_hops: 3,
    });
    expect(res.callers.length).toBeGreaterThan(0);
    expect(res.impact.length).toBeGreaterThan(0);
    expect(res.blast.h1.length).toBeGreaterThan(0);
    expect(res.blast.total).toBeGreaterThan(0);
  });

  test("MCP stdio positive paths: fi_fac_eval, fi_fta_eval (ALLOW + veto), fi_fia_solve (all 5 ops), and fi_fasb_blast", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l3-det-"));
    const client = new LiveStdioMcpClient(tmp);
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      // fi_fac_eval: positive matrix (DecisionMatrix ALLOW), dag_blast, and mpse_validate
      const sharedTensor = {
        axes: ["SIG", "STR"],
        scales: ["s0", "s1"],
        cells: [
          { axis: "SIG", scale: "s0", value: 0.92, valid: true, source: "l3_t0" },
          { axis: "SIG", scale: "s1", value: 0.84, valid: true, source: "l3_t1" },
          { axis: "STR", scale: "s0", value: 0.88, valid: true, source: "l3_t2" },
          { axis: "STR", scale: "s1", value: 0.78, valid: true, source: "l3_t3" },
        ],
      };

      const facMatrix = await client.callTool("fi_fac_eval", {
        op: "matrix",
        payload: {
          proof_class: "RUNTIME_PROVEN",
          hard_vetoes: [],
          tensor: sharedTensor,
          semantic_score: 0.91,
        },
      });
      expect(facMatrix.envelope.schema).toBe(FI_MCP_SCHEMA);
      expect(facMatrix.envelope.ok).toBe(true);
      expect(facMatrix.envelope.error_token).toBeNull();
      expect(facMatrix.envelope.data.action).toBe("ALLOW");
      expect(facMatrix.envelope.data.codes).toEqual([]);
      const facMatrixScore = Number(facMatrix.envelope.data.score);
      expect(facMatrixScore).toBeGreaterThan(0.75);

      const facDag = await client.callTool("fi_fac_eval", {
        op: "dag_blast",
        payload: {
          nodes: ["a", "b", "c", "d"],
          edges: [
            ["a", "b"],
            ["b", "c"],
            ["c", "d"],
          ],
          seeds: ["a"],
          entrypoints: ["d"],
          max_hops: 3,
        },
      });
      expect(facDag.envelope.ok).toBe(true);
      expect(facDag.envelope.error_token).toBeNull();
      expect(facDag.envelope.data.topological_count).toBe(4);
      const dagBlast = facDag.envelope.data.blast as {
        h1: string[];
        h2: string[];
        h3: string[];
        totalImpacted: number;
      };
      expect(dagBlast.h1).toEqual(["b"]);
      expect(dagBlast.h2).toEqual(["c"]);
      expect(dagBlast.h3).toEqual(["d"]);
      expect(dagBlast.totalImpacted).toBe(3);

      const cardMeta = JSON.parse(
        Fs.readFileSync(Path.join(facRepo, "cards/FAC-AX-01-stratified-tensor-and-validmask.json"), "utf8"),
      ) as Record<string, unknown>;
      const cardMd = Fs.readFileSync(
        Path.join(facRepo, "cards/FAC-AX-01-stratified-tensor-and-validmask.md"),
        "utf8",
      );
      const facMpse = await client.callTool("fi_fac_eval", {
        op: "mpse_validate",
        payload: {
          md_text: cardMd,
          meta_json: cardMeta,
          filename: "FAC-AX-01-stratified-tensor-and-validmask.md",
        },
      });
      expect(facMpse.envelope.ok).toBe(true);
      expect(facMpse.envelope.error_token).toBeNull();
      expect(facMpse.envelope.data.mpse_errors).toEqual([]);
      expect(Number(facMpse.envelope.data.line_count)).toBeGreaterThanOrEqual(80);
      expect(Number(facMpse.envelope.data.equations_count)).toBeGreaterThanOrEqual(1);
      expect(Number(facMpse.envelope.data.schematic_max_width)).toBeLessThanOrEqual(76);

      // fi_fta_eval: negative HARD_DENY -Infinity veto + positive validate + positive fta-eval
      const ftaDeny = await client.callTool("fi_fta_eval", {
        op: "fta-eval",
        input_json: {
          proof_class: "EXERCISED_EMPTY",
          hard_vetoes: ["EXERCISED_EMPTY"],
          axes: ["SIG"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.9, valid: true, source: "t0" },
            { axis: "SIG", scale: "s1", value: 0.85, valid: true, source: "t1" },
          ],
        },
      });
      expect(ftaDeny.envelope.ok).toBe(false);
      expect(ftaDeny.envelope.error_token).toBe("FI_MCP_FTA_HARD_VETO");
      expect(ftaDeny.envelope.data.action).toBe("HARD_DENY");
      expect(ftaDeny.envelope.data.score).toBe("-Infinity");

      const mechGate = JSON.parse(
        Fs.readFileSync(Path.join(jeslRepo, "fixtures/mech-gate.json"), "utf8"),
      ) as Record<string, unknown>;
      const ftaValidate = await client.callTool("fi_fta_eval", {
        op: "validate",
        input_json: mechGate,
      });
      expect(ftaValidate.envelope.ok).toBe(true);
      expect(ftaValidate.envelope.error_token).toBeNull();
      expect(ftaValidate.envelope.data.action).toBe("ALLOW");
      expect(ftaValidate.envelope.data.proof_class).toBe("STATIC_VERIFIED");
      expect(ftaValidate.envelope.data.exit_code).toBe(0);

      const ftaAllow = await client.callTool("fi_fta_eval", {
        op: "fta-eval",
        input_json: {
          kind: "mpse",
          id: "l3-mpse-positive",
          expr: {
            _tag: "gte",
            left: { _tag: "var", name: "epoch_seal_cards" },
            right: { _tag: "literal", value: 5 },
          },
          expected: true,
          bindings: { epoch_seal_cards: 6 },
        },
      });
      expect(ftaAllow.envelope.ok).toBe(true);
      expect(ftaAllow.envelope.error_token).toBeNull();
      expect(ftaAllow.envelope.data.action).toBe("ALLOW");
      expect(ftaAllow.envelope.data.proof_class).toBe("RUNTIME_PROVEN");
      expect(ftaAllow.envelope.data.hard_vetoes).toEqual([]);
      expect(ftaAllow.envelope.data.score).toBe(1);
      expect(ftaAllow.envelope.data.exit_code).toBe(0);

      // fi_fia_solve: all 5 positive ops (viterbi-solve, cauchy-solve, tensor-check, matrix-eval, anti-lobotomy)
      const fiaVit = await client.callTool("fi_fia_solve", {
        op: "viterbi-solve",
        payload: {
          steps: [
            { step_id: "s0", states: ["UP", "DN"], emission: { UP: -0.1, DN: -1.8 } },
            { step_id: "s1", states: ["UP", "DN"], emission: { UP: -0.2, DN: -1.4 } },
          ],
          transitions: { "UP->UP": -0.05, "UP->DN": -1.5, "DN->UP": -0.8, "DN->DN": -0.2 },
        },
      });
      expect(fiaVit.envelope.ok).toBe(true);
      expect(fiaVit.envelope.error_token).toBeNull();
      const vitRes = fiaVit.envelope.data.result as { primary: { path: string[] }; margin: number };
      expect(vitRes.primary.path).toEqual(["UP", "UP"]);
      expect(vitRes.margin).toBeGreaterThan(0);

      const fiaCauchy = await client.callTool("fi_fia_solve", {
        op: "cauchy-solve",
        payload: {
          node_count: 3,
          anchors: [
            { node: 0, target: 10.0, weight: 8.0 },
            { node: 2, target: 14.0, weight: 8.0 },
          ],
          edges: [
            { i: 0, j: 1, delta: 2.0, weight: 5.0 },
            { i: 1, j: 2, delta: 2.0, weight: 5.0 },
          ],
        },
      });
      expect(fiaCauchy.envelope.ok).toBe(true);
      expect(fiaCauchy.envelope.error_token).toBeNull();
      const sol = (fiaCauchy.envelope.data.result as { solution: number[] }).solution;
      expect(sol.length).toBe(3);
      expect(Math.abs(sol[1]! - 12.0)).toBeLessThan(1e-3);

      const fiaTensor = await client.callTool("fi_fia_solve", {
        op: "tensor-check",
        payload: {
          axes: ["SIG", "STR"],
          scales: ["s0", "s1"],
          cells: [
            { axis: "SIG", scale: "s0", value: 0.92, valid: true, source: "l3_t0" },
            { axis: "SIG", scale: "s1", value: 0.74, valid: true, source: "l3_t1" },
            { axis: "STR", scale: "s0", value: 0.88, valid: true, source: "l3_t2" },
            { axis: "STR", scale: "s1", value: 0.65, valid: true, source: "l3_t3" },
          ],
          required_spread_axes: ["SIG", "STR"],
        },
      });
      expect(fiaTensor.envelope.ok).toBe(true);
      expect(fiaTensor.envelope.error_token).toBeNull();
      const tensorAxes = (fiaTensor.envelope.data.result as { axes: Array<{ axis: string; variance: number }> }).axes;
      expect(tensorAxes.length).toBe(2);
      for (const ax of tensorAxes) {
        expect(ax.variance).toBeGreaterThan(1e-6);
      }

      const fiaMatrix = await client.callTool("fi_fia_solve", {
        op: "matrix-eval",
        payload: {
          proof_class: "RUNTIME_PROVEN",
          hard_vetoes: [],
          tensor: sharedTensor,
          semantic_score: 0.91,
        },
      });
      expect(fiaMatrix.envelope.ok).toBe(true);
      expect(fiaMatrix.envelope.error_token).toBeNull();
      const fiaMatrixRes = fiaMatrix.envelope.data.result as { action: string; score: number; codes: string[] };
      expect(fiaMatrixRes.action).toBe("ALLOW");
      expect(fiaMatrixRes.codes).toEqual([]);
      expect(Math.abs(fiaMatrixRes.score - facMatrixScore)).toBeLessThanOrEqual(1e-9);

      const fiaAntiLob = await client.callTool("fi_fia_solve", {
        op: "anti-lobotomy",
        payload: {
          path: Path.join(fiaCoreRepo, "src/fia_fta_core/solvers.py"),
        },
      });
      expect(fiaAntiLob.envelope.ok).toBe(true);
      expect(fiaAntiLob.envelope.error_token).toBeNull();
      const antiLobRes = fiaAntiLob.envelope.data.result as {
        passed: boolean;
        finding_count: number;
        hard_vetoes: string[];
      };
      expect(antiLobRes.passed).toBe(true);
      expect(antiLobRes.finding_count).toBe(0);
      expect(antiLobRes.hard_vetoes).toEqual([]);

      // fi_fasb_blast: positive inspect (v10 FRACTAL_VERIFIED) + positive blast (v8 seedCount=4)
      const blastInspect = await client.callTool("fi_fasb_blast", {
        audit_dir: Path.join(repoRoot, "out/fasb_audit_v10"),
        mode: "inspect",
      });
      expect(blastInspect.envelope.ok).toBe(true);
      expect(blastInspect.envelope.error_token).toBeNull();
      expect(blastInspect.envelope.data.ok).toBe(true);
      expect((blastInspect.envelope.data.verdict as { status: string }).status).toBe("FRACTAL_VERIFIED");

      const blastProp = await client.callTool("fi_fasb_blast", {
        audit_dir: Path.join(repoRoot, "out/fasb_audit_v8"),
        mode: "blast",
      });
      expect(blastProp.envelope.ok).toBe(true);
      expect(blastProp.envelope.error_token).toBeNull();
      expect(blastProp.envelope.data.ok).toBe(true);
      expect(Number(blastProp.envelope.data.seedCount)).toBeGreaterThan(0);
      expect((blastProp.envelope.data.aggregate as { totalImpacted: number }).totalImpacted).toBeGreaterThan(0);

      expect(client.invalidStdoutLines).toEqual([]);
      expect(client.stderrBuf).toBe("");
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 60000);

  test("MCP stdio live Brain-4/:8090/ACP positive paths: fi_fisb_drift, fi_fisb_seal_check, fi_fisb_triage, fi_fasb_triage", async () => {
    const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fi-l3-live-"));
    // Frozen fasb-cli `posix_spawn('opencode', { cwd: targetDir })` requires a directory target (file yields ENOTDIR).
    const singleFileDir = Path.join(tmp, "contracts_only");
    const fasbTriageOut = Path.join(tmp, "fasb_triage_out");
    Fs.mkdirSync(singleFileDir, { recursive: true });
    Fs.copyFileSync(Path.join(repoRoot, "src/contracts.ts"), Path.join(singleFileDir, "contracts.ts"));

    const client = new LiveStdioMcpClient(tmp);
    try {
      const init = await client.request("initialize", { protocolVersion: "2024-11-05" });
      expect(init.result?.serverInfo?.name).toBe("fractal-intel-mcp");

      const groundedCandidate = JSON.stringify({
        decision_id: "l3-pos-grounding-01",
        scenario:
          "Verify live fractal-intel-mcp wrapper routes FAC/FTA/FIA deterministically without regex intent classification",
        reasoning:
          "Observed live golden_24 tri-parity <= 1e-9 across fac-ts, fac-effect, and fac-py and verified zero regex intent classifiers in contracts.ts and runtime_layers.ts against Brain-4 sealed laws.",
        outcome: "Keep deterministic @fac/core and :8090 SOPK routing intact for all 16 fi_* MCP tools.",
        invariant_expr: "golden24_max_diff <= 1e-9 and zero_regex_intent_classifiers == True",
        bound_symbols: ["runFacGolden24Parity", "resolveFiMcpPaths"],
        evidence_refs: [
          Path.join(repoRoot, "src/contracts.ts"),
          Path.join(repoRoot, "out/fasb_audit_v10/audit_receipt.json"),
        ],
      });

      const [drift, sealAllow, fisbTriage, fasbTriage] = await Promise.all([
        client.callTool(
          "fi_fisb_drift",
          { project: "fractal-intelligence-core", timeout_sec: 120 },
          130000,
        ),
        client.callTool(
          "fi_fisb_seal_check",
          { project: "fractal-intelligence-core", candidate_json: groundedCandidate, timeout_sec: 120 },
          130000,
        ),
        client.callTool(
          "fi_fisb_triage",
          { target: blueprintPath, timeout_sec: 300 },
          310000,
        ),
        client.callTool(
          "fi_fasb_triage",
          { target: singleFileDir, out: fasbTriageOut, timeout_sec: 240 },
          250000,
        ),
      ]);

      // fi_fisb_drift positive
      expect(drift.envelope.schema).toBe(FI_MCP_SCHEMA);
      expect(drift.envelope.ok).toBe(true);
      expect(drift.envelope.error_token).toBeNull();
      expect(drift.envelope.data.status).toBe("FIC_DRIFT_CLEAN");
      expect(Number(drift.envelope.data.arsumbrisCardsLoaded)).toBeGreaterThanOrEqual(12);
      expect(Number(drift.envelope.data.sealedDecisionsChecked)).toBeGreaterThanOrEqual(12);
      expect(drift.envelope.data.driftCount).toBe(0);

      // fi_fisb_seal_check positive ALLOW
      expect(sealAllow.envelope.ok).toBe(true);
      expect(sealAllow.envelope.error_token).toBeNull();
      expect(sealAllow.envelope.data.status).toBe("SEAL_GROUNDING_PASS");
      expect(sealAllow.envelope.data.blockedCount).toBe(0);
      const verdicts = sealAllow.envelope.data.verdicts as Array<{
        grounded: boolean;
        evidenceRefsExistingOnDisk: number;
      }>;
      expect(verdicts.length).toBe(1);
      expect(verdicts[0]!.grounded).toBe(true);
      expect(verdicts[0]!.evidenceRefsExistingOnDisk).toBe(2);

      // fi_fisb_triage positive on real CAD blueprint
      expect(fisbTriage.envelope.ok).toBe(true);
      expect(fisbTriage.envelope.error_token).toBeNull();
      expect(fisbTriage.envelope.data.schema).toBe("FisbTriageResult.v1");
      expect(fisbTriage.envelope.data.exitCode).toBe(0);
      expect(Number(fisbTriage.envelope.data.arsumbrisCardsLoaded)).toBeGreaterThanOrEqual(12);
      expect((fisbTriage.envelope.data.cards as unknown[]).length).toBeGreaterThan(0);

      // fi_fasb_triage positive on single-file directory holding src/contracts.ts
      expect(fasbTriage.envelope.ok).toBe(true);
      expect(fasbTriage.envelope.error_token).toBeNull();
      expect(fasbTriage.envelope.data.ok).toBe(true);
      expect(fasbTriage.envelope.data.status).toBe("CLEAN");
      expect(Number(fasbTriage.envelope.data.sopk8090Calls)).toBeGreaterThan(0);
      const fasbCounts = fasbTriage.envelope.data.counts as { total: number; RED_FLAG: number };
      expect(fasbCounts.total).toBeGreaterThan(0);
      expect(fasbCounts.RED_FLAG).toBe(0);
      expect((fasbTriage.envelope.data.cards as unknown[]).length).toBe(fasbCounts.total);

      expect(client.invalidStdoutLines).toEqual([]);
      expect(client.stderrBuf).toBe("");
    } finally {
      await client.close();
      Fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 360000);
});
