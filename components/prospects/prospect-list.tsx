"use client"

import { useState } from "react"
import Link from "next/link"
import { Globe, Mail, MessageCircle, Phone, type LucideIcon } from "lucide-react"

import { BulkBar, type BulkJob } from "@/components/prospects/bulk-bar"
import { StatusChip } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { harareDate } from "@/lib/dates"
import { leadClassificationLabel, statusOf } from "@/lib/labels"
import { opportunityWords, outreachOf, websiteWords, type ProspectRow } from "@/lib/prospect-row"
import { cn } from "@/lib/utils"

// One list for every width. With enough room its parts line up in six columns
// under headings; without it they stack inside each row. It never slides
// sideways. The width that counts is the list's own, not the window's.
const COLUMNS =
  "@[60rem]:grid-cols-[1.75rem_minmax(0,1fr)_6.75rem_7.75rem_8rem_10rem_5.75rem] @[60rem]:gap-x-3"

export function ProspectList({ businesses, bulk }: { businesses: ProspectRow[]; bulk: BulkJob }) {
  const [selected, setSelected] = useState<Set<string>>(new Set())

  // The businesses change with every filter and stage, without this list
  // starting over: let go of any that are no longer shown, so what is counted
  // is always what the buttons would work on. Adjusted during render (React's
  // recommended pattern for this), not in an effect.
  const [previous, setPrevious] = useState(businesses)
  if (businesses !== previous) {
    setPrevious(businesses)
    const shown = new Set(businesses.map((business) => business.id))
    setSelected((now) => {
      const next = new Set([...now].filter((id) => shown.has(id)))
      return next.size === now.size ? now : next
    })
  }

  const toggle = (id: string) =>
    setSelected((now) => {
      const next = new Set(now)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const all = selected.size === businesses.length

  return (
    <div className="@container flex flex-col gap-3">
      <div className="rounded-card bg-card">
        <div
          className={cn(
            "grid grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-x-3 border-b border-hairline px-5 py-1 text-note text-quiet",
            COLUMNS
          )}
        >
          <label className="col-span-2 flex min-h-11 items-center gap-3 @[60rem]:col-span-1">
            <Checkbox
              checked={all ? true : selected.size > 0 ? "indeterminate" : false}
              onCheckedChange={() => setSelected(all ? new Set() : new Set(businesses.map((business) => business.id)))}
            />
            <span className="@[60rem]:sr-only">Select all {businesses.length}</span>
          </label>
          {/* The same words are in every row for screen readers. */}
          {["Business", "Lead score", "Stage", "Outreach", "How to reach them", "Researched"].map((heading) => (
            <span key={heading} aria-hidden="true" className="hidden @[60rem]:block">
              {heading}
            </span>
          ))}
        </div>
        <ul className="divide-y divide-hairline">
          {businesses.map((business) => (
            <Row
              key={business.id}
              business={business}
              selected={selected.has(business.id)}
              onToggle={() => toggle(business.id)}
            />
          ))}
        </ul>
      </div>
      {(selected.size > 0 || bulk.running || bulk.error) && (
        <BulkBar
          ids={[...selected]}
          bulk={bulk}
          onClear={() => {
            setSelected(new Set())
            bulk.clearError()
          }}
        />
      )}
    </div>
  )
}

function Row({ business, selected, onToggle }: { business: ProspectRow; selected: boolean; onToggle: () => void }) {
  const score = business.lead_score
  const outreach = outreachOf(business)
  return (
    <li
      className={cn(
        "relative grid grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-x-3 px-5 py-4 last:rounded-b-card hover:bg-paper @[60rem]:items-center @[60rem]:py-3",
        selected && "bg-tint/60",
        COLUMNS
      )}
    >
      <Checkbox
        checked={selected}
        onCheckedChange={onToggle}
        aria-label={`Select ${business.name}`}
        // Above the link that covers the row.
        className="z-10 mt-0.5 @[60rem]:mt-0"
      />
      <div className="min-w-0">
        <Link
          href={`/prospects/${business.id}`}
          className="text-row font-semibold break-words after:absolute after:inset-0 after:rounded-[inherit]"
        >
          {business.name}
        </Link>
        <p className="text-note text-quiet">
          {[business.industry, business.city ?? business.location].filter(Boolean).join(", ") || "No details yet"}
        </p>
        <p className="text-note text-quiet">
          {websiteWords(business)}
          <span aria-hidden="true"> · </span>
          <span className="sr-only">, </span>
          {opportunityWords(business)}
        </p>
      </div>

      <div className="col-start-2 mt-3 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-note @[60rem]:contents">
        <p className="@[60rem]:text-body">
          {score ? (
            <>
              <span className="text-quiet @[60rem]:sr-only">Lead score </span>
              <span className="font-semibold tabular-nums">{score.total_score}</span>
              <span className="@[60rem]:sr-only">, </span>
              <span className="text-quiet lowercase @[60rem]:block @[60rem]:text-xs @[60rem]:normal-case">
                {leadClassificationLabel(score.classification)}
              </span>
            </>
          ) : (
            <span className="text-quiet @[60rem]:text-note">Not scored</span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2 @[60rem]:contents">
          <p>
            <span className="sr-only">Stage: </span>
            <StatusChip status={statusOf("stage", business.pipeline_status)} />
          </p>
          <p>
            <span className={cn("text-quiet", outreach.status ? "sr-only" : "@[60rem]:sr-only")}>Outreach: </span>
            {outreach.status && <StatusChip status={outreach.status} />}
            {outreach.note && (
              <span
                className={cn(
                  "text-quiet",
                  outreach.status ? "ml-2 @[60rem]:mt-1 @[60rem]:ml-0 @[60rem]:block" : "lowercase @[60rem]:normal-case"
                )}
              >
                {outreach.note}
              </span>
            )}
          </p>
        </div>
        <Reach business={business} />
        <p className="text-quiet">
          {business.last_researched_at ? (
            <>
              <span className="@[60rem]:sr-only">Researched </span>
              {harareDate(business.last_researched_at)}
            </>
          ) : (
            <>
              <span className="@[60rem]:sr-only">Not researched</span>
              <span className="hidden @[60rem]:inline">Never</span>
            </>
          )}
        </p>
      </div>
    </li>
  )
}

function Reach({ business }: { business: ProspectRow }) {
  const ways: [LucideIcon, string, boolean][] = [
    [MessageCircle, "WhatsApp", business.whatsapp_status === "AVAILABLE"],
    [Mail, "Email", !!business.email],
    [Phone, "Phone", !!business.phone],
    [Globe, "Website", !!business.website],
  ]
  const known = ways.filter(([, , has]) => has)
  if (known.length === 0) return <p className="text-quiet">No way to reach them yet</p>
  return (
    <ul aria-label="How to reach them" className="flex flex-wrap gap-x-2.5 gap-y-1">
      {known.map(([Icon, label]) => (
        <li key={label} className="inline-flex items-center gap-1 text-xs">
          <Icon aria-hidden className="size-3.5 shrink-0 text-quiet" />
          {label}
        </li>
      ))}
    </ul>
  )
}
