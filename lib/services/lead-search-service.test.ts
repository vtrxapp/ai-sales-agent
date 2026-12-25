// Mock tests: an in-memory stand-in for the lead_searches table (with the
// same one-active-search-per-user rule and updated_at trigger as the real
// migration) and fake AI steps. No network, no API key, no credits used.
import { describe, expect, it, vi } from "vitest"

import { AINotConfiguredError, AIRateLimitError, AITimeoutError } from "@/lib/ai/errors"
import type { Tables } from "@/lib/types/database.types"
import {
  deleteLeadSearches,
  REUSE_WINDOW_MS,
  runLeadSearchStep,
  startLeadSearch,
  recoverStaleSearches,
  toView,
  type LeadSearchSteps,
} from "./lead-search-service"

type Row = Tables<"lead_searches">
const ACTIVE = ["queued", "researching", "researched", "extracting"]
const USER = "user-1"

let clock = Date.parse("2026-12-14T12:00:00Z")
const iso = () => new Date(clock).toISOString()

function fakeDb(seed: Row[] = []) {
  const rows: Row[] = seed.map((r) => ({ ...r }))
  let idCounter = 0

  function violatesOneActive(candidate: Row, ignoreId?: string) {
    return (
      ACTIVE.includes(candidate.status) &&
      rows.some((r) => r.id !== ignoreId && r.user_id === candidate.user_id && ACTIVE.includes(r.status))
    )
  }

  function builder() {
    const filters: Array<(r: Row) => boolean> = []
    let op: { kind: "select" } | { kind: "insert"; values: Partial<Row> } | { kind: "update"; values: Partial<Row> } | { kind: "delete" } = {
      kind: "select",
    }
    let order: { col: keyof Row; asc: boolean } | null = null
    let limit: number | null = null
    let single: "single" | "maybe" | null = null

    const run = () => {
      if (op.kind === "insert") {
        const row = {
          id: `search-${++idCounter}`,
          status: "queued",
          source_urls: [],
          candidates: null,
          research_summary: null,
          failed_step: null,
          error_message: null,
          retryable: null,
          research_attempts: 0,
          extraction_attempts: 0,
          usage: {},
          interrupted_calls: 0,
          step_started_at: null,
          saved_count: null,
          completed_at: null,
          created_at: iso(),
          updated_at: iso(),
          ...op.values,
        } as Row
        if (violatesOneActive(row)) return { data: null, error: { code: "23505", message: "duplicate key" } }
        rows.push(row)
        return { data: { ...row }, error: null }
      }
      let matched = rows.filter((r) => filters.every((f) => f(r)))
      if (op.kind === "update") {
        const values = op.values
        for (const r of matched) {
          const next = { ...r, ...values } as Row
          if (violatesOneActive(next, r.id)) return { data: null, error: { code: "23505", message: "duplicate key" } }
        }
        clock += 1
        matched = matched.map((r) => {
          Object.assign(r, values, { updated_at: iso() })
          return r
        })
      }
      if (op.kind === "delete") {
        for (const r of matched) rows.splice(rows.indexOf(r), 1)
      }
      let out = matched.map((r) => ({ ...r }))
      if (order) {
        const { col, asc } = order
        out.sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : 1) * (asc ? 1 : -1))
      }
      if (limit !== null) out = out.slice(0, limit)
      if (single === "single") return out.length === 1 ? { data: out[0], error: null } : { data: null, error: { message: "not single" } }
      if (single === "maybe") return { data: out[0] ?? null, error: null }
      return { data: out, error: null }
    }

    const b = {
      select: () => b,
      insert: (values: Partial<Row>) => ((op = { kind: "insert", values }), b),
      update: (values: Partial<Row>) => ((op = { kind: "update", values }), b),
      delete: () => ((op = { kind: "delete" }), b),
      eq: (col: keyof Row, v: unknown) => (filters.push((r) => r[col] === v), b),
      in: (col: keyof Row, vs: unknown[]) => (filters.push((r) => vs.includes(r[col])), b),
      gte: (col: keyof Row, v: string) => (filters.push((r) => String(r[col]) >= v), b),
      order: (col: keyof Row, o: { ascending: boolean }) => ((order = { col, asc: o.ascending }), b),
      limit: (n: number) => ((limit = n), b),
      single: () => ((single = "single"), b),
      maybeSingle: () => ((single = "maybe"), b),
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => Promise.resolve(run()).then(resolve, reject),
    }
    return b
  }

  const client = { from: () => builder() } as never
  return { client, rows }
}

const usage = (searches: number) => ({ inputTokens: 1000, outputTokens: 200, webSearchRequests: searches, webFetchRequests: 1 })
const candidate = (name: string) => ({ name, confidence: 0.9, location: "Harare" })

function fakeSteps(overrides: Partial<LeadSearchSteps> = {}): LeadSearchSteps {
  return {
    research: vi.fn().mockResolvedValue({ summary: "notes about gyms", sourceUrls: ["https://a", "https://b"], usage: usage(3) }),
    extract: vi.fn().mockResolvedValue({ candidates: [candidate("Gym A"), candidate("Gym B")], usage: usage(0) }),
    ...overrides,
  }
}

const criteria = { searchQuery: "Gyms in Harare, Zimbabwe, that do not have a website", count: 5 }

describe("lead search - happy path (the gyms-in-Harare scenario, mocked)", () => {
  it("runs research then extraction as separate steps, saving each result and the reported usage", async () => {
    const { client, rows } = fakeDb()
    const steps = fakeSteps()

    const { search, reused } = await startLeadSearch(client, USER, criteria)
    expect(reused).toBeNull()
    expect(search.status).toBe("queued")
    expect(steps.research).not.toHaveBeenCalled() // starting costs nothing

    const first = await runLeadSearchStep(client, steps, search.id, USER)
    expect(first.ran).toBe("research")
    expect(rows[0].status).toBe("researched")
    expect(rows[0].research_summary).toBe("notes about gyms")

    const second = await runLeadSearchStep(client, steps, search.id, USER)
    expect(second.ran).toBe("extraction")
    const view = toView(second.search)
    expect(view.status).toBe("completed")
    expect(view.candidates?.map((c) => c.name)).toEqual(["Gym A", "Gym B"])
    expect(view.usage).toEqual({ inputTokens: 2000, outputTokens: 400, webSearchRequests: 3, webFetchRequests: 2 })
    expect(view.sourceCount).toBe(2)
    expect(steps.extract).toHaveBeenCalledWith("notes about gyms", 5)

    const third = await runLeadSearchStep(client, steps, search.id, USER)
    expect(third.ran).toBeNull() // nothing left - no extra calls
  })

  it("marks a search with nothing found as no_results, not success", async () => {
    const { client } = fakeDb()
    const steps = fakeSteps({ extract: vi.fn().mockResolvedValue({ candidates: [], usage: usage(0) }) })
    const { search } = await startLeadSearch(client, USER, criteria)
    await runLeadSearchStep(client, steps, search.id, USER)
    const done = await runLeadSearchStep(client, steps, search.id, USER)
    expect(done.search.status).toBe("no_results")
  })
})

describe("lead search - filters", () => {
  it("enforces 'website required' on the extracted list rather than trusting the AI", async () => {
    const { client } = fakeDb()
    const steps = fakeSteps({
      extract: vi.fn().mockResolvedValue({
        candidates: [{ ...candidate("Has site"), website: "https://a.co.zw" }, candidate("No site")],
        usage: usage(0),
      }),
    })
    const { search } = await startLeadSearch(client, USER, { ...criteria, websiteRequired: true })
    await runLeadSearchStep(client, steps, search.id, USER)
    const done = await runLeadSearchStep(client, steps, search.id, USER)
    expect(toView(done.search).candidates?.map((c) => c.name)).toEqual(["Has site"])
  })
})

describe("lead search - duplicate prevention", () => {
  it("returns the already-running search instead of starting a second paid one", async () => {
    const { client, rows } = fakeDb()
    const a = await startLeadSearch(client, USER, criteria)
    const b = await startLeadSearch(client, USER, { searchQuery: "something else", count: 3 })
    expect(b.reused).toBe("active")
    expect(b.search.id).toBe(a.search.id)
    expect(rows).toHaveLength(1)
  })

  it("reuses an identical search that finished recently, unless forced", async () => {
    const { client, rows } = fakeDb()
    const steps = fakeSteps()
    const { search } = await startLeadSearch(client, USER, criteria)
    await runLeadSearchStep(client, steps, search.id, USER)
    await runLeadSearchStep(client, steps, search.id, USER)

    const again = await startLeadSearch(client, USER, { ...criteria, searchQuery: criteria.searchQuery.toUpperCase() }, { nowMs: clock })
    expect(again.reused).toBe("recent")
    expect(again.search.id).toBe(search.id)

    const forced = await startLeadSearch(client, USER, criteria, { force: true, nowMs: clock })
    expect(forced.reused).toBeNull()
    expect(rows).toHaveLength(2)
  })

  it("does not reuse an identical search older than the reuse window", async () => {
    const { client } = fakeDb()
    const steps = fakeSteps()
    const { search } = await startLeadSearch(client, USER, criteria)
    await runLeadSearchStep(client, steps, search.id, USER)
    await runLeadSearchStep(client, steps, search.id, USER)
    const later = await startLeadSearch(client, USER, criteria, { nowMs: clock + REUSE_WINDOW_MS + 1000 })
    expect(later.reused).toBeNull()
  })

  it("lets only one request claim a step (two tabs / double click)", async () => {
    const { client } = fakeDb()
    let release: () => void = () => {}
    const slow = new Promise<void>((r) => (release = r))
    const steps = fakeSteps({
      research: vi.fn().mockImplementation(async () => {
        await slow
        return { summary: "s", sourceUrls: [], usage: usage(1) }
      }),
    })
    const { search } = await startLeadSearch(client, USER, criteria)
    const first = runLeadSearchStep(client, steps, search.id, USER)
    await new Promise((r) => setTimeout(r, 0))
    const second = await runLeadSearchStep(client, steps, search.id, USER)
    expect(second.busy).toBe(true)
    release()
    await first
    expect(steps.research).toHaveBeenCalledTimes(1)
  })
})

describe("lead search - failures, retries and credit protection", () => {
  it("records a research timeout as a retryable failure, counts the cut-off call, and does not retry by itself", async () => {
    const { client } = fakeDb()
    const steps = fakeSteps({ research: vi.fn().mockRejectedValue(new AITimeoutError("took too long")) })
    const { search } = await startLeadSearch(client, USER, criteria)
    const failed = await runLeadSearchStep(client, steps, search.id, USER)
    const view = toView(failed.search)
    expect(view.status).toBe("failed")
    expect(view.failedStep).toBe("research")
    expect(view.retryable).toBe(true)
    expect(view.interruptedCalls).toBe(1)
    expect(view.errorMessage).toBe("took too long")

    const noAuto = await runLeadSearchStep(client, steps, search.id, USER)
    expect(noAuto.ran).toBeNull()
    expect(steps.research).toHaveBeenCalledTimes(1)
  })

  it("on an extraction failure keeps the research, and a retry repeats only extraction", async () => {
    const { client } = fakeDb()
    const extract = vi
      .fn()
      .mockRejectedValueOnce(new AIRateLimitError())
      .mockResolvedValueOnce({ candidates: [candidate("Gym A")], usage: usage(0) })
    const steps = fakeSteps({ extract })
    const { search } = await startLeadSearch(client, USER, criteria)
    await runLeadSearchStep(client, steps, search.id, USER)
    const failed = await runLeadSearchStep(client, steps, search.id, USER)
    expect(toView(failed.search).failedStep).toBe("extraction")
    expect(failed.search.research_summary).toBe("notes about gyms")

    const retried = await runLeadSearchStep(client, steps, search.id, USER, { allowRetry: true })
    expect(retried.ran).toBe("extraction")
    expect(retried.search.status).toBe("completed")
    expect(steps.research).toHaveBeenCalledTimes(1) // web research never paid for twice
    expect(retried.search.extraction_attempts).toBe(2)
  })

  it("marks a missing/invalid API key as not retryable", async () => {
    const { client } = fakeDb()
    const steps = fakeSteps({ research: vi.fn().mockRejectedValue(new AINotConfiguredError()) })
    const { search } = await startLeadSearch(client, USER, criteria)
    const failed = await runLeadSearchStep(client, steps, search.id, USER)
    expect(failed.search.retryable).toBe(false)
    const retry = await runLeadSearchStep(client, steps, search.id, USER, { allowRetry: true })
    expect(retry.ran).toBeNull()
  })

  it("won't let another user's request run someone's search", async () => {
    const { client } = fakeDb()
    const { search } = await startLeadSearch(client, USER, criteria)
    await expect(runLeadSearchStep(client, fakeSteps(), search.id, "someone-else")).rejects.toThrow("Search not found.")
  })
})

describe("lead search - recovery after the page or server request was cut off", () => {
  it("marks a step stuck past the time limit as interrupted and retryable, and frees the user to search again", async () => {
    const { client, rows } = fakeDb()
    const { search } = await startLeadSearch(client, USER, criteria)
    rows[0].status = "researching"
    rows[0].step_started_at = new Date(clock - 120_000).toISOString()

    await recoverStaleSearches(client, USER, clock)
    expect(rows[0].status).toBe("failed")
    expect(rows[0].failed_step).toBe("research")
    expect(rows[0].retryable).toBe(true)
    expect(rows[0].interrupted_calls).toBe(1)

    const next = await startLeadSearch(client, USER, { searchQuery: "salons in Harare", count: 5 }, { nowMs: clock })
    expect(next.reused).toBeNull()
    expect(next.search.id).not.toBe(search.id)
  })

  it("leaves a step that is still within the time limit alone (another tab may be running it)", async () => {
    const { client, rows } = fakeDb()
    const { search } = await startLeadSearch(client, USER, criteria)
    rows[0].status = "extracting"
    rows[0].step_started_at = new Date(clock - 5_000).toISOString()
    const result = await runLeadSearchStep(client, fakeSteps(), search.id, USER, { nowMs: clock })
    expect(result.busy).toBe(true)
    expect(rows[0].status).toBe("extracting")
  })
})

describe("deleteLeadSearches", () => {
  const seed = () =>
    [
      { id: "done", user_id: USER, status: "completed" },
      { id: "bad", user_id: USER, status: "failed" },
      { id: "busy", user_id: USER, status: "researching" },
      { id: "theirs", user_id: "someone-else", status: "completed" },
    ] as Row[]
  const ids = (rows: Row[]) => rows.map((r) => r.id)

  it("deletes one finished search", async () => {
    const { client, rows } = fakeDb(seed())
    expect(await deleteLeadSearches(client, USER, "done")).toBe(1)
    expect(ids(rows)).toEqual(["bad", "busy", "theirs"])
  })

  it("deletes all finished searches but not running ones or another person's", async () => {
    const { client, rows } = fakeDb(seed())
    expect(await deleteLeadSearches(client, USER, null)).toBe(2)
    expect(ids(rows)).toEqual(["busy", "theirs"])
  })

  it("refuses a running search and another person's search", async () => {
    const { client, rows } = fakeDb(seed())
    expect(await deleteLeadSearches(client, USER, "busy")).toBe(0)
    expect(await deleteLeadSearches(client, USER, "theirs")).toBe(0)
    expect(rows).toHaveLength(4)
  })
})
