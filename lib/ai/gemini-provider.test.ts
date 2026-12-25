import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { z } from "zod"

import { getAIProvider } from "@/lib/ai"
import { GEMINI_FALLBACK_MODELS, GeminiProvider, NO_SEARCH_MESSAGE } from "@/lib/ai/gemini-provider"
import { AIInvalidOutputError, AINotConfiguredError, AIRateLimitError, AITimeoutError } from "@/lib/ai/errors"
import { DiscoveryOutputSchema } from "@/lib/validations/ai-discovery"

// Only the network is faked, so the real Google SDK builds each request.
const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })
const reply = (text: string, extra: object = {}, usageMetadata: object = {}) =>
  json({ candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP", ...extra }], usageMetadata })
const sentBody = () => JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
const provider = () => new GeminiProvider("test-key", "test-model")

describe("GeminiProvider structured output", () => {
  it("sends the JSON schema and returns validated data with usage", async () => {
    fetchMock.mockResolvedValueOnce(
      reply('{"candidates":[{"name":"Cafe","confidence":0.9}]}', {}, {
        promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 7,
      })
    )
    const onUsage = vi.fn()
    const result = await provider().generateStructuredOutput(DiscoveryOutputSchema, { system: "sys", prompt: "hi", onUsage })

    expect(result.candidates[0].name).toBe("Cafe")
    expect(String(fetchMock.mock.calls[0][0])).toContain("models/test-model:generateContent")
    const config = sentBody().generationConfig
    expect(config.responseMimeType).toBe("application/json")
    expect(config.thinkingConfig).toEqual({ thinkingLevel: "LOW" })
    expect(config.responseJsonSchema.properties.candidates.type).toBe("array")
    expect(config.responseJsonSchema.$schema).toBeUndefined()
    expect(onUsage).toHaveBeenCalledWith({ inputTokens: 10, outputTokens: 12, webSearchRequests: 0, webFetchRequests: 0 })
  })

  it("rejects output that is not JSON or breaks the schema", async () => {
    const schema = z.object({ score: z.number().max(10) })
    fetchMock.mockResolvedValueOnce(reply("not json"))
    await expect(provider().generateStructuredOutput(schema, { prompt: "x" })).rejects.toBeInstanceOf(AIInvalidOutputError)
    fetchMock.mockResolvedValueOnce(reply('{"score":99}'))
    await expect(provider().generateStructuredOutput(schema, { prompt: "x" })).rejects.toBeInstanceOf(AIInvalidOutputError)
  })
})

describe("GeminiProvider web research", () => {
  it("returns sources from Google's records with redirect links resolved", async () => {
    const redirect = "https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc"
    fetchMock.mockImplementation(async (url) =>
      String(url) === redirect
        ? new Response(null, { status: 302, headers: { location: "https://cafe.example/" } })
        : reply("Found a cafe (https://invented.example).", {
            groundingMetadata: { webSearchQueries: ["cafes harare"], groundingChunks: [{ web: { uri: redirect, title: "Cafe" } }] },
            urlContextMetadata: {
              urlMetadata: [
                { retrievedUrl: "https://menu.example/", urlRetrievalStatus: "URL_RETRIEVAL_STATUS_SUCCESS" },
                { retrievedUrl: "https://down.example/", urlRetrievalStatus: "URL_RETRIEVAL_STATUS_ERROR" },
              ],
            },
          })
    )
    const result = await provider().researchWithWebTools({ prompt: "find cafes", maxSearches: 3 })

    expect(sentBody().tools).toEqual([{ googleSearch: {} }, { urlContext: {} }])
    expect(result.sourceUrls).toEqual(["https://cafe.example/", "https://menu.example/"])
    expect(result.summary).toContain("- Cafe: https://cafe.example/")
    expect(result.usage).toMatchObject({ webSearchRequests: 1, webFetchRequests: 2 })
  })

  it("discards an answer given without searching", async () => {
    fetchMock.mockResolvedValueOnce(reply("Here are some businesses I remember."))
    await expect(provider().researchWithWebTools({ prompt: "x" })).rejects.toThrow(NO_SEARCH_MESSAGE)
  })
})

describe("GeminiProvider errors", () => {
  const fail = (status: number, message: string) =>
    fetchMock.mockImplementation(async () => json({ error: { code: status, message } }, status))
  const schema = z.object({ a: z.string() })

  it("reports a rejected key without echoing it", async () => {
    fail(400, "API key not valid. Please pass a valid API key.")
    const err = await provider().generateStructuredOutput(schema, { prompt: "x" }).catch((e) => e)
    expect(err).toBeInstanceOf(AINotConfiguredError)
    expect(err.message).not.toContain("test-key")
  })

  it("switches to a backup model when the main one is overloaded or out of quota", async () => {
    for (const status of [503, 429]) {
      fetchMock.mockReset()
      fetchMock
        .mockResolvedValueOnce(json({ error: { code: status, message: "busy" } }, status))
        .mockResolvedValueOnce(reply('{"a":"ok"}'))
      const ai = provider()
      await expect(ai.generateStructuredOutput(schema, { prompt: "x" })).resolves.toEqual({ a: "ok" })
      expect(String(fetchMock.mock.calls[1][0])).toContain(GEMINI_FALLBACK_MODELS[0])
      expect(ai.model).toBe(GEMINI_FALLBACK_MODELS[0])
    }
  })

  it("moves to a backup model when the main one is too slow", async () => {
    const realTimeout = AbortSignal.timeout.bind(AbortSignal)
    const spy = vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => realTimeout(ms === 18_000 ? 20 : ms))
    fetchMock
      .mockImplementationOnce(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
          })
      )
      .mockResolvedValueOnce(reply('{"a":"ok"}'))
    await expect(provider().generateStructuredOutput(schema, { prompt: "secret prompt" })).resolves.toEqual({ a: "ok" })
    spy.mockRestore()
    const logged = JSON.stringify(vi.mocked(console.warn).mock.calls)
    expect(logged).toContain("timeout")
    expect(logged).not.toMatch(/secret prompt|test-key/)
  })

  it("reports the main model's error when every backup fails too", async () => {
    fail(404, "no such model")
    fetchMock.mockResolvedValueOnce(json({ error: { code: 503, message: "busy" } }, 503))
    await expect(provider().generateStructuredOutput(schema, { prompt: "x" })).rejects.toThrow(/overloaded/)
    expect(fetchMock).toHaveBeenCalledTimes(1 + GEMINI_FALLBACK_MODELS.length)
  })

  it("explains that web search needs billing when research is limited", async () => {
    fail(429, "Quota exceeded")
    const err = await provider().researchWithWebTools({ prompt: "x" }).catch((e) => e)
    expect(err).toBeInstanceOf(AIRateLimitError)
    expect(err.message).toContain("billing")
  })

  it("maps our own deadline to AITimeoutError", async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
        })
    )
    await expect(
      provider().generateStructuredOutput(schema, { prompt: "x", signal: AbortSignal.timeout(20) })
    ).rejects.toBeInstanceOf(AITimeoutError)
  })
})

describe("getAIProvider", () => {
  const env = (gemini: string, anthropic: string, choice = "") => {
    vi.stubEnv("GEMINI_API_KEY", gemini)
    vi.stubEnv("ANTHROPIC_API_KEY", anthropic)
    vi.stubEnv("AI_PROVIDER", choice)
    vi.stubEnv("GEMINI_MODEL", "")
    vi.stubEnv("ANTHROPIC_MODEL", "")
  }

  it("prefers Gemini, keeps Anthropic working alone, and honours AI_PROVIDER", () => {
    env("g", "a")
    expect(getAIProvider().model).toMatch(/^gemini/)
    env("", "a")
    expect(getAIProvider().model).toMatch(/^claude/)
    env("g", "a", "anthropic")
    expect(getAIProvider().model).toMatch(/^claude/)
  })

  it("throws a clear error when the needed key is missing", () => {
    env("", "")
    expect(() => getAIProvider()).toThrow(AINotConfiguredError)
    env("", "a", "gemini")
    expect(() => getAIProvider()).toThrow(/GEMINI_API_KEY/)
  })
})
