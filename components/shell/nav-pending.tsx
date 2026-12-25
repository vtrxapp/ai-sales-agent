"use client"

import { useLinkStatus } from "next/link"
import { Loader2 } from "lucide-react"

// Must be rendered inside a <Link>: spins on the link you just clicked
// until the new page starts showing.
export function NavPending() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return <Loader2 aria-hidden className="size-3.5 shrink-0 animate-spin text-sidebar-muted" />
}

// The same idea for filter pills: tints the one you tapped straight away.
// The <Link> needs `relative`.
export function FilterPending() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return <span aria-hidden className="absolute inset-0 animate-pulse rounded-[inherit] bg-primary/30" />
}
