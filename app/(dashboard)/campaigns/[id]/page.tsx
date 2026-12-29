import Link from "next/link"
import { notFound } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import { getCampaignById } from "@/lib/services/campaign-service"
import { listRecentActivities } from "@/lib/services/activity-service"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { StatusChip } from "@/components/ui/badge"
import { Fact, PageHeader, Section } from "@/components/ui/page"
import { harareDate } from "@/lib/dates"
import { CAMPAIGN_TYPE_LABELS, statusOf } from "@/lib/labels"

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const campaign = await getCampaignById(supabase, id)

  if (!campaign) notFound()

  const activities = await listRecentActivities(supabase, 20, { campaignId: campaign.id })

  // Left empty by whoever made it, which isn't the same as "not known".
  const facts: [string, React.ReactNode][] = [
    [
      "Product",
      campaign.products && (
        <Link
          href={`/products/${campaign.products.slug}`}
          className="-my-2.5 inline-block py-2.5 font-medium text-link hover:text-link-hover"
        >
          {campaign.products.name}
        </Link>
      ),
    ],
    ["Kind of campaign", CAMPAIGN_TYPE_LABELS[campaign.campaign_type]],
    ["Goal", campaign.objective],
    ["Who it's for", campaign.target_audience],
    ["Where", campaign.target_location],
    ["Budget", campaign.budget ? `$${Number(campaign.budget).toLocaleString("en-US")}` : null],
    ["Starts", harareDate(campaign.start_date)],
    ["Ends", harareDate(campaign.end_date)],
  ]

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={campaign.name}
        back={{ href: "/campaigns", label: "Campaigns" }}
        description={<StatusChip status={statusOf("campaign", campaign.status)} />}
      />
      <Section title="Details" id="details">
        <dl className="grid gap-5 sm:grid-cols-2">
          {facts.map(([label, value]) => (
            <Fact key={label} label={label}>
              {value || <span className="text-quiet">Not set</span>}
            </Fact>
          ))}
          {campaign.description && (
            <Fact label="Description" className="sm:col-span-2">
              <span className="block max-w-[65ch] whitespace-pre-wrap">{campaign.description}</span>
            </Fact>
          )}
        </dl>
      </Section>
      <Section title="Activity" id="activity">
        <ActivityFeed activities={activities} />
      </Section>
    </div>
  )
}
