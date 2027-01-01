/**
 * src/spec-extractor.ts — Deterministic Blueprint / Spec Markdown -> Executable PBT Contract Extractor.
 *
 * Plug in ANY CAD Design Blueprint or Spec `.md` and deterministically extract:
 *   1. Embedded JSON `mpse_pbt_cards` / `cards` blocks (validated as typed MpsePropertyCard[])
 *   2. Declared HardVetoCodes / error tokens (e.g., DEGENERATE_AXIS_VARIANCE, FIA_FSM_ILLEGAL_TRANSITION)
 *   3. Monotonic FSM transition chains (e.g., `STATE_A -> STATE_B -> STATE_C`)
 *   4. Quantitative numeric bounds (e.g., `< 1e-6`, `>= 0.75`, `<= 76`)
 *   5. Numbered invariant laws with exact source line anchors
 */
import { readFileSync } from "node:fs"
import type { ExtractedBlueprintContract, MpsePropertyCard } from "./types"

function extractFencedJsonBlocks(md: string): Array<{ startLine: number; raw: string }> {
  const lines = md.split(/\r?\n/)
  const blocks: Array<{ startLine: number; raw: string }> = []
  let inJson = false
  let startLine = 0
  let buf: string[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    if (!inJson && /^```json\s*$/i.test(line.trim())) {
      inJson = true
      startLine = i + 1
      buf = []
    } else if (inJson && /^```\s*$/.test(line.trim())) {
      blocks.push({ startLine, raw: buf.join("\n") })
      inJson = false
    } else if (inJson) {
      buf.push(line)
    }
  }
  return blocks
}

export function extractBlueprintContractFromText(md: string, sourcePath: string): ExtractedBlueprintContract {
  const lines = md.split(/\r?\n/)
  const h1 = lines.find((l) => /^#\s+/.test(l))?.replace(/^#\s+/, "").trim() ?? sourcePath

  // 1. Embedded JSON MPSE cards
  const extractedCards: MpsePropertyCard[] = []
  for (const blk of extractFencedJsonBlocks(md)) {
    try {
      const parsed = JSON.parse(blk.raw) as Record<string, unknown>
      const arr =
        (Array.isArray(parsed.mpse_pbt_cards) && parsed.mpse_pbt_cards) ||
        (Array.isArray(parsed.cards) && parsed.cards) ||
        (Array.isArray(parsed) ? parsed : null)
      if (arr) {
        for (const item of arr) {
          if (item && typeof item === "object" && typeof (item as any).id === "string" && (item as any).expr?._tag) {
            extractedCards.push({
              id: (item as any).id,
              description: (item as any).description,
              expr: (item as any).expr,
              expected: (item as any).expected,
              tolerance: typeof (item as any).tolerance === "number" ? (item as any).tolerance : undefined,
              severity: (item as any).severity === "warn" ? "warn" : "hard",
              sourceAnchor: `${sourcePath}:L${blk.startLine}`,
            })
          }
        }
      }
    } catch (err) {
      if (blk.raw.includes("mpse_pbt_cards")) {
        process.stderr.write(`[mpse-pbt-kernel:spec-extractor] malformed mpse_pbt_cards block at ${sourcePath}:L${blk.startLine}: ${String(err)}\n`)
      }
      continue
    }
  }

  // 2. HardVetoCodes / error tokens (ALL_CAPS_WITH_UNDERSCORE >= 2 segments, inside backticks)
  const vetoSet = new Set<string>()
  for (const line of lines) {
    for (const m of line.matchAll(/`([A-Z][A-Z0-9]{1,20}(?:_[A-Z0-9]{2,24})+)`/g)) {
      const tok = m[1]!
      if (
        /(?:VETO|ERROR|DENY|FAIL|BROKEN|EMPTY|ZERO|DRIFT|VIOLATION|MISMATCH|VARIANCE|CYCLE|UNANCHORED|CONTRADICT|REJECT|REFUSE|BREACH|DEFECT|ONLY|THEATER|ESCAPE|INVALID)/.test(
          tok
        )
      ) {
        vetoSet.add(tok)
      }
    }
  }

  // 3. Monotonic FSM transition chains (A -> B -> C)
  const fsmTransitions: Array<{ from: string; to: string }> = []
  const seenEdge = new Set<string>()
  for (const line of lines) {
    for (const m of line.matchAll(/([A-Z][A-Z0-9_]{1,24})\s*(?:->|→)\s*([A-Z][A-Z0-9_]{1,24})/g)) {
      const from = m[1]!
      const to = m[2]!
      if (from !== to) {
        const key = `${from}->${to}`
        if (!seenEdge.has(key)) {
          seenEdge.add(key)
          fsmTransitions.push({ from, to })
        }
      }
    }
  }

  // 4. Quantitative numeric bounds (`< 1e-6`, `>= 0.75`, `<= 256`, `> 0`)
  const numericBounds: Array<{ symbol: string; op: string; bound: number; line: number }> = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    for (const m of line.matchAll(/([A-Za-z_][A-Za-z0-9_()|.\-]{1,36})\s*(<=|>=|<|>|==)\s*(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/gi)) {
      const bound = Number(m[3])
      if (Number.isFinite(bound)) {
        numericBounds.push({ symbol: m[1]!, op: m[2]!, bound, line: i + 1 })
      }
    }
  }

  // 5. Explicit invariant / law bullets
  const invariantLines: Array<{ id: string; text: string; line: number }> = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim()
    const m = line.match(/^(?:\d+\.|-)\s+\*\*([^*]+)\*\*:?\s*(.+)$/)
    if (m) {
      const idMatch = m[1]!.match(/([A-Z]{2,8}-[A-Z0-9-]{2,16})/)
      invariantLines.push({
        id: idMatch ? idMatch[1]! : `INV-L${i + 1}`,
        text: `${m[1]!.trim()}: ${m[2]!.trim()}`.slice(0, 220),
        line: i + 1,
      })
    }
  }

  return {
    sourcePath,
    title: h1,
    extractedCards,
    hardVetoCodes: [...vetoSet].sort(),
    fsmTransitions,
    numericBounds: numericBounds.slice(0, 80),
    invariantLines: invariantLines.slice(0, 60),
  }
}

export function extractBlueprintContract(filePath: string): ExtractedBlueprintContract {
  const md = readFileSync(filePath, "utf8")
  return extractBlueprintContractFromText(md, filePath)
}
