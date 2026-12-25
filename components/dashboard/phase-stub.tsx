import type { LucideIcon } from "lucide-react"

import { EmptyState } from "@/components/dashboard/empty-state"

export function PhaseStub({
  title,
  icon,
  description,
}: {
  title: string
  icon: LucideIcon
  /** Build phase from PROJECT_AUDIT.md - kept for reference, not shown to users. */
  phase: number
  description: string
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      </div>
      <EmptyState
        icon={icon}
        title="Not built yet"
        description={description}
      />
    </div>
  )
}
