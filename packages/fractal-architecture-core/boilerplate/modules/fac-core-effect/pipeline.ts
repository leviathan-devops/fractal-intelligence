/**
 * pipeline.ts — Composable Effect-TS workflows over FAC services.
 */

import { Effect } from "effect";
import {
  facPlaneToStratifiedTensor,
  type BmtcaMatchResult,
  type DagEdge,
  type DecisionCell,
  type FcpBlastResult,
  type HardVetoCode,
  type ProofClass,
} from "../../fac-ts/src/index";
import type { FacError } from "./schemas";
import {
  FacDagService,
  FacDecisionService,
  FacMatcherService,
  FacTensorService,
} from "./services";

export interface FacAuditPipelineInput {
  readonly values: ReadonlyArray<ReadonlyArray<number | null>>;
  readonly validMask?: ReadonlyArray<ReadonlyArray<boolean>>;
  readonly proofClass: ProofClass;
  readonly hardVetoes?: ReadonlyArray<HardVetoCode>;
  readonly semanticScore?: number;
  readonly dagNodes?: ReadonlyArray<string>;
  readonly dagEdges?: ReadonlyArray<DagEdge | readonly [string, string]>;
  readonly blastSeeds?: ReadonlyArray<string>;
  readonly entrypoints?: ReadonlyArray<string>;
  readonly riskThreshold?: number;
}

export interface FacAuditPipelineResult {
  readonly match: BmtcaMatchResult;
  readonly decision: DecisionCell;
  readonly blast: FcpBlastResult | null;
}

/**
 * Full 4-plane Effect pipeline:
 * 1. Validate 4x6 tensor + ValidMask
 * 2. Run 272-param BM-TCA archetype matcher
 * 3. Optional Kahn DAG validation + 3-hop blast propagation
 * 4. Resolve DecisionMatrix with -Infinity dominance (escalates risk >= threshold into hard veto)
 */
export const runFacAuditPipeline = (
  input: FacAuditPipelineInput
): Effect.Effect<
  FacAuditPipelineResult,
  FacError,
  FacTensorService | FacMatcherService | FacDagService | FacDecisionService
> =>
  Effect.gen(function* () {
    const tensorSvc = yield* FacTensorService;
    const matcherSvc = yield* FacMatcherService;
    const dagSvc = yield* FacDagService;
    const decisionSvc = yield* FacDecisionService;

    const planeTensor = yield* tensorSvc.makePlaneTensor4x6(input.values, input.validMask);
    const matchRes = yield* matcherSvc.match(input.values, input.validMask);

    let blastRes: FcpBlastResult | null = null;
    if (input.dagNodes && input.dagEdges && input.blastSeeds && input.blastSeeds.length > 0) {
      blastRes = yield* dagSvc.propagateBlast(
        input.dagNodes,
        input.dagEdges,
        input.blastSeeds,
        input.entrypoints ?? [],
        3
      );
    }

    const riskThreshold = input.riskThreshold ?? 0.5;
    const vetoes: HardVetoCode[] = [...(input.hardVetoes ?? [])];
    if (matchRes.maxRisk >= riskThreshold) {
      const topVeto = matchRes.topArchetype.hardVetoCode as HardVetoCode;
      if (!vetoes.includes(topVeto)) vetoes.push(topVeto);
    }

    // Invert defect risk into positive integrity score [0, 1] for DecisionMatrix energy
    const integrityCells = facPlaneToStratifiedTensor(planeTensor, "bmtca_pipeline").cells.map((c) => ({
      ...c,
      value: c.valid ? Math.max(0, Math.min(1, 1 - c.value)) : c.value,
    }));
    const integrityTensor = yield* tensorSvc.makeStratified(
      planeTensor.planes,
      ["f0", "f1", "f2", "f3", "f4", "f5"],
      integrityCells
    );

    const decision = yield* decisionSvc.evaluate({
      proofClass: input.proofClass,
      hardVetoes: vetoes,
      tensor: integrityTensor,
      semanticScore: input.semanticScore,
    });

    return { match: matchRes, decision, blast: blastRes };
  });
