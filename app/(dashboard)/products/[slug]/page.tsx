import Link from "next/link"
import { notFound } from "next/navigation"
import { Plus } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { getProductBySlug } from "@/lib/services/product-service"
import { listCampaigns } from "@/lib/services/campaign-service"
import { CampaignList } from "@/components/campaigns/campaign-list"
import { Button } from "@/components/ui/button"
import { Empty, PageHeader } from "@/components/ui/page"

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()
  const product = await getProductBySlug(supabase, slug)

  if (!product) notFound()

  const campaigns = await listCampaigns(supabase, { productId: product.id })

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={product.name}
        description={product.description}
        back={{ href: "/products", label: "Products" }}
        actions={
          <Button asChild>
            <Link href={`/campaigns/new?product=${product.id}`}>
              <Plus aria-hidden />
              New campaign
            </Link>
          </Button>
        }
      />
      {campaigns.length > 0 ? (
        <CampaignList campaigns={campaigns} />
      ) : (
        <div className="rounded-card bg-card p-5 sm:p-6">
          <Empty hint="Make the first one to keep its goal, audience and dates in one place.">
            No campaigns for {product.name} yet
          </Empty>
        </div>
      )}
    </div>
  )
}
