"use client"

import { useMemo, type MouseEvent, type ReactNode } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Building2 } from "lucide-react"

import type { BusinessListItem } from "@/lib/services/business-service"
import { Constants } from "@/lib/types/database.types"
import { pipelineStatusLabel } from "@/lib/labels"
import { prospectHref, readProspectView, type ProspectView } from "@/lib/prospect-view"
import { cn } from "@/lib/utils"
import { EmptyState } from "@/components/dashboard/empty-state"
import { BoardView } from "@/components/prospects/board-view"
import { ProspectsTable } from "@/components/prospects/prospects-table"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"

// The page sends every business that matches the other filters, so choosing a
// stage or switching List/Board only changes the address and what is shown
// from that list. Nothing is loaded again.

function InstantLink({ href, active, className, children }: { href: string; active: boolean; className: string; children: ReactNode }) {
  const onClick = (event: MouseEvent) => {
    // Leave "open in a new tab" and similar to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (!active) window.history.pushState(null, "", href)
  }
  return (
    <a href={href} onClick={onClick} aria-current={active ? "true" : undefined} className={className}>
      {children}
    </a>
  )
}

export function ViewLink({ view, children }: { view: ProspectView; children: ReactNode }) {
  const params = useSearchParams()
  const active = readProspectView(params).view === view
  return (
    <InstantLink
      href={prospectHref(params, "view", view === "board" ? "board" : null)}
      active={active}
      className={cn(
        "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm",
        active ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </InstantLink>
  )
}

export function StatusChips() {
  const params = useSearchParams()
  const current = readProspectView(params).status
  return (
    <div className="flex flex-wrap gap-2">
      {[null, ...Constants.public.Enums.pipeline_status].map((status) => (
        <InstantLink
          key={status ?? "all"}
          href={prospectHref(params, "status", status)}
          active={current === status}
          className={cn(
            "rounded-full border border-border px-3 py-1.5 text-xs sm:py-1",
            current === status
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          {status ? pipelineStatusLabel(status) : "All statuses"}
        </InstantLink>
      ))}
    </div>
  )
}

/** Keeps the layout when the search form is submitted; it would otherwise go back to the list. */
export function ViewField() {
  return readProspectView(useSearchParams()).view === "board" ? <input type="hidden" name="view" value="board" /> : null
}

export function StatusField() {
  const { status } = readProspectView(useSearchParams())
  return (
    <Select key={status} name="status" defaultValue={status ?? ""}>
      <option value="">Any status</option>
      {Constants.public.Enums.pipeline_status.map((option) => (
        <option key={option} value={option}>
          {pipelineStatusLabel(option)}
        </option>
      ))}
    </Select>
  )
}

export function ClearFilters() {
  const { view, hasAnyFilter } = readProspectView(useSearchParams())
  if (!hasAnyFilter) return null
  return (
    <Button asChild size="sm" variant="ghost">
      <Link href={view === "board" ? "/prospects?view=board" : "/prospects"}>Clear all</Link>
    </Button>
  )
}

/** Shown after saving from Find leads, until a stage or layout is chosen. */
export function SavedNote() {
  const params = useSearchParams()
  const saved = params.get("saved")
  if (!saved) return null
  const duplicates = Number(params.get("duplicates"))
  return (
    <p className="rounded-container border border-border bg-card p-4 text-sm">
      Saved {saved} business{saved === "1" ? "" : "es"}
      {duplicates > 0 ? ` (${duplicates} matched an existing record and were updated instead of duplicated).` : "."}
    </p>
  )
}

export function ProspectResults({ businesses }: { businesses: BusinessListItem[] }) {
  const { status, view, hasAnyFilter } = readProspectView(useSearchParams())
  const shown = useMemo(
    () => (status ? businesses.filter((business) => business.pipeline_status === status) : businesses),
    [businesses, status]
  )

  if (shown.length > 0) return view === "board" ? <BoardView businesses={shown} /> : <ProspectsTable businesses={shown} />
  return (
    <EmptyState
      icon={Building2}
      title={hasAnyFilter ? "No prospects match these filters" : "No prospects yet"}
      description={
        hasAnyFilter ? "Try clearing or broadening your filters." : "Find leads to start building your prospect database."
      }
      action={
        hasAnyFilter ? undefined : (
          <Button asChild size="sm">
            <Link href="/leads">Find leads</Link>
          </Button>
        )
      }
    />
  )
}
