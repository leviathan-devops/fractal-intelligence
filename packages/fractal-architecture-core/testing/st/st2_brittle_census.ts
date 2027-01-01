/**
 * testing/st/st2_brittle_census.ts — AST Brittle-Pattern Census (AC-2 / T-2).
 *
 * Final T-2 verification:
 *   1. Adversarial half: confirms `ast_arch_extractor.ts` detects injected
 *      wall-clock timer over proc, `Bun.sleepSync`, `while...sleep(50)`,
 *      `parseLooseJson`, XML `<callers` regex, and hard-copied `@fac/dataset`.
 *   2. Zero-misfire half: confirms `brain-core/` itself and `fac-py/src/fac_core/`
 *      pass the AST + `:8090` semantic gate with 0 brittle violations and 0 hard copies.
 *   3. Multi-repo T-2 gate: asserts 0 `sync_sleep_or_busy_poll`, 0 `stdout_or_xml_scrape`,
 *      0 sibling clones, and 0 hard-copied `@fac/*` directories across all 6 target repos.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  Effect,
  ScriptTestFailure,
  printStTable,
  withSandbox,
  type StRow,
} from "./harness";

const FAC_REPO = resolve(import.meta.dir, "..", "..");
const REPOS_ROOT = process.env.FRACTAL_REPOS_ROOT
  ? resolve(process.env.FRACTAL_REPOS_ROOT)
  : resolve(import.meta.dir, "..", "..", "..");
const BRAIN_CORE_DIR = join(import.meta.dir, "..", "..", "brain-core");
const FAC_PY_CORE_DIR = join(import.meta.dir, "..", "..", "fac-py", "src", "fac_core");

const scenarios: Effect.Effect<StRow, ScriptTestFailure>[] = [
  // 1. Adversarial half — injected brittle anti-patterns MUST all be extracted by real AST
  withSandbox((dir) =>
    Effect.tryPromise({
      try: async () => {
        const mod = await import(join(BRAIN_CORE_DIR, "src", "ast_arch_extractor.ts"));
        const badFile = join(dir, "bad_sample.ts");
        const sleepTok = ["Bun", ".sleepSync(50)"].join("");
        const looseTok = ["parse", "LooseJson"].join("");
        const idxTok = ["raw.", "index", "Of(\"{\")"].join("");
        const lastTok = ["raw.", "lastIndex", "Of(\"}\")"].join("");
        writeFileSync(
          badFile,
          [
            "export async function runBadProc(cmd: string[]) {",
            '  const proc = Bun.spawn(cmd, { stdout: "pipe" });',
            "  const timer = setTimeout(() => proc.kill(), 180000);",
            "  const raw = await new Response(proc.stdout).text();",
            "  clearTimeout(timer);",
            `  const start = ${idxTok};`,
            `  const end = ${lastTok};`,
            "  return JSON.parse(raw.slice(start, end + 1));",
            "}",
            "export async function pollBad() {",
            "  let done = false;",
            "  while (!done) {",
            `    ${sleepTok};`,
            "    await Bun.sleep(50);",
            "    done = true;",
            "  }",
            "}",
            "export function scrapeXml(xml: string) {",
            '  return /<callers\\s+count="(\\d+)">/.exec(xml);',
            "}",
            "export function callLoose(raw: string) {",
            `  return ${looseTok}(raw);`,
            "}",
          ].join("\n"),
        );
        const fakeRepo = join(dir, "fake_repo");
        mkdirSync(join(fakeRepo, "node_modules", "@fac", "dataset"), { recursive: true });

        const summary = await mod.extractAstCandidatesForRepos([dir, fakeRepo]);
        const kinds = new Set(summary.candidates.map((c: { kind: string }) => c.kind));
        const ok =
          kinds.has("wallclock_stream_timer") &&
          kinds.has("sync_sleep_or_busy_poll") &&
          kinds.has("stdout_or_xml_scrape") &&
          summary.hardCopies.length === 1;
        return {
          name: "adversarial-ast-catches-all-brittle",
          verdict: ok ? "PASS" : "FAIL",
          token: ok ? "BRITTLE_EXTRACTED" : "MISS_EXTRACTION",
          detail: `candidates=${summary.candidates.length} kinds=${[...kinds].join(",")} hardCopies=${summary.hardCopies.length}`,
        };
      },
      catch: (e) => new ScriptTestFailure("ST2_ADV_ERR", String(e)),
    }),
  ),

  // 2. Python AST extractor catches ev.wait(120.0) & while+time.sleep & XML regex
  withSandbox((dir) =>
    Effect.tryPromise({
      try: async () => {
        const mod = await import(join(BRAIN_CORE_DIR, "src", "ast_arch_extractor.ts"));
        const pyFile = join(dir, "bad_py.py");
        writeFileSync(
          pyFile,
          `
import re, time

def bad_acp_wait(ev, proc):
    ok = ev.wait(120.0)
    if not ok:
        proc.kill()

def bad_poll():
    while True:
        time.sleep(0.1)
        break

def bad_xml(stdout):
    return re.search(r'<callers count="(\\d+)">', stdout)
`,
        );
        const summary = await mod.extractAstCandidatesForRepos([dir]);
        const pyCandidates = summary.candidates.filter((c: { language: string }) => c.language === "py");
        const kinds = new Set(pyCandidates.map((c: { kind: string }) => c.kind));
        const ok =
          kinds.has("wallclock_stream_timer") &&
          kinds.has("sync_sleep_or_busy_poll") &&
          kinds.has("stdout_or_xml_scrape");
        return {
          name: "adversarial-py-ast-catches-all",
          verdict: ok ? "PASS" : "FAIL",
          token: ok ? "PY_BRITTLE_EXTRACTED" : "PY_MISS",
          detail: `pyCandidates=${pyCandidates.length} kinds=${[...kinds].join(",")}`,
        };
      },
      catch: (e) => new ScriptTestFailure("ST2_PY_ADV_ERR", String(e)),
    }),
  ),

  // 3. Wave-1 owned brain-core/ + fac-py/src/fac_core/ MUST pass live semantic arch gate (0 vetoes, 0 hard copies)
  Effect.tryPromise({
    try: async () => {
      const gateMod = await import(join(BRAIN_CORE_DIR, "src", "semantic_arch_gate.ts"));
      const res = await gateMod.runSemanticArchGateOnRepos([BRAIN_CORE_DIR, FAC_PY_CORE_DIR], {
        detectSiblingClones: false,
      });
      const ok = res.ok && res.exitCode === 0 && res.hardCopies.length === 0;
      return {
        name: "wave1-brain-core-and-fac-py-clean",
        verdict: ok ? "PASS" : "FAIL",
        token: res.verdict,
        detail: `files=${res.filesScanned} cands=${res.candidatesEvaluated} vetoed=${res.vetoedFindings.length} maxP=${res.maxProbBrittle.toFixed(3)} calls=${res.systemOneCalls}`,
      };
    },
    catch: (e) => new ScriptTestFailure("ST2_SELF_CLEAN_ERR", String(e)),
  }),

  // 4. Multi-repo T-2 gate (fail-closed if any required sibling checkout is missing;
  //    enforces 0 vetoed wallclock/sleep/scrape findings via live :8090 semantic gate, 0 clones, 0 hardCopies)
  Effect.tryPromise({
    try: async () => {
      const { existsSync } = await import("node:fs");
      const { runSemanticArchGateOnRepos } = await import(
        join(BRAIN_CORE_DIR, "src", "semantic_arch_gate.ts")
      );
      const expectedSiblings = [
        "fractal-intel-mcp",
        "fasb-cli",
        "fisb-cli",
        "fia-engine",
        "fia-fta-core",
        "fic-runtime-v2",
      ];
      const missingSiblings = expectedSiblings.filter((r) => !existsSync(join(REPOS_ROOT, r)));
      if (missingSiblings.length > 0) {
        return {
          name: "sibling-repo-zero-clones-and-hardcopies",
          verdict: "FAIL" as const,
          token: "MISSING_T2_TARGET_REPO",
          detail: `missing=${JSON.stringify(missingSiblings)} expected=${expectedSiblings.length}`,
        };
      }
      const targets = expectedSiblings.map((r) => join(REPOS_ROOT, r));
      const gateRes = await runSemanticArchGateOnRepos(targets, {
        detectSiblingClones: true,
      });
      const vetoedByKind: Record<string, number> = {};
      for (const vf of gateRes.vetoedFindings) {
        vetoedByKind[vf.candidate.kind] = (vetoedByKind[vf.candidate.kind] ?? 0) + 1;
      }
      const hardBannedWarnings = gateRes.allFindings.filter(
        (f) =>
          (f.vetoed || f.warning) &&
          (f.candidate.kind === "sync_sleep_or_busy_poll" ||
            f.candidate.kind === "stdout_or_xml_scrape"),
      );
      const ok =
        gateRes.ok &&
        gateRes.filesScanned > 0 &&
        gateRes.vetoedFindings.length === 0 &&
        hardBannedWarnings.length === 0 &&
        gateRes.hardCopies.length === 0 &&
        gateRes.siblingClones.length === 0;
      return {
        name: "sibling-repo-zero-clones-and-hardcopies",
        verdict: ok ? "PASS" : "FAIL",
        token: ok ? "SIBLING_CENSUS_CLEAN" : "SIBLING_BRITTLE_OR_CLONE_DETECTED",
        detail: `targets=${targets.length} files=${gateRes.filesScanned} cands=${gateRes.candidatesEvaluated} vetoed=${gateRes.vetoedFindings.length} hardBannedWarn=${hardBannedWarnings.length} vetoedByKind=${JSON.stringify(vetoedByKind)} clones=${gateRes.siblingClones.length} hardCopies=${gateRes.hardCopies.length}`,
      };
    },
    catch: (e) => new ScriptTestFailure("ST2_CENSUS_ERR", String(e)),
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

const allPass = printStTable("ST-2 · AST BRITTLE-PATTERN CENSUS (AC-2 / T-2)", rows);
process.exit(allPass ? 0 : 1);
