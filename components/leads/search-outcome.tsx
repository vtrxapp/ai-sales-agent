"use client"

import { useEffect, useState } from "react"
import { Check, X } from "lucide-react"

import { SearchResults } from "@/components/leads/search-results"
import { useLeadSearch } from "@/components/leads/lead-search-runner"
import { StatusChip } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dots } from "@/components/ui/dots"
import { Disclosure, Fact, Notice } from "@/components/ui/page"
import { harareWhen } from "@/lib/dates"
import { plural, statusOf } from "@/lib/labels"
import { describeCriteria, outcomeOf, stageOf, type LeadSearchView } from "@/lib/lead-search/status"
import { cn } from "@/lib/utils"

/** One search: how it is getting on, what went wrong, or what it found. */
export function SearchOutcome({ search }: { search: LeadSearchView }) {
  const { search: tracked, error, working, stepSince, retry } = useLeadSearch()
  const isTracked = search.id === tracked?.id
  const stage = stageOf(search.status)
  const outcome = outcomeOf(search)
  const found = search.status === "completed" ? (search.candidates ?? []) : []

  return (
    <section aria-labelledby="outcome-title" className="flex flex-col gap-4">
      <div className={found.length > 0 ? "px-1 pt-2" : "rounded-card bg-card p-5 sm:p-6"}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-60">
            <h2 id="outcome-title" className={cn("font-semibold break-words", found.length > 0 ? "text-panel" : "text-heading")}>
              {found.length > 0 ? `${plural(found.length, "business", "businesses")} found` : describeCriteria(search.criteria)}
            </h2>
            <p className="mt-1 text-note text-quiet">
              {found.length > 0 && <span className="break-words">{describeCriteria(search.criteria)}. </span>}
              {harareWhen(search.createdAt)}. Asked for up to {search.criteria.count}.
            </p>
          </div>
          {found.length === 0 && <StatusChip status={statusOf("leadSearch", outcome)} />}
        </div>
        <p role="status" className="sr-only">
          {stage
            ? `Step ${stage.step} of 2. ${stage.label}.`
            : `${statusOf("leadSearch", outcome).label}. ${found.length ? `${plural(found.length, "business", "businesses")} found.` : ""}`}
        </p>

        {(stage || search.status === "failed") && <Steps search={search} since={search.stepStartedAt ?? (isTracked ? stepSince : null)} />}

        {stage && (
          <p className="mt-5 rounded-control bg-tint p-4 text-body">
            <span className="font-semibold">You can leave this page.</span> The search carries on while you use the rest
            of the app, and a note tells you when it&apos;s done. If you close the app, it finishes the step it&apos;s on
            and does the rest when you&apos;re back.
          </p>
        )}

        {isTracked && error && (
          <p role="status" className="mt-4 text-body text-quiet">
            {error}
          </p>
        )}

        {search.status === "failed" && <Failure search={search} onRetry={isTracked ? retry : null} working={working} />}

        {search.status === "no_results" && (
          <p className="mt-4 text-body">
            The search finished, but nothing matched
            {search.criteria.websiteRequired || search.criteria.contactRequired
              ? " what you described and the options you ticked"
              : " what you described"}
            . Try broader words, a wider area, or one of the examples.
          </p>
        )}

        {found.length === 0 && <TechnicalDetails search={search} />}
      </div>

      {found.length > 0 && <SearchResults search={search} candidates={found} />}
      {found.length > 0 && <TechnicalDetails search={search} />}
    </section>
  )
}

function Failure({
  search,
  onRetry,
  working,
}: {
  search: LeadSearchView
  /** null for an older search, which can only be run again from the start. */
  onRetry: (() => void) | null
  working: boolean
}) {
  const kept = search.failedStep === "extraction"
  return (
    <Notice tone="problem" className="mt-5">
      <p className="font-semibold">{search.errorMessage ?? "The search stopped before it finished."}</p>
      <p className="mt-2">
        {kept
          ? "What was found on the web in step 1 is saved."
          : "Nothing was saved from this search. Your other searches and prospects aren't affected."}
      </p>
      {!search.retryable ? (
        <p className="mt-2">Trying again won&apos;t help until that is put right.</p>
      ) : onRetry ? (
        <>
          <p className="mt-2">
            {kept
              ? "Trying again only repeats step 2. It uses AI credit again, but no new web searches."
              : "Trying again repeats step 1, the web search, and uses AI credit again."}{" "}
            It never happens by itself.
          </p>
          <Button type="button" variant="outline" className="mt-4" loading={working} onClick={onRetry}>
            {working ? "Trying again" : kept ? "Try step 2 again" : "Try step 1 again"}
          </Button>
        </>
      ) : (
        <p className="mt-2">This is an older search. To try again, search for it again at the top of the page.</p>
      )}
    </Notice>
  )
}

type StepState = "done" | "active" | "waiting" | "failed"

function stepStates({ status, failedStep }: LeadSearchView): [StepState, StepState] {
  if (status === "queued" || status === "researching") return ["active", "waiting"]
  if (status === "researched" || status === "extracting") return ["done", "active"]
  if (status === "failed") return failedStep === "extraction" ? ["done", "failed"] : ["failed", "waiting"]
  return ["done", "done"]
}

function Steps({ search, since }: { search: LeadSearchView; since: string | null }) {
  const [first, second] = stepStates(search)
  return (
    <ol className="mt-5 flex flex-col gap-4">
      <Step
        state={first}
        name="Search the web"
        what={
          first === "done"
            ? `Finished and saved${search.sourceCount ? `: ${plural(search.sourceCount, "page")} read` : ""}.`
            : first === "failed"
              ? "This step didn't finish."
              : "Looking for businesses like the ones you described, and reading the pages that mention them."
        }
        usually="20 to 45 seconds"
        startedAt={first === "active" ? since : null}
      />
      <Step
        state={second}
        name="Build your list"
        what={
          second === "failed"
            ? "This step didn't finish."
            : "Picking out each business, what it does and how to reach it."
        }
        usually="10 to 30 seconds"
        startedAt={second === "active" ? since : null}
      />
    </ol>
  )
}

const STEP_WORDS: Record<StepState, string> = {
  done: "Done",
  active: "Working on it",
  waiting: "Not started",
  failed: "Didn't finish",
}

function Step({
  state,
  name,
  what,
  usually,
  startedAt,
}: {
  state: StepState
  name: string
  what: string
  usually: string
  startedAt: string | null
}) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full",
          state === "active" && "bg-progress text-on-progress",
          state === "done" && "bg-done text-on-done",
          state === "failed" && "bg-problem text-on-problem",
          state === "waiting" && "bg-tint text-quiet"
        )}
      >
        {state === "active" && <Dots />}
        {state === "done" && <Check className="size-5" />}
        {state === "failed" && <X className="size-5" />}
        {state === "waiting" && <span className="size-2 rounded-full bg-current" />}
      </span>
      <div className="min-w-0 text-body">
        <p className={cn("font-semibold", state === "waiting" && "text-quiet")}>
          {name}
          <span className="sr-only">. {STEP_WORDS[state]}</span>
        </p>
        <p className="text-quiet">{what}</p>
        {state === "active" && <Running since={startedAt} usually={usually} />}
      </div>
    </li>
  )
}

function Running({ since, usually }: { since: string | null; usually: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const seconds = since ? Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000)) : null
  return (
    <p className="mt-0.5 text-note font-medium tabular-nums">
      {seconds === null ? "Starting" : `Running for ${plural(seconds, "second")}`}, usually {usually}
    </p>
  )
}

function TechnicalDetails({ search }: { search: LeadSearchView }) {
  const usage = search.usage
  const reported = usage.inputTokens + usage.outputTokens + usage.webSearchRequests + usage.webFetchRequests > 0
  return (
    <Disclosure title="Technical details">
      {reported ? (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Fact label="Web searches">{usage.webSearchRequests}</Fact>
          <Fact label="Pages read">{usage.webFetchRequests}</Fact>
          <Fact label="Tokens in">{usage.inputTokens.toLocaleString("en")}</Fact>
          <Fact label="Tokens out">{usage.outputTokens.toLocaleString("en")}</Fact>
        </dl>
      ) : (
        <p className="text-body text-quiet">No AI use has been reported for this search yet.</p>
      )}
      {search.interruptedCalls > 0 && (
        <p className="mt-3 text-note text-quiet">
          {plural(search.interruptedCalls, "AI request")} {search.interruptedCalls === 1 ? "was" : "were"} cut off before
          reporting what {search.interruptedCalls === 1 ? "it" : "they"} used. Any charge only shows on your AI
          provider&apos;s billing page.
        </p>
      )}
    </Disclosure>
  )
}
