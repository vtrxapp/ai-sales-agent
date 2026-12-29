import type { AIProvider, AIUsage } from "@/lib/ai/types"
import { AITimeoutError } from "@/lib/ai/errors"
import { DiscoveryOutputSchema, type DiscoveredBusinessCandidate } from "@/lib/validations/ai-discovery"
import type { DiscoveryCriteria, LeadDiscoveryProvider } from "@/lib/services/discovery/types"

const DISCOVERY_SYSTEM_PROMPT = `You are the Lead Discovery service for ZvikoLabz, a digital product studio based in Harare, Zimbabwe. Find real, distinct, publicly-verifiable businesses matching the given criteria using web search and web fetch.

Rules:
- Only return real businesses you found actual public evidence for (a website, a directory listing, a social media page, a review site, a news mention). Never invent a business or its details.
- Do not return the same business twice.
- If you cannot find as many businesses as requested, return fewer - never pad the list with invented or low-confidence guesses.
- For each business, include a source_url pointing to where you found it, if you have one.
- Quality over quantity: prefer businesses that plausibly have a real reason to need ZvikoLabz' services (websites, apps, booking systems, e-commerce, automation) over a large but irrelevant list.
- Work efficiently: you have a small search budget and a strict time limit. Prefer directory, map and listing pages that name several businesses at once, and stop as soon as you have enough.
- If the brief asks for businesses WITHOUT a website, do not spend searches trying to prove a website doesn't exist. Use directory/social/listing sources, and simply note "no website found" where that is the case.`

export function buildDiscoveryPrompt(criteria: DiscoveryCriteria): string {
  const lines = [`Find up to ${criteria.count} real businesses matching this brief:`]
  if (criteria.industry) lines.push(`Industry: ${criteria.industry}`)
  if (criteria.businessType) lines.push(`Business type: ${criteria.businessType}`)
  if (criteria.location) {
    lines.push(`Location: ${criteria.location}`)
  } else if (!criteria.searchQuery) {
    // Only apply the Harare-first default when there's no free-text query either -
    // a natural-language search (e.g. "gyms in Bulawayo") may already name a
    // location, and this fallback would otherwise directly contradict it.
    lines.push(
      "No location specified - prioritize Harare first, then other Zimbabwean cities, then Zimbabwe generally, then Africa, then international."
    )
  }
  if (criteria.searchQuery) lines.push(`Additional context: ${criteria.searchQuery}`)
  if (criteria.websiteRequired) lines.push("Only include businesses that have a discoverable website.")
  if (criteria.contactRequired) {
    lines.push("Only include businesses with some discoverable contact method (phone, email, or contact form).")
  }
  return lines.join("\n")
}

// Vercel's Hobby plan stops any request at 60 seconds. When both AI calls
// run in one request (discover()), each gets part of that window; when
// they run as separate steps (lib/services/lead-search-service.ts), each
// step gets most of its own request. Either way a slow call is stopped
// on purpose, with a clear message, before the platform kills it.
export const DEFAULT_DISCOVERY_TIME_BUDGET = { researchMs: 32_000, extractionMs: 16_000 }
export const STEP_TIME_BUDGET_MS = 45_000

// Kept small on purpose: each web search/fetch costs money and time, and
// fetches (reading whole pages) are the slowest part.
export function discoveryToolBudget(count: number): { maxSearches: number; maxFetches: number } {
  return { maxSearches: Math.min(Math.max(Math.ceil(count / 2) + 1, 3), 5), maxFetches: 2 }
}

export const RESEARCH_TIMEOUT_MESSAGE =
  "The web research step took too long and was stopped before the 60-second hosting limit. " +
  "Some AI usage may already have been charged for this attempt. Try a narrower search (a specific area or fewer results)."
export const EXTRACTION_TIMEOUT_MESSAGE =
  "The research finished, but turning it into a list of businesses took too long and was stopped before the 60-second hosting limit. " +
  "AI usage for this attempt has likely been charged. Try asking for fewer results."

export type DiscoveryResearch = { summary: string; sourceUrls: string[]; usage: AIUsage | null }
export type DiscoveryExtraction = { candidates: DiscoveredBusinessCandidate[]; usage: AIUsage | null }

export class AIWebResearchDiscoveryProvider implements LeadDiscoveryProvider {
  constructor(
    private readonly ai: AIProvider,
    private readonly timeBudget: { researchMs: number; extractionMs: number } = DEFAULT_DISCOVERY_TIME_BUDGET
  ) {}

  // Step 1: paid web research (searches + page fetches).
  async research(criteria: DiscoveryCriteria, timeoutMs = this.timeBudget.researchMs): Promise<DiscoveryResearch> {
    const { maxSearches, maxFetches } = discoveryToolBudget(criteria.count)
    try {
      const research = await this.ai.researchWithWebTools({
        system: DISCOVERY_SYSTEM_PROMPT,
        prompt: buildDiscoveryPrompt(criteria),
        maxSearches,
        maxFetches,
        rawSources: true,
        signal: AbortSignal.timeout(timeoutMs),
      })
      return { summary: research.summary, sourceUrls: research.sourceUrls, usage: research.usage ?? null }
    } catch (err) {
      if (err instanceof AITimeoutError) throw new AITimeoutError(RESEARCH_TIMEOUT_MESSAGE, err)
      throw err
    }
  }

  // Step 2: turn the research notes into a structured list (no web use).
  async extract(summary: string, count: number, timeoutMs = this.timeBudget.extractionMs): Promise<DiscoveryExtraction> {
    let usage: AIUsage | null = null
    try {
      const structured = await this.ai.generateStructuredOutput(DiscoveryOutputSchema, {
        system:
          "Extract the list of distinct real businesses mentioned in the research notes below into the required schema. Do not add any business not actually present in the notes.",
        prompt: `Research notes:\n${summary}`,
        signal: AbortSignal.timeout(timeoutMs),
        onUsage: (u) => {
          usage = u
        },
      })
      return { candidates: structured.candidates.slice(0, count), usage }
    } catch (err) {
      if (err instanceof AITimeoutError) throw new AITimeoutError(EXTRACTION_TIMEOUT_MESSAGE, err)
      throw err
    }
  }

  async discover(criteria: DiscoveryCriteria): Promise<DiscoveredBusinessCandidate[]> {
    const research = await this.research(criteria)
    const { candidates } = await this.extract(research.summary, criteria.count)
    return candidates
  }
}
