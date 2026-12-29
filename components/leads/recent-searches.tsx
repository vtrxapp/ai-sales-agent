"use client"

import { useState, useTransition } from "react"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"

import { deleteLeadSearchesAction } from "@/app/actions/leads"
import { useLeadSearch } from "@/components/leads/lead-search-runner"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/dialog"
import { ErrorText, Section } from "@/components/ui/page"
import { harareWhen } from "@/lib/dates"
import { plural, statusOf } from "@/lib/labels"
import { describeCriteria, isActive, outcomeOf, type LeadSearchView } from "@/lib/lead-search/status"
import { cn } from "@/lib/utils"

function resultWords(search: LeadSearchView): string {
  if (search.status !== "completed") return statusOf("leadSearch", outcomeOf(search)).label
  const found = `${search.candidates?.length ?? 0} found`
  return search.savedCount ? `${found}, ${search.savedCount} saved` : found
}

/** Earlier searches. Opening one shows what it found; nothing is searched or paid for again. */
export function RecentSearches({
  recent,
  current,
  onOpen,
  onDeleted,
}: {
  recent: LeadSearchView[]
  /** The search on show. */
  current?: string
  onOpen: (search: LeadSearchView) => void
  /** Told which search went, or null when all of them did. */
  onDeleted: (id: string | null) => void
}) {
  const { forget } = useLeadSearch()
  // What the question is about. Kept while the box closes, so its words don't change.
  const [asking, setAsking] = useState<LeadSearchView | "all" | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  if (recent.length === 0) return null

  const ask = (target: LeadSearchView | "all") => {
    setAsking(target)
    setError(undefined)
    setOpen(true)
  }

  const remove = () =>
    startTransition(async () => {
      if (!asking) return
      const id = asking === "all" ? null : asking.id
      try {
        const result = await deleteLeadSearchesAction(id)
        if (result.error) return setError(result.error)
        forget(id)
        onDeleted(id)
        setOpen(false)
        toast.success(id ? "Search deleted" : "Recent searches deleted")
      } catch {
        setError("Couldn't delete that. Nothing was changed. Check your connection and try again.")
      }
    })

  return (
    <>
      <Section
        id="recent-searches"
        title="Recent searches"
        note="Open one to see its results again. Nothing is spent."
        action={
          recent.some((search) => !isActive(search.status)) && (
            <Button type="button" size="sm" variant="ghost" className="-mr-3" onClick={() => ask("all")}>
              Delete all
            </Button>
          )
        }
      >
        <ul className="-mx-3 -mb-2 flex flex-col">
          {recent.map((search) => {
            const name = describeCriteria(search.criteria)
            return (
              <li key={search.id} className="flex items-start gap-1">
                <button
                  type="button"
                  onClick={() => onOpen(search)}
                  aria-current={search.id === current ? "true" : undefined}
                  className={cn(
                    "min-h-11 min-w-0 flex-1 rounded-item px-3 py-2.5 text-left hover:bg-paper",
                    search.id === current && "bg-tint"
                  )}
                >
                  <span className="line-clamp-3 text-body font-semibold break-words">{name}</span>
                  <span className="mt-0.5 block text-note text-quiet">
                    {resultWords(search)}. {harareWhen(search.createdAt)}
                  </span>
                </button>
                {!isActive(search.status) && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete search: ${name}`}
                    onClick={() => ask(search)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </Section>

      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        busy={pending}
        title={asking === "all" ? "Delete all finished searches?" : "Delete this search?"}
        actions={
          <>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
              Keep {asking === "all" ? "them" : "it"}
            </Button>
            <Button type="button" variant="destructive" loading={pending} onClick={remove}>
              {pending ? "Deleting" : asking === "all" ? "Delete all" : "Delete search"}
            </Button>
          </>
        }
      >
        {asking && asking !== "all" && (
          <p className="font-semibold break-words text-ink">{describeCriteria(asking.criteria)}</p>
        )}
        <p className="mt-1">
          {asking === "all"
            ? "This includes older ones that aren't shown here. "
            : asking?.status === "completed"
              ? `Its list of ${plural(asking.candidates?.length ?? 0, "business", "businesses")} goes too. `
              : ""}
          Businesses you already saved stay in Prospects. This can&apos;t be undone.
        </p>
        <ErrorText className="mt-3">{error}</ErrorText>
      </ConfirmDialog>
    </>
  )
}
