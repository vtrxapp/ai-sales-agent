"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import { Dots } from "@/components/ui/dots"
import { plural } from "@/lib/labels"
import { cn } from "@/lib/utils"
import { isActive, isRunning, outcomeOf, stageOf, type LeadSearchView } from "@/lib/lead-search/status"

// Drives a lead search one step at a time from the browser. It lives in
// the dashboard layout, which stays mounted while you move between pages,
// so a search keeps going when you leave the Leads page. If the tab is
// closed, a step that's already running still finishes on the server and
// is saved; the next step starts when you come back.

type StepResponse = { search?: LeadSearchView; error?: string; busy?: boolean; ran?: string | null }

type LeadSearchContextValue = {
  search: LeadSearchView | null
  error: string | null
  /** A request for this search is in flight from this tab. */
  working: boolean
  /** When this tab asked for the step now running. The server only reports a
   *  step's start once it is over, or after a reload. */
  stepSince: string | null
  /** Show (and continue, if unfinished) a search the server just returned. */
  track: (search: LeadSearchView) => void
  /** Retry the step that failed. Costs a new AI call - only on request. */
  retry: () => void
  /** Hide the "search finished" notice once seen. */
  acknowledge: () => void
  /** Stop showing a deleted search (null: every search was deleted). */
  forget: (id: string | null) => void
  finishedWhileAway: boolean
}

const LeadSearchContext = createContext<LeadSearchContextValue | null>(null)

const POLL_MS = 4000

export function useLeadSearch(): LeadSearchContextValue {
  const value = useContext(LeadSearchContext)
  if (!value) throw new Error("useLeadSearch must be used inside LeadSearchProvider")
  return value
}

async function readJson(response: Response): Promise<StepResponse> {
  try {
    return (await response.json()) as StepResponse
  } catch {
    return {}
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function LeadSearchProvider({ children }: { children: React.ReactNode }) {
  const [search, setSearch] = useState<LeadSearchView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)
  const [stepSince, setStepSince] = useState<string | null>(null)
  const [finishedWhileAway, setFinishedWhileAway] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const pathnameRef = useRef(pathname)
  const drivingRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    pathnameRef.current = pathname
  }, [pathname])

  const fetchCurrent = useCallback(async (): Promise<LeadSearchView | null> => {
    const response = await fetch("/api/lead-searches/current", { cache: "no-store" })
    if (!response.ok) return null
    return (await readJson(response)).search ?? null
  }, [])

  const drive = useCallback(
    async (start: LeadSearchView, { retryFirst = false }: { retryFirst?: boolean } = {}) => {
      if (drivingRef.current) return
      drivingRef.current = true
      setWorking(true)
      setError(null)
      let current = start
      let allowRetry = retryFirst
      try {
        while (mountedRef.current) {
          if (isRunning(current.status)) {
            // A step is running in another request (another tab, or one
            // started before a reload) - wait for it rather than paying twice.
            await sleep(POLL_MS)
            const latest = await fetchCurrent()
            if (!latest || latest.id !== current.id) break
            current = latest
            setSearch(latest)
            continue
          }
          const needsStep =
            current.status === "queued" || current.status === "researched" || (allowRetry && current.status === "failed")
          if (!needsStep) break

          let response: Response
          setStepSince(new Date().toISOString())
          try {
            response = await fetch(`/api/lead-searches/${current.id}/step${allowRetry ? "?retry=1" : ""}`, {
              method: "POST",
              cache: "no-store",
            })
          } catch {
            setStepSince(null)
            setError("Lost connection while the search was running. Checking where it got to...")
            await sleep(POLL_MS)
            const latest = await fetchCurrent()
            if (!latest || latest.id !== current.id) break
            current = latest
            setSearch(latest)
            allowRetry = false
            continue
          }
          allowRetry = false
          const body = await readJson(response)
          setStepSince(null)
          if (body.search) {
            current = body.search
            setSearch(body.search)
          }
          if (response.status === 401 || (response.ok && !body.search)) {
            setError("Couldn't reach the search. You may have been signed out - reload the page to continue.")
            break
          }
          if (!response.ok) {
            setError(body.error ?? "The search step didn't finish. Checking where it got to...")
            const latest = await fetchCurrent()
            if (latest && latest.id === current.id) {
              current = latest
              setSearch(latest)
            }
            if (!isRunning(current.status)) break
          }
        }
      } finally {
        drivingRef.current = false
        if (mountedRef.current) {
          setWorking(false)
          // The steps save on the server without telling the pages kept in memory.
          router.refresh()
          if (pathnameRef.current !== "/leads" && !isRunning(current.status) && current.status !== "queued") {
            setFinishedWhileAway(true)
          }
        }
      }
    },
    [fetchCurrent, router]
  )

  // Pick up an unfinished search after a reload or on returning to the app.
  useEffect(() => {
    mountedRef.current = true
    let cancelled = false
    fetchCurrent()
      .then((latest) => {
        if (cancelled || !latest) return
        setSearch((existing) => existing ?? latest)
        if (latest.status === "queued" || latest.status === "researched" || isRunning(latest.status)) {
          void drive(latest)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
      mountedRef.current = false
    }
  }, [fetchCurrent, drive])

  const track = useCallback(
    (next: LeadSearchView) => {
      setSearch(next)
      setError(null)
      setFinishedWhileAway(false)
      if (next.status === "queued" || next.status === "researched" || isRunning(next.status)) void drive(next)
    },
    [drive]
  )

  const retry = useCallback(() => {
    if (search && search.status === "failed" && search.retryable) void drive(search, { retryFirst: true })
  }, [drive, search])

  const acknowledge = useCallback(() => setFinishedWhileAway(false), [])

  const forget = useCallback((id: string | null) => {
    // An unfinished search can't be deleted, so it is never forgotten.
    setSearch((current) => (current && !isActive(current.status) && (id === null || current.id === id) ? null : current))
    setError(null)
  }, [])

  return (
    <LeadSearchContext.Provider value={{ search, error, working, stepSince, track, retry, acknowledge, forget, finishedWhileAway }}>
      {children}
    </LeadSearchContext.Provider>
  )
}

// Small status strip shown on other pages while a search runs, or after
// it finished while you were elsewhere.
export function LeadSearchIndicator() {
  const { search, finishedWhileAway, acknowledge } = useLeadSearch()
  const pathname = usePathname()
  if (!search || pathname === "/leads") return null

  const stage = stageOf(search.status)
  if (stage) {
    return (
      <div
        className="flex flex-wrap items-center gap-x-3 rounded-banner bg-progress px-4 py-1 text-body text-on-progress"
        role="status"
      >
        <Dots />
        <span className="py-2">
          Your lead search is running. Step {stage.step} of 2: {stage.label.toLowerCase()}.
        </span>
        <Link
          href="/leads"
          className="ml-auto inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
        >
          See progress
        </Link>
      </div>
    )
  }

  if (!finishedWhileAway) return null
  const outcome = outcomeOf(search)
  const message =
    outcome === "success"
      ? `Your lead search finished and found ${plural(search.candidates?.length ?? 0, "business", "businesses")}.`
      : outcome === "no_results"
        ? "Your lead search finished but found no matching businesses."
        : outcome === "partial"
          ? "Your lead search's web research is saved, but building the list didn't finish."
          : "Your lead search didn't finish."
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 rounded-banner px-4 py-1 text-body",
        outcome === "success" ? "bg-done text-on-done" : "bg-attention text-on-attention"
      )}
      role="status"
    >
      <span className="py-2">{message}</span>
      <span className="ml-auto flex items-center gap-4">
        <Link
          href="/leads"
          onClick={acknowledge}
          className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
        >
          {outcome === "success" ? "Review results" : "See details"}
        </Link>
        <button type="button" onClick={acknowledge} className="min-h-11 font-medium">
          Dismiss
        </button>
      </span>
    </div>
  )
}
