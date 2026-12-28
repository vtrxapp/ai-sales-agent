import { cn } from "@/lib/utils"

/**
 * A bar that stays in reach at the bottom of a list while something in it is
 * chosen: what is chosen, what can be done with it, and what that means.
 * Put it last inside the box that holds the list. Placed by .ink-bar in
 * globals.css, clear of the phone's own bar.
 */
export function InkBar({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("ink-bar on-ink animate-rise rounded-card bg-night p-3 pl-5 text-on-night sm:p-4 sm:pl-6", className)}
    >
      {children}
    </div>
  )
}
