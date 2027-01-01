# mpse-pbt-kernel — Visual Checkpoints Log

| Timestamp (UTC) | Checkpoint Token | Visual File | SHA-256 | Runtime State Depicted |
|---|---|---|---|---|
| 2026-12-23T19:59:52Z | `MpsePbtKernel-v1.1.0-PersistentWorker-FateV22Sealed` | `visual/MpsePbtKernel-v1.1.0-PersistentWorker-FateV22Sealed.png` | `e1ba5e4efc4e8d62` | v1.1.0 PersistentJsonWorker stdio pool (392 trials in 135ms), pbt meta-test + buildSuite(ctx), TR-05 catch fixes, full FATE v2.2 RELEASE_GATE_UNLOCKED (pbt1: 158t 3/3 mut, bwrap pb1: 72 cov, tg1: + ar1: + Thanatos C1/C2 READY) |
| 2026-12-23T20:59:25Z | `MpsePbtKernel-v1.1.0-Stage7bFixesHardened-FateV22Sealed` | `visual/MpsePbtKernel-v1.1.0-Stage7bFixesHardened-FateV22Sealed.png` | `e1ba5e4efc4e8d62` | Fix Stage-7b caught spec-extractor.ts:65 blk.body->blk.raw crash, PersistentJsonWorker stdin EPIPE handler, and cli.ts:89 meta-test missing-export guard + 2 unit regression tests (6/6 bun PASS, full FATE v2.2 + Thanatos max C1/C2 RELEASE_GATE_UNLOCKED, 0 Macro/blocking defects) |
