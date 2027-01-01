---
type: jesl-failure
id: 'F-OUTPUT-ALIASES'
symptom: 'Downstream verify gate receives fallback {ok:1} instead of upstream prompt or pipeline text.'
cause: 'Executor resolves outbound nets via outputs[e.via] ?? outputs.default ?? {ok:1} (Erratum E1); if prompt only emits text and the edge names via: "output" or "synth", the lookup misses silently.'
fix: 'Alias outputs at the component: pipeline emits {output, result, context, evidence, architecture, seed}; prompt emits {output, text, result, synth, confidence, model} (Delta D-1).'
anchor: 'Bibles/JESL/Grok_Build/AETHER_JESL_DOCS(1)/RUNTIME_ENGINEERING.md:40-55'
---

# F-OUTPUT-ALIASES — Missing `outputs[via]` Key Aliasing (Erratum E1)

Because `core/executor.ts:215` falls back to `{ok: 1}` on any missing output key, components must explicitly expose canonical aliases (`prompt.ts:209`, `pipeline.ts`).
