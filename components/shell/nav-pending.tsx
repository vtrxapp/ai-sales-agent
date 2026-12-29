"use client"

import { useLinkStatus } from "next/link"

import { Dots } from "@/components/ui/dots"

// Must be rendered inside a <Link>: shows on the link you just clicked until
// the new page starts showing.
export function NavPending() {
  const { pending } = useLinkStatus()
  return pending ? <Dots /> : null
}

// The same idea for filter pills: tints the one you tapped straight away.
// The <Link> needs `relative`.
export function FilterPending() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    <span aria-hidden className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-tint text-ink">
      <Dots />
    </span>
  )
}
