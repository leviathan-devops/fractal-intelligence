// Production Tier-2 Llm driver "research-live" for autoresearch.
// Backed by live opencode acp + calibrated :8090 System One scoring (zero hardcoded MockLlm stubs);
// fails closed with [JESL CAP-UNBOUND] when opencode acp or :8090 is unavailable.
import type { Layer } from "effect"
import { Llm } from "../../core/caps"
import { makeFaultInjectionFillLlmLayer, makeLiveAcpLlmLayer } from "../../drivers/opencode-live"

export const LLM_CAP_TAG = Llm

export function makeResearchDriverLive(opts?: { readonly cwd?: string; readonly systemOneUrl?: string; readonly opencodeBin?: string; readonly mock?: string | null }): Layer.Layer<Llm> {
  if (opts?.mock === "llm-returns-[FILL]") return makeFaultInjectionFillLlmLayer()
  return makeLiveAcpLlmLayer({ cwd: opts?.cwd ?? process.cwd(), systemOneUrl: opts?.systemOneUrl, opencodeBin: opts?.opencodeBin })
}

export const ResearchDriverLive: Layer.Layer<Llm> = makeLiveAcpLlmLayer({ cwd: process.cwd() })

export const KERNEL_CAPS = ["Shell","Fs","Llm"] as const
export const DRIVER_NAME = "research-live" as const
export const hasLlm = true as const
