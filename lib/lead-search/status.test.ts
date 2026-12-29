import { describe, expect, it } from "vitest"

import {
  STALE_AFTER_MS,
  addUsage,
  criteriaKey,
  describeCriteria,
  isStale,
  nextStep,
  outcomeOf,
  parseUsage,
  stageOf,
} from "./status"

describe("nextStep", () => {
  it("advances queued -> research and researched -> extraction automatically", () => {
    expect(nextStep("queued", null, { allowRetry: false })).toBe("research")
    expect(nextStep("researched", null, { allowRetry: false })).toBe("extraction")
  })

  it("never retries a failed step unless the user asked to", () => {
    expect(nextStep("failed", "research", { allowRetry: false })).toBeNull()
    expect(nextStep("failed", "extraction", { allowRetry: true })).toBe("extraction")
  })

  it("has nothing to do for running or finished searches", () => {
    for (const s of ["researching", "extracting", "completed", "no_results"] as const) {
      expect(nextStep(s, null, { allowRetry: true })).toBeNull()
    }
  })
})

describe("isStale", () => {
  const now = Date.parse("2026-12-14T12:00:00Z")
  it("treats a running step older than the host limit as interrupted", () => {
    expect(isStale("researching", new Date(now - STALE_AFTER_MS - 1000).toISOString(), now)).toBe(true)
    expect(isStale("extracting", new Date(now - 10_000).toISOString(), now)).toBe(false)
  })
  it("never treats a non-running search as stale", () => {
    expect(isStale("queued", null, now)).toBe(false)
    expect(isStale("completed", new Date(0).toISOString(), now)).toBe(false)
  })
})

describe("outcomeOf", () => {
  it("keeps success, no results, partial and failed distinct", () => {
    expect(outcomeOf({ status: "completed", failedStep: null })).toBe("success")
    expect(outcomeOf({ status: "no_results", failedStep: null })).toBe("no_results")
    expect(outcomeOf({ status: "failed", failedStep: "extraction" })).toBe("partial")
    expect(outcomeOf({ status: "failed", failedStep: "research" })).toBe("failed")
    expect(outcomeOf({ status: "researching", failedStep: null })).toBe("running")
  })
})

describe("stageOf", () => {
  it("reports the real step number for running states only", () => {
    expect(stageOf("researching")?.step).toBe(1)
    expect(stageOf("extracting")?.step).toBe(2)
    expect(stageOf("completed")).toBeNull()
  })
})

describe("usage helpers", () => {
  it("adds provider-reported usage and ignores missing usage", () => {
    const a = { inputTokens: 10, outputTokens: 5, webSearchRequests: 2, webFetchRequests: 1 }
    expect(addUsage(a, a)).toEqual({ inputTokens: 20, outputTokens: 10, webSearchRequests: 4, webFetchRequests: 2 })
    expect(addUsage(a, null)).toEqual(a)
  })
  it("parses stored usage defensively", () => {
    expect(parseUsage({ inputTokens: 3, webSearchRequests: "x" })).toEqual({
      inputTokens: 3,
      outputTokens: 0,
      webSearchRequests: 0,
      webFetchRequests: 0,
    })
    expect(parseUsage(null).inputTokens).toBe(0)
  })
})

describe("criteriaKey", () => {
  it("treats searches differing only in case/spacing as the same", () => {
    expect(criteriaKey({ searchQuery: "Gyms in  Harare", count: 5 })).toBe(criteriaKey({ searchQuery: " gyms in harare ", count: 5 }))
  })
  it("treats a different count or filter as a different search", () => {
    const base = { searchQuery: "gyms in harare", count: 5 }
    expect(criteriaKey(base)).not.toBe(criteriaKey({ ...base, count: 6 }))
    expect(criteriaKey(base)).not.toBe(criteriaKey({ ...base, websiteRequired: true }))
  })
  it("describes criteria in plain words", () => {
    expect(describeCriteria({ searchQuery: "Gyms in Harare without a website", count: 5 })).toBe(
      "Gyms in Harare without a website"
    )
  })
})
