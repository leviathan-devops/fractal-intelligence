# BUG-0002 · SEMANTIC_SPEC_BETRAYAL (`RED_FLAG` · `HIGH` · `SCHEMA_MISMATCH`)

- **Machine JESL Card (0-LLM JSON):** `BUG-0002-semantic-spec-betrayal.jesl.json`
- **Disk Location:** `src/fac_sdk_bridge.ts:287-297` (`runFacGolden24Parity`) · **SHA-256:** `7ef8b024e484854e9c6c49c650f689a39938d2ec308305004111d73396fee70d`
- **Blast & Graph Context:** Callers=["src/fac_sdk_bridge.ts:324::runFacQuery","src/substrate_health.ts:63::check"] | Community=`comm-01-src` | Node=`node:src/fac_sdk_bridge.ts::runFacGolden24Parity`
- **Violated MPSE Cards:** `BUILD-MPSE-01`, `FAC-AX-11`, `FAC-AX-01`

## Part 1 · Verbatim Disk Evidence (`rg` Verified)
```typescript
      cmpScore(dCore.score, dEff.score);
      cmpScore(dCore.score, py.score);

      for (const archId of Object.keys(mCore.probabilities)) {
        const pCore = mCore.probabilities[archId];
        const pEff = mEff.probabilities[archId];
        const pPy = py.probabilities[archId];
        if (typeof pCore !== "number" || typeof pEff !== "number" || typeof pPy !== "number") {
          maxDiff = Number.POSITIVE_INFINITY;
        } else {
          maxDiff = Math.max(maxDiff, Math.abs(pCore - pEff), Math.abs(pCore - pPy));
```

## Full Aether Diagnosis & Failure Psychology
The golden-24 tri-parity gate compares each non-reference runtime only against fac-ts and never compares fac-effect with fac-py. With fac-ts=0, fac-effect=+0.8e-9, and fac-py=-0.8e-9, the code records parity_max_diff=0.8e-9 and ok=true even though fac-effect and fac-py differ by 1.6e-9; the same omission exists for score and probability comparisons. Callers of fi_fac_query(mode='parity') therefore receive a false tri-parity assurance and FI_MCP_FAC_PARITY_DRIFT is not raised when true pairwise drift exceeds the 1e-9 tolerance.

- **Transcript CoT Causal Trace (`semantica_rca.json`):** `Assuming deviations measured against fac-ts bound the distance between fac-effect and fac-py is invalid; max pairwise drift can be twice the reported value.`
- **Observed Mechanical Proof:** maxDiff aggregates only |ts-effect| and |ts-py|; |effect-py| is never evaluated for scores or probabilities.

## Part 2 · Violated MPSE Laws & Step-by-Step Remediation

### Violation 1 · `BUILD-MPSE-01` — FD-1 Isolation, In-Process FAC, and WAL-Bounded Audit Execution
- **Violated Equation:** $max over all runtime pairs (ts,effect), (ts,py), (effect,py) of |score_a - score_b| <= 1e-9$
- **What Was Violated:** SEMANTIC_SPEC_BETRAYAL (`SCHEMA_MISMATCH`) detected in `src/fac_sdk_bridge.ts:287-297`.
- **How It Was Violated (Mechanical AST/Runtime Proof):** maxDiff aggregates only |ts-effect| and |ts-py|; |effect-py| is never evaluated for scores or probabilities.
- **Why It Was Violated (Failure Psychology):** Assuming deviations measured against fac-ts bound the distance between fac-effect and fac-py is invalid; max pairwise drift can be twice the reported value.
- **Exact Engineering Solution:**
  1. Evaluate all three runtime pairs for score and probabilities before setting ok = maxDiff <= FAC_PARITY_TOLERANCE.
  2. **Zero-LLM Verification Gate:** `jq .jesl_verify_card bug_jesl_cards/BUG-0002-semantic-spec-betrayal.jesl.json > /tmp/BUG-0002.verify.json && bun run jesl-v3-kernel/cli/main.ts validate /tmp/BUG-0002.verify.json` AND `bin/fasb audit <target> --spec <spec>` MUST clear `SCHEMA_MISMATCH` with `exit 0`.
### Violation 2 · `FAC-AX-11` — Downward One-Way Plane Isolation & Zero Orphan Modules
- **Violated Equation:** $\forall (u \to v) \in E:\; \text{layer}(u) \ge \text{layer}(v)$
- **Axiom Binding:** Secondary invariant breached by `SEMANTIC_SPEC_BETRAYAL` (`SCHEMA_MISMATCH`) at `src/fac_sdk_bridge.ts:287-297`; remediated jointly by Violation 1's fix and cleared when `bin/fasb audit` exits `0`.
### Violation 3 · `FAC-AX-01` — Stratified Tensor ValidMask & Non-Degenerate Axis Variance
- **Violated Equation:** $\forall c \in \mathcal{T}:\; \text{missing}(c) \implies \text{ValidMask}(c) = \text{false}$
- **Axiom Binding:** Secondary invariant breached by `SEMANTIC_SPEC_BETRAYAL` (`SCHEMA_MISMATCH`) at `src/fac_sdk_bridge.ts:287-297`; remediated jointly by Violation 1's fix and cleared when `bin/fasb audit` exits `0`.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `SHIP_BLOCKED` · `HARD_DENY` (`matrix_score=-Infinity`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-01` (`p=1.0000`)
- **Hard Vetoes:** `["DEGENERATE_AXIS_VARIANCE","SCHEMA_MISMATCH"]`
- **Downstream Blast Hops:** `h1=2`, `h2=1`, `h3=0`
<!-- PASS2_FCP_END -->
