"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { StatusChip } from "@/components/ui/badge"
import { Disclosure, Empty } from "@/components/ui/page"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { harareWhen } from "@/lib/dates"
import { CHANNEL_LABELS, plural, statusOf } from "@/lib/labels"
import type { Enums } from "@/lib/types/database.types"

export type SendRow = {
  id: string
  businessId: string
  business: string
  channel: Enums<"outreach_channel">
  recipient: string
  status: Enums<"send_attempt_status">
  at: string
  error: string | null
  provider: string
  providerMessageId: string | null
}

const KEYS = ["all", "sent", "failed"] as const
type Key = (typeof KEYS)[number]

// Everything is here already, so switching only changes the address and what
// is shown.
export function SendHistory({ rows, limit }: { rows: SendRow[]; limit: number }) {
  const wanted = useSearchParams().get("show")
  const show: Key = KEYS.find((key) => key === wanted) ?? "all"
  const count = (status: SendRow["status"]) => rows.filter((row) => row.status === status).length
  const shown = rows.filter((row) => show === "all" || row.status === (show === "sent" ? "SENT" : "FAILED"))

  if (rows.length === 0) {
    return (
      <Empty hint="Open a prospect, approve a message and choose Send. It is then listed here.">
        Nothing has been sent yet
      </Empty>
    )
  }

  return (
    <>
      <SegmentedControl<Key>
        label="Which messages"
        className="w-fit max-w-full"
        options={[
          { key: "all", label: "All" },
          { key: "sent", label: `Sent ${count("SENT")}` },
          { key: "failed", label: `Failed ${count("FAILED")}` },
        ]}
        value={show}
        onChange={(key) => window.history.pushState(null, "", key === "all" ? "/outreach" : `/outreach?show=${key}`)}
      />
      <p role="status" className="mt-3 text-note text-quiet">
        {plural(shown.length, "message")}, newest first
        {rows.length >= limit && `. Only the latest ${limit} are listed here.`}
      </p>
      {shown.length === 0 ? (
        <div className="mt-3">
          <Empty>{show === "failed" ? "No message has failed" : "No message has been sent yet"}</Empty>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-hairline">
          {shown.map((row) => (
            <li key={row.id} className="py-4 last:pb-0">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link
                    href={`/prospects/${row.businessId}?tab=outreach`}
                    className="-my-2 inline-block py-2 text-row font-semibold break-words text-link hover:text-link-hover"
                  >
                    {row.business}
                  </Link>
                  <p className="text-body break-words">
                    {CHANNEL_LABELS[row.channel]} to {row.recipient}
                  </p>
                  <p className="text-note text-quiet">{harareWhen(row.at)}</p>
                </div>
                <StatusChip status={statusOf("sendAttempt", row.status)} />
              </div>
              {row.status === "FAILED" && (
                <p className="mt-2 text-body">{row.error ?? "It didn't go out. No reason was given."}</p>
              )}
              <Disclosure title="Technical details">
                <p className="text-note break-words text-quiet">
                  Sent through {row.provider}.{" "}
                  {row.providerMessageId ? (
                    <>
                      Message ID <span className="font-mono break-all">{row.providerMessageId}</span>
                    </>
                  ) : (
                    "No message ID."
                  )}
                </p>
              </Disclosure>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
