// fta-runtime-proof-gate — Durable Psychoscript workflow wired to Effect-TS JESL v3 FTA Kernel.
// Stages:
//   1. Execute real `jesl.evalFta(ftaSpec)` (MPSE / AFMC / stdout / SQLite / ReportGate / HookCwd / :8090)
//   2. If ANY -Infinity hard veto fires (`!evalRes.ok` or `action === "HARD_DENY"`), IMMEDIATELY
//      fail-closed (`status: "hard_denied"`) and persist rejection receipt in `kv` — zero rubber-stamp!
//   3. If `RUNTIME_PROVEN`, SUSPEND cleanly at `gate.approve(...)` into SQLite-WAL snapshot.
//   4. On operator/auditor resume approval, persist sealed promotion receipt in `kv` and return `promoted`.
// Bindings (REQUIRED): { ftaSpec: object, artifactName: string }
// Optional: { kvKey?: string }
const evalRes = await jesl.evalFta(ftaSpec);
const digest = sys.hash(JSON.stringify({ artifactName, evalRes }));
const recordKey = typeof kvKey === "string" && kvKey ? kvKey : "fta:last-promotion";

if (!evalRes.ok || evalRes.action === "HARD_DENY") {
  kv.set(recordKey + ":denied", {
    at: sys.nowIso(),
    artifactName,
    proofClass: evalRes.proofClass,
    action: evalRes.action,
    score: evalRes.score,
    hardVetoes: evalRes.hardVetoes,
    reason: evalRes.reason,
    digest,
  });
  return {
    status: "hard_denied",
    artifactName,
    proofClass: evalRes.proofClass,
    action: evalRes.action,
    score: evalRes.score,
    hardVetoes: evalRes.hardVetoes,
    reason: evalRes.reason,
    digest,
  };
}

let approval;
try {
  approval = await gate.approve("Promote RUNTIME_PROVEN artifact: " + artifactName, {
    artifactName,
    proofClass: evalRes.proofClass,
    score: evalRes.score,
    diagnostics: evalRes.diagnostics,
    digest,
  });
} catch (e) {
  return {
    status: "rejected",
    artifactName,
    proofClass: evalRes.proofClass,
    digest,
  };
}

if (!approval || approval.ok === false) {
  return {
    status: "rejected",
    artifactName,
    proofClass: evalRes.proofClass,
    digest,
  };
}

kv.set(recordKey, {
  at: sys.nowIso(),
  artifactName,
  proofClass: evalRes.proofClass,
  score: evalRes.score,
  digest,
  approval,
});

return {
  status: "promoted",
  artifactName,
  proofClass: evalRes.proofClass,
  score: evalRes.score,
  digest,
  approval,
};
