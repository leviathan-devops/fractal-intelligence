import { describe, expect, test } from "bun:test";
import { Effect } from "effect";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { PsychoStore } from "../src/db.ts";
import { PsychoscriptEngine, checkPsychoscript } from "../src/runtime.ts";
import { runEffectPsychoscript } from "../src/effect-bridge.ts";

function makeTempDb(): { dir: string; dbPath: string } {
  const dir = mkdtempSync(join(tmpdir(), "psycho-test-"));
  return { dir, dbPath: join(dir, "store.sqlite") };
}

describe("psychoscript-runtime", () => {
  test("1. Confined sandbox blocks ambient authority and sensitive paths", async () => {
    const { dir, dbPath } = makeTempDb();
    try {
      const engine = new PsychoscriptEngine(new PsychoStore(dbPath));
      const r1 = await engine.run({ code: `typeof process + ":" + typeof fetch + ":" + typeof setTimeout` });
      expect(r1.ok).toBe(true);
      expect(r1.value).toBe("undefined:undefined:undefined");

      const r1b = await engine.run({ code: `require("child_process")` });
      expect(r1b.ok).toBe(false);

      const r2 = await engine.run({ code: `await fs.read("$HOME/.ssh/id_ed25519")` });
      expect(r2.ok).toBe(false);
      expect(JSON.stringify(r2.error)).toContain("SECRET_PATH_BLOCKED");

      const r3 = await engine.run({ code: `await local.httpGet("https://example.com")` });
      expect(r3.ok).toBe(false);
      expect(JSON.stringify(r3.error)).toContain("NON_LOOPBACK_BLOCKED");

      engine.store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("2. Agent Code Mode batches fs + git + kv + sys + live tdai in 1 program", async () => {
    const { dir, dbPath } = makeTempDb();
    try {
      const engine = new PsychoscriptEngine(new PsychoStore(dbPath));
      const res = await engine.run({
        label: "agent-code-mode-batch",
        bindings: { repoDir: "$FRACTAL_HOME/packages/psychoscript-runtime" },
        code: `
          const files = await fs.glob(repoDir, "src/*.ts");
          const hits = await fs.grep(repoDir, "PsychoscriptEngine", { glob: "src/*.ts" });
          const health = await tdai.health();
          kv.set("last_scan_count", files.length);
          const stored = await kv.get("last_scan_count");
          const digest = sys.hash(files.join(","));
          return { fileCount: files.length, hitCount: hits.length, stored, hasDigest: digest.length === 64, tdaiChecked: health !== null };
        `,
      });
      expect(res.ok).toBe(true);
      const v = res.value as any;
      expect(v.fileCount).toBeGreaterThanOrEqual(4);
      expect(v.hitCount).toBeGreaterThanOrEqual(2);
      expect(v.stored).toBe(v.fileCount);
      expect(v.hasDigest).toBe(true);
      expect(v.tdaiChecked).toBe(true);
      engine.store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("3. Crash-resumable durable gate suspends to bytes in SQLite-WAL and resumes across real OS processes", async () => {
    const { dir, dbPath } = makeTempDb();
    try {
      const ROOT = join(import.meta.dir, "..");
      const code = `
        const prefix = "stage1";
        let score = 40;
        const approval = await gate.approve("Approve Phase 2", { score, prefix });
        score += approval.bonus;
        const ext = await gate.waitFor("colab_job", { target: "G4" });
        return { prefix, score, artifact: ext.url, approvedBy: approval.by };
      `;
      const runPhase = async (file: string, ...args: string[]) => {
        const proc = spawn("$HOME/.bun/bin/bun", [file, ...args], {
          cwd: ROOT,
          stdio: ["ignore", "pipe", "pipe"],
        });
        let out = "";
        proc.stdout.setEncoding("utf8");
        proc.stdout.on("data", (c: string) => { out += c; });
        const exitCode = await new Promise<number | null>((res) => proc.on("close", res));
        expect(exitCode).toBe(0);
        const line = out.split("\n").find((l) => l.startsWith("PHASE:"));
        expect(line).toBeTruthy();
        return JSON.parse((line as string).slice("PHASE:".length));
      };
      const imports =
        `import { PsychoscriptEngine } from "${ROOT}/src/runtime.ts";\n` +
        `import { PsychoStore } from "${ROOT}/src/db.ts";\n` +
        `const [dbPath, ...rest] = process.argv.slice(2);\n`;
      const writePhase = (name: string, body: string) => {
        const file = join(dir, name);
        writeFileSync(file, imports + body);
        return file;
      };

      // Process 1 (spawned bun): starts run, hits gate.approve -> suspends to SQLite-WAL
      const aFile = writePhase("phase-a.ts", `
const engine = new PsychoscriptEngine(new PsychoStore(dbPath));
const s = await engine.run({ code: ${JSON.stringify(code)}, label: "two-gate-durable" });
console.log("PHASE:" + JSON.stringify({ ok: s.ok, runId: s.runId, bytes: s.snapshotBytes, gateTitle: s.gate?.title }));
engine.store.close();
`);
      const a = await runPhase(aFile, dbPath);
      expect(a.ok).toBe("suspended");
      expect(Number(a.bytes)).toBeGreaterThan(100);
      expect(a.gateTitle).toBe("Approve Phase 2");

      // Process 2 (spawned bun): brand-new process loads snapshot bytes, resumes into gate 2
      const bFile = writePhase("phase-b.ts", `
const [runId, resolutionJson] = rest;
const engine = new PsychoscriptEngine(new PsychoStore(dbPath));
const s = await engine.resume({ runId, resolution: JSON.parse(resolutionJson) });
console.log("PHASE:" + JSON.stringify({ ok: s.ok, gateTitle: s.gate?.title }));
engine.store.close();
`);
      const b = await runPhase(bFile, dbPath, a.runId, JSON.stringify({ bonus: 2, by: "operator" }));
      expect(b.ok).toBe("suspended");
      expect(b.gateTitle).toBe("colab_job");

      // Process 3 (spawned bun): resumes gate 2 and completes with preserved local variables
      const cFile = writePhase("phase-c.ts", `
const [runId, resolutionJson] = rest;
const engine = new PsychoscriptEngine(new PsychoStore(dbPath));
const s = await engine.resume({ runId, resolution: JSON.parse(resolutionJson) });
console.log("PHASE:" + JSON.stringify({ ok: s.ok, value: s.value }));
engine.store.close();
`);
      const c = await runPhase(cFile, dbPath, a.runId, JSON.stringify({ url: "file:///tmp/out.mp4" }));
      expect(c.ok).toBe(true);
      expect(c.value).toEqual({
        prefix: "stage1",
        score: 42,
        artifact: "file:///tmp/out.mp4",
        approvedBy: "operator",
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);

  test("4. Effect-TS bridge runs cleanly via psychoscript/effect", async () => {
    const outcome = await Effect.runPromise(
      runEffectPsychoscript(`const x = effectHost.pure(21); return x * 2;`)
    );
    expect(outcome.ok).toBe(true);
    if (outcome.ok === true) {
      expect(outcome.value).toBe(42);
    }
  });

  test("5. psycho_check accepts TS type annotations, catches syntax errors, and warns on forbidden globals", () => {
    const tsOk = checkPsychoscript(`const x: number = 1; return x;`);
    expect(tsOk.ok).toBe(true);
    const bad = checkPsychoscript(`const x = = 1;`);
    expect(bad.ok).toBe(false);

    const warn = checkPsychoscript(`const f = () => fetch("https://x");`);
    expect(warn.ok).toBe(true);
    expect(warn.warnings.length).toBeGreaterThan(0);
  });

  test("6. Live MCP stdio server handles initialize, tools/list, psycho_run, and psycho_resume", async () => {
    const { dir, dbPath } = makeTempDb();
    try {
      const proc = spawn("$HOME/.bun/bin/bun", ["src/mcp-server.ts"], {
        cwd: "$FRACTAL_HOME/packages/psychoscript-runtime",
        env: { ...process.env, PSYCHOSCRIPT_DB_PATH: dbPath },
        stdio: ["pipe", "pipe", "pipe"],
      });

      const responses: any[] = [];
      let buf = "";
      proc.stdout.setEncoding("utf8");
      proc.stdout.on("data", (chunk: string) => {
        buf += chunk;
        let idx: number;
        while ((idx = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (line) responses.push(JSON.parse(line));
        }
      });

      const waitForId = async (id: number) => {
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
          const found = responses.find((r) => r.id === id);
          if (found) return found;
          await new Promise((r) => setTimeout(r, 25));
        }
        throw new Error(`Timed out waiting for MCP id=${id}`);
      };

      const send = (obj: unknown) => proc.stdin.write(JSON.stringify(obj) + "\n");

      send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } });
      const initRes = await waitForId(1);
      expect(initRes.result.serverInfo.name).toBe("psychoscript-runtime");

      send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
      const listRes = await waitForId(2);
      expect(listRes.result.tools.map((t: any) => t.name)).toContain("psycho_run");
      expect(listRes.result.tools.map((t: any) => t.name)).toContain("psycho_resume");

      send({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "psycho_run",
          arguments: { code: `const x = await gate.approve("MCP Gate"); return x * 10;` },
        },
      });
      const runRes = await waitForId(3);
      const runBody = JSON.parse(runRes.result.content[0].text);
      expect(runBody.ok).toBe("suspended");

      send({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: {
          name: "psycho_resume",
          arguments: { runId: runBody.runId, resolution: 7 },
        },
      });
      const resumeRes = await waitForId(4);
      const resumeBody = JSON.parse(resumeRes.result.content[0].text);
      expect(resumeBody.ok).toBe(true);
      expect(resumeBody.value).toBe(70);

      proc.kill("SIGTERM");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
