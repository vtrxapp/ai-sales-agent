// Pure lead-search state helpers, shared by the server (step runner) and
// the browser (progress display). No I/O here, so it's all unit-tested.

import type { AIUsage } from "@/lib/ai/types"
import type { DiscoveryCriteria } from "@/lib/services/discovery/types"
import type { DiscoveredBusinessCandidate } from "@/lib/validations/ai-discovery"

export type LeadSearchStatus =
  | "queued"
  | "researching"
  | "researched"
  | "extracting"
  | "completed"
  | "no_results"
  | "failed"

export type LeadSearchStep = "research" | "extraction"

export const ACTIVE_STATUSES: LeadSearchStatus[] = ["queued", "researching", "researched", "extracting"]
export const RUNNING_STATUSES: LeadSearchStatus[] = ["researching", "extracting"]

// A step runs inside one request, which the host stops at 60 seconds. A
// step still marked "running" well after that can't still be running - it
// was cut off - so it's shown as interrupted and can be retried.
export const STALE_AFTER_MS = 75_000

export const EMPTY_USAGE: AIUsage = { inputTokens: 0, outputTokens: 0, webSearchRequests: 0, webFetchRequests: 0 }

// What the browser receives about a search (the research notes themselves
// stay on the server).
export type LeadSearchView = {
  id: string
  status: LeadSearchStatus
  criteria: DiscoveryCriteria
  candidates: DiscoveredBusinessCandidate[] | null
  failedStep: LeadSearchStep | null
  errorMessage: string | null
  retryable: boolean
  researchAttempts: number
  extractionAttempts: number
  usage: AIUsage
  interruptedCalls: number
  sourceCount: number
  stepStartedAt: string | null
  createdAt: string
  completedAt: string | null
  savedCount: number | null
}

export type LeadSearchOutcome = "running" | "success" | "no_results" | "partial" | "failed"

export function isActive(status: LeadSearchStatus): boolean {
  return ACTIVE_STATUSES.includes(status)
}

export function isRunning(status: LeadSearchStatus): boolean {
  return RUNNING_STATUSES.includes(status)
}

export function isStale(status: LeadSearchStatus, stepStartedAt: string | null, nowMs: number): boolean {
  if (!isRunning(status)) return false
  if (!stepStartedAt) return true
  return nowMs - new Date(stepStartedAt).getTime() > STALE_AFTER_MS
}

// Which step a search needs next. Failed searches only move on when the
// user explicitly retries (a retry is a new paid call), never automatically.
export function nextStep(
  status: LeadSearchStatus,
  failedStep: LeadSearchStep | null,
  { allowRetry }: { allowRetry: boolean }
): LeadSearchStep | null {
  if (status === "queued") return "research"
  if (status === "researched") return "extraction"
  if (status === "failed" && allowRetry && failedStep) return failedStep
  return null
}

// success / no results / partial (research saved, list-building failed)
// / failed (nothing saved) - kept distinct so the UI never calls a partial
// or failed search a success.
export function outcomeOf(view: Pick<LeadSearchView, "status" | "failedStep">): LeadSearchOutcome {
  switch (view.status) {
    case "completed":
      return "success"
    case "no_results":
      return "no_results"
    case "failed":
      return view.failedStep === "extraction" ? "partial" : "failed"
    default:
      return "running"
  }
}

export function stageOf(status: LeadSearchStatus): { step: 1 | 2; label: string } | null {
  switch (status) {
    case "queued":
      return { step: 1, label: "Starting the web search" }
    case "researching":
      return { step: 1, label: "Searching the web for matching businesses" }
    case "researched":
      return { step: 2, label: "Web research saved - starting to build your list" }
    case "extracting":
      return { step: 2, label: "Building your list of businesses from the research" }
    default:
      return null
  }
}

export function addUsage(a: AIUsage, b: AIUsage | null | undefined): AIUsage {
  if (!b) return { ...a }
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    webSearchRequests: a.webSearchRequests + b.webSearchRequests,
    webFetchRequests: a.webFetchRequests + b.webFetchRequests,
  }
}

export function parseUsage(value: unknown): AIUsage {
  const v = (value ?? {}) as Partial<Record<keyof AIUsage, unknown>>
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0)
  return {
    inputTokens: n(v.inputTokens),
    outputTokens: n(v.outputTokens),
    webSearchRequests: n(v.webSearchRequests),
    webFetchRequests: n(v.webFetchRequests),
  }
}

// Same search = same normalized criteria (case and spacing ignored).
export function criteriaKey(c: DiscoveryCriteria): string {
  const norm = (s: string | undefined) => (s ?? "").trim().toLowerCase().replace(/\s+/g, " ")
  return JSON.stringify([
    norm(c.searchQuery),
    norm(c.industry),
    norm(c.location),
    norm(c.businessType),
    c.count,
    Boolean(c.websiteRequired),
    Boolean(c.contactRequired),
  ])
}

export function describeCriteria(c: DiscoveryCriteria): string {
  const parts = [c.searchQuery, c.industry, c.businessType, c.location].filter((p): p is string => Boolean(p && p.trim()))
  return parts.join(" - ") || "Lead search"
}
