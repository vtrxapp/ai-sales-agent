import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field block w-full min-w-0 rounded-control px-4 text-base text-ink placeholder:text-quiet disabled:cursor-not-allowed disabled:opacity-60 min-h-24 py-3 leading-relaxed",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
