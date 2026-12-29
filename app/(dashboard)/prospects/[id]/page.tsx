import { notFound } from "next/navigation"
import { Globe, Mail, Phone } from "lucide-react"

import type { DeskMessage } from "@/components/messages/message-desk"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { OutreachPanel } from "@/components/prospects/detail/outreach-panel"
import { OverviewPanel } from "@/components/prospects/detail/overview-panel"
import { ResearchPanel } from "@/components/prospects/detail/research-panel"
import { ProspectTabs } from "@/components/prospects/prospect-tabs"
import { StatusControl } from "@/components/prospects/status-control"
import { StudyAndNext } from "@/components/prospects/study-and-next"
import { LoopLine } from "@/components/shell/loop-line"
import { Notice, PageHeader, Section } from "@/components/ui/page"
import { harareDate } from "@/lib/dates"
import { leadClassificationLabel, scoreWords, statusOf } from "@/lib/labels"
import { messageProgress, nextStep, prospectLoopStep } from "@/lib/next-step"
import { getEmailConfigStatus, getWhatsAppConfigStatus } from "@/lib/outreach"
import { sendContext } from "@/lib/outreach/send-context"
import { listRecentActivities } from "@/lib/services/activity-service"
import { getBusinessById } from "@/lib/services/business-service"
import { determineChannel } from "@/lib/services/channel-selection"
import { selectBestContact } from "@/lib/services/contact-selection"
import { getNextAction } from "@/lib/services/next-action-service"
import { selectPrimaryOpportunity } from "@/lib/services/opportunity-selection"
import { listOutreachDrafts } from "@/lib/services/outreach-draft-service"
import { listSendAttempts } from "@/lib/services/outreach-send-service"
import { listConversationsForBusiness } from "@/lib/services/response-dashboard-service"
import { listSalesStrategies } from "@/lib/services/sales-strategy-service"
import { createClient } from "@/lib/supabase/server"
import type { Tables } from "@/lib/types/database.types"
import { webHost } from "@/lib/web-address"

// Website audits chain up to 3 sequential AI calls (research + audit
// extraction + opportunity analysis), and Generate Outreach chains up to
// 2 more (sales strategy + message variants) - a slow site or a long
// research history can approach this budget. Raise this if the Vercel
// plan in use supports a higher function duration; left at 60 here since
// that isn't known.
export const maxDuration = 60

export default async function ProspectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const business = await getBusinessById(supabase, id)
  if (!business) notFound()

  const [activities, strategies, allDrafts, attempts, conversations] = await Promise.all([
    listRecentActivities(supabase, 30, { entityType: "business", entityId: id }),
    listSalesStrategies(supabase, id),
    listOutreachDrafts(supabase, id),
    listSendAttempts(supabase, id),
    listConversationsForBusiness(supabase, id),
  ])

  // Replies are written, approved and sent in their conversation.
  const drafts = allDrafts.filter((draft) => draft.message_type !== "RESPONSE")
  // Newest first, so the first one per message is its latest try.
  const latestAttempt = new Map<string, Tables<"outreach_send_attempts">>()
  for (const attempt of attempts) {
    if (!latestAttempt.has(attempt.outreach_draft_id)) latestAttempt.set(attempt.outreach_draft_id, attempt)
  }
  const messages: DeskMessage[] = drafts.map((draft) => ({
    draft,
    send: sendContext(draft.channel, business.contacts.find((c) => c.id === draft.contact_id) ?? null, business),
    attempt: latestAttempt.get(draft.id) ?? null,
  }))

  // What a new message would be, chosen by the same rules the server uses.
  const contact = selectBestContact(business.contacts, business).contact
  const { channel } = determineChannel(contact, business)
  const plan = {
    channel,
    channelReady:
      channel === "WHATSAPP"
        ? getWhatsAppConfigStatus().configured
        : channel === "EMAIL"
          ? getEmailConfigStatus().configured
          : false,
    contactName: contact?.name ?? null,
    hasOpportunity: selectPrimaryOpportunity(business.opportunities).primary !== null,
  }

  const openOpportunities = business.opportunities
    .filter((o) => o.status !== "REJECTED" && o.status !== "CLOSED")
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
  const waiting = conversations.find((c) => c.status === "WAITING_FOR_US")
  const { action } = getNextAction(business, !!waiting)
  const progress = messageProgress(drafts)
  const next = nextStep({
    action,
    businessId: business.id,
    stage: business.pipeline_status,
    doNotContact: business.do_not_contact,
    progress,
    opportunity:
      openOpportunities.find((o) => o.status === "IDENTIFIED" && (o.priority === "CRITICAL" || o.priority === "HIGH")) ??
      null,
    conversationId: waiting?.id ?? null,
  })

  const research = business.research_notes[0]
  const audit = business.audits[0]
  const score = business.lead_score
  const place = business.city ?? business.location
  const site = webHost(business.website)
  const about = [business.industry, place].filter(Boolean).join(" in ")

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        back={{ href: "/prospects", label: "Prospects" }}
        title={business.name}
        description={
          <p>
            {about || "Nothing is known about what they do yet"}
            {score && `. Lead score ${scoreWords(score.total_score, score.classification)}`}
          </p>
        }
        actions={
          next.stage ? undefined : (
            <div className="flex items-center gap-3">
              <span aria-hidden className="text-note text-quiet">
                Stage
              </span>
              <StatusControl businessId={business.id} currentStatus={business.pipeline_status} />
            </div>
          )
        }
      />

      {(business.phone || business.email || site) && (
        <ul aria-label="How to reach them" className="-my-2 flex flex-wrap gap-x-6">
          {business.phone && (
            <Reach href={`tel:${business.phone}`} icon={<Phone aria-hidden />} name="Call">
              {business.phone}
            </Reach>
          )}
          {business.email && (
            <Reach href={`mailto:${business.email}`} icon={<Mail aria-hidden />} name="Email">
              {business.email}
            </Reach>
          )}
          {site && (
            <Reach href={business.website!} icon={<Globe aria-hidden />} name="Website" newTab>
              {site}
            </Reach>
          )}
        </ul>
      )}

      {business.do_not_contact && (
        <Notice tone="problem" live={false}>
          <span className="font-semibold">Do Not Contact is on.</span> Nothing can be written or sent to them.
          {business.do_not_contact_reason && ` Reason: ${business.do_not_contact_reason}`}
        </Notice>
      )}

      <LoopLine at={[prospectLoopStep(action, business.pipeline_status, progress)]}>
        Do what the blue card says. It changes as you go: study the business, read what was found, then write, approve
        and send a message under Outreach.
      </LoopLine>

      <StudyAndNext
        businessId={business.id}
        stage={business.pipeline_status}
        next={next}
        study={{
          research: { when: research ? harareDate(research.researched_at) : null },
          website: {
            when: audit?.audit_status === "COMPLETED" ? harareDate(audit.audited_at) : null,
            result: audit
              ? audit.audit_status !== "COMPLETED"
                ? `Last tried ${harareDate(audit.audited_at)}: ${statusOf("websiteCheck", audit.audit_status).label.toLowerCase()}`
                : audit.overall_score !== null
                  ? `${audit.overall_score} of 100`
                  : undefined
              : business.website
                ? undefined
                : "No website on file",
          },
          score: {
            when: score ? harareDate(score.scored_at) : null,
            result: score ? `${score.total_score}, ${leadClassificationLabel(score.classification).toLowerCase()}` : undefined,
          },
        }}
      />

      <ProspectTabs
        businessId={business.id}
        panels={{
          overview: <OverviewPanel business={business} topOpportunity={openOpportunities[0] ?? null} />,
          research: <ResearchPanel business={business} />,
          outreach: (
            <OutreachPanel
              business={business}
              messages={messages}
              plan={plan}
              strategies={strategies}
              attempts={attempts}
              conversations={conversations}
            />
          ),
          activity: (
            <Section title="Activity" id="activity">
              <ActivityFeed activities={activities} />
            </Section>
          ),
        }}
      />
    </div>
  )
}

function Reach({
  href,
  icon,
  name,
  newTab,
  children,
}: {
  href: string
  icon: React.ReactNode
  name: string
  newTab?: boolean
  children: string
}) {
  return (
    <li className="min-w-0">
      <a
        href={href}
        {...(newTab && { target: "_blank", rel: "noopener noreferrer" })}
        className="inline-flex min-h-11 max-w-full items-center gap-2 font-medium text-link hover:text-link-hover [&_svg]:size-4 [&_svg]:shrink-0"
      >
        {icon}
        <span className="min-w-0 break-words">
          <span className="sr-only">{name}: </span>
          {children}
        </span>
      </a>
    </li>
  )
}
