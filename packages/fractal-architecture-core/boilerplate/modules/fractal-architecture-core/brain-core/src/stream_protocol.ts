/**
 * stream_protocol.ts — FractalStreamEvent.v1 & Strict Line-Delimited NDJSON Decoder.
 *
 * Strictly enforces line-delimited RFC 8259 JSON parsing with zero brace-scraping
 * (never scans indexOf("{")..lastIndexOf("}")). Corrupt or schema-invalid lines fail
 * with NDJSON_PROTOCOL_CORRUPT.
 */

export const FRACTAL_STREAM_SCHEMA = "fractal.stream.v1" as const;

export const FRACTAL_STREAM_TYPES = [
  "heartbeat",
  "progress",
  "chunk",
  "result",
  "error",
] as const;

export type FractalStreamEventType = (typeof FRACTAL_STREAM_TYPES)[number];

const STREAM_TYPE_SET = new Set<string>(FRACTAL_STREAM_TYPES);

export interface FractalStreamEvent {
  readonly schema: "fractal.stream.v1";
  readonly type: FractalStreamEventType;
  readonly tsMs: number;
  readonly stage: string;
  readonly cursor?: number | string;
  readonly payload: Record<string, unknown>;
}

export class NdjsonProtocolCorruptError extends Error {
  readonly code = "NDJSON_PROTOCOL_CORRUPT" as const;
  readonly rawLine: string;

  constructor(message: string, rawLine: string) {
    super(
      message.startsWith("NDJSON_PROTOCOL_CORRUPT:")
        ? message
        : `NDJSON_PROTOCOL_CORRUPT: ${message}`,
    );
    this.name = "NdjsonProtocolCorruptError";
    this.rawLine = rawLine.slice(0, 512);
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Serialize a single FractalStreamEvent.v1 as strict line-delimited NDJSON.
 */
export function encodeFractalStreamEvent(event: FractalStreamEvent): string {
  if (event.schema !== FRACTAL_STREAM_SCHEMA) {
    throw new NdjsonProtocolCorruptError(
      `invalid schema '${String(event.schema)}'`,
      "",
    );
  }
  if (!STREAM_TYPE_SET.has(event.type)) {
    throw new NdjsonProtocolCorruptError(
      `invalid event type '${String(event.type)}'`,
      "",
    );
  }
  return `${JSON.stringify(event)}\n`;
}

/**
 * Build a validated FractalStreamEvent.v1 object.
 */
export function makeFractalStreamEvent(
  type: FractalStreamEventType,
  stage: string,
  payload: Record<string, unknown> = {},
  cursor?: number | string,
  tsMs: number = Date.now(),
): FractalStreamEvent {
  const base: FractalStreamEvent = {
    schema: FRACTAL_STREAM_SCHEMA,
    type,
    tsMs,
    stage,
    payload,
  };
  if (cursor !== undefined) {
    return { ...base, cursor };
  }
  return base;
}

/**
 * Strictly parse a single complete line as an RFC 8259 JSON object (zero brace-scraping).
 */
export function parseStrictJsonObjectLine(line: string): Record<string, unknown> {
  const trimmed = line.trim();
  if (!trimmed) {
    throw new NdjsonProtocolCorruptError("empty NDJSON line", line);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    throw new NdjsonProtocolCorruptError(
      `RFC 8259 parse failed: ${err instanceof Error ? err.message : String(err)}`,
      trimmed,
    );
  }
  if (!isPlainRecord(parsed)) {
    throw new NdjsonProtocolCorruptError("NDJSON frame root must be a JSON object", trimmed);
  }
  return parsed;
}

/**
 * Strictly parse a single complete line as a validated FractalStreamEvent.v1 frame.
 */
export function parseFractalStreamEvent(line: string): FractalStreamEvent {
  const rec = parseStrictJsonObjectLine(line);
  if (rec["schema"] !== FRACTAL_STREAM_SCHEMA) {
    throw new NdjsonProtocolCorruptError(
      `expected schema='${FRACTAL_STREAM_SCHEMA}', got '${String(rec["schema"])}'`,
      line,
    );
  }
  const type = rec["type"];
  if (typeof type !== "string" || !STREAM_TYPE_SET.has(type)) {
    throw new NdjsonProtocolCorruptError(
      `invalid event type '${String(type)}'`,
      line,
    );
  }
  const tsMs = rec["tsMs"];
  if (typeof tsMs !== "number" || !Number.isFinite(tsMs) || tsMs < 0) {
    throw new NdjsonProtocolCorruptError(
      `invalid tsMs '${String(tsMs)}'`,
      line,
    );
  }
  const stage = rec["stage"];
  if (typeof stage !== "string" || stage.length === 0) {
    throw new NdjsonProtocolCorruptError("stage must be a non-empty string", line);
  }
  const payload = rec["payload"];
  if (!isPlainRecord(payload)) {
    throw new NdjsonProtocolCorruptError("payload must be a JSON object", line);
  }
  const cursorRaw = rec["cursor"];
  if (
    cursorRaw !== undefined &&
    typeof cursorRaw !== "number" &&
    typeof cursorRaw !== "string"
  ) {
    throw new NdjsonProtocolCorruptError("cursor must be a number or string", line);
  }
  return {
    schema: FRACTAL_STREAM_SCHEMA,
    type: type as FractalStreamEventType,
    tsMs,
    stage,
    ...(cursorRaw !== undefined ? { cursor: cursorRaw } : {}),
    payload,
  };
}

/**
 * Stateful strict line-delimited NDJSON chunk decoder for ReadableStream / pipe chunks.
 */
export class NdjsonFrameDecoder {
  private readonly textDecoder = new TextDecoder("utf-8", { fatal: false });
  private buffer = "";
  private totalFrames = 0;

  get framesDecoded(): number {
    return this.totalFrames;
  }

  get pendingBytes(): number {
    return this.buffer.length;
  }

  /**
   * Feed a raw Uint8Array chunk and return every complete validated FractalStreamEvent.v1 frame.
   * Empty/whitespace-only lines are ignored; any non-JSON or invalid-schema line throws
   * NdjsonProtocolCorruptError immediately.
   */
  pushChunk(chunk: Uint8Array): FractalStreamEvent[] {
    this.buffer += this.textDecoder.decode(chunk, { stream: true });
    return this.drainBuffer(false);
  }

  /**
   * Feed a raw string fragment and return complete validated FractalStreamEvent.v1 frames.
   */
  pushText(fragment: string): FractalStreamEvent[] {
    this.buffer += fragment;
    return this.drainBuffer(false);
  }

  /**
   * Feed a raw Uint8Array chunk and return strict parsed JSON objects (e.g. JSON-RPC 2.0 ACP).
   */
  pushJsonObjectChunk(chunk: Uint8Array): Record<string, unknown>[] {
    this.buffer += this.textDecoder.decode(chunk, { stream: true });
    return this.drainJsonObjects(false);
  }

  /**
   * Flush trailing buffered bytes at EOF and validate any unterminated non-empty line.
   */
  flush(): FractalStreamEvent[] {
    this.buffer += this.textDecoder.decode();
    return this.drainBuffer(true);
  }

  /**
   * Flush trailing buffered bytes at EOF as strict JSON objects.
   */
  flushJsonObjects(): Record<string, unknown>[] {
    this.buffer += this.textDecoder.decode();
    return this.drainJsonObjects(true);
  }

  private drainBuffer(atEof: boolean): FractalStreamEvent[] {
    const out: FractalStreamEvent[] = [];
    while (true) {
      const nl = this.buffer.indexOf("\n");
      if (nl < 0) break;
      const line = this.buffer.slice(0, nl).trim();
      this.buffer = this.buffer.slice(nl + 1);
      if (!line) continue;
      const ev = parseFractalStreamEvent(line);
      this.totalFrames += 1;
      out.push(ev);
    }
    if (atEof) {
      const tail = this.buffer.trim();
      this.buffer = "";
      if (tail) {
        const ev = parseFractalStreamEvent(tail);
        this.totalFrames += 1;
        out.push(ev);
      }
    }
    return out;
  }

  private drainJsonObjects(atEof: boolean): Record<string, unknown>[] {
    const out: Record<string, unknown>[] = [];
    while (true) {
      const nl = this.buffer.indexOf("\n");
      if (nl < 0) break;
      const line = this.buffer.slice(0, nl).trim();
      this.buffer = this.buffer.slice(nl + 1);
      if (!line) continue;
      const obj = parseStrictJsonObjectLine(line);
      this.totalFrames += 1;
      out.push(obj);
    }
    if (atEof) {
      const tail = this.buffer.trim();
      this.buffer = "";
      if (tail) {
        const obj = parseStrictJsonObjectLine(tail);
        this.totalFrames += 1;
        out.push(obj);
      }
    }
    return out;
  }
}

/**
 * Decode an entire ReadableStream<Uint8Array> into validated FractalStreamEvent.v1 frames.
 */
export async function decodeFractalStream(
  stream: ReadableStream<Uint8Array>,
  onEvent?: (event: FractalStreamEvent) => void,
): Promise<FractalStreamEvent[]> {
  const decoder = new NdjsonFrameDecoder();
  const reader = stream.getReader();
  const all: FractalStreamEvent[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      const frames = decoder.pushChunk(value);
      for (const frame of frames) {
        all.push(frame);
        onEvent?.(frame);
      }
    }
    for (const frame of decoder.flush()) {
      all.push(frame);
      onEvent?.(frame);
    }
    return all;
  } finally {
    reader.releaseLock();
  }
}
