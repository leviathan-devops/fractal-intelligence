/**
 * testing/st/st1_watchdog_stream.ts — Live Event-Driven Watchdog & NDJSON Stream Proof (AC-1 / T-1).
 *
 * Scenarios (real child processes, real pipes, zero mocks):
 *   1. TS IdleHeartbeatWatchdog keeps real child ALIVE across > 75s (~76.5s, 16 beats @ 5.1s, idleMs=8000) -> COMPLETE (exit 0)
 *   2. TS silent-stalled child (0 bytes, idleMs=2000) -> killed with STREAM_IDLE_STALL_DETECTED within 5s, 0 zombies
 *   3. TS repeated-cursor flood child (same (stage, cursor) x13, maxRepeatedCursor=12) -> STREAM_PROGRESS_STALL, 0 zombies
 *   4. TS corrupt non-JSON stdout line -> NDJSON_PROTOCOL_CORRUPT (zero brace-scraping), 0 zombies
 *   5. Python PyStreamWatchdog keeps real child ALIVE across > 75s (~75.8s, 16 beats @ 5.05s, idle_sec=60.0) -> exit 0
 *   6. Python PyStreamWatchdog kills silent-stalled child -> PY_STREAM_IDLE_STALL_DETECTED / STREAM_IDLE_STALL_DETECTED
 *   7. AsyncSqliteLock handles 4 concurrent WAL writers with zero Bun.sleepSync & zero SQLITE_BUSY errors
 */

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  Effect,
  Exit,
  ScriptTestFailure,
  countMyZombieChildren,
  countZombieProcessesForPid,
  printStTable,
  withSandbox,
  type StRow,
} from "./harness";

const BRAIN_CORE_DIR = join(import.meta.dir, "..", "..", "brain-core");
const FAC_PY_SRC = join(import.meta.dir, "..", "..", "fac-py", "src");

const scenarios: Effect.Effect<StRow, never>[] = [
  // 1. Slow active child surviving > 75s with idleMs = 8000ms (proves zero wall-clock guillotine!)
  withSandbox((dir) =>
    Effect.gen(function* () {
      const scriptPath = join(dir, "slow_active.ts");
      writeFileSync(
        scriptPath,
        `
const emit = (type: string, stage: string, cursor: number, payload: Record<string, unknown> = {}) => {
  process.stdout.write(JSON.stringify({ schema: "fractal.stream.v1", type, tsMs: Date.now(), stage, cursor, payload }) + "\\n");
};
for (let i = 1; i <= 16; i++) {
  emit(i === 1 ? "progress" : "heartbeat", "slow_stream", i, { beat: i });
  if (i < 16) await new Promise((r) => setTimeout(r, 5100));
}
emit("result", "slow_stream", 17, { ok: true, beats: 16 });
`,
      );
      const exit = yield* Effect.exit(
        Effect.tryPromise({
          try: async () => {
            const mod = await import(join(BRAIN_CORE_DIR, "src", "idle_watchdog.ts"));
            return mod.runWatchedNdjsonSubprocess({
              cmd: ["bun", "run", scriptPath],
              idleMs: 8_000,
              maxRepeatedCursor: 12,
            });
          },
          catch: (e) => new ScriptTestFailure("ST1_SLOW_ACTIVE_ERROR", String(e)),
        }),
      );
      if (Exit.isFailure(exit)) {
        return { name: "ts-active-76s-survives", verdict: "FAIL", token: "ACTIVE_STREAM_KILLED", detail: String(exit.cause) };
      }
      const res = exit.value;
      const zombies = countZombieProcessesForPid(res.pid) + countMyZombieChildren();
      const ok =
        res.outcome === "COMPLETE" &&
        res.exitCode === 0 &&
        res.elapsedMs > 75_000 &&
        res.events.length === 17 &&
        res.resultEvent?.payload["ok"] === true &&
        zombies === 0;
      return {
        name: "ts-active-76s-survives",
        verdict: ok ? "PASS" : "FAIL",
        token: res.outcome,
        detail: `elapsed=${res.elapsedMs}ms events=${res.events.length} exit=${String(res.exitCode)} zombies=${zombies}`,
      };
    }),
  ),

  // 2. Silent stalled child -> STREAM_IDLE_STALL_DETECTED within idleMs + 3s
  withSandbox((dir) =>
    Effect.gen(function* () {
      const scriptPath = join(dir, "stalled.ts");
      writeFileSync(
        scriptPath,
        `
process.stdout.write(JSON.stringify({ schema: "fractal.stream.v1", type: "progress", tsMs: Date.now(), stage: "hang", cursor: 1, payload: {} }) + "\\n");
await new Promise((r) => setTimeout(r, 120000));
`,
      );
      const res = yield* Effect.tryPromise({
        try: async () => {
          const mod = await import(join(BRAIN_CORE_DIR, "src", "idle_watchdog.ts"));
          return mod.runWatchedNdjsonSubprocess({
            cmd: ["bun", "run", scriptPath],
            idleMs: 2_000,
            termGraceMs: 1_500,
          });
        },
        catch: (e) => new ScriptTestFailure("ST1_STALL_ERR", String(e)),
      });
      const zombies = countZombieProcessesForPid(res.pid) + countMyZombieChildren();
      const ok =
        res.outcome === "STREAM_IDLE_STALL_DETECTED" &&
        res.errorCode === "STREAM_IDLE_STALL_DETECTED" &&
        res.elapsedMs >= 1_900 &&
        res.elapsedMs <= 5_500 &&
        zombies === 0;
      return {
        name: "ts-silent-stall-killed",
        verdict: ok ? "PASS" : "FAIL",
        token: res.errorCode ?? res.outcome,
        detail: `elapsed=${res.elapsedMs}ms exit=${String(res.exitCode)} zombies=${zombies}`,
      };
    }),
  ),

  // 3. Repeated cursor heartbeat flood -> STREAM_PROGRESS_STALL
  withSandbox((dir) =>
    Effect.gen(function* () {
      const scriptPath = join(dir, "cursor_flood.ts");
      writeFileSync(
        scriptPath,
        `
for (let i = 0; i < 40; i++) {
  process.stdout.write(JSON.stringify({ schema: "fractal.stream.v1", type: "heartbeat", tsMs: Date.now(), stage: "stuck", cursor: 42, payload: { i } }) + "\\n");
  await new Promise((r) => setTimeout(r, 40));
}
`,
      );
      const res = yield* Effect.tryPromise({
        try: async () => {
          const mod = await import(join(BRAIN_CORE_DIR, "src", "idle_watchdog.ts"));
          return mod.runWatchedNdjsonSubprocess({
            cmd: ["bun", "run", scriptPath],
            idleMs: 5_000,
            maxRepeatedCursor: 12,
            termGraceMs: 1_000,
          });
        },
        catch: (e) => new ScriptTestFailure("ST1_FLOOD_ERR", String(e)),
      });
      const zombies = countZombieProcessesForPid(res.pid) + countMyZombieChildren();
      const ok =
        res.outcome === "STREAM_PROGRESS_STALL" &&
        res.errorCode === "STREAM_PROGRESS_STALL" &&
        res.events.length === 13 &&
        zombies === 0;
      return {
        name: "ts-progress-stall-flood-killed",
        verdict: ok ? "PASS" : "FAIL",
        token: res.errorCode ?? res.outcome,
        detail: `events=${res.events.length} elapsed=${res.elapsedMs}ms zombies=${zombies}`,
      };
    }),
  ),

  // 4. Corrupt non-JSON stdout line -> NDJSON_PROTOCOL_CORRUPT (zero brace-scraping)
  withSandbox((dir) =>
    Effect.gen(function* () {
      const scriptPath = join(dir, "corrupt_ndjson.ts");
      writeFileSync(
        scriptPath,
        `process.stdout.write("BANNER NOISE {\\"schema\\":\\"fractal.stream.v1\\"}\\n");\n`,
      );
      const res = yield* Effect.tryPromise({
        try: async () => {
          const mod = await import(join(BRAIN_CORE_DIR, "src", "idle_watchdog.ts"));
          return mod.runWatchedNdjsonSubprocess({
            cmd: ["bun", "run", scriptPath],
            idleMs: 3_000,
            termGraceMs: 1_000,
          });
        },
        catch: (e) => new ScriptTestFailure("ST1_CORRUPT_ERR", String(e)),
      });
      const zombies = countZombieProcessesForPid(res.pid) + countMyZombieChildren();
      const ok =
        res.outcome === "NDJSON_PROTOCOL_CORRUPT" &&
        res.errorCode === "NDJSON_PROTOCOL_CORRUPT" &&
        zombies === 0;
      return {
        name: "ts-corrupt-ndjson-rejected",
        verdict: ok ? "PASS" : "FAIL",
        token: res.errorCode ?? res.outcome,
        detail: `msg=${String(res.errorMessage).slice(0, 70)} zombies=${zombies}`,
      };
    }),
  ),

  // 5. Python PyStreamWatchdog active-stream survival + silent-stall termination
  withSandbox((dir) =>
    Effect.gen(function* () {
      const pyTest = join(dir, "py_watchdog_probe.py");
      writeFileSync(
        pyTest,
        `
import json, sys, time
sys.path.insert(0, ${JSON.stringify(FAC_PY_SRC)})
from fac_core.stream_watchdog import PyStreamWatchdogError, run_watched_ndjson_subprocess

active_cmd = [sys.executable, "-u", "-c",
    "import json, time\\n"
    "for i in range(1, 17):\\n"
    "  print(json.dumps({'schema':'fractal.stream.v1','type':'heartbeat','tsMs':int(time.time()*1000),'stage':'py','cursor':i,'payload':{}}), flush=True)\\n"
    "  if i < 16: time.sleep(5.05)\\n"
    "print(json.dumps({'schema':'fractal.stream.v1','type':'result','tsMs':int(time.time()*1000),'stage':'py','cursor':17,'payload':{'ok':True}}), flush=True)\\n"
]
res = run_watched_ndjson_subprocess(active_cmd, idle_sec=60.0)
assert res.exit_code == 0 and len(res.events) == 17 and res.elapsed_sec > 75.0, f"active failed: {res}"

stall_cmd = [sys.executable, "-u", "-c", "import time; time.sleep(60)"]
try:
    run_watched_ndjson_subprocess(stall_cmd, idle_sec=0.8, term_grace_sec=1.0)
    raise AssertionError("stalled python child should have failed")
except PyStreamWatchdogError as exc:
    assert exc.code == "PY_STREAM_IDLE_STALL_DETECTED"
    assert "STREAM_IDLE_STALL_DETECTED" in str(exc)

print(json.dumps({"ok": True, "active_elapsed": round(res.elapsed_sec, 3), "active_events": len(res.events), "stall_code": "PY_STREAM_IDLE_STALL_DETECTED"}))
`,
      );
      const proc = Bun.spawn(["python3", pyTest], { stdout: "pipe", stderr: "pipe" });
      const [out, err, code] = yield* Effect.tryPromise({
        try: () => Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]),
        catch: (e) => new ScriptTestFailure("ST1_PY_ERR", String(e)),
      });
      const zombies = countMyZombieChildren();
      const ok = code === 0 && out.includes('"ok": true') && zombies === 0;
      return {
        name: "py-stream-watchdog-active-and-stall",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "PY_STREAM_IDLE_STALL_DETECTED" : "PY_WATCHDOG_FAIL",
        detail: (ok ? out.trim() : `${code} ${err.trim()}`).slice(0, 120),
      };
    }),
  ),

  // 6. AsyncSqliteLock concurrent WAL stress (4 parallel writers, zero sleepSync)
  withSandbox((dir) =>
    Effect.gen(function* () {
      const dbPath = join(dir, "concurrent_wal.sqlite");
      const res = yield* Effect.tryPromise({
        try: async () => {
          const { AsyncSqliteLock } = await import(join(BRAIN_CORE_DIR, "src", "async_sqlite_lock.ts"));
          const lock = new AsyncSqliteLock(dbPath);
          await lock.withDatabase((db) => {
            db.exec("CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT, worker TEXT NOT NULL, seq INTEGER NOT NULL);");
          });
          await Promise.all(
            [0, 1, 2, 3].map(async (w) => {
              for (let i = 0; i < 10; i++) {
                await lock.withDatabase((db) => {
                  db.prepare("INSERT INTO items (worker, seq) VALUES (?, ?)").run(`w${w}`, i);
                });
              }
            }),
          );
          const count = await lock.withDatabase((db) => {
            const row = db.query("SELECT COUNT(*) AS c FROM items").get() as { c: number };
            return row.c;
          });
          return count;
        },
        catch: (e) => new ScriptTestFailure("ST1_WAL_ERR", String(e)),
      });
      const ok = res === 40;
      return {
        name: "async-sqlite-lock-wal-concurrency",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "WAL_ROWS_40" : "SQLITE_LOCK_FAIL",
        detail: `persisted_rows=${res}/40`,
      };
    }),
  ),
].map((eff) =>
  Effect.catchAll(eff, (err) =>
    Effect.succeed<StRow>({
      name: err.code,
      verdict: "FAIL",
      token: err.code,
      detail: err.message,
    }),
  ),
);

// Single Effect.runPromise at the bottom edge (script-test law); parallel execution keeps TS+Py >75s wall time ~77s.
const rows = await Effect.runPromise(Effect.all(scenarios, { concurrency: "unbounded" }));
const allPass = printStTable("ST-1 · WATCHDOG & NDJSON STREAM PROTOCOL (AC-1 / T-1)", rows);
process.exit(allPass ? 0 : 1);
