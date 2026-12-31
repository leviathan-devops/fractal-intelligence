/**
 * @jesl/kernel — Public TypeScript/Effect-TS library barrel.
 * Exposes the core runtime, SDK, MPSE parser/calibrator, drivers, bindings,
 * scanners, profiles, packager, wraps, workflow engine, and born kernel modules.
 */

export * as sdk from "./sdk/index"

// Core runtime & FTA tensor substrate
export * as bus from "./core/bus"
export * as caps from "./core/caps"
export * as channels from "./core/channels"
export * as compiler from "./core/compiler"
export * as errors from "./core/errors"
export * as evidence from "./core/evidence"
export * as executor from "./core/executor"
export * as ftaTensor from "./core/fta-tensor"
export * as graph from "./core/graph"
export * as inputTransformer from "./core/input-transformer"
export * as journal from "./core/journal"
export * as registry from "./core/registry"
export * as schema from "./core/schema"

// Registered node catalog
export * as nodes from "./nodes/index"

// MPSE engine
export * as mpseCalibrate from "./mpse/calibrate"
export * as mpseDemo from "./mpse/demo"
export * as mpseKernelEmit from "./mpse/kernel-emit"
export * as mpseOracle from "./mpse/oracle"
export * as mpseParser from "./mpse/parser"
export * as mpseRuleCards from "./mpse/rule-cards"
export * as mpseStubEmit from "./mpse/stub-emit"

// Drivers & bindings
export * as cliLiveDriver from "./drivers/cli-live"
export * as hookBridgeDriver from "./drivers/hook-bridge"
export * as opencodeLiveDriver from "./drivers/opencode-live"
export * as sessionLiveDriver from "./drivers/session-live"
export * as transportDriver from "./drivers/transport"
export * as hostBinding from "./bindings/host-binding"
export * as opencodeBinding from "./bindings/opencode-binding"

// Scanners, profiles, packager, wraps, workflow & boilerplate extraction
export * as auditScanner from "./scanners/audit"
export * as lspScanner from "./scanners/lsp"
export * as pbaBanks from "./scanners/pba-banks"
export * as pbaScanner from "./scanners/pba"
export * as ptaScanner from "./scanners/pta"
export * as scannerShared from "./scanners/shared"
export * as traceScanner from "./scanners/trace"
export * as defaultProfile from "./profiles/default"
export * as salesProfile from "./profiles/sales"
export * as sharedProfile from "./profiles/shared"
export * as tradingProfile from "./profiles/trading"
export * as tridentProfile from "./profiles/trident"
export * as packagerChain from "./packager/chain"
export * as packagerShared from "./packager/shared"
export * as packagerSkill from "./packager/skill"
export * as packagerTool from "./packager/tool"
export * as artifactGateWrap from "./wraps/artifact-gate"
export * as behaviorEngineWrap from "./wraps/behavior-engine"
export * as effectLspWrap from "./wraps/effect-lsp"
export * as toolEngineWrap from "./wraps/tool-engine"
export * as workflowActivities from "./workflow/activities"
export * as workflowRunner from "./workflow/jesl-run"
export * as boilerplateExtraction from "./boilerplate/extraction"
export * as testingHarness from "./testing/mod"

// Born kernel libraries
export * as autoresearchMachine from "./kernels/autoresearch/aether-machine"
export * as autoresearchDriver from "./kernels/autoresearch/driver"
import * as _autoresearchProgram from "./kernels/autoresearch/effect-program"
export const autoresearchProgram = Object.freeze({ ..._autoresearchProgram })
export * as autoresearchProof from "./kernels/autoresearch/proof"
export * as autoresearchSchema from "./kernels/autoresearch/schema"
export * as bibleToSpecActivities from "./kernels/bible-to-spec/activities"
export * as eventBusMachine from "./kernels/event-bus/aether-machine"
export * as eventBusDriver from "./kernels/event-bus/driver"
export * as eventBusProgram from "./kernels/event-bus/effect-program"
export * as eventBusProof from "./kernels/event-bus/proof"
export * as eventBusSchema from "./kernels/event-bus/schema"
export * as ideaToBibleActivities from "./kernels/idea-to-bible/activities"
export * as kernelBuilderEmit from "./kernels/kernel-builder/emit"
export * as kernelBuilderProof from "./kernels/kernel-builder/proof"
export * as kernelsToCodeActivities from "./kernels/kernels-to-code/activities"
export * as planWeaverActivities from "./kernels/plan-weaver/activities"
export * as scopeCheckMachine from "./kernels/scope-check/aether-machine"
export * as scopeCheckDriver from "./kernels/scope-check/driver"
export * as scopeCheckProgram from "./kernels/scope-check/effect-program"
export * as scopeCheckProof from "./kernels/scope-check/proof"
export * as scopeCheckSchema from "./kernels/scope-check/schema"
export * as shipActivities from "./kernels/ship/activities"
export * as skillConverter from "./kernels/skill-converter/convert"
export * as skillConverterProof from "./kernels/skill-converter/proof"
export * as specToKernelsActivities from "./kernels/spec-to-kernels/activities"
export * as testingPipelineProof from "./kernels/testing-pipeline/proof"
export * as verifyActivities from "./kernels/verify/activities"
