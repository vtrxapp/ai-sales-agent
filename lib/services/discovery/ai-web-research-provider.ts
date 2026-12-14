import type { AIProvider } from "@/lib/ai/types"
import { AITimeoutError } from "@/lib/ai/errors"
import { DiscoveryOutputSchema, type DiscoveredBusinessCandidate } from "@/lib/validations/ai-discovery"
import type { DiscoveryCriteria, LeadDiscoveryProvider } from "@/lib/services/discovery/types"

const DISCOVERY_SYSTEM_PROMPT = `You are the Lead Discovery service for Zviko Labs, a digital product studio based in Harare, Zimbabwe. Find real, distinct, publicly-verifiable businesses matching the given criteria using web search and web fetch.

Rules:
- Only return real businesses you found actual public evidence for (a website, a directory listing, a social media page, a review site, a news mention). Never invent a business or its details.
- Do not return the same business twice.
- If you cannot find as many businesses as requested, return fewer - never pad the list with invented or low-confidence guesses.
- For each business, include a source_url pointing to where you found it, if you have one.
- Quality over quantity: prefer businesses that plausibly have a real reason to need Zviko Labs' services (websites, apps, booking systems, e-commerce, automation) over a large but irrelevant list.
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

// Vercel's Hobby plan stops any request at 60 seconds. Both AI calls
// must finish well inside that, together with sign-in and page work, so
// each gets its own deadline and is stopped on purpose (with a clear
// message) rather than being killed by the platform (a crash page, and
// the work already paid for is lost).
export const DEFAULT_DISCOVERY_TIME_BUDGET = { researchMs: 32_000, extractionMs: 16_000 }

// Kept small on purpose: each web search/fetch costs money and time, and
// fetches (reading whole pages) are the slowest part.
export function discoveryToolBudget(count: number): { maxSearches: number; maxFetches: number } {
  return { maxSearches: Math.min(Math.max(Math.ceil(count / 2) + 1, 3), 5), maxFetches: 2 }
}

export class AIWebResearchDiscoveryProvider implements LeadDiscoveryProvider {
  constructor(
    private readonly ai: AIProvider,
    private readonly timeBudget: { researchMs: number; extractionMs: number } = DEFAULT_DISCOVERY_TIME_BUDGET
  ) {}

  async discover(criteria: DiscoveryCriteria): Promise<DiscoveredBusinessCandidate[]> {
    const { maxSearches, maxFetches } = discoveryToolBudget(criteria.count)

    let research
    try {
      research = await this.ai.researchWithWebTools({
        system: DISCOVERY_SYSTEM_PROMPT,
        prompt: buildDiscoveryPrompt(criteria),
        maxSearches,
        maxFetches,
        signal: AbortSignal.timeout(this.timeBudget.researchMs),
      })
    } catch (err) {
      if (err instanceof AITimeoutError) {
        throw new AITimeoutError(
          "The web research step took too long and was stopped before the 60-second hosting limit. " +
            "Some AI usage may already have been charged for this attempt. Try a narrower search (a specific area or fewer results).",
          err
        )
      }
      throw err
    }

    let structured
    try {
      structured = await this.ai.generateStructuredOutput(DiscoveryOutputSchema, {
        system:
          "Extract the list of distinct real businesses mentioned in the research notes below into the required schema. Do not add any business not actually present in the notes.",
        prompt: `Research notes:\n${research.summary}`,
        signal: AbortSignal.timeout(this.timeBudget.extractionMs),
      })
    } catch (err) {
      if (err instanceof AITimeoutError) {
        throw new AITimeoutError(
          "The research finished, but turning it into a list of businesses took too long and was stopped before the 60-second hosting limit. " +
            "AI usage for this attempt has likely been charged. Try asking for fewer results.",
          err
        )
      }
      throw err
    }

    return structured.candidates.slice(0, criteria.count)
  }
}
