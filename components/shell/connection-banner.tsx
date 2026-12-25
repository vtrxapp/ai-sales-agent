"use client"

import { WifiOff } from "lucide-react"

import { useIsOffline } from "@/components/shell/status-screen"

export function ConnectionBanner() {
  if (!useIsOffline()) return null
  return (
    <div role="status" className="flex items-center gap-2 border-b border-border bg-warning/15 px-4 py-2 text-sm text-warning-text sm:px-6">
      <WifiOff aria-hidden className="size-4 shrink-0" />
      You&apos;re offline. Changes won&apos;t save until you&apos;re back.
    </div>
  )
}
