"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { requireUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import { getAIProvider, AINotConfiguredError } from "@/lib/ai"
import { createBusiness } from "@/lib/services/business-service"
import {
  LeadSearchError,
  deleteLeadSearches,
  getLeadSearch,
  markLeadSearchSaved,
  startLeadSearch,
  toView,
} from "@/lib/services/lead-search-service"
import { discoveryCriteriaSchema } from "@/lib/validations/business"
import type { LeadSearchView } from "@/lib/lead-search/status"

export type DiscoverLeadsFormInput = {
  search_query: string
  industry: string
  location: string
  business_type: string
  count: string
  website_required: boolean
  contact_required: boolean
}

export type StartLeadSearchState = {
  error?: string
  /** What was submitted, so the form keeps the user's choices. */
  input?: DiscoverLeadsFormInput
  search?: LeadSearchView
  /** "active": a search was already running; "recent": an identical search
   *  finished recently, so its results are shown instead of paying again. */
  reused?: "active" | "recent" | null
  /** Changes on every submission so the browser can tell results apart. */
  nonce?: number
} | null

function formString(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === "string" ? value : ""
}

// Validates and records a search - no AI call and no cost here. The paid
// steps run afterwards, one short request each (app/api/lead-searches).
export async function startLeadSearchAction(
  _prevState: StartLeadSearchState,
  formData: FormData
): Promise<StartLeadSearchState> {
  const user = await requireUser()

  const input: DiscoverLeadsFormInput = {
    search_query: formString(formData, "search_query"),
    industry: formString(formData, "industry"),
    location: formString(formData, "location"),
    business_type: formString(formData, "business_type"),
    count: formString(formData, "count"),
    website_required: formData.get("website_required") === "on",
    contact_required: formData.get("contact_required") === "on",
  }
  const nonce = Date.now()

  const parsed = discoveryCriteriaSchema.safeParse({
    industry: input.industry,
    location: input.location,
    business_type: input.business_type,
    search_query: input.search_query,
    count: input.count,
    website_required: input.website_required,
    contact_required: input.contact_required,
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input.", input, nonce }
  }

  // Check AI is configured before recording a search that couldn't run.
  try {
    getAIProvider()
  } catch (err) {
    if (err instanceof AINotConfiguredError) return { error: err.message, input, nonce }
    throw err
  }

  try {
    const supabase = await createClient()
    const { search, reused } = await startLeadSearch(
      supabase,
      user.id,
      {
        industry: parsed.data.industry || undefined,
        location: parsed.data.location || undefined,
        businessType: parsed.data.business_type || undefined,
        searchQuery: parsed.data.search_query || undefined,
        count: parsed.data.count,
        websiteRequired: parsed.data.website_required,
        contactRequired: parsed.data.contact_required,
      },
      { force: formData.get("force") === "1" }
    )
    return { search: toView(search), reused, input, nonce }
  } catch (err) {
    return {
      error: err instanceof LeadSearchError ? err.message : "Couldn't start the search. Please try again.",
      input,
      nonce,
    }
  }
}

export type SaveLeadsState = { error?: string } | null

export async function saveLeadsAction(
  _prevState: SaveLeadsState,
  formData: FormData
): Promise<SaveLeadsState> {
  const user = await requireUser()

  const searchId = formData.get("search_id")
  if (typeof searchId !== "string" || searchId.length === 0) {
    return { error: "Missing search. Please run the search again." }
  }

  const supabase = await createClient()
  const row = await getLeadSearch(supabase, searchId)
  if (!row || row.user_id !== user.id) return { error: "That search could not be found." }
  const candidates = toView(row).candidates
  if (!candidates || candidates.length === 0) return { error: "This search has no results to save." }

  const selectedIndices = formData.getAll("selected").map((value) => Number(value))
  if (selectedIndices.length === 0) {
    return { error: "Select at least one business to save." }
  }

  let savedCount = 0
  let duplicateCount = 0

  let failed = false
  try {
    for (const index of selectedIndices) {
      const candidate = candidates[index]
      if (!candidate) continue

      const result = await createBusiness(
        supabase,
        {
          name: candidate.name,
          industry: candidate.industry ?? null,
          description: candidate.description ?? null,
          location: candidate.location ?? null,
          city: candidate.city ?? null,
          country: candidate.country ?? null,
          website: candidate.website ?? null,
          phone: candidate.phone ?? null,
          email: candidate.email ?? null,
          source: "ai_web_search",
          sourceUrl: candidate.source_url ?? null,
        },
        user.id
      )
      savedCount++
      if (result.wasDuplicate) duplicateCount++
    }
  } catch (err) {
    // Businesses saved before this one stay saved, so still count and show them.
    console.error("saveLeadsAction: saving a business failed", err)
    failed = true
  }

  if (savedCount > 0) await markLeadSearchSaved(supabase, searchId, savedCount)
  // Pages are reused for a few minutes; make every one show the new record.
  revalidatePath("/", "layout")
  if (failed) {
    return {
      error: `Saved ${savedCount} of ${selectedIndices.length}, then something went wrong. Check Prospects to see which ones are missing, then save only those.`,
    }
  }
  redirect(`/prospects?saved=${savedCount}&duplicates=${duplicateCount}`)
}

// Deletes one finished search, or every finished one when id is null.
export async function deleteLeadSearchesAction(id: string | null): Promise<{ error?: string }> {
  const user = await requireUser()
  // Arguments come from the browser: anything but an id or an explicit
  // null must not fall through to "delete all".
  if (id !== null && (typeof id !== "string" || id.length === 0)) return { error: "That search could not be found." }

  let removed: number
  try {
    removed = await deleteLeadSearches(await createClient(), user.id, id)
  } catch {
    return { error: "Couldn't delete that. Please try again." }
  }
  if (removed === 0) return { error: "Nothing was deleted. The search may still be running or already gone." }
  revalidatePath("/leads")
  return {}
}
