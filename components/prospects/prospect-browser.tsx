"use client"

import { useEffect, useMemo, useRef, type MouseEvent, type ReactNode } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { X } from "lucide-react"

import { BoardView } from "@/components/prospects/board-view"
import { useBulkJob } from "@/components/prospects/bulk-bar"
import { ProspectList } from "@/components/prospects/prospect-list"
import { Button } from "@/components/ui/button"
import { Empty, Notice } from "@/components/ui/page"
import { pipelineStatusLabel, plural } from "@/lib/labels"
import { activeFilters, describeList } from "@/lib/prospect-filters"
import type { ProspectRow } from "@/lib/prospect-row"
import { clearedHref, prospectHref, readProspectView } from "@/lib/prospect-view"
import { Constants, type Enums } from "@/lib/types/database.types"
import { cn } from "@/lib/utils"

const STAGES = Constants.public.Enums.pipeline_status

// The page sends every business that matches the other filters, so choosing a
// stage or switching List/Board only changes the address and what is shown
// from that list. Nothing is loaded again.
export function ProspectBrowser({ businesses }: { businesses: ProspectRow[] }) {
  const params = useSearchParams()
  const bulk = useBulkJob()
  const { status, view, hasAnyFilter } = readProspectView(params)
  const board = view === "board"
  const shown = useMemo(
    () => (status ? businesses.filter((business) => business.pipeline_status === status) : businesses),
    [businesses, status]
  )
  // A phone shows one stage of the board at a time: the chosen one, or else
  // the first with anyone in it.
  const phoneStage =
    status ?? STAGES.find((stage) => businesses.some((business) => business.pipeline_status === stage)) ?? STAGES[0]

  return (
    <>
      <SavedNote />
      <StageChips businesses={businesses} current={status} phoneBoardStage={board && !status ? phoneStage : null} />
      <FilterChips />

      {shown.length > 0 && (
        <p role="status" className="px-1 text-body text-quiet">
          <span className={cn(board && !status && "max-md:hidden")}>{describeList(shown.length, params)}</span>
          {board && !status && (
            <span className="md:hidden">
              {describeList(shown.filter((business) => business.pipeline_status === phoneStage).length, params, phoneStage)}
            </span>
          )}
        </p>
      )}

      {shown.length > 0 || (board && businesses.length > 0) ? (
        board ? (
          <BoardView businesses={shown} only={status} phoneStage={phoneStage} />
        ) : (
          <ProspectList businesses={shown} bulk={bulk} />
        )
      ) : (
        <div className="rounded-card bg-card p-5 sm:p-6">
          {hasAnyFilter ? (
            <>
              <Empty hint="Try a different stage, or take some filters off.">No businesses match</Empty>
              <Button asChild variant="outline" className="mt-4">
                <Link href={clearedHref(params)}>Show all businesses</Link>
              </Button>
            </>
          ) : (
            <>
              <Empty hint="Find some with a search, or add one you already know. Saving them never contacts anyone.">
                No prospects yet
              </Empty>
              <Button asChild className="mt-4">
                <Link href="/leads">Find leads</Link>
              </Button>
            </>
          )}
        </div>
      )}
    </>
  )
}

/** Shown after saving from Find leads, until a stage or layout is chosen. */
function SavedNote() {
  const params = useSearchParams()
  const saved = Number(params.get("saved"))
  if (!Number.isInteger(saved) || saved < 1) return null
  const known = Math.min(saved, Number(params.get("duplicates")) || 0)
  return (
    <Notice tone="done">
      Saved {plural(saved, "business", "businesses")}.
      {known > 0 &&
        ` ${known === saved ? (saved === 1 ? "It was" : "They were") : `${known} of them ${known === 1 ? "was" : "were"}`} already in your list and ${known === 1 ? "was" : "were"} updated, not added twice.`}
    </Notice>
  )
}

function InstantLink({
  href,
  active,
  onShow,
  className,
  children,
}: {
  href: string
  active: boolean
  onShow?: boolean
  className: string
  children: ReactNode
}) {
  const onClick = (event: MouseEvent) => {
    // Leave "open in a new tab" and similar to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (!active) window.history.pushState(null, "", href)
  }
  return (
    <a href={href} onClick={onClick} aria-current={active ? "true" : undefined} data-on-show={onShow || undefined} className={className}>
      {children}
    </a>
  )
}

function StageChips({
  businesses,
  current,
  phoneBoardStage,
}: {
  businesses: ProspectRow[]
  current: Enums<"pipeline_status"> | null
  /** On a phone's board with no stage chosen: the stage on show. */
  phoneBoardStage: Enums<"pipeline_status"> | null
}) {
  const params = useSearchParams()
  const strip = useRef<HTMLUListElement>(null)
  // On a phone the chips are one row that slides; keep the chosen one in it.
  useEffect(() => {
    const list = strip.current
    // "All" is hidden on a phone's board, where the stage on show stands in for it.
    const chosen = [...(list?.querySelectorAll<HTMLElement>("[data-on-show], [aria-current]") ?? [])].find(
      (chip) => chip.offsetWidth > 0
    )
    if (list && chosen) list.scrollLeft = chosen.offsetLeft - (list.clientWidth - chosen.offsetWidth) / 2
  }, [current, phoneBoardStage])

  const counts = useMemo(() => {
    const result: Partial<Record<Enums<"pipeline_status">, number>> = {}
    for (const { pipeline_status } of businesses) result[pipeline_status] = (result[pipeline_status] ?? 0) + 1
    return result
  }, [businesses])

  return (
    <nav aria-label="Stage" className="-mx-4 sm:mx-0">
      <ul
        ref={strip}
        className="relative flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {[null, ...STAGES].map((stage) => {
          const active = current === stage
          const phoneOnly = phoneBoardStage !== null && phoneBoardStage === stage
          return (
            // A phone's board always shows one stage, so "All" has no place there.
            <li key={stage ?? "all"} className={cn("shrink-0", phoneBoardStage && !stage && "max-md:hidden")}>
              <InstantLink
                onShow={phoneOnly}
                href={prospectHref(params, "status", stage)}
                active={active}
                className={cn(
                  "press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-note font-semibold",
                  active ? "bg-solid text-on-solid" : "bg-card hover:bg-tint",
                  phoneOnly && "max-md:bg-solid max-md:text-on-solid"
                )}
              >
                {stage ? pipelineStatusLabel(stage) : "All"}
                <span className="font-normal tabular-nums">{stage ? (counts[stage] ?? 0) : businesses.length}</span>
              </InstantLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** What is switched on, each with its own way off. */
function FilterChips() {
  const params = useSearchParams()
  const q = params.get("q")?.trim()
  const chips = [...(q ? [{ name: "q", label: `Search: ${q}` }] : []), ...activeFilters(params)]
  if (chips.length === 0) return null
  return (
    <ul aria-label="Filters that are on" className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <li key={chip.name} className="min-w-0 max-w-full">
          <Link
            href={prospectHref(params, chip.name, null)}
            className="press inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-tint px-4 py-2 text-note font-medium hover:bg-ink/15 max-lg:bg-card"
          >
            <span className="sr-only">Remove filter: </span>
            <span className="min-w-0 break-words">{chip.label}</span>
            <X aria-hidden className="size-4 shrink-0" />
          </Link>
        </li>
      ))}
      <li>
        <Button asChild size="sm" variant="ghost">
          <Link href={clearedHref(params)}>Clear all</Link>
        </Button>
      </li>
    </ul>
  )
}
