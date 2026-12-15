import Link from "next/link"
import { Bell, ChevronRight } from "lucide-react"

export type Suggestion = {
  id: string
  text: string
  href: string
}

// One consistent place for every "you should look at this" nudge, computed
// from real counts (never fabricated/AI-generated) - replaces the
// previously scattered, differently-styled nudges on Overview and
// Responses with a single reusable panel.
//
// Styled to stand out from the neutral cards around it: solid amber edge,
// tinted background, a soft amber glow and a pulsing bell badge (the pulse
// is skipped for people who ask their device for reduced motion).
export function Suggestions({ items }: { items: Suggestion[] }) {
  if (items.length === 0) return null

  return (
    <section
      aria-labelledby="needs-attention-title"
      className="rounded-container border border-warning border-l-4 bg-warning/10 p-5 shadow-[0_0_28px_-8px_var(--warning)] dark:bg-warning/15"
    >
      <div className="flex items-center gap-3">
        <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-warning text-warning-foreground">
          <span
            aria-hidden
            className="absolute inset-0 rounded-full bg-warning opacity-60 motion-safe:animate-ping"
          />
          <Bell className="relative size-4" />
        </span>
        <h2 id="needs-attention-title" className="text-base font-semibold text-foreground">
          Needs your attention
        </h2>
        <span className="ml-auto rounded-full bg-warning px-2.5 py-0.5 text-xs font-semibold text-warning-foreground">
          {items.length}
        </span>
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="group flex items-center justify-between gap-3 rounded-xl border border-warning/40 bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-warning hover:bg-warning/10"
            >
              {item.text}
              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
