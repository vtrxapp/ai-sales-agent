"use client"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/dialog"
import { Fact } from "@/components/ui/page"
import { CHANNEL_LABELS } from "@/lib/labels"
import type { SendContext } from "@/lib/outreach/send-context"
import { toWhatsAppTemplateText } from "@/lib/outreach/whatsapp-text"
import type { Tables } from "@/lib/types/database.types"

/**
 * The last look before a message goes out, for sending and for trying again:
 * who gets it, how, from whom, and exactly what it says.
 */
export function ConfirmSend({
  open,
  onClose,
  businessId,
  businessName,
  draft,
  send,
  action,
  pending,
}: {
  open: boolean
  onClose: () => void
  businessId: string
  businessName: string
  draft: Tables<"outreach_drafts">
  send: SendContext
  action: (formData: FormData) => void
  pending: boolean
}) {
  const whatsapp = draft.channel === "WHATSAPP"
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      busy={pending}
      wide
      title={`Send this to ${businessName}?`}
      actions={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <form action={action} className="contents">
            <input type="hidden" name="draft_id" value={draft.id} />
            <input type="hidden" name="business_id" value={businessId} />
            <Button type="submit" loading={pending}>
              {pending ? "Sending" : "Send now"}
            </Button>
          </form>
        </>
      }
    >
      <dl className="grid gap-3 text-ink sm:grid-cols-2">
        <Fact label="To">
          {send.name && <span className="block font-semibold">{send.name}</span>}
          {send.address}
        </Fact>
        <Fact label="Channel">{CHANNEL_LABELS[draft.channel]}</Fact>
        <Fact label="From" className="sm:col-span-2">
          {whatsapp ? (
            <>
              Your WhatsApp Business number <span className="font-mono text-note">(ID {send.sender})</span>
            </>
          ) : (
            send.sender
          )}
        </Fact>
      </dl>
      <p className="mt-4 text-note text-quiet">
        {whatsapp
          ? "Exactly what will be sent. WhatsApp sends it as one paragraph."
          : "Exactly what will be sent."}
      </p>
      <div className="mt-1.5 rounded-control bg-tint p-4 text-ink">
        {draft.subject && !whatsapp && <p className="mb-2 font-semibold break-words">{draft.subject}</p>}
        <p className="break-words whitespace-pre-wrap">{whatsapp ? toWhatsAppTemplateText(draft.body) : draft.body}</p>
      </div>
      <p className="mt-4 font-semibold text-ink">This can&apos;t be undone.</p>
    </ConfirmDialog>
  )
}
