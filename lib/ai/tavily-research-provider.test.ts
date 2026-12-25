import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { getAIProvider } from "@/lib/ai"
import { AINotConfiguredError, AIRateLimitError, AITimeoutError } from "@/lib/ai/errors"
import { TavilyResearchProvider } from "@/lib/ai/tavily-research-provider"
import type { AIProvider, StructuredCallOptions } from "@/lib/ai/types"

const fetchMock = vi.fn<typeof fetch>()
beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const hit = (url: string, text = "text") => ({ title: `T ${url}`, url, content: text, raw_content: null, score: 1 })
const bodyOf = (i: number) => JSON.parse(String(fetchMock.mock.calls[i][1]?.body))

function setup(plan: { queries: string[]; pages: string[] }) {
  const calls: StructuredCallOptions[] = []
  const generate = vi.fn(async (_schema: unknown, options: StructuredCallOptions) => {
    calls.push(options)
    options.onUsage?.({ inputTokens: 10, outputTokens: 1, webSearchRequests: 0, webFetchRequests: 0 })
    return calls.length === 1 ? plan : { notes: "written notes" }
  })
  const ai = { model: "m", generateStructuredOutput: generate, researchWithWebTools: vi.fn() } as unknown as AIProvider
  return { calls, provider: new TavilyResearchProvider(ai, "tvly-secret") }
}

describe("TavilyResearchProvider", () => {
  it("searches within budget and returns page text without a second AI call for rawSources", async () => {
    const { calls, provider } = setup({ queries: ["a", "b", "a", "c", "d"], pages: [] })
    fetchMock.mockImplementation(async (_url, init) =>
      json({ results: [hit("https://same.example/"), hit(`https://${JSON.parse(String(init?.body)).query}.example/`, "Cafe One")] })
    )
    const result = await provider.researchWithWebTools({ prompt: "find cafes in Harare", maxSearches: 3, rawSources: true })

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.tavily.com/search")
    expect(bodyOf(0)).toMatchObject({ query: "a", search_depth: "basic" })
    expect(calls).toHaveLength(1)
    expect(result.summary).toContain("find cafes in Harare")
    expect(result.summary).toContain("Cafe One")
    expect(result.sourceUrls).toEqual(["https://same.example/", "https://a.example/", "https://b.example/", "https://c.example/"])
    expect(result.usage).toEqual({ inputTokens: 10, outputTokens: 1, webSearchRequests: 3, webFetchRequests: 0 })
  })

  it("keeps the text passed on small, however long the pages are", async () => {
    const { provider } = setup({ queries: ["a", "b", "c", "d", "e"], pages: [] })
    let n = 0
    fetchMock.mockImplementation(async () =>
      json({ results: Array.from({ length: 5 }, () => hit(`https://site${n++}.example/`, "x".repeat(50_000))) })
    )
    const result = await provider.researchWithWebTools({ prompt: "x", maxSearches: 5, rawSources: true })
    expect(result.summary.length).toBeLessThan(26_000)
  })

  it("opens only sites named in the task and tells the AI what failed to open", async () => {
    const { calls, provider } = setup({ queries: ["cafe"], pages: ["www.cafe.example", "https://invented.example"] })
    fetchMock.mockImplementation(async (url) =>
      String(url).endsWith("/extract")
        ? json({ results: [], failed_results: [{ url: "https://www.cafe.example", error: "blocked" }] })
        : json({ results: [hit("https://dir.example/")] })
    )
    const result = await provider.researchWithWebTools({ system: "RULES", prompt: "Audit this website: https://cafe.example" })

    const extract = fetchMock.mock.calls.findIndex(([url]) => String(url).endsWith("/extract"))
    expect(bodyOf(extract).urls).toEqual(["https://www.cafe.example"])
    expect(calls[1].system).toContain("RULES")
    expect(calls[1].prompt).toContain("could not be opened: https://www.cafe.example")
    expect(result.summary).toBe("written notes")
    expect(result.usage).toMatchObject({ inputTokens: 20, webSearchRequests: 1, webFetchRequests: 1 })
  })

  it("keeps going when one search fails, but errors when all do", async () => {
    const first = setup({ queries: ["a", "b"], pages: [] })
    fetchMock.mockResolvedValueOnce(json({}, 500)).mockResolvedValueOnce(json({ results: [hit("https://ok.example/")] }))
    const result = await first.provider.researchWithWebTools({ prompt: "x", rawSources: true })
    expect(result.sourceUrls).toEqual(["https://ok.example/"])

    fetchMock.mockImplementation(async () => json({}, 432))
    const second = setup({ queries: ["a", "b"], pages: [] })
    const err = await second.provider.researchWithWebTools({ prompt: "x" }).catch((e) => e)
    expect(err).toBeInstanceOf(AIRateLimitError)
    expect(err.message).toContain("credits have run out")
  })

  it("reports a rejected key without echoing it, and our deadline as a timeout", async () => {
    fetchMock.mockImplementation(async () => json({ detail: { error: "bad tvly-secret" } }, 401))
    const err = await setup({ queries: ["a"], pages: [] }).provider.researchWithWebTools({ prompt: "x" }).catch((e) => e)
    expect(err).toBeInstanceOf(AINotConfiguredError)
    expect(err.message).not.toContain("tvly-secret")

    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))))
    )
    await expect(
      setup({ queries: ["a"], pages: [] }).provider.researchWithWebTools({ prompt: "x", signal: AbortSignal.timeout(20) })
    ).rejects.toBeInstanceOf(AITimeoutError)
  })

  it("is used with Gemini only, when TAVILY_API_KEY is set", () => {
    vi.stubEnv("GEMINI_API_KEY", "g")
    vi.stubEnv("ANTHROPIC_API_KEY", "a")
    vi.stubEnv("AI_PROVIDER", "")
    vi.stubEnv("TAVILY_API_KEY", "")
    expect(getAIProvider()).not.toBeInstanceOf(TavilyResearchProvider)
    vi.stubEnv("TAVILY_API_KEY", "t")
    expect(getAIProvider()).toBeInstanceOf(TavilyResearchProvider)
    vi.stubEnv("AI_PROVIDER", "anthropic")
    expect(getAIProvider()).not.toBeInstanceOf(TavilyResearchProvider)
  })
})
