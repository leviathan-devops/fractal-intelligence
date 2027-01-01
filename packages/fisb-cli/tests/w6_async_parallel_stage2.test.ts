import { describe, expect, test } from "bun:test";
import * as Fs from "node:fs";
import * as Os from "node:os";
import * as Path from "node:path";
import {
  MAX_PERSISTENT_ACP_AGENTS,
  resolveAetherModel,
  type AcpShardTask,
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

describe("OPT-B Async Parallel Stage-2 & #high Default Effort (FISB)", () => {
  test("resolveAetherModel resolves dynamically to configured provider/model#high", () => {
    const prevFisb = process.env.FISB_AETHER_MODEL;
    const prevAether = process.env.AETHER_AETHER_MODEL;
    try {
      delete process.env.FISB_AETHER_MODEL;
      delete process.env.AETHER_AETHER_MODEL;
      const resolved = resolveAetherModel();
      expect(typeof resolved).toBe("string");
      expect(resolved).toMatch(/^[a-z0-9_-]+\/[a-z0-9._-]+#high$/i);
      expect(/flash[-_]?lite|gemini[-_]?[0-3](?:[.\-_a-z]|$)/i.test(resolved)).toBe(false);
      const configured = expectedConfiguredDefaultModel();
      if (configured !== null) {
        expect(resolved).toBe(configured);
      }
      expect(resolved).toBe(resolveAetherModel(undefined, "fisb"));
    } finally {
      if (prevFisb === undefined) delete process.env.FISB_AETHER_MODEL;
      else process.env.FISB_AETHER_MODEL = prevFisb;
      if (prevAether === undefined) delete process.env.AETHER_AETHER_MODEL;
      else process.env.AETHER_AETHER_MODEL = prevAether;
    }
  });

  test("resolveAetherModel defaults cleanly, honors FISB_AETHER_MODEL, and prefers explicit override", () => {
    const prev = process.env.FISB_AETHER_MODEL;
    const prevAether = process.env.AETHER_AETHER_MODEL;
    try {
      delete process.env.FISB_AETHER_MODEL;
      delete process.env.AETHER_AETHER_MODEL;
      const defaultModel = resolveAetherModel();
      expect(defaultModel).toMatch(/^[a-z0-9_-]+\/[a-z0-9._-]+#high$/i);
      const configured = expectedConfiguredDefaultModel();
      if (configured !== null) {
        expect(defaultModel).toBe(configured);
      }
      expect(resolveAetherModel(undefined, "fisb")).toBe(defaultModel);
      process.env.FISB_AETHER_MODEL = "opencode-go/muse-ember-1.1#high";
      expect(resolveAetherModel(undefined, "fisb")).toBe("opencode-go/muse-ember-1.1#high");
      expect(resolveAetherModel("opencode-go/custom#high")).toBe("opencode-go/custom#high");
    } finally {
      if (prev === undefined) delete process.env.FISB_AETHER_MODEL;
      else process.env.FISB_AETHER_MODEL = prev;
      if (prevAether === undefined) delete process.env.AETHER_AETHER_MODEL;
      else process.env.AETHER_AETHER_MODEL = prevAether;
    }
  });

  test("Stage-2 multi-chunk dispatches concurrently on <=4 pool slots, reuses shard-1 for chunk 0, and attaches full BUILD-MPSE-01 to chunks 1..N", async () => {
    const executeParallelShardChunks = (Stage2 as Record<string, unknown>)[
      "executeParallelShardChunks"
    ] as
      | ((params: {
          shard: AcpShardTask;
          chunks: ReadonlyArray<string>;
          dispatchChunk: (
            chunkIdx: number,
            chunkBody: string,
            workerSlotId: string,
          ) => Promise<Array<{ filePath: string; lineStart: number; category: string }>>;
        }) => Promise<Array<{ filePath: string; lineStart: number; category: string }>>)
      | undefined;

    expect(typeof executeParallelShardChunks).toBe("function");

    const shard: AcpShardTask = {
      shardId: "shard-1",
      community: "spec_or_report",
      files: ["a.md", "b.md", "c.md", "d.md", "e.md"],
      estimatedTokens: 1200,
    };
    const chunks = shard.files.map((f, idx) => `=== FILE: ${f} ===\n1: chunk ${idx}`);

    const mpseMarker = "UNIQUE_FISB_BUILD_MPSE_01_MARKER";
    const chunk0Prompt = Stage2.buildStage2ShardPrompt({
      shard,
      chunkIdx: 0,
      totalChunks: chunks.length,
      chunkBody: chunks[0]!,
      mpseCardText: mpseMarker,
      triagedSubset: [],
      auSubstrate: {
        cardsLoaded: 1,
        cardList: [
          {
            id: "FIC-AX-01",
            name: "Stratified",
            weightTier: "CORE",
            tldr: "Stratified axis invariant",
          },
        ],
        pendingMailboxAxioms: [],
      } as never,
      semanticaSubstrate: {
        sealedDecisions: [],
        provisionalDecisions: [],
      } as never,
      ripwireSymbols: [],
    });
    expect(chunk0Prompt).toContain("already in this persistent session's context from Turn 1");

    for (let i = 1; i < chunks.length; i++) {
      const p = Stage2.buildStage2ShardPrompt({
        shard,
        chunkIdx: i,
        totalChunks: chunks.length,
        chunkBody: chunks[i]!,
        mpseCardText: mpseMarker,
        triagedSubset: [],
        auSubstrate: {
          cardsLoaded: 1,
          cardList: [
            {
              id: "FIC-AX-01",
              name: "Stratified",
              weightTier: "CORE",
              tldr: "Stratified axis invariant",
            },
          ],
          pendingMailboxAxioms: [],
        } as never,
        semanticaSubstrate: {
          sealedDecisions: [],
          provisionalDecisions: [],
        } as never,
        ripwireSymbols: [],
      });
      expect(p).toContain(mpseMarker);
      expect(p).toContain("FIC-AX-01");
    }

    let inFlight = 0;
    let maxInFlight = 0;
    const slotByChunk = new Map<number, string>();
    const usedSlots = new Set<string>();
    const t0 = performance.now();

    const merged = await executeParallelShardChunks!({
      shard,
      chunks,
      dispatchChunk: async (chunkIdx, _chunkBody, workerSlotId) => {
        slotByChunk.set(chunkIdx, workerSlotId);
        usedSlots.add(workerSlotId);
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((r) => setTimeout(r, 80));
        inFlight -= 1;
        return [
          {
            filePath: `/tmp/${shard.files[chunkIdx]}`,
            lineStart: 1,
            category: "SEMANTIC_COGNITIVE_DERAILMENT",
          },
        ];
      },
    });
    const elapsedMs = performance.now() - t0;

    expect(slotByChunk.get(0)).toBe("shard-1");
    expect(usedSlots.size).toBeLessThanOrEqual(MAX_PERSISTENT_ACP_AGENTS);
    expect(usedSlots.size).toBeGreaterThanOrEqual(2);
    expect(maxInFlight).toBeGreaterThanOrEqual(2);
    expect(maxInFlight).toBeLessThanOrEqual(MAX_PERSISTENT_ACP_AGENTS);
    expect(merged.length).toBe(5);
    expect(elapsedMs).toBeLessThan(320);
  });
});
