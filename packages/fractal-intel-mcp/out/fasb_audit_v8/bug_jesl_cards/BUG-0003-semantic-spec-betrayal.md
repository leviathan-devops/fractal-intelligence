# BUG-0003 · SEMANTIC_SPEC_BETRAYAL (`RED_FLAG` · `HIGH` · `SCHEMA_MISMATCH`)

- **Machine JESL Card (0-LLM JSON):** `BUG-0003-semantic-spec-betrayal.jesl.json`
- **Disk Location:** `src/rg_ripwire_bridge.ts:92-94` (`runRgSearch`) · **SHA-256:** `f050f1aba7336e66810ba7edc4663190b18d7bdcd1c61fe755c305ed745da2bc`
- **Blast & Graph Context:** Callers=["src/runtime_layers.ts:43::executeToolInner"] | Community=`comm-01-src` | Node=`node:src/rg_ripwire_bridge.ts::runRgSearch`
- **Violated MPSE Cards:** `BUILD-MPSE-01`, `FAC-AX-01`, `FAC-AX-02`

## Part 1 · Verbatim Disk Evidence (`rg` Verified)
```typescript
  for (const rawLine of res.stdout.split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    const evt = JSON.parse(rawLine) as {
```

## Full Aether Diagnosis & Failure Psychology
BUILD-MPSE-01 requires rg_ripwire_bridge.ts to filter raw NUL bytes (\x00) before JSON parsing, but runRgSearch feeds every raw rg output line straight into JSON.parse at line 94 and only checks for NUL after decoding lineText at line 109. If rg stdout contains a raw NUL byte, JSON.parse throws an uncaught SyntaxError that propagates out of runRgSearch and surfaces as FI_MCP_INTERNAL_ERROR instead of recording the file in binary_files_skipped and continuing. Every fi_rg_search call over binary/NUL-containing output is impacted.

- **Transcript CoT Causal Trace (`semantica_rca.json`):** `Trusting JSON.parse to safely handle raw rg stdout and deferring the NUL byte check until after decoding the line text.`
- **Observed Mechanical Proof:** JSON.parse(rawLine) executes unconditionally at line 94; NUL detection occurs only post-parse on lineText at line 109.

## Part 2 · Violated MPSE Laws & Step-by-Step Remediation

### Violation 1 · `BUILD-MPSE-01` — FD-1 Isolation, In-Process FAC, and WAL-Bounded Audit Execution
- **Violated Equation:** $rawLine.contains(\x00) => binarySkipped.add(file) ∧ ¬JSON.parse(rawLine)$
- **What Was Violated:** SEMANTIC_SPEC_BETRAYAL (`SCHEMA_MISMATCH`) detected in `src/rg_ripwire_bridge.ts:92-94`.
- **How It Was Violated (Mechanical AST/Runtime Proof):** JSON.parse(rawLine) executes unconditionally at line 94; NUL detection occurs only post-parse on lineText at line 109.
- **Why It Was Violated (Failure Psychology):** Trusting JSON.parse to safely handle raw rg stdout and deferring the NUL byte check until after decoding the line text.
- **Exact Engineering Solution:**
  1. For every rawLine, check rawLine.includes("\0") before JSON.parse and skip/add to binary_files_skipped without attempting to parse it.
  2. **Zero-LLM Verification Gate:** `jq .jesl_verify_card bug_jesl_cards/BUG-0003-semantic-spec-betrayal.jesl.json > /tmp/BUG-0003.verify.json && bun run jesl-v3-kernel/cli/main.ts validate /tmp/BUG-0003.verify.json` AND `bin/fasb audit <target> --spec <spec>` MUST clear `SCHEMA_MISMATCH` with `exit 0`.
### Violation 2 · `FAC-AX-01` — Stratified Tensor ValidMask & Non-Degenerate Axis Variance
- **Violated Equation:** $\forall c \in \mathcal{T}:\; \text{missing}(c) \implies \text{ValidMask}(c) = \text{false}$
- **Axiom Binding:** Secondary invariant breached by `SEMANTIC_SPEC_BETRAYAL` (`SCHEMA_MISMATCH`) at `src/rg_ripwire_bridge.ts:92-94`; remediated jointly by Violation 1's fix and cleared when `bin/fasb audit` exits `0`.
### Violation 3 · `FAC-AX-02` — Split-Merge Acyclic FCP DAG & Orthogonal Branch Isolation
- **Violated Equation:** $|\text{KahnSort}(V, E)| = |V| \;\land\; \text{Cycles}(V, E) = \emptyset$
- **Axiom Binding:** Secondary invariant breached by `SEMANTIC_SPEC_BETRAYAL` (`SCHEMA_MISMATCH`) at `src/rg_ripwire_bridge.ts:92-94`; remediated jointly by Violation 1's fix and cleared when `bin/fasb audit` exits `0`.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `SHIP_BLOCKED` · `HARD_DENY` (`matrix_score=-Infinity`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-01` (`p=1.0000`)
- **Hard Vetoes:** `["DEGENERATE_AXIS_VARIANCE","SCHEMA_MISMATCH"]`
- **Downstream Blast Hops:** `h1=1`, `h2=1`, `h3=0`
<!-- PASS2_FCP_END -->
