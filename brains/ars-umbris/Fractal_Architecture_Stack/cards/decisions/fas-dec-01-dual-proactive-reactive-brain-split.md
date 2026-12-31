# FAS-DEC-01 · Dual Proactive/Reactive System-Brain Split (`W5` · Weight `99`)

- **ID:** `FAS-DEC-01`
- **Category:** `Decision`
- **Weight Tier:** `W5`
- **Lifecycle:** `MIXED` (`SEALED` via `8ba3f8d2` lineage / `PROVISIONAL` Semantica records `744962b8`, `cbbd2218`, `99e8f4e2` awaiting post-Round-2 GFY re-seal)
- **TLDR:** Separates cognitive pre-build verification (`FISB`: specs, blueprints, CoT transcripts, Ars Umbris canon, Semantica `WHY` laws, seal checks) from reactive post-build codebase auditing (`FASB`: 100% AST census, Ripwire/Graphify blast radius, live E2E dogfood proof plane, atomic bug cards). Both brains sit atop ONE shared frozen `FAC` mathematical SDK and ONE shared `@fac/brain-core` event-driven substrate, permanently banning monolithic all-in-one audit scripts and shadow reimplementations.
anchor: $FRACTAL_HOME/docs/FASB_FISB_V22_E2E_DOGFOOD_AND_SEMANTIC_OVERHAUL_CAD_BLUEPRINT_v1.md

## 1. Constitutional Context & Decision Thesis

Following the `2026-12-17` overnight theater quarantine (`FAS-EP-01`) and the live 1D-flattening relapse (`step56437`, `FAS-EP-03`), the Fractal Stack faced two opposing failure modes that a single monolithic auditor could not govern without collapsing orthogonal axes: **cognitive drift before code exists** (spec omissions, stale canon assumptions, self-rationalizing CoT chains) and **structural/runtime decay after code exists** (orphaned modules, stubbed tests, sibling copy-paste, wall-clock guillotines, swallowed errors). Combining both planes into one script caused prompt bloat, mixed `ValidMask` semantics across incomparable evidence sources, and invited circular self-approval where an agent edited its own checker.

The constitutional ruling establishes a strict **two-brain split** bound downward onto a single shared mathematical and event-driven chassis:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  PROACTIVE PRE-BUILD PLANE            REACTIVE POST-BUILD PLANE      │
│  FISB v2.2 (fisb-cli@ecc56b5)         FASB v2.2 (fasb-cli@fa9d16e)   │
│  • Specs / Blueprints / 1.5MB CoT     • 100% AST Repo Census         │
│  • Ars Umbris + Semantica grounding   • Ripwire + Graphify blast     │
│  • Seal & implicit-spec FP guard      • 5-Gate E2E Dogfood Plane     │
│  • Output: atomic_derail_emitter      • Output: atomic_bug_emitter   │
└──────────────────┬────────────────────────────────┬──────────────────┘
                   │  Shared Downward Contract Only │
                   ▼                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│  @fac/brain-core (FractalStreamEvent.v1, IdleHeartbeatWatchdog,      │
│  AcpShardSessionPool, AsyncSqliteLock, JeslOutputGateFirewall,       │
│  ast_arch_extractor, Stage1SopkFilter :8090)                         │
└──────────────────────────────────┬───────────────────────────────────┘
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  FROZEN FAC SDK (fractal-architecture-core)                          │
│  @fac/core · @fac/effect · fac-py · BM-TCA 272w · golden_24.json     │
└──────────────────────────────────────────────────────────────────────┘
```

**Thesis:** Pre-build intent (`FISB`) and post-build reality (`FASB`) MUST execute as separate CLI binaries with disjoint `ValidMask` axes, disjoint failure taxonomies, and independent atomic card emitters — while sharing 100% of their tensor math, decision matrices, ACP harnesses, watchdogs, SQLite locking, and output firewalls via `@fac/*` symlinked packages.

## 2. Exact Binding Invariants, Semantica Decision IDs & Rejected Alternatives

| Semantica ID | Graph | State | Bound Constitutional Invariant |
| :--- | :--- | :--- | :--- |
| `744962b8` | `fasb-fisb-system-brains` | `PROVISIONAL` | Dual System-Brain architecture (`FASB` + `FISB`) bound downward to frozen `FAC` SDK; zero duplicated tensor or decision-matrix math in either CLI. |
| `cbbd2218` | `fractal-intelligence-core` | `PROVISIONAL` | Splits `FISB` (specs/blueprints/CoT) vs `FASB` (codebase/runtime) audit roles atop the shared `BM-TCA` (`272w`, `[4,6]`) cross-attention matcher. |
| `99e8f4e2` | `fasb-fisb-system-brains` | `PROVISIONAL` | Two-track upgrade enforcing pure-JSON `.jesl.json` + dense `.md` dual cards (`YAML_FORBIDDEN`) across `FAC`, `FASB`, and `FISB` with 3-chokepoint output firewall. |
| `8ba3f8d2` | `fractal-intelligence-architecture` | `PROVISIONAL` | Mandatory gate invariant: `pre_build_gate(fisb_exit==0) AND post_build_gate(fasb_exit==0)` before promoting `FIA`/`FIC`/`AFMC`/`EpochSeal`/`Plutus`. |
| `02ac5345` | `fasb-fisb-system-brains` | `PROVISIONAL` | H1 Stage-1 `:8090` SOPK dense-batch timeout resilience, `Retry-After` backoff, and adaptive half-batch split. |
| `4f37d8a5` | `fasb-fisb-system-brains` | `PROVISIONAL` | H2 SQLite WAL pragma ordering (`busy_timeout` before/with WAL), shared `--db` swarm ledger, and atomic Pass-2 writes. |
| `7a2424b5` | `fasb-fisb-system-brains` | `PROVISIONAL` | H3–H7 & P1–P3 polyglot support, 800 KB virtual transcript slicing, dedup enrichment, and implicit-spec FP guard. |

**Binding Mechanical Invariants:**
1. `ZERO_CROSS_BRAIN_IMPORT`: `fasb-cli/src/` never imports `fisb-cli/src/` and vice versa; all shared code lives exclusively in `fractal-architecture-core/brain-core/`.
2. `POSITIVE_CONTROL_SUBSTRATE`: `FISB` fails closed with `FISB_AU_SUBSTRATE_ZERO` (exit `2`) when the Ars Umbris graph directory is missing or empty — preventing zero-match false greens.
3. `NON_FINITE_HONEST_TENSOR`: Both brains emit exact `null` + `ValidMask=false` for unmeasured axes (never synthetic `0.5` padding or Gaussian jitter) and propagate `"-Infinity"` hard vetoes without numerical compensation.
4. `DUAL_ARTIFACT_EMISSION`: `FASB` emits codebase bug pairs via `atomic_bug_emitter.ts`; `FISB` emits reasoning derail pairs via `atomic_derail_emitter.ts`; both pass `JeslOutputGateFirewall`.
5. `DOGFOOD_MODE_REQUIRED`: `FASB` rejects unknown `--dogfood-mode` values with `FASB_INVALID_ARGS` (exit `2`) and hard-vetoes missing live runtime proof with `E2E_DOGFOOD_PROOF_MISSING`.

**Rejected Alternatives:**
- **Monolithic `fractal-audit` CLI:** Rejected because combining CoT text slicing, AU canon grounding, AST repo census, and live process dogfooding into one scoring tensor conflates *design mistakes* with *implementation bugs* and forces artificial axis weighting.
- **Independent Standalone `fasb` and `fisb` Utility Stacks:** Rejected because copy-pasting `decision_matrix.ts`, `aether_acp_harness.ts`, or `stream_watchdog.ts` across two repos causes immediate divergence and violates `FAS-DEC-02`.
- **LLM Prose Self-Review Instead of Structured Brains:** Rejected because free-form markdown reviews bypass `ValidMask`, allow bimodal hedging, and fail `theatricality-gate`.

## 3. Why Rejected Paths Fail (`impulse_root`)

The base-weight impulse behind monolithic auditing is **false simplicity** ("fewer binaries feel cleaner"). In practice, merging proactive and reactive planes creates three compounding defects:
1. **Temporal Coupling:** Running AST census and live dogfood checks during pre-build planning fails spuriously (no code exists yet), while running spec checks inside post-build CI misses ungrounded assumptions made 20 turns earlier.
2. **Axis Collapse (`tensor cosplay`):** When 12 evidence dimensions from prose, transcripts, AST graphs, and SQLite logs are squashed into one `score`, a strong prose rationale silently masks a missing runtime artifact or dead import.
3. **Divergent Bugfixes (Sibling Drift):** Whenever two repos duplicate their harness or firewall, every incident fix (e.g., `H1` half-batch splitting, `H2` WAL ordering, `NDJSON_PROTOCOL_CORRUPT` handling) lands in one repo and silently regresses in the other.

## 4. Micro-Nuances, Enforcement Hooks & Override/Supersession Protocol

- **Substrate Separation Without Blindness:** `FASB` *may* reference `FISB`-certified spec contracts as an input artifact when checking drift, and `FISB` *may* read `FASB` historical failure cards from Brain 4/Brain 2 — but their runtime pipelines, scoring tensors, and exit gates stay orthogonal.
- **Known Open Caveats (`2026-12-27`):** Splitting the brains eliminated architectural coupling, yet live C1/C2 audits still flag specific implementation leaks inside each brain (`stage2`/`stage3` veto propagation, `NEGATION_WORDS` in `cot_transcript_parser.ts:66-83`, and synthetic `recordAetherRun` Phase-B probes) tracked verbatim in `FAS-DEC-08`.
- **Shared Chokepoint Enforcement:** Both CLIs expose MCP tools through `fractal-intel-mcp` (`fi_fasb_*` and `fi_fisb_*`), verified by `fi_substrate_health` (`12/12`) and gated by Lock 20 `theatricality-gate` and Lock 21 `anti-regression-gate`.
- **Override / Supersession Protocol:** Re-merging `FISB` and `FASB` or relocating shared code outside `@fac/*` requires a `W5` Semantica `OVERRIDES` decision signed against paired full-throughput benchmarks proving lower false-negative rate, lower false-positive rate, and zero loss of axis variance — plus explicit operator sign-off.

## 5. Cross-System Impact Table

| Consumer / Plane | Dependency on `FAS-DEC-01` | Contract Enforced |
| :--- | :--- | :--- |
| `fractal-intel-mcp` (`@7cfbe31`) | Routes `fi_fasb_audit/blast/triage` vs `fi_fisb_audit/drift/seal_check/triage` | Separate job lanes via `BrainJobSupervisor`; shared `runs.sqlite` |
| `fractal-architecture-core` | Provides `@fac/core`, `@fac/effect`, `@fac/brain-core` | Symlinked dependencies only; zero upward imports |
| `fia-engine` & `fia-fta-core` | Consumes pre-build `FISB` + post-build `FASB` gates before promotion | `8ba3f8d2` gate invariant |
| `afmc-v2` & `fic-runtime-v2` | Runs `FISB` on compiled prompts/specs, `FASB` on runtime scripts | Zero-regex `:8090` semantic judge parity |
| `FATE v4.4` & Lock 21 ARG | Verifies both CLIs independently in isolated `bwrap` sandboxes | Disjoint C1/C2 receipts per repo |

## 6. Verification & Audit Commands

```bash
# 1. Confirm independent CLI identities & strict invalid-arg refusal
env -i fasb --version && env -i fisb --version
env -i fasb audit --dogfood-mode bogus_mode; echo "fasb_neg_rc=$?"

# 2. Confirm zero cross-brain imports & symlinked @fac/* packages
rg -n "fasb-cli" $FRACTAL_HOME/packages/fisb-cli/src || echo "CLEAN"
rg -n "fisb-cli" $FRACTAL_HOME/packages/fasb-cli/src || echo "CLEAN"
ls -la $FRACTAL_HOME/packages/{fasb-cli,fisb-cli}/node_modules/@fac/

# 3. Inspect live GFY Round-2 receipts for both brains
python3 -c 'import json; [print(r, json.load(open(f"$FRACTAL_HOME/reports/gfy_fractal_stack_v44/{r}/c1_receipt.json"))["verdict"]) for r in ("fasb-cli","fisb-cli")]'
```

## 7. Provenance & Graph Links

- **Primary Blueprint:** `$FRACTAL_HOME/docs/FASB_FISB_V22_E2E_DOGFOOD_AND_SEMANTIC_OVERHAUL_CAD_BLUEPRINT_v1.md` (`546L`)
- **Related Axioms:** [[fas-ax-01-stratified-tensor-validmask-law]], [[fas-ax-11-downward-one-way-plane-isolation-law]], [[fas-ax-13-zero-yaml-pure-json-md-dual-card-law]], [[fas-ax-15-live-e2e-dogfooding-over-unit-theater-law]]
- **Related Systems:** [[fas-sys-02-fac-brain-core-event-driven-substrate]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-04-fasb-v22-reactive-codebase-system-brain]], [[fas-sys-05-fisb-v22-proactive-cognitive-system-brain]]
- **Related Decisions & Sources:** [[fas-dec-02-frozen-fac-immutable-zones-and-symlink-law]], [[src-fas-05-fasb-fisb-v22-system-brains]]
