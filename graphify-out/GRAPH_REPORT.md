# Graph Report - fractal-intel-mcp  (2026-12-30)

## Corpus Check
- 26 files · ~41,445 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 280 nodes · 695 edges · 16 communities (10 shown, 6 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2249e4d1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- JobStore
- l1_sandbox_runtime.test.ts
- contracts.ts
- FiMcpError
- package.json
- compilerOptions
- fractal-intel-mcp
- runtime_layers.ts
- mcp_server.ts
- LiveStdioMcpClient
- StdioMcpClient
- LiveStdioMcpClient
- Fractal Intelligence Unified MCP (`fractal-intel-mcp`)
- deploy_mcp.sh
- fractal-intel-mcp — Checkpoint Manifest
- VISUAL_CHECKPOINTS_LOG.md

## God Nodes (most connected - your core abstractions)
1. `FiMcpError` - 48 edges
2. `JobStore` - 29 edges
3. `assertSafePath()` - 20 edges
4. `BrainJobSupervisor` - 19 edges
5. `runPipedCommand()` - 19 edges
6. `makeFiRuntimeLayer()` - 19 edges
7. `toFileUri()` - 12 edges
8. `runSuite` - 12 edges
9. `queryCanonReadOnly()` - 11 edges
10. `FiMcpPaths` - 11 edges

## Surprising Connections (you probably didn't know these)
- `buildSuite()` --calls--> `runFacEval()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/fac_sdk_bridge.ts
- `buildSuite()` --calls--> `handleCliFlags()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/mcp_server.ts
- `buildSuite()` --calls--> `scanForYamlViolations()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/output_firewall.ts
- `buildSuite()` --calls--> `finalizeEnvelope()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/output_firewall.ts
- `buildSuite()` --calls--> `assertSafePath()`  [EXTRACTED]
  testing/pbt/fractal_intel_mcp_invariants.pbt.ts → src/tool_validator.ts

## Import Cycles
- None detected.

## Communities (16 total, 6 thin omitted)

### Community 0 - "JobStore"
Cohesion: 0.09
Nodes (12): isPidAlive(), readTail(), JobStore, buildSuite(), FIA_FTA_BIN, isPidAlive(), MCP_BIN, OWNED_REPOS (+4 more)

### Community 1 - "l1_sandbox_runtime.test.ts"
Cohesion: 0.15
Nodes (21): FAST_TOOL_TIMEOUT_MS, REAP_SIGKILL_GRACE_MS, FacCardSummary, GoldenFixtureCase, listFacCards(), PyGoldenRow, readFacArchetypesManifest(), readFacCard() (+13 more)

### Community 2 - "contracts.ts"
Cohesion: 0.07
Nodes (37): ActiveJobHandle, AuditLaunchParams, RFC-8259, AGY_REPOS_ROOT, CANONICAL_JOBS_DB_NAME, DEFAULT_HOME, FI_MCP_SCHEMA, FI_TOOL_NAMES (+29 more)

### Community 3 - "FiMcpError"
Cohesion: 0.16
Nodes (23): BrainJobSupervisor, extractReceiptMeta(), parseStrictJsonOrNdjson(), streamPipeToLogAndWatchdog(), FiMcpError, runFacPyGolden24(), readStreamWithWatchdog(), runPipedCommand() (+15 more)

### Community 4 - "package.json"
Cohesion: 0.07
Nodes (29): effect, @fac/brain-core, @fac/core, @fac/dataset, @fac/effect, bin, fractal-intel-mcp, dependencies (+21 more)

### Community 5 - "compilerOptions"
Cohesion: 0.11
Nodes (18): bun, dist, node_modules, src/**/*.ts, tests/**/*.ts, compilerOptions, esModuleInterop, forceConsistentCasingInFileNames (+10 more)

### Community 6 - "fractal-intel-mcp"
Cohesion: 0.50
Nodes (3): fractal-intel-mcp script, FI_MCP_JOBS_DB_NAME, FI_MCP_STATE_DIR

### Community 7 - "runtime_layers.ts"
Cohesion: 0.12
Nodes (28): CanonCardEntry, CanonCorpus, extractTitleAndSnippet(), getCanonCounts(), loadCorpusFiles(), queryCanonReadOnly(), readTextReadOnly(), walkMarkdownFilesReadOnly() (+20 more)

### Community 8 - "mcp_server.ts"
Cohesion: 0.23
Nodes (11): FI_MCP_SERVER_NAME, FI_MCP_SERVER_VERSION, FI_TOOL_DEFINITIONS, handleCliFlags(), handleRpcMessage(), JsonRpcRequest, main(), processJsonRpcLine() (+3 more)

### Community 12 - "Fractal Intelligence Unified MCP (`fractal-intel-mcp`)"
Cohesion: 0.50
Nodes (3): Fractal Intelligence Unified MCP (`fractal-intel-mcp`), Hard Rules, Tool Routing Table (16 `fi_*` Tools)

## Knowledge Gaps
- **75 isolated node(s):** `name`, `version`, `type`, `private`, `main` (+70 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `FiMcpError` connect `FiMcpError` to `JobStore`, `l1_sandbox_runtime.test.ts`, `contracts.ts`, `runtime_layers.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Why does `JobStore` connect `JobStore` to `l1_sandbox_runtime.test.ts`, `contracts.ts`, `runtime_layers.ts`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Why does `StdioMcpClient` connect `StdioMcpClient` to `contracts.ts`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **What connects `name`, `version`, `type` to the rest of the system?**
  _75 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `JobStore` be split into smaller, more focused modules?**
  _Cohesion score 0.08636977058029689 - nodes in this community are weakly interconnected._
- **Should `contracts.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07317073170731707 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._