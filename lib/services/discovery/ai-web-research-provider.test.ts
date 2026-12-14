import { describe, expect, it } from "vitest"

import { buildDiscoveryPrompt } from "@/lib/services/discovery/ai-web-research-provider"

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
