import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PsychoStore } from "../src/db.ts";
import { parseInputBlocks } from "../src/input-blocks.ts";
import { PsychoscriptEngine } from "../src/runtime.ts";
import { computeSafeOuterTimeoutMs } from "../src/acp-bridge.ts";

describe("ACEF v2.0 psychoscript-runtime@0.21.0 upgrade (T-6, T-7, T-8)", () => {
  test("parseInputBlocks extracts // @input: heredocs and preserves 1:1 line numbers", () => {
    const src = [
      "// @input: spec <<'SPEC_EOF'",
      "line one with \"quotes\" and `backticks`",
      "line two with \\slashes\\",
      "SPEC_EOF",
      "const x = inputs.spec;",
      "return x;",
    ].join("\n");
    const parsed = parseInputBlocks(src);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.inputs?.spec).toBe("line one with \"quotes\" and `backticks`\nline two with \\slashes\\");
      const outLines = parsed.code.split("\n");
      expect(outLines.length).toBe(6);
      expect(outLines[4]).toBe("const x = inputs.spec;");
    }
  });

  test("parseInputBlocks rejects duplicate and unclosed blocks", () => {
    const dup = parseInputBlocks("// @input: a <<'EOF'\nhi\nEOF\n// @input: a <<'EOF'\nbye\nEOF");
    expect(dup.ok).toBe(false);
    const unclosed = parseInputBlocks("// @input: a <<'EOF'\nhi\nstill open");
    expect(unclosed.ok).toBe(false);
  });

  test("TypeScript type erasure + // @input: heredocs + shell.run + ao.api live inside psycho_run", async () => {
    const dir = mkdtempSync(join(tmpdir(), "psy-v21-"));
    try {
      const store = new PsychoStore(join(dir, "store.sqlite"));
      const engine = new PsychoscriptEngine(store);
      const res = await engine.run({
        code: [
          "// @input: banner <<'BANNER'",
          "ACEF_V2_HEREDOC_OK",
          "BANNER",
          "const count: number = 42;",
          "const sh = await shell.run('echo shell_ok');",
          "const aoHealth = await ao.api('/healthz');",
          "return { banner: inputs.banner, count, shOk: sh.ok, shOut: sh.stdout.trim(), aoStatus: aoHealth.status };",
        ].join("\n"),
        label: "acef-v2-smoke",
      });
      expect(res.ok).toBe(true);
      const val = res.value as Record<string, any>;
      expect(val.banner).toBe("ACEF_V2_HEREDOC_OK");
      expect(val.count).toBe(42);
      expect(val.shOk).toBe(true);
      expect(val.shOut).toBe("shell_ok");
      expect(val.aoStatus).toBe(200);
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("persistent SQLite REPL preserves top-level bindings across sequential evals", async () => {
    const dir = mkdtempSync(join(tmpdir(), "psy-repl-"));
    try {
      const store = new PsychoStore(join(dir, "store.sqlite"));
      const engine = new PsychoscriptEngine(store);
      const r1 = await engine.replEval("sess-1", "const base: number = 100; const helper = (n: number) => n + base; return helper(7);");
      expect(r1.ok).toBe(true);
      expect(r1.value).toBe(107);
      expect(Number(r1.snapshotBytes)).toBeGreaterThan(0);

      // Reload from a fresh engine instance backed by the same SQLite file!
      const engine2 = new PsychoscriptEngine(store);
      const r2 = await engine2.replEval("sess-1", "return { sum: helper(23), base };");
      expect(r2.ok).toBe(true);
      expect(r2.value).toEqual({ sum: 123, base: 100 });
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("afmc.compile compiles real .afmc conduit <= 950B inside PsychoScript", async () => {
    const dir = mkdtempSync(join(tmpdir(), "psy-afmc-"));
    try {
      const afmcFile = join(dir, "test.afmc");
      writeFileSync(
        afmcFile,
        `// Test conduit\n@MODULE test_mod VERSION "2.1.0" {\n  @TARGET t1 BUDGET 950B MODEL "light" TIER 1;\n  @CONDUIT c1 CAP 950B {\n    marker = "[TEST|AFMC2.1]";\n    solve = "freeze contracts first";\n    veto = "-Infinity:STUB";\n  }\n  @AXIOM a1 : x > 0;\n  @GATE g1 MODE FAIL_CLOSED { on_veto = "HARD_DENY"; }\n}\n`,
        "utf8",
      );
      const store = new PsychoStore(join(dir, "store.sqlite"));
      const engine = new PsychoscriptEngine(store);
      const res = await engine.run({
        code: `const c = await afmc.compile(${JSON.stringify(afmcFile)}); return { ok: c.ok, bytes: c.bytes, hasMarker: c.compiled.includes("[TEST|AFMC2.1]") };`,
      });
      expect(res.ok).toBe(true);
      const val = res.value as Record<string, any>;
      expect(val.ok).toBe(true);
      expect(val.bytes).toBeGreaterThan(20);
      expect(val.bytes).toBeLessThanOrEqual(950);
      expect(val.hasMarker).toBe(true);
      store.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("computeSafeOuterTimeoutMs enforces >= 2x inner timeout floor", () => {
    expect(computeSafeOuterTimeoutMs(180_000)).toBe(360_000);
    expect(computeSafeOuterTimeoutMs(180_000, 200_000)).toBe(360_000);
    expect(computeSafeOuterTimeoutMs(60_000, 180_000)).toBe(180_000);
  });
});
