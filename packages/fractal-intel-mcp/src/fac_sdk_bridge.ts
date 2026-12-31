/**
 * fac_sdk_bridge.ts — Direct in-process @fac/core + @fac/effect bridge.
 * Hard Invariant (AP-01): ZERO shadow classes for BmtcaMatcher, DecisionMatrix, FcpDag, or CauchyFactorGraph.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";
import {
  BmtcaMatcher,
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_WEIGHTS_PATH,
  FcpDag,
  FtaKernelError,
  HARD_VETO_CODES,
  evaluateDecisionMatrix,
  makeStratifiedTensor,
  toWireDecisionCell,
  validateMpseCardPair,
  type DagEdge,
  type HardVetoCode,
  type ProofClass,
  type RawTensorCell,
} from "@fac/core";
import {
  FacCoreLayerLive,
  FacDagService,
  FacDecisionService,
  FacMatcherService,
  FacTensorService,
} from "@fac/effect";
import { Effect } from "effect";
import { assertOutputClean } from "./output_firewall";
import {
  FAC_PARITY_TOLERANCE,
  FAST_TOOL_TIMEOUT_MS,
  FiMcpError,
  type FiMcpPaths,
} from "./contracts";
import { runPipedCommand } from "./fta_fia_bridge";
import { toFileUri } from "./output_firewall";

export interface FacCardSummary {
  readonly id: string;
  readonly stem: string;
  readonly json_path: string;
  readonly md_path: string;
  readonly uri_json: string;
  readonly uri_md: string;
  readonly name?: string;
  readonly tldr?: string;
}

export function listFacCards(paths: FiMcpPaths): ReadonlyArray<FacCardSummary> {
  if (!Fs.existsSync(paths.facCardsDir)) {
    throw new FiMcpError("FI_MCP_FAC_UNAVAILABLE", `FAC cards dir missing: ${paths.facCardsDir}`);
  }
  const files = Fs.readdirSync(paths.facCardsDir).filter((f) => f.endsWith(".json")).sort();
  const out: FacCardSummary[] = [];
  for (const f of files) {
    const stem = Path.basename(f, ".json");
    const jsonPath = Path.join(paths.facCardsDir, f);
    const mdPath = Path.join(paths.facCardsDir, `${stem}.md`);
    const meta = JSON.parse(Fs.readFileSync(jsonPath, "utf8")) as {
      id?: string;
      name?: string;
      tldr?: string;
    };
    out.push({
      id: meta.id ?? stem.split("-").slice(0, 3).join("-"),
      stem,
      json_path: jsonPath,
      md_path: mdPath,
      uri_json: toFileUri(jsonPath),
      uri_md: toFileUri(mdPath),
      name: meta.name,
      tldr: meta.tldr,
    });
  }
  return out;
}

export function readFacCard(paths: FiMcpPaths, idQuery: string): {
  readonly card: FacCardSummary;
  readonly card_json: Record<string, unknown>;
  readonly card_md: string;
} {
  const needle = idQuery.trim().toLowerCase();
  if (!needle) {
    throw new FiMcpError("FI_MCP_INVALID_INPUT", "fi_fac_query mode='card' requires non-empty 'id'");
  }
  const list = listFacCards(paths);
  const hit = list.find(
    (c) => c.id.toLowerCase() === needle || c.stem.toLowerCase().startsWith(needle) || c.stem.toLowerCase().includes(needle),
  );
  if (!hit) {
    throw new FiMcpError("FI_MCP_FAC_CARD_NOT_FOUND", `No FAC card found matching '${idQuery}'`);
  }
  const cardJson = JSON.parse(Fs.readFileSync(hit.json_path, "utf8")) as Record<string, unknown>;
  const cardMd = Fs.existsSync(hit.md_path) ? Fs.readFileSync(hit.md_path, "utf8") : "";
  return { card: hit, card_json: cardJson, card_md: cardMd };
}

export function readFacArchetypesManifest(): {
  readonly archetypes_path: string;
  readonly weights_path: string;
  readonly dataset_sha256: string;
  readonly total_params: number;
  readonly archetype_count: number;
  readonly archetypes: ReadonlyArray<{ id: string; name: string; category: string; hardVetoCode: string }>;
} {
  const rawDs = JSON.parse(Fs.readFileSync(DEFAULT_ARCHETYPES_PATH, "utf8")) as {
    dataset_sha256?: string;
    archetypes?: ReadonlyArray<{ id: string; name: string; category: string; hard_veto_code?: string; hardVetoCode?: string }>;
  };
  const rawWt = JSON.parse(Fs.readFileSync(DEFAULT_WEIGHTS_PATH, "utf8")) as {
    dims?: { total_params?: number };
  };
  const archs = (rawDs.archetypes ?? []).map((a) => ({
    id: a.id,
    name: a.name,
    category: a.category,
    hardVetoCode: a.hardVetoCode ?? a.hard_veto_code ?? "",
  }));
  if (typeof rawWt.dims?.total_params !== "number" || !Number.isInteger(rawWt.dims.total_params) || rawWt.dims.total_params <= 0) {
    throw new FiMcpError("FI_MCP_FAC_UNAVAILABLE", `FAC weights missing positive total_params in ${DEFAULT_WEIGHTS_PATH}`);
  }
  return {
    archetypes_path: DEFAULT_ARCHETYPES_PATH,
    weights_path: DEFAULT_WEIGHTS_PATH,
    dataset_sha256: String(rawDs.dataset_sha256 ?? ""),
    total_params: rawWt.dims.total_params,
    archetype_count: archs.length,
    archetypes: archs,
  };
}

interface GoldenFixtureCase {
  readonly id: string;
  readonly plane_tensor: {
    readonly values: ReadonlyArray<ReadonlyArray<number | null>>;
    readonly valid_mask?: ReadonlyArray<ReadonlyArray<boolean>>;
  };
  readonly stratified_tensor: {
    readonly axes: ReadonlyArray<string>;
    readonly scales: ReadonlyArray<string>;
    readonly cells: ReadonlyArray<RawTensorCell>;
    readonly valid_mask?: ReadonlyArray<boolean>;
  };
  readonly proof_class: ProofClass;
  readonly hard_vetoes: ReadonlyArray<HardVetoCode>;
  readonly semantic_score?: number | null;
  readonly cauchy?: {
    readonly node_count: number;
    readonly anchors: ReadonlyArray<{ node: number; target: number; weight: number }>;
    readonly edges: ReadonlyArray<{ i: number; j: number; delta: number; weight: number }>;
  };
  readonly dag?: {
    readonly nodes: ReadonlyArray<string>;
    readonly edges: ReadonlyArray<readonly [string, string] | DagEdge>;
    readonly seeds?: ReadonlyArray<string>;
  };
}

interface PyGoldenRow {
  readonly id: string;
  readonly action: string;
  readonly score: number | "-Infinity" | "Infinity";
  readonly probabilities: Readonly<Record<string, number>>;
}

async function runFacPyGolden24(paths: FiMcpPaths): Promise<ReadonlyArray<PyGoldenRow>> {
  const pyScript = [
    "import json, sys",
    "import fac_core as fc",
    "data = json.load(open(sys.argv[1], 'r', encoding='utf-8'))['fixtures']",
    "matcher = fc.BmtcaMatcher.from_files()",
    "dm = fc.DecisionMatrix()",
    "out = []",
    "for fx in data:",
    "    st = fx['stratified_tensor']",
    "    tensor = fc.StratifiedTensor(axes=st['axes'], scales=st['scales'], cells=[fc.TensorCell.from_dict(c) for c in st['cells']], valid_mask=st.get('valid_mask'))",
    "    cell = dm.evaluate(proof_class=fx['proof_class'], hard_vetoes=fx.get('hard_vetoes', []), tensor=tensor, semantic_score=fx.get('semantic_score'))",
    "    mres = matcher.match(fx['plane_tensor']['values'], fx['plane_tensor'].get('valid_mask'))",
    "    out.append({'id': fx['id'], 'action': cell.action, 'score': fc.encode_wire_score(cell.score), 'probabilities': mres.probabilities})",
    "print(json.dumps(out))",
  ].join("\n");
  const res = await runPipedCommand([paths.pythonBin, "-c", pyScript, paths.facGolden24Path], {
    env: { PYTHONPATH: paths.facPySrcDir, PYTHONDONTWRITEBYTECODE: "1" },
    timeoutMs: FAST_TOOL_TIMEOUT_MS,
  });
  if (res.stdoutTruncated || res.errorCode === "FTA_BRIDGE_STREAM_OVERFLOW") {
    throw new FiMcpError("FTA_BRIDGE_STREAM_OVERFLOW", "fac-py golden_24 stdout exceeded 1 MiB cumulative cap");
  }
  if (res.errorCode === "FTA_BRIDGE_STREAM_ERROR") {
    throw new FiMcpError("FTA_BRIDGE_STREAM_ERROR", "fac-py golden_24 stream read failed");
  }
  if (res.timedOut || res.exitCode !== 0) {
    throw new FiMcpError(
      "FI_MCP_FAC_PARITY_DRIFT",
      `fac-py golden_24 execution failed (exit=${res.exitCode}): ${res.stderr.trim().slice(0, 240)}`,
    );
  }
  return JSON.parse(res.stdout) as PyGoldenRow[];
}

export async function runFacGolden24Parity(paths: FiMcpPaths): Promise<{
  readonly ok: boolean;
  readonly fixture_count: number;
  readonly runtimes_compared: ReadonlyArray<string>;
  readonly parity_max_diff: number;
  readonly tolerance: number;
  readonly dataset_sha256: string;
  readonly total_params: number;
}> {
  if (!Fs.existsSync(paths.facGolden24Path)) {
    throw new FiMcpError("FI_MCP_FAC_UNAVAILABLE", `Missing golden_24.json: ${paths.facGolden24Path}`);
  }
  const raw = JSON.parse(Fs.readFileSync(paths.facGolden24Path, "utf8")) as {
    fixtures: ReadonlyArray<GoldenFixtureCase>;
  };
  const fixtures = raw.fixtures;
  if (!Array.isArray(fixtures) || fixtures.length !== 24) {
    throw new FiMcpError(
      "FI_MCP_FAC_UNAVAILABLE",
      `golden_24.json must contain exactly 24 fixtures (got ${Array.isArray(fixtures) ? fixtures.length : "non-array"})`,
    );
  }

  const pyRows = await runFacPyGolden24(paths);
  if (pyRows.length !== fixtures.length) {
    throw new FiMcpError(
      "FI_MCP_FAC_PARITY_DRIFT",
      `fac-py row count ${pyRows.length} != golden_24 count ${fixtures.length}`,
    );
  }
  const pyById = new Map(pyRows.map((r) => [r.id, r]));
  const coreMatcher = BmtcaMatcher.fromFiles();

  let maxDiff = 0;
  let datasetSha = "";
  let totalParams = 0;

  const cmpScore = (a: number | "-Infinity" | "Infinity", b: number | "-Infinity" | "Infinity"): void => {
    if (typeof a === "number" && typeof b === "number") {
      maxDiff = Math.max(maxDiff, Math.abs(a - b));
    } else if (a !== b) {
      maxDiff = Number.POSITIVE_INFINITY;
    }
  };

  const prog = Effect.gen(function* () {
    const matcher = yield* FacMatcherService;
    const decisionSvc = yield* FacDecisionService;
    const tensorSvc = yield* FacTensorService;
    datasetSha = matcher.datasetSha256;
    totalParams = matcher.totalParams;

    for (const fx of fixtures) {
      const mCore = coreMatcher.match(fx.plane_tensor.values, fx.plane_tensor.valid_mask);
      const mEff = yield* matcher.match(fx.plane_tensor.values, fx.plane_tensor.valid_mask);
      const tCore = makeStratifiedTensor(
        fx.stratified_tensor.axes,
        fx.stratified_tensor.scales,
        fx.stratified_tensor.cells,
        fx.stratified_tensor.valid_mask,
      );
      const tEff = yield* tensorSvc.makeStratified(
        fx.stratified_tensor.axes,
        fx.stratified_tensor.scales,
        fx.stratified_tensor.cells,
        fx.stratified_tensor.valid_mask,
      );
      const dCore = toWireDecisionCell(
        evaluateDecisionMatrix({
          proofClass: fx.proof_class,
          hardVetoes: fx.hard_vetoes,
          tensor: tCore,
          semanticScore: fx.semantic_score ?? undefined,
        }),
      );
      const dEff = toWireDecisionCell(
        yield* decisionSvc.evaluate({
          proofClass: fx.proof_class,
          hardVetoes: fx.hard_vetoes,
          tensor: tEff,
          semanticScore: fx.semantic_score ?? undefined,
        }),
      );
      const py = pyById.get(fx.id);
      if (!py || dCore.action !== dEff.action || dCore.action !== py.action) {
        maxDiff = Number.POSITIVE_INFINITY;
        continue;
      }
      cmpScore(dCore.score, dEff.score);
      cmpScore(dCore.score, py.score);
      cmpScore(dEff.score, py.score);

      for (const archId of Object.keys(mCore.probabilities)) {
        const pCore = mCore.probabilities[archId];
        const pEff = mEff.probabilities[archId];
        const pPy = py.probabilities[archId];
        if (typeof pCore !== "number" || typeof pEff !== "number" || typeof pPy !== "number") {
          maxDiff = Number.POSITIVE_INFINITY;
        } else {
          maxDiff = Math.max(
            maxDiff,
            Math.abs(pCore - pEff),
            Math.abs(pCore - pPy),
            Math.abs(pEff - pPy),
          );
        }
      }
    }
  });

  await Effect.runPromise(prog.pipe(Effect.provide(FacCoreLayerLive)));

  const ok = maxDiff <= FAC_PARITY_TOLERANCE;
  if (!ok) {
    throw new FiMcpError(
      "FI_MCP_FAC_PARITY_DRIFT",
      `golden_24 tri-parity drift ${maxDiff} exceeds tolerance ${FAC_PARITY_TOLERANCE}`,
      { fixture_count: fixtures.length, parity_max_diff: maxDiff },
    );
  }
  return {
    ok,
    fixture_count: fixtures.length,
    runtimes_compared: ["fac-ts", "fac-effect", "fac-py"],
    parity_max_diff: maxDiff,
    tolerance: FAC_PARITY_TOLERANCE,
    dataset_sha256: datasetSha,
    total_params: totalParams,
  };
}

export async function runFacQuery(
  paths: FiMcpPaths,
  params: { readonly mode: "list" | "card" | "archetypes" | "parity"; readonly id?: string },
): Promise<{
  readonly data: Record<string, unknown>;
  readonly artifactUris: string[];
}> {
  if (params.mode === "list") {
    const cards = listFacCards(paths);
    return {
      data: { mode: "list", count: cards.length, cards },
      artifactUris: [toFileUri(paths.facCardsDir)],
    };
  }
  if (params.mode === "card") {
    const res = readFacCard(paths, params.id ?? "");
    return {
      data: { mode: "card", card: res.card, card_json: res.card_json, card_md: res.card_md },
      artifactUris: [res.card.uri_json, res.card.uri_md],
    };
  }
  if (params.mode === "archetypes") {
    const manifest = readFacArchetypesManifest();
    return {
      data: { mode: "archetypes", ...manifest },
      artifactUris: [toFileUri(manifest.archetypes_path), toFileUri(manifest.weights_path)],
    };
  }
  const parity = await runFacGolden24Parity(paths);
  return {
    data: { mode: "parity", ...parity },
    artifactUris: [toFileUri(paths.facGolden24Path)],
  };
}

export async function runFacEval(
  op: "bmtca" | "matrix" | "dag_blast" | "mpse_validate",
  payload: Record<string, unknown>,
): Promise<{
  readonly ok: boolean;
  readonly errorToken: string | null;
  readonly data: Record<string, unknown>;
}> {
  if (op === "bmtca") {
    const values = (payload.tensor_4x6 ?? payload.values) as ReadonlyArray<ReadonlyArray<number | null>> | undefined;
    const validMask = (payload.mask_4x6 ?? payload.valid_mask ?? payload.validMask) as
      | ReadonlyArray<ReadonlyArray<boolean>>
      | undefined;
    if (
      !Array.isArray(values) ||
      values.length !== 4 ||
      values.some(
        (row) =>
          !Array.isArray(row) ||
          row.length !== 6 ||
          row.some((cell) => cell !== null && (typeof cell !== "number" || !Number.isFinite(cell))),
      )
    ) {
      throw new FiMcpError(
        "FI_MCP_TENSOR_INVALID",
        "bmtca requires a 4x6 'tensor_4x6' (or 'values') matrix of finite numbers or null",
      );
    }
    const either = await Effect.runPromise(
      Effect.gen(function* () {
        const matcher = yield* FacMatcherService;
        return yield* matcher.match(values, validMask);
      }).pipe(Effect.provide(FacCoreLayerLive), Effect.either),
    );
    if (either._tag === "Left") {
      throw new FiMcpError("FI_MCP_TENSOR_INVALID", either.left.message);
    }
    const res = either.right;
    return {
      ok: true,
      errorToken: null,
      data: {
        ok: true,
        op,
        dataset_sha256: res.datasetSha256,
        total_params: res.totalParams,
        active_planes: res.activePlanes,
        max_risk: res.maxRisk,
        top: res.topArchetype.id,
        top_archetype: res.topArchetype,
        ranked: res.ranked.slice(0, 6),
        probabilities: res.probabilities,
      },
    };
  }

  if (op === "matrix") {
    const tRaw = payload.tensor as
      | {
          axes?: ReadonlyArray<string>;
          scales?: ReadonlyArray<string>;
          cells?: ReadonlyArray<RawTensorCell>;
          valid_mask?: ReadonlyArray<boolean>;
          validMask?: ReadonlyArray<boolean>;
        }
      | undefined;
    if (!tRaw || !Array.isArray(tRaw.axes) || !Array.isArray(tRaw.scales) || !Array.isArray(tRaw.cells)) {
      throw new FiMcpError(
        "FI_MCP_TENSOR_INVALID",
        "matrix op requires payload.tensor with { axes, scales, cells, valid_mask? }",
      );
    }
    const proofClass = String(payload.proof_class ?? payload.proofClass ?? "RUNTIME_PROVEN") as ProofClass;
    const rawVetoes = payload.hard_vetoes !== undefined ? payload.hard_vetoes : payload.hardVetoes;
    let hardVetoes: HardVetoCode[] = [];
    if (rawVetoes !== undefined && rawVetoes !== null) {
      if (!Array.isArray(rawVetoes)) {
        throw new FiMcpError(
          "FI_MCP_TENSOR_INVALID",
          "matrix hard_vetoes must be an array of valid HardVetoCode strings",
        );
      }
      const allowedSet = new Set<string>(HARD_VETO_CODES);
      for (const v of rawVetoes) {
        if (typeof v !== "string" || !allowedSet.has(v)) {
          throw new FiMcpError(
            "FI_MCP_TENSOR_INVALID",
            `Invalid HardVetoCode in hard_vetoes: ${String(v)}`,
          );
        }
        hardVetoes.push(v as HardVetoCode);
      }
    }
    const semanticScore =
      typeof (payload.semantic_score ?? payload.semanticScore) === "number"
        ? Number(payload.semantic_score ?? payload.semanticScore)
        : undefined;

    try {
      const cell = await Effect.runPromise(
        Effect.gen(function* () {
          const tensorSvc = yield* FacTensorService;
          const decisionSvc = yield* FacDecisionService;
          const tensor = yield* tensorSvc.makeStratified(
            tRaw.axes!,
            tRaw.scales!,
            tRaw.cells!,
            tRaw.valid_mask ?? tRaw.validMask,
          );
          return yield* decisionSvc.evaluate({
            proofClass,
            hardVetoes,
            tensor,
            semanticScore,
          });
        }).pipe(Effect.provide(FacCoreLayerLive)),
      );
      const wire = toWireDecisionCell(cell);
      const ok = wire.action === "ALLOW";
      return {
        ok,
        errorToken: ok ? null : wire.action === "HARD_DENY" ? "FI_MCP_FTA_HARD_VETO" : null,
        data: {
          ok,
          op,
          action: wire.action,
          score: wire.score,
          codes: wire.codes,
          reason: wire.reason,
        },
      };
    } catch (err) {
      if (err instanceof FtaKernelError) {
        throw new FiMcpError("FI_MCP_TENSOR_INVALID", err.message, err.detail);
      }
      throw new FiMcpError("FI_MCP_TENSOR_INVALID", err instanceof Error ? err.message : String(err));
    }
  }

  if (op === "dag_blast") {
    const nodes = payload.nodes as ReadonlyArray<string> | undefined;
    const edges = payload.edges as ReadonlyArray<DagEdge | readonly [string, string]> | undefined;
    const seeds = payload.seeds as ReadonlyArray<string> | undefined;
    const entrypoints = (Array.isArray(payload.entrypoints) ? payload.entrypoints : []) as ReadonlyArray<string>;
    const maxHops = typeof payload.max_hops === "number" ? Math.max(1, Math.min(8, Math.trunc(payload.max_hops))) : 3;
    if (!Array.isArray(nodes) || !Array.isArray(edges) || !Array.isArray(seeds)) {
      throw new FiMcpError("FI_MCP_INVALID_INPUT", "dag_blast requires payload { nodes[], edges[], seeds[] }");
    }
    const nonEmptySeeds = seeds.filter((s) => typeof s === "string" && s.trim().length > 0);
    if (nonEmptySeeds.length === 0) {
      throw new FiMcpError("FI_MCP_EMPTY_SEED_BLAST", "dag_blast requires at least one non-empty seed");
    }
    const either = await Effect.runPromise(
      Effect.gen(function* () {
        const dagSvc = yield* FacDagService;
        return yield* dagSvc.propagateBlast(nodes, edges, nonEmptySeeds, entrypoints, maxHops);
      }).pipe(Effect.provide(FacCoreLayerLive), Effect.either),
    );
    if (either._tag === "Left") {
      const err = either.left;
      if (err._tag === "FacDagCycleError" || err.code === "FAC_DAG_CYCLE") {
        return {
          ok: false,
          errorToken: "FAC_DAG_CYCLE",
          data: {
            ok: false,
            op,
            error: err.message,
            cycle_nodes: "cycleNodes" in err ? err.cycleNodes : [],
          },
        };
      }
      throw new FiMcpError("FI_MCP_TENSOR_INVALID", err.message);
    }
    const blast = either.right;
    // Confirm Kahn sort directly via @fac/core FcpDag reference too (sanity parity check)
    const directOrder = new FcpDag(nodes, edges, entrypoints).topologicalSort();
    return {
      ok: true,
      errorToken: null,
      data: {
        ok: true,
        op,
        blast,
        topological_count: directOrder.length,
      },
    };
  }

  // mpse_validate
  const mdText = typeof payload.md_text === "string" ? payload.md_text : "";
  const meta = payload.meta_json as string | Record<string, unknown> | undefined;
  const filename = typeof payload.filename === "string" ? payload.filename : "<inline-card>";
  assertOutputClean({ filename, md_text: mdText });
  const check = validateMpseCardPair(mdText, meta, filename);
  return {
    ok: check.passed,
    errorToken: check.passed ? null : check.errors.some((e) => e.includes("YAML_FORBIDDEN")) ? "FI_MCP_YAML_FORBIDDEN" : "MPSE_CARD_INVALID",
    data: {
      ok: check.passed,
      op,
      mpse_errors: check.errors,
      line_count: check.lineCount,
      equations_count: check.equationsCount,
      missing_keys: check.missingFrontmatterKeys,
      schematic_max_width: check.schematicMaxWidth,
    },
  };
}
