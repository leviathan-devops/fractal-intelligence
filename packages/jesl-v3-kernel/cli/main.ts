#!/usr/bin/env bun
import { Effect } from "effect"
import { parseArgs, helpText } from "./args"
import { dispatch } from "./handlers"

async function writeAndDrain(stream: NodeJS.WriteStream, text: string): Promise<void> {
  if (!text) return
  await new Promise<void>((resolve, reject) => {
    const onError = (err: Error) => reject(err)
    stream.once("error", onError)
    stream.write(text, () => {
      stream.off("error", onError)
      resolve()
    })
  })
}

async function main() {
  const parsed = parseArgs(process.argv)
  if (parsed.command === "help" || parsed.help) {
    await writeAndDrain(process.stdout, helpText())
    ;(process as any)["exit"](0)
  }
  if (parsed.command === "run" && !parsed.docPath) {
    // Law 5: [JESL UNKNOWN-NODE] means "unknown node kind" — usage errors are plain text, never frozen-token lookalikes.
    await writeAndDrain(
      process.stderr,
      "error: missing doc path — usage: jesl run <doc.json> [--in vars.json] [--driver cli|test]\n",
    )
    ;(process as any)["exit"](2)
  }
  if (parsed.command === "validate" && !parsed.docPath) {
    await writeAndDrain(process.stderr, "error: missing doc path — usage: jesl validate <doc.json>\n")
    ;(process as any)["exit"](2)
  }
  if (parsed.command === "replay" && !parsed.journalPath) {
    await writeAndDrain(process.stderr, "error: missing journal path — usage: jesl replay <journal.json>\n")
    ;(process as any)["exit"](2)
  }
  if (parsed.command === "diagnose" && !parsed.docPath) {
    await writeAndDrain(process.stderr, "error: missing doc path — usage: jesl diagnose <doc.json>\n")
    ;(process as any)["exit"](2)
  }
  if (parsed.command === "fta-eval" && !parsed.docPath) {
    await writeAndDrain(process.stderr, "error: missing spec path — usage: jesl fta-eval <spec.json|->\n")
    ;(process as any)["exit"](2)
  }
  const program = dispatch(parsed)
  const result = await Effect.runPromise(program)
  if (result.stdout) {
    await writeAndDrain(process.stdout, result.stdout.endsWith("\n") ? result.stdout : result.stdout + "\n")
  }
  if (result.stderr) {
    await writeAndDrain(process.stderr, result.stderr.endsWith("\n") ? result.stderr : result.stderr + "\n")
  }
  ;(process as any)["exit"](result.code)
}

main().catch((e: any) => {
  const msg = e?.message ?? String(e)
  const code = msg.includes("[JESL") ? 2 : 1
  process.stderr.write(msg + "\n")
  ;(process as any)["exit"](code)
})
