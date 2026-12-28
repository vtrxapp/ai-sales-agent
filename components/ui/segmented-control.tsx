"use client"

import { useLayoutEffect, useRef, useState } from "react"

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
  // Buttons are as wide as their words, so the thumb is measured. Until it is
  // (the first paint), the picked button is simply filled in.
  const track = useRef<HTMLDivElement>(null)
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null)
  useLayoutEffect(() => {
    const element = track.current
    if (!element) return
    const measure = () => {
      const picked = element.querySelector<HTMLElement>('[aria-pressed="true"]')
      setThumb(picked && picked.offsetWidth ? { left: picked.offsetLeft, width: picked.offsetWidth } : null)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [value, options.length])

  return (
    <div role="group" aria-label={label} className={cn("rounded-full p-1", onPage ? "bg-card" : "bg-tint", className)}>
      <div ref={track} className="relative flex">
        {thumb && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 rounded-full bg-solid transition-[transform,width] duration-[280ms] ease-soft"
            style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
          />
        )}
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={option.key === value}
            onClick={() => onChange(option.key)}
            className={cn(
              "relative min-h-11 flex-auto rounded-full px-1.5 text-note font-semibold whitespace-nowrap min-[375px]:px-3 sm:px-4 sm:text-body",
              option.key === value ? "text-on-solid" : "text-ink",
              option.key === value && !thumb && "bg-solid"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
