import Form from "next/form"
import Link from "next/link"
import { ArrowRight, ChevronRight, Search } from "lucide-react"

import { getCurrentProfile, requireSession } from "@/lib/dal"
import { displayName } from "@/lib/profile"
import { createClient } from "@/lib/supabase/server"
import { listProducts } from "@/lib/services/product-service"
import {
  countAwaitingApproval,
  getOverviewStats,
  getPipelineStats,
  getOutreachStats,
  getResponseStats,
  getLeadsOverTimeStats,
} from "@/lib/services/analytics-service"
import { listRecentActivities } from "@/lib/services/activity-service"
import { plural } from "@/lib/labels"
import { LEAD_SEARCH_EXAMPLES } from "@/lib/lead-search-examples"
import { needsYou, type NeedsYouItem } from "@/lib/needs-you"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { Kpi } from "@/components/dashboard/kpi"
import { PipelineStages } from "@/components/dashboard/pipeline-stages"
import { Button } from "@/components/ui/button"
import { Empty, Section } from "@/components/ui/page"

export default async function OverviewPage() {
  const supabase = await createClient()
  const [user, profile, products, stats, pipeline, outreach, awaitingApproval, responses, activities, leadsOverTime] =
    await Promise.all([
      requireSession(),
      getCurrentProfile(),
      listProducts(supabase),
      getOverviewStats(supabase),
      getPipelineStats(supabase),
      getOutreachStats(supabase),
      countAwaitingApproval(supabase),
      getResponseStats(supabase),
      listRecentActivities(supabase, 10),
      // Fixed 30-day window for the headline numbers; Dashboards has the picker.
      getLeadsOverTimeStats(supabase, "30d"),
    ])

  const { totalProspects, statusCounts } = pipeline
  const newLast30Days = leadsOverTime.reduce((sum, point) => sum + point.count, 0)
  const items = needsYou({
    replies: responses.needsResponseCount,
    toFix: outreach.draftsAwaitingReview,
    toApprove: awaitingApproval,
    topNotContacted: pipeline.highValueUncontactedCount,
    newThisWeek: leadsOverTime.at(-1)?.count ?? 0,
  })
  const next = items[0]

  return (
    <div>
      {/* On a phone this part is on the ink, and the page is a sheet over it. */}
      <div className="on-ink -mx-4 -mt-6 bg-night px-4 pb-14 text-on-night sm:-mx-6 sm:px-6 lg:mx-0 lg:mt-0 lg:bg-transparent lg:p-0 lg:pr-14 lg:text-ink lg:[--focus:inherit]">
        <h1 className="text-title-phone font-semibold sm:text-title">
          <span className="break-words lg:hidden">Hello, {displayName(profile?.full_name, user.email)}</span>
          <span className="hidden lg:inline">Overview</span>
        </h1>
        <p className="mt-2 hidden text-body text-quiet lg:block">
          {next ? `${next.text}.` : "Nothing is waiting for you right now."}
        </p>
        <div className="mt-4 lg:hidden">
          <NextCard item={next} />
        </div>
      </div>

      <div className="relative -mx-4 -mt-8 flex flex-col gap-3 rounded-t-sheet bg-page px-4 pt-5 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mt-4 lg:gap-4 lg:rounded-none lg:bg-transparent lg:p-0">
        <LeadSearchField />

        {items.length > 1 && (
          <section aria-labelledby="also-title" className="rounded-card bg-card p-5 lg:hidden">
            <h2 id="also-title" className="text-heading font-semibold">
              Also waiting
            </h2>
            <NeedsYouList items={items.slice(1)} />
          </section>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            label="Prospects"
            value={totalProspects}
            note={`${newLast30Days} new in 30 days`}
            href="/prospects"
            tone="ink"
          />
          <Kpi
            label="Replied"
            value={responses.uniqueRespondedCount}
            note={
              responses.responseRate !== null
                ? `${responses.responseRate}% of those you wrote to`
                : "No reply rate yet"
            }
            href="/responses"
            tone="accent"
          />
          <Kpi
            label="Good fit"
            value={statusCounts.QUALIFIED}
            note="Ready to contact"
            href="/prospects?status=QUALIFIED"
          />
          <Kpi label="Contacted" value={responses.uniqueContactedCount} note="Were sent a message" href="/outreach" />
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <Section title="Needs you" id="needs-you" className="hidden lg:block">
            {items.length > 0 ? (
              <NeedsYouList items={items} />
            ) : (
              <Empty hint="Replies, drafts to read and good prospects show here when they need a person.">
                You&apos;re up to date
              </Empty>
            )}
          </Section>
          <Section
            title="Your pipeline"
            id="pipeline"
            className="lg:col-span-2"
            note={totalProspects > 0 ? "Where each prospect is now" : undefined}
            action={
              <Link
                href="/dashboards"
                className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-link hover:text-link-hover"
              >
                Dashboards
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            }
          >
            {totalProspects > 0 ? (
              <PipelineStages counts={statusCounts} />
            ) : (
              <Empty hint="Search for businesses above, then save the ones you like.">No prospects yet</Empty>
            )}
          </Section>
        </div>

        <Section title="Recent activity" id="activity">
          <ActivityFeed activities={activities} linked />
        </Section>

        <Section
          title="Products"
          id="products"
          note={`${stats.activeCampaigns} of ${plural(stats.totalCampaigns, "campaign")} active`}
        >
          <ul className="-mx-2 grid sm:grid-cols-2">
            {products.map((product) => (
              <li key={product.id}>
                <Link
                  href={`/products/${product.slug}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-item px-2 py-2 hover:bg-paper"
                >
                  <span className="min-w-0">
                    <span className="block text-body font-semibold">{product.name}</span>
                    <span className="block text-note text-quiet">
                      {plural(stats.campaignsByProduct[product.id] ?? 0, "campaign")}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 shrink-0 text-quiet" />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  )
}

/** The one thing to do now, on a phone. */
function NextCard({ item }: { item: NeedsYouItem | undefined }) {
  if (!item) {
    return (
      <section aria-label="Next" className="rounded-hero bg-white/10 p-5">
        <p className="text-panel font-semibold">You&apos;re up to date.</p>
        <p className="mt-2 text-body text-on-night-quiet">Nothing is waiting for you. A good time to find someone new.</p>
        <Button asChild size="lg" className="mt-5 w-full">
          <Link href="/leads">Find leads</Link>
        </Button>
      </section>
    )
  }
  return (
    <section aria-labelledby="next-title" className="on-accent rounded-hero bg-accent p-5 text-on-accent">
      <p className="text-note font-semibold text-on-accent/80">Next</p>
      <h2 id="next-title" className="mt-1 text-hero font-semibold">
        {item.text}
      </h2>
      <Button asChild variant="ink" size="lg" className="mt-5 w-full">
        <Link href={item.href}>{item.action}</Link>
      </Button>
    </section>
  )
}

function NeedsYouList({ items }: { items: NeedsYouItem[] }) {
  return (
    <ul className="-mx-2 -mb-2 flex flex-col">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={item.href}
            className="press flex min-h-14 items-center justify-between gap-3 rounded-item px-2 py-2 text-body font-medium hover:bg-paper"
          >
            {item.text}
            <ChevronRight aria-hidden className="size-5 shrink-0 text-quiet" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function LeadSearchField() {
  return (
    <section aria-label="Find leads">
      {/* Only opens Find leads with the words filled in: nothing is spent here. */}
      <Form action="/leads" className="relative">
        <label htmlFor="lead-search" className="sr-only">
          Describe the businesses you&apos;re looking for
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-quiet max-sm:hidden"
        />
        <input
          id="lead-search"
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Who do you want to find?"
          className="field min-h-15 w-full rounded-full pr-16 pl-5 text-base text-ink placeholder:text-quiet sm:min-h-16 sm:pr-40 sm:pl-13 sm:text-[1.0625rem]"
        />
        <Button
          type="submit"
          variant="secondary"
          aria-label="Find leads"
          className="absolute top-1.5 right-1.5 max-sm:size-12 max-sm:p-0 sm:top-2 sm:right-2"
        >
          <Search aria-hidden className="sm:hidden" />
          <span className="max-sm:hidden">Find leads</span>
        </Button>
      </Form>
      <p className="mt-3 pl-1 text-note text-quiet lg:hidden">For example</p>
      <ul className="flex flex-col lg:mt-2 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5 max-lg:pl-1">
        <li className="hidden text-note text-quiet lg:block">For example:</li>
        {LEAD_SEARCH_EXAMPLES.map((example) => (
          <li key={example}>
            <Link
              href={`/leads?q=${encodeURIComponent(example)}`}
              className="inline-flex min-h-11 items-center text-note font-medium text-link hover:text-link-hover lg:min-h-8"
            >
              {example}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
