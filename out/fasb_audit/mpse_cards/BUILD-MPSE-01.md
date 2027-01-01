# BUILD-MPSE-01 · FIA Engine Anchored Fractal Planner Invariants

**Companion:** BUILD-MPSE-01.json · **Class:** product_cli · **Spec:** docs/FIA_ENGINE_SPEC.md

## 1. Raw Intuitive Mental Model & Contrast Geometry

@fia/engine is a **frozen-root fractal planning spine**: a parent container anchor
is sealed before any leaf step, then every turn traverses the same unbroken chain.
Contrast a stateless "smart planner" that invents defaults, smooths non-finite
scores, and forgets walls. The real geometry is strictly layered and fail-closed:

```text
┌──────────────────────────────────────────────────────────────┐
│ L4  cli.ts / bin/fia-engine: 7 JSON verbs, exit 0 or 2      │
│         ▼                                                    │
│ L3  SweFiaConnector / PlutusFiaConnector (read-only feeds)  │
│         ▼                                                    │
│ L2  FiaSessionPlanner (planner.ts): gate ► matrix ► solve  │
│         ▼                                                    │
│ L1  SQLite-WAL store (store.ts) · stateSha256 · |dw| = 0    │
│         ▼                                                    │
│ L0  @fac/core + @fac/effect frozen math (no shadow classes) │
└──────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

FiaSessionPlanner.step() fixes the order: anchor gate, StratifiedTensor,
DecisionMatrix veto, assertAxisVariance, Cauchy IRLS, solveViterbi2Best, polarity, WAL.

$$
(|P_t| = 0) \implies (\mathrm{action}_t = \mathrm{HARD\_VETO} \land \mathrm{score}_t = -\infty)
$$

$$
(V_t \ne \emptyset \lor \neg \mathrm{RUNTIME\_PROVEN}_t \lor \exists a: (\mathrm{validCount}_a < 2 \lor \mathrm{Var}_a \le 10^{-6})) \implies (\mathrm{factorSolution}_t = \bot \land \mathrm{score}_t = -\infty)
$$

$$
\forall w \in W_t: |w_{\mathrm{reload}} - w_{\mathrm{original}}| = 0 \land \max_i |x_i^{\mathrm{Py}} - x_i^{\mathrm{TS}}| < 10^{-6}
$$

`computeStateSha256` binds anchors, forces, and decisions; Cauchy uses `scaleC=1.0`,
`maxIter=80`, `tol=1e-7`, and preserves `UnanchoredFactorGraphError` on disconnected components.

## 3. Base-Weight Failure Root (`impulse_root`)

**Impulse root:** local convenience beats persisted global invariants. The tempting
shortcut treats the planner as a stateless calculator: skip anchor freeze, let
`catchAll(() => Effect.void)` erase WAL failures, accept "close enough" reload
weights, and flatten `"-Infinity"` with `Math.tanh`. That manufactures false
progress exactly where the spec demands fail-closed refusal. The cure is structural:
parent gate before math, veto before scoring, exact IEEE-754 equality plus SHA-256
tamper checks, and a typed error or CLI exit `2` for every violation.

## 4. Micro-Nuances & Edge Traps

- **Wire non-finites:** `decodeWireScore` decodes `"-Infinity"`/`"Infinity"`; SWE
  `pass2_fcp_enrichment.hard_vetoes` and non-finite scores become vetoes, while those
  cells stay masked `valid: false`—never flattened to finite numbers.
- **Optional fourth axis:** `SweFiaConnector` adds `triage_confidence` only when one
  card has a finite score; absent cards stay masked, with zero synthetic infill.
- **Wall identity:** `wallMatchesBugId` matches exact `bugId` token boundaries;
  substring `.includes()` is forbidden.
- **Plutus confinement:** `resolveConfinedPath`, `isInside`, and allowlists on
  `pair`, `month`, `pairPrefix`, `monday` block traversal; reads use `Fs.readFileSync`;
  unavailable `p3_p4_live` feeds remain `valid: false`.
- **Persistence:** WAL, `busy_timeout=15000`, `foreign_keys=ON`; `FiaAnchorTamperError`
  fires without a valid `overrideReceiptSha`; no YAML or shadow math classes.

## 5. Cross-Domain Isomorphisms

Both connectors share one planner. SWE upstream-to-downstream `FcpDag` ordering maps
to Plutus `1D → 4H → 1H → 30m` coupling anchored at the `1D` close midpoint.
A baseline/schema anchor hash maps to a frozen HTF catalyst hash; a `-1` wall for a
regressed fix maps to a repulsion barrier for a failed regime; 2-best Viterbi margin
maps to runner-up remediation or regime. Both domains share masked validity, veto
dominance, and WAL state hashing—domain-agnostic proof, not a rebranded toy.

## 6. Scope Boundary

In scope: the Bun + Effect-TS `@fia/engine` package, `bin/fia-engine` with seven JSON
verbs (`freeze-anchor`, `add-wall`, `step`, `inspect`, `swe-plan`, `plutus-eval`,
`parity-check`), planner, SQLite-WAL store, both connectors, and tests `planner.test.ts`,
`parity.test.ts`, `connectors.test.ts`. Out of scope: mutating frozen repos
(`fractal-architecture-core`, `jesl-v3-kernel`, `plutus-vision-evolved`, `fasb-cli`,
`fisb-cli`), adding a queue/orchestrator, or introducing YAML or shadow math.
Plutus reads remain strictly read-only.

## 7. Failure Counterexamples & Verification Gate

1. **Unanchored step:** `step()` with `parentAnchors=[]` must raise
   `FiaUnanchoredSessionError` (`HARD_VETO`, score `-Infinity`, CLI `exit 2`); no default.
2. **Tamper after freeze:** edit `parent_anchors` or dual-column `polarity_forces`;
   `loadState()` must recompute `stateSha256` and raise `FiaParityError`.
3. **Finite washout:** pass SWE `matrix_score="-Infinity"` through `Math.tanh`; the
   bug is a false finite verdict. Correct path decodes wire and applies veto dominance.
4. **Swallowed commit:** wrap `channels.write` in `catchAll(() => Effect.void)`; a
   failed WAL write must fail closed, not return `{ ok: 1 }` or leave stale state.

Verification gate: `bunx tsc --noEmit`; `bun test`; `assert(|w_reload - w_original| === 0)`;
live `fia-fta-core` parity `max_abs_diff < 1e-6`; CLI exit `0`/`2`; zero YAML; zero shadow math.

<!-- PASS2_FCP_START -->
## Pass-2 · Phase-2 FCP Matrix & Blast Verdict
- **Verdict:** `FRACTAL_VERIFIED` · `ALLOW` (`matrix_score=0.9376784166666667`)
- **Matched Archetype (272w BM-TCA):** `FAC-AX-09` (`p=0.0061`)
- **Hard Vetoes:** `[]`
- **Downstream Blast Hops:** `h1=5`, `h2=0`, `h3=0`
<!-- PASS2_FCP_END -->
