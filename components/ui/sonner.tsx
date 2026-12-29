"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// Only for quick successes: anything that went wrong is said beside the
// button it is about. The rest of the look is in globals.css.
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      style={
        {
          "--normal-bg": "var(--done-bg)",
          "--normal-text": "var(--done-text)",
          "--normal-border": "transparent",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
