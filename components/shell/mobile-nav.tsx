"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"
import { Menu, X } from "lucide-react"

import { NAV_GROUPS } from "@/lib/nav"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { NavPending } from "@/components/shell/nav-pending"
import { cn } from "@/lib/utils"

// The sidebar in sidebar.tsx is `hidden md:flex` - there is otherwise no
// way to navigate on a phone/narrow tablet at all. This is that nav,
// shown as a hamburger trigger in the topbar below md.
//
// It is a native modal <dialog> on purpose: the topbar's backdrop-blur makes
// it the containing block for `fixed` children, which squashed a plain fixed
// drawer into the 56px bar. A modal dialog is drawn above the whole page and
// handles focus and Escape itself.
export function MobileNav() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  // No current nav item's href includes a query string, but comparing the
  // full URL (not just pathname) keeps this correct if one ever does -
  // otherwise a query-only navigation wouldn't change `pathname` and the
  // drawer would stay open over the destination page.
  const url = `${pathname}?${useSearchParams().toString()}`

  // Close on navigation, so tapping a link doesn't leave the drawer open
  // over the new page.
  useEffect(() => {
    dialogRef.current?.close()
  }, [url])

  // The sidebar takes over at md (e.g. a phone turned sideways). A hidden but
  // still open modal would leave the page untappable, so close it.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)")
    const onChange = () => {
      if (wide.matches) dialogRef.current?.close()
    }
    onChange()
    wide.addEventListener("change", onChange)
    return () => wide.removeEventListener("change", onChange)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label="Open navigation"
        aria-haspopup="dialog"
        className="flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-muted md:hidden"
      >
        <Menu className="size-5" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        // The panel fills the dialog, so a tap that lands on the dialog
        // itself is a tap on the dimmed page behind it.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
        className="fixed inset-y-0 left-0 h-dvh max-h-none w-72 max-w-[85vw] overscroll-contain bg-sidebar text-sidebar-foreground shadow-xl backdrop:bg-black/50 md:hidden"
      >
        <nav className="flex h-full flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
            <Logo className="self-center" />
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => dialogRef.current?.close()}
              className="-mr-2 rounded-md p-2 text-sidebar-muted hover:text-sidebar-foreground"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3">
            <ul className="flex flex-col gap-4">
              {NAV_GROUPS.map((group) => (
                <li key={group.label ?? "root"}>
                  {group.label && (
                    <p className="px-2.5 pb-1 text-[11px] font-medium text-sidebar-muted">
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
                            // Live pages start loading as soon as the menu opens.
                            prefetch={item.comingInPhase ? undefined : true}
                            aria-current={active ? "page" : undefined}
                            // The link to the page you're on changes nothing, so the
                            // effect above won't close the menu. Other links leave it
                            // open to show their spinner until the new page is ready.
                            onClick={() => {
                              if (pathname === item.href) dialogRef.current?.close()
                            }}
                            className={cn(
                              "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors",
                              active
                                ? "bg-sidebar-accent text-sidebar-foreground"
                                : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                            )}
                          >
                            <Icon className={cn("size-4 shrink-0", active && "text-primary")} />
                            <span className="flex-1 truncate">{item.label}</span>
                            <NavPending />
                            {item.comingInPhase && (
                              <span className="rounded-full border border-sidebar-border px-1.5 py-0.5 text-[10px] leading-none text-sidebar-muted">
                                Soon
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
          <div className="flex shrink-0 items-center justify-between border-t border-sidebar-border px-4 py-3 text-sm sm:hidden">
            Theme
            <ThemeToggle />
          </div>
        </nav>
      </dialog>
    </>
  )
}
