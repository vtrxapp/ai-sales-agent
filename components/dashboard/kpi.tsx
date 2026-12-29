import Link from "next/link"

import { cn } from "@/lib/utils"

const TONES = {
  white: { card: "hover:bg-card/70", quiet: "text-quiet" },
  // Ink and accent only on a computer: on a phone the ink area and the "next"
  // card above already use them.
  ink: {
    card: "hover:bg-card/70 lg:bg-night lg:text-on-night lg:[--focus:var(--accent)] lg:hover:bg-night/90",
    quiet: "text-quiet lg:text-on-night-quiet",
  },
  accent: {
    card: "hover:bg-card/70 lg:bg-accent lg:text-on-accent lg:[--focus:var(--on-accent)] lg:hover:bg-accent/90",
    quiet: "text-quiet lg:text-on-accent/80",
  },
}

/** A headline figure. The whole card opens the list it was counted from. */
export function Kpi({
  label,
  value,
  note,
  href,
  tone = "white",
}: {
  label: string
  value: number | string
  note: string
  href: string
  tone?: keyof typeof TONES
}) {
  return (
    <Link
      href={href}
      className={cn(
        "press flex min-h-34 min-w-0 flex-col justify-between gap-4 rounded-card bg-card p-4 text-ink sm:p-5",
        TONES[tone].card
      )}
    >
      <span className="text-body font-medium">{label}</span>
      <span className="flex flex-col gap-2 xl:flex-row xl:items-end xl:justify-between xl:gap-4">
        <span className="text-[2.25rem] leading-[0.95] font-semibold tracking-[-0.045em] tabular-nums sm:text-[3.25rem]">
          {typeof value === "number" ? value.toLocaleString("en-US") : value}
        </span>
        <span className={cn("text-note xl:text-right", TONES[tone].quiet)}>{note}</span>
      </span>
    </Link>
  )
}
