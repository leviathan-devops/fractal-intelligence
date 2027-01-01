# jesl-v3-kernel — Checkpoint Manifest

> **Authoritative Proof Policy (GFY v4.4 / E2E Dogfood Law):** Live verification for this repository is governed exclusively by isolated FATE v4.4 simulated-host consumer execution (`cli/main.ts` validate/run/replay/fta-eval, `kernels/kernel-builder/prove-plant.ts` 15/15, PBT 4/4 mutants, and live `:8090` fail-closed proofs). The rows below are preserved verbatim as immutable historical git-tag audit records from 2026-12-22/23 and are not current release proof.

## Checkpoints
- **2026-12-22T22:14:42Z** · `JESL-v3-Wave1A-ZeroBugs-519Tests-Verified` — Wave 1A B1 sealed: 83->0 FASB v2.1.1 bugs (FRACTAL_VERIFIED matrix=0.7963), 8-edge DAG cycle broken, nodes/stubs.ts deleted, 519/519 vitest + 6/6 testing-pipeline/proof.ts + CLI validate/fta-eval PASS. (files=303, visual=`visual/JESL-v3-Wave1A-ZeroBugs-519Tests-Verified.png` sha=`441dccbc2646f9e8`)
- **2026-12-23T19:59:49Z** · `JESL-v3-MathEval-CanonicalDeepEq-520Tests-Verified` — Fix key-order-sensitive JSON.stringify equality across all 7 sites in nodes/math-eval.ts with recursive canonicalDeepEq; verified 51/51 files, 520/520 vitest PASS (files=306, visual=`visual/JESL-v3-MathEval-CanonicalDeepEq-520Tests-Verified.png` sha=`e1ba5e4efc4e8d62`)
- **2026-12-29T16:46:18Z** · `FractalStack-v2.3.0-GFY-FullReleaseUnlock` — GFY v4.4 9/9 RELEASE_GATE_UNLOCKED & Zero-Trust Verified (jesl-v3-kernel@f0f563b, tree=476632814d10, pb1/pbt1/tg1/ar1 PASS, C1=PASS(24) C2=PASS(19), 6db850af verified) (files=406, visual=`visual/FractalStack-v2.3.0-GFY-FullReleaseUnlock.png` sha=`4a59d7831c5c312b`)

## Unified Stack Seal (`FractalStack-v2.4.1-Sealed`)
- **HEAD:** `3cb0ebe5bb300ce7fa08dd4580861f7a5e5ea7fd`
- **Tags at HEAD:** `FractalStack-v2.4.1-Sealed`
- **CodeGraph Synced:** `2027-01-01` (`agy-checkpoint sync-graph --codegraph`, `dirty=0`)
- **Remote DR Branch:** `leviathan-devops/fractal-intelligence` branch `jesl-v3-kernel`

## Unified Stack Seal (`FractalStack-v2.4.2-Sealed`)
- **HEAD:** `3cb0ebe5bb300ce7fa08dd4580861f7a5e5ea7fd`
- **Includes:** AG SETUP `seq=#447` live FATE v5/v5.1 fixes
