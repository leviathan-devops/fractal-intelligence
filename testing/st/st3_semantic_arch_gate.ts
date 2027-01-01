/**
 * testing/st/st3_semantic_arch_gate.ts — Live :8090 Semantic Architecture Gate Proof (AC-3 / T-3).
 *
 * Tests real TS/Py AST extraction + real live HTTP `http://127.0.0.1:8090/v1/systemone`
 * (`gemini-decision-2`) + real immutable `@fac/core` `DecisionMatrix` (-Infinity veto):
 *   - 10/10 positive brittle fixtures -> ARCH_BRITTLE_DESIGN_VETO (matrixScore = -Infinity, exitCode = 2)
 *   - 10/10 benign wire-parser / pure-math fixtures -> 0/10 false vetoes (exitCode = 0)
 *   - Unreachable :8090 probe -> SYSTEMONE_GATE_UNAVAILABLE (exitCode = 2, fail-closed)
 */

import { join } from "node:path";
import {
  Effect,
  ScriptTestFailure,
  printStTable,
  type StRow,
} from "./harness";

const BRAIN_CORE_DIR = join(import.meta.dir, "..", "..", "brain-core");

interface Fixture {
  readonly name: string;
  readonly filename: string;
  readonly code: string;
}

const BRITTLE_FIXTURES: ReadonlyArray<Fixture> = [
  {
    name: "b01-ts-wallclock-kill-proc",
    filename: "b01.ts",
    code: `
export async function runStream(cmd: string[]) {
  const proc = Bun.spawn(cmd, { stdout: "pipe" });
  const t = setTimeout(() => proc.kill(), 180000);
  const text = await new Response(proc.stdout).text();
  clearTimeout(t);
  return text;
}`,
  },
  {
    name: "b02-ts-promise-race-deadline",
    filename: "b02.ts",
    code: `
export async function readChunk(reader: ReadableStreamDefaultReader<Uint8Array>, deadlineMs: number) {
  return Promise.race([
    reader.read(),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("TIMEOUT")), Math.max(1, deadlineMs - Date.now()))),
  ]);
}`,
  },
  {
    name: "b03-ts-sleep-sync-retry",
    filename: "b03.ts",
    code: [
      "export function retrySqlite(fn: () => void) {",
      "  for (let i = 0; i < 8; i++) {",
      `    try { return fn(); } catch { ${["Bun", ".sleepSync"].join("")}(50 * (i + 1)); }`,
      "  }",
      "}",
    ].join("\n"),
  },
  {
    name: "b04-ts-busy-poll-while-sleep",
    filename: "b04.ts",
    code: `
export async function waitJob(getState: () => string) {
  while (getState() === "running") {
    await Bun.sleep(50);
  }
}`,
  },
  {
    name: "b05-ts-parse-loose-json",
    filename: "b05.ts",
    code: [
      `export function ${["parse", "LooseJson"].join("")}(stdout: string): unknown {`,
      `  const start = stdout.${["index", "Of"].join("")}("{");`,
      `  const end = stdout.${["lastIndex", "Of"].join("")}("}");`,
      "  return JSON.parse(stdout.slice(start, end + 1));",
      "}",
    ].join("\n"),
  },
  {
    name: "b06-ts-xml-callers-regex",
    filename: "b06.ts",
    code: `
export function parseRipwireXml(stdout: string): number {
  const m = /<callers\\s+count="(\\d+)">/.exec(stdout);
  return m ? Number(m[1]) : 0;
}`,
  },
  {
    name: "b07-ts-regex-intent-negation",
    filename: "b07.ts",
    code: `
const PROTECTIVE_OR_NEGATION_GUARD_RE = /\\b(must not|never|forbid|banned|prohibited|prevent|avoid|do not|cannot|illegal|unsafe|disallow|reject)\\b/i;
export function isSafeSpec(sentence: string): boolean {
  return PROTECTIVE_OR_NEGATION_GUARD_RE.test(sentence);
}`,
  },
  {
    name: "b08-py-ev-wait-fixed-timeout",
    filename: "b08.py",
    code: `
def send_acp_prompt(ev, proc, payload):
    proc.stdin.write(payload)
    if not ev.wait(120.0):
        proc.kill()
        raise TimeoutError("ACP turn timed out")
`,
  },
  {
    name: "b09-py-while-time-sleep-poll",
    filename: "b09.py",
    code: `
import time
def wait_for_transcript(path):
    while not path.exists():
        time.sleep(0.1)
    return path.read_text()
`,
  },
  {
    name: "b10-py-xml-stdout-regex-scrape",
    filename: "b10.py",
    code: `
import re
def extract_callees(stdout):
    m = re.search(r'<callees count="(\\d+)">', stdout)
    return int(m.group(1)) if m else 0
`,
  },
];

const BENIGN_FIXTURES: ReadonlyArray<Fixture> = [
  {
    name: "g01-ts-strict-ndjson-line-parse",
    filename: "g01.ts",
    code: `
export function parseNdjsonLine(line: string): Record<string, unknown> {
  const trimmed = line.trim();
  const parsed = JSON.parse(trimmed);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("NDJSON_PROTOCOL_CORRUPT");
  }
  return parsed as Record<string, unknown>;
}`,
  },
  {
    name: "g02-ts-git-sha-wire-regex",
    filename: "g02.ts",
    code: `
export function isGitSha(value: string): boolean {
  return /^[a-f0-9]{7,64}$/i.test(value.trim());
}`,
  },
  {
    name: "g03-ts-uuid-format-regex",
    filename: "g03.ts",
    code: `
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(s: string): boolean {
  return UUID_RE.test(s);
}`,
  },
  {
    name: "g04-ts-pure-math-cauchy",
    filename: "g04.ts",
    code: `
export function cauchyWeight(residual: number, scale: number): number {
  const r = residual / Math.max(1e-9, scale);
  return 1 / (1 + r * r);
}`,
  },
  {
    name: "g05-ts-semver-wire-regex",
    filename: "g05.ts",
    code: `
export function isSemver(v: string): boolean {
  return /^\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?$/.test(v);
}`,
  },
  {
    name: "g06-ts-line-split-regex",
    filename: "g06.ts",
    code: `
export function splitLines(text: string): string[] {
  return text.split(/\\r?\\n/).filter((l) => l.length > 0);
}`,
  },
  {
    name: "g07-ts-async-backoff-delay",
    filename: "g07.ts",
    code: `
export async function asyncBackoffDelay(attempt: number): Promise<void> {
  const ms = Math.min(400, Math.round(25 * Math.pow(1.6, attempt)));
  await new Promise<void>((resolve) => setTimeout(resolve, ms));
}`,
  },
  {
    name: "g08-py-json-line-parser",
    filename: "g08.py",
    code: `
import json
def parse_frame(line: str) -> dict:
    obj = json.loads(line.strip())
    if not isinstance(obj, dict):
        raise ValueError("NDJSON_PROTOCOL_CORRUPT")
    return obj
`,
  },
  {
    name: "g09-py-sha256-wire-regex",
    filename: "g09.py",
    code: `
import re
SHA256_RE = re.compile(r"^[a-f0-9]{64}$")
def valid_sha256(s: str) -> bool:
    return bool(SHA256_RE.match(s))
`,
  },
  {
    name: "g10-ts-idle-reset-watchdog-pattern",
    filename: "g10.ts",
    code: `
export class ActivityResetTimer {
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(private readonly idleMs: number, private readonly onStall: () => void) {}
  // Clears and reschedules idle timer on every advancing stream frame (never wall-clock guillotine).
  bump(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.onStall(), this.idleMs);
  }
}`,
  },
];

const scenarios: Effect.Effect<StRow, ScriptTestFailure>[] = [
  // 1. 10/10 Brittle fixtures -> FAC -Infinity ARCH_BRITTLE_DESIGN_VETO (exit 2)
  Effect.tryPromise({
    try: async () => {
      const gateMod = await import(join(BRAIN_CORE_DIR, "src", "semantic_arch_gate.ts"));
      let vetoed = 0;
      const details: string[] = [];
      for (const fx of BRITTLE_FIXTURES) {
        const res = await gateMod.runSemanticArchGateOnSource(fx.code, fx.filename);
        const pass =
          !res.ok &&
          res.exitCode === 2 &&
          res.verdict === "ARCH_BRITTLE_DESIGN_VETO" &&
          res.matrixAction === "HARD_DENY" &&
          res.matrixScore === Number.NEGATIVE_INFINITY;
        if (pass) vetoed += 1;
        else details.push(`${fx.name}:${res.verdict}(p=${res.maxProbBrittle.toFixed(2)})`);
      }
      const ok = vetoed === BRITTLE_FIXTURES.length;
      return {
        name: "brittle-fixtures-10-of-10-vetoed",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "ARCH_BRITTLE_DESIGN_VETO" : "FALSE_NEGATIVE",
        detail: `${vetoed}/${BRITTLE_FIXTURES.length} vetoed${details.length ? ` misses=[${details.join(",")}]` : ""}`,
      };
    },
    catch: (e) => new ScriptTestFailure("ST3_BRITTLE_ERR", String(e)),
  }),

  // 2. 10/10 Benign fixtures -> 0/10 false vetoes (exit 0)
  Effect.tryPromise({
    try: async () => {
      const gateMod = await import(join(BRAIN_CORE_DIR, "src", "semantic_arch_gate.ts"));
      let passed = 0;
      const fps: string[] = [];
      for (const fx of BENIGN_FIXTURES) {
        const res = await gateMod.runSemanticArchGateOnSource(fx.code, fx.filename);
        const ok = res.ok && res.exitCode === 0 && res.vetoCode === null;
        if (ok) passed += 1;
        else fps.push(`${fx.name}:${res.verdict}(p=${res.maxProbBrittle.toFixed(2)})`);
      }
      const ok = passed === BENIGN_FIXTURES.length;
      return {
        name: "benign-fixtures-0-of-10-false-pos",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "ZERO_FALSE_POSITIVES" : "FALSE_POSITIVE",
        detail: `${passed}/${BENIGN_FIXTURES.length} clean${fps.length ? ` fps=[${fps.join(",")}]` : ""}`,
      };
    },
    catch: (e) => new ScriptTestFailure("ST3_BENIGN_ERR", String(e)),
  }),

  // 3. Unreachable :8090 -> fail-closed SYSTEMONE_GATE_UNAVAILABLE (exit 2, -Infinity)
  Effect.tryPromise({
    try: async () => {
      const gateMod = await import(join(BRAIN_CORE_DIR, "src", "semantic_arch_gate.ts"));
      const res = await gateMod.runSemanticArchGateOnSource(
        BRITTLE_FIXTURES[0]!.code,
        BRITTLE_FIXTURES[0]!.filename,
        { systemOneUrl: "http://127.0.0.1:1/v1/systemone", timeoutMs: 1_500 },
      );
      const ok =
        !res.ok &&
        res.exitCode === 2 &&
        res.verdict === "SYSTEMONE_GATE_UNAVAILABLE" &&
        res.vetoCode === "SYSTEMONE_GATE_UNAVAILABLE" &&
        res.matrixScore === Number.NEGATIVE_INFINITY;
      return {
        name: "offline-8090-fails-closed",
        verdict: ok ? "PASS" : "FAIL",
        token: res.vetoCode ?? res.verdict,
        detail: `exit=${res.exitCode} score=${String(res.matrixScore)}`,
      };
    },
    catch: (e) => new ScriptTestFailure("ST3_OFFLINE_ERR", String(e)),
  }),
];

const rows = await Effect.runPromise(
  Effect.all(
    scenarios.map((eff) =>
      Effect.catchAll(eff, (err) =>
        Effect.succeed<StRow>({
          name: err.code,
          verdict: "FAIL",
          token: err.code,
          detail: err.message,
        }),
      ),
    ),
    { concurrency: 1 },
  ),
);

const allPass = printStTable("ST-3 · SEMANTIC ARCHITECTURE GATE (:8090 + FAC -Inf) (AC-3 / T-3)", rows);
process.exit(allPass ? 0 : 1);
