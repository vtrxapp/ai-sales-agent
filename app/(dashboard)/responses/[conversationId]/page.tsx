import Link from "next/link"
import { notFound } from "next/navigation"

import { generateResponseDraftAction, regenerateResponseDraftAction } from "@/app/actions/responses"
import { MessageDesk, type DeskMessage } from "@/components/messages/message-desk"
import { WriteButton } from "@/components/messages/write-button"
import { ConversationActions } from "@/components/responses/conversation-actions"
import { MarkRead } from "@/components/responses/mark-read"
import { ReclassifyButton } from "@/components/responses/reclassify-button"
import { StatusChip } from "@/components/ui/badge"
import { Empty, Fact, Notice, PageHeader, Section } from "@/components/ui/page"
import { harareWhen } from "@/lib/dates"
import { readableMessageBody } from "@/lib/inbound/email-text"
import { CHANNEL_LABELS, humanize, pipelineStatusLabel, scoreWords, statusOf } from "@/lib/labels"
import { sendContext } from "@/lib/outreach/send-context"
import { listSendAttempts } from "@/lib/services/outreach-send-service"
import { getConversationDetail } from "@/lib/services/response-dashboard-service"
import { listResponseDraftsForConversation } from "@/lib/services/response-draft-service"
import { createClient } from "@/lib/supabase/server"
import type { Enums, Tables } from "@/lib/types/database.types"
import { cn } from "@/lib/utils"

export default async function ConversationDetailPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const supabase = await createClient()
  const detail = await getConversationDetail(supabase, conversationId)
  if (!detail) notFound()

  const { conversation, business, contact, strategy, leadScore, timeline } = detail
  const latest = [...timeline].reverse().find((entry) => entry.direction === "INBOUND")
  const message = latest?.direction === "INBOUND" ? latest.message : null

  const [drafts, attempts] = await Promise.all([
    listResponseDraftsForConversation(supabase, conversationId),
    listSendAttempts(supabase, business.id),
  ])
  // Newest first, so the first one per message is its latest try.
  const latestAttempt = new Map<string, Tables<"outreach_send_attempts">>()
  for (const attempt of attempts) {
    if (!latestAttempt.has(attempt.outreach_draft_id)) latestAttempt.set(attempt.outreach_draft_id, attempt)
  }
  const send = sendContext(conversation.channel, contact, business)
  const toMessage = (draft: Tables<"outreach_drafts">): DeskMessage => ({
    draft,
    send,
    attempt: latestAttempt.get(draft.id) ?? null,
  })
  const answers = (draft: Tables<"outreach_drafts">) => !!message && draft.response_to_message_id === message.id
  const current = drafts.filter(answers).map(toMessage)
  const older = drafts.filter((draft) => !answers(draft)).map(toMessage)

  // These stay on the conversation when Do Not Contact is turned off for the business.
  const closedForGood = conversation.status === "DO_NOT_CONTACT" || message?.intent === "OPT_OUT"
  const optedOut = business.do_not_contact || closedForGood
  const analysed = message?.classification_status === "CLASSIFIED"
  const who = contact?.name ?? business.name
  const channel = CHANNEL_LABELS[conversation.channel]

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {conversation.unread_count > 0 && <MarkRead conversationId={conversation.id} />}
      <PageHeader
        back={{ href: "/responses", label: "Replies" }}
        title={business.name}
        description={
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <StatusChip status={statusOf("conversation", conversation.status)} />
            <span>
              {channel} with {who}
            </span>
          </div>
        }
      />

      <div className="grid gap-3 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
        {message && (
          <Section title="What this reply means" id="meaning" className="lg:col-start-3">
            <Meaning message={message} conversationId={conversation.id} />
          </Section>
        )}

        <div className="flex min-w-0 flex-col gap-3 lg:col-span-2 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <section aria-labelledby="messages-title">
            <h2 id="messages-title" className="sr-only">
              Messages
            </h2>
            {timeline.length === 0 ? (
              <div className="rounded-card bg-card p-5 sm:p-6">
                <Empty>No messages here yet</Empty>
              </div>
            ) : (
              <ol className="flex flex-col gap-3">
                {timeline.map((entry, index) => {
                  const ours = entry.direction === "OUTBOUND"
                  return (
                    <li
                      key={index}
                      className={cn(
                        "w-fit max-w-[min(100%,40rem)] min-w-0 rounded-card p-4 sm:p-5",
                        ours ? "ml-auto bg-progress text-on-progress" : "bg-card"
                      )}
                    >
                      <p className="flex flex-wrap justify-between gap-x-6 text-note">
                        <span className="font-semibold">{ours ? "You" : who}</span>
                        <span className={ours ? "opacity-80" : "text-quiet"}>{harareWhen(entry.at)}</span>
                      </p>
                      {ours && entry.subject && <p className="mt-2 text-body font-semibold">{entry.subject}</p>}
                      <p className="mt-1.5 text-body leading-relaxed whitespace-pre-wrap">
                        {ours ? entry.body : readableMessageBody(entry.message.message_body)}
                      </p>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>

          {optedOut ? (
            <Notice tone="problem" live={false} className="p-5 sm:p-6">
              <p className="text-row font-semibold">They asked not to be contacted</p>
              <p className="mt-1">
                {business.do_not_contact
                  ? `Nothing can be written or sent to ${business.name}. If that has changed, turn Do Not Contact off on `
                  : "Nothing can be written or sent from this conversation. Do Not Contact is off, so you can still write to them from "}
                <Link
                  href={`/prospects/${business.id}?tab=outreach#do-not-contact`}
                  className="font-semibold underline underline-offset-2"
                >
                  their page
                </Link>
                .{business.do_not_contact && closedForGood && " This conversation stays closed, so write to them from there."}
              </p>
            </Notice>
          ) : (
            message && (
              <Section title="Your reply" id="reply" note={current.length > 0 ? "Read it, approve it, then send it" : undefined}>
                <div className="flex flex-col gap-5">
                  <ReplyNotice
                    businessId={business.id}
                    status={message.classification_status}
                    hasPlan={!!strategy}
                    channel={channel}
                    ready={send.ready}
                  />
                  <MessageDesk
                    businessId={business.id}
                    businessName={business.name}
                    messages={current}
                    older={older}
                    doNotContact={false}
                  />
                  {analysed && strategy && (
                    <WriteButton
                      action={current.length > 0 ? regenerateResponseDraftAction : generateResponseDraftAction}
                      field="conversation_id"
                      id={conversation.id}
                      label={current.length > 0 ? "Write a new version" : "Write a reply"}
                      variant={current.length > 0 ? "outline" : "default"}
                    />
                  )}
                </div>
              </Section>
            )
          )}
        </div>

        <Section title="About them" id="about" className="lg:col-start-3">
          <dl className="flex flex-col gap-4">
            <Fact label="Business">
              <Link
                href={`/prospects/${business.id}`}
                className="inline-flex min-h-11 items-center font-semibold text-link hover:text-link-hover"
              >
                {business.name}
              </Link>
              <span className="block text-note text-quiet">
                {[business.industry, pipelineStatusLabel(business.pipeline_status)].filter(Boolean).join(", ")}
              </span>
            </Fact>
            {leadScore && <Fact label="Lead score">{scoreWords(leadScore.total_score, leadScore.classification)}</Fact>}
            <Fact label="Contact">
              {contact ? (
                <>
                  {[contact.name, contact.job_title].filter(Boolean).join(", ")}
                  {contact.whatsapp_number && <span className="block text-note text-quiet">{contact.whatsapp_number}</span>}
                  {contact.email && <span className="block text-note text-quiet">{contact.email}</span>}
                </>
              ) : (
                "Nobody by name yet"
              )}
            </Fact>
            <Fact label="What to offer">
              {strategy ? (
                <>
                  {strategy.recommended_service}
                  <span className="block text-note text-quiet">{strategy.primary_problem}</span>
                </>
              ) : (
                "No sales plan yet"
              )}
            </Fact>
          </dl>
          {conversation.status !== "DO_NOT_CONTACT" && (
            <div className="mt-6">
              <ConversationActions conversationId={conversation.id} status={conversation.status} />
            </div>
          )}
        </Section>
      </div>
    </div>
  )
}

function Meaning({ message, conversationId }: { message: Tables<"inbound_messages">; conversationId: string }) {
  const status = message.classification_status
  const reasoning = message.classification_reasoning as { text?: unknown } | null
  const feeling = [
    message.sentiment && `${humanize(message.sentiment)} tone`,
    message.urgency && `${message.urgency.toLowerCase()} urgency`,
  ].filter(Boolean)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {message.intent && <StatusChip status={statusOf("intent", message.intent)} />}
        {status !== "CLASSIFIED" && <StatusChip status={statusOf("analysis", status)} />}
        {feeling.length > 0 && <span className="text-note text-quiet">{feeling.join(", ")}</span>}
      </div>
      {message.recommended_action && (
        <div>
          <p className="text-row font-semibold">{message.recommended_action}</p>
          {message.recommended_action_reason && <p className="mt-1 text-body">{message.recommended_action_reason}</p>}
        </div>
      )}
      {typeof reasoning?.text === "string" && (
        <p className="text-note text-quiet">
          <span className="font-semibold">Our guess, because: </span>
          {reasoning.text}
        </p>
      )}
      {status !== "SKIPPED" && (
        <div className={status === "CLASSIFIED" ? "-mb-2 -ml-4" : undefined}>
          <ReclassifyButton messageId={message.id} conversationId={conversationId} analysed={status === "CLASSIFIED"} />
        </div>
      )}
    </div>
  )
}

// Said before anyone pays for a reply, not after.
function ReplyNotice({
  businessId,
  status,
  hasPlan,
  channel,
  ready,
}: {
  businessId: string
  status: Enums<"message_classification_status">
  hasPlan: boolean
  channel: string
  ready: boolean
}) {
  const inline = "font-semibold underline underline-offset-2"
  if (status === "SKIPPED") {
    return (
      <Notice tone="attention" live={false}>
        <p className="font-semibold">The app can&apos;t read this kind of message</p>
        <p>
          Look at it in {channel} and answer there. Then choose &ldquo;I replied outside the app&rdquo;.
        </p>
      </Notice>
    )
  }
  if (status !== "CLASSIFIED") {
    return (
      <Notice tone="attention" live={false}>
        <p className="font-semibold">Analyse their reply first</p>
        <p>A reply can be written once the app knows what they meant.</p>
      </Notice>
    )
  }
  if (!hasPlan) {
    return (
      <Notice tone="attention" live={false}>
        <p className="font-semibold">There&apos;s no sales plan for them yet</p>
        <p>
          A reply is written from it.{" "}
          <Link href={`/prospects/${businessId}?tab=outreach`} className={inline}>
            Write a message
          </Link>{" "}
          on their page first: the plan comes with it.
        </p>
      </Notice>
    )
  }
  if (!ready) {
    return (
      <Notice tone="attention" live={false}>
        <p className="font-semibold">{channel} isn&apos;t set up yet</p>
        <p>
          You can write and approve a reply, but not send it.{" "}
          <Link href="/outreach" className={inline}>
            See what to do
          </Link>
          .
        </p>
      </Notice>
    )
  }
  return null
}
