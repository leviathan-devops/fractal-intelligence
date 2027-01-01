/**
 * Zero-Escaping Heredoc Input Block Pre-Parser (ACEF v2.0 T-7)
 *
 * Parses top-level `// @input: <name> <<'TAG'` ... `TAG` blocks before PsychoScript compilation,
 * returning extracted string bindings as `inputs` while replacing each stripped block line with
 * an empty line so parse/runtime error line numbers stay 1:1 with the original source.
 */

const OPENER = /^\s*\/\/\s*@input:\s*([A-Za-z_$][\w$]*)\s*<<\s*(['"]?)([A-Za-z_$][\w$]*)\2\s*$/;

export interface InputBlocksOk {
  readonly ok: true;
  readonly code: string;
  readonly inputs: Record<string, string> | undefined;
}

export interface InputBlocksErr {
  readonly ok: false;
  readonly error: {
    readonly kind: "ParseError";
    readonly message: string;
    readonly line: number;
  };
}

export type InputBlocksParsed = InputBlocksOk | InputBlocksErr;

const stripCR = (line: string): string => (line.endsWith("\r") ? line.slice(0, -1) : line);

export function parseInputBlocks(source: string): InputBlocksParsed {
  const lines = source.split("\n");
  const inputs = new Map<string, string>();
  const out: string[] = [];
  let codeStarted = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i] ?? "";
    const clean = stripCR(rawLine);
    const match = OPENER.exec(clean);
    if (!match) {
      if (clean.trim() !== "") codeStarted = true;
      out.push(rawLine);
      continue;
    }

    const name = match[1]!;
    const tag = match[3]!;
    const closeIdx = lines.findIndex((l, idx) => idx > i && stripCR(l) === tag);

    // Once JS code has started, an unclosed opener is treated as an ordinary comment.
    if (closeIdx === -1 && codeStarted) {
      out.push(rawLine);
      continue;
    }
    if (inputs.has(name)) {
      return {
        ok: false,
        error: { kind: "ParseError", message: `Duplicate @input block name "${name}"`, line: i + 1 },
      };
    }
    if (closeIdx === -1) {
      return {
        ok: false,
        error: { kind: "ParseError", message: `Unclosed @input block "${name}": missing closing ${tag} line`, line: i + 1 },
      };
    }

    const bodyLines = lines.slice(i + 1, closeIdx).map(stripCR);
    inputs.set(name, bodyLines.join("\n"));

    // Preserve exact 1:1 line numbering by substituting blank lines for the stripped block.
    for (let k = i; k <= closeIdx; k++) {
      out.push("");
    }
    i = closeIdx;
  }

  return {
    ok: true,
    code: out.join("\n"),
    inputs: inputs.size > 0 ? Object.fromEntries(inputs.entries()) : undefined,
  };
}
