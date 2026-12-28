"use client"

import { useState, useTransition } from "react"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"

import { deleteLeadSearchesAction } from "@/app/actions/leads"
import { useLeadSearch } from "@/components/leads/lead-search-runner"
import { describeCriteria, isActive, outcomeOf, type LeadSearchOutcome, type LeadSearchView } from "@/lib/lead-search/status"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { harareDateTime } from "@/lib/dates"

const ALL = "all"

export function RecentSearches({
  recent,
  badges,
  onOpen,
  onDeleted,
}: {
  recent: LeadSearchView[]
  badges: Record<LeadSearchOutcome, { label: string; variant: React.ComponentProps<typeof Badge>["variant"] }>
  onOpen: (search: LeadSearchView) => void
  /** Told which search went, or null when all of them did. */
  onDeleted: (id: string | null) => void
}) {
  const { forget } = useLeadSearch()
  // The search id (or ALL) waiting for a second, confirming click.
  const [confirming, setConfirming] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const remove = (target: string) =>
    startTransition(async () => {
      const id = target === ALL ? null : target
      try {
        const result = await deleteLeadSearchesAction(id)
        if (result.error) {
          toast.error(result.error)
          return
        }
        forget(id)
        onDeleted(id)
        toast.success(id ? "Search deleted." : "Recent searches deleted.")
      } catch {
        toast.error("Couldn't delete that. Check your connection and try again.")
      } finally {
        setConfirming(null)
      }
    })

  const confirmButtons = (target: string, label: string) => (
    <span className="flex items-center gap-1">
      <Button type="button" size="sm" variant="destructive" loading={pending} onClick={() => remove(target)}>
        {label}
      </Button>
      <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(null)}>
        Cancel
      </Button>
    </span>
  )

  if (recent.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Recent searches</CardTitle>
          {recent.some((r) => !isActive(r.status)) &&
            (confirming === ALL ? (
              confirmButtons(ALL, "Delete all searches")
            ) : (
              <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(ALL)}>
                Delete all
              </Button>
            ))}
        </div>
        <CardDescription>
          Open one to review or save its businesses. Deleting a search doesn&apos;t remove businesses you already saved to
          Prospects.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border">
          {recent.map((r) => {
            const badge = badges[outcomeOf(r)]
            const name = describeCriteria(r.criteria)
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1 basis-40 truncate">{name}</span>
                <Badge variant={badge.variant}>{badge.label}</Badge>
                {r.status === "completed" && (
                  <span className="text-xs text-muted-foreground">{r.candidates?.length ?? 0} found</span>
                )}
                <span className="text-xs text-muted-foreground">{harareDateTime(r.createdAt)}</span>
                {confirming === r.id ? (
                  confirmButtons(r.id, "Delete")
                ) : (
                  <span className="flex items-center gap-1">
                    <Button type="button" size="sm" variant="ghost" onClick={() => onOpen(r)}>
                      Open
                    </Button>
                    {!isActive(r.status) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={pending}
                        aria-label={`Delete search: ${name}`}
                        title="Delete"
                        onClick={() => setConfirming(r.id)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    )}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
