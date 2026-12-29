import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Json, Tables } from "@/lib/types/database.types"
import { AIError, AINotConfiguredError, AITimeoutError } from "@/lib/ai/errors"
import type { AIUsage } from "@/lib/ai/types"
import type { DiscoveryCriteria } from "@/lib/services/discovery/types"
import type { DiscoveryExtraction, DiscoveryResearch } from "@/lib/services/discovery/ai-web-research-provider"
import { DiscoveryOutputSchema } from "@/lib/validations/ai-discovery"
import { applyDiscoveryFilters } from "@/lib/services/business-discovery-service"
import {
  ACTIVE_STATUSES,
  addUsage,
  criteriaKey,
  isStale,
  nextStep,
  parseUsage,
  type LeadSearchStatus,
  type LeadSearchStep,
  type LeadSearchView,
} from "@/lib/lead-search/status"

type Client = SupabaseClient<Database>
type Row = Tables<"lead_searches">

// The two paid steps, injectable so tests never touch the real AI.
export type LeadSearchSteps = {
  research(criteria: DiscoveryCriteria): Promise<DiscoveryResearch>
  extract(summary: string, count: number): Promise<DiscoveryExtraction>
}

// An identical search finished this recently is shown again instead of
// being paid for twice (the user can still choose to run it fresh).
export const REUSE_WINDOW_MS = 30 * 60 * 1000

export class LeadSearchError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LeadSearchError"
  }
}

export function toView(row: Row): LeadSearchView {
  const parsedCandidates = row.candidates ? DiscoveryOutputSchema.shape.candidates.safeParse(row.candidates) : null
  return {
    id: row.id,
    status: row.status as LeadSearchStatus,
    criteria: row.criteria as unknown as DiscoveryCriteria,
    candidates: parsedCandidates?.success ? parsedCandidates.data : null,
    failedStep: (row.failed_step as LeadSearchStep | null) ?? null,
    errorMessage: row.error_message,
    retryable: Boolean(row.retryable),
    researchAttempts: row.research_attempts,
    extractionAttempts: row.extraction_attempts,
    usage: parseUsage(row.usage),
    interruptedCalls: row.interrupted_calls,
    sourceCount: Array.isArray(row.source_urls) ? row.source_urls.length : 0,
    stepStartedAt: row.step_started_at,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    savedCount: row.saved_count,
  }
}

function usageJson(usage: AIUsage): Json {
  return usage as unknown as Json
}

// Marks steps that were cut off (by the host's 60s limit, a crash, a
// deploy) as interrupted, so they can be retried instead of looking like
// they're running forever. Their usage was never reported to us, so it's
// counted as an interrupted call rather than guessed.
export async function recoverStaleSearches(supabase: Client, userId: string, nowMs = Date.now()): Promise<void> {
  const { data, error } = await supabase
    .from("lead_searches")
    .select("*")
    .eq("user_id", userId)
    .in("status", ["researching", "extracting"])
  if (error) throw new LeadSearchError(error.message)

  for (const row of data ?? []) {
    const status = row.status as LeadSearchStatus
    if (!isStale(status, row.step_started_at, nowMs)) continue
    const step: LeadSearchStep = status === "researching" ? "research" : "extraction"
    await supabase
      .from("lead_searches")
      .update({
        status: "failed",
        failed_step: step,
        retryable: true,
        error_message:
          step === "research"
            ? "The web research step was interrupted before it finished (the page's server request was stopped). Any AI usage it had already used may have been charged. You can retry this step."
            : "Building the list was interrupted before it finished. Your web research is saved, so retrying only repeats this smaller step.",
        interrupted_calls: row.interrupted_calls + 1,
        step_started_at: null,
      })
      .eq("id", row.id)
      .eq("status", row.status)
      .eq("updated_at", row.updated_at)
  }
}

export async function getLeadSearch(supabase: Client, id: string): Promise<Row | null> {
  const { data, error } = await supabase.from("lead_searches").select("*").eq("id", id).maybeSingle()
  if (error) throw new LeadSearchError(error.message)
  return data
}

// The search the user should be shown: an unfinished one if there is one,
// otherwise their most recent.
export async function getCurrentLeadSearch(supabase: Client, userId: string): Promise<Row | null> {
  await recoverStaleSearches(supabase, userId)
  const { data, error } = await supabase
    .from("lead_searches")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(10)
  if (error) throw new LeadSearchError(error.message)
  const rows = data ?? []
  return rows.find((r) => ACTIVE_STATUSES.includes(r.status as LeadSearchStatus)) ?? rows[0] ?? null
}

export async function listRecentLeadSearches(supabase: Client, userId: string, limit = 5): Promise<Row[]> {
  const { data, error } = await supabase
    .from("lead_searches")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit)
  if (error) throw new LeadSearchError(error.message)
  return data ?? []
}

async function findActive(supabase: Client, userId: string): Promise<Row | null> {
  const { data, error } = await supabase
    .from("lead_searches")
    .select("*")
    .eq("user_id", userId)
    .in("status", ACTIVE_STATUSES)
    .limit(1)
    .maybeSingle()
  if (error) throw new LeadSearchError(error.message)
  return data
}

export type StartResult = { search: Row; reused: null | "active" | "recent" }

// Creates a search without spending anything - the paid steps run later,
// one request each. Never creates a second unfinished search (the
// database enforces this too), and offers an identical recent result
// instead of paying for it again unless `force` is set.
export async function startLeadSearch(
  supabase: Client,
  userId: string,
  criteria: DiscoveryCriteria,
  { force = false, nowMs = Date.now() }: { force?: boolean; nowMs?: number } = {}
): Promise<StartResult> {
  await recoverStaleSearches(supabase, userId, nowMs)

  const active = await findActive(supabase, userId)
  if (active) return { search: active, reused: "active" }

  const key = criteriaKey(criteria)
  if (!force) {
    const since = new Date(nowMs - REUSE_WINDOW_MS).toISOString()
    const { data: recent, error } = await supabase
      .from("lead_searches")
      .select("*")
      .eq("user_id", userId)
      .eq("criteria_key", key)
      .in("status", ["completed", "no_results"])
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) throw new LeadSearchError(error.message)
    if (recent) return { search: recent, reused: "recent" }
  }

  const { data, error } = await supabase
    .from("lead_searches")
    .insert({ user_id: userId, status: "queued", criteria: criteria as unknown as Json, criteria_key: key })
    .select("*")
    .single()
  if (error) {
    // Lost a race with another tab/double-click: show that search instead.
    if (error.code === "23505") {
      const winner = await findActive(supabase, userId)
      if (winner) return { search: winner, reused: "active" }
    }
    throw new LeadSearchError(error.message)
  }
  return { search: data, reused: null }
}

export type StepResult = { search: Row; ran: LeadSearchStep | null; busy: boolean }

function classifyFailure(err: unknown): { message: string; retryable: boolean; interrupted: boolean } {
  if (err instanceof AINotConfiguredError) return { message: err.message, retryable: false, interrupted: false }
  if (err instanceof AITimeoutError) return { message: err.message, retryable: true, interrupted: true }
  if (err instanceof AIError) return { message: err.message, retryable: true, interrupted: false }
  return {
    message: err instanceof Error ? err.message : "The search step failed unexpectedly.",
    retryable: true,
    interrupted: false,
  }
}

// Runs exactly one paid step of a search (or none, if there's nothing to
// do) and saves its result before returning. Each step fits in its own
// request, so the 60-second limit applies per step, not per search.
export async function runLeadSearchStep(
  supabase: Client,
  steps: LeadSearchSteps,
  searchId: string,
  userId: string,
  { allowRetry = false, nowMs = Date.now() }: { allowRetry?: boolean; nowMs?: number } = {}
): Promise<StepResult> {
  await recoverStaleSearches(supabase, userId, nowMs)
  const row = await getLeadSearch(supabase, searchId)
  if (!row || row.user_id !== userId) throw new LeadSearchError("Search not found.")

  const status = row.status as LeadSearchStatus
  if (status === "researching" || status === "extracting") return { search: row, ran: null, busy: true }

  const step = nextStep(status, (row.failed_step as LeadSearchStep | null) ?? null, { allowRetry })
  if (!step) return { search: row, ran: null, busy: false }
  if (status === "failed" && !row.retryable) return { search: row, ran: null, busy: false }

  // Claim the step. The status + updated_at match means only one request
  // can claim it - a second tab or double-click gets "busy" instead of
  // paying for the same step twice.
  const claimed = await supabase
    .from("lead_searches")
    .update(
      step === "research"
        ? {
            status: "researching",
            step_started_at: new Date().toISOString(),
            research_attempts: row.research_attempts + 1,
            failed_step: null,
            error_message: null,
            retryable: null,
          }
        : {
            status: "extracting",
            step_started_at: new Date().toISOString(),
            extraction_attempts: row.extraction_attempts + 1,
            failed_step: null,
            error_message: null,
            retryable: null,
          }
    )
    .eq("id", row.id)
    .eq("status", row.status)
    .eq("updated_at", row.updated_at)
    .select("*")
    .maybeSingle()
  if (claimed.error) {
    if (claimed.error.code === "23505") {
      throw new LeadSearchError("Another lead search is already running. Wait for it to finish before retrying this one.")
    }
    throw new LeadSearchError(claimed.error.message)
  }
  if (!claimed.data) {
    const latest = (await getLeadSearch(supabase, searchId)) ?? row
    return { search: latest, ran: null, busy: true }
  }
  const working = claimed.data
  const criteria = working.criteria as unknown as DiscoveryCriteria
  const usage = parseUsage(working.usage)

  try {
    if (step === "research") {
      const research = await steps.research(criteria)
      const { data, error } = await supabase
        .from("lead_searches")
        .update({
          status: "researched",
          research_summary: research.summary,
          source_urls: research.sourceUrls as unknown as Json,
          usage: usageJson(addUsage(usage, research.usage)),
          step_started_at: null,
        })
        .eq("id", working.id)
        .select("*")
        .single()
      if (error) throw new LeadSearchError(error.message)
      return { search: data, ran: step, busy: false }
    }

    const extraction = await steps.extract(working.research_summary ?? "", criteria.count)
    // "Website required" / "contact required" are enforced here, not left
    // to the AI prompt alone.
    const candidates = applyDiscoveryFilters(extraction.candidates, criteria)
    const found = candidates.length > 0
    const { data, error } = await supabase
      .from("lead_searches")
      .update({
        status: found ? "completed" : "no_results",
        candidates: candidates as unknown as Json,
        usage: usageJson(addUsage(usage, extraction.usage)),
        step_started_at: null,
        completed_at: new Date().toISOString(),
      })
      .eq("id", working.id)
      .select("*")
      .single()
    if (error) throw new LeadSearchError(error.message)
    return { search: data, ran: step, busy: false }
  } catch (err) {
    if (err instanceof LeadSearchError) throw err
    const failure = classifyFailure(err)
    const { data, error } = await supabase
      .from("lead_searches")
      .update({
        status: "failed",
        failed_step: step,
        error_message: failure.message,
        retryable: failure.retryable,
        interrupted_calls: working.interrupted_calls + (failure.interrupted ? 1 : 0),
        step_started_at: null,
      })
      .eq("id", working.id)
      .select("*")
      .single()
    if (error) throw new LeadSearchError(error.message)
    return { search: data, ran: step, busy: false }
  }
}

export async function markLeadSearchSaved(supabase: Client, searchId: string, savedCount: number): Promise<void> {
  await supabase.from("lead_searches").update({ saved_count: savedCount }).eq("id", searchId)
}

const FINISHED_STATUSES: LeadSearchStatus[] = ["completed", "no_results", "failed"]

// Deletes one finished search, or all of them when searchId is null.
// Unfinished searches are never touched (the database rule agrees).
// Returns how many were removed.
export async function deleteLeadSearches(supabase: Client, userId: string, searchId: string | null): Promise<number> {
  let query = supabase.from("lead_searches").delete().eq("user_id", userId).in("status", FINISHED_STATUSES)
  if (searchId !== null) query = query.eq("id", searchId)
  const { data, error } = await query.select("id")
  if (error) throw new LeadSearchError(error.message)
  return data?.length ?? 0
}
