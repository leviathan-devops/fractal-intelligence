# FAS-AX-13 · Zero-YAML Pure JSON + Markdown Dual-Card Law (`W5` · Weight `100`)

- **ID:** `FAS-AX-13`
- **Category:** `Axiom`
- **Weight Tier:** `W5`
- **TLDR:** Constitutional Law enforcing global `YAML_FORBIDDEN` across all Fractal outputs (zero `.yaml`/`.yml` files and zero `---` YAML frontmatter; read-only parsing permitted strictly for upstream host loaders, `0` YAML in Core MPSE/Ars Umbris corpora). Every atomic defect MUST split 1:1 into a lean executable RFC 8259 `.jesl.json` (`AtomicJeslBugCard.v2`, `tier: 1` 0-LLM `jesl_verify_card`, `fta_eval_spec`, concise 1-paragraph `notes` `24..1600` chars) paired with a dense human/agent `.md` diagnosis — banning `.jesl.md` hybrids via the 3-Chokepoint `JeslOutputGateFirewall` (`brain-core/src/jesl_output_gate.ts:1-915`).
anchor: $FRACTAL_HOME/packages/fractal-architecture-core/brain-core/src/jesl_output_gate.ts

## 1. Raw Intuitive Mental Model (A Typed Circuit Breaker vs. Glue-Pasted Essay YAML)
When a system mixes executable verification logic with human narrative prose inside one `.jesl.md` hybrid or Obsidian-style YAML frontmatter block, **five cascading infections** erupt simultaneously: silent YAML indentation bugs (`yes` -> boolean `true`, unquoted colons crashing parsers), duplicate bloated prose inside JSON payloads blowing past LLM context caps, non-executable `tier: 2` stubs masquerading as deterministic checks, unverified fact drift between header and body, and fragile `.replace()` patching!
- **Dual-Card Separation (`FAS-AX-13`):** Machines read **lean, strict RFC 8259 `.jesl.json`** (`AtomicJeslBugCard.v2`) carrying pure typed facts, `quote_sha256`, `tier: 1` 0-LLM `jesl_verify_card`, `fta_eval_spec`, and a crisp `24..1600`-char `notes` summary. Humans and agents read the **dense companion `.md`** (`100–145` lines, ZERO YAML frontmatter, bare `anchor: /path`). Neither file pretends to be the other, and the 3-Chokepoint `JeslOutputGateFirewall` blocks every write, mutation, and exit that violates parity!

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ YAML FRONTMATTER & .JESL.MD HYBRID (BANNED — 5 CASCADING INFECTIONS)    │
├─────────────────────────────────────────────────────────────────────────┤
│  BUG-0001.jesl.md: "---\nseverity: yes\n..." + prose + half-JSON blob   │
│  ─► Parser drift · Prose bloat · Unverifiable stubs · Silent corruption │
├─────────────────────────────────────────────────────────────────────────┤
│ FAS-AX-13 PURE 1:1 DUAL-CARD SPLIT + 3-CHOKEPOINT FIREWALL              │
├─────────────────────────────────────────────────────────────────────────┤
│  BUG-NNNN-<slug>.jesl.json  ◄──── 1:1 parity ────►  BUG-NNNN-<slug>.md  │
│  • AtomicJeslBugCard.v2 (RFC 8259)    • Dense prose diagnosis (0 YAML)  │
│  • tier:1 0-LLM jesl_verify_card      • Bare anchor: /abs/file/path     │
│  • fta_eval_spec + notes [24..1600]   • <!-- PASS2_FCP_START..END -->   │
│  Enforced at Chokepoint 1 (write) · 2 (Pass-2) · 3 (pre-exit tree scan) │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Exact Mathematical & Mechanical Specification
Let $\mathcal{O}$ be any file tree emitted by `fasb-cli`, `fisb-cli`, `@fac/brain-core`, or an Ars Umbris knowledge-graph build, and let $B = \{(j_k, m_k)\}_{k=1}^{N}$ be the set of atomic bug card pairs. `FAS-AX-13` enforces four binary invariants across **three chokepoints** (`brain-core/src/jesl_output_gate.ts:1-915`):
$$\forall\, f \in \mathcal{O}:\quad \neg\text{isYamlPath}(f) \;\land\; \neg f.\text{endsWith}(\texttt{".jesl.md"}) \;\land\; \neg\text{hasYamlFrontmatter}(f) \quad (\text{else }\texttt{YAML\_FORBIDDEN})$$
$$\forall\, (j_k, m_k) \in B:\quad \text{stem}(j_k) \equiv \text{stem}(m_k) \;\land\; \text{schema}(j_k) = \texttt{AtomicJeslBugCard.v2} \;\land\; 24 \le |j_k.\text{notes}| \le 1600$$
$$j_k.\text{jesl\_verify\_card.meta.tier} \equiv 1 \;\land\; \text{Nodes}(j_k) \cap \mathcal{T}_{\text{gen}} = \emptyset \;\land\; j_k.\text{fta\_eval\_spec.anchor.kind} \in \mathcal{K}_{\text{valid}}$$
where $\mathcal{T}_{\text{gen}} = \{\texttt{prompt}, \texttt{shadow-agent}, \texttt{subagent-dispatch}, \texttt{generation}, \texttt{systemone-8090-judge}\}$ (`lines 37-43`) — guaranteeing every `jesl_verify_card` is **strictly deterministic 0-LLM** (`tier: 1`) — and $\mathcal{K}_{\text{valid}} = \{\texttt{mpse}, \texttt{afmc}, \texttt{stdout}, \texttt{sqlite\_outcome}, \texttt{report\_gate}, \texttt{hook\_cwd}, \texttt{composite}\}$ (`lines 85-93`).

| Firewall Element | Exact Rule / Constant | Live Anchor (`jesl_output_gate.ts`) |
| :--- | :--- | :--- |
| Error Union | `"YAML_FORBIDDEN" \| "JESL_OUTPUT_GATE_FIREWALL_BLOCKED"` | Lines `96-99` (`JeslOutputGateError`) |
| Notes Length Bounds | `MIN_JSON_NOTES_CHARS = 24`, `MAX_JSON_NOTES_CHARS = 1600` | Lines `34-35` (concise 1-paragraph cap) |
| Binary YAML Gate | Rejects `.yaml`/`.yml` & `---` frontmatter; zero LLM/SOPK | Lines `206-225`, `749-763` (`assertZeroYamlInTree`) |
| Hybrid Ban | Rejects any `*.jesl.md` anywhere inside output tree | Lines `751-756` |
| Allowed Tier-1 Nodes | `38` deterministic `KNOWN_TIER1_JESL_NODE_TYPES` | Lines `46-83` (`Set` at `45-84`; 0 LLM nodes) |
| Chokepoint 3 | `verifyOutputBundleBeforeExit` scans full `--out` tree | Lines `773-915` (pre-stdout / pre-exit) |

**Scope Exception & Grandfathering (Reconciled With `Fractal_Intelligence_Core`):** `YAML_FORBIDDEN` hard-blocks **all NEW YAML writes** (`.yaml`/`.yml` files and YAML frontmatter in new AU/MPSE/JESL/FASB/FISB cards). Pre-ban `au-engine` host manifests (`README.md` `au.engine.readme::au-engine` + `.arsumbris/repo.yaml` minted by Rust `au-graph init`) and pre-ban legacy v1.0 typed AU graphs (`Fractal_Intelligence_Core`, `JESL`, `MPSE`, `AetherCircuit`) are explicitly grandfathered as **read-only schemas** (`read YAML = allowed, write new YAML = castrated`), alongside external upstream host loaders (e.g., third-party `SKILL.md` frontmatter). `Fractal_Architecture_Stack` v1.0+ is 100% zero-YAML pure Markdown + RFC 8259 JSON.

## 3. Why Base Weights Collapse (`impulse_root`)
1. **Obsidian Markdown Cargo-Cult:** Pretraining data is flooded with Obsidian/Jekyll/Hugo blogs using `---\ntags: [...]` YAML frontmatter; LLMs default to spraying YAML headers onto every `.md` knowledge card even when strict zero-YAML laws forbid it!
2. **One-File Convenience Mashup:** Putting JSON metadata and long Markdown essays in the same `.jesl.md` feels tidy initially, creating untypeable hybrids that break both `JSON.parse()` and Markdown linters.
3. **LLM-Inside-Verifier Creep:** Without `GENERATION_NODE_TYPES` explicitly banned from `jesl_verify_card`, agents sneak `prompt` or `systemone-8090-judge` nodes into supposedly deterministic `tier: 1` verifiers, turning cheap mechanical checks into slow non-deterministic LLM loops.
4. **Prose Bloat in Machine Payloads:** Dumping 10 KB of Markdown reports into a `.jesl.json` `notes` field violates token budgets and duplicates the companion `.md` — diverging the instant either file gets edited.

## 4. Micro-Nuances & Edge Traps
1. **YAML Gate Is Strictly Binary & Zero-LLM:** `jesl_output_gate.ts:206` explicitly declares *"zero SOPK, zero regex intent classification."* Deterministic file-extension and leading-`---` checks cannot be talked past or abstained on by a model!
2. **Exact Pair Parity (`companion_md`):** Every `BUG-NNNN-<slug>.jesl.json` carries a `companion_md` pointer (`line 161`) and `assertJsonMdFactParity` (`line 593` definition; called at lines `646` and `880`) verifies the Markdown file matches exact structured facts (`bug_id`, `file`, `line_start`, `quote_sha256`).
3. **Pass-2 Updates Are JSON-First + Bounded Markers:** Chokepoint 2 mutates `pass2_fcp_enrichment` in pure JSON and replaces strictly the bounded `<!-- PASS2_FCP_START -->..<!-- PASS2_FCP_END -->` footer block inside the companion `.md` (`lines 540-601`).
4. **Global Tree Walk at Exit:** Chokepoint 3 runs `assertZeroYamlInTree(outDir)` recursively (`lines 739-769`) — even a single stray `notes.yaml` or `draft.jesl.md` hidden in a subdirectory fails the entire run!
5. **MPSE Companion JSON Law:** Every `mpse_cards/*.md` card likewise requires a companion `.json` validated by `validateMpseCardPair()` (`lines 797-821`), preventing unanchored Markdown-only spec cards.
6. **Avoid `---` Horizontal Rules at Line 1:** Bare `anchor: /abs/path` starts directly below the `# Title` metadata bullets so `hasYamlFrontmatter()` (`line 759`) never trips false positives.

## 5. Cross-Domain / Cross-System Structural Isomorphisms
| Domain | Machine Executable Side | Human/Agent Dense Side | Firewall / Schema Gate |
| :--- | :--- | :--- | :--- |
| **FASB/FISB Atomic Bugs** | `BUG-*.jesl.json` (`AtomicJeslBugCard.v2`) | `BUG-*.md` (verbatim quote + RCA) | `JeslOutputGateFirewall` (3 chokepoints) |
| **Core MPSE / Axioms** | `FAC-AX-*.json` (pure RFC 8259) | `FAC-AX-*.md` (`80-350L`, 0 YAML) | `validateMpseCardPair` + `YAML_FORBIDDEN` |
| **Ars Umbris `FAS` Graph** | `MAP.md` / `RECORD.md` / `au_kg_gate` | Pure Markdown + bare `anchor:` | Zero-YAML pre-ingest check |
| **Hardware Chip Design** | Synthesizable RTL / Netlist (`.v`) | Architecture micro-spec (`.md`) | DRC/LVS equivalence check |
| **Typed RPC Services** | Protobuf / OpenAPI JSON Schema | Engineering design doc / runbook | CI schema compatibility gate |

## 6. When To Apply & Mechanical Gates
- **MANDATORY WHEN:** Writing ANY card, audit bundle, JESL verifier, MPSE specification, or knowledge-graph entry across the Fractal Architecture Stack.
- **EXEMPT ONLY WHEN:** Read-only parsing of upstream third-party host files whose external loader strictly mandates YAML (e.g., plugin `SKILL.md`).
- **Mechanical Gates:**
  1. `assertZeroYamlInTree(outDir)`: `0` `.yaml`/`.yml`, `0` `.jesl.md`, `0` leading `---` frontmatter (`YAML_FORBIDDEN`).
  2. `validateAtomicBugCardJson`: valid `AtomicJeslBugCard.v2`, `24 <= notes.length <= 1600`, `tier === 1`, `0` `GENERATION_NODE_TYPES`, valid `fta_eval_spec.anchor.kind`.
  3. `verifyOutputBundleBeforeExit`: exact 1:1 `.jesl.json <-> .md` count parity, `assertJsonMdFactParity`, and `pass2_fcp_enrichment` present on all artifacts when `requirePass2=true`.

## 7. Failure Counterexamples, Provenance & Graph Links
- **Failure Counterexample (`yaml_hybrid.jesl.md`) vs. Canonical 1:1 Dual-Card Pair:**

```json
// VIOLATION: BUG-0001.jesl.md with leading "---" YAML frontmatter + tier:2 LLM node
//   -> Rejected with YAML_FORBIDDEN / JESL_OUTPUT_GATE_FIREWALL_BLOCKED (exit 2)

// CANONICAL: Lean RFC 8259 BUG-0001-slug.jesl.json paired 1:1 with BUG-0001-slug.md
{
  "$schema": "AtomicJeslBugCard.v2",
  "bug_id": "BUG-0001",
  "notes": "Single concise paragraph between 24 and 1600 characters summarizing root defect.",
  "companion_md": "BUG-0001-slug.md",
  "jesl_verify_card": {
    "$schema": "trident-workflow-v1",
    "meta": { "name": "verify-bug-0001", "tier": 1, "description": "0-LLM deterministic check" },
    "nodes": [{ "id": "gate", "type": "evidence-gate" }],
    "edges": [],
    "vars": {}
  },
  "fta_eval_spec": { "anchor": { "kind": "stdout", "id": "bug-0001" } }
}
```

- **Chokepoint-3 Global Sweep:** `assertZeroYamlInTree(outDir)` recursively scans every emitted file — any stray `.yaml`/`.yml`, `.jesl.md`, or leading `---` YAML frontmatter aborts before stdout/exit (`YAML_FORBIDDEN`, zero LLM/SOPK fallback).
- **Exact Verification Command:** Run `verifyOutputBundleBeforeExit` over any `fasb`/`fisb` `--out` tree; inject a 3-line `drift.yaml` or `BUG-9999.jesl.md` negative control and verify hard `exit 2` with `YAML_FORBIDDEN` or `JESL_OUTPUT_GATE_FIREWALL_BLOCKED`.
- **Live Verification Anchor:** `fractal-architecture-core/brain-core/src/jesl_output_gate.ts:1-915` (`PASS2_FCP_START`, `YAML_FORBIDDEN`, `AtomicJeslBugCard.v2`, `verifyOutputBundleBeforeExit`).
- **Provenance:** [[fas-ep-02-yaml-cancer-and-jesl-md-mashup-purge]], [[src-fas-04-fac-brain-core-event-driven]], [[src-fas-09-jesl-v3-and-mpse-pbt-kernels]].
- **Graph Links:** [[fas-ax-08-cross-runtime-tri-parity-wire-law]], [[fas-ax-12-two-pass-five-artifact-conservation-law]], [[fas-sys-03-fac-brain-core-firewalls-and-semantic-arch-gate]], [[fas-sys-12-jesl-v3-kernel-effect-runtime]], [[fas-sys-13-mpse-pbt-kernel-stage15-engine]], [[fas-dec-06-non-cloning-five-plane-memory-boundaries]].
