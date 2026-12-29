import Link from "next/link"

import { FilterPending } from "@/components/shell/nav-pending"
import type { DateRangeOption } from "@/lib/services/analytics-service"
import { cn } from "@/lib/utils"

const RANGE_OPTIONS: { value: DateRangeOption; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "all", label: "All time" },
]

export function DateRangeFilter({ value, basePath }: { value: DateRangeOption; basePath: string }) {
  return (
    <div className="flex w-fit max-w-full rounded-full bg-card p-1" role="group" aria-label="Date range">
      {RANGE_OPTIONS.map((option) => (
        <Link
          key={option.value}
          href={option.value === "30d" ? basePath : `${basePath}?range=${option.value}`}
          prefetch
          scroll={false}
          className={cn(
            "relative flex min-h-11 items-center rounded-full px-2.5 text-note font-semibold whitespace-nowrap min-[375px]:px-3.5 sm:px-4 sm:text-body",
            option.value === value
              ? "bg-solid text-on-solid"
              : "text-ink hover:bg-ink/7"
          )}
          aria-current={option.value === value ? "true" : undefined}
        >
          {option.label}
          <FilterPending />
        </Link>
      ))}
    </div>
  )
}
