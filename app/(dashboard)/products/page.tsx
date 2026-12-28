import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { listProducts } from "@/lib/services/product-service"
import { Empty, PageHeader } from "@/components/ui/page"

export default async function ProductsPage() {
  const supabase = await createClient()
  const products = await listProducts(supabase)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Products" description="What you're selling. Each one has its own campaigns." />
      {products.length === 0 && (
        <div className="rounded-card bg-card p-5 sm:p-6">
          <Empty>No products yet</Empty>
        </div>
      )}
      <ul className="grid gap-3 lg:grid-cols-2">
        {products.map((product) => (
          <li key={product.id}>
            <Link
              href={`/products/${product.slug}`}
              className="press flex h-full items-center gap-4 rounded-card bg-card p-5 hover:bg-card/70 sm:p-6"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-heading font-semibold break-words">{product.name}</span>
                {product.description && <span className="mt-1 block text-body text-quiet">{product.description}</span>}
                <span className="mt-3 block text-note text-quiet">{product.active ? "Active" : "Not active"}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-quiet" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
