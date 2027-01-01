---
name: mpse-card-writing
description: "Author canonical MPSE (Mathematical Principle & Structural Equation) logic cards (pure .json + 80-350 line pure .md pair, ZERO YAML) and atomic JESL bug card pairs (.jesl.json + dense Aether .md with bounded Pass-2 footer) enforced by FASB and FISB."
---

# MPSE Card Writing — Formal Mathematical Logic Cards (`v2.0.4` Pure JSON + Pure MD · `YAML_FORBIDDEN`)

> **Platform Boundary Note:** Lines 1–4 above are ONLY for Antigravity's binary skill-discovery loader. **All agent-authored MPSE cards, JESL cards, blueprints, reports, and configs are STRICTLY FORBIDDEN from writing `.yaml`/`.yml` or `--- ... ---` YAML frontmatter (`YAML_FORBIDDEN`).**

## 1. What an MPSE Card Is (And What It Is NOT)

An **MPSE Card** is a paired pure-JSON metadata contract (`<stem>.json`) + `80–350`-line pure-Markdown mathematical specification (`<stem>.md`), grounded in Core MPSE (`KNOWLEDGE_GRAPHS/MPSE/corpus/` — pure math + JSON, zero YAML).

- **What it IS:** The immutable mathematical law of *what a system must be, how it must compute, and why it breaks when approximated* — expressed as explicit formal equations ($\arg\max$, $\text{ValidMask}$, $-\infty$ hard-veto lattices, DAG acyclicity, conservation bounds) paired with mobile-safe `<=38`-col (max `40`) Unicode contrast schematics, base-weight `impulse_root` failure psychology, boundary micro-nuances, and falsifiable counterexamples.
- **What it is NOT:** A YAML-frontmatter Markdown hybrid, a 15-line prose summary, a vague checklist, or an unverified marketing doc. If a card contains YAML frontmatter (`---`) or zero falsifiable mathematical invariants, it fails closed immediately (`YAML_FORBIDDEN` / `MPSE_CARD_NO_FORMAL_EQUATION`).

---

## 2. Two Canonical Emission Modes (Strict 1:1 Pure JSON + Pure MD Pairs)

| Mode | Where Produced | Filename Pair (ZERO `.jesl.md` · ZERO YAML) | Purpose |
| :--- | :--- | :--- | :--- |
| **Mode A · Core / Spec MPSE Card** | `FAC-AX-*` canon OR Stage-0 `Aether v3` (`BUILD-MPSE-01..K`) | `<PREFIX>-<NN>-<slug>.json` + `<PREFIX>-<NN>-<slug>.md` | Freezes immutable macro-logic of a domain canon or build spec BEFORE coding or auditing begins. |
| **Mode B · Atomic JESL Bug Pair** | Stage-2 Thanatos (`FASB` / `FISB`) gated by `JeslOutputGateFirewall` | `bug_jesl_cards/BUG-<NNNN>-<slug>.jesl.json` + `bug_jesl_cards/BUG-<NNNN>-<slug>.md` | Machine-executable zero-LLM `tier: 1` JSON verification contract + dense Aether human diagnosis card. |

---

## 3. Mode A — Exact Anatomy of a Canonical MPSE Card Pair

Every Mode A card MUST emit TWO files with zero YAML frontmatter:

```
┌──────────────────────────────────────────────────────────────────────┐
│ FILE 1 · <STEM>.json (Pure RFC 8259 JSON · Machine-Indexed Contract) │
│  All 13 required keys + equations[] + concise notes + pass2 slot     │
├──────────────────────────────────────────────────────────────────────┤
│ FILE 2 · <STEM>.md (Pure Markdown · 80-350 Lines · ZERO `---` YAML)  │
│  1. Metadata Banner pointing to `<STEM>.json`                        │
│  2. Raw Intuitive Mental Model + <=38-col Mobile Unicode Schematic │
│  3. Exact Mechanical Law & Formal Mathematical Equations (`$$...$$`) │
│  4. Base-Weight Failure Root (`impulse_root`)                        │
│  5. Micro-Nuances & Edge Traps (3-5 concrete failure seams)          │
│  6. Cross-Domain Isomorphisms Table (>= 3 domains or system planes)  │
│  7. Scope Boundary + Failure Counterexamples & Verification Gate     │
│  8. Bounded Pass-2 Footer (`<!-- PASS2_FCP_START --> ... END -->`)   │
└──────────────────────────────────────────────────────────────────────┘
```

### Required `<STEM>.json` Schema (`BuildMpseCard.v2`)

```json
{
  "$schema": "BuildMpseCard.v2",
  "type": "build-mpse",
  "id": "BUILD-MPSE-01",
  "name": "Exact Concise Law Name",
  "weight_tier": "W5",
  "importance_weight": "100",
  "relevance_score": "1.00",
  "memory_layer": "build_spec_audit",
  "fcp_axis": "Exact FCP tensor/pipeline axis governed by this law",
  "jesl_guard": "FAC-V2-03",
  "csa_ref": "csa:target-module",
  "tldr": "Single dense 1-3 sentence operational statement of the invariant.",
  "impulse_root_cured": "Exact cognitive/coding shortcut this law kills.",
  "anchor": "Verbatim source file:line, blueprint section, or transcript step",
  "notes": "Concise 1-paragraph summary of what this card freezes.",
  "equations": ["I_live > 0 && MockDepth == 0"],
  "pass2_fcp_enrichment": null
}
```

### Equation Rigor Law (Zero Hand-Waving)

Every Mode A `.md` card MUST include at least ONE falsifiable formal equation in Section 2 that maps directly onto executable assertions or AST/tensor checks:

- **Parent-Container Boundary Formulation:**
  $$\mathbf{x}^* = \arg\max_{\mathbf{x}} \left[ \sum_{a \in \mathcal{A}_{\text{hard}}} \Phi_{\text{anchor}}(x_a) + \sum_{(i,j) \in \mathcal{E}} \Psi_{\text{compat}}(x_i, x_j) \right]$$
- **Non-Degenerate Masked Tensor Law:**
  $$\forall\, c \in \mathcal{T}:\; \text{missing}(c) \implies \mathcal{M}(c) = 0 \;\land\; \text{Var}_{i:\,\mathcal{M}_i=1}(T_i) > \epsilon \quad (\epsilon = 10^{-6})$$
- **Unforgeable Hard-Veto Dominance Law:**
  $$\exists\, v \in \mathcal{V}_{\text{hard}} \implies S_{\text{total}} = -\infty \quad \left(\forall\, p_{\text{sem}} \in [0, 1],\; -\infty + p_{\text{sem}} = -\infty\right)$$
- **Live Verification Non-Circularity Law:**
  $$I_{\text{live}} > 0 \;\land\; \text{Sha256}(\text{Artifact}_{\text{tested}}) = \text{Sha256}(\text{Artifact}_{\text{deployed}}) \;\land\; \text{MockDepth} = 0$$

---

## 4. Mode B — Lean `.jesl.json` + Full Dense Aether `.md` Bug Pair

When `FASB` or `FISB` Stage-2 Thanatos emits atomic bugs (`B_atomic[1..N]`), `JeslOutputGateFirewall` forces a strict 1:1 pair (ZERO `.jesl.md`, ZERO YAML):

1. **`bug_jesl_cards/BUG-<NNNN>-<slug>.jesl.json` (Lean Pure RFC 8259 JSON · Directly Executable w/ 0 LLM):**
   - Carries `$schema: "AtomicJeslBugCard.v2"`, `bug_id`, `slug`, `brain`, `triage_lane`, `severity`, `hard_veto_code`, `file`, `line_start`, `line_end`, `symbol`, `quote_sha256`, `verbatim_disk_quote`, **light-to-medium concise plain-English `notes` (`24..1600` chars — NEVER stuffing the full Markdown report into JSON!)**, `notes_author`, `ripwire_callers`, `ripwire_blast_hops`, `graphify_node_id`, `graphify_community`, `cot_psychology_class`, `cot_impulse_root`, `violated_mpse_ids`, `mpse_violations[]`, `companion_md`, **zero-LLM `tier: 1` `jesl_verify_card` (`trident-workflow-v1`)**, `fta_eval_spec`, and unified `pass2_fcp_enrichment`.
2. **`bug_jesl_cards/BUG-<NNNN>-<slug>.md` (Full Dense Aether-Authored Markdown Report · Zero YAML):**
   - Carries full verbatim multi-line code quotes, deep plain-English Aether diagnostic narrative (`## Aether Agent Notes (Plain-English Diagnosis)`), CoT causal trace, complete `Part 2 · Embedded MPSE Violation Appendations` (`Violation 1..K` with equations, What/How/Why, exact `opencode acp`/`agy acp` engineering remediation — NEVER `opencode run`!), and ONE bounded Pass-2 footer (`<!-- PASS2_FCP_START --> ... <!-- PASS2_FCP_END -->`) updated structurally by Stage-3 without `.replace()` splicing.

---

## 5. Mechanical Quality Gate (`validateMpseCardPair` + `JeslOutputGateFirewall`)

| # | Mechanical Check | Hard Floor | Failure Token |
| :--- | :--- | :--- | :--- |
| **G0** | Binary YAML write-ban | Zero `.yaml`/`.yml`, zero `---` YAML frontmatter, zero `.jesl.md` hybrids | `YAML_FORBIDDEN` / `JESL_OUTPUT_GATE_FIREWALL_BLOCKED` |
| **G1** | Line density window (Mode A `.md`) | `80 <= lines <= 350` | `MPSE_CARD_DENSITY_OUT_OF_RANGE` |
| **G2** | Formal math presence | `>= 1` display or inline formal equation (`$$...$$` or `$...$`) with explicit operators/symbols | `MPSE_CARD_NO_FORMAL_EQUATION` |
| **G3** | Companion `.json` completeness | All 13 required keys non-empty in pure RFC 8259 `<stem>.json` | `MPSE_CARD_SCHEMA_INCOMPLETE` |
| **G4** | ASCII schematic law | `>= 1` mobile-safe `<=38`-col (max `40`) Unicode box-drawing contrast schematic (`E >= 1` edges, zero `+---+`) | `MPSE_CARD_SCHEMATIC_INVALID` |
| **G5** | Falsifiable counterexample | `>= 1` concrete code/runtime failure counterexample + exact verification gate | `MPSE_CARD_UNFALSIFIABLE` |
| **G6** | Mode B pair fidelity & 0-LLM contract | 1:1 `BUG-NNNN-<slug>.jesl.json` ↔ `.md` parity; `24 <= notes.length <= 1600`; `jesl_verify_card.meta.tier === 1` with zero LLM nodes; idempotent bounded Pass-2 footer | `JESL_OUTPUT_GATE_FIREWALL_BLOCKED` |
