import Link from "next/link"

import { createClient } from "@/lib/supabase/server"
import {
  getPipelineStats,
  getOutreachStats,
  getResponseStats,
  getOpportunityResponseStats,
  getLeadsOverTimeStats,
  getLeadsByIndustryStats,
  getOutreachActivityStats,
  rankPipelineStatusCounts,
  parseDateRange,
} from "@/lib/services/analytics-service"
import { pipelineStatusLabel } from "@/lib/labels"
import type { Enums } from "@/lib/types/database.types"
import { StatCard } from "@/components/dashboard/stat-card"
import { DateRangeFilter } from "@/components/dashboard/date-range-filter"
import { LeadsOverTimeChart } from "@/components/dashboard/charts/leads-over-time-chart"
import { RankedBarChart } from "@/components/dashboard/charts/ranked-bar-chart"
import { OutreachActivityChart } from "@/components/dashboard/charts/outreach-activity-chart"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"

// Charts, trends and rates. Overview keeps the day-to-day view (search,
// what needs attention, headline numbers, activity); everything analytical
// lives here.
export default async function DashboardsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>
}) {
  const { range: rangeParam } = await searchParams
  const range = parseDateRange(rangeParam)

  const supabase = await createClient()
  const [
    pipelineStats,
    outreachStats,
    responseStats,
    opportunityResponseStats,
    leadsOverTime,
    leadsByIndustry,
    outreachActivity,
  ] = await Promise.all([
    getPipelineStats(supabase),
    getOutreachStats(supabase),
    getResponseStats(supabase),
    getOpportunityResponseStats(supabase),
    getLeadsOverTimeStats(supabase, range),
    getLeadsByIndustryStats(supabase, range),
    getOutreachActivityStats(supabase, range),
  ])
  const pipelineStatusRanked = rankPipelineStatusCounts(pipelineStats.statusCounts).map((row) => ({
    ...row,
    label: pipelineStatusLabel(row.label as Enums<"pipeline_status">),
  }))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboards</h1>
          <p className="text-sm text-muted-foreground">
            Charts and rates for leads, outreach and replies. Pick a date range to compare periods.
          </p>
        </div>
        <DateRangeFilter value={range} basePath="/dashboards" />
      </div>

      <div>
        <h2 className="mb-3 text-base font-semibold">ZvikoLabz pipeline</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
          <StatCard label="Total prospects" value={pipelineStats.totalProspects} />
          <StatCard label="New (this range)" value={leadsOverTime.reduce((sum, point) => sum + point.count, 0)} />
          <StatCard label="Good fit" value={pipelineStats.statusCounts.QUALIFIED} />
          <StatCard label="Contacted" value={responseStats.uniqueContactedCount} />
          <StatCard label="Responded" value={responseStats.uniqueRespondedCount} />
          <StatCard label="Drafts awaiting review" value={outreachStats.draftsAwaitingReview} />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Trends</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Leads discovered</CardTitle>
              <CardDescription>New businesses found by week, for the selected range.</CardDescription>
            </CardHeader>
            <CardContent>
              <LeadsOverTimeChart data={leadsOverTime} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pipeline by status</CardTitle>
              <CardDescription>Every prospect right now, regardless of the date range above.</CardDescription>
            </CardHeader>
            <CardContent>
              <RankedBarChart
                data={pipelineStatusRanked}
                emptyTitle="No prospects yet"
                emptyDescription="Discovered leads will appear here once they're saved."
                valueLabel="Prospects"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Outreach activity</CardTitle>
              <CardDescription>Sent vs. failed sends by week, for the selected range.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <StatCard label="Via WhatsApp" value={outreachStats.messagesSentByChannel.WHATSAPP} />
                <StatCard label="Via email" value={outreachStats.messagesSentByChannel.EMAIL} />
                <StatCard
                  label="Success rate"
                  value={outreachStats.sendSuccessRate === null ? "-" : `${outreachStats.sendSuccessRate}%`}
                />
              </div>
              <OutreachActivityChart data={outreachActivity} />
              <p className="text-sm">
                <Link href="/outreach" className="text-primary hover:underline">
                  View provider status and full send history
                </Link>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Leads by industry</CardTitle>
              <CardDescription>Top industries among leads discovered in the selected range.</CardDescription>
            </CardHeader>
            <CardContent>
              <RankedBarChart
                data={leadsByIndustry}
                emptyTitle="No leads in this range"
                emptyDescription="Try a wider date range, or find some leads from the Overview search box."
                valueLabel="Leads"
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-base font-semibold">Sales &amp; outreach intelligence</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="With opportunities" value={outreachStats.prospectsWithOpportunities} />
          <StatCard label="Ready for outreach" value={outreachStats.prospectsReadyForOutreach} />
          <StatCard label="Approved drafts" value={outreachStats.approvedDrafts} />
          <StatCard label="High-priority opportunities" value={outreachStats.highPriorityOpportunities} />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-base font-semibold">Responses</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Response rate" value={responseStats.responseRate === null ? "-" : `${responseStats.responseRate}%`} />
          <StatCard label="WhatsApp response rate" value={responseStats.whatsappResponseRate === null ? "-" : `${responseStats.whatsappResponseRate}%`} />
          <StatCard label="Email response rate" value={responseStats.emailResponseRate === null ? "-" : `${responseStats.emailResponseRate}%`} />
          <StatCard label="Positive response rate" value={responseStats.positiveResponseRate === null ? "-" : `${responseStats.positiveResponseRate}%`} />
          <StatCard label="Meeting requests" value={responseStats.meetingRequestRate === null ? "-" : `${responseStats.meetingRequestRate}%`} />
          <StatCard label="Pricing requests" value={responseStats.pricingRequestRate === null ? "-" : `${responseStats.pricingRequestRate}%`} />
          <StatCard label="Objections" value={responseStats.objectionRate === null ? "-" : `${responseStats.objectionRate}%`} />
          <StatCard label="Opt-outs" value={responseStats.optOutRate === null ? "-" : `${responseStats.optOutRate}%`} />
        </div>
        <p className="mt-3 text-sm">
          <Link href="/responses" className="text-primary hover:underline">
            View all responses
          </Link>
        </p>
      </div>

      {opportunityResponseStats.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Which opportunities produce the most responses</CardTitle>
            <CardDescription>Real counts from sent outreach and replies - only opportunity types actually contacted appear here.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Opportunity type</TableHead>
                  <TableHead>Contacted</TableHead>
                  <TableHead>Responded</TableHead>
                  <TableHead>Interested</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {opportunityResponseStats.map((o) => (
                  <TableRow key={o.opportunityType}>
                    <TableCell>{o.opportunityType.replace(/_/g, " ")}</TableCell>
                    <TableCell>{o.contactedCount}</TableCell>
                    <TableCell>{o.respondedCount}</TableCell>
                    <TableCell>{o.interestedCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
