import Link from "next/link"
import { Search, Sparkles } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { listProducts } from "@/lib/services/product-service"
import {
  getOverviewStats,
  getPipelineStats,
  getOutreachStats,
  getResponseStats,
  getOpportunityResponseStats,
  getLeadsOverTimeStats,
  getLeadsByIndustryStats,
  getOutreachActivityStats,
  rankPipelineStatusCounts,
  type DateRangeOption,
} from "@/lib/services/analytics-service"
import { listRecentActivities } from "@/lib/services/activity-service"
import { LEAD_SEARCH_EXAMPLES } from "@/lib/lead-search-examples"
import { StatCard } from "@/components/dashboard/stat-card"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { EmptyState } from "@/components/dashboard/empty-state"
import { DateRangeFilter } from "@/components/dashboard/date-range-filter"
import { LeadsOverTimeChart } from "@/components/dashboard/charts/leads-over-time-chart"
import { RankedBarChart } from "@/components/dashboard/charts/ranked-bar-chart"
import { OutreachActivityChart } from "@/components/dashboard/charts/outreach-activity-chart"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"

const DATE_RANGE_OPTIONS: DateRangeOption[] = ["7d", "30d", "90d", "all"]

function parseDateRange(value: string | undefined): DateRangeOption {
  return (DATE_RANGE_OPTIONS as string[]).includes(value ?? "") ? (value as DateRangeOption) : "30d"
}

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>
}) {
  const { range: rangeParam } = await searchParams
  const range = parseDateRange(rangeParam)

  const supabase = await createClient()
  const [
    products,
    stats,
    pipelineStats,
    outreachStats,
    responseStats,
    opportunityResponseStats,
    activities,
    leadsOverTime,
    leadsByIndustry,
    outreachActivity,
  ] = await Promise.all([
    listProducts(supabase),
    getOverviewStats(supabase),
    getPipelineStats(supabase),
    getOutreachStats(supabase),
    getResponseStats(supabase),
    getOpportunityResponseStats(supabase),
    listRecentActivities(supabase, 10),
    getLeadsOverTimeStats(supabase, range),
    getLeadsByIndustryStats(supabase, range),
    getOutreachActivityStats(supabase, range),
  ])
  const pipelineStatusRanked = rankPipelineStatusCounts(pipelineStats.statusCounts)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Growth overview</h1>
        <p className="text-sm text-muted-foreground">
          What&apos;s happening across Zviko Labs and the Dating App right now.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Find your next leads</CardTitle>
          <CardDescription>
            Describe who you&apos;re looking for in plain language - the Growth Engine searches, researches, and
            scores matching businesses for you to review.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action="/leads" method="GET" className="flex flex-col gap-2 sm:flex-row">
            <Input
              name="q"
              aria-label="Describe the businesses you're looking for"
              placeholder="e.g. Find gyms in Harare that don't have a website"
              className="flex-1"
            />
            <Button type="submit" className="shrink-0 gap-1.5">
              <Search className="size-4" />
              Find leads
            </Button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {LEAD_SEARCH_EXAMPLES.map((example) => (
              <Link
                key={example}
                href={`/leads?q=${encodeURIComponent(example)}`}
                className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {example}
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Products" value={stats.totalProducts} />
        <StatCard label="Total campaigns" value={stats.totalCampaigns} />
        <StatCard label="Active campaigns" value={stats.activeCampaigns} />
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Zviko Labs pipeline</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Total prospects" value={pipelineStats.totalProspects} />
          <StatCard label="New (this range)" value={leadsOverTime.reduce((sum, point) => sum + point.count, 0)} />
          <StatCard label="Qualified" value={pipelineStats.statusCounts.QUALIFIED} />
          <StatCard label="Contacted" value={responseStats.uniqueContactedCount} />
          <StatCard label="Responded" value={responseStats.uniqueRespondedCount} />
          <StatCard label="Drafts awaiting review" value={outreachStats.draftsAwaitingReview} />
        </div>
        <div className="mt-3 flex flex-col gap-1">
          {pipelineStats.highValueUncontactedCount > 0 && (
            <p className="text-sm">
              <Link href="/prospects?status=NEW&sort=score_desc" className="text-primary hover:underline">
                {pipelineStats.highValueUncontactedCount} high-scoring prospect
                {pipelineStats.highValueUncontactedCount === 1 ? "" : "s"} haven&apos;t been contacted yet
              </Link>
            </p>
          )}
          {outreachStats.draftsAwaitingReview > 0 && (
            <p className="text-sm">
              <Link href="/prospects?needs_review=on" className="text-primary hover:underline">
                {outreachStats.draftsAwaitingReview} outreach draft{outreachStats.draftsAwaitingReview === 1 ? "" : "s"}{" "}
                need review
              </Link>
            </p>
          )}
        </div>
      </div>

      {responseStats.needsResponseCount > 0 && (
        <Card className="border-warning/50 bg-warning/5">
          <CardContent className="flex items-center gap-3 py-4">
            <span className="text-2xl">🔴</span>
            <div>
              <p className="text-lg font-semibold">
                {responseStats.needsResponseCount} lead{responseStats.needsResponseCount === 1 ? "" : "s"} need
                {responseStats.needsResponseCount === 1 ? "s" : ""} your response
              </p>
              <Link href="/responses?status=WAITING_FOR_US" className="text-sm text-primary hover:underline">
                View them
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Trends</h2>
          <DateRangeFilter value={range} />
        </div>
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
              <div className="grid grid-cols-3 gap-3">
                <StatCard label="Sent via WhatsApp" value={outreachStats.messagesSentByChannel.WHATSAPP} />
                <StatCard label="Sent via Email" value={outreachStats.messagesSentByChannel.EMAIL} />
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
                emptyDescription="Try a wider date range, or discover some leads from the search box above."
                valueLabel="Leads"
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Sales &amp; outreach intelligence</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="With opportunities" value={outreachStats.prospectsWithOpportunities} />
          <StatCard label="Ready for outreach" value={outreachStats.prospectsReadyForOutreach} />
          <StatCard label="Approved drafts" value={outreachStats.approvedDrafts} />
          <StatCard label="High-priority opportunities" value={outreachStats.highPriorityOpportunities} />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Responses</h2>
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {products.map((product) => (
          <Card key={product.id}>
            <CardHeader>
              <CardTitle className="text-base">{product.name}</CardTitle>
              <CardDescription>{product.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {stats.campaignsByProduct[product.id] ?? 0} campaign
                {(stats.campaignsByProduct[product.id] ?? 0) === 1 ? "" : "s"} ·{" "}
                <Link href={`/products/${product.slug}`} className="text-primary hover:underline">
                  View product
                </Link>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What should I do next?</CardTitle>
          <CardDescription>AI-generated growth recommendations, grounded in real data.</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={Sparkles}
            title="Not available yet"
            description="The AI Growth Advisor (Phase 8) synthesizes recommendations across leads, campaigns, and conversion data. It isn't built yet - the high-scoring-prospects nudge above is a real computed count, not an AI recommendation."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityFeed activities={activities} />
        </CardContent>
      </Card>
    </div>
  )
}
