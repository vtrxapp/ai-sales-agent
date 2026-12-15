import type { NextRequest } from "next/server"

import { getCurrentUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import { getAIProvider, AINotConfiguredError } from "@/lib/ai"
import {
  AIWebResearchDiscoveryProvider,
  STEP_TIME_BUDGET_MS,
} from "@/lib/services/discovery/ai-web-research-provider"
import { LeadSearchError, runLeadSearchStep, toView } from "@/lib/services/lead-search-service"

// One paid step per request, each well inside Vercel Hobby's 60s limit.
// A Route Handler (fetched by the browser) rather than a Server Action,
// because Server Actions run one at a time per browser tab: a 45-second
// step would otherwise hold up every other button in the app.
export const maxDuration = 60

export async function POST(request: NextRequest, ctx: RouteContext<"/api/lead-searches/[id]/step">) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "You're signed out. Sign in again to continue this search." }, { status: 401 })

  const { id } = await ctx.params
  const allowRetry = request.nextUrl.searchParams.get("retry") === "1"

  let ai
  try {
    ai = getAIProvider()
  } catch (err) {
    if (err instanceof AINotConfiguredError) return Response.json({ error: err.message }, { status: 503 })
    throw err
  }
  const provider = new AIWebResearchDiscoveryProvider(ai)

  try {
    const supabase = await createClient()
    const result = await runLeadSearchStep(
      supabase,
      {
        research: (criteria) => provider.research(criteria, STEP_TIME_BUDGET_MS),
        extract: (summary, count) => provider.extract(summary, count, STEP_TIME_BUDGET_MS),
      },
      id,
      user.id,
      { allowRetry }
    )
    return Response.json({ search: toView(result.search), ran: result.ran, busy: result.busy })
  } catch (err) {
    if (err instanceof LeadSearchError) return Response.json({ error: err.message }, { status: 409 })
    return Response.json({ error: "The search step failed unexpectedly. Try again in a moment." }, { status: 500 })
  }
}
