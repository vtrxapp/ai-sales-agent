import "server-only"
import { ApiError, GoogleGenAI, type GenerateContentResponse } from "@google/genai"
import { z } from "zod"

import type { AIProvider, AIUsage, StructuredCallOptions, WebResearchOptions, WebResearchResult } from "@/lib/ai/types"
import { AIError, AIInvalidOutputError, AINotConfiguredError, AIRateLimitError, AITimeoutError } from "@/lib/ai/errors"

// Google AI Studio (Gemini) backend. Override with GEMINI_MODEL.
export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen"

const MAX_OUTPUT_TOKENS = 16000

const RATE_LIMIT_MESSAGE =
  "Google Gemini's usage limit was reached. Free keys have a small daily allowance - try again later, or turn on billing for the key in Google AI Studio."
const RESEARCH_LIMIT_MESSAGE =
  "Google Gemini refused the web search because of a usage limit. Web search is not included with free Gemini keys - add a free TAVILY_API_KEY in Vercel, or turn on billing for the key in Google AI Studio, to use Find Leads, Research and Audit Website."
export const NO_SEARCH_MESSAGE =
  "Gemini answered without searching the web, so the result was discarded rather than risk made-up information. Please try again."

// Google returns its own temporary redirect links for search sources.
const REDIRECT_HOST = "vertexaisearch.cloud.google.com"
const REDIRECT_TIMEOUT_MS = 3_000

export class GeminiProvider implements AIProvider {
  readonly model: string
  private readonly client: GoogleGenAI

  constructor(apiKey: string, model: string = DEFAULT_GEMINI_MODEL) {
    this.client = new GoogleGenAI({ apiKey })
    this.model = model
  }

  async generateStructuredOutput<T>(schema: z.ZodType<T>, options: StructuredCallOptions): Promise<T> {
    let response: GenerateContentResponse
    try {
      response = await this.client.models.generateContent({
        model: this.model,
        contents: options.prompt,
        config: {
          systemInstruction: options.system,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseJsonSchema: toGeminiSchema(schema),
          abortSignal: options.signal,
        },
      })
    } catch (err) {
      throw mapGeminiError(err, options.signal, RATE_LIMIT_MESSAGE)
    }

    options.onUsage?.(readUsage(response))

    let json: unknown
    try {
      json = JSON.parse(response.text ?? "")
    } catch (err) {
      throw new AIInvalidOutputError(`AI response was not valid JSON (${stopReason(response)}).`, err)
    }
    const parsed = schema.safeParse(json)
    if (!parsed.success) {
      throw new AIInvalidOutputError(
        `AI response did not match the expected schema (${stopReason(response)}).`,
        parsed.error
      )
    }
    return parsed.data
  }

  async researchWithWebTools(options: WebResearchOptions): Promise<WebResearchResult> {
    let response: GenerateContentResponse
    try {
      response = await this.client.models.generateContent({
        model: this.model,
        // Gemini has no hard cap on searches per call, so the budget is
        // stated in the prompt; the caller's deadline is the real limit.
        contents: `${options.prompt}\n\nSearch the web before answering; do not answer from memory. Use at most ${
          options.maxSearches ?? 2
        } web searches and open at most ${options.maxFetches ?? 2} pages.`,
        config: {
          systemInstruction: options.system,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          tools: [{ googleSearch: {} }, { urlContext: {} }],
          abortSignal: options.signal,
        },
      })
    } catch (err) {
      throw mapGeminiError(err, options.signal, RESEARCH_LIMIT_MESSAGE)
    }

    const usage = readUsage(response)
    // Whether to search is the model's own choice. Without a recorded
    // search or page read, the text is unsupported recall - never use it.
    if (usage.webSearchRequests + usage.webFetchRequests === 0) {
      throw new AIError(NO_SEARCH_MESSAGE)
    }
    const text = response.text
    if (!text) {
      throw new AIInvalidOutputError(`AI returned no research text (${stopReason(response)}).`)
    }

    const sources = await readSources(response)
    // The later extraction step only sees this text, so give it the real
    // links rather than leaving it to any URL the model typed itself.
    const summary = sources.length
      ? `${text}\n\nSources found by search:\n${sources.map((s) => `- ${s.title}: ${s.url}`).join("\n")}`
      : text
    return { summary, sourceUrls: sources.map((s) => s.url), usage }
  }
}

function toGeminiSchema(schema: z.ZodType): Record<string, unknown> {
  const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) }
  delete jsonSchema.$schema
  return jsonSchema
}

function stopReason(response: GenerateContentResponse): string {
  return `stop reason: ${response.candidates?.[0]?.finishReason ?? response.promptFeedback?.blockReason ?? "unknown"}`
}

// Google's own numbers. Thinking tokens are billed as output, and page
// text pulled in by the tools as input.
function readUsage(response: GenerateContentResponse): AIUsage {
  const u = response.usageMetadata
  const candidate = response.candidates?.[0]
  return {
    inputTokens: (u?.promptTokenCount ?? 0) + (u?.toolUsePromptTokenCount ?? 0),
    outputTokens: (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0),
    webSearchRequests: candidate?.groundingMetadata?.webSearchQueries?.length ?? 0,
    webFetchRequests: candidate?.urlContextMetadata?.urlMetadata?.length ?? 0,
  }
}

type Source = { title: string; url: string }

// Reads sources only from Google's tool records, never the model's text.
async function readSources(response: GenerateContentResponse): Promise<Source[]> {
  const candidate = response.candidates?.[0]
  const found: Source[] = []
  for (const chunk of candidate?.groundingMetadata?.groundingChunks ?? []) {
    if (chunk.web?.uri) found.push({ title: chunk.web.title ?? "Web page", url: chunk.web.uri })
  }
  for (const page of candidate?.urlContextMetadata?.urlMetadata ?? []) {
    if (page.retrievedUrl && page.urlRetrievalStatus === "URL_RETRIEVAL_STATUS_SUCCESS") {
      found.push({ title: "Page read", url: page.retrievedUrl })
    }
  }
  const resolved = await Promise.all(found.map(async (s) => ({ ...s, url: await resolveRedirect(s.url) })))
  return Array.from(new Map(resolved.map((s) => [s.url, s])).values())
}

// Swaps Google's redirect link for the real address. Reads the Location
// header only: the destination site itself is never contacted.
async function resolveRedirect(url: string): Promise<string> {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:" || parsed.hostname !== REDIRECT_HOST) return url
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "manual",
      signal: AbortSignal.timeout(REDIRECT_TIMEOUT_MS),
    })
    const location = res.headers.get("location")
    return location && /^https?:\/\//i.test(location) ? location : url
  } catch {
    return url
  }
}

function mapGeminiError(err: unknown, signal: AbortSignal | undefined, limitMessage: string): AIError {
  if (err instanceof AIError) return err
  if (signal?.aborted) return new AITimeoutError(undefined, err)
  if (err instanceof ApiError) {
    // An invalid key comes back as a 400, not a 401.
    if (err.status === 401 || err.status === 403 || /api[ _]key/i.test(err.message)) {
      return new AINotConfiguredError("The configured GEMINI_API_KEY was rejected by Google.")
    }
    if (err.status === 429) return new AIRateLimitError(limitMessage, err)
    if (err.status === 503) {
      return new AIRateLimitError("Google Gemini is overloaded right now. Try again in a minute.", err)
    }
    return new AIError(`Google Gemini API error (${err.status}): ${err.message}`, err)
  }
  return new AIError(err instanceof Error ? err.message : "Unknown AI error", err)
}
