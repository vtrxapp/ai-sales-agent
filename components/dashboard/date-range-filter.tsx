import Link from "next/link"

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
    <div className="flex items-center gap-1 rounded-xl border border-border p-1" role="group" aria-label="Date range">
      {RANGE_OPTIONS.map((option) => (
        <Link
          key={option.value}
          href={option.value === "30d" ? basePath : `${basePath}?range=${option.value}`}
          className={cn(
            "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
            option.value === value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
          aria-current={option.value === value ? "true" : undefined}
        >
          {option.label}
        </Link>
      ))}
    </div>
  )
}
