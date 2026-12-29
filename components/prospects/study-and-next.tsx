"use client"

import { useActionState } from "react"
import Link from "next/link"
import { Check } from "lucide-react"

import { auditWebsiteAction, researchBusinessAction, scoreBusinessAction } from "@/app/actions/businesses"
import { StatusControl } from "@/components/prospects/status-control"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/page"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import type { NextStep, StudyKind } from "@/lib/next-step"
import type { Enums } from "@/lib/types/database.types"

export type StudyItem = {
  /** When it was last done, ready to read; null when it never was. */
  when: string | null
  /** What came out of it, or why it can wait. */
  result?: string
}

const NAMES: Record<StudyKind, { name: string; button: string; busy: string }> = {
  research: { name: "Research", button: "Research", busy: "Researching" },
  website: { name: "Website check", button: "Check website", busy: "Checking website" },
  score: { name: "Score", button: "Score", busy: "Scoring" },
}

// The accent card says what to do now; the quiet card beside it keeps all
// three paid steps in reach. They share one set of actions, so a step started
// in one card shows as running in the other and can't be paid for twice.
export function StudyAndNext({
  businessId,
  stage,
  next,
  study,
}: {
  businessId: string
  stage: Enums<"pipeline_status">
  next: NextStep
  study: Record<StudyKind, StudyItem>
}) {
  const [researchState, researchAction, researching] = useActionState(researchBusinessAction, null)
  const [websiteState, websiteAction, checking] = useActionState(auditWebsiteAction, null)
  const [scoreState, scoreAction, scoring] = useActionState(scoreBusinessAction, null)
  useActionFeedback(researchState)
  useActionFeedback(websiteState)
  useActionFeedback(scoreState)

  const steps = {
    research: { action: researchAction, pending: researching, error: researchState?.error },
    website: { action: websiteAction, pending: checking, error: websiteState?.error },
    score: { action: scoreAction, pending: scoring, error: scoreState?.error },
  }
  const kinds: StudyKind[] = ["research", "website", "score"]
  const run = next.run && steps[next.run]

  return (
    <div className="grid gap-3 lg:grid-cols-5">
      <section
        aria-labelledby="next-step"
        className={
          next.quiet
            ? "rounded-hero bg-card p-5 sm:p-6 lg:col-span-3"
            : "on-accent flex flex-col rounded-hero bg-accent p-5 text-on-accent sm:p-6 lg:col-span-3"
        }
      >
        <p className={next.quiet ? "text-note text-quiet" : "text-note font-semibold text-on-accent/80"}>Next step</p>
        <h2 id="next-step" className="mt-1 text-panel font-semibold sm:text-hero">
          {next.title}
        </h2>
        <p className={next.quiet ? "mt-2 max-w-xl text-body text-quiet" : "mt-2 max-w-xl text-body"}>{next.reason}</p>
        {!next.quiet && (
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5">
            {next.run && run && (
              <>
                <form action={run.action} className="max-sm:w-full">
                  <input type="hidden" name="business_id" value={businessId} />
                  <Button type="submit" variant="ink" size="lg" loading={run.pending} className="max-sm:w-full">
                    {run.pending ? NAMES[next.run].busy : NAMES[next.run].button}
                  </Button>
                </form>
                <p className="text-note">Uses AI credit. Takes up to a minute.</p>
                <ErrorText className="w-full text-on-accent">{run.error}</ErrorText>
              </>
            )}
            {next.go && (
              <Button asChild variant="ink" size="lg" className="max-sm:w-full">
                <Link href={next.go.href}>{next.go.label}</Link>
              </Button>
            )}
            {next.stage && <StatusControl businessId={businessId} currentStatus={stage} onAccent />}
          </div>
        )}
      </section>

      <section aria-labelledby="study" className="rounded-card bg-card p-5 sm:p-6 lg:col-span-2">
        <h2 id="study" className="text-heading font-semibold">
          Study this business
        </h2>
        <p className="mt-1 text-note text-quiet">Each one uses AI credit and takes up to a minute.</p>
        <ul className="mt-2">
          {kinds.map((kind) => {
            const { when, result } = study[kind]
            const step = steps[kind]
            return (
              <li key={kind} className="py-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-body font-semibold">
                      {NAMES[kind].name}
                      {when && <Check aria-hidden className="size-4 text-positive" />}
                    </p>
                    <p className="text-note text-quiet">
                      {when ? `Done ${when}` : "Not done yet"}
                      {result && `. ${result}`}
                    </p>
                  </div>
                  <form action={step.action} className="shrink-0">
                    <input type="hidden" name="business_id" value={businessId} />
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      loading={step.pending}
                      aria-label={when ? `${NAMES[kind].button} again` : NAMES[kind].button}
                    >
                      {step.pending ? NAMES[kind].busy : when ? "Do again" : NAMES[kind].button}
                    </Button>
                  </form>
                </div>
                {next.run !== kind && <ErrorText className="mt-1">{step.error}</ErrorText>}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
