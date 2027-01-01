---
type: jesl-capsule
id: 'jesl-aether-embedded-agents'
tldr: 'Aether Agents embed as bracketed circuit nodes inside JESL workflows behind the Llm Context.Tag (callModel only, repair.max=2, confidenceFloor=0.55) with discrete LASME aqueduct separation.'
statement: 'Per Aether Circuit Board Law 13: Aether Agents = circuit nodes, JESL = copper/netlist, Tokenflow = current, Caps/Layers = power rails, Journal = ground. Generation nodes (prompt, subagent-dispatch) are forbidden on tier 1 ([JESL TIER-VIOLATION]) and MUST carry bracket.contract on tier 2 ([JESL UNBRACKETED-GENERATION]); nodes/prompt.ts invokes LlmService.callModel exclusively (never generate; zero @effect/ai in core), retries contract violations up to Schema.Literal(2), and returns INCONCLUSIVE below confidenceFloor (default 0.55). Drivers bind capabilities as Effect Layers (CliLive: Shell/Fs/Http/Journal; OpenCodeLive: +ToolClient/Subagent/Llm/Emit; TestLive/MockLlmLive for zero-spend proofs). Host events traverse discrete LASME layers: Lexicon (FLAG, no I/O) -> State Machine (PERMIT, no I/O) -> Adapter (vars) -> JESL Engine (runProgram) -> Actor (fiber Scope).'
members: 'jesl-fractal-card-architecture, d10-caps-layers, d11-tier-bracket, f-llm-generate-vs-callmodel, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/nodes/prompt.ts, Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/kernels/autoresearch/aether-machine.ts'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/kernels/autoresearch/aether-machine.ts:1-21'
---

# Aether Embedded Agents Inside JESL Workflows

- **No Model Inside the Die:** The die never hardcodes an LLM SDK; `Llm ∈ caps` requires a named `driver` (`DRIVER_MISSING_WHEN_LLM`), and an unbound `Llm` rail refuses loudly (`[JESL CAP-UNBOUND]`).
- **Two-Layer Output Verification:** Prompt bracket enforces structural contract (`json`, `repair.max = 2`) + confidence floor (`0.55`); downstream deterministic `gate` / `math-eval` / `oracle-gate` verifies semantic/payload legality (e.g., Autoresearch `verify` blows `FAIL@verify` on `[FILL]` even when JSON syntax passed).
