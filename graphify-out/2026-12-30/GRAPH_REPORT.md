# Graph Report - fractal-intel-mcp  (2026-12-27)

## Corpus Check
- 24 files · ~26,713 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 261 nodes · 630 edges · 14 communities (9 shown, 5 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2e9661a4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- runtime_layers.ts
- JobStore
- contracts.ts
- package.json
- FiMcpError
- fac_sdk_bridge.ts
- compilerOptions
- l1_sandbox_runtime.test.ts
- LiveStdioMcpClient
- StdioMcpClient
- LiveStdioMcpClient
- Fractal Intelligence Unified MCP (`fractal-intel-mcp`)
- fractal-intel-mcp
- deploy_mcp.sh

## God Nodes (most connected - your core abstractions)
1. `FiMcpError` - 43 edges
2. `JobStore` - 25 edges
3. `assertSafePath()` - 19 edges
4. `BrainJobSupervisor` - 17 edges
5. `runPipedCommand()` - 17 edges
6. `makeFiRuntimeLayer()` - 16 edges
7. `toFileUri()` - 12 edges
8. `runSuite` - 12 edges
9. `queryCanonReadOnly()` - 11 edges
10. `FiMcpPaths` - 11 edges

## Surprising Connections (you probably didn't know these)
- `buildSuite()` --calls--> `assertSafePath()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/tool_validator.ts
- `buildSuite()` --calls--> `runFacEval()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/fac_sdk_bridge.ts
- `runSuite` --calls--> `JobStore`  [EXTRACTED]
  testing/st/st5_live_mcp_and_stack.ts → src/job_store.ts
- `buildSuite()` --calls--> `handleCliFlags()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/mcp_server.ts
- `buildSuite()` --calls--> `scanForYamlViolations()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/output_firewall.ts

## Import Cycles
- None detected.

## Communities (14 total, 5 thin omitted)

### Community 0 - "runtime_layers.ts"
Cohesion: 0.11
Nodes (29): FAST_TOOL_TIMEOUT_MS, FiMcpPaths, FiToolResult, MAX_CONCURRENT_FAST, REAP_SIGKILL_GRACE_MS, resolveFiMcpPaths(), cleanupTempDir(), FiaOp (+21 more)

### Community 1 - "JobStore"
Cohesion: 0.09
Nodes (12): SQLITE_BUSY_TIMEOUT_MS, FiJobStatus, FiJobUpdate, JobStore, FIA_FTA_BIN, isPidAlive(), MCP_BIN, OWNED_REPOS (+4 more)

### Community 2 - "contracts.ts"
Cohesion: 0.09
Nodes (27): AGY_REPOS_ROOT, DEFAULT_HOME, FI_MCP_SCHEMA, FI_MCP_SERVER_NAME, FI_MCP_SERVER_VERSION, FI_TOOL_DEFINITIONS, FI_TOOL_NAMES, FiMcpEnvelope (+19 more)

### Community 3 - "package.json"
Cohesion: 0.07
Nodes (29): effect, @fac/brain-core, @fac/core, @fac/dataset, @fac/effect, bin, fractal-intel-mcp, dependencies (+21 more)

### Community 4 - "FiMcpError"
Cohesion: 0.17
Nodes (19): ActiveJobHandle, AuditLaunchParams, BrainJobSupervisor, extractReceiptMeta(), isPidAlive(), parseStrictJsonOrNdjson(), readTail(), streamPipeToLogAndWatchdog() (+11 more)

### Community 5 - "fac_sdk_bridge.ts"
Cohesion: 0.14
Nodes (23): CanonCardEntry, CanonCorpus, extractTitleAndSnippet(), getCanonCounts(), loadCorpusFiles(), queryCanonReadOnly(), readTextReadOnly(), walkMarkdownFilesReadOnly() (+15 more)

### Community 6 - "compilerOptions"
Cohesion: 0.11
Nodes (18): bun, dist, node_modules, src/**/*.ts, tests/**/*.ts, compilerOptions, esModuleInterop, forceConsistentCasingInFileNames (+10 more)

### Community 7 - "l1_sandbox_runtime.test.ts"
Cohesion: 0.25
Nodes (13): INLINE_PAYLOAD_CAP_BYTES, makeEnvelope(), runFacEval(), handleCliFlags(), assertOutputClean(), buildCompactSummary(), finalizeEnvelope(), scanForYamlViolations() (+5 more)

### Community 11 - "Fractal Intelligence Unified MCP (`fractal-intel-mcp`)"
Cohesion: 0.50
Nodes (3): Fractal Intelligence Unified MCP (`fractal-intel-mcp`), Hard Rules, Tool Routing Table (16 `fi_*` Tools)

## Knowledge Gaps
- **72 isolated node(s):** `name`, `version`, `type`, `private`, `main` (+67 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `JobStore` connect `JobStore` to `runtime_layers.ts`, `FiMcpError`, `l1_sandbox_runtime.test.ts`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Why does `FiMcpError` connect `FiMcpError` to `runtime_layers.ts`, `JobStore`, `contracts.ts`, `fac_sdk_bridge.ts`, `l1_sandbox_runtime.test.ts`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Why does `StdioMcpClient` connect `StdioMcpClient` to `contracts.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _72 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `runtime_layers.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11095305832147938 - nodes in this community are weakly interconnected._
- **Should `JobStore` be split into smaller, more focused modules?**
  _Cohesion score 0.08571428571428572 - nodes in this community are weakly interconnected._
- **Should `contracts.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08817204301075268 - nodes in this community are weakly interconnected._