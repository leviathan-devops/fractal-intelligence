/**
 * src/jesl-bridge.ts — Real fail-closed bridge from Psychoscript durable VMs
 * into the Effect-TS JESL v3 FIA/FTA Kernel (`repos/jesl-v3-kernel/cli/main.ts`).
 *
 * ZERO silent fallbacks or mocked stubs: if `jesl-v3-kernel` is missing, crashes,
 * or emits unparseable output, raises `Host.fail("JESL_V3_UNAVAILABLE", ...)`.
 */
import { Host } from "psychoscript";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

export function resolveJeslV3CliPath(): string {
  const raw = (
    process.env.JESL_V3_CLI_PATH ||
    join(homedir(), "JARVIS_WORKSPACE", "Antigravity", "repos", "jesl-v3-kernel", "cli", "main.ts")
  ).trim();
  const full = resolve(raw);
  if (!existsSync(full)) {
    throw Host.fail("JESL_V3_UNAVAILABLE", `JESL v3 CLI entrypoint not found at ${full}`, [
      "Ensure repos/jesl-v3-kernel/cli/main.ts exists or set JESL_V3_CLI_PATH.",
    ]);
  }
  return full;
}

export interface JeslFtaEvalResult {
  ok: boolean;
  action: "ALLOW" | "ESCALATE" | "HARD_DENY";
  score: number | "-Infinity";
  proofClass: string;
  hardVetoes: string[];
  reason: string;
  diagnostics: string[];
  tensor: unknown;
  systemOne8090: unknown;
  exitCode: number;
}

export function runJeslFtaEval(spec: unknown, timeoutMs = 45_000): JeslFtaEvalResult {
  if (!spec || typeof spec !== "object") {
    throw Host.fail("INVALID_FTA_SPEC", "jesl.evalFta(spec) requires a JSON object spec");
  }
  const cliPath = resolveJeslV3CliPath();
  const bunBin = process.execPath || "bun";
  const res = spawnSync(bunBin, ["run", cliPath, "fta-eval", "-"], {
    input: JSON.stringify(spec),
    encoding: "utf8",
    timeout: Math.max(2_000, Math.min(90_000, Number(timeoutMs) || 45_000)),
    maxBuffer: 4 * 1024 * 1024,
  });
  if (res.error) {
    throw Host.fail("JESL_V3_UNAVAILABLE", `Failed to execute jesl-v3-kernel: ${String(res.error)}`);
  }
  const stdout = (res.stdout || "").trim();
  const stderr = (res.stderr || "").trim();
  if (!stdout) {
    throw Host.fail(
      "JESL_V3_UNAVAILABLE",
      `jesl-v3-kernel fta-eval returned empty stdout (exit=${res.status}): ${stderr.slice(0, 400)}`
    );
  }
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(stdout) as Record<string, unknown>;
  } catch (err) {
    throw Host.fail(
      "JESL_V3_UNAVAILABLE",
      `jesl-v3-kernel fta-eval emitted invalid JSON (${String(err)}): ${stdout.slice(0, 300)}`
    );
  }
  return {
    ok: Boolean(parsed.ok),
    action: (parsed.action as JeslFtaEvalResult["action"]) || "HARD_DENY",
    score: (parsed.score as number | "-Infinity") ?? "-Infinity",
    proofClass: String(parsed.proofClass || "UNVERIFIED"),
    hardVetoes: Array.isArray(parsed.hardVetoes) ? parsed.hardVetoes.map(String) : [],
    reason: String(parsed.reason || ""),
    diagnostics: Array.isArray(parsed.diagnostics) ? parsed.diagnostics.map(String) : [],
    tensor: parsed.tensor ?? null,
    systemOne8090: parsed.systemOne8090 ?? null,
    exitCode: typeof res.status === "number" ? res.status : 1,
  };
}

export function runJeslWorkflowDoc(
  doc: unknown,
  vars?: Record<string, unknown>,
  timeoutMs = 60_000
): Record<string, unknown> {
  if (!doc || typeof doc !== "object") {
    throw Host.fail("INVALID_JESL_DOC", "jesl.evalWorkflow(doc, vars?) requires a JESL workflow document object");
  }
  const cliPath = resolveJeslV3CliPath();
  const bunBin = process.execPath || "bun";
  const tmpDir = mkdtempSync(join(tmpdir(), "psycho-jesl-wf-"));
  try {
    const docPath = join(tmpDir, "workflow.json");
    writeFileSync(docPath, JSON.stringify(doc, null, 2), "utf8");
    const argv = ["run", cliPath, "run", docPath, "--driver", "cli"];
    if (vars && typeof vars === "object") {
      const varsPath = join(tmpDir, "vars.json");
      writeFileSync(varsPath, JSON.stringify(vars, null, 2), "utf8");
      argv.push("--in", varsPath);
    }
    const res = spawnSync(bunBin, argv, {
      encoding: "utf8",
      timeout: Math.max(2_000, Math.min(120_000, Number(timeoutMs) || 60_000)),
      maxBuffer: 4 * 1024 * 1024,
    });
    if (res.error) {
      throw Host.fail("JESL_V3_UNAVAILABLE", `Failed to execute jesl-v3-kernel run: ${String(res.error)}`);
    }
    const stdout = (res.stdout || "").trim();
    const stderr = (res.stderr || "").trim();
    let parsed: unknown = null;
    if (stdout) {
      try {
        parsed = JSON.parse(stdout);
      } catch {
        parsed = stdout;
      }
    }
    return {
      ok: res.status === 0,
      exitCode: typeof res.status === "number" ? res.status : 1,
      output: parsed,
      stderr: stderr ? stderr.slice(0, 1000) : "",
    };
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}
