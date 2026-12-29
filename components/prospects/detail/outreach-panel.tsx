import Link from "next/link"

import { generateOutreachAction, regenerateOutreachAction } from "@/app/actions/outreach"
import { MessageDesk, type DeskMessage } from "@/components/messages/message-desk"
import { WriteButton } from "@/components/messages/write-button"
import { sure } from "@/components/prospects/detail/research-panel"
import { DoNotContactControl } from "@/components/prospects/do-not-contact-control"
import { StatusChip } from "@/components/ui/badge"
import { Disclosure, Empty, Fact, Notice, Section } from "@/components/ui/page"
import { harareDateTime } from "@/lib/dates"
import { readableMessageBody } from "@/lib/inbound/email-text"
import { CHANNEL_LABELS, EVIDENCE_LABELS, plural, PRIORITY_LABELS, statusOf } from "@/lib/labels"
import type { BusinessDetail } from "@/lib/services/business-service"
import type { listConversationsForBusiness } from "@/lib/services/response-dashboard-service"
import type { Enums, Tables } from "@/lib/types/database.types"

type Conversations = Awaited<ReturnType<typeof listConversationsForBusiness>>

export type WritingPlan = {
  /** How a new message would go out, worked out as the server will. */
  channel: Enums<"recommended_channel">
  channelReady: boolean
  /** The person it would be written to. */
  contactName: string | null
  hasOpportunity: boolean
}

export function OutreachPanel({
  business,
  messages,
  plan,
  strategies,
  attempts,
  conversations,
}: {
  business: BusinessDetail
  messages: DeskMessage[]
  plan: WritingPlan
  strategies: Tables<"sales_strategies">[]
  attempts: Tables<"outreach_send_attempts">[]
  conversations: Conversations
}) {
  const written = messages.length > 0
  return (
    <>
      <Section title="Message" id="message" note={written && !business.do_not_contact ? "Read it, approve it, then send it" : undefined}>
        <div className="flex flex-col gap-5">
          <WritingNotice business={business} plan={plan} />
          {written && (
            <MessageDesk
              businessId={business.id}
              businessName={business.name}
              messages={messages}
              doNotContact={business.do_not_contact}
            />
          )}
          {!written && (
            <Empty
              hint={
                plan.hasOpportunity && !business.do_not_contact
                  ? `You'll get up to three versions to choose from${
                      plan.channel === "NONE"
                        ? ""
                        : `, for ${CHANNEL_LABELS[plan.channel]}${plan.contactName ? ` and written to ${plan.contactName}` : ""}`
                    }. Nothing is sent until you say so.`
                  : undefined
              }
            >
              No message yet
            </Empty>
          )}
          {!business.do_not_contact && plan.hasOpportunity && (
            <WriteButton
              action={written ? regenerateOutreachAction : generateOutreachAction}
              field="business_id"
              id={business.id}
              label={written ? "Write a new version" : plan.channel === "NONE" ? "Write a sales plan" : "Write message"}
              variant={written ? "outline" : "default"}
            />
          )}
        </div>
      </Section>

      <SalesPlan business={business} strategies={strategies} canUpdate={written && plan.hasOpportunity} />

      <Section title="Replies" id="replies">
        {conversations.length === 0 ? (
          <Empty>No replies yet</Empty>
        ) : (
          <ul className="divide-y divide-hairline">
            {conversations.map((conversation) => {
              const message = conversation.latestMessage
              return (
                <li key={conversation.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusChip status={statusOf("conversation", conversation.status)} />
                    {message?.intent && message.intent !== "OPT_OUT" && (
                      <StatusChip status={statusOf("intent", message.intent)} />
                    )}
                    <span className="text-note text-quiet">
                      {CHANNEL_LABELS[conversation.channel]}, {plural(conversation.responseCount, "reply", "replies")}
                    </span>
                  </div>
                  {message && (
                    <>
                      <p className="mt-2 line-clamp-3 max-w-[65ch] text-body">
                        “{readableMessageBody(message.message_body)}”
                      </p>
                      {message.recommended_action && (
                        <p className="mt-1 text-body">
                          <span className="font-semibold">Suggested: </span>
                          {message.recommended_action}
                        </p>
                      )}
                    </>
                  )}
                  <Link
                    href={`/responses/${conversation.id}`}
                    className="inline-flex min-h-11 items-center text-body font-semibold text-link hover:text-link-hover"
                  >
                    Open conversation
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <Section title="Send history" id="send-history">
        {attempts.length === 0 ? (
          <Empty>Nothing has been sent yet</Empty>
        ) : (
          <ul className="divide-y divide-hairline">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="min-w-0 text-body font-medium break-words">
                    {CHANNEL_LABELS[attempt.channel]} to {attempt.recipient_address}
                  </p>
                  <p className="flex items-center gap-3 text-note text-quiet">
                    {harareDateTime(attempt.attempted_at)}
                    <StatusChip status={statusOf("sendAttempt", attempt.status)} />
                  </p>
                </div>
                {attempt.status === "FAILED" && attempt.error_message && (
                  <p className="mt-1 text-body">{attempt.error_message}</p>
                )}
                <Disclosure title="What was sent">
                  {attempt.message_subject && <p className="text-body font-semibold">{attempt.message_subject}</p>}
                  <p className="mt-1 max-w-[65ch] text-body whitespace-pre-wrap">{attempt.message_body}</p>
                  <p className="mt-2 text-note text-quiet">
                    Technical details: {attempt.provider}
                    {attempt.provider_message_id && (
                      <>
                        , <span className="font-mono break-all">{attempt.provider_message_id}</span>
                      </>
                    )}
                  </p>
                </Disclosure>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Do Not Contact" id="do-not-contact">
        <DoNotContactControl
          businessId={business.id}
          businessName={business.name}
          doNotContact={business.do_not_contact}
          reason={business.do_not_contact_reason}
        />
      </Section>
    </>
  )
}

// Said before anyone pays for a message, not after.
function WritingNotice({ business, plan }: { business: BusinessDetail; plan: WritingPlan }) {
  const inline = "font-semibold underline underline-offset-2"
  if (business.do_not_contact) {
    return (
      <Notice tone="problem" live={false}>
        <p className="font-semibold">Do Not Contact is on</p>
        <p>
          No message can be written or sent. You can turn it off{" "}
          <a href="#do-not-contact" className={inline}>
            further down
          </a>
          , if they have agreed to hear from you.
        </p>
      </Notice>
    )
  }
  if (!plan.hasOpportunity) {
    return (
      <Notice tone="attention" live={false}>
        <p className="font-semibold">Study them first</p>
        <p>A message needs something real to talk about. Research this business or check its website above.</p>
      </Notice>
    )
  }
  if (plan.channel === "NONE") {
    return (
      <Notice tone="attention" live={false}>
        <p className="font-semibold">There&apos;s no WhatsApp number or email address yet</p>
        <p>
          Without one, only a sales plan can be written.{" "}
          <Link href={`/prospects/${business.id}#contacts`} className={inline}>
            Add a contact with an email address first
          </Link>
          .
        </p>
      </Notice>
    )
  }
  if (!plan.channelReady) {
    return (
      <Notice tone="attention" live={false}>
        <p className="font-semibold">{CHANNEL_LABELS[plan.channel]} isn&apos;t set up yet</p>
        <p>
          A new message would be for {CHANNEL_LABELS[plan.channel]}. You can write and approve it, but not send it.{" "}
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

function SalesPlan({
  business,
  strategies,
  canUpdate,
}: {
  business: BusinessDetail
  strategies: Tables<"sales_strategies">[]
  canUpdate: boolean
}) {
  const plan = strategies.find((strategy) => strategy.status === "ACTIVE") ?? null
  if (!plan) {
    return (
      <Section title="Sales plan" id="sales-plan">
        <Empty hint="It's written together with the message: the angle, the evidence and who to ask for.">
          No sales plan yet
        </Empty>
      </Section>
    )
  }
  const opportunity = business.opportunities.find((o) => o.id === plan.opportunity_id)
  const contact = business.contacts.find((c) => c.id === plan.target_contact_id)
  const avoid = (plan.things_to_avoid as string[] | null) ?? []
  return (
    <Section
      title="Sales plan"
      id="sales-plan"
      note={`Written ${harareDateTime(plan.generated_at)}, ${sure(plan.confidence)}${
        strategies.length > 1 ? `. The latest of ${strategies.length}.` : ""
      }`}
    >
      <dl className="grid gap-5 lg:grid-cols-2">
        <Fact label="Why contact them">{plan.primary_problem}</Fact>
        <Fact label={`Evidence: ${EVIDENCE_LABELS[plan.evidence_type].toLowerCase()}`}>{plan.supporting_evidence}</Fact>
        <Fact label="Angle">{plan.sales_angle}</Fact>
        <Fact label="Promise">{plan.value_proposition}</Fact>
      </dl>
      <Disclosure title="The rest of the plan" className="mt-2">
        <dl className="grid gap-5 pt-1 sm:grid-cols-2">
          <Fact label="Opportunity">
            {opportunity?.title}
            {opportunity && `, ${PRIORITY_LABELS[plan.priority].toLowerCase()}`}
          </Fact>
          <Fact label="What to offer">{plan.recommended_service}</Fact>
          <Fact label="Who to ask for">
            {contact ? [contact.name, contact.job_title].filter(Boolean).join(", ") : "Nobody by name yet"}
          </Fact>
          <Fact label="How to reach them">{CHANNEL_LABELS[plan.recommended_channel]}</Fact>
          <Fact label="What they'd gain" className="sm:col-span-2">
            {plan.expected_business_benefit}
          </Fact>
          {avoid.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="text-note text-quiet">What to avoid</dt>
              <dd className="mt-0.5">
                <ul className="list-disc space-y-1 pl-5 text-body">
                  {avoid.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>
        {canUpdate && !business.do_not_contact && (
          <div className="mt-5">
            <WriteButton
              action={generateOutreachAction}
              field="business_id"
              id={business.id}
              label="Update the sales plan"
              size="sm"
            />
            <p className="mt-2 text-note text-quiet">
              Your messages are kept, unless there&apos;s now a better opportunity to write about.
            </p>
          </div>
        )}
      </Disclosure>
    </Section>
  )
}
