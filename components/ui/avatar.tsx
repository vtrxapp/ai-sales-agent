import { cn } from "@/lib/utils"

/** Up to two letters: "Mbare Fresh Produce" is "MF". */
export function initials(name: string | null | undefined): string {
  const words = (name ?? "").split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("")
}

// Initials on a tint. Decorative: the name is always written beside it.
export function Avatar({
  name,
  tone = "tint",
  className,
}: {
  name: string | null
  /** "accent" when something has to be done about them; "night" on ink. */
  tone?: "tint" | "accent" | "night"
  className?: string
}) {
  const tones = { tint: "bg-tint text-ink", accent: "bg-accent text-on-accent", night: "bg-white/10 text-on-night" }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-note font-semibold",
        tones[tone],
        className
      )}
    >
      {initials(name)}
    </span>
  )
}
