"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Building2, LayoutDashboard, MessageCircle, Send, UserSearch } from "lucide-react"

import { NavPending } from "@/components/shell/nav-pending"
import { cn } from "@/lib/utils"

// The five everyday destinations, within thumb reach on a phone. Everything
// else stays in the menu (mobile-nav.tsx).
const ITEMS = [
  { label: "Overview", href: "/overview", icon: LayoutDashboard },
  { label: "Find", href: "/leads", icon: UserSearch },
  { label: "Prospects", href: "/prospects", icon: Building2 },
  { label: "Outreach", href: "/outreach", icon: Send },
  { label: "Replies", href: "/responses", icon: MessageCircle },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <li key={href}>
              <Link
                href={href}
                // Load the whole page ahead of the tap, not just its outline.
                prefetch
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <span className={cn("rounded-full px-4 py-1 transition-colors", active && "bg-primary/12")}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {label}
                <span className="absolute right-2 top-2">
                  <NavPending />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
