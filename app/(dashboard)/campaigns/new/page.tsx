import { createClient } from "@/lib/supabase/server"
import { listProducts } from "@/lib/services/product-service"
import { CampaignForm } from "@/components/campaigns/campaign-form"
import { PageHeader } from "@/components/ui/page"

export default async function NewCampaignPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>
}) {
  const { product } = await searchParams
  const supabase = await createClient()
  const products = await listProducts(supabase)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="New campaign"
        description="It's saved as a draft. Nothing is sent. Changing a campaign afterwards isn't built yet."
        back={{ href: "/campaigns", label: "Campaigns" }}
      />
      <CampaignForm products={products} defaultProductId={product} />
    </div>
  )
}
