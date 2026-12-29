"use client"

import { useEffect, useRef } from "react"
import Link, { useLinkStatus } from "next/link"
import { usePathname } from "next/navigation"
import { Building2, Ellipsis, LayoutDashboard, MessageCircle, UserSearch, type LucideIcon } from "lucide-react"

import { NavList } from "@/components/shell/nav-list"
import { Dots } from "@/components/ui/dots"
import { isCurrent, NAV_GROUPS } from "@/lib/nav"
import { useRepliesCount } from "@/lib/replies-count"
import { cn } from "@/lib/utils"

// The menu on a phone or tablet: a floating bar within reach of a thumb. The
// three pages used most, finding leads in the middle, and everything else
// behind "More".

const IN_BAR = ["/overview", "/prospects", "/leads", "/responses"]
const REST = NAV_GROUPS.map((group) => ({
  ...group,
  items: group.items.filter((item) => !IN_BAR.includes(item.href)),
})).filter((group) => group.items.length > 0)

const tab =
  "icon-button flex h-13 min-w-11 flex-col items-center justify-center gap-0.5 rounded-full px-1.5 text-xs font-medium"
const label = "hidden leading-tight min-[350px]:block"

function TabIcon({ icon: Icon, badge }: { icon: LucideIcon; badge?: number }) {
  const { pending } = useLinkStatus()
  return (
    <span className="relative flex h-6 items-center justify-center">
      {pending ? <Dots /> : <Icon aria-hidden className="size-[22px]" />}
      {!!badge && !pending && (
        <span className="on-accent absolute -top-1.5 left-3.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-semibold text-on-accent tabular-nums">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </span>
  )
}

function Tab({ href, name, icon, badge }: { href: string; name: string; icon: LucideIcon; badge?: number }) {
  const active = isCurrent(usePathname(), href)
  return (
    <Link
      href={href}
      // Load the whole page ahead of the tap, not just its outline.
      prefetch
      aria-current={active ? "page" : undefined}
      aria-label={badge ? `${name}, ${badge} waiting for your reply` : name}
      className={cn(tab, active ? "text-accent" : "text-on-night hover:bg-white/10")}
    >
      <TabIcon icon={icon} badge={badge} />
      <span className={label}>{name}</span>
    </Link>
  )
}

export function PhoneBar({ account }: { account: React.ReactNode }) {
  const pathname = usePathname()
  const replies = useRepliesCount()
  const more = useRef<HTMLDetailsElement>(null)
  const inRest =
    isCurrent(pathname, "/account") || REST.some((group) => group.items.some((item) => isCurrent(pathname, item.href)))

  // Close "More" on a tap elsewhere or Escape.
  useEffect(() => {
    function close(event: Event) {
      const box = more.current
      if (!box?.open) return
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return
        box.open = false
        box.querySelector("summary")?.focus()
      } else if (!box.contains(event.target as Node)) {
        box.open = false
      }
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [])

  return (
    <nav
      aria-label="Main"
      className="on-ink pointer-events-none fixed inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] z-40 px-5 lg:hidden"
    >
      <ul className="pointer-events-auto relative mx-auto flex h-[68px] max-w-104 items-center justify-between rounded-full bg-night px-2 shadow-float sm:px-3">
        <li>
          <Tab href="/overview" name="Overview" icon={LayoutDashboard} />
        </li>
        <li>
          <Tab href="/prospects" name="Prospects" icon={Building2} />
        </li>
        <li>
          <Link
            href="/leads"
            prefetch
            aria-current={isCurrent(pathname, "/leads") ? "page" : undefined}
            aria-label="Find leads"
            className="press on-accent flex h-13 w-14 flex-col items-center justify-center rounded-full bg-accent text-xs font-semibold text-on-accent hover:bg-accent/90 min-[350px]:w-16"
          >
            <TabIcon icon={UserSearch} />
            <span className={label}>Find</span>
          </Link>
        </li>
        <li>
          <Tab href="/responses" name="Replies" icon={MessageCircle} badge={replies} />
        </li>
        <li>
          {/* A new page closes it (the key changes with the address). */}
          <details ref={more} key={pathname} className="group/more">
            <summary
              aria-label="More"
              className={cn(tab, "list-none group-open/more:bg-white/15", inRest ? "text-accent" : "text-on-night")}
            >
              <span className="flex h-6 items-center">
                <Ellipsis aria-hidden className="size-[22px]" />
              </span>
              <span className={label}>More</span>
            </summary>
            <div className="on-light absolute inset-x-0 bottom-full mb-3 max-h-[calc(100dvh-140px)] animate-rise overflow-y-auto overscroll-contain rounded-card bg-card p-3 text-ink shadow-float">
              <NavList groups={REST} />
              <div className="mt-3 border-t border-hairline pt-3">{account}</div>
            </div>
          </details>
        </li>
      </ul>
    </nav>
  )
}
