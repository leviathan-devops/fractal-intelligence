/**
 * testing/pbt/fasb_v22_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fasb-cli v2.2.
 *
 * Fuzzes live fasb-cli & @fac/brain-core exports directly (zero mocks):
 *   1. FASB-PBT-01: Paired .jesl.json + .md filename invariant (zero .jesl.md fusion)
 *   2. FASB-PBT-02: YAML hard-ban firewall rejects .yaml/.yml and frontmatter
 *   3. FASB-PBT-03: Telemetry counter initialization & FractalStreamEvent strict NDJSON roundtrip
 */
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import {
  JeslOutputGateError,
  NdjsonProtocolCorruptError,
  assertNoYamlWrite,
  bugPairFilenames,
  encodeFractalStreamEvent,
  makeFractalStreamEvent,
  parseFractalStreamEvent,
  slugifyBugCategory,
} from "@fac/brain-core";
import { createEmptyTelemetryCounters } from "../../src/contracts";
import { evaluateDogfoodProofPlane } from "../../src/e2e_dogfood_proof_plane";

const REPO_ROOT = Path.resolve(import.meta.dir, "../..");

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;

  const properties: any[] = [
    {
      id: "FASB-PBT-01-PAIRED-JESL-JSON-AND-MD-SPLIT",
      description: "bugPairFilenames always emits distinct .jesl.json + .md pair and never emits fused .jesl.md",
      boundaryCorpus: [
        { num: 1, category: "ROW_AS_PROOF" },
        { num: 42, category: "SILENT SWALLOW!!" },
        { num: 999, category: "WallClock Timeout / Poll" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          num: FastCheck.integer({ min: 1, max: 9999 }),
          category: FastCheck.stringMatching(/^[A-Za-z0-9 _/-]{3,28}$/),
        }),
      },
      extractAxes: (inp: { num: number; category: string }) => ({ num: inp.num, catLen: inp.category.length }),
      requiredSpreadAxes: ["num", "catLen"],
      execute: (inp: { num: number; category: string }) => {
        const bugId = `BUG-${String(inp.num).padStart(4, "0")}`;
        const slug = slugifyBugCategory(inp.category);
        const pair = bugPairFilenames(bugId, slug);
        return {
          jsonValid: pair.jsonName.endsWith(".jesl.json"),
          mdValid: pair.mdName.endsWith(".md") && !pair.mdName.endsWith(".jesl.md"),
          distinct: pair.jsonName !== pair.mdName,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.jsonValid) return "jsonFile must end with .jesl.json";
        if (!out.mdValid) return "mdFile must end with .md and never .jesl.md";
        if (!out.distinct) return "jsonFile and mdFile collided";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-FUSED-JESL-MD",
          description: "Mutant fusing .jesl.json and .md into forbidden .jesl.md artifact",
          mutantFn: (inp: { num: number; category: string }) => {
            const bugId = `BUG-${String(inp.num).padStart(4, "0")}`;
            const slug = slugifyBugCategory(inp.category);
            const pair = bugPairFilenames(bugId, slug);
            const fused = pair.mdName.replace(/\.md$/, ".jesl.md");
            return {
              jsonValid: fused.endsWith(".jesl.json"),
              mdValid: fused.endsWith(".md") && !fused.endsWith(".jesl.md"),
              distinct: pair.jsonName !== fused,
            };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FASB-PBT-02-YAML-OUTPUT-FIREWALL",
      description: "FASB JESL output gate blocks all YAML extensions & YAML frontmatter fail-closed",
      boundaryCorpus: [
        { stem: "bug_01", bad: true },
        { stem: "bug_02", bad: false },
        { stem: "audit_03", bad: true },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          stem: FastCheck.stringMatching(/^[a-z0-9_-]{3,16}$/),
          bad: FastCheck.boolean(),
        }),
      },
      extractAxes: (inp: { stem: string; bad: boolean }) => ({ len: inp.stem.length, bad: inp.bad ? 1 : 0 }),
      requiredSpreadAxes: ["len", "bad"],
      execute: (inp: { stem: string; bad: boolean }) => {
        let caught = false;
        try {
          if (inp.bad) {
            assertNoYamlWrite(`/tmp/${inp.stem}.yaml`, "key: value\n");
          } else {
            assertNoYamlWrite(`/tmp/${inp.stem}.jesl.json`, JSON.stringify({ id: inp.stem }));
          }
        } catch (err) {
          caught = err instanceof JeslOutputGateError;
        }
        return { bad: inp.bad, caught };
      },
      invariant: (_inp: any, out: any) => {
        if (out.bad && !out.caught) return "YAML write bypassed FASB output firewall";
        if (!out.bad && out.caught) return "Pure JSON falsely blocked by FASB output firewall";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-BYPASS-YAML-GATE",
          description: "Mutant swallowing JeslOutputGateError when YAML output write is attempted",
          mutantFn: (inp: { stem: string; bad: boolean }) => {
            let caught = false;
            try {
              if (inp.bad) {
                assertNoYamlWrite(`/tmp/${inp.stem}.yaml`, "key: value\n");
              } else {
                assertNoYamlWrite(`/tmp/${inp.stem}.jesl.json`, JSON.stringify({ id: inp.stem }));
              }
            } catch {
              caught = false;
            }
            return { bad: inp.bad, caught };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FASB-PBT-03-TELEMETRY-ZERO-INIT-AND-STRICT-NDJSON",
      description: "createEmptyTelemetryCounters starts strictly at 0 and NDJSON parser rejects malformed stdout frames",
      boundaryCorpus: [
        { stage: "stage0", cursor: 1 },
        { stage: "stage2", cursor: 50 },
        { stage: "stage3", cursor: 100 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          stage: FastCheck.constantFrom("stage0", "stage1", "stage2", "stage3"),
          cursor: FastCheck.integer({ min: 0, max: 1000 }),
        }),
      },
      extractAxes: (inp: { stage: string; cursor: number }) => ({
        stageIdx: ["stage0", "stage1", "stage2", "stage3"].indexOf(inp.stage),
        cursor: inp.cursor,
      }),
      requiredSpreadAxes: ["stageIdx", "cursor"],
      execute: (inp: { stage: string; cursor: number }) => {
        const t = createEmptyTelemetryCounters();
        const allZero = Object.values(t).every((v) => v === 0 || v === null || (Array.isArray(v) && v.length === 0));
        const wire = encodeFractalStreamEvent(
          makeFractalStreamEvent("progress", inp.stage, {}, inp.cursor),
        );
        const parsed = parseFractalStreamEvent(wire.trim());
        let badRejected = false;
        try {
          parseFractalStreamEvent("WARNING: loose text {not valid}");
        } catch (err) {
          badRejected = err instanceof NdjsonProtocolCorruptError;
        }
        return { allZero, matched: parsed.stage === inp.stage && parsed.cursor === inp.cursor, badRejected };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.allZero) return "Telemetry counters did not initialize to zero";
        if (!out.matched) return "NDJSON event roundtrip failed";
        if (!out.badRejected) return "Loose prose stdout escaped NdjsonProtocolCorruptError";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-LOOSE-STDOUT",
          description: "Mutant swallowing NdjsonProtocolCorruptError on loose brace-scraped stdout",
          mutantFn: (inp: { stage: string; cursor: number }) => {
            const t = createEmptyTelemetryCounters();
            const allZero = Object.values(t).every((v) => v === 0 || v === null || (Array.isArray(v) && v.length === 0));
            const wire = encodeFractalStreamEvent(
              makeFractalStreamEvent("progress", inp.stage, {}, inp.cursor),
            );
            const parsed = parseFractalStreamEvent(wire.trim());
            let badRejected = true;
            try {
              parseFractalStreamEvent("WARNING: loose text {not valid}");
            } catch {
              badRejected = false;
            }
            return { allZero, matched: parsed.stage === inp.stage && parsed.cursor === inp.cursor, badRejected };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FASB-PBT-04-DOGFOOD-PROOF-PLANE-FAIL-CLOSED",
      description: "evaluateDogfoodProofPlane fails closed with E2E_DOGFOOD_PROOF_MISSING when --require-dogfood lacks proof, and masks validMaskBit=false in static-triage mode",
      boundaryCorpus: [
        { mode: "require", claimedProd: true },
        { mode: "auto", claimedProd: true },
        { mode: "static-triage", claimedProd: false },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          mode: FastCheck.constantFrom("require", "auto", "static-triage"),
          claimedProd: FastCheck.boolean(),
        }),
      },
      extractAxes: (inp: { mode: string; claimedProd: boolean }) => ({
        modeIdx: ["require", "auto", "static-triage"].indexOf(inp.mode),
        claimed: inp.claimedProd ? 1 : 0,
      }),
      requiredSpreadAxes: ["modeIdx", "claimed"],
      execute: (inp: { mode: "require" | "auto" | "static-triage"; claimedProd: boolean }) => {
        const res = evaluateDogfoodProofPlane({
          targetDir: REPO_ROOT,
          runtimeProofPath: null,
          mode: inp.mode,
          claimedProd: inp.claimedProd,
        });
        const mustVeto = inp.mode === "require" || (inp.mode === "auto" && inp.claimedProd);
        return {
          mustVeto,
          vetoed: res.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" && res.status === "UNIT_ONLY_FAIL",
          honestlyMasked: res.validMaskBit === false && res.score === null && res.hardVeto === null,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.mustVeto && !out.vetoed) return "missing proof under require/claimed-prod failed to fire E2E_DOGFOOD_PROOF_MISSING";
        if (!out.mustVeto && !out.honestlyMasked) return "static-triage missing proof failed to honestly mask validMaskBit=false";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-SKIP-MISSING-DOGFOOD-VETO",
          description: "Mutant forcing static-triage mode to bypass --require-dogfood missing-proof veto",
          mutantFn: (inp: { mode: "require" | "auto" | "static-triage"; claimedProd: boolean }) => {
            const res = evaluateDogfoodProofPlane({
              targetDir: REPO_ROOT,
              runtimeProofPath: null,
              mode: "static-triage",
              claimedProd: false,
            });
            const mustVeto = inp.mode === "require" || (inp.mode === "auto" && inp.claimedProd);
            return {
              mustVeto,
              vetoed: res.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" && res.status === "UNIT_ONLY_FAIL",
              honestlyMasked: res.validMaskBit === false && res.score === null && res.hardVeto === null,
            };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 36 },
    },
    {
      id: "FASB-PBT-05-DOGFOOD-ANTI-HONOR-SYSTEM",
      description: "evaluateDogfoodProofPlane accepts live-PID disk-verified proofs and rejects honor-system fakes (unit_test_cli surface, missing pid, wrong live pid lstart, package.json/static .md artifact, bare pid boolean, forged future mtime, missing edited_file_path, missing negative-control evidence)",
      boundaryCorpus: [
        { flaw: "valid_proof" },
        { flaw: "unit_test_cli_surface" },
        { flaw: "missing_pid" },
        { flaw: "nonexistent_fake_pid" },
        { flaw: "wrong_live_pid_lstart" },
        { flaw: "package_json_artifact" },
        { flaw: "static_md_artifact" },
        { flaw: "bare_pid_bool" },
        { flaw: "future_mtime_forged" },
        { flaw: "missing_edited_file_path" },
        { flaw: "missing_neg_evidence" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          flaw: FastCheck.constantFrom(
            "valid_proof",
            "unit_test_cli_surface",
            "missing_pid",
            "nonexistent_fake_pid",
            "wrong_live_pid_lstart",
            "package_json_artifact",
            "static_md_artifact",
            "bare_pid_bool",
            "future_mtime_forged",
            "missing_edited_file_path",
            "missing_neg_evidence",
          ),
        }),
      },
      extractAxes: (inp: { flaw: string }) => ({
        flawIdx: [
          "valid_proof",
          "unit_test_cli_surface",
          "missing_pid",
          "nonexistent_fake_pid",
          "wrong_live_pid_lstart",
          "package_json_artifact",
          "static_md_artifact",
          "bare_pid_bool",
          "future_mtime_forged",
          "missing_edited_file_path",
          "missing_neg_evidence",
        ].indexOf(inp.flaw),
      }),
      requiredSpreadAxes: ["flawIdx"],
      execute: (inp: { flaw: string }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fasb-pbt-honor-"));
        try {
          const headProc = Bun.spawnSync(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"], { stdout: "pipe" });
          const headSha = new TextDecoder().decode(headProc.stdout).trim() || "0000000";
          const logFile = Path.join(tmp, "live_trace.log");
          Fs.writeFileSync(logFile, `pid=${process.pid} exit=0 verdict=RUNTIME_PROVEN\n`, "utf-8");
          const staticMdFile = Path.join(tmp, "BUILD-MPSE-01.md");
          Fs.writeFileSync(staticMdFile, "# Static Doc\n", "utf-8");
          const editedFile = Path.join(REPO_ROOT, "src/cli.ts");
          const editedMtimeMs = Math.floor(Fs.statSync(editedFile).mtimeMs);
          const psProc = Bun.spawnSync(["ps", "-p", String(process.pid), "-o", "etimes="], { stdout: "pipe" });
          const etimesSec = Number.parseInt(new TextDecoder().decode(psProc.stdout).trim(), 10);
          const liveLstartMs =
            Number.isFinite(etimesSec) && etimesSec >= 0
              ? Date.now() - etimesSec * 1000
              : Math.max(Date.now(), editedMtimeMs + 1000);
          const futureMs = Date.now() + 600_000;
          const doc: Record<string, unknown> = {
            schema: "fractal.e2e_dogfood_proof.v1",
            repo_head_sha: headSha,
            consumer_surface: inp.flaw === "unit_test_cli_surface" ? "unit_test_cli" : "cli_live",
            pid:
              inp.flaw === "missing_pid"
                ? undefined
                : inp.flaw === "nonexistent_fake_pid"
                  ? 999_999_999
                  : process.pid,
            pid_lstart_ge_mtime: true,
            pid_lstart_epoch_ms:
              inp.flaw === "bare_pid_bool"
                ? undefined
                : inp.flaw === "future_mtime_forged"
                  ? futureMs + 1000
                  : inp.flaw === "wrong_live_pid_lstart"
                    ? liveLstartMs - 60_000
                    : liveLstartMs,
            edited_file_mtime_ms:
              inp.flaw === "bare_pid_bool"
                ? undefined
                : inp.flaw === "future_mtime_forged"
                  ? futureMs
                  : editedMtimeMs,
            edited_file_path: inp.flaw === "missing_edited_file_path" ? "" : editedFile,
            negative_control_exit_code: 2,
            negative_control_cmd: inp.flaw === "missing_neg_evidence" ? "" : "fasb audit --spec",
            negative_control_evidence: inp.flaw === "missing_neg_evidence" ? "" : "FASB_INVALID_ARGS",
            out_of_band_artifacts: [
              inp.flaw === "package_json_artifact"
                ? "package.json"
                : inp.flaw === "static_md_artifact"
                  ? staticMdFile
                  : logFile,
            ],
            zombie_count: 0,
          };
          const proofFile = Path.join(tmp, "proof.json");
          Fs.writeFileSync(proofFile, JSON.stringify(doc), "utf-8");
          const res = evaluateDogfoodProofPlane({
            targetDir: REPO_ROOT,
            runtimeProofPath: proofFile,
            mode: "require",
            claimedProd: true,
          });
          return {
            expectValid: inp.flaw === "valid_proof",
            accepted: res.status === "RUNTIME_PROVEN" && res.hardVeto === null && res.gatesPassed === 5,
            rejected: res.status === "UNIT_ONLY_FAIL" && res.hardVeto === "E2E_DOGFOOD_PROOF_MISSING",
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (out.expectValid && !out.accepted) return "valid disk-verified live dogfood proof was falsely rejected";
        if (!out.expectValid && !out.rejected) return "honor-system forged dogfood proof bypassed E2E_DOGFOOD_PROOF_MISSING";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-HONOR-SYSTEM-PROOF",
          description: "Mutant accepting forged honor-system dogfood proof as RUNTIME_PROVEN",
          mutantFn: (inp: { flaw: string }) => ({
            expectValid: inp.flaw === "valid_proof",
            accepted: true,
            rejected: false,
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 11, L1_SESSION: 30 },
    },
    {
      id: "FASB-PBT-06-ANTIBYPASS-TOY-UNIT-AND-PBT-RECEIPT-GATES",
      description: "evaluateDogfoodProofPlane rejects TOY_FIXTURE_DOGFOOD_SUBSTITUTION, UNIT_TEST_SUBSTITUTION_BANNED, EMPTY_SEED_BLAST_THEATER, and forged/failed mpse-pbt-v1 receipts while accepting genuine multi-file + valid PBT receipts",
      boundaryCorpus: [
        { scenario: "valid_multi_file_plus_pbt" },
        { scenario: "toy_1file_0bugs_substitution" },
        { scenario: "banned_unit_runner_cmd" },
        { scenario: "empty_seed_blast_only" },
        { scenario: "forged_pbt_failed_verdict" },
        { scenario: "forged_pbt_escaped_mutant" },
        { scenario: "forged_pbt_zero_mutants" },
        { scenario: "forged_pbt_missing_version" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          scenario: FastCheck.constantFrom(
            "valid_multi_file_plus_pbt",
            "toy_1file_0bugs_substitution",
            "banned_unit_runner_cmd",
            "empty_seed_blast_only",
            "forged_pbt_failed_verdict",
            "forged_pbt_escaped_mutant",
            "forged_pbt_zero_mutants",
            "forged_pbt_missing_version",
          ),
        }),
      },
      extractAxes: (inp: { scenario: string }) => ({
        scenIdx: [
          "valid_multi_file_plus_pbt",
          "toy_1file_0bugs_substitution",
          "banned_unit_runner_cmd",
          "empty_seed_blast_only",
          "forged_pbt_failed_verdict",
          "forged_pbt_escaped_mutant",
          "forged_pbt_zero_mutants",
          "forged_pbt_missing_version",
        ].indexOf(inp.scenario),
      }),
      requiredSpreadAxes: ["scenIdx"],
      execute: (inp: { scenario: string }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fasb-pbt-antibypass-"));
        try {
          const headProc = Bun.spawnSync(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"], { stdout: "pipe" });
          const headSha = new TextDecoder().decode(headProc.stdout).trim() || "0000000";
          const editedFile = Path.join(REPO_ROOT, "src/cli.ts");
          const editedMtimeMs = Math.floor(Fs.statSync(editedFile).mtimeMs);
          const psProc = Bun.spawnSync(["ps", "-p", String(process.pid), "-o", "etimes="], { stdout: "pipe" });
          const etimesSec = Number.parseInt(new TextDecoder().decode(psProc.stdout).trim(), 10);
          const liveLstartMs = Number.isFinite(etimesSec) && etimesSec >= 0 ? Date.now() - etimesSec * 1000 : Date.now();

          const realAuditJson = Path.join(tmp, "real_audit.json");
          Fs.writeFileSync(
            realAuditJson,
            JSON.stringify({
              schema: "fasb.audit_receipt.v2",
              verdict: { status: "SHIP_BLOCKED", atomicBugCount: 4 },
              astCensus: { totalProdFiles: 135, coveredFiles: 135 },
            }),
            "utf-8",
          );
          const toyAuditJson = Path.join(tmp, "toy_audit.json");
          Fs.writeFileSync(
            toyAuditJson,
            JSON.stringify({
              schema: "fasb.audit_receipt.v2",
              verdict: { status: "FRACTAL_VERIFIED", atomicBugCount: 0 },
              astCensus: { totalProdFiles: 1, coveredFiles: 1 },
            }),
            "utf-8",
          );
          const emptyBlastJson = Path.join(tmp, "empty_blast.json");
          Fs.writeFileSync(
            emptyBlastJson,
            JSON.stringify({
              schema: "fasb.blast.v2",
              status: "ok",
              seedCount: 0,
              aggregate: { totalImpacted: 0 },
            }),
            "utf-8",
          );
          const validPbtJson = Path.join(tmp, "valid_pbt.json");
          Fs.writeFileSync(
            validPbtJson,
            JSON.stringify({
              receiptVersion: "mpse-pbt-v1",
              overallVerdict: "PASS",
              totalTrials: 200,
              totalCounterexamples: 0,
              totalContradictions: 0,
              totalMutantsTested: 5,
              totalMutantsCaught: 5,
              chainValid: true,
              receiptSha256: "a".repeat(64),
            }),
            "utf-8",
          );
          const failedPbtJson = Path.join(tmp, "failed_pbt.json");
          Fs.writeFileSync(
            failedPbtJson,
            JSON.stringify({
              receiptVersion: "mpse-pbt-v1",
              overallVerdict: "FAIL",
              totalTrials: 200,
              totalCounterexamples: 1,
              totalContradictions: 0,
              totalMutantsTested: 5,
              totalMutantsCaught: 5,
              chainValid: true,
              receiptSha256: "b".repeat(64),
            }),
            "utf-8",
          );
          const mutantEscapedPbtJson = Path.join(tmp, "mutant_escaped_pbt.json");
          Fs.writeFileSync(
            mutantEscapedPbtJson,
            JSON.stringify({
              receiptVersion: "mpse-pbt-v1",
              overallVerdict: "PASS",
              totalTrials: 200,
              totalCounterexamples: 0,
              totalContradictions: 0,
              totalMutantsTested: 5,
              totalMutantsCaught: 3,
              chainValid: true,
              receiptSha256: "c".repeat(64),
            }),
            "utf-8",
          );
          const zeroMutantPbtJson = Path.join(tmp, "zero_mutant_pbt.json");
          Fs.writeFileSync(
            zeroMutantPbtJson,
            JSON.stringify({
              receiptVersion: "mpse-pbt-v1",
              overallVerdict: "PASS",
              totalTrials: 200,
              totalCounterexamples: 0,
              totalContradictions: 0,
              totalMutantsTested: 0,
              totalMutantsCaught: 0,
              chainValid: true,
              receiptSha256: "d".repeat(64),
            }),
            "utf-8",
          );
          const missingVersionPbtJson = Path.join(tmp, "missing_version_pbt.json");
          Fs.writeFileSync(
            missingVersionPbtJson,
            JSON.stringify({ overallVerdict: "PASS" }),
            "utf-8",
          );

          const artifactsByScenario: Record<string, string[]> = {
            valid_multi_file_plus_pbt: [realAuditJson, validPbtJson],
            toy_1file_0bugs_substitution: [toyAuditJson],
            banned_unit_runner_cmd: [realAuditJson],
            empty_seed_blast_only: [emptyBlastJson],
            forged_pbt_failed_verdict: [realAuditJson, failedPbtJson],
            forged_pbt_escaped_mutant: [realAuditJson, mutantEscapedPbtJson],
            forged_pbt_zero_mutants: [realAuditJson, zeroMutantPbtJson],
            forged_pbt_missing_version: [realAuditJson, missingVersionPbtJson],
          };
          const negCmd =
            inp.scenario === "banned_unit_runner_cmd"
              ? "bun test tests/unit_mock.test.ts"
              : "fasb audit --spec /nonexistent";
          const doc = {
            schema: "fractal.e2e_dogfood_proof.v1",
            repo_head_sha: headSha,
            consumer_surface: "cli_live_pbt",
            pid: process.pid,
            pid_lstart_ge_mtime: true,
            pid_lstart_epoch_ms: liveLstartMs,
            edited_file_mtime_ms: editedMtimeMs,
            edited_file_path: editedFile,
            negative_control_exit_code: 2,
            negative_control_cmd: negCmd,
            negative_control_evidence: "FASB_INVALID_ARGS",
            out_of_band_artifacts: artifactsByScenario[inp.scenario],
            zombie_count: 0,
          };
          const proofFile = Path.join(tmp, "proof.json");
          Fs.writeFileSync(proofFile, JSON.stringify(doc), "utf-8");
          const res = evaluateDogfoodProofPlane({
            targetDir: REPO_ROOT,
            runtimeProofPath: proofFile,
            mode: "require",
            claimedProd: true,
          });
          const reasonBlob = res.reasons.join(" | ");
          const expectedTokenByScenario: Record<string, string> = {
            toy_1file_0bugs_substitution: "TOY_FIXTURE_DOGFOOD_SUBSTITUTION",
            banned_unit_runner_cmd: "UNIT_TEST_SUBSTITUTION_BANNED",
            empty_seed_blast_only: "EMPTY_SEED_BLAST_THEATER",
            forged_pbt_failed_verdict: "PBT_PROOF_THEATER_OR_FAILED",
            forged_pbt_escaped_mutant: "PBT_PROOF_THEATER_OR_FAILED",
            forged_pbt_zero_mutants: "PBT_PROOF_THEATER_OR_FAILED",
            forged_pbt_missing_version: "PBT_PROOF_THEATER_OR_FAILED",
          };
          const expectedToken = expectedTokenByScenario[inp.scenario] ?? "";
          return {
            expectValid: inp.scenario === "valid_multi_file_plus_pbt",
            accepted: res.status === "RUNTIME_PROVEN" && res.hardVeto === null && res.gatesPassed === 5,
            rejectedWithToken:
              res.status === "UNIT_ONLY_FAIL" &&
              res.hardVeto === "E2E_DOGFOOD_PROOF_MISSING" &&
              (expectedToken.length === 0 || reasonBlob.includes(expectedToken)),
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (inp: { scenario: string }, out: any) => {
        if (out.expectValid && !out.accepted) return "valid multi-file + mpse-pbt-v1 proof was falsely rejected";
        if (!out.expectValid && !out.rejectedWithToken) {
          return `anti-bypass scenario '${inp.scenario}' escaped expected named fail-closed token`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-TOY-AND-UNIT-THEATER",
          description: "Mutant accepting toy 1-file receipts, unit-test runners, and failed PBT receipts as RUNTIME_PROVEN",
          mutantFn: (inp: { scenario: string }) => ({
            expectValid: inp.scenario === "valid_multi_file_plus_pbt",
            accepted: true,
            rejectedWithToken: false,
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 8, L1_SESSION: 30 },
    },
    {
      id: "FASB-PBT-07-BLAST-REQUIRE-SEEDS-NONEMPTY-GATE",
      description: "Live `fasb blast --require-seeds` CLI exits 2 with FASB_BLAST_EMPTY_SEEDS on 0-seed graphs and exits 0 with seedCount>=1 & totalImpacted>=1 on seeded graphs",
      boundaryCorpus: [
        { seedCount: 0, chainLen: 3 },
        { seedCount: 1, chainLen: 4 },
        { seedCount: 2, chainLen: 5 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          seedCount: FastCheck.integer({ min: 0, max: 3 }),
          chainLen: FastCheck.integer({ min: 2, max: 6 }),
        }),
      },
      extractAxes: (inp: { seedCount: number; chainLen: number }) => ({
        seeds: inp.seedCount,
        chainLen: inp.chainLen,
      }),
      requiredSpreadAxes: ["seeds", "chainLen"],
      execute: (inp: { seedCount: number; chainLen: number }) => {
        const tmp = Fs.mkdtempSync(Path.join(Os.tmpdir(), "fasb-pbt-blast-"));
        try {
          const nodes: string[] = [];
          const edges: Array<{ source: string; target: string; line: number; importSpec: string; kind: string }> = [];
          for (let i = 0; i < inp.chainLen; i++) {
            nodes.push(`src/mod_${i}.ts`);
            if (i > 0) {
              edges.push({
                source: `src/mod_${i}.ts`,
                target: `src/mod_${i - 1}.ts`,
                line: i + 1,
                importSpec: `./mod_${i - 1}`,
                kind: "import",
              });
            }
          }
          const bugAnnotations = Array.from({ length: Math.min(inp.seedCount, nodes.length) }, (_, idx) => ({
            node: nodes[idx]!,
            bugId: `BUG-${String(idx + 1).padStart(4, "0")}`,
          }));
          Fs.writeFileSync(
            Path.join(tmp, "graphify_bugs.json"),
            JSON.stringify({ nodes, edges, bugAnnotations, cycleNodes: [] }, null, 2),
            "utf-8",
          );
          const proc = Bun.spawnSync(
            [Path.join(REPO_ROOT, "bin/fasb"), "blast", tmp, "--require-seeds"],
            { stdout: "pipe", stderr: "pipe" },
          );
          const stdout = new TextDecoder().decode(proc.stdout).trim();
          const payload = JSON.parse(stdout) as Record<string, any>;
          const perSeedList = Array.isArray(payload.perSeed) ? (payload.perSeed as Array<{ totalImpacted?: number }>) : [];
          const maxPerSeedImpacted = perSeedList.reduce((acc, s) => Math.max(acc, Number(s?.totalImpacted ?? 0)), 0);
          return {
            expectBlocked: inp.seedCount === 0,
            exitCode: proc.exitCode,
            ok: payload.ok === true,
            errorCode: String(payload.errorCode ?? ""),
            seedCount: Number(payload.seedCount ?? -1),
            totalImpacted: Math.max(Number(payload.aggregate?.totalImpacted ?? -1), maxPerSeedImpacted),
            exercised: payload.exercisedGraphPropagation === true,
          };
        } finally {
          Fs.rmSync(tmp, { recursive: true, force: true });
        }
      },
      invariant: (_inp: any, out: any) => {
        if (out.expectBlocked) {
          if (out.exitCode !== 2 || out.ok || out.errorCode !== "FASB_BLAST_EMPTY_SEEDS") {
            return `0-seed blast --require-seeds escaped fail-closed (exit=${out.exitCode}, err=${out.errorCode})`;
          }
        } else {
          if (out.exitCode !== 0 || !out.ok || !out.exercised || out.seedCount < 1 || out.totalImpacted < 1) {
            return `seeded blast --require-seeds failed unexpectedly (exit=${out.exitCode}, seeds=${out.seedCount}, impacted=${out.totalImpacted})`;
          }
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-EMPTY-SEED-BLAST-EXIT0",
          description: "Legacy BYPASS-02 bug exiting 0 on 0-seed empty blast even with --require-seeds",
          mutantFn: (inp: { seedCount: number }) => ({
            expectBlocked: inp.seedCount === 0,
            exitCode: 0,
            ok: true,
            errorCode: "",
            seedCount: inp.seedCount,
            totalImpacted: inp.seedCount > 0 ? 2 : 0,
            exercised: inp.seedCount > 0,
          }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 8 },
    },
  ];

  return { properties };
}
