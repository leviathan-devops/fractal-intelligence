/**
 * index.ts — @fac/core public barrel export (zero-dependency pure TypeScript/Bun).
 */

export {
  FAC_FEATURES_PER_PLANE,
  FAC_PLANES,
  DegenerateAxisVarianceError,
  FtaKernelError,
  assertAxisVariance,
  computeAxisStats,
  facPlaneToStratifiedTensor,
  getActivePlanes,
  getTensorCell,
  getTensorValue,
  isCellValid,
  makeFacPlaneTensor4x6,
  makeStratifiedTensor,
  type AxisStats,
  type FacPlaneName,
  type FacPlaneTensor4x6,
  type RawTensorCell,
  type StratifiedTensor,
  type TensorCell,
} from "./tensor";

export {
  CauchyFactorGraph,
  DualPolarityField,
  IntervalTree,
  UnanchoredFactorGraphError,
  evaluateDualPolarityField,
  solveCauchyFactorGraph,
  solveViterbi2Best,
  type AnchorFactor,
  type DualPolarityResult,
  type Interval,
  type PairwiseFactor,
  type PolarityForce,
  type Viterbi2BestResult,
  type ViterbiCandidate,
  type ViterbiStep,
} from "./cauchy";

export {
  DecisionMatrix,
  HARD_VETO_CODES,
  PROOF_CLASSES,
  decodeWireScore,
  encodeWireScore,
  evaluateDecisionMatrix,
  toWireDecisionCell,
  type DecisionAction,
  type DecisionCell,
  type DecisionMatrixInput,
  type HardVetoCode,
  type ProofClass,
  type WireDecisionCell,
} from "./decision_matrix";

export {
  FcpDag,
  FcpDagCycleError,
  type DagEdge,
  type FcpBlastResult,
} from "./fcp_dag";

export {
  BmtcaMatcher,
  DEFAULT_ARCHETYPES_PATH,
  DEFAULT_DATASET_DIR,
  DEFAULT_WEIGHTS_PATH,
  FacDatasetShaMismatchError,
  FacWeightsCorruptError,
  canonicalJson,
  computeDatasetSha256,
  matchArchetypes,
  type ArchetypeMatch,
  type BmtcaMatchResult,
} from "./bmtca_matcher";

export {
  REQUIRED_FRONTMATTER_KEYS,
  REQUIRED_METADATA_KEYS,
  YAML_BANNED_MESSAGE,
  companionJsonPathForMd,
  hasYamlFrontmatter,
  isYamlPath,
  validateMpseCardFile,
  validateMpseCardPair,
  validateMpseCardText,
  validateMpseDir,
  type MpseCardCheckResult,
  type MpseDirReport,
} from "./mpse_validator";
