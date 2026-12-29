import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { StatusChip } from "@/components/ui/badge"
import { harareDate } from "@/lib/dates"
import { CAMPAIGN_TYPE_LABELS, plural, statusOf } from "@/lib/labels"
import type { CampaignWithProduct } from "@/lib/services/campaign-service"

/** Campaigns, newest first. The whole row opens one. */
export function CampaignList({ campaigns, showProduct = false }: { campaigns: CampaignWithProduct[]; showProduct?: boolean }) {
  return (
    <>
      <p className="px-1 text-body text-quiet">{plural(campaigns.length, "campaign")}, newest first</p>
      <ul className="divide-y divide-hairline overflow-hidden rounded-card bg-card">
        {campaigns.map((campaign) => (
          <li key={campaign.id}>
            <Link href={`/campaigns/${campaign.id}`} className="flex items-center gap-4 p-5 hover:bg-paper sm:px-6">
              <span className="min-w-0 flex-1">
                <span className="block text-row font-semibold break-words">{campaign.name}</span>
                <span className="block text-body text-quiet">
                  {[showProduct && campaign.products?.name, CAMPAIGN_TYPE_LABELS[campaign.campaign_type]]
                    .filter(Boolean)
                    .join(", ")}
                </span>
                <span className="block text-note text-quiet">Made on {harareDate(campaign.created_at)}</span>
              </span>
              <StatusChip status={statusOf("campaign", campaign.status)} />
              <ChevronRight aria-hidden className="size-5 shrink-0 text-quiet max-sm:hidden" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
