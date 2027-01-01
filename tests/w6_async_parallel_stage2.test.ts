import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import {
  MAX_PERSISTENT_ACP_AGENTS,
  resolveAetherModel,
  type AcpShardTask,
  type AcpTurnResult,
} from "@fac/brain-core";
import * as Stage2 from "../src/stage2_thanatos_kernel";

function expectedConfiguredDefaultModel(): string | null {
  const cfgPath = Path.join(Os.homedir(), ".config", "opencode", "opencode.json");
  if (!Fs.existsSync(cfgPath)) return null;
  const parsed = JSON.parse(Fs.readFileSync(cfgPath, "utf-8")) as { model?: unknown };
  if (typeof parsed.model !== "string" || !parsed.model.includes("/")) return null;
  const base = parsed.model.trim();
  return base.includes("#") ? base : `${base}#high`;
}

describe("OPT-B Async Parallel Stage-2 & #high Default Effort (FASB)", () => {
  test("resolveAetherModel resolves dynamically to configured provider/model#high", () => {
    const prevFasb = process.env.FASB_AETHER_MODEL;
    const prevAether = process.env.AETHER_AETHER_MODEL;
    try {
      delete process.env.FASB_AETHER_MODEL;
      delete process.env.AETHER_AETHER_MODEL;
      const resolved = resolveAetherModel();
      expect(typeof resolved).toBe("string");
      expect(resolved).toMatch(/^[a-z0-9_-]+\/[a-z0-9._-]+#high$/i);
      const configured = expectedConfiguredDefaultModel();
      if (configured !== null) {
        expect(resolved).toBe(configured);
      }
      expect(resolved).toBe(resolveAetherModel(undefined, "fasb"));
    } finally {
      if (prevFasb === undefined) delete process.env.FASB_AETHER_MODEL;
      else process.env.FASB_AETHER_MODEL = prevFasb;
      if (prevAether === undefined) delete process.env.AETHER_AETHER_MODEL;
      else process.env.AETHER_AETHER_MODEL = prevAether;
    }
  });

  test("resolveAetherModel defaults cleanly, honors FASB_AETHER_MODEL, and prefers explicit override", () => {
    const prev = process.env.FASB_AETHER_MODEL;
    const prevAether = process.env.AETHER_AETHER_MODEL;
    try {
      delete process.env.FASB_AETHER_MODEL;
      delete process.env.AETHER_AETHER_MODEL;
      const defaultModel = resolveAetherModel();
      expect(defaultModel).toMatch(/^[a-z0-9_-]+\/[a-z0-9._-]+#high$/i);
      const configured = expectedConfiguredDefaultModel();
      if (configured !== null) {
        expect(defaultModel).toBe(configured);
      }
      expect(resolveAetherModel(undefined, "fasb")).toBe(defaultModel);
      process.env.FASB_AETHER_MODEL = "opencode-go/muse-ember-1.1#high";
      expect(resolveAetherModel(undefined, "fasb")).toBe("opencode-go/muse-ember-1.1#high");
      expect(resolveAetherModel("opencode-go/custom#high")).toBe("opencode-go/custom#high");
    } finally {
      if (prev === undefined) delete process.env.FASB_AETHER_MODEL;
      else process.env.FASB_AETHER_MODEL = prev;
      if (prevAether === undefined) delete process.env.AETHER_AETHER_MODEL;
      else process.env.AETHER_AETHER_MODEL = prevAether;
    }
  });

  test("Stage-2 multi-chunk dispatches concurrently on <=4 pool slots, reuses shard-1 for chunk 1, and attaches full context to chunks 2..N", async () => {
    const buildShardReviewPrompt = (Stage2 as Record<string, unknown>)["buildShardReviewPrompt"] as
      | ((params: Record<string, unknown>) => string)
      | undefined;
    const executeParallelShardChunks = (Stage2 as Record<string, unknown>)[
      "executeParallelShardChunks"
    ] as
      | ((params: {
          shard: AcpShardTask;
          chunks: ReadonlyArray<{
            chunkIndex: number;
            totalChunks: number;
            filesCovered: ReadonlyArray<string>;
            numberedSourceBlock: string;
          }>;
          dispatchChunk: (
            chunk: {
              chunkIndex: number;
              totalChunks: number;
              filesCovered: ReadonlyArray<string>;
              numberedSourceBlock: string;
            },
            workerSlotId: string,
          ) => Promise<
            Array<{
              relPath: string;
              lineStart: number;
              lineEnd: number;
              category: string;
              filePath: string;
            }>
          >;
        }) => Promise<unknown>)
      | undefined;

    expect(typeof buildShardReviewPrompt).toBe("function");
    expect(typeof executeParallelShardChunks).toBe("function");

    const shard: AcpShardTask = {
      shardId: "shard-1",
      community: "root",
      files: ["src/a.ts", "src/b.ts", "src/c.ts", "src/d.ts", "src/e.ts"],
      estimatedTokens: 1000,
    };
    const chunks = shard.files.map((f, idx) => ({
      chunkIndex: idx + 1,
      totalChunks: shard.files.length,
      filesCovered: [f],
      numberedSourceBlock: `=== FILE: ${f} ===\n1: export const v = ${idx};`,
    }));

    const mpseMarker = "UNIQUE_BUILD_MPSE_01_FULL_CONTEXT_MARKER";
    const specMarker = "UNIQUE_SPEC_FULL_INVARIANT_MARKER";
    const promptMarker = "UNIQUE_OPERATOR_PROMPT_MARKER";
    const shipMarker = "UNIQUE_SHIP_PACKAGE_MARKER";

    const chunk1Prompt = buildShardReviewPrompt!({
      shard,
      chunk: chunks[0]!,
      graph: { files: [], nodes: [], edges: [], cycleDetected: false, blastSummary: { h1: 0, h2: 0, h3: 0 } },
      ripwire: { symbolsByFile: {} },
      mpseCardText: mpseMarker,
      specText: specMarker,
      promptText: promptMarker,
      shipText: shipMarker,
      triagedCards: [],
      transcript: { transcriptPresent: false, turnsAnalyzed: 0, cotSignals: [], rawCotExcerpt: "" },
    });
    expect(chunk1Prompt).toContain("SUMMARY (you distilled this card in Turn 1 of this same session)");

    for (const c of chunks.slice(1)) {
      const p = buildShardReviewPrompt!({
        shard,
        chunk: c,
        graph: { files: [], nodes: [], edges: [], cycleDetected: false, blastSummary: { h1: 0, h2: 0, h3: 0 } },
        ripwire: { symbolsByFile: {} },
        mpseCardText: mpseMarker,
        specText: specMarker,
        promptText: promptMarker,
        shipText: shipMarker,
        triagedCards: [],
        transcript: { transcriptPresent: false, turnsAnalyzed: 0, cotSignals: [], rawCotExcerpt: "" },
      });
      expect(p).toContain(mpseMarker);
      expect(p).toContain(specMarker);
      expect(p).toContain(promptMarker);
      expect(p).toContain(shipMarker);
    }

    let inFlight = 0;
    let maxInFlight = 0;
    const slotByChunk = new Map<number, string>();
    const usedSlots = new Set<string>();
    const t0 = performance.now();

    await executeParallelShardChunks!({
      shard,
      chunks,
      dispatchChunk: async (chunk, workerSlotId) => {
        slotByChunk.set(chunk.chunkIndex, workerSlotId);
        usedSlots.add(workerSlotId);
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((r) => setTimeout(r, 80));
        inFlight -= 1;
        return [
          {
            filePath: `/tmp/${chunk.filesCovered[0]}`,
            relPath: chunk.filesCovered[0]!,
            lineStart: 1,
            lineEnd: 1,
            category: "SEMANTIC_SPEC_BETRAYAL",
          },
        ];
      },
    });
    const elapsedMs = performance.now() - t0;

    expect(slotByChunk.get(1)).toBe("shard-1");
    expect(usedSlots.size).toBeLessThanOrEqual(MAX_PERSISTENT_ACP_AGENTS);
    expect(usedSlots.size).toBeGreaterThanOrEqual(2);
    expect(maxInFlight).toBeGreaterThanOrEqual(2);
    expect(maxInFlight).toBeLessThanOrEqual(MAX_PERSISTENT_ACP_AGENTS);
    // 5 chunks * 80ms sequentially = 400ms; bounded 4-worker parallel = ~160ms
    expect(elapsedMs).toBeLessThan(320);
  });
});
