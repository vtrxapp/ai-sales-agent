import { cn } from "@/lib/utils"

/** The one figure a question is answered with. */
export function MainFigure({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <p className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-[2.25rem] leading-none font-semibold tracking-[-0.045em] sm:text-[3.25rem]">{value}</span>
      <span className="min-w-0 text-body text-quiet">{children}</span>
    </p>
  )
}

/** A small heading over a short list or chart inside a question. */
export function Part({
  title,
  note,
  className,
  children,
}: {
  title: string
  note?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <h3 className="text-row font-semibold">{title}</h3>
      {note && <p className="mt-0.5 text-note text-quiet">{note}</p>}
      <div className="mt-2">{children}</div>
    </div>
  )
}

/** Named figures, one to a line, each with what it is out of when it is a rate. */
export function FigureList({ items }: { items: { label: string; value: string | number; of?: string }[] }) {
  return (
    <dl className="divide-y divide-hairline">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-4 py-2.5 text-body">
          <dt className="min-w-0">{item.label}</dt>
          <dd className="text-right">
            <span className="font-semibold tabular-nums">
              {typeof item.value === "number" ? item.value.toLocaleString("en-US") : item.value}
            </span>
            {item.of && <span className="text-note text-quiet">, {item.of}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Counts side by side, longest first. The figure is beside each bar, so this is its own text version. */
export function RankedBars({ items }: { items: { label: string; count: number }[] }) {
  const most = Math.max(1, ...items.map((item) => item.count))
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.label} className="text-body">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words">{item.label}</span>
            <span className="font-semibold tabular-nums">{item.count.toLocaleString("en-US")}</span>
          </span>
          <span aria-hidden="true" className="mt-1.5 block h-2 overflow-hidden rounded-full bg-tint">
            <span className="block h-full rounded-full bg-solid" style={{ width: `${(item.count / most) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  )
}
