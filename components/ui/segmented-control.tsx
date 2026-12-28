"use client"

import { cn } from "@/lib/utils"

/** Two to four choices in a pill, with a thumb that slides to the one picked. */
export function SegmentedControl<Key extends string>({
  label,
  options,
  value,
  onChange,
  onPage = false,
  className,
}: {
  label: string
  options: readonly { key: Key; label: string }[]
  value: Key
  onChange: (key: Key) => void
  /** White track on a tinted page; tinted track on a white card. */
  onPage?: boolean
  className?: string
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.key === value)
  )
  return (
    <div role="group" aria-label={label} className={cn("rounded-full p-1", onPage ? "bg-card" : "bg-tint", className)}>
      <div className="relative grid auto-cols-fr grid-flow-col">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-full bg-solid transition-transform duration-[280ms] ease-soft"
          style={{ width: `${100 / options.length}%`, transform: `translateX(${index * 100}%)` }}
        />
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={option.key === value}
            onClick={() => onChange(option.key)}
            className={cn(
              "relative min-h-11 rounded-full px-1 text-note font-semibold min-[360px]:px-3 sm:text-body",
              option.key === value ? "text-on-solid" : "text-ink"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
