import "server-only"

import type { AIProvider } from "@/lib/ai/types"
import { AnthropicProvider, DEFAULT_MODEL } from "@/lib/ai/anthropic-provider"
import { DEFAULT_GEMINI_MODEL, GeminiProvider } from "@/lib/ai/gemini-provider"
import { TavilyResearchProvider } from "@/lib/ai/tavily-research-provider"
import { AINotConfiguredError } from "@/lib/ai/errors"

export type { AIProvider } from "@/lib/ai/types"
export * from "@/lib/ai/errors"

// Factory for the configured AI provider. Google Gemini is used when
// GEMINI_API_KEY is set, otherwise Anthropic; AI_PROVIDER ("gemini" or
// "anthropic") forces one when both keys are present. Throws
// AINotConfiguredError (never silently returns a stub) when the needed
// key is missing, so callers get a clear, typed error for the UI.
export function getAIProvider(): AIProvider {
  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim()
  const choice = process.env.AI_PROVIDER?.trim().toLowerCase() || (geminiKey ? "gemini" : "anthropic")

  if (choice !== "gemini" && choice !== "anthropic") {
    throw new AINotConfiguredError('AI_PROVIDER must be "gemini" or "anthropic".')
  }
  if (choice === "gemini" && geminiKey) {
    const gemini = new GeminiProvider(geminiKey, process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL)
    // Free Gemini keys have no web search, so Tavily does it when set up.
    const tavilyKey = process.env.TAVILY_API_KEY?.trim()
    return tavilyKey ? new TavilyResearchProvider(gemini, tavilyKey) : gemini
  }
  if (choice === "anthropic" && anthropicKey) {
    return new AnthropicProvider(anthropicKey, process.env.ANTHROPIC_MODEL || DEFAULT_MODEL)
  }
  throw new AINotConfiguredError(
    `AI-powered features (research, scoring, lead discovery) require ${
      process.env.AI_PROVIDER ? (choice === "gemini" ? "GEMINI_API_KEY" : "ANTHROPIC_API_KEY") : "GEMINI_API_KEY or ANTHROPIC_API_KEY"
    } to be set. See .env.example.`
  )
}
