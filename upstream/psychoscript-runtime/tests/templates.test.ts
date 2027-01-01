/**
 * templates.test.ts — the compiled workflow templates, proven live.
 *
 * Each template in ../programs/ is executed through the real engine against
 * real fixtures (git-init repos, log files, a live loopback health endpoint,
 * and the durable gate suspend→resume lifecycle across engine instances).
 * This file is the permanent form of the one-off battery run during the
 * codemode overhaul (W2): if a template regresses, this suite goes red.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PsychoStore } from "../src/db.ts";
import { PsychoscriptEngine } from "../src/runtime.ts";

const prog = (name: string) => readFileSync(join(import.meta.dir, "..", "programs", name), "utf8");

describe("compiled workflow templates", () => {
  let root: string;
  let engine: PsychoscriptEngine;
  let sweepRoot: string;
  let logDir: string;
  let targetDir: string;
  let specPath: string;

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), "psycho-templates-"));
    engine = new PsychoscriptEngine(new PsychoStore(join(root, "store.sqlite")));

    sweepRoot = join(root, "repos");
    mkdirSync(join(sweepRoot, "r1"), { recursive: true });
    mkdirSync(join(sweepRoot, "r2"), { recursive: true });
    mkdirSync(join(sweepRoot, "r3"), { recursive: true });
    execSync("git init -q", { cwd: join(sweepRoot, "r1") });
    execSync("git init -q", { cwd: join(sweepRoot, "r3") });
    writeFileSync(join(sweepRoot, "r3", "dirty.txt"), "untracked\n");

    logDir = join(root, "logs");
    mkdirSync(logDir, { recursive: true });
    writeFileSync(join(logDir, "a.log"), "INFO boot\nERROR one\nWARN x\nERROR two\nERROR three\n");
    writeFileSync(join(logDir, "b.log"), "INFO clean\n");

    targetDir = join(root, "target");
    mkdirSync(join(targetDir, "src"), { recursive: true });
    writeFileSync(join(targetDir, "src", "x.ts"), "// TODO: first\n// FIXME: second\nconst ok = 1;\n");
    specPath = join(root, "SPEC.md");
    writeFileSync(specPath, "# Audit spec\nCheck the tree for TODO markers.\n");
  });

  afterAll(() => {
    engine.store.close();
    rmSync(root, { recursive: true, force: true });
  });

  test("repo-sweep censuses git repos and survives unborn HEAD", async () => {
    const res = await engine.run({
      code: prog("repo-sweep.js"),
      bindings: { reposRoot: sweepRoot },
      label: "tpl-test-sweep",
    });
    if (res.ok !== true) throw new Error(`repo-sweep failed: ${JSON.stringify(res.error)}`);
    // Boundary: engine returns Json; this test owns the expected shape.
    const v = res.value as { checked: number; dirty: Array<{ repo: string }> };
    expect(v.checked).toBe(2);
    expect(v.dirty.map((d) => d.repo)).toEqual(["r3"]);
  }, 60000);

  test("service-health separates live loopback from dead port", async () => {
    const res = await engine.run({
      code: prog("service-health.js"),
      bindings: {
        endpoints: [
          { name: "tdai", url: "http://127.0.0.1:8420/health" },
          { name: "dead", url: "http://127.0.0.1:59999/health" },
        ],
      },
      label: "tpl-test-health",
    });
    if (res.ok !== true) throw new Error(`service-health failed: ${JSON.stringify(res.error)}`);
    const v = res.value as { up: number; down: string[] };
    expect(v.up).toBe(1);
    expect(v.down).toContain("dead");
  }, 60000);

  test("log-mine counts pattern hits with bounded samples", async () => {
    const res = await engine.run({
      code: prog("log-mine.js"),
      bindings: { logDir, pattern: "ERROR", glob: "*.log", maxMatches: 200 },
      label: "tpl-test-logmine",
    });
    if (res.ok !== true) throw new Error(`log-mine failed: ${JSON.stringify(res.error)}`);
    const v = res.value as { total: number; samples: Array<{ file: string }> };
    expect(v.total).toBe(3);
    expect(v.samples.every((s) => s.file === "a.log")).toBe(true);
  }, 60000);

  test("aether-audit-gate suspends, approves, publishes + kv record", async () => {
    const bindings = { targetDir, specPath, pattern: "TODO|FIXME|XXX|HACK" };
    const r1 = await engine.run({ code: prog("aether-audit-gate.js"), bindings, label: "tpl-test-aether-ok" });
    if (r1.ok !== "suspended" || !("runId" in r1) || typeof r1.runId !== "string")
      throw new Error(`expected suspended run with runId, got ${JSON.stringify(r1).slice(0, 200)}`);
    const runId = r1.runId;
    const r2 = await engine.resume({ runId, resolution: { ok: true, note: "ship it" } });
    if (r2.ok !== true) throw new Error(`approve resume failed: ${JSON.stringify(r2.error)}`);
    const v = r2.value as { status: string; candidates: number };
    expect(v.status).toBe("published");
    expect(v.candidates).toBe(2);
    const rec = engine.store.kvGet("aether:last-audit") as { candidates?: number } | null;
    expect(rec?.candidates).toBe(2);
  }, 60000);

  test("aether-audit-gate reject path returns rejected (caught GATE_REJECTED)", async () => {
    const bindings = { targetDir, specPath, pattern: "TODO|FIXME|XXX|HACK" };
    const r1 = await engine.run({ code: prog("aether-audit-gate.js"), bindings, label: "tpl-test-aether-no" });
    if (r1.ok !== "suspended" || !("runId" in r1) || typeof r1.runId !== "string")
      throw new Error(`expected suspended run with runId, got ${JSON.stringify(r1).slice(0, 200)}`);
    const runId = r1.runId;
    const r2 = await engine.resume({ runId, rejectReason: "not this round" });
    if (r2.ok !== true) throw new Error(`reject resume failed: ${JSON.stringify(r2.error)}`);
    const v = r2.value as { status: string };
    expect(v.status).toBe("rejected");
  }, 60000);

  test("fta-runtime-proof-gate HARD_DENYs quarantined afmc_bench_v3.py without suspending", async () => {
    const quarantinedBench = join(
      process.env.HOME || "",
      "JARVIS_WORKSPACE/Antigravity/_quarantine_2026-12-17/repos/afmc-lang/tools/afmc_bench_v3.py"
    );
    const r1 = await engine.run({
      code: prog("fta-runtime-proof-gate.js"),
      bindings: {
        artifactName: "afmc-bench-v3-quarantined",
        kvKey: "fta:neg-test",
        ftaSpec: {
          anchor: {
            kind: "afmc",
            id: "quarantined-bench",
            sourcePath: quarantinedBench,
          },
        },
      },
      label: "tpl-test-fta-neg",
    });
    if (r1.ok !== true) throw new Error(`expected completed hard_denied run, got ${JSON.stringify(r1).slice(0, 300)}`);
    const v = r1.value as { status: string; action: string; score: string; hardVetoes: string[] };
    expect(v.status).toBe("hard_denied");
    expect(v.action).toBe("HARD_DENY");
    expect(v.score).toBe("-Infinity");
    expect(v.hardVetoes).toContain("SELF_MIRROR_THEATER");
    expect(v.hardVetoes).toContain("EXERCISED_EMPTY");
  }, 60000);

  test("fta-runtime-proof-gate suspends on RUNTIME_PROVEN, resumes & seals kv promotion", async () => {
    const goodHook = join(
      process.env.HOME || "",
      "JARVIS_WORKSPACE/Antigravity/repos/paragon-host-deploy-firewall/plugins/paragon-host-deploy-firewall/scripts/pre_tool_read_fastpath.sh"
    );
    const r1 = await engine.run({
      code: prog("fta-runtime-proof-gate.js"),
      bindings: {
        artifactName: "jesl-v3-positive-composite",
        kvKey: "fta:pos-test",
        ftaSpec: {
          anchor: {
            kind: "composite",
            id: "psycho-pos-comp",
            anchors: [
              {
                kind: "mpse",
                id: "mpse-ok",
                expr: { _tag: "gte", left: { _tag: "var", name: "k" }, right: { _tag: "literal", value: 3 } },
                expected: true,
                bindings: { k: 5 },
              },
              {
                kind: "hook_cwd",
                id: "hook-ok",
                scriptPath: goodHook,
                stdinPayload: { toolCall: { name: "read_file", args: { Path: "/tmp/benign.txt" } } },
                expectedDecision: "allow",
                foreignCwd: "/tmp",
              },
            ],
          },
        },
      },
      label: "tpl-test-fta-pos",
    });
    if (r1.ok !== "suspended" || !("runId" in r1) || typeof r1.runId !== "string")
      throw new Error(`expected suspended run with runId, got ${JSON.stringify(r1).slice(0, 300)}`);
    const r2 = await engine.resume({ runId: r1.runId, resolution: { ok: true, reviewer: "black-hat" } });
    if (r2.ok !== true) throw new Error(`resume promotion failed: ${JSON.stringify(r2.error)}`);
    const v = r2.value as { status: string; proofClass: string; digest: string };
    expect(v.status).toBe("promoted");
    expect(v.proofClass).toBe("RUNTIME_PROVEN");
    const rec = engine.store.kvGet("fta:pos-test") as { proofClass?: string; digest?: string } | null;
    expect(rec?.proofClass).toBe("RUNTIME_PROVEN");
    expect(rec?.digest).toBe(v.digest);
  }, 60000);

  test("jesl.evalWorkflow executes a real trident-workflow-v1 FTA workflow live via jesl-v3-kernel", async () => {
    const res = await engine.run({
      code: `
        const out = await jesl.evalWorkflow(doc);
        return out;
      `,
      bindings: {
        doc: {
          $schema: "trident-workflow-v1",
          meta: { name: "psycho-live-wf", tier: 1 },
          nodes: [
            {
              id: "t_mpse",
              type: "fta-input-transformer",
              config: {
                anchor: {
                  kind: "mpse",
                  id: "wf-mpse-ok",
                  expr: { _tag: "gte", left: { _tag: "var", name: "x" }, right: { _tag: "literal", value: 2 } },
                  expected: true,
                  bindings: { x: 9 },
                },
              },
            },
            { id: "gate", type: "fta-decision-gate" },
          ],
          edges: [{ from: "t_mpse", to: "gate", via: "signal" }],
        },
      },
      label: "tpl-test-jesl-eval-workflow",
    });
    if (res.ok !== true) throw new Error(`evalWorkflow failed: ${JSON.stringify(res.error)}`);
    const v = res.value as { ok: boolean; exitCode: number };
    expect(v.ok).toBe(true);
    expect(v.exitCode).toBe(0);
  }, 60000);
});
