import { createClient } from "@/lib/supabase/server"
import { listProducts } from "@/lib/services/product-service"
import { CampaignForm } from "@/components/campaigns/campaign-form"

export default async function NewCampaignPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>
}) {
  const { product } = await searchParams
  const supabase = await createClient()
  const products = await listProducts(supabase)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New campaign</h1>
        <p className="text-sm text-muted-foreground">
          A new campaign is saved as a draft. Changing that isn&apos;t built yet.
        </p>
      </div>
      <CampaignForm products={products} defaultProductId={product} />
    </div>
  )
}
