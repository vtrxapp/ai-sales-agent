"use client"

import type { MouseEvent, ReactNode } from "react"
import { useSearchParams } from "next/navigation"

import { cn } from "@/lib/utils"

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "research", label: "Research" },
  { key: "outreach", label: "Outreach" },
  { key: "activity", label: "Activity" },
] as const

export type ProspectTab = (typeof TABS)[number]["key"]

// The page sends all four parts at once, so changing tab only changes the
// address and what is shown: nothing is loaded again, and anything half typed
// in another tab is still there on the way back.
export function ProspectTabs({ businessId, panels }: { businessId: string; panels: Record<ProspectTab, ReactNode> }) {
  const asked = useSearchParams().get("tab")
  const current = TABS.find((tab) => tab.key === asked)?.key ?? "overview"

  const open = (event: MouseEvent, href: string, active: boolean) => {
    // Leave "open in a new tab" and similar to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (!active) window.history.pushState(null, "", href)
  }

  return (
    <>
      <nav aria-label="About this business" className="rounded-full bg-card p-1 sm:w-fit">
        <div className="relative">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 rounded-full bg-solid transition-transform duration-[280ms] ease-soft"
            style={{
              width: `${100 / TABS.length}%`,
              transform: `translateX(${TABS.findIndex((tab) => tab.key === current) * 100}%)`,
            }}
          />
          <ul className="grid auto-cols-fr grid-flow-col">
          {TABS.map((tab) => {
            const href = `/prospects/${businessId}${tab.key === "overview" ? "" : `?tab=${tab.key}`}`
            const active = tab.key === current
            return (
              <li key={tab.key}>
                <a
                  href={href}
                  onClick={(event) => open(event, href, active)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-11 items-center justify-center rounded-full px-1 text-note font-semibold sm:px-5 sm:text-body",
                    active ? "text-on-solid" : "text-ink"
                  )}
                >
                  {tab.label}
                </a>
              </li>
            )
          })}
          </ul>
        </div>
      </nav>
      {TABS.map((tab) => (
        <div key={tab.key} hidden={tab.key !== current} className={tab.key === current ? "flex flex-col gap-3" : undefined}>
          {panels[tab.key]}
        </div>
      ))}
    </>
  )
}
