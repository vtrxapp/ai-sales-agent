"use client"

import { useState } from "react"

import { MessageView } from "@/components/messages/message-view"
import { StatusChip } from "@/components/ui/badge"
import { Disclosure } from "@/components/ui/page"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { harareDateTime } from "@/lib/dates"
import { CHANNEL_LABELS, statusOf, VARIANT_LABELS } from "@/lib/labels"
import type { SendContext } from "@/lib/outreach/send-context"
import { splitVersions } from "@/lib/outreach/versions"
import type { Enums, Tables } from "@/lib/types/database.types"

export type DeskMessage = {
  draft: Tables<"outreach_drafts">
  send: SendContext
  attempt: Tables<"outreach_send_attempts"> | null
}

const CHOSEN: Enums<"outreach_draft_status">[] = ["SENDING", "READY_TO_SEND", "FAILED", "APPROVED", "SENT"]

/** The versions of a message, one at a time, with the earlier ones folded away. */
export function MessageDesk({
  businessId,
  businessName,
  messages,
  older = [],
  doNotContact,
}: {
  businessId: string
  businessName: string
  messages: DeskMessage[]
  /** Messages that only belong in the fold: replies to something they wrote before. */
  older?: DeskMessage[]
  doNotContact: boolean
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const byId = new Map([...messages, ...older].map((message) => [message.draft.id, message]))
  const { current, earlier: replaced } = splitVersions(messages.map((message) => message.draft))
  const earlier = [...replaced, ...older.map((message) => message.draft)]

  // Open on the version someone already chose; otherwise the recommended one.
  const chosen = CHOSEN.map((status) => current.find((draft) => draft.status === status)).find(Boolean)
  const shown = current.find((draft) => draft.id === picked) ?? chosen ?? current[0]
  if (!shown && earlier.length === 0) return null
  // By version, so a newly written one that takes its place starts closed.
  const editing = !!shown && shown.id === editingId

  const sentVersion = current.find((draft) => draft.status === "SENT" && draft.id !== shown?.id)
  const view = (draft: Tables<"outreach_drafts">, main: boolean) => {
    const message = byId.get(draft.id)!
    return (
      <MessageView
        key={draft.id}
        businessId={businessId}
        businessName={businessName}
        draft={draft}
        send={message.send}
        attempt={message.attempt}
        doNotContact={doNotContact}
        note={
          main && sentVersion ? `You already sent the ${VARIANT_LABELS[sentVersion.variant]} version.` : undefined
        }
        onEditing={main ? (on) => setEditingId(on ? draft.id : null) : undefined}
      />
    )
  }
  const ready = earlier.filter((draft) => draft.status === "READY_TO_SEND").length
  const failed = earlier.filter((draft) => draft.status === "FAILED").length
  const waiting = [ready && `${ready} ready to send`, failed && `${failed} not sent`].filter(Boolean).join(", ")

  return (
    <div className="flex flex-col gap-4">
      {shown && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {current.length > 1 && !editing ? (
              <SegmentedControl
                label="Version"
                options={current.map((draft) => ({ key: draft.id, label: VARIANT_LABELS[draft.variant] }))}
                value={shown.id}
                onChange={setPicked}
                className="w-full sm:w-auto"
              />
            ) : (
              <p className="text-body font-semibold">
                {editing ? "Editing the " : ""}
                {VARIANT_LABELS[shown.variant]} version
              </p>
            )}
            <p className="flex items-center gap-2 text-note text-quiet">
              {CHANNEL_LABELS[shown.channel]}
              <StatusChip status={statusOf("draft", shown.status)} />
            </p>
          </div>

          {view(shown, true)}
        </>
      )}

      {earlier.length > 0 && (
        <Disclosure title={`Earlier versions (${earlier.length})`} note={waiting || undefined}>
          <ul className="flex flex-col divide-y divide-hairline">
            {earlier.map((draft) => (
              <li key={draft.id} className="py-1">
                <Disclosure
                  title={`${VARIANT_LABELS[draft.variant]}, ${harareDateTime(draft.generated_at)}`}
                  note={`${CHANNEL_LABELS[draft.channel]}, ${statusOf("draft", draft.status).label.toLowerCase()}`}
                >
                  {view(draft, false)}
                </Disclosure>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </div>
  )
}
