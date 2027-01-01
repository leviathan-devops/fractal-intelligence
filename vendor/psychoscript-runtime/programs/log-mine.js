// log-mine — count pattern hits across a log directory, return bounded samples.
// COMPILED FROM: repeated grep turns over log dirs (context-heavy, slow).
// Bindings (ALL REQUIRED — unbound identifiers are ReferenceErrors in psychoscript,
// `??` does not rescue them): { logDir: string, pattern: string, glob: string,
//             maxMatches: number }
// Returns:  { total: number, samples: [{ file, line, text }] }  (samples capped at 15)
// Budgets:  timeoutMs 60000, maxOutputBytes 16384 recommended.
const hits = await fs.grep(logDir, pattern, {
  glob,
  maxMatches: Math.max(1, Math.min(1000, maxMatches)),
});
return {
  total: hits.length,
  samples: hits.slice(0, 15).map((h) => ({ file: h.file, line: h.line, text: h.text })),
};
