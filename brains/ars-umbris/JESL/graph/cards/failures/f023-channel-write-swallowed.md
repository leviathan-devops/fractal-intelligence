---
type: jesl-failure
id: 'F023'
symptom: 'Channel write failures to external ChannelsView silently vanish with no journal error row while in-memory channelData still advances.'
cause: 'core/executor.ts:218-220 wraps ctx.channels.write(e.via, val) in Effect.catchAll(() => Effect.void), swallowing external channel-store failures silently.'
fix: 'Never assume external ChannelsView persistence succeeded from in-memory readiness alone; log/surface channel-write failures explicitly in custom drivers and verify persisted artifacts on disk.'
anchor: 'Bibles/Aether_Knowledge/Boilerplate_Prototypes/Aether-Circuit-Board-Edition-v1.0/jesl/core/executor.ts:213-221'
---

# F023 — Swallowed Channel-Write `catchAll` Void

Canonically recorded at `Bibles/Aether/JESL_BIBLE.md:898` and `:1076`: `core/executor.ts:218-220` catches all `ctx.channels.write` failures into `Effect.void`.
