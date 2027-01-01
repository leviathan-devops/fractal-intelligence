# FAS-AX-08 · Cross-Runtime Tri-Parity & Tagged Non-Finite Wire Law (`W5` · Weight `100`)

- **ID:** `FAS-AX-08` (`FAC-AX-08`)
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Polyglot implementations across `fac-py` (Python 3.12), `fac-ts` (Bun/TS), and `fac-effect` (Effect-TS) MUST never import across runtimes, MUST exchange non-finite IEEE-754 bounds via explicit RFC-8259 tagged wire sentinels (`"-Infinity"`, `"Infinity"`, rejecting raw `NaN`) plus `ValidMask` and 12-dp canonical JSON rounding, and MUST match numerically within `< 1e-6` on `cli/fac-ctl parity` (`<= 1e-9` on `fractal-intel-mcp` live health) over `golden_24.json` — failing loudly on `FAC_PARITY_DRIFT` or `BUN_UNAVAILABLE`.
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/cards/FAC-AX-08-cross-runtime-tri-parity-wire-law.md

## 1. Raw Intuitive Mental Model (Dissimilar Flight Computers on One Wire Spec)

Spacecraft flight computers run independent implementations on separate processors so a single compiler or runtime bug cannot crash the vehicle. Now watch what happens when Python (`fac-py`) and TypeScript/Effect-TS (`fac-ts` / `fac-effect`) exchange raw JSON without a strict wire contract:
- Python's `json.dumps(-math.inf)` emits bare `-Infinity` (**illegal RFC-8259 JSON**!). JavaScript's `JSON.stringify(-Infinity)` silently emits **`null`** — converting a lethal `-Infinity HARD_DENY` veto into `null`, which careless code coerces via `Number(null) === 0.0`!
- Meanwhile, mismatched variance denominators (`N` vs `N-1`), unordered map keys, or float-formatting drift cause Python and Bun to return different verdicts on identical inputs. **Tri-Parity Wire Law** locks both wire encoding (`schemas/fac_wire.json`) and live cross-subprocess numeric parity (`golden_24.json`).

```text
┌────────────────────────────────────────────────────────────────────────┐
│ UNCONTROLLED JSON SERIALIZATION (SILENT VETO ERASURE & DRIFT)          │
├────────────────────────────────────────────────────────────────────────┤
│  TS: JSON.stringify({ score: -Infinity }) ─► {"score": null} ─► 0.0!   │
│  Py: var(ddof=1) vs TS: var(ddof=0)      ─► Divergent ALLOW vs DENY!   │
├────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-08 TRI-PARITY & TAGGED WIRE LAW (< 1e-6 CLI / <= 1e-9 MCP)      │
├────────────────────────────────────────────────────────────────────────┤
│  [fac-py] ◄─ fac_wire.json ("-Infinity", "Infinity", 12dp) ─► [fac-ts] │
│     │                                                             │    │
│     └──────► fac-ctl parity (golden_24.json): |Py-TS| < ε ◄───────┘    │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification

Let $\mathcal{R} = \{\texttt{fac-py}, \texttt{fac-ts}, \texttt{fac-effect}\}$ be the three isolated runtime stacks governed by `schemas/fac_wire.json` and the 24-case golden fixture suite `fixtures/golden_24.json`. Every score field $x$ serialized on the wire MUST satisfy the strict RFC-8259 encoding contract (`decision_matrix.py:57-65`, `schemas/fac_wire.json:7-13`):
$$\text{Encode}_{\text{wire}}(x) = \begin{cases} \texttt{"-Infinity"} & x = -\infty \\ \texttt{"Infinity"} & x = +\infty \\ \text{raise } \texttt{SCHEMA\_MISMATCH} & \text{isnan}(x) \\ x \in \mathbb{R}_{\text{finite}} & \text{otherwise} \end{cases}$$
Canonical JSON hashing normalizes every finite float via **12-decimal-place rounding** (`round(obj, 12)` in `bmtca_matcher.py:45`; `Math.round(obj * 1e12) / 1e12` in `bmtca_matcher.ts:37`) and lexicographically sorts object keys (`sort_keys=True, separators=(",", ":")`) so SHA-256 dataset fingerprints match byte-for-byte across Python and V8/Bun!

Across every fixture $g \in \mathcal{G}_{24}$, cross-runtime numeric divergence and discrete decision equality MUST obey:
$$\max_{g \in \mathcal{G}_{24}} \big| f_{r_1}(g) - f_{r_2}(g) \big| < \varepsilon_{\text{parity}}, \qquad \forall g \in \mathcal{G}_{24}:\; \text{Action}_{r_1}(g) \equiv \text{Action}_{r_2}(g) \quad \forall r_1, r_2 \in \mathcal{R}$$
with two tiered live tolerances:
- **CLI Subprocess Parity (`cli/fac-ctl:527`):** default `--eps 1e-6` across `fac-py`, `fac-ts`, and `fac-effect`.
- **MCP Live Substrate Health (`fractal-intel-mcp/src/contracts.ts:18`):** `FAC_PARITY_TOLERANCE = 1e-9` enforced on `fi_substrate_health(deep_parity=true)` and `fi_fac_query(mode="parity")`.

| Runtime / Surface | Verified `file:line` Anchor | Key Symbol & Hard Contract |
| :--- | :--- | :--- |
| Wire Score Codec (`fac-py`) | `fac-py/src/fac_core/decision_matrix.py:57-75` | `encode_wire_score` / `decode_wire_score` (`"-Infinity"`, `"Infinity"`, forbids `NaN`) |
| Canonical JSON (`Py` / `TS`) | `bmtca_matcher.py:33-60`, `bmtca_matcher.ts:37-62` | 12-dp float rounding + sorted keys + SHA-256 dataset pin |
| Wire Schema (`fac_wire.json`) | `schemas/fac_wire.json:1-40` | `TaggedScore: number \| "-Infinity" \| "Infinity"` (strict Draft 2020-12) |
| Tri-Parity CLI (`fac-ctl`) | `cli/fac-ctl:64, 116-280, 527` | Spawns Bun & Python subprocesses; `BUN_UNAVAILABLE` if Bun absent; `--eps 1e-6` |
| MCP Health (`fractal-intel-mcp`) | `src/contracts.ts:18`, `src/fac_sdk_bridge.ts:204-324`, `substrate_health.ts:99` | `FAC_PARITY_TOLERANCE = 1e-9` over `golden_24.json` |

*Wire-Contract Nuance:* Older `FAC-AX-08` card prose mentions a `"NaN"` string sentinel on scores; **live** `schemas/fac_wire.json:7-13` and `encode_wire_score` (`decision_matrix.py:63-64`) are **stricter** — `NaN` scores are outright **forbidden** (`SCHEMA_MISMATCH`), leaving only `number | "-Infinity" | "Infinity"`.

## 3. Why Base Weights Collapse (`impulse_root`)

1. **Default JSON Assumption:** Models assume `json.dumps` and `JSON.stringify` behave identically across languages until `NaN` breaks strict parsers or `-Infinity` silently turns into `null -> 0.0` in JS.
2. **Variance Denominator Drift:** Writing `statistics.variance` (`N-1`) in Python alongside `.reduce(...) / n` (`N`) in TypeScript causes silent divergence on small multi-scale axes.
3. **Single-Runtime Self-Comparison:** Running tests in Python only (or falling back to Python-vs-Python when `bun` is missing) hides subtle sign, tie-breaking, and canonicalization bugs.
4. **Unrounded Canonical Hashes:** Hashing raw IEEE floats (`0.30000000000000004` vs `0.3`) breaks SHA-256 weight/dataset pins across runtimes.

## 4. Micro-Nuances & Edge Traps

1. **Fail Loudly When Bun Is Missing (`BUN_UNAVAILABLE`):** `cli/fac-ctl:64` raises `RuntimeError("BUN_UNAVAILABLE: ...")` rather than faking parity by comparing Python against itself.
2. **Strict `ddof=0` & Deterministic Tie-Breaking:** Both `fac-py` and `fac-ts` compute population variance (`ddof=0`), break Kahn ready-queue ties lexicographically, sort weighted-median pairs by ascending value, and guard Cauchy start selection with `obj < best_obj - 1e-15`.
3. **Golden Suite Size Truth (`golden_24.json`):** Older card prose in `FAC-AX-08` mentions $\mathcal{G}_{50}$; the actual live verified corpus on disk is `fixtures/golden_24.json` (`count: 24`). Never fabricate 50 when citing the live disk artifact.
4. **Python `allow_nan=False` Discipline:** After encoding via `encode_wire_score`, serialize JSON with `allow_nan=False` so any unescaped `NaN`/`Infinity` crashes at serialization time instead of emitting illegal JSON.
5. **12-dp Quantized Interval Bounds:** `solvers.py:315` (`_quantize_bound`) and `cauchy.ts:284` both round `IntervalTree` bounds to 12 decimal places, keeping exact sub-LSB cross-runtime equality.
6. **Zero Cross-Runtime Imports:** Python, Bun/TS, and Effect-TS NEVER import each other directly; parity is proven purely over spawned OS subprocesses communicating through `schemas/fac_wire.json`.

## 5. Cross-Domain / Cross-System Structural Isomorphisms

| Domain / System | Independent Runtimes | Shared Tagged Wire Contract | Live Parity Gate |
| :--- | :--- | :--- | :--- |
| **FAC SDK (`fac-ctl`)** | `fac-py` ↔ `fac-ts` ↔ `fac-effect` | `schemas/fac_wire.json` (`"-Infinity"`, `12-dp`) | `< 1e-6` CLI / `<= 1e-9` MCP over `golden_24.json` |
| **Plutus Pine ↔ Python** | Pine v6 (`Pinebox1`) ↔ Python `e1_delivery` | `0.1`-pip quantized `Interval` JSON | Pixel + coordinate parity lock |
| **Avionics (DO-178)** | Ada primary lane ↔ C++ dissimilar monitor | Fixed-endian ARINC-429 validity bits | Sub-LSB comparator tolerance |
| **WASM / Host Crypto** | Rust/WASM verifier ↔ TypeScript host SDK | Canonical protobuf / JSON sentinel schema | Cross-target Known Answer Test (KAT) |

## 6. When To Apply & Mechanical Gates

- **MANDATORY WHEN:** Maintaining polyglot SDKs, Bun/Node ↔ Python IPC bridges, SHA-256 canonical dataset manifests, or deterministic scoring engines serialized over JSON/SQLite.
- **DO NOT OVER-ENGINEER WHEN:** Running an internal single-process script in one language that never crosses JSON or runtime boundaries with non-finite IEEE floats.
- **Mechanical Verification Gates:**
  - `cli/fac-ctl parity --fixtures fixtures/golden_24.json --eps 1e-6` (spawns live Python, Bun/TS, and Effect subprocesses; verifies `max_abs_diff < 1e-6`, `action`, `codes`, `h1..h3`, `orphanNodes`).
  - `fi_substrate_health(deep_parity=true)` / `fi_fac_query(mode="parity")` in `fractal-intel-mcp` (enforces `<= 1e-9` tolerance over `golden_24.json`).
  - Dataset SHA-256 pin check (`FAC_DATASET_SHA_MISMATCH` on any canonical 12-dp drift).

## 7. Failure Counterexamples, Provenance & Graph Links

```ts
// VIOLATION: Native JSON.stringify erases -Infinity into null -> coerced to 0.0!
const badWire = JSON.stringify({ action: "HARD_DENY", score: -Infinity });
// '{"action":"HARD_DENY","score":null}' -> Number(null) === 0! VETO SILENTLY LOST!

// CANONICAL: Tagged sentinel forbids NaN & preserves "-Infinity" / "Infinity" across runtimes
export function encodeWireScore(x: number): number | "-Infinity" | "Infinity" {
  if (Number.isNaN(x)) throw new Error("SCHEMA_MISMATCH: NaN score is forbidden on the FAC wire");
  if (x === -Infinity) return "-Infinity";
  if (x === Infinity) return "Infinity";
  return x;
}
```

- **Provenance:** `fractal-architecture-core/cards/FAC-AX-08-cross-runtime-tri-parity-wire-law.md` & `.json`, `fac-py/src/fac_core/decision_matrix.py:57-75`, `fac-py/src/fac_core/bmtca_matcher.py:33-60`, `fac-ts/src/bmtca_matcher.ts:37-62`, `schemas/fac_wire.json:1-40`, `cli/fac-ctl:64, 116-280, 527`, `fractal-intel-mcp/src/contracts.ts:18`, `fractal-intel-mcp/src/fac_sdk_bridge.ts:204-324`.
- **Verified Graph Links:** [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-02-split-remerge-acyclic-fcp-dag-law]], [[fas-ax-04-cauchy-factor-graph-anchor-connectivity-law]], [[fas-ax-06-unforgeable-minus-infinity-decision-matrix-law]], [[fas-ax-09-bilinear-masked-tensor-cross-attention-law]], [[fas-sys-01-fac-sdk-tri-parity-architecture]], [[fas-sys-06-fractal-intel-mcp-unified-surface]], [[fas-dec-02-frozen-fac-immutable-zones-and-symlink-law]], [[src-fas-03-fractal-architecture-core-sdk]].
