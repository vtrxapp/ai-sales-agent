import Link from "next/link"

import type { BusinessListItem } from "@/lib/services/business-service"
import { Constants, type Enums } from "@/lib/types/database.types"
import { Badge } from "@/components/ui/badge"
import { StatusControl } from "@/components/prospects/status-control"
import { pipelineStatusLabel } from "@/lib/labels"

// The former standalone /pipeline page, now the "Board" view of
// /prospects (components/shell relocated it out of the sidebar - see
// lib/nav.ts). Unlike the old page, this respects whatever filters the
// Prospects page already applied, instead of always showing every business.
export function BoardView({ businesses }: { businesses: BusinessListItem[] }) {
  const columns = Constants.public.Enums.pipeline_status.map((status) => ({
    status,
    businesses: businesses.filter((b) => b.pipeline_status === status),
  }))

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {columns.map((column) => (
        <div key={column.status} className="flex w-72 shrink-0 flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">{pipelineStatusLabel(column.status)}</h2>
            <Badge variant="secondary">{column.businesses.length}</Badge>
          </div>
          <div className="flex flex-col gap-2">
            {column.businesses.length === 0 ? (
              <p className="rounded-container border border-dashed border-border p-4 text-xs text-muted-foreground">
                Nothing here
              </p>
            ) : (
              column.businesses.map((business) => <BoardCard key={business.id} business={business} />)
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function BoardCard({ business }: { business: BusinessListItem }) {
  return (
    <div className="flex flex-col gap-2 rounded-container border border-border bg-card p-3">
      <Link href={`/prospects/${business.id}`} className="font-medium hover:underline">
        {business.name}
      </Link>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {business.industry && <span>{business.industry}</span>}
        {business.lead_score && (
          <Badge variant="outline" className="text-[10px]">
            {business.lead_score.total_score}/100
          </Badge>
        )}
      </div>
      <StatusControl businessId={business.id} currentStatus={business.pipeline_status as Enums<"pipeline_status">} />
    </div>
  )
}
