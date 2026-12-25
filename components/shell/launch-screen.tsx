"use client"

import { useSyncExternalStore } from "react"

import { PageSkeleton } from "@/components/dashboard/page-skeleton"
import { LogoMark } from "@/components/brand/logo"

// Opening the app shows the logo; moving around inside it shows the page
// outline. Every move inside the app starts with a tap or a key press.
let used = false
if (typeof window !== "undefined") {
  const markUsed = () => {
    used = true
  }
  window.addEventListener("pointerdown", markUsed, { once: true, capture: true })
  window.addEventListener("keydown", markUsed, { once: true, capture: true })
}
const noSubscription = () => () => {}

/** The logo with rings spreading from it. */
export function PulsingLogo({ className }: { className?: string }) {
  return (
    <span className={`logo-pulse ${className ?? ""}`}>
      <LogoMark className="relative size-16" />
    </span>
  )
}

export function LoadingScreen() {
  const insideApp = useSyncExternalStore(noSubscription, () => used, () => false)
  if (insideApp) return <PageSkeleton />

  // Replaced the moment the page is ready, so it never adds waiting time.
  return (
    <div
      role="status"
      className="launch-screen fixed inset-0 z-[60] flex flex-col items-center justify-center gap-10 bg-background"
    >
      <PulsingLogo />
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm font-medium">ZvikoLabz AI Sales</p>
        <span aria-hidden className="launch-bar" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
