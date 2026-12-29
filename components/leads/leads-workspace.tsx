"use client"

import { startTransition, useActionState, useEffect, useRef, useState } from "react"

import { startLeadSearchAction, type StartLeadSearchState } from "@/app/actions/leads"
import { useLeadSearch } from "@/components/leads/lead-search-runner"
import { RecentSearches } from "@/components/leads/recent-searches"
import { SearchForm } from "@/components/leads/search-form"
import { SearchOutcome } from "@/components/leads/search-outcome"
import { Button } from "@/components/ui/button"
import { Notice } from "@/components/ui/page"
import { isActive, stageOf, type LeadSearchView } from "@/lib/lead-search/status"

// Closing or reloading the tab mid-step doesn't lose saved work, but the
// next step won't start until the app is open again - say so.
function useWarnBeforeUnload(active: boolean) {
  useEffect(() => {
    if (!active) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [active])
}

export function LeadsWorkspace({ initialQuery, recent }: { initialQuery?: string; recent: LeadSearchView[] }) {
  const { search: tracked, track, acknowledge } = useLeadSearch()
  // A recent search the user opened. Starting a new one goes back to that.
  const [viewed, setViewed] = useState<LeadSearchView | null>(null)
  // Counts the times a search was put on show, to bring it into view.
  const [shown, setShown] = useState(0)
  const outcome = useRef<HTMLDivElement>(null)
  // What was last sent, for "Run it again".
  const lastSent = useRef<FormData | null>(null)

  const [startState, start, starting] = useActionState(async (previous: StartLeadSearchState, data: FormData) => {
    const result = await startLeadSearchAction(previous, data)
    if (result?.search) {
      track(result.search)
      setViewed(null)
      setShown((count) => count + 1)
    }
    return result
  }, null)

  const send = (data: FormData, force: boolean) => {
    data.set("force", force ? "1" : "0")
    lastSent.current = data
    startTransition(() => start(data))
  }

  // Being on this page counts as having seen a finished search.
  useEffect(() => {
    acknowledge()
  }, [acknowledge, tracked?.status])

  useEffect(() => {
    if (!shown) return
    outcome.current?.scrollIntoView({ block: "start" })
    outcome.current?.focus({ preventScroll: true })
  }, [shown])

  const search = viewed && viewed.id !== tracked?.id ? viewed : tracked
  const running = Boolean(tracked && isActive(tracked.status))
  useWarnBeforeUnload(Boolean(tracked && stageOf(tracked.status)))

  const reused = startState?.search && startState.search.id === search?.id ? startState.reused : null

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <SearchForm
          initialQuery={initialQuery}
          error={startState?.error}
          starting={starting}
          running={running}
          // Once there are results, saving them is the next thing to do.
          quiet={search?.status === "completed"}
          onSearch={(data) => send(data, false)}
        />

        {search && (
          <div ref={outcome} tabIndex={-1} className="flex scroll-mt-4 flex-col gap-4 rounded-card outline-none">
            {reused === "recent" && (
              <Notice tone="progress" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <p className="min-w-0 flex-1 basis-64">
                  You ran this same search in the last 30 minutes, so here are those results. Nothing new was spent.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={starting}
                  disabled={running}
                  onClick={() => lastSent.current && send(lastSent.current, true)}
                >
                  Run it again (uses AI credit)
                </Button>
              </Notice>
            )}
            {reused === "active" && isActive(search.status) && (
              <Notice tone="attention">
                A search was already running, so a second one wasn&apos;t started. This is how it&apos;s getting on.
              </Notice>
            )}
            <SearchOutcome key={search.id} search={search} />
          </div>
        )}
      </div>

      <RecentSearches
        recent={recent}
        current={search?.id}
        onOpen={(opened) => {
          setViewed(opened)
          setShown((count) => count + 1)
        }}
        onDeleted={(id) => setViewed((now) => (id === null || now?.id === id ? null : now))}
      />
    </div>
  )
}
