> **MPSE Metadata JSON:** `FAC-AX-08-cross-runtime-tri-parity-wire-law.json` · **ID:** `FAC-AX-08` · **Tier:** `W5` · **Guard:** `FAC_PARITY_DRIFT`
> **FCP Axis:** Python ↔ Bun/TS ↔ Effect-TS Numerical & Wire Parity · **CSA Ref:** `schemas/fac_wire.json | cli/fac-ctl:parity`
> **TL;DR:** Polyglot implementations across fac-py (Python 3.12), fac-ts (Bun/TS), and fac-effect (Effect-TS) MUST never import across runtimes, MUST exchange non-finite IEEE-754 values via explicit tagged wire sentinels (\"-Infinity\", \"NaN\") plus ValidMask, and MUST match numerically within < 1e-6 on golden fixtures.
> **Impulse Root Cured:** Relying on native json.dumps/JSON.stringify for -Infinity/NaN (which silently turns -Infinity into null -> 0.0 in JS) or letting Python and TS solvers drift.
> **Anchor:** `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §0, §4, §8; fia-fta-core/jesl_bridge.py:91-100`
# FAC-AX-08 · Cross-Runtime Tri-Parity & Tagged Non-Finite Wire Law (`W5` · Weight `100`)

## 1. The Raw Intuitive Mental Model (Two Flight Computers Built From One Spec)
Spacecraft flight computers often run independent software stacks on separate processors. Now watch what happens when a Python backend (`fac-py`) and a TypeScript/Effect-TS kernel (`fac-ts` / `jesl-v3-kernel`) speak JSON without a strict wire contract:
- Python's `json.dumps(-math.inf)` emits bare `-Infinity` (invalid RFC-8259 JSON!). TypeScript's `JSON.stringify(-Infinity)` silently emits **`null`** — turning a lethal `-Infinity HARD_DENY` into `null`, which downstream code coerces to `0.0`!
- Meanwhile, slight differences in IRLS division floors or variance denominators (`N` vs `N-1`) cause Python and TypeScript to return divergent verdicts on identical inputs. **Tri-Parity Wire Law** pins both wire serialization (`fac_wire.json`) and `< 1e-6` subprocess parity (`fac-ctl parity`).

```text
┌────────────────────────────────────────────────────────────────────────┐
│ UNCONTROLLED JSON SERIALIZATION (SILENT VETO ERASURE & DRIFT)          │
├────────────────────────────────────────────────────────────────────────┤
│  TS: JSON.stringify({ score: -Infinity }) ─► {"score": null} ─► 0.0!   │
│  Py: var(ddof=1) vs TS: var(ddof=0)      ─► Divergent ALLOW vs DENY!   │
├────────────────────────────────────────────────────────────────────────┤
│ FAC-AX-08 TRI-PARITY & TAGGED WIRE LAW (< 1e-6 ACROSS ALL RUNTIMES)    │
├────────────────────────────────────────────────────────────────────────┤
│  [fac-py] ◄─ schemas/fac_wire.json ("-Infinity", ValidMask) ─► [fac-ts]│
│     │                                                             │    │
│     └────────────► fac-ctl parity: |Py - TS|_max < 1e-6 ◄─────────┘    │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mechanical Law & Formal Mathematical Equations

Let $\mathcal{R} = \{\texttt{fac-py}, \texttt{fac-ts}, \texttt{fac-effect}\}$ be the runtime implementations sharing wire schema `schemas/fac_wire.json` and golden corpus $\mathcal{G}_{50}$. Every scalar numeric field $x$ on the wire MUST pass the tagged bijection:
$$\text{Encode}_{\text{wire}}(x) = \begin{cases} \texttt{"-Infinity"} & x = -\infty \\ \texttt{"Infinity"} & x = +\infty \\ \texttt{"NaN"} & \text{isnan}(x) \\ x \in \mathbb{R}_{\text{finite}} & \text{otherwise} \end{cases}$$
And across every golden fixture $g \in \mathcal{G}_{50}$, cross-runtime numeric divergence and discrete decision equality MUST satisfy:
$$\max_{g \in \mathcal{G}_{50}} \left| f_{\text{Py}}(g) - f_{\text{TS}}(g) \right| < \varepsilon_{\text{parity}} \quad (\varepsilon_{\text{parity}} = 10^{-6}), \qquad \forall g \in \mathcal{G}_{50}:\; \text{Action}_{\text{Py}}(g) \equiv \text{Action}_{\text{TS}}(g)$$
with strict process isolation: neither runtime imports the other; parity is proven live across spawned Bun and Python subprocesses.

| Wire Field | Valid JSON Representation | Forbidden Native Behavior | Failure Code |
| :--- | :--- | :--- | :--- |
| `score` (`-inf`) | `"-Infinity"` string literal | `null` (JS) or bare `-Infinity` (Py) | `FAC_WIRE_SCHEMA_INVALID` |
| `ValidMask` | Explicit `boolean[]` per cell | Implicit `0.0` backfill on missing | `DEGENERATE_AXIS_VARIANCE` |
| `max_delta` | `< 1e-6` across `golden_24.json` | Single-runtime self-comparison | `FAC_PARITY_DRIFT` |

## 3. Why Base Weights Break Polyglot Parity (`impulse_root`)
1. **Default JSON Assumption:** Developers assume `json.dumps` / `JSON.stringify` handles numbers identically across languages until `NaN` or `-Infinity` arrives in production.
2. **Population vs. Sample Variance Mismatch:** Writing `statistics.variance` (`N-1`) in Python while writing `.reduce(...) / n` (`N`) in TypeScript introduces silent divergence on small axes.
3. **Single-Language Unit Testing:** Testing `fac-py` and `fac-ts` only against their own hardcoded fixtures misses subtle sign, clamping, or tie-breaking drift between runtimes.

## 4. Micro-Nuances & Edge Traps
1. **Strict JSON Compliance (`allow_nan=False`):** In Python, pass `allow_nan=False` to `json.dumps` after running `encode_wire()` so any unescaped `NaN`/`Infinity` throws `ValueError` at serialization time instead of leaking invalid JSON.
2. **Effect-TS Schema Tagged Union:** In `fac-ts` / Effect-TS, model wire scores as `Schema.Union(Schema.Number.pipe(Schema.finite()), Schema.Literal("-Infinity"), Schema.Literal("Infinity"), Schema.Literal("NaN"))` so malformed `null` payloads fail decoding (`FAC_WIRE_SCHEMA_INVALID`).
3. **Determinism on Tied Candidates (`Viterbi2Best` / `KahnSort`):** When two paths tie on floating score or zero in-degree, break ties lexicographically by node/state ID rather than hash-map iteration order.
4. **Loud Unavailability Over Fake Parity:** If `bun` is missing on a Python-only host, `fac-ctl parity` MUST fail loudly (`BUN_UNAVAILABLE`) — never fall back to comparing Python against Python!

## 5. Cross-Domain Structural Isomorphisms

| Domain | Independent Runtimes | Shared Tagged Wire Contract | Parity Gate |
| :--- | :--- | :--- | :--- |
| **FAC SDK (`fac-ctl`)** | `fac-py` (Py 3.12) ↔ `fac-ts` (Bun) ↔ Effect-TS | `schemas/fac_wire.json` (`"-Infinity"`, `ValidMask`) | `\|Py - TS\| < 1e-6` over 50 golden cases |
| **Plutus Pine↔Python** | Pine v6 (`Pinebox1`) ↔ Python `e1_delivery` | Exact `0.1`-pip quantized `Interval` JSON | Slide pixel + coordinate parity lock |
| **Flight Software (DO-178)** | Ada primary lane ↔ C++ dissimilar monitor lane | Fixed-endian ARINC-429 tagged validity bits | Sub-LSB state comparator (< tolerance) |
| **WASM / Browser Crypto** | Rust/WASM verifier ↔ TypeScript host SDK | Canonical protobuf / JSON sentinel schema | Cross-target KAT (Known Answer Test) suite |

## 6. Scope Boundary
- **MANDATORY WHEN:** Maintaining dual- or tri-runtime libraries, IPC bridges between Bun/Node and Python, or deterministic scoring engines serialized over JSON/SQLite.
- **DO NOT OVER-ENGINEER WHEN:** Writing an internal single-process script in one language that never crosses runtime or JSON boundaries with non-finite IEEE floats.

## 7. Failure Counterexamples, Verification Gate & Graph Links
- **Concrete Failure Counterexample (`bad_wire.ts`) vs. Tagged Encoder:**

```ts
// VIOLATION: Native JSON.stringify erases -Infinity into null -> parsed as 0!
const badWire = JSON.stringify({ action: "HARD_DENY", score: -Infinity });
// badWire === '{"action":"HARD_DENY","score":null}' -> Number(null) === 0! VETO LOST!

// CANONICAL: Tagged wire sentinel preserves -Infinity across TS/Effect/Python
const encodeScore = (x: number): number | "-Infinity" | "Infinity" | "NaN" =>
  Number.isNaN(x) ? "NaN" : x === -Infinity ? "-Infinity" : x === Infinity ? "Infinity" : x;
```

- **Exact Verification Gate:**
  `cli/fac-ctl parity --fixtures fixtures/golden_24.json` — spawns both Bun and Python subprocesses, verifies `"-Infinity"` / `ValidMask` round-trip fidelity and `max_abs_diff < 1e-6`, exiting `0` (`FAC_PARITY_DRIFT` exits `1`).
- **Graph Links:** [[FAC-AX-01-stratified-tensor-and-validmask]], [[FAC-AX-06-unforgeable-minus-infinity-decision-matrix]], [[FAC-AX-09-bilinear-masked-tensor-cross-attention]].
- **Provenance:** `FAC_FRACTAL_ARCHITECTURE_CORE_SDK_CAD_BLUEPRINT_v1.md §0, §4, §8`, `fia-fta-core/src/fia_fta_core/jesl_bridge.py:91-100`.
