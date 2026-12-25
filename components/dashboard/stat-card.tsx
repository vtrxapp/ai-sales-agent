import Link from "next/link"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

// Label, number and hint each stay on one line so every card in a row lines
// up. Keep labels to about 16 characters: anything longer is cut with "...".
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
}: {
  label: string
  value: string | number
  hint?: string
  icon?: LucideIcon
  /** Where the people behind this number are listed. */
  href?: string
}) {
  const className = cn(
    "flex h-full min-w-0 flex-col gap-1 rounded-container border border-border bg-card p-4 text-card-foreground shadow-card sm:p-5",
    href && "transition-[border-color,transform] hover:border-primary/50 active:scale-[0.99] motion-reduce:active:scale-100"
  )
  const body = (
    <>
      <span className="flex h-8 items-center justify-between gap-2 text-[13px] text-muted-foreground sm:text-sm">
        <span data-oneline className="truncate" title={label}>
          {label}
        </span>
        {Icon && (
          <span className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary min-[360px]:flex">
            <Icon aria-hidden="true" className="size-4" />
          </span>
        )}
      </span>
      <span data-oneline className="truncate text-3xl font-semibold tabular-nums tracking-tight" title={String(value)}>
        {value}
      </span>
      {hint && <span data-oneline className="truncate text-xs text-muted-foreground">{hint}</span>}
    </>
  )
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}
