/**
 * testing/st/harness.ts — 7-Part Effect-TS Runtime Verification Harness (script-test law).
 *
 * ZERO mocks of units under test. Every scenario binds real filesystem sandboxes,
 * real child subprocesses, real SQLite WAL files, and real 127.0.0.1:8090 HTTP.
 * Exactly one Effect.runPromise executes at the bottom edge of each ST script.
 */

import { Effect, Exit } from "../../brain-core/node_modules/effect/dist/esm/index.js";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export { Effect, Exit };

export const withSandbox = <A, E = Error>(use: (dir: string) => Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const dir = mkdtempSync(join(tmpdir(), "fractal-st-"));
    yield* Effect.addFinalizer(() =>
      Effect.sync(() => {
        rmSync(dir, { recursive: true, force: true });
      }),
    );
    return yield* use(dir);
  }).pipe(Effect.scoped);

export class ScriptTestFailure {
  readonly _tag = "ScriptTestFailure" as const;
  constructor(
    readonly code: string,
    readonly message: string,
  ) {}
}

export interface StRow {
  readonly name: string;
  readonly verdict: "PASS" | "FAIL";
  readonly token: string;
  readonly detail: string;
}

export const readArtifact = (p: string): string => (existsSync(p) ? readFileSync(p, "utf8") : "");

/**
 * Inspect Linux /proc to count live zombie children owned by this process or matching a PID.
 */
export function countZombieProcessesForPid(pid: number): number {
  let zombies = 0;
  try {
    const statPath = `/proc/${pid}/stat`;
    if (existsSync(statPath)) {
      const content = readFileSync(statPath, "utf8");
      const closeParen = content.lastIndexOf(")");
      if (closeParen >= 0) {
        const state = content.slice(closeParen + 2).split(/\s+/)[0];
        if (state === "Z") zombies += 1;
      }
    }
  } catch (err) {
    process.stderr.write(`[st-harness] pid=${pid} stat read ended (reaped): ${String(err)}\n`);
  }
  return zombies;
}

export function countMyZombieChildren(): number {
  const myPid = process.pid;
  let zombies = 0;
  try {
    for (const entry of readdirSync("/proc")) {
      if (!/^\d+$/.test(entry)) continue;
      try {
        const content = readFileSync(`/proc/${entry}/stat`, "utf8");
        const closeParen = content.lastIndexOf(")");
        if (closeParen < 0) continue;
        const fields = content.slice(closeParen + 2).split(/\s+/);
        const state = fields[0];
        const ppid = Number(fields[1]);
        if (ppid === myPid && state === "Z") {
          zombies += 1;
        }
      } catch (err) {
        if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
          process.stderr.write(`[st-harness] /proc/${entry}/stat error: ${String(err)}\n`);
        }
      }
    }
  } catch {
    return 0;
  }
  return zombies;
}

export function printStTable(suiteName: string, rows: ReadonlyArray<StRow>): boolean {
  console.log(`\n=== ${suiteName} ===`);
  for (const r of rows) {
    console.log(`${r.verdict.padEnd(4)}  ${r.name.padEnd(42)}  [${r.token}]  ${r.detail}`);
  }
  const passed = rows.filter((r) => r.verdict === "PASS").length;
  console.log(`SUMMARY: ${passed}/${rows.length} PASS`);
  return passed === rows.length;
}
