/**
 * testing/pbt/fac_brain_core_invariants.pbt.ts — Stage 1.5 FATE PBT Suite for fractal-architecture-core.
 *
 * Fuzzes live @fac/brain-core & @fac/core production modules directly (zero mocks):
 *   1. FAC-PBT-01: FractalStreamEvent NDJSON encode->parse lossless round-trip & corrupt rejection
 *   2. FAC-PBT-02: StreamWatchdogError single-prefix invariant (never double-prefixes code:code:)
 *   3. FAC-PBT-03: assertNoYamlWrite hard-rejects YAML extensions/frontmatter while allowing pure JSON/MD
 *   4. FAC-PBT-04: DecisionMatrix -Infinity hard-veto dominance & DegenerateAxisVarianceError anti-clone
 */
import {
  JeslOutputGateError,
  NdjsonProtocolCorruptError,
  StreamWatchdogError,
  assertNoYamlWrite,
  encodeFractalStreamEvent,
  extractTsAstCandidatesFromSource,
  makeFractalStreamEvent,
  parseFractalStreamEvent,
} from "../../brain-core/src/index";
import {
  DecisionMatrix,
  DegenerateAxisVarianceError,
  assertAxisVariance,
  makeStratifiedTensor,
} from "../../fac-ts/src/index";

const VETO_CODES = ["EXERCISED_EMPTY", "ROW_AS_PROOF", "SELF_MIRROR_THEATER", "SCHEMA_MISMATCH"] as const;

export function buildSuite(ctx: any): { properties: any[] } {
  const { FastCheck } = ctx;

  const properties: any[] = [
    {
      id: "FAC-PBT-01-NDJSON-STREAM-ROUNDTRIP-AND-CORRUPT-REJECT",
      description: "Encoded FractalStreamEvent parses losslessly; truncated/prose garbage fails closed with NdjsonProtocolCorruptError",
      boundaryCorpus: [
        { seq: 1, stage: "stage0", cursor: 0 },
        { seq: 42, stage: "stage2", cursor: 17 },
        { seq: 999, stage: "done", cursor: 100 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          seq: FastCheck.integer({ min: 1, max: 5000 }),
          stage: FastCheck.constantFrom("stage0", "stage1", "stage2", "stage3", "done"),
          cursor: FastCheck.integer({ min: 0, max: 500 }),
        }),
      },
      extractAxes: (inp: { seq: number; cursor: number }) => ({ seq: inp.seq, cursor: inp.cursor }),
      requiredSpreadAxes: ["seq", "cursor"],
      execute: (inp: { seq: number; stage: string; cursor: number }) => {
        const ev = makeFractalStreamEvent("progress", inp.stage, { seq: inp.seq }, inp.cursor);
        const wire = encodeFractalStreamEvent(ev);
        const back = parseFractalStreamEvent(wire.trim());
        let corruptCaught = false;
        try {
          parseFractalStreamEvent(`not json prefix ${wire.slice(0, 12)}`);
        } catch (err) {
          corruptCaught = err instanceof NdjsonProtocolCorruptError;
        }
        return {
          roundtripOk: back.stage === inp.stage && back.cursor === inp.cursor && (back.payload as any)?.seq === inp.seq,
          corruptCaught,
        };
      },
      invariant: (_inp: any, out: any) => {
        if (!out.roundtripOk) return "FractalStreamEvent encode->parse roundtrip mismatch";
        if (!out.corruptCaught) return "Malformed NDJSON line escaped NdjsonProtocolCorruptError";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ACCEPT-CORRUPT-NDJSON",
          description: "Mutant accepting corrupt non-JSON lines silently",
          mutantFn: () => ({ roundtripOk: true, corruptCaught: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FAC-PBT-02-STREAM-WATCHDOG-SINGLE-PREFIX-INVARIANT",
      description: "StreamWatchdogError never double-prefixes error codes (e.g. NDJSON_PROTOCOL_CORRUPT:NDJSON_PROTOCOL_CORRUPT:)",
      boundaryCorpus: [
        { code: "NDJSON_PROTOCOL_CORRUPT", raw: "NDJSON_PROTOCOL_CORRUPT: malformed frame" },
        { code: "IDLE_TIMEOUT", raw: "silent stream 60s" },
        { code: "CURSOR_STALLED", raw: "CURSOR_STALLED: repeated 12x" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          code: FastCheck.constantFrom("NDJSON_PROTOCOL_CORRUPT", "IDLE_TIMEOUT", "CURSOR_STALLED"),
          raw: FastCheck.string({ minLength: 4, maxLength: 40 }),
        }),
      },
      extractAxes: (inp: { code: string; raw: string }) => ({
        codeIdx: inp.code.length,
        rawLen: inp.raw.length,
      }),
      requiredSpreadAxes: ["codeIdx", "rawLen"],
      execute: (inp: { code: any; raw: string }) => {
        const prefixed = new StreamWatchdogError(inp.code, `${inp.code}: ${inp.raw}`);
        const bare = new StreamWatchdogError(inp.code, inp.raw);
        const dupToken = `${inp.code}:${inp.code}`;
        return {
          hasDupPrefixed: prefixed.message.includes(dupToken),
          hasDupBare: bare.message.includes(dupToken),
          startsWithCode: prefixed.message.startsWith(inp.code) && bare.message.startsWith(inp.code),
        };
      },
      invariant: (_inp: any, out: any) => {
        if (out.hasDupPrefixed || out.hasDupBare) return "Double-prefixed StreamWatchdogError token detected";
        if (!out.startsWithCode) return "StreamWatchdogError missing error code prefix";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-DOUBLE-PREFIX",
          description: "Mutant emitting double-prefixed StreamWatchdogError",
          mutantFn: () => ({ hasDupPrefixed: true, hasDupBare: false, startsWithCode: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FAC-PBT-03-YAML-FIREWALL-HARD-BAN",
      description: "assertNoYamlWrite always rejects .yaml/.yml paths and YAML frontmatter while allowing clean JSON and Markdown",
      boundaryCorpus: [
        { stem: "card_01", ext: ".yaml" },
        { stem: "card_02", ext: ".yml" },
        { stem: "card_03", ext: ".json" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          stem: FastCheck.stringMatching(/^[a-z0-9_-]{3,16}$/),
          ext: FastCheck.constantFrom(".yaml", ".yml", ".json", ".md"),
        }),
      },
      extractAxes: (inp: { stem: string; ext: string }) => ({
        stemLen: inp.stem.length,
        isYaml: inp.ext === ".yaml" || inp.ext === ".yml" ? 1 : 0,
      }),
      requiredSpreadAxes: ["stemLen", "isYaml"],
      execute: (inp: { stem: string; ext: string }) => {
        const isYaml = inp.ext === ".yaml" || inp.ext === ".yml";
        const content = inp.ext === ".json" ? JSON.stringify({ id: inp.stem }) : `# ${inp.stem}\nClean markdown body.\n`;
        let blocked = false;
        try {
          assertNoYamlWrite(`/tmp/${inp.stem}${inp.ext}`, content);
        } catch (err) {
          blocked = err instanceof JeslOutputGateError;
        }
        let fmBlocked = false;
        try {
          assertNoYamlWrite(`/tmp/${inp.stem}.md`, `---\nid: ${inp.stem}\n---\n# Title\n`);
        } catch (err) {
          fmBlocked = err instanceof JeslOutputGateError;
        }
        return { isYaml, blocked, fmBlocked };
      },
      invariant: (_inp: any, out: any) => {
        if (out.isYaml && !out.blocked) return "YAML file extension bypassed assertNoYamlWrite";
        if (!out.isYaml && out.blocked) return "Clean JSON/MD falsely blocked by assertNoYamlWrite";
        if (!out.fmBlocked) return "YAML frontmatter in .md bypassed assertNoYamlWrite";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-ALLOW-YAML",
          description: "Mutant permitting YAML writes without JeslOutputGateError",
          mutantFn: (inp: { ext: string }) => ({ isYaml: inp.ext === ".yaml" || inp.ext === ".yml", blocked: false, fmBlocked: false }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FAC-PBT-04-DECISION-MATRIX-VETO-AND-ANTI-CLONE",
      description: "FAC DecisionMatrix preserves -Infinity hard-veto dominance and rejects constant uniform axes",
      boundaryCorpus: [
        { veto: "EXERCISED_EMPTY", cval: 0.5, sem: 1.0 },
        { veto: "ROW_AS_PROOF", cval: 0.0, sem: 0.99 },
        { veto: "SCHEMA_MISMATCH", cval: 0.9, sem: 0.85 },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          veto: FastCheck.constantFrom(...VETO_CODES),
          cval: FastCheck.integer({ min: 0, max: 100 }).map((n: number) => n / 100),
          sem: FastCheck.integer({ min: 50, max: 100 }).map((n: number) => n / 100),
        }),
      },
      extractAxes: (inp: { cval: number; sem: number }) => ({
        cval: Math.round(inp.cval * 100),
        sem: Math.round(inp.sem * 100),
      }),
      requiredSpreadAxes: ["cval", "sem"],
      execute: (inp: { veto: any; cval: number; sem: number }) => {
        const good = makeStratifiedTensor(
          ["PRESSURE"],
          ["s0", "s1", "s2"],
          [
            { axis: "PRESSURE", scale: "s0", value: 0.1, valid: true, source: "p0" },
            { axis: "PRESSURE", scale: "s1", value: 0.5, valid: true, source: "p1" },
            { axis: "PRESSURE", scale: "s2", value: 0.9, valid: true, source: "p2" },
          ],
        );
        const dm = new DecisionMatrix();
        const cell = dm.evaluate("RUNTIME_PROVEN", [inp.veto], good, inp.sem);
        const cloned = makeStratifiedTensor(
          ["PRESSURE"],
          ["s0", "s1", "s2"],
          [
            { axis: "PRESSURE", scale: "s0", value: inp.cval, valid: true, source: "c0" },
            { axis: "PRESSURE", scale: "s1", value: inp.cval, valid: true, source: "c1" },
            { axis: "PRESSURE", scale: "s2", value: inp.cval, valid: true, source: "c2" },
          ],
        );
        let caughtClone = false;
        try {
          assertAxisVariance(cloned, ["PRESSURE"], 1e-6);
        } catch (err) {
          caughtClone = err instanceof DegenerateAxisVarianceError;
        }
        return { action: cell.action, isNegInf: cell.score === Number.NEGATIVE_INFINITY, caughtClone };
      },
      invariant: (_inp: any, out: any) => {
        if (out.action !== "HARD_DENY") return `expected HARD_DENY, got ${out.action}`;
        if (!out.isNegInf) return "expected -Infinity score";
        if (!out.caughtClone) return "constant axis escaped DegenerateAxisVarianceError";
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-FINITE-ALLOW",
          description: "Mutant turning HARD_DENY into finite ALLOW",
          mutantFn: () => ({ action: "ALLOW", isNegInf: false, caughtClone: true }),
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
    {
      id: "FAC-PBT-05-AST-REGEX-WRAPPER-PEELING-INVARIANT",
      description: "extractTsAstCandidatesFromSource iteratively peels nested \\b/(?:)/^/$ wrappers so >=5-word regex classifiers are always flagged and <5-word regexes stay clean",
      boundaryCorpus: [
        { wordCount: 5, wrapperStyle: "word_boundary_group" },
        { wordCount: 6, wrapperStyle: "word_boundary_noncap" },
        { wordCount: 4, wrapperStyle: "word_boundary_group" },
      ],
      strataArbitraries: {
        L1_SESSION: FastCheck.record({
          wordCount: FastCheck.integer({ min: 2, max: 11 }),
          wrapperStyle: FastCheck.constantFrom(
            "bare",
            "word_boundary_group",
            "word_boundary_noncap",
            "anchored_noncap",
          ),
        }),
      },
      extractAxes: (inp: { wordCount: number; wrapperStyle: string }) => ({
        wordCount: inp.wordCount,
        styleIdx: ["bare", "word_boundary_group", "word_boundary_noncap", "anchored_noncap"].indexOf(inp.wrapperStyle),
      }),
      requiredSpreadAxes: ["wordCount", "styleIdx"],
      execute: (inp: { wordCount: number; wrapperStyle: string }) => {
        const words = Array.from({ length: inp.wordCount }, (_, idx) => `tok${idx}word`).join("|");
        const body =
          inp.wrapperStyle === "word_boundary_group"
            ? `\\b(${words})\\b`
            : inp.wrapperStyle === "word_boundary_noncap"
              ? `\\b(?:${words})\\b`
              : inp.wrapperStyle === "anchored_noncap"
                ? `^(?:${words})$`
                : words;
        const src = `export function classify(s: string): boolean { const re = /${body}/i; return re.test(s); }\n`;
        const { candidates } = extractTsAstCandidatesFromSource(src, "/tmp/pbt_regex_probe.ts");
        const flagged = candidates.some((c) => c.kind === "regex_as_intelligence");
        return {
          expectFlagged: inp.wordCount >= 5,
          flagged,
        };
      },
      invariant: (inp: { wordCount: number; wrapperStyle: string }, out: any) => {
        if (out.expectFlagged && !out.flagged) {
          return `>=5-word (${inp.wordCount}) regex with wrapper=${inp.wrapperStyle} escaped AST regex_semantic_classifier`;
        }
        if (!out.expectFlagged && out.flagged) {
          return `<5-word (${inp.wordCount}) regex with wrapper=${inp.wrapperStyle} falsely triggered regex_semantic_classifier`;
        }
        return null;
      },
      mutationProbes: [
        {
          id: "MUT-BROKEN-WRAPPER-ORDER",
          description: "Legacy Scenario-1 bug stripping (?: before \\b so 5- and 6-word \\b(...)\\b regexes drop edge tokens and escape",
          mutantFn: (inp: { wordCount: number; wrapperStyle: string }) => {
            const effectiveWords =
              inp.wrapperStyle === "bare" ? inp.wordCount : Math.max(0, inp.wordCount - 2);
            return {
              expectFlagged: inp.wordCount >= 5,
              flagged: effectiveWords >= 5,
            };
          },
        },
      ],
      runsPerStratum: { L0_BOUNDARY: 3, L1_SESSION: 40 },
    },
  ];

  return { properties };
}
