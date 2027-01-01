import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import { Database } from "bun:sqlite";
import { partitionInto250kShards } from "@fac/brain-core";
import { chunkShardFilesForReview, parseVirtualFileSlice } from "../src/stage2_thanatos_kernel";
import { runStage1SopkFilter } from "@fac/brain-core";
import type { Stage0InputCard } from "../src/contracts";

function makeTempDir(prefix: string): string {
  return Fs.mkdtempSync(Path.join(Os.tmpdir(), prefix));
}

describe("Wave 6 operator-Scale Hardening Invariants (fisb-cli)", () => {
  test("H2: N=10 concurrent SQLite WAL writers achieve 0 SQLITE_BUSY / 0 false FISB_SCOPE_CORRUPT", async () => {
    const dir = makeTempDir("fisb_w6_wal_");
    const dbPath = Path.join(dir, "shared.sqlite");
    const workerPath = Path.join(dir, "worker.ts");
    const scopeMod = Path.resolve(import.meta.dir, "../../fractal-architecture-core/brain-core/src/scope_memory.ts");

    Fs.writeFileSync(
      workerPath,
      `
      import { recordAetherRun } from ${JSON.stringify(scopeMod)};
      const dbPath = process.argv[2]!;
      const id = process.argv[3]!;
      for (let i = 0; i < 4; i++) {
        await recordAetherRun(dbPath, {
          schema: "AuditRunReceipt.v1",
          tool: "fisb",
          targetPath: "/tmp/fw_" + id,
          specPath: null,
          transcriptPath: null,
          projectSlug: "w6",
          timestampIso: new Date().toISOString(),
          exitCode: 0,
          verdict: {
            status: "FIC_ALIGNED",
            matrixScore: 0.93,
            hardVetoes: [],
            bmtcaTopArchetype: "FIC-AX-01",
            bmtcaMaxRisk: 0.01,
            bmtcaParams: 272,
            activePlanes: [0, 1, 2, 3],
            validMask: [[true],[true],[true],[true]],
            escalatedCells: [],
            blastSummary: { h1: 0, h2: 0, h3: 0, totalImpacted: 0, orphanNodes: [] },
            atomicBugCount: 0,
          },
          manifest: {
            mpseCardsDir: "/tmp",
            bugJeslCardsDir: "/tmp",
            reportMdPath: "/tmp/r.md",
            semanticaRcaPath: "/tmp/rca.json",
            graphPath: "/tmp/g.json",
            pass1Complete: true,
            pass2Annotated: true,
            facSdkSha256: "a".repeat(64),
            datasetSha256: "b".repeat(64),
            telemetry: {},
          },
          stage0Cards: [],
          atomicBugs: [],
        } as any);
      }
      `,
      "utf-8",
    );

    const procs = Array.from({ length: 10 }, (_, idx) =>
      Bun.spawn(["bun", workerPath, dbPath, String(idx + 1)], {
        stdout: "pipe",
        stderr: "pipe",
      }),
    );
    const exitCodes = await Promise.all(procs.map((p) => p.exited));
    expect(exitCodes.every((c) => c === 0)).toBe(true);
    const db = new Database(dbPath, { readonly: true });
    try {
      const row = db.query("SELECT COUNT(*) AS n FROM aether_runs").get() as { n: number };
      expect(row.n).toBe(40);
      const qc = db.query("PRAGMA quick_check").get() as Record<string, unknown>;
      expect(Object.values(qc)[0]).toBe("ok");
    } finally {
      db.close();
      Fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("H3: Virtual #lines=start-end slicing preserves exact original 1-based line numbers while direct >250k call still throws FISB_SHARD_OVERFLOW", () => {
    const dir = makeTempDir("fisb_w6_slice_");
    try {
      const txPath = Path.join(dir, "huge.jsonl");
      const lines = Array.from({ length: 100 }, (_, i) => `{"turn":${i + 1},"text":"line_${i + 1}"}`);
      Fs.writeFileSync(txPath, lines.join("\n"), "utf-8");

      const parsed = parseVirtualFileSlice(`${txPath}#lines=41-60`);
      expect(parsed.filePath).toBe(txPath);
      expect(parsed.startLine).toBe(41);
      expect(parsed.endLine).toBe(60);

      const chunks = chunkShardFilesForReview([`${txPath}#lines=41-60`], 88_000);
      expect(chunks.length).toBe(1);
      expect(chunks[0]).toContain(`=== FILE: ${txPath} (lines 41-60 of 100) ===`);
      expect(chunks[0]).toContain('41: {"turn":41,"text":"line_41"}');
      expect(chunks[0]).toContain('60: {"turn":60,"text":"line_60"}');
      expect(chunks[0]).not.toContain('40: {"turn":40');
      expect(chunks[0]).not.toContain('61: {"turn":61');

      // Direct unsplit >250k file MUST still fail closed with SHARD_OVERFLOW
      expect(() =>
        partitionInto250kShards([{ path: txPath, bytes: 1_500_000, community: "cot_transcript" }]),
      ).toThrow(/(?:FASB|FISB)_SHARD_OVERFLOW/);
    } finally {
      Fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test("H1: Stage-1 SOPK retries transient HTTP 503 with Retry-After cleanly", async () => {
    let attempts = 0;
    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        attempts++;
        const body = (await req.json()) as { questions: Record<string, unknown> };
        if (attempts <= 2) {
          return new Response("overloaded", { status: 503, headers: { "retry-after": "0.05" } });
        }
        const answers: Record<string, unknown> = {};
        for (const qid of Object.keys(body.questions)) {
          answers[qid] = {
            type: "choice",
            choice: "B_CLEAN",
            probabilities: { A_VIOLATION: 0.08, B_CLEAN: 0.92 },
          };
        }
        return Response.json({ ok: true, answers });
      },
    });
    try {
      const cards: Stage0InputCard[] = [
        {
          schema: "FisbInputClaimCard.v1",
          cardId: "C-0001",
          claimSource: "spec.md:1",
          targetFiles: ["spec.md"],
          claimText: "Clean spec statement 1",
          boundAxioms: ["FIC-AX-01"],
          triageLane: "UNTRIAGED",
          sopkProbViolation: null,
        },
        {
          schema: "FisbInputClaimCard.v1",
          cardId: "C-0002",
          claimSource: "spec.md:2",
          targetFiles: ["spec.md"],
          claimText: "Clean spec statement 2",
          boundAxioms: ["FIC-AX-01"],
          triageLane: "UNTRIAGED",
          sopkProbViolation: null,
        },
      ];
      const res = await runStage1SopkFilter(cards, {
        tool: "fisb",
        systemOneUrl: `http://127.0.0.1:${server.port}/v1/systemone`,
        contextSummary: "w6 fisb retry probe",
        mpseCardText: "---\nid: BUILD-MPSE-01\n---\n$$x = 1$$\nMUST fail closed.",
      });
      expect(res.ok).toBe(true);
      expect(attempts).toBe(3);
      if (res.ok) {
        expect(res.triaged.length).toBe(2);
      }
    } finally {
      server.stop(true);
    }
  });
});
