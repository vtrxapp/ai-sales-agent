"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { NAV_GROUPS } from "@/lib/nav"
import { Logo } from "@/components/brand/logo"
import { NavPending } from "@/components/shell/nav-pending"
import { cn } from "@/lib/utils"

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        <Link href="/overview" aria-label="ZvikoLabz Growth Engine home">
          <Logo />
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-3">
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
                  const active = isActive(pathname, item.href)
                  const Icon = item.icon
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                          active
                            ? "bg-sidebar-accent font-medium text-sidebar-foreground"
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
      </nav>
    </aside>
  )
}
