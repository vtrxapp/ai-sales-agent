"use client"

import { WifiOff } from "lucide-react"

import { useIsOffline } from "@/components/shell/status-screen"

export function ConnectionBanner() {
  if (!useIsOffline()) return null
  return (
    <div role="status" className="flex items-center gap-2.5 rounded-banner bg-attention px-4 py-3 text-body font-medium text-on-attention">
      <WifiOff aria-hidden className="size-4 shrink-0" />
      You&apos;re offline. Changes won&apos;t save until you&apos;re back.
    </div>
  )
}
