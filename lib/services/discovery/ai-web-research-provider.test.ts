import { describe, expect, it, vi } from "vitest"

import type { AIProvider } from "@/lib/ai/types"
import { AIRateLimitError, AITimeoutError } from "@/lib/ai/errors"
import {
  AIWebResearchDiscoveryProvider,
  buildDiscoveryPrompt,
  discoveryToolBudget,
} from "@/lib/services/discovery/ai-web-research-provider"

describe("buildDiscoveryPrompt", () => {
  it("uses the given location when one is provided", () => {
    const prompt = buildDiscoveryPrompt({ location: "Bulawayo", count: 10 })
    expect(prompt).toContain("Location: Bulawayo")
    expect(prompt).not.toContain("prioritize Harare first")
  })

  it("falls back to Harare-first when neither location nor a search query is given", () => {
    const prompt = buildDiscoveryPrompt({ count: 10 })
    expect(prompt).toContain("prioritize Harare first")
  })

  it("skips the Harare-first fallback when a free-text search query may already name a location", () => {
    const prompt = buildDiscoveryPrompt({ searchQuery: "gyms in Bulawayo without a website", count: 10 })
    expect(prompt).not.toContain("prioritize Harare first")
    expect(prompt).toContain("Additional context: gyms in Bulawayo without a website")
  })
})

// Mock tests: a fake AIProvider stands in for Anthropic - no network, no
// API key, no credits used.

const candidate = (name: string) => ({
  name,
  industry: "Gyms",
  location: "Harare",
  source_url: "https://example.com/listing",
  confidence: 0.8,
})

function fakeAI(overrides: Partial<AIProvider> = {}): AIProvider {
  return {
    model: "test-model",
    researchWithWebTools: vi.fn().mockResolvedValue({ summary: "notes", sourceUrls: [] }),
    generateStructuredOutput: vi.fn().mockResolvedValue({ candidates: [candidate("A"), candidate("B"), candidate("C")] }),
    ...overrides,
  } as AIProvider
}

// Never settles until its abort signal fires - stands in for a slow call.
function hangsUntilAborted(options: { signal?: AbortSignal }) {
  return new Promise((_, reject) => {
    options.signal?.addEventListener("abort", () => reject(new AITimeoutError()))
  })
}

describe("discoveryToolBudget", () => {
  it("keeps paid web tool use small regardless of how many results are asked for", () => {
    expect(discoveryToolBudget(1)).toEqual({ maxSearches: 3, maxFetches: 2 })
    expect(discoveryToolBudget(5)).toEqual({ maxSearches: 4, maxFetches: 2 })
    expect(discoveryToolBudget(10)).toEqual({ maxSearches: 5, maxFetches: 2 })
    expect(discoveryToolBudget(100)).toEqual({ maxSearches: 5, maxFetches: 2 })
  })
})

describe("AIWebResearchDiscoveryProvider.discover", () => {
  it("passes the tool budget and a deadline signal to both AI calls and trims to the requested count", async () => {
    const ai = fakeAI()
    const result = await new AIWebResearchDiscoveryProvider(ai).discover({ searchQuery: "gyms in Harare without a website", count: 2 })

    expect(result.map((c) => c.name)).toEqual(["A", "B"])
    const researchArgs = vi.mocked(ai.researchWithWebTools).mock.calls[0][0]
    expect(researchArgs.maxSearches).toBe(3)
    expect(researchArgs.maxFetches).toBe(2)
    expect(researchArgs.signal).toBeInstanceOf(AbortSignal)
    expect(vi.mocked(ai.generateStructuredOutput).mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
  })

  it("stops a slow research step at its deadline with a plain-English timeout error and skips extraction", async () => {
    const ai = fakeAI({ researchWithWebTools: vi.fn().mockImplementation(hangsUntilAborted) })
    const provider = new AIWebResearchDiscoveryProvider(ai, { researchMs: 20, extractionMs: 20 })

    const error = await provider.discover({ searchQuery: "gyms", count: 5 }).catch((e) => e)
    expect(error).toBeInstanceOf(AITimeoutError)
    expect(error.message).toMatch(/web research step took too long/)
    expect(error.message).toMatch(/may already have been charged/)
    expect(ai.generateStructuredOutput).not.toHaveBeenCalled()
  })

  it("stops a slow extraction step at its deadline with its own message", async () => {
    const ai = fakeAI({ generateStructuredOutput: vi.fn().mockImplementation((_s, o) => hangsUntilAborted(o)) })
    const provider = new AIWebResearchDiscoveryProvider(ai, { researchMs: 20, extractionMs: 20 })

    const error = await provider.discover({ searchQuery: "gyms", count: 5 }).catch((e) => e)
    expect(error).toBeInstanceOf(AITimeoutError)
    expect(error.message).toMatch(/turning it into a list of businesses took too long/)
  })

  it("passes rate-limit errors through unchanged", async () => {
    const ai = fakeAI({ researchWithWebTools: vi.fn().mockRejectedValue(new AIRateLimitError()) })
    await expect(new AIWebResearchDiscoveryProvider(ai).discover({ searchQuery: "gyms", count: 5 })).rejects.toBeInstanceOf(
      AIRateLimitError
    )
  })

  it("returns an empty list when the research finds nothing (no-results search)", async () => {
    const ai = fakeAI({ generateStructuredOutput: vi.fn().mockResolvedValue({ candidates: [] }) })
    expect(await new AIWebResearchDiscoveryProvider(ai).discover({ searchQuery: "unicorn farms in Mutare", count: 5 })).toEqual([])
  })
})
