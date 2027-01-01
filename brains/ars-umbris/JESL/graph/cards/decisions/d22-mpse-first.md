---
type: jesl-decision
id: 'D-22'
chosen: 'The MPSE bridge pins numeric behavior first — a 24-kind expression IR at depth 256 over domain 10000, rule cards with the loud-fail law, a pre-registered oracle table, and a calibrate gate that refuses uncalibrated numbers.'
rejected: 'Trusting numbers the kernel computes without a pinned oracle.'
why: 'Unpinned numbers drift across refactors and hosts while prose still reads fine; the oracle plus calibrate exist because silent numeric drift shipped wrong verdicts before.'
cost: 'Medium — numeric regressions become invisible.'
anchor: 'Bibles/JESL/MPSE_IR_EXTENSION_MATH_SPEC.md:10-58'
---

# D-22 — Math before code through MPSE

Chosen: IR plus rule cards plus oracle plus calibrate before trust. Rejected: trusting computed numbers.

Why rejected: unpinned numbers drift silently; the oracle table plus calibrate gate make drift visible as firewall failures.
