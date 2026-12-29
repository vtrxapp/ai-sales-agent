import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import type { Status } from "@/lib/labels"
import { cn } from "@/lib/utils"

// One chip per status. What each status means is decided in lib/labels.ts.
const badgeVariants = cva(
  "inline-flex min-h-[30px] w-fit shrink-0 items-center gap-1.5 rounded-full px-3 text-note font-semibold",
  {
    variants: {
      variant: {
        progress: "bg-progress text-on-progress",
        done: "bg-done text-on-done",
        attention: "bg-attention text-on-attention",
        problem: "bg-problem text-on-problem",
        neutral: "bg-neutral text-on-neutral",
        // Older names, on screens that haven't been redesigned yet.
        default: "bg-progress text-on-progress",
        secondary: "bg-neutral text-on-neutral",
        destructive: "bg-problem text-on-problem",
        success: "bg-done text-on-done",
        warning: "bg-attention text-on-attention",
        outline: "bg-neutral text-on-neutral",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

/** A status chip, straight from lib/labels.ts. */
function StatusChip({ status, className }: { status: Status; className?: string }) {
  return (
    <Badge variant={status.tone} className={className}>
      {status.label}
    </Badge>
  )
}

export { Badge, StatusChip, badgeVariants }
