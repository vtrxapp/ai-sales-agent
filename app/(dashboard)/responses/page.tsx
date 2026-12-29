import { AssignUnmatchedMessageForm } from "@/components/responses/assign-unmatched-message-form"
import { ReplyList } from "@/components/responses/reply-list"
import { LoopLine } from "@/components/shell/loop-line"
import { Disclosure, Notice, PageHeader, Section } from "@/components/ui/page"
import { harareWhen } from "@/lib/dates"
import { readableMessageBody } from "@/lib/inbound/email-text"
import { CHANNEL_LABELS, plural } from "@/lib/labels"
import type { ReplyRow } from "@/lib/replies"
import {
  listConversationSummaries,
  listUnmatchedMessages,
  type UnmatchedMessage,
} from "@/lib/services/response-dashboard-service"
import { createClient } from "@/lib/supabase/server"

// Enough for the two lines a row shows; the whole message is one tap away.
const PREVIEW = 280

export default async function ResponsesPage() {
  const supabase = await createClient()
  const [conversations, unmatched, businesses] = await Promise.all([
    listConversationSummaries(supabase),
    listUnmatchedMessages(supabase),
    supabase.from("businesses").select("id, name").order("name").then((r) => r.data ?? []),
  ])

  const rows = conversations.map(
    (c): ReplyRow => ({
      id: c.id,
      business: c.businessName,
      industry: c.businessIndustry,
      stage: c.pipelineStatus,
      leadScore: c.leadScoreTotal,
      channel: c.channel,
      status: c.status,
      unread: c.unread_count,
      at: c.last_message_at,
      text: c.latestMessage
        ? readableMessageBody(c.latestMessage.message_body).replace(/\s+/g, " ").trim().slice(0, PREVIEW)
        : null,
      intent: c.latestMessage?.intent ?? null,
      sentiment: c.latestMessage?.sentiment ?? null,
      analysis: c.latestMessage?.classification_status ?? null,
      next: c.latestMessage?.recommended_action ?? null,
    })
  )

  // Businesses, not conversations: one can be waiting on WhatsApp and email at once.
  const waiting = new Set(conversations.filter((c) => c.status === "WAITING_FOR_US").map((c) => c.business_id)).size

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Replies"
        description={
          waiting > 0
            ? `${plural(waiting, "business is", "businesses are")} waiting for your reply.`
            : "Nobody is waiting for your reply."
        }
      />

      <LoopLine at={["reply"]}>
        Answers to your messages arrive here within a minute or two, with a short reading of what the person wants. Open
        one to write back. Nothing is sent until you approve it and press Send.
      </LoopLine>

      {unmatched.length > 0 && (
        <Notice tone="attention" live={false} className="py-1">
          <a
            href="#unmatched"
            className="flex min-h-11 flex-wrap items-center gap-x-2 font-semibold underline underline-offset-2"
          >
            {plural(unmatched.length, "message needs", "messages need")} a business. Choose who wrote{" "}
            {unmatched.length === 1 ? "it" : "them"}
          </a>
        </Notice>
      )}

      <ReplyList rows={rows} />

      {unmatched.length > 0 && <Unmatched messages={unmatched} businesses={businesses} />}
    </div>
  )
}

const SHOWN = 2

function Unmatched({
  messages,
  businesses,
}: {
  messages: UnmatchedMessage[]
  businesses: { id: string; name: string }[]
}) {
  const item = (message: UnmatchedMessage) => (
    <li key={message.id} className="rounded-control bg-paper p-4">
      <p className="text-body font-semibold break-words">{message.sender_identifier}</p>
      <p className="text-note text-quiet">
        {CHANNEL_LABELS[message.channel]}, {harareWhen(message.received_at)}
      </p>
      <p className="mt-2 line-clamp-6 text-body break-words whitespace-pre-line">
        {readableMessageBody(message.message_body)}
      </p>
      <AssignUnmatchedMessageForm messageId={message.id} businesses={businesses} />
    </li>
  )
  return (
    <Section
      id="unmatched"
      title={`${plural(messages.length, "message needs", "messages need")} a business`}
      note="These came from an address or number the app doesn't know, so it won't guess who wrote them. Choose the business and the message joins its conversation."
    >
      <ul className="grid items-start gap-3 lg:grid-cols-2">{messages.slice(0, SHOWN).map(item)}</ul>
      {messages.length > SHOWN && (
        <Disclosure title={`Show ${messages.length - SHOWN} more`} className="mt-2">
          <ul className="grid items-start gap-3 lg:grid-cols-2">{messages.slice(SHOWN).map(item)}</ul>
        </Disclosure>
      )}
    </Section>
  )
}
