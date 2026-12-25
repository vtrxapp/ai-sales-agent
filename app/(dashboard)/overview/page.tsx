import Form from "next/form"
import Link from "next/link"
import { ArrowRight, BadgeCheck, Building2, MessageCircle, Search, Send } from "lucide-react"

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
import { PipelineStages } from "@/components/dashboard/pipeline-stages"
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
      text: `${pipelineStats.highValueUncontactedCount} top prospect${
        pipelineStats.highValueUncontactedCount === 1 ? "" : "s"
      } not contacted yet`,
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

  const { totalProspects, statusCounts } = pipelineStats
  const newLast30Days = leadsOverTime.reduce((sum, point) => sum + point.count, 0)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Growth overview</h1>
        <p className="text-sm text-muted-foreground">
          What&apos;s happening across ZvikoLabz and the Dating App right now.
        </p>
      </div>

      <Suggestions items={suggestions} />

      <Card className="bg-linear-to-br from-primary/15 via-card to-card">
        <CardHeader>
          <CardTitle className="text-lg">Find your next customers</CardTitle>
          <CardDescription>
            Describe them in plain language. AI searches the web and gives you matching businesses to review.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form action="/leads" className="flex flex-col gap-2 sm:flex-row">
            <Input
              name="q"
              aria-label="Describe the businesses you're looking for"
              placeholder="e.g. Gyms in Harare without a website"
              className="h-11 flex-1 bg-card"
            />
            <Button type="submit" className="h-11 shrink-0 gap-1.5 px-5">
              <Search className="size-4" />
              Find leads
            </Button>
          </Form>
          <div className="mt-3 flex flex-wrap gap-2">
            {LEAD_SEARCH_EXAMPLES.map((example) => (
              <Link
                key={example}
                href={`/leads?q=${encodeURIComponent(example)}`}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                {example}
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Prospects"
          value={totalProspects}
          hint={`${newLast30Days} new in 30 days`}
          icon={Building2}
          href="/prospects"
        />
        <StatCard
          label="Good fit"
          value={statusCounts.QUALIFIED}
          hint="Ready to contact"
          icon={BadgeCheck}
          href="/prospects?status=QUALIFIED"
        />
        <StatCard
          label="Contacted"
          value={responseStats.uniqueContactedCount}
          hint="Got a message"
          icon={Send}
          href="/outreach"
        />
        <StatCard
          label="Replied"
          value={responseStats.uniqueRespondedCount}
          hint={
            responseStats.responseRate !== null
              ? `${responseStats.responseRate}% reply rate`
              : responseStats.uniqueRespondedCount > 0
                ? "No reply rate yet"
                : "No replies yet"
          }
          icon={MessageCircle}
          href="/responses"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-base">Your pipeline</CardTitle>
              <Link href="/dashboards" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                Dashboards
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <CardDescription>Where each prospect is now. Tap a stage to see who&apos;s in it.</CardDescription>
          </CardHeader>
          <CardContent>
            <PipelineStages counts={statusCounts} />
          </CardContent>
        </Card>

        <Card id="activity" className="scroll-mt-20 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityFeed activities={activities} />
          </CardContent>
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold">Products</h2>
          <p className="text-sm text-muted-foreground">
            {stats.activeCampaigns} of {stats.totalCampaigns} campaign{stats.totalCampaigns === 1 ? "" : "s"} active
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="flex flex-col gap-1.5 rounded-container border border-border bg-card p-(--card-pad) shadow-card transition-colors hover:border-primary/50"
            >
              <span className="font-semibold">{product.name}</span>
              <span className="text-sm text-muted-foreground">{product.description}</span>
              <span className="mt-2 text-sm text-muted-foreground">
                {stats.campaignsByProduct[product.id] ?? 0} campaign
                {(stats.campaignsByProduct[product.id] ?? 0) === 1 ? "" : "s"}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
