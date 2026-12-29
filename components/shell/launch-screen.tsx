"use client"

import { useSyncExternalStore } from "react"

import { PageSkeleton } from "@/components/dashboard/page-skeleton"
import { Logo } from "@/components/brand/logo"
import { Dots } from "@/components/ui/dots"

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

export function LoadingScreen() {
  const insideApp = useSyncExternalStore(noSubscription, () => used, () => false)
  if (insideApp) return <PageSkeleton />

  // Replaced the moment the page is ready, so it never adds waiting time.
  return (
    <div
      role="status"
      className="loading-outline on-ink fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-night text-on-night"
    >
      <Logo size="lg" />
      <Dots />
      <span className="sr-only">Loading…</span>
    </div>
  )
}
