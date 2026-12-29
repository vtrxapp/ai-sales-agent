import { cn } from "@/lib/utils"

// The app's only loading sign: three dots that pulse one after another, in
// the colour of the text around them. Decorative: the button or area they sit
// in says it is busy.
export function Dots({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("dots", className)}>
      <span />
      <span />
      <span />
    </span>
  )
}
