/**
 * testing/pbt/fractal_intel_mcp_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fractal-intel-mcp.
 *
 * Fuzzes real production modules directly (zero mocks):
 *   1. FIMCP-PBT-01: DecisionMatrix -Infinity hard-veto dominance across randomized tensors
 *   2. FIMCP-PBT-02: OutputFirewall YAML_FORBIDDEN + 32768B inline spill cap invariants
 *   3. FIMCP-PBT-03: ToolValidator path confinement, forbidden roots & NUL-byte fail-closed guards
 *   4. FIMCP-PBT-04: MCP CLI --help / -h / --version fast exit-0 (no stdio hang)
 * Every property carries an adversarial mutation probe proving 100% mutant catch rate.
 */
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { runFacEval } from "../../src/fac_sdk_bridge";
import { finalizeEnvelope, scanForYamlViolations } from "../../src/output_firewall";
import { assertSafePath } from "../../src/tool_validator";
import { handleCliFlags } from "../../src/mcp_server";
import { CANONICAL_JOBS_DB_NAME, FiMcpError, INLINE_PAYLOAD_CAP_BYTES, LEGACY_JOBS_DB_ALIAS } from "../../src/contracts";
import { Database } from "bun:sqlite";
import { JobStore } from "../../src/job_store";

const FORBIDDEN_ROOTS = ["/etc/shadow", "/etc/gshadow", "/proc/self/environ", "/sys/kernel/notes", "/root/.bashrc"];
const HARD_VETOES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "HOOK_CWD_DEFECT"];

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;
  const spillTmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fimcp-pbt-spill-"));

  const properties: any[] = [
    {
      id: "FIMCP-PBT-01-DECISION-MATRIX-HARD-VETO-DOMINANCE",
      description: "Any non-empty hard_vetoes dominates arbitrary valid tensors and high semantic scores with HARD_DENY -Infinity",
      boundaryCorpus: [
        { veto: "EXERCISED_EMPTY", v0: 0.99, v1: 0.50, sem: 1.0 },
        { veto: "ROW_AS_PROOF", v0: 0.10, v1: 0.90, sem: 0.99 },
        { veto: "SELF_MIRROR_THEATER", v0: 0.42, v1: 0.88, sem: 0.85 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...HARD_VETOES),
          v0: FastCheck.integer({ min: 1, max: 45 }).map((n: number) => n / 100),
          v1: FastCheck.integer({ min: 55, max: 99 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { v0: number; v1: number; sem: number }) => ({
        spread: Math.round((inp.v1 - inp.v0) * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["spread", "sem"],
      execute: async (inp: { veto: string; v0: number; v1: number; sem: number }) => {
        const res = await runFacEval("matrix", {
          proof_class: "RUNTIME_PROVEN",
          hard_vetoes: [inp.veto],
          semantic_score: inp.sem,
          tensor: {
            axes: ["SIG"],
            scales: ["s0", "s1"],
            cells: [
              { axis: "SIG", scale: "s0", value: inp.v0, valid: true, source: "pbt0" },
              { axis: "SIG", scale: "s1", value: inp.v1, valid: true, source: "pbt1" },
            ],
          },
        });
        return { ok: res.ok, action: res.data.action, score: res.data.score, codes: res.data.codes };
      },
      invariant: (inp: { veto: string }, out: any) => {
        if (out.ok !== false) return `expected ok=false under hard veto ${inp.veto}`;
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (out.score !== "-Infinity") return `expected -Infinity score, got ${out.score}`;
        if (!Array.isArray(out.codes) || !out.codes.includes(inp.veto)) {
          return `missing veto code ${inp.veto} in ${JSON.stringify(out.codes)}`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-DROP-HARD-VETO-FINITE-ALLOW",
          description: "Mutant returning finite ALLOW despite hard veto",
          mutantFn: (inp: { sem: number }) => ({ ok: true, action: "ALLOW", score: String(inp.sem), codes: [] }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIMCP-PBT-02-OUTPUT-FIREWALL-YAML-AND-SPILL",
      description: "OutputFirewall rejects arbitrary .yaml/.yml/.jesl.md artifacts and spills >32768B payloads cleanly",
      boundaryCorpus: [
        { stem: "config", ext: ".yaml", padBytes: 64 },
        { stem: "card", ext: ".jesl.md", padBytes: 40000 },
        { stem: "rules", ext: ".yml", padBytes: 35000 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          stem: FastCheck.stringMatching(/^[a-z][a-z0-9_-]{2,14}$/),
          ext: FastCheck.constantFrom(".yaml", ".yml", ".jesl.md"),
          padBytes: FastCheck.integer({ min: 16, max: 42000 }),
        }),
      },
      extractAxes: (inp: { stem: string; padBytes: number }) => ({
        stem_len: inp.stem.length,
        pad_bytes: inp.padBytes,
      }),
      requiredSpreadAxes: ["stem_len", "pad_bytes"],
      execute: (inp: { stem: string; ext: string; padBytes: number }) => {
        const badPath = `/tmp/${inp.stem}${inp.ext}`;
        const yamlHits = scanForYamlViolations({ output_path: badPath });
        const env = finalizeEnvelope({
          tool: "fi_fac_query",
          ok: true,
          elapsedMs: 1.2,
          errorToken: null,
          data: { payload: "A".repeat(inp.padBytes) },
          artifactsDir: spillTmp,
        });
        return {
          yamlHitCount: yamlHits.length,
          inlineBytes: Buffer.byteLength(env.json, "utf8"),
          spilled: env.envelope.artifact_uris.length > 0,
          ok: env.envelope.ok,
        };
      },
      invariant: (inp: { padBytes: number }, out: any) => {
        if (out.yamlHitCount < 1) return `YAML_FORBIDDEN failed to catch ${inp.padBytes}`;
        if (!out.ok) return `valid non-YAML payload failed firewall`;
        if (out.inlineBytes > INLINE_PAYLOAD_CAP_BYTES) {
          return `inline envelope exceeded cap: ${out.inlineBytes} > ${INLINE_PAYLOAD_CAP_BYTES}`;
        }
        if (inp.padBytes > INLINE_PAYLOAD_CAP_BYTES && !out.spilled) {
          return `payload of ${inp.padBytes}B did not spill to artifact_uris`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-YAML-BYPASS",
          description: "Mutant failing to flag .yaml/.jesl.md paths",
          mutantFn: () => ({ yamlHitCount: 0, inlineBytes: 128, spilled: false, ok: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIMCP-PBT-03-TOOL-VALIDATOR-PATH-CONFINEMENT",
      description: "ToolValidator rejects forbidden roots, NUL bytes, and YAML paths while allowing valid /tmp JSON paths",
      boundaryCorpus: [
        { forbidden: "/etc/shadow", safeStem: "probe_a" },
        { forbidden: "/root/.bashrc", safeStem: "probe_b" },
        { forbidden: "/proc/self/environ", safeStem: "probe_c" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          forbidden: FastCheck.constantFrom(...FORBIDDEN_ROOTS),
          safeStem: FastCheck.stringMatching(/^[a-z][a-z0-9_]{2,16}$/),
        }),
      },
      extractAxes: (inp: { forbidden: string; safeStem: string }) => ({
        forb_len: inp.forbidden.length,
        stem_len: inp.safeStem.length,
      }),
      requiredSpreadAxes: ["forb_len", "stem_len"],
      execute: (inp: { forbidden: string; safeStem: string }) => {
        let forbiddenCode = "NONE";
        try {
          assertSafePath(inp.forbidden, "path", { mustExist: false });
        } catch (err: any) {
          forbiddenCode = String(err?.token ?? err?.code ?? "ERR");
        }
        let nulCode = "NONE";
        try {
          assertSafePath(`/tmp/${inp.safeStem}\0.json`, "path", { mustExist: false });
        } catch (err: any) {
          nulCode = String(err?.token ?? err?.code ?? "ERR");
        }
        const safePath = assertSafePath(`/tmp/${inp.safeStem}.json`, "path", { mustExist: false });
        return { forbiddenCode, nulCode, safeOk: safePath.endsWith(`${inp.safeStem}.json`) };
      },
      invariant: (_inp: any, out: any) => {
        if (out.forbiddenCode !== "FI_MCP_PATH_OUT_OF_BOUNDS") {
          return `expected FI_MCP_PATH_OUT_OF_BOUNDS, got ${out.forbiddenCode}`;
        }
        if (out.nulCode !== "FI_MCP_INVALID_INPUT") {
          return `expected FI_MCP_INVALID_INPUT on NUL byte, got ${out.nulCode}`;
        }
        if (!out.safeOk) return `valid /tmp json path rejected`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-PERMIT-FORBIDDEN-ROOT",
          description: "Mutant allowing /etc/shadow path access",
          mutantFn: () => ({ forbiddenCode: "NONE", nulCode: "FI_MCP_INVALID_INPUT", safeOk: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FIMCP-PBT-04-CLI-FLAGS-NON-BLOCKING",
      description: "handleCliFlags returns exit 0 on --help/-h/--version/-v and null on normal stdio launch",
      boundaryCorpus: [
        { flag: "--help", expectExit: 0 },
        { flag: "-h", expectExit: 0 },
        { flag: "--version", expectExit: 0 },
        { flag: "--stdio", expectExit: null },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.oneof(
          FastCheck.record({
            flag: FastCheck.constantFrom("--help", "-h", "--version", "-v"),
            expectExit: FastCheck.constant(0),
          }),
          FastCheck.record({
            flag: FastCheck.stringMatching(/^--[a-z]{4,10}$/).filter((s: string) => s !== "--help" && s !== "--version"),
            expectExit: FastCheck.constant(null),
          }),
        ),
      },
      extractAxes: (inp: { flag: string; expectExit: number | null }) => ({
        flag_len: inp.flag.length,
        is_exit: inp.expectExit === 0 ? 1 : 0,
      }),
      requiredSpreadAxes: ["flag_len", "is_exit"],
      execute: (inp: { flag: string }) => {
        const origWrite = process.stdout.write.bind(process.stdout);
        let captured = "";
        (process.stdout as any).write = (chunk: string) => {
          captured += String(chunk);
          return true;
        };
        try {
          const code = handleCliFlags([inp.flag]);
          return { code, hasOutput: captured.length > 0 };
        } finally {
          process.stdout.write = origWrite;
        }
      },
      invariant: (inp: { expectExit: number | null }, out: any) => {
        if (out.code !== inp.expectExit) return `expected exit=${inp.expectExit}, got ${out.code}`;
        if (inp.expectExit === 0 && !out.hasOutput) return `expected usage/version text on stdout`;
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-HELP-HANGS-STDIO",
          description: "Legacy bug where --help returns null and hangs waiting on stdin",
          mutantFn: () => ({ code: null, hasOutput: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 4, L1_SESSION: 40 },
    },
    {
      id: "FIMCP-PBT-05-LEGACY-QUARANTINE-VS-CANONICAL-FAIL-CLOSED",
      description: "Corrupt legacy runs.sqlite is safely quarantined with FI_MCP_LEGACY_MIGRATION_QUARANTINED, corrupt canonical fractal_jobs.sqlite fails closed with FI_MCP_SQLITE_CORRUPT, and canonical write failure preserves healthy legacy runs.sqlite",
      boundaryCorpus: [
        { payloadLen: 32, targetKind: "corrupt_legacy" },
        { payloadLen: 96, targetKind: "corrupt_canonical" },
        { payloadLen: 48, targetKind: "canonical_write_fail_healthy_legacy" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          payloadLen: FastCheck.integer({ min: 16, max: 256 }),
          targetKind: FastCheck.constantFrom("corrupt_legacy", "corrupt_canonical", "canonical_write_fail_healthy_legacy"),
        }),
      },
      extractAxes: (inp: { payloadLen: number; targetKind: string }) => ({
        plen: inp.payloadLen,
        kindCode: inp.targetKind === "corrupt_legacy" ? 1 : inp.targetKind === "corrupt_canonical" ? 2 : 3,
      }),
      requiredSpreadAxes: ["plen", "kindCode"],
      execute: (inp: { payloadLen: number; targetKind: "corrupt_legacy" | "corrupt_canonical" | "canonical_write_fail_healthy_legacy" }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fimcp-pbt-mig-"));
        try {
          const garbage = `NOT_SQLITE_HEADER_${"X".repeat(inp.payloadLen)}`;
          const canonicalPath = Path.join(tmp, CANONICAL_JOBS_DB_NAME);
          const legacyPath = Path.join(tmp, LEGACY_JOBS_DB_ALIAS);
          if (inp.targetKind === "corrupt_legacy") {
            Fs.writeFileSync(legacyPath, garbage, "utf-8");
            const store = new JobStore(canonicalPath);
            try {
              const warn = store.getLegacyMigrationWarning();
              const quarantinedFiles = Fs.readdirSync(tmp).filter((f) => f.startsWith(`${LEGACY_JOBS_DB_ALIAS}.corrupt.`));
              const legacyStillPresent = Fs.existsSync(legacyPath);
              store.createJob({
                run_id: "pbt-run-1",
                tool_name: "fi_fasb_audit",
                target_path: "/tmp/t",
                out_dir: "/tmp/o",
              });
              const row = store.getJob("pbt-run-1");
              return {
                targetKind: inp.targetKind,
                bootOk: Boolean(row && row.run_id === "pbt-run-1"),
                warningCode: warn?.code ?? "NONE",
                quarantined: quarantinedFiles.length === 1 && !legacyStillPresent,
                legacyPreserved: legacyStillPresent,
                errorToken: "NONE",
              };
            } finally {
              store.close();
            }
          } else if (inp.targetKind === "canonical_write_fail_healthy_legacy") {
            const legDb = new Database(legacyPath, { create: true });
            legDb.exec("CREATE TABLE fi_jobs (run_id TEXT PRIMARY KEY, tool_name TEXT, target_path TEXT, out_dir TEXT, pid INTEGER, status TEXT, exit_code INTEGER, verdict_status TEXT, atomic_bug_count INTEGER, matrix_score REAL, receipt_path TEXT, error_token TEXT, started_at TEXT, updated_at TEXT);");
            legDb.query("INSERT INTO fi_jobs VALUES (?, 'fi_fasb_audit', '/tmp/t', '/tmp/o', 1, 'DONE', 0, 'FRACTAL_VERIFIED', 0, 0.9, '/tmp/r', NULL, '2026-01-01', '2026-01-01')").run(`leg-${inp.payloadLen}`);
            legDb.close();
            const canDb = new Database(canonicalPath, { create: true });
            canDb.exec("CREATE TABLE fi_jobs (run_id TEXT PRIMARY KEY, tool_name TEXT, target_path TEXT, out_dir TEXT, pid INTEGER, status TEXT, exit_code INTEGER, verdict_status TEXT, atomic_bug_count INTEGER, matrix_score REAL, receipt_path TEXT, error_token TEXT, started_at TEXT, updated_at TEXT); CREATE TABLE fi_job_events (event_id INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT, stage TEXT, message TEXT, created_at TEXT); CREATE TRIGGER fail_ins BEFORE INSERT ON fi_jobs BEGIN SELECT RAISE(ABORT, 'CANON_WRITE_ABORT'); END;");
            canDb.close();
            let errorToken = "NONE";
            try {
              const store = new JobStore(canonicalPath);
              store.close();
            } catch (err: any) {
              errorToken = err instanceof FiMcpError ? err.token : String(err?.token ?? "ERR");
            }
            const quarantinedFiles = Fs.readdirSync(tmp).filter((f) => f.startsWith(`${LEGACY_JOBS_DB_ALIAS}.corrupt.`));
            return {
              targetKind: inp.targetKind,
              bootOk: false,
              warningCode: "NONE",
              quarantined: quarantinedFiles.length > 0,
              legacyPreserved: Fs.existsSync(legacyPath),
              errorToken,
            };
          } else {
            Fs.writeFileSync(canonicalPath, garbage, "utf-8");
            let errorToken = "NONE";
            try {
              const store = new JobStore(canonicalPath);
              store.close();
            } catch (err: any) {
              errorToken = err instanceof FiMcpError ? err.token : String(err?.token ?? "ERR");
            }
            return {
              targetKind: inp.targetKind,
              bootOk: false,
              warningCode: "NONE",
              quarantined: false,
              legacyPreserved: false,
              errorToken,
            };
          }
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (out.targetKind === "corrupt_legacy") {
          if (!out.bootOk) return "corrupt legacy runs.sqlite bricked canonical fractal_jobs.sqlite boot";
          if (out.warningCode !== "FI_MCP_LEGACY_MIGRATION_QUARANTINED") {
            return `expected FI_MCP_LEGACY_MIGRATION_QUARANTINED, got ${out.warningCode}`;
          }
          if (!out.quarantined) return "corrupt legacy runs.sqlite was not quarantined off canonical alias path";
        } else if (out.targetKind === "canonical_write_fail_healthy_legacy") {
          if (out.errorToken !== "FI_MCP_SQLITE_CORRUPT") {
            return `canonical write failure escaped FI_MCP_SQLITE_CORRUPT (got ${out.errorToken})`;
          }
          if (!out.legacyPreserved || out.quarantined) {
            return "canonical write failure wrongly quarantined healthy legacy runs.sqlite";
          }
        } else {
          if (out.errorToken !== "FI_MCP_SQLITE_CORRUPT") {
            return `corrupt canonical fractal_jobs.sqlite escaped FI_MCP_SQLITE_CORRUPT (got ${out.errorToken})`;
          }
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-BRICK-ON-CORRUPT-LEGACY",
          description: "Legacy AR-LEGACY-MIGRATION-BOOT-BRICK bug crashing startup on corrupt runs.sqlite",
          mutantFn: (inp: { targetKind: string }) => ({
            targetKind: inp.targetKind,
            bootOk: false,
            warningCode: "NONE",
            quarantined: false,
            legacyPreserved: false,
            errorToken: "FI_MCP_SQLITE_CORRUPT",
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 30 },
    },
  ];

  return { properties };
}
