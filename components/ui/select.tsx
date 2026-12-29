import * as React from "react"

import { cn } from "@/lib/utils"

// Keeps the phone's own list, with the app's own arrow (see select.field).
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "field block w-full min-w-0 rounded-control px-4 text-base text-ink placeholder:text-quiet disabled:cursor-not-allowed disabled:opacity-60 min-h-13 py-3",
        className
      )}
      {...props}
    />
  )
}

export { Select }
