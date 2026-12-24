"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { Check, Loader2, Search } from "lucide-react"

import { saveLeadsAction, startLeadSearchAction } from "@/app/actions/leads"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { LEAD_SEARCH_EXAMPLES } from "@/lib/lead-search-examples"
import {
  describeCriteria,
  isActive,
  outcomeOf,
  stageOf,
  type LeadSearchOutcome,
  type LeadSearchView,
} from "@/lib/lead-search/status"
import { MAX_DISCOVERY_COUNT } from "@/lib/validations/business"
import { useLeadSearch } from "@/components/leads/lead-search-runner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return now
}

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

const OUTCOME_BADGE: Record<
  LeadSearchOutcome,
  { label: string; variant: "default" | "secondary" | "destructive" | "warning" | "outline" }
> = {
  running: { label: "Running", variant: "secondary" },
  success: { label: "Finished", variant: "default" },
  no_results: { label: "No results", variant: "outline" },
  partial: { label: "Partly finished", variant: "warning" },
  failed: { label: "Didn't finish", variant: "destructive" },
}

function UsageLine({ search }: { search: LeadSearchView }) {
  const u = search.usage
  const anyUsage = u.inputTokens + u.outputTokens + u.webSearchRequests + u.webFetchRequests > 0
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`
  return (
    <p className="text-xs text-muted-foreground">
      {anyUsage
        ? `AI usage reported for this search: ${plural(u.webSearchRequests, "web search")}, ${plural(u.webFetchRequests, "page read")}, ${u.inputTokens.toLocaleString()} input and ${u.outputTokens.toLocaleString()} output tokens.`
        : "No AI usage has been reported for this search yet."}
      {search.interruptedCalls > 0 &&
        ` ${plural(search.interruptedCalls, "AI call")} ${search.interruptedCalls === 1 ? "was" : "were"} cut off before reporting usage - any charge only shows in your AI provider's billing page.`}
    </p>
  )
}

type StepState = "done" | "active" | "pending" | "failed"

function StepRow({ state, label, detail }: { state: StepState; label: string; detail?: string }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border">
        {state === "done" && <Check className="size-3.5 text-primary" aria-hidden="true" />}
        {state === "active" && <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />}
        {state === "failed" && <span className="size-2 rounded-full bg-destructive" aria-hidden="true" />}
      </span>
      <span>
        <span className={state === "pending" ? "text-muted-foreground" : "font-medium"}>{label}</span>
        {detail && <span className="block text-xs text-muted-foreground">{detail}</span>}
      </span>
    </li>
  )
}

function SearchProgress({ search, now }: { search: LeadSearchView; now: number }) {
  const elapsed = search.stepStartedAt
    ? Math.max(0, Math.floor((now - new Date(search.stepStartedAt).getTime()) / 1000))
    : null
  const researchState: StepState =
    search.status === "queued"
      ? "pending"
      : search.status === "researching"
        ? "active"
        : search.status === "failed" && search.failedStep === "research"
          ? "failed"
          : "done"
  const extractState: StepState =
    search.status === "extracting"
      ? "active"
      : search.status === "failed" && search.failedStep === "extraction"
        ? "failed"
        : search.status === "completed" || search.status === "no_results"
          ? "done"
          : "pending"
  return (
    <ol className="flex flex-col gap-2">
      <StepRow
        state={researchState}
        label="Step 1 of 2: Search the web"
        detail={
          researchState === "active" && elapsed !== null
            ? `Running for ${elapsed}s - usually 20-45 seconds`
            : researchState === "done"
              ? `Saved${search.sourceCount ? ` - ${search.sourceCount} source page${search.sourceCount === 1 ? "" : "s"} found` : ""}`
              : undefined
        }
      />
      <StepRow
        state={extractState}
        label="Step 2 of 2: Build your list of businesses"
        detail={extractState === "active" && elapsed !== null ? `Running for ${elapsed}s - usually 10-30 seconds` : undefined}
      />
    </ol>
  )
}

export function LeadsWorkspace({ initialQuery, recent }: { initialQuery?: string; recent: LeadSearchView[] }) {
  const { search: tracked, error: runnerError, working, track, retry, acknowledge } = useLeadSearch()
  const [startState, startAction, startPending] = useActionState(startLeadSearchAction, null)
  const [saveState, saveAction, savePending] = useActionState(saveLeadsAction, null)
  useActionFeedback(saveState)

  // A recent search the user opened. Tied to the submission it was opened
  // after, so starting a new search switches the view back automatically.
  const [viewed, setViewed] = useState<{ search: LeadSearchView; after: number | undefined } | null>(null)
  const [forceFresh, setForceFresh] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [searchQuery, setSearchQuery] = useState(initialQuery ?? "")

  // Hand each newly started (or reused) search to the runner.
  const lastNonce = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!startState?.nonce || startState.nonce === lastNonce.current) return
    lastNonce.current = startState.nonce
    if (startState.search) track(startState.search)
  }, [startState, track])

  // Being on this page counts as having seen a finished search.
  useEffect(() => {
    acknowledge()
  }, [acknowledge, tracked?.status])

  const viewedSearch = viewed && viewed.after === startState?.nonce ? viewed.search : null
  const search = viewedSearch && viewedSearch.id !== tracked?.id ? viewedSearch : tracked
  const active = Boolean(tracked && isActive(tracked.status))
  const now = useNow(Boolean(search && stageOf(search.status)))
  useWarnBeforeUnload(Boolean(tracked && stageOf(tracked.status)))

  const lastInput = startState?.input
  const hasAdvancedInput = Boolean(
    lastInput &&
      (lastInput.industry ||
        lastInput.location ||
        lastInput.business_type ||
        lastInput.website_required ||
        lastInput.contact_required ||
        (lastInput.count && lastInput.count !== "5"))
  )

  const fillExample = (text: string) => {
    setSearchQuery(text)
    searchInputRef.current?.focus()
  }

  const outcome = search ? outcomeOf(search) : null
  const showReusedNotice = startState?.reused === "recent" && search?.id === startState.search?.id
  const showActiveNotice = startState?.reused === "active" && search?.id === startState.search?.id

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Find leads</CardTitle>
          <CardDescription>
            Describe who you&apos;re looking for in plain language. Powered by Claude&apos;s web search -
            not a paid business-data provider.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={startAction} className="flex flex-col gap-4">
            <input type="hidden" name="force" value={forceFresh ? "1" : "0"} />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                ref={searchInputRef}
                name="search_query"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Describe the businesses you're looking for"
                placeholder="e.g. Find gyms in Harare that don't have a website"
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={startPending || active}
                className="shrink-0 gap-1.5"
                onClick={() => setForceFresh(false)}
              >
                <Search className="size-4" />
                {startPending ? "Starting..." : active ? "Search running..." : "Find leads"}
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {LEAD_SEARCH_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => fillExample(example)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {example}
                </button>
              ))}
            </div>

            <p className="text-xs text-muted-foreground">
              Each search uses paid AI: a handful of web searches and page reads, then one step to build the list.
              It runs in two steps of under a minute each and keeps going while you use other pages. Results are
              saved as each step finishes. If you repeat a search from the last 30 minutes, you&apos;re shown those
              results instead of paying again.
            </p>

            {/* Re-mounted after each submission so it shows what was last submitted
                (React clears uncontrolled form fields after an action runs). */}
            <details
              key={JSON.stringify(lastInput ?? null)}
              open={hasAdvancedInput || undefined}
              className="group rounded-md border border-border p-3"
            >
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground group-open:text-foreground">
                More options
              </summary>
              <div className="mt-3 flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="industry">Industry</Label>
                    <Input id="industry" name="industry" placeholder="e.g. Gyms" defaultValue={lastInput?.industry} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      name="location"
                      placeholder="e.g. Harare, Zimbabwe"
                      defaultValue={lastInput?.location}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="business_type">Business type</Label>
                    <Input
                      id="business_type"
                      name="business_type"
                      placeholder="e.g. Boutique fitness studio"
                      defaultValue={lastInput?.business_type}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="count">Number to find (max {MAX_DISCOVERY_COUNT})</Label>
                    {/* No `required` - a hidden-by-<details> invalid field would block native
                        constraint validation with no visible error. The server validates
                        count via discoveryCriteriaSchema and surfaces a clear error instead. */}
                    <Input
                      id="count"
                      name="count"
                      type="number"
                      min={1}
                      max={MAX_DISCOVERY_COUNT}
                      defaultValue={lastInput?.count || 5}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox name="website_required" defaultChecked={lastInput?.website_required} />
                    Website required
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox name="contact_required" defaultChecked={lastInput?.contact_required} />
                    Contact information required
                  </label>
                </div>
              </div>
            </details>

            {startState?.error && (
              <p className="text-sm text-destructive" role="alert">
                {startState.error}
              </p>
            )}

            {showReusedNotice && (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/50 p-3 text-sm">
                <span>You ran this exact search recently, so its results are shown below - no new AI credits were used.</span>
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={startPending || active}
                  onClick={() => setForceFresh(true)}
                >
                  Run it again anyway
                </Button>
              </div>
            )}
            {showActiveNotice && (
              <p className="rounded-md border border-border bg-muted/50 p-3 text-sm">
                A search is already running, so a second one wasn&apos;t started. Its progress is shown below.
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {search && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">{describeCriteria(search.criteria)}</CardTitle>
              {outcome && <Badge variant={OUTCOME_BADGE[outcome].variant}>{OUTCOME_BADGE[outcome].label}</Badge>}
            </div>
            <CardDescription>
              Started {new Date(search.createdAt).toLocaleString()} - up to {search.criteria.count} businesses
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <SearchProgress search={search} now={now} />

            {stageOf(search.status) && (
              <p className="text-xs text-muted-foreground">
                You can keep using other pages - the search continues and you&apos;ll see a note when it&apos;s done.
                Closing this tab pauses it after the current step; it carries on next time you open the app.
              </p>
            )}

            {runnerError && search.id === tracked?.id && <p className="text-sm text-muted-foreground">{runnerError}</p>}

            {search.status === "failed" && (
              <div className="flex flex-col gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3" role="alert">
                <p className="text-sm text-destructive">{search.errorMessage}</p>
                {search.failedStep === "extraction" && (
                  <p className="text-xs text-muted-foreground">
                    Your web research from step 1 is saved. Retrying only repeats step 2, which uses no web searches.
                  </p>
                )}
                {search.retryable && search.id === tracked?.id && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={retry} disabled={working}>
                      {search.failedStep === "extraction" ? "Retry step 2" : "Retry step 1"}
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Retrying makes a new paid AI call. Nothing is retried automatically.
                    </span>
                  </div>
                )}
                {!search.retryable && (
                  <p className="text-xs text-muted-foreground">Retrying won&apos;t fix this - see the message above.</p>
                )}
              </div>
            )}

            {search.status === "no_results" && (
              <p className="text-sm text-muted-foreground">
                The search finished but found no businesses matching that description (or none passed the
                website/contact filters). Try broader wording, a wider area, or one of the examples above.
              </p>
            )}

            {search.status === "completed" && search.candidates && search.candidates.length > 0 && (
              <form action={saveAction} className="flex flex-col gap-4">
                <input type="hidden" name="search_id" value={search.id} />
                <p className="text-sm font-medium">
                  {search.candidates.length} business{search.candidates.length === 1 ? "" : "es"} found - review before
                  saving
                  {search.savedCount !== null && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      (you saved {search.savedCount} from this search already)
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  These results are kept, so you can come back to them later. Uncheck any that don&apos;t belong.
                </p>
                <ul className="flex flex-col divide-y divide-border">
                  {search.candidates.map((candidate, index) => (
                    <li key={index} className="flex items-start gap-3 py-3">
                      <Checkbox
                        name="selected"
                        value={String(index)}
                        defaultChecked
                        className="mt-1"
                        aria-label={`Save ${candidate.name}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{candidate.name}</p>
                          {candidate.confidence < 0.5 && <Badge variant="warning">Low confidence</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {[candidate.industry, candidate.location].filter(Boolean).join(" - ") ||
                            "No industry/location found"}
                        </p>
                        {candidate.description && <p className="mt-1 text-sm">{candidate.description}</p>}
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {candidate.website && <span>{candidate.website}</span>}
                          {candidate.phone && <span>{candidate.phone}</span>}
                          {candidate.email && <span>{candidate.email}</span>}
                          {candidate.source_url && (
                            <a
                              href={candidate.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              Source
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                {saveState?.error && <p className="text-sm text-destructive">{saveState.error}</p>}
                <div>
                  <Button type="submit" disabled={savePending}>
                    {savePending ? "Saving..." : "Save selected to Prospects"}
                  </Button>
                </div>
              </form>
            )}

            <UsageLine search={search} />
          </CardContent>
        </Card>
      )}

      {recent.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent searches</CardTitle>
            <CardDescription>Results are kept - open one to review or save its businesses.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y divide-border">
              {recent.map((r) => {
                const o = outcomeOf(r)
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{describeCriteria(r.criteria)}</span>
                    <Badge variant={OUTCOME_BADGE[o].variant}>{OUTCOME_BADGE[o].label}</Badge>
                    {r.status === "completed" && (
                      <span className="text-xs text-muted-foreground">{r.candidates?.length ?? 0} found</span>
                    )}
                    <span className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</span>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setViewed({ search: r, after: startState?.nonce })}>
                      Open
                    </Button>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
