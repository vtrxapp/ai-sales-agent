import Link from "next/link"

import { LoopLine } from "@/components/shell/loop-line"
import { ProspectBrowser } from "@/components/prospects/prospect-browser"
import { ProspectSearch } from "@/components/prospects/prospect-search"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page"
import { readBusinessFilters, readSort } from "@/lib/prospect-filters"
import { toProspectRow } from "@/lib/prospect-row"
import { listBusinesses } from "@/lib/services/business-service"
import { createClient } from "@/lib/supabase/server"

export default async function ProspectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // A name repeated in the address (?q=a&q=b) arrives as a list: the first one counts.
  const params = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([name, value]) => {
      const first = Array.isArray(value) ? value[0] : value
      return first ? [[name, first]] : []
    })
  )
  // Stage and List/Board are applied in the browser from this list, so that
  // tapping them is instant and reads nothing again.
  const businesses = await listBusinesses(await createClient(), readBusinessFilters(params), readSort(params))

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Prospects"
        description="Every business you've saved, and where each one is."
        actions={
          <Button asChild variant="outline" size="sm" className="max-lg:hidden">
            <Link href="/leads">Find leads</Link>
          </Button>
        }
      />

      <LoopLine at={["study"]}>
        Everyone you&apos;ve saved. Open a business to research it, check its website and score it, then set its stage
        (for example Good fit) so you know who to write to first.
      </LoopLine>

      <ProspectSearch />
      <ProspectBrowser businesses={businesses.map(toProspectRow)} />
    </div>
  )
}
