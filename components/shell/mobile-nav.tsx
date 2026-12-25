"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useState } from "react"
import { Menu, X } from "lucide-react"

import { NAV_GROUPS } from "@/lib/nav"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { NavPending } from "@/components/shell/nav-pending"
import { cn } from "@/lib/utils"

// The sidebar in sidebar.tsx is `hidden md:flex` - there is otherwise no
// way to navigate on a phone/narrow tablet at all. This is that nav,
// shown as a hamburger trigger in the topbar below md.
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  // No current nav item's href includes a query string, but comparing the
  // full URL (not just pathname) keeps this correct if one ever does -
  // otherwise a query-only navigation wouldn't change `pathname` and the
  // drawer would stay open over the destination page.
  const url = `${pathname}?${useSearchParams().toString()}`

  // Close on navigation, so tapping a link doesn't leave the drawer open
  // underneath the new page. Adjusting state during render (rather than in
  // an effect) on a url change is the pattern react.dev recommends for
  // exactly this "reset on prop change" case.
  const [lastUrl, setLastUrl] = useState(url)
  if (url !== lastUrl) {
    setLastUrl(url)
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        className="flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-muted md:hidden"
      >
        <Menu className="size-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <nav className="absolute inset-y-0 left-0 flex w-64 max-w-[80vw] flex-col bg-sidebar text-sidebar-foreground shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
              <Logo />
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-sidebar-muted hover:text-sidebar-foreground"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-3">
              <ul className="flex flex-col gap-4">
                {NAV_GROUPS.map((group) => (
                  <li key={group.label ?? "root"}>
                    {group.label && (
                      <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-sidebar-muted">
                        {group.label}
                      </p>
                    )}
                    <ul className="flex flex-col gap-0.5">
                      {group.items.map((item) => {
                        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                        const Icon = item.icon
                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              className={cn(
                                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                                active
                                  ? "bg-sidebar-accent text-sidebar-foreground"
                                  : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                              )}
                            >
                              <Icon className="size-4 shrink-0" />
                              <span className="flex-1 truncate">{item.label}</span>
                              <NavPending />
                              {item.comingInPhase && (
                                <span className="rounded border border-sidebar-border px-1 py-0.5 text-[10px] leading-none text-sidebar-muted">
                                  P{item.comingInPhase}
                                </span>
                              )}
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-between border-t border-sidebar-border px-4 py-3 text-sm sm:hidden">
              Theme
              <ThemeToggle />
            </div>
          </nav>
        </div>
      )}
    </>
  )
}
