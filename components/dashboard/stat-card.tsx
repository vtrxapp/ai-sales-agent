import Link from "next/link"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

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
    "flex h-full flex-col gap-2 rounded-container border border-border bg-card p-4 text-card-foreground shadow-card sm:p-5",
    href && "transition-[border-color,transform] hover:border-primary/50 active:scale-[0.99] motion-reduce:active:scale-100"
  )
  const body = (
    <>
      <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        {label}
        {Icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon aria-hidden="true" className="size-4" />
          </span>
        )}
      </span>
      <span className="mt-auto text-3xl font-semibold tabular-nums tracking-tight">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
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
