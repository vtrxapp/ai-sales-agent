import * as React from "react"

import { cn } from "@/lib/utils"

// Fields have no border: white on a tinted page, tinted on a white card (see
// .field in globals.css).
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "field block w-full min-w-0 rounded-control px-4 text-base text-ink placeholder:text-quiet disabled:cursor-not-allowed disabled:opacity-60 min-h-13 py-3",
        className
      )}
      {...props}
    />
  )
}

export { Input }
