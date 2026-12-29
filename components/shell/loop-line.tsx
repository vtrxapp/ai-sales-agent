"use client"

import { useState } from "react"
import { CircleHelp } from "lucide-react"

import { SidePanel } from "@/components/ui/dialog"
import { LOOP, type LoopStep } from "@/lib/sales-loop"
import { cn } from "@/lib/utils"

/** Where this page sits in the job, on one line, with the full help a tap away. */
export function LoopLine({ at, children }: { at: LoopStep[]; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const first = LOOP.findIndex((step) => at.includes(step.key))
  const here = LOOP.filter((step) => at.includes(step.key))

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-note text-quiet lg:hidden">
        <span className="font-semibold text-ink">{here.map((step) => step.label).join(" and ")}</span>,{" "}
        <span className="whitespace-nowrap">
          {here.length > 1 ? `steps ${first + 1}-${first + here.length}` : `step ${first + 1}`} of {LOOP.length}
        </span>
      </p>
      <ol aria-label="Where you are" className="hidden flex-wrap items-center gap-x-4 text-note lg:flex">
        {LOOP.map((step) => {
          const current = at.includes(step.key)
          return (
            <li
              key={step.key}
              aria-current={current ? "step" : undefined}
              className={cn(
                "border-b-2 py-1",
                current ? "border-ink font-semibold text-ink" : "border-transparent text-quiet"
              )}
            >
              {step.label}
            </li>
          )
        })}
      </ol>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-my-1 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-2 text-note font-semibold text-link hover:text-link-hover"
      >
        <CircleHelp aria-hidden className="size-4" />
        How this works
      </button>
      <SidePanel open={open} onClose={() => setOpen(false)} title="How this works" closeOnBackdrop>
        <div className="rounded-control bg-tint p-4 text-body">
          <p className="font-semibold">On this page</p>
          <p className="mt-1">{children}</p>
        </div>
        <ol className="mt-5 flex flex-col gap-4">
          {LOOP.map((step, index) => (
            <li key={step.key} className="flex gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-note font-semibold",
                  at.includes(step.key) ? "bg-solid text-on-solid" : "bg-tint text-ink"
                )}
              >
                {index + 1}
              </span>
              <div className="min-w-0 text-body">
                <p className="font-semibold">
                  {step.label}
                  {at.includes(step.key) && <span className="font-normal text-quiet"> (you are here)</span>}
                </p>
                <p className="text-quiet">{step.what}</p>
              </div>
            </li>
          ))}
        </ol>
      </SidePanel>
    </div>
  )
}
