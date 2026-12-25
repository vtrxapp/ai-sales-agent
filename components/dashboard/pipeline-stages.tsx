import Link from "next/link"

import { pipelineStatusLabel } from "@/lib/labels"
import { Constants, type Enums } from "@/lib/types/database.types"

// Where every prospect is right now, in pipeline order. Each prospect is in
// exactly one stage, so these are counts, not conversion rates.
export function PipelineStages({ counts }: { counts: Record<Enums<"pipeline_status">, number> }) {
  const max = Math.max(1, ...Object.values(counts))

  return (
    <ul className="-mx-2 flex flex-col">
      {Constants.public.Enums.pipeline_status.map((status) => (
        <li key={status}>
          <Link
            href={`/prospects?status=${status}`}
            className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-muted"
          >
            <span className="text-muted-foreground">{pipelineStatusLabel(status)}</span>
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-chart-1"
                style={{ width: `${(counts[status] / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-medium tabular-nums">{counts[status]}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
