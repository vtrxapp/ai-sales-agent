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
