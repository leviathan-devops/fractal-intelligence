export interface ParsedArgs {
  command: "run" | "validate" | "replay" | "diagnose" | "fta-eval" | "help"
  docPath?: string
  journalPath?: string
  varsPath?: string
  driver?: string
  dbPath?: string
  help?: boolean
  raw: string[]
}

function extractDbFlag(args: string[]): string | undefined {
  for (let i = 1; i < args.length; i++) {
    const a = args[i]!
    if (a === "--db" && i + 1 < args.length) return args[i + 1]
    if (a.startsWith("--db=")) return a.slice(5)
  }
  const envDb = process.env["JESL_RUNS_DB"]?.trim()
  return envDb ? envDb : undefined
}

export function parseArgs(argv: string[]): ParsedArgs {
  const args = argv.slice(2)
  const raw = argv.slice(2)
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h" || args[0] === "help") {
    return { command: "help", help: true, raw }
  }
  const cmd = args[0]!
  if (cmd === "run") {
    const docPath = args[1]
    let varsPath: string | undefined
    let driver: string | undefined
    for (let i = 2; i < args.length; i++) {
      const a = args[i]!
      if (a === "--in" && i + 1 < args.length) {
        varsPath = args[i + 1]
        i++
      } else if (a.startsWith("--in=")) {
        varsPath = a.slice(5)
      } else if (a === "--driver" && i + 1 < args.length) {
        driver = args[i + 1]
        i++
      } else if (a === "--driver=" || a.startsWith("--driver=")) {
        driver = a.slice(9)
      } else if (a === "--db" && i + 1 < args.length) {
        i++
      } else if (a.startsWith("--db=")) {
        // handled by extractDbFlag
      } else if (a === "--help" || a === "-h") {
        return { command: "help", help: true, raw }
      }
    }
    return { command: "run", docPath, varsPath, driver: driver ?? "cli", dbPath: extractDbFlag(args), raw }
  }
  if (cmd === "validate") {
    const docPath = args[1]
    return { command: "validate", docPath, dbPath: extractDbFlag(args), raw }
  }
  if (cmd === "diagnose") {
    const docPath = args[1]
    return { command: "diagnose", docPath, raw }
  }
  if (cmd === "replay") {
    const journalPath = args[1]
    return { command: "replay", journalPath, raw }
  }
  if (cmd === "fta-eval") {
    const docPath = args[1]
    return { command: "fta-eval", docPath, dbPath: extractDbFlag(args), raw }
  }
  return { command: "help", help: true, raw }
}

export function helpText(): string {
  return `jesl — JSON Effect Scripting Language (v3 FIA/FTA Kernel)
Usage:
  jesl run <doc.json> [--in vars.json] [--driver cli|test] [--db jesl_runs.sqlite]
  jesl fta-eval <anchor-or-card.json> [--db jesl_runs.sqlite]
  jesl validate <doc.json> [--db jesl_runs.sqlite]
  jesl diagnose <doc.json>
  jesl replay <journal-file>
  jesl --help
`
}
