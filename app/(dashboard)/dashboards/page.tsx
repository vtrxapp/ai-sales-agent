import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import {
  getPipelineStats,
  getOutreachStats,
  getResponseStats,
  getOpportunityResponseStats,
  getLeadsOverTimeStats,
  getLeadsByIndustryStats,
  getOutreachActivityStats,
  parseDateRange,
  type DateRangeOption,
} from "@/lib/services/analytics-service"
import { rateOf } from "@/lib/chart"
import { OPPORTUNITY_TYPE_LABELS, plural } from "@/lib/labels"
import { WeekChart } from "@/components/dashboard/charts/week-chart"
import { DateRangeFilter } from "@/components/dashboard/date-range-filter"
import { FigureList, MainFigure, Part, RankedBars } from "@/components/dashboard/figures"
import { PipelineStages } from "@/components/dashboard/pipeline-stages"
import { Empty, PageHeader, Section } from "@/components/ui/page"

const RANGE_WORDS: Record<DateRangeOption, string> = {
  "7d": "in the last 7 days",
  "30d": "in the last 30 days",
  "90d": "in the last 90 days",
  all: "since you started",
}

const NOT_ENOUGH = "Not enough yet"

/** A line in a list for a rate, which always says what it is out of. */
function rateLine(label: string, part: number, whole: number) {
  const rate = rateOf(part, whole)
  return rate ? { label, value: rate.value, of: rate.of } : { label, value: NOT_ENOUGH }
}

// Four questions, each with one main figure or chart and the rest as a short
// list. Overview keeps the day-to-day view.
export default async function DashboardsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = parseDateRange((await searchParams).range)
  const supabase = await createClient()
  const [pipeline, outreach, responses, byOpportunity, leadsOverTime, byIndustry, activity] = await Promise.all([
    getPipelineStats(supabase),
    getOutreachStats(supabase),
    getResponseStats(supabase),
    getOpportunityResponseStats(supabase),
    getLeadsOverTimeStats(supabase, range),
    getLeadsByIndustryStats(supabase, range),
    getOutreachActivityStats(supabase, range),
  ])

  const newInRange = leadsOverTime.reduce((sum, week) => sum + week.count, 0)
  const sentInRange = activity.reduce((sum, week) => sum + week.sent, 0)
  const failedInRange = activity.reduce((sum, week) => sum + week.failed, 0)
  const { WHATSAPP: byWhatsApp, EMAIL: byEmail } = outreach.messagesSentByChannel
  const { basis } = responses
  const replyRate = rateOf(responses.uniqueRespondedCount, responses.uniqueContactedCount)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Dashboards" description="Four questions about how your sales are going." />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <DateRangeFilter value={range} basePath="/dashboards" />
        <p className="min-w-0 text-note text-quiet">Changes the two charts over time and the industries.</p>
      </div>

      <Section title="Are we finding enough?" id="finding">
        <Columns>
          <div className="min-w-0">
            <MainFigure value={newInRange.toLocaleString("en-US")}>
              new {newInRange === 1 ? "lead" : "leads"} {RANGE_WORDS[range]}
            </MainFigure>
            {newInRange > 0 ? (
              <WeekChart
                title="New leads, week by week"
                weeks={leadsOverTime.map((week) => week.weekStart)}
                main={{ name: "New leads", one: "lead", many: "leads", values: leadsOverTime.map((week) => week.count) }}
              />
            ) : (
              <Empty hint="Choose a longer time above, or find some leads.">No new leads in this time</Empty>
            )}
          </div>
          <Part title="By industry" note={`Leads found ${RANGE_WORDS[range]}`}>
            {byIndustry.length > 0 ? (
              <RankedBars
                items={byIndustry.map((row) => ({
                  ...row,
                  label: row.label === "Unspecified" ? "Industry not known" : row.label,
                }))}
              />
            ) : (
              <p className="text-body text-quiet">{NOT_ENOUGH}</p>
            )}
          </Part>
        </Columns>
      </Section>

      <Section title="Are they moving?" id="moving" note="Right now, whatever time you choose above">
        <Columns>
          <div className="min-w-0">
            <MainFigure value={pipeline.totalProspects.toLocaleString("en-US")}>
              {pipeline.totalProspects === 1 ? "prospect" : "prospects"} in all
            </MainFigure>
            {pipeline.totalProspects > 0 ? (
              <PipelineStages counts={pipeline.statusCounts} />
            ) : (
              <Empty hint="Businesses you save show here by stage.">No prospects yet</Empty>
            )}
          </div>
          <Part title="Ready for the next step">
            <FigureList
              items={[
                { label: "Prospects with an opportunity", value: outreach.prospectsWithOpportunities },
                { label: "High-priority opportunities", value: outreach.highPriorityOpportunities },
                { label: "Prospects ready to contact", value: outreach.prospectsReadyForOutreach },
              ]}
            />
          </Part>
        </Columns>
      </Section>

      <Section title="Is outreach working?" id="outreach" action={<More href="/outreach">Send history</More>}>
        <Columns>
          <div className="min-w-0">
            <MainFigure value={sentInRange.toLocaleString("en-US")}>
              {sentInRange === 1 ? "message" : "messages"} sent {RANGE_WORDS[range]}
              {failedInRange > 0 && `, ${failedInRange} failed`}
            </MainFigure>
            {sentInRange + failedInRange > 0 ? (
              <WeekChart
                title="Messages sent and failed, week by week"
                weeks={activity.map((week) => week.weekStart)}
                main={{ name: "Sent", one: "sent", many: "sent", values: activity.map((week) => week.sent) }}
                problem={{ name: "Failed", one: "failed", many: "failed", values: activity.map((week) => week.failed) }}
              />
            ) : (
              <Empty hint="Messages you send show here, week by week.">Nothing sent in this time</Empty>
            )}
          </div>
          <Part title="Since you started" note="Whatever time you choose above">
            <FigureList
              items={[
                rateLine("Success rate", byWhatsApp + byEmail, byWhatsApp + byEmail + outreach.sendFailures),
                { label: "Sent by WhatsApp", value: byWhatsApp },
                { label: "Sent by email", value: byEmail },
                { label: "Businesses contacted", value: responses.uniqueContactedCount },
                { label: "Messages that need fixing", value: outreach.draftsAwaitingReview },
                { label: "Approved, not sent yet", value: outreach.approvedDrafts },
              ]}
            />
          </Part>
        </Columns>
      </Section>

      <Section
        title="What do people say?"
        id="replies"
        note="Since you started, whatever time you choose above"
        action={<More href="/responses">Replies</More>}
      >
        <Columns>
          <div className="min-w-0">
            {replyRate ? (
              <MainFigure value={replyRate.value}>
                {replyRate.value.endsWith("%")
                  ? `reply rate, ${replyRate.of} businesses you wrote to`
                  : `businesses replied; ${replyRate.of}`}
              </MainFigure>
            ) : (
              <Empty hint="The reply rate shows here once you've sent a message.">No reply rate yet</Empty>
            )}
            <FigureList
              items={[
                { label: "Businesses that replied", value: responses.uniqueRespondedCount },
                rateLine("Reply rate on WhatsApp", basis.responded.WHATSAPP, basis.contacted.WHATSAPP),
                rateLine("Reply rate by email", basis.responded.EMAIL, basis.contacted.EMAIL),
              ]}
            />
          </div>
          <Part
            title="What replies mean"
            note={basis.classified > 0 ? `Out of ${plural(basis.classified, "reply", "replies")} the AI has read` : undefined}
          >
            {basis.classified > 0 ? (
              <FigureList
                items={[
                  rateLine("Positive", basis.positive, basis.classified),
                  rateLine("Ask to meet", basis.meeting, basis.classified),
                  rateLine("Ask for a price", basis.pricing, basis.classified),
                  rateLine("Object to something", basis.objection, basis.classified),
                  rateLine("Ask to stop", basis.optOut, basis.classified),
                ]}
              />
            ) : (
              <p className="text-body text-quiet">{NOT_ENOUGH}</p>
            )}
          </Part>
        </Columns>

        {byOpportunity.length > 0 && (
          <Part title="Which opportunities get replies" note="Businesses you wrote to, by what the message offered" className="mt-6">
            <FigureList
              items={byOpportunity.map((row) => ({
                label: OPPORTUNITY_TYPE_LABELS[row.opportunityType],
                value: `${row.respondedCount} of ${row.contactedCount} replied`,
                of: `${row.interestedCount} interested`,
              }))}
            />
          </Part>
        )}
      </Section>
    </div>
  )
}

/** The main thing, and beside it, where there is room, the short list. */
function Columns({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">{children}</div>
}

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-link hover:text-link-hover"
    >
      {children}
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  )
}
