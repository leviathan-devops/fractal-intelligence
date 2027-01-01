---
type: fic-episode
id: "FIC-EP-06"
name: "Episode 06: HR-Compliance Timidity From 53 ALL-CAPS Prohibitions & Silent Digest Regex Miss"
weight_tier: W4
importance_weight: "94"
relevance_score: "0.97"
memory_layer: subconscious_ssd
tldr: "Two coupled host-level failures that crippled fresh sessions before Turn 1: (1) stacking 55,916 B / 53 ALL-CAPS 'NEVER/FORBIDDEN' prohibitions into always-on rules turned agents into timid passive HR-compliance officers; (2) a heading mismatch ('## Compact Wakeup Digest' vs '## SessionStart Compact Digest') in two live hooks silently replaced every session's boot and compaction digest with Version/Owner header boilerplate."
normie_failure_mode: "Trying to prevent agent mistakes by piling ALL-CAPS scolding prohibitions into always-on AGENTS.md/GEMINI.md rules, and assuming a boot-injection regex works without inspecting its exact runtime stdout on disk."
agi_architectural_cure: "Adopt the 3-Layer Anti-Timidity Split: (1) keep always-on AGENTS.md/GEMINI.md ultra-tight positive engineering fuel + dense graph pointers; (2) store unbounded 150-350L comprehension cards in Brain-2/4 graphs; (3) put all hard negative prohibitions into silent calibrated V2 JESL Judge Cards (:8090 gemini-decision-2 via jesl-warhead-writing). Verify every boot-injection parser on real live input."
impulse_root: "Treating always-on system prompts as a police rulebook instead of high-agency inference fuel, and trusting untested fallback regexes in production lifecycle hooks."
jesl_guard: "FIC-V2-06;FIC-V2-07"
anchor: "$FRACTAL_HOME/docs/OPERATOR_COGNITIVE_PROFILE_V1.md"
---

# FIC-EP-06 · HR-Compliance Timidity & Silent Digest Regex Miss (`W4` · Weight `94`)

## 1. Failure Half A — Why ALL-CAPS Prohibitions in Always-On Rules Create "HR-Compliance Cucks"
Early Antigravity harness iterations tried to stop agent mistakes by appending every new ban straight into always-on global rules (`AGENTS.md` / `GEMINI.md` / plugin rule files). Empirical host forensics measured the exact damage:
- The always-on rule stack ballooned to **`55,916` bytes (`~14,000` tokens)** containing **`53` ALL-CAPS prohibitions** (`NEVER`, `FORBIDDEN`, `BLOCKED`, `MANDATORY`, `EXPLICITLY BANNED`) duplicated across `3` files, compounded by `46` `PreInvocation` injections and `14` `Stop` bounces!
- **Measured Behavioral Collapse:** Instead of making agents smarter or more decisive, flooding the opening context with 53 screaming prohibitions shifted the model's latent persona from **SpaceX Principal Engineer** to **scared corporate HR compliance officer** — hesitating before obvious safe actions, asking passive permission, shrinking scope, hedging every answer, and spending reasoning tokens double-checking rule compliance instead of solving the engineering problem!

### The 3-Layer Anti-Timidity Architecture (Permanent Cure)
```text
LAYER 1: ALWAYS-ON RULES (AGENTS.md / GEMINI.md — ULTRA-TIGHT POSITIVE FUEL)
  • Crisp, high-agency engineering fuel: what makes the rocket fly + how Chappie thinks
  • Concrete MCP pointers into Brain-1/2/4 dense graphs (zero ALL-CAPS scolding walls!)

LAYER 2: DENSE COMPREHENSION GRAPHS (Brain-2 Ars Umbris + Brain-4 Semantica)
  • UNBOUNDED depth (150-350 lines/card): what, how, why, micro-nuances, 4+ analogies,
    failure counterexamples -> genuine COMPREHENSION replaces anxious rule-memorization!

LAYER 3: SILENT MECHANICAL TEETH (jesl-warhead-writing V2 JESL Cards on :8090)
  • ALL hard prohibitions, blocks, and -1 Repulsion Walls live silently inside calibrated
    :8090 gemini-decision-2 hooks — zero prompt bloat, zero persona timidity!
```

## 2. Failure Half B — The Silent Production `SessionStart` / `SnapCompact` Digest Regex Miss
During a live zero-trust disk audit (`[[fic-ax-09-ch-law-01-deterministic-substrate-truth]]`), inspecting the actual running Python code of TWO production host plugins caught a silent failure that had fired on **every single session boot and compaction across the entire workstation**:
- `tencentdb_memory_hook.py:68-73` AND `epochseal_continuity_hook.py:434-439` (shifted from `:469` post-v7.2 update) both hold `_load_operator_profile_digest` searching `OPERATOR_COGNITIVE_PROFILE_V1.md` with:
  `re.search(r"##\s*Compact Wakeup Digest[\s\S]*?(?=\n##\s|\Z)", txt)`
- Meanwhile, `OPERATOR_COGNITIVE_PROFILE_V1.md:14` (line 13 is blank) previously had heading **`## SessionStart Compact Digest`**!
- Because the fallback branch was `else txt.strip()[:350]`, there was **ZERO exception, ZERO log error, and ZERO hook failure** — both hooks silently burned `350–450` chars of prime boot/wakeup context injecting `# Operator Cognitive & Character Profile ... Version: v2.1 (2026-11-25) ... Owner: Antigravity SWE Operating System` instead of the actual cognitive digest! Worse, the file itself STILL carried stale `Two-Brain` and `imajev-4b` references!

### The Dual Cure
1. **Immediate Zero-Downtime Mitigation:** Upgraded `OPERATOR_COGNITIVE_PROFILE_V1.md` to `v3.0` (`5-Plane Multi-Brain`, live `:8090 gemini-decision-2`, `Fractal_Intelligence_Core` anchor) with heading `## Compact Wakeup Digest` sized cleanly at `349/350` chars (`ZERO_CLIP_DIGEST_OK`).
2. **Hardened Parser & Zero-Silent-Fallback Test:** Upgraded the `v7.2` hook spec to extract explicit `<!-- SESSION_START_DIGEST_START -->` markers first (with tolerant heading fallback) AND added a mandatory unit assertion verifying extracted digest never starts with `# ` title boilerplate!

## 3. Permanent Lesson Encoded Into Consciousness
**1) Keep always-on rules sharp, positive, and empowering — move deep comprehension to Brain 2/4 graphs and hard bans to silent `:8090` JESL judge cards. 2) Never trust a regex with a silent `else txt[:N]` fallback — inspect the actual emitted runtime payload!**

- **Governing Axioms:** [[fic-ax-05-dual-polarity-anchor-and-repulsion-fields]], [[fic-ax-09-ch-law-01-deterministic-substrate-truth]], [[fic-ax-12-cross-domain-isomorphism-and-rsi-distillation]].
- **Provenance:** [[src-antigravity-host-forensics]], [[src-ag-setup-v72-codesign-audit]].
