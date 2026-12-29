import Link from "next/link"
import { Plus } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { listCampaigns } from "@/lib/services/campaign-service"
import { CampaignList } from "@/components/campaigns/campaign-list"
import { Button } from "@/components/ui/button"
import { Empty, PageHeader } from "@/components/ui/page"

export default async function CampaignsPage() {
  const supabase = await createClient()
  const campaigns = await listCampaigns(supabase)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Campaigns"
        description="What you're trying to do for each product, and who it's for."
        actions={
          <Button asChild>
            <Link href="/campaigns/new">
              <Plus aria-hidden />
              New campaign
            </Link>
          </Button>
        }
      />
      {campaigns.length > 0 ? (
        <CampaignList campaigns={campaigns} showProduct />
      ) : (
        <div className="rounded-card bg-card p-5 sm:p-6">
          <Empty hint="Make the first one to keep its goal, audience and dates in one place.">No campaigns yet</Empty>
        </div>
      )}
    </div>
  )
}
