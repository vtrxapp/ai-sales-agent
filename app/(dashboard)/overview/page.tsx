import Form from "next/form"
import Link from "next/link"
import { ArrowRight, ChartPie, Search, Sparkles } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { listProducts } from "@/lib/services/product-service"
import {
  getOverviewStats,
  getPipelineStats,
  getOutreachStats,
  getResponseStats,
  getLeadsOverTimeStats,
} from "@/lib/services/analytics-service"
import { listRecentActivities } from "@/lib/services/activity-service"
import { LEAD_SEARCH_EXAMPLES } from "@/lib/lead-search-examples"
import { StatCard } from "@/components/dashboard/stat-card"
import { Suggestions, type Suggestion } from "@/components/dashboard/suggestions"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { EmptyState } from "@/components/dashboard/empty-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export default async function OverviewPage() {
  const supabase = await createClient()
  const [products, stats, pipelineStats, outreachStats, responseStats, activities, leadsOverTime] =
    await Promise.all([
      listProducts(supabase),
      getOverviewStats(supabase),
      getPipelineStats(supabase),
      getOutreachStats(supabase),
      getResponseStats(supabase),
      listRecentActivities(supabase, 10),
      // Fixed 30-day window for the headline numbers; Dashboards has the picker.
      getLeadsOverTimeStats(supabase, "30d"),
    ])

  const newLeadsThisWeek = leadsOverTime.at(-1)?.count ?? 0
  const suggestions: Suggestion[] = []
  if (responseStats.needsResponseCount > 0) {
    suggestions.push({
      id: "needs-response",
      text: `${responseStats.needsResponseCount} lead${responseStats.needsResponseCount === 1 ? "" : "s"} need${
        responseStats.needsResponseCount === 1 ? "s" : ""
      } your response`,
      href: "/responses?status=WAITING_FOR_US",
    })
  }
  if (outreachStats.draftsAwaitingReview > 0) {
    suggestions.push({
      id: "drafts-awaiting-review",
      text: `${outreachStats.draftsAwaitingReview} outreach draft${
        outreachStats.draftsAwaitingReview === 1 ? "" : "s"
      } need review`,
      href: "/prospects?needs_review=on",
    })
  }
  if (pipelineStats.highValueUncontactedCount > 0) {
    suggestions.push({
      id: "high-value-uncontacted",
      text: `${pipelineStats.highValueUncontactedCount} high-scoring prospect${
        pipelineStats.highValueUncontactedCount === 1 ? "" : "s"
      } haven't been contacted yet`,
      href: "/prospects?status=NEW&sort=score_desc",
    })
  }
  if (newLeadsThisWeek > 0) {
    suggestions.push({
      id: "new-leads-this-week",
      text: `${newLeadsThisWeek} new lead${newLeadsThisWeek === 1 ? "" : "s"} discovered this week`,
      href: "/prospects?sort=discovered_desc",
    })
  }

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
          <Form action="/leads" className="flex flex-col gap-2 sm:flex-row">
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
          </Form>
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

      <Suggestions items={suggestions} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Products" value={stats.totalProducts} />
        <StatCard label="Total campaigns" value={stats.totalCampaigns} />
        <StatCard label="Active campaigns" value={stats.activeCampaigns} />
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Zviko Labs pipeline</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Total prospects" value={pipelineStats.totalProspects} />
          <StatCard label="New (last 30 days)" value={leadsOverTime.reduce((sum, point) => sum + point.count, 0)} />
          <StatCard label="Good fit" value={pipelineStats.statusCounts.QUALIFIED} />
          <StatCard label="Contacted" value={responseStats.uniqueContactedCount} />
          <StatCard label="Responded" value={responseStats.uniqueRespondedCount} />
          <StatCard label="Drafts awaiting review" value={outreachStats.draftsAwaitingReview} />
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col items-start justify-between gap-3 pt-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ChartPie className="size-4" />
            </span>
            <div>
              <p className="text-sm font-medium">Charts, trends and response rates</p>
              <p className="text-sm text-muted-foreground">
                Leads over time, pipeline by status, outreach activity and reply rates are on Dashboards.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5">
            <Link href="/dashboards">
              Open Dashboards
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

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
          <CardDescription>Personalised AI suggestions are planned but not built yet.</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={Sparkles}
            title="Not available yet"
            description="For now, use the suggestions near the top of this page - they come from real counts of your leads, drafts and replies."
          />
        </CardContent>
      </Card>

      <Card id="activity" className="scroll-mt-6">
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
