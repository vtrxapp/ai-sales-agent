import Link from "next/link"

import { Empty } from "@/components/ui/page"
import { readableActivity } from "@/lib/activity-text"
import { harareWhen } from "@/lib/dates"
import { activityHref } from "@/lib/notifications"
import type { Tables } from "@/lib/types/database.types"

export function ActivityFeed({
  activities,
  linked = false,
}: {
  activities: Tables<"activities">[]
  /** Each line opens what it is about. Not needed on that business's own page. */
  linked?: boolean
}) {
  if (activities.length === 0) {
    return <Empty hint="Searches, research, messages and replies are listed here as they happen.">No activity yet</Empty>
  }

  return (
    <ul className="-mx-2 flex flex-col">
      {activities.map((activity) => {
        const href = linked ? activityHref(activity) : null
        const row = "flex flex-col gap-0.5 rounded-item px-2 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
        const body = (
          <>
            <span className="min-w-0 text-body">{readableActivity(activity.description)}</span>
            <span className="shrink-0 text-note text-quiet">{harareWhen(activity.created_at)}</span>
          </>
        )
        return (
          <li key={activity.id}>
            {href ? (
              <Link href={href} className={`${row} hover:bg-paper`}>
                {body}
              </Link>
            ) : (
              <div className={row}>{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
