import Link from "next/link"

import { StatusControl } from "@/components/prospects/status-control"
import { pipelineStatusLabel, scoreWords } from "@/lib/labels"
import type { ProspectRow } from "@/lib/prospect-row"
import { Constants, type Enums } from "@/lib/types/database.types"
import { cn } from "@/lib/utils"

// One column per stage. With room, they stand side by side in an area that
// slides by itself; a phone shows one stage, and the chips above switch.
export function BoardView({
  businesses,
  only,
  phoneStage,
}: {
  businesses: ProspectRow[]
  /** The stage chosen, when there is one: just that column. */
  only: Enums<"pipeline_status"> | null
  phoneStage: Enums<"pipeline_status">
}) {
  const stages = only ? [only] : Constants.public.Enums.pipeline_status
  return (
    <div
      role="region"
      aria-label="Board"
      tabIndex={0}
      className="relative rounded-card md:-mx-2 md:flex md:items-start md:gap-3 md:overflow-x-auto md:px-2 md:pb-3"
    >
      {stages.map((stage) => {
        const here = businesses.filter((business) => business.pipeline_status === stage)
        return (
          <section
            key={stage}
            aria-label={`${pipelineStatusLabel(stage)}, ${here.length}`}
            className={cn(
              "md:shrink-0 md:rounded-card md:bg-tint md:p-3",
              only ? "md:w-full" : "md:w-72",
              stage !== phoneStage && "max-md:hidden"
            )}
          >
            <h2 className="flex items-baseline justify-between gap-3 px-2 pb-3 text-heading font-semibold max-md:hidden">
              {pipelineStatusLabel(stage)}
              <span className="text-body font-normal text-quiet tabular-nums">{here.length}</span>
            </h2>
            {here.length === 0 ? (
              <p className="rounded-control px-2 py-3 text-body text-quiet">Nobody at this stage</p>
            ) : (
              <ul className={cn("grid gap-2", only && "md:grid-cols-2 xl:grid-cols-3")}>
                {here.map((business) => (
                  <Card key={business.id} business={business} />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

function Card({ business }: { business: ProspectRow }) {
  return (
    <li className="flex flex-col gap-3 rounded-control bg-card p-4">
      <div>
        <Link
          href={`/prospects/${business.id}`}
          className="-my-3 block py-3 text-row font-semibold break-words hover:underline"
        >
          {business.name}
        </Link>
        {business.industry && <p className="text-note text-quiet">{business.industry}</p>}
        <p className="mt-1 text-note">
          {business.lead_score ? (
            <>Lead score {scoreWords(business.lead_score.total_score, business.lead_score.classification)}</>
          ) : (
            <span className="text-quiet">Not scored</span>
          )}
        </p>
      </div>
      <StatusControl
        businessId={business.id}
        currentStatus={business.pipeline_status}
        className="mt-auto [&_select]:w-full"
      />
    </li>
  )
}
