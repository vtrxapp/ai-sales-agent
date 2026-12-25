import type { z } from "zod"

export type StructuredCallOptions = {
  system?: string
  prompt: string
  /** Aborts the request (e.g. a deadline) - surfaces as AITimeoutError. */
  signal?: AbortSignal
  /** Called with provider-reported usage when the call completes. */
  onUsage?: (usage: AIUsage) => void
}

export type WebResearchOptions = {
  system?: string
  prompt: string
  maxSearches?: number
  maxFetches?: number
  /** The caller only extracts facts from the result, so a provider that
   *  searches separately may return the page text itself instead of
   *  spending another AI call on a write-up. */
  rawSources?: boolean
  /** Aborts the request (e.g. a deadline) - surfaces as AITimeoutError. */
  signal?: AbortSignal
}

/** Usage as reported by the AI provider itself - never estimated. */
export type AIUsage = {
  inputTokens: number
  outputTokens: number
  webSearchRequests: number
  webFetchRequests: number
}

export type WebResearchResult = {
  /** Free-text synthesis from the research turn. */
  summary: string
  /** Real URLs read from the provider's own tool records - never
   *  the model's own transcription of a URL. */
  sourceUrls: string[]
  /** Provider-reported usage summed over every turn of the research call. */
  usage?: AIUsage
}

// Swappable AI backend: lib/ai/gemini-provider.ts and
// lib/ai/anthropic-provider.ts. Adding another provider means a
// new class implementing this interface, no call-site changes.
export interface AIProvider {
  readonly model: string
  generateStructuredOutput<T>(schema: z.ZodType<T>, options: StructuredCallOptions): Promise<T>
  researchWithWebTools(options: WebResearchOptions): Promise<WebResearchResult>
}
