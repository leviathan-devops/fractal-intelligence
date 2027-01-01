/**
 * @fac/brain-core — Public Barrel Export.
 *
 * Shared event-driven runtime substrate, NDJSON stream protocol, idle watchdog,
 * async SQLite WAL lock, ACP harness, 3-chokepoint JESL firewall, SOPK filter,
 * real AST extractor, and :8090 Semantic Architecture Integrity Gate.
 */

export * from "./contracts";
export * from "./stream_protocol";
export * from "./idle_watchdog";
export * from "./async_sqlite_lock";
export * from "./acp_agent_registry";
export * from "./acp_warm_broker";
export * from "./aether_acp_harness";
export * from "./stage0_merkle_cache";
export * from "./jesl_output_gate";
export * from "./scope_memory";
export * from "./stage1_sopk_filter";
export * from "./ast_arch_extractor";
export * from "./semantic_arch_gate";
export * from "./git_source_walk";
export * from "./semantica_loader";
