"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { SlidersHorizontal, X } from "lucide-react"

import { Avatar } from "@/components/ui/avatar"
import { StatusChip } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SidePanel } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Empty } from "@/components/ui/page"
import { FormRow } from "@/components/ui/panel-form"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Select } from "@/components/ui/select"
import { harareWhen } from "@/lib/dates"
import { CHANNEL_LABELS, pipelineStatusLabel, plural, statusOf } from "@/lib/labels"
import {
  activeReplyFilters,
  filterReplies,
  meaningOf,
  readReplyFilters,
  REPLY_FILTER_NAMES,
  repliesHref,
  replyFacts,
  type ReplyFilterName,
  type ReplyFilters,
  type ReplyRow,
} from "@/lib/replies"
import { Constants } from "@/lib/types/database.types"
import { cn } from "@/lib/utils"

const EVERYDAY = [
  { key: "WAITING_FOR_US", label: "Needs your reply" },
  { key: "WAITING_FOR_THEM", label: "Waiting for them" },
  { key: "ALL", label: "All" },
] as const

const show = (href: string) => window.history.pushState(null, "", href)

// Every conversation is here already, so switching and filtering only change
// the address and what is shown. Nothing is loaded again.
export function ReplyList({ rows }: { rows: ReplyRow[] }) {
  const params = useSearchParams()
  const filters = readReplyFilters(params)
  const shown = filterReplies(rows, filters)
  const chips = activeReplyFilters(filters)

  if (rows.length === 0) {
    return (
      <div className="rounded-card bg-card p-5 sm:p-6">
        <Empty hint="They appear here as soon as a business answers one of your messages.">No replies yet</Empty>
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl<string>
          label="Which conversations"
          onPage
          options={EVERYDAY}
          value={filters.status ?? "ALL"}
          onChange={(key) => show(repliesHref(params, { status: key === "ALL" ? null : key }))}
        />
        <ReplyFilterPanel rows={rows} filters={filters} count={chips.length} />
      </div>

      {chips.length > 0 && (
        <ul aria-label="Filters that are on" className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <li key={chip.name} className="min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => show(repliesHref(params, { [chip.name]: null }))}
                className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-tint px-4 py-2 text-left text-note font-medium hover:bg-ink/15 max-lg:bg-card"
              >
                <span className="sr-only">Remove filter: </span>
                <span className="min-w-0 break-words">{chip.label}</span>
                <X aria-hidden className="size-4 shrink-0" />
              </button>
            </li>
          ))}
          <li>
            <Button type="button" size="sm" variant="ghost" onClick={() => show("/responses")}>
              Clear all
            </Button>
          </li>
        </ul>
      )}

      {shown.length === 0 ? (
        <div className="rounded-card bg-card p-5 sm:p-6">
          {chips.length === 0 && filters.status === "WAITING_FOR_US" ? (
            <Empty hint="New answers appear here as they arrive.">You&apos;re up to date</Empty>
          ) : (
            <Empty hint="Choose All, or take some filters off.">No conversations match</Empty>
          )}
        </div>
      ) : (
        <>
          <p role="status" className="px-1 text-body text-quiet">
            {plural(shown.length, "conversation")}, newest first
          </p>
          <ul className="divide-y divide-hairline rounded-card bg-card">
            {shown.map((row) => (
              <Row key={row.id} row={row} />
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function Row({ row }: { row: ReplyRow }) {
  const isNew = row.unread > 0
  const meaning = meaningOf(row)
  return (
    <li>
      <Link href={`/responses/${row.id}`} className="flex gap-4 p-5 hover:bg-paper sm:px-6">
        <Avatar name={row.business} className="max-sm:hidden" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className={cn("min-w-0 text-row break-words", isNew ? "font-bold" : "font-semibold")}>
              {isNew && (
                <span className="mr-2 inline-flex items-center gap-1.5 align-baseline text-note font-semibold">
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
                  {row.unread} new
                </span>
              )}
              {row.business}
            </span>
            <span className="text-note text-quiet">{harareWhen(row.at)}</span>
          </span>
          <span className={cn("mt-1 line-clamp-2 text-body break-words", isNew ? "font-semibold" : "text-quiet")}>
            {row.text === null ? "They haven't written yet." : row.text || "A message without words."}
          </span>
          <span className="mt-2.5 flex flex-wrap items-center gap-2">
            <StatusChip status={statusOf("conversation", row.status)} />
            {meaning && <StatusChip status={meaning} />}
            {/* Analysing it again failed: the meaning above is from the time before. */}
            {row.intent && row.analysis === "FAILED" && <StatusChip status={statusOf("analysis", "FAILED")} />}
          </span>
          <span className="mt-2 block text-note text-quiet">
            {replyFacts(row)}.{row.next && row.status !== "DO_NOT_CONTACT" && ` Suggested: ${row.next.replace(/\.$/, "")}.`}
          </span>
        </span>
      </Link>
    </li>
  )
}

function ReplyFilterPanel({ rows, filters, count }: { rows: ReplyRow[]; filters: ReplyFilters; count: number }) {
  const params = useSearchParams()
  const [open, setOpen] = useState(false)
  // A new form every time it opens, so it always shows what is switched on now.
  const [visit, setVisit] = useState(0)
  // The one switched on stays in the list, even if no reply has it any more.
  const industries = useMemo(
    () => [...new Set([filters.industry, ...rows.map((row) => row.industry)].filter((value) => !!value))].sort() as string[],
    [rows, filters.industry]
  )

  const { conversation_status, outreach_channel, response_intent, pipeline_status } = Constants.public.Enums
  const fields: { name: ReplyFilterName; label: string; any: string; options: [string, string][] }[] = [
    {
      name: "status",
      label: "Where it stands",
      any: "Anywhere",
      options: conversation_status.map((value) => [value, statusOf("conversation", value).label]),
    },
    {
      name: "intent",
      label: "What they want",
      any: "Anything",
      options: response_intent.map((value) => [value, statusOf("intent", value).label]),
    },
    {
      name: "channel",
      label: "How they wrote",
      any: "WhatsApp or email",
      options: outreach_channel.map((value) => [value, CHANNEL_LABELS[value]]),
    },
    { name: "industry", label: "Industry", any: "Any industry", options: industries.map((value) => [value, value]) },
    {
      name: "crm_stage",
      label: "Stage of the business",
      any: "Any stage",
      options: pipeline_status.map((value) => [value, pipelineStatusLabel(value)]),
    },
  ]

  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-label={count ? `Filters, ${count} on` : "Filters"}
        onClick={() => {
          setVisit((now) => now + 1)
          setOpen(true)
        }}
      >
        <SlidersHorizontal aria-hidden />
        Filters
        {count > 0 && (
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-solid px-1.5 text-note text-on-solid tabular-nums">
            {count}
          </span>
        )}
      </Button>
      <SidePanel open={open} onClose={() => setOpen(false)} title="Filters">
        <form
          key={visit}
          className="flex flex-col gap-5 pt-2"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            show(repliesHref(params, Object.fromEntries(REPLY_FILTER_NAMES.map((name) => [name, String(data.get(name) ?? "")]))))
            setOpen(false)
          }}
        >
          {fields.map((field) => (
            <FormRow key={field.name}>
              <Label htmlFor={`reply-${field.name}`}>{field.label}</Label>
              <Select id={`reply-${field.name}`} name={field.name} defaultValue={filters[field.name] ?? ""}>
                <option value="">{field.any}</option>
                {field.options.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </FormRow>
          ))}
          <Button type="submit" size="lg">
            Show conversations
          </Button>
        </form>
      </SidePanel>
    </>
  )
}
