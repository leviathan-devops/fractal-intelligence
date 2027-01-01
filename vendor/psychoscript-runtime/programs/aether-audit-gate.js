// aether-audit-gate — the Aether audit pipeline shape, compiled + human-gated.
// Stages: read spec -> collect candidates (fs.grep) -> SUSPEND at gate.approve
//         -> on approval, persist the publication record to kv and return.
//         On rejection the gate throws GATE_REJECTED (caught -> "rejected").
// This is the v3 pattern for recovering durable-resume on the OpenCode substrate:
// the workflow pauses as a ~5.5 KB build-pinned snapshot; psycho_resume delivers
// the decision from any process. Load skill://psychoscript-durable-workflows.
// Bindings (ALL REQUIRED — unbound identifiers throw): { targetDir: string,
//           specPath: string, pattern: string }  (absolute paths; pattern is a
//           regex, e.g. "TODO|FIXME|XXX|HACK")
// Returns:  { status: "published"|"rejected", candidates: number, digest?: string }
// Budgets:  timeoutMs 120000 (cumulative across resumes), maxOutputBytes 8192.
const specStat = await fs.stat(specPath);
if (!specStat.exists) return { status: "rejected", candidates: 0, error: "spec not found: " + specPath };
const spec = await fs.read(specPath);
const findings = await fs.grep(targetDir, pattern, {
  glob: "**/*.ts",
  maxMatches: 50,
});
let decision;
try {
  decision = await gate.approve("Publish Aether audit findings?", {
    specHead: spec.slice(0, 200),
    candidateCount: findings.length,
    sample: findings.slice(0, 5),
  });
} catch (e) {
  return { status: "rejected", candidates: findings.length };
}
if (!decision || decision.ok === false) {
  return { status: "rejected", candidates: findings.length };
}
const digest = sys.hash(spec);
kv.set("aether:last-audit", { at: sys.nowIso(), candidates: findings.length, digest });
return { status: "published", candidates: findings.length, digest };
