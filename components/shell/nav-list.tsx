"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown } from "lucide-react"

import { NavPending } from "@/components/shell/nav-pending"
import { isCurrent, NAV_GROUPS, type NavGroup, type NavItem } from "@/lib/nav"
import { useRepliesCount } from "@/lib/replies-count"
import { cn } from "@/lib/utils"

export const menuRow =
  "flex min-h-11 w-full items-center gap-3 rounded-item px-3 text-left text-body font-medium text-ink hover:bg-ink/7"

function RepliesCount() {
  const count = useRepliesCount()
  if (count === 0) return null
  return (
    <span className="on-accent inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-on-accent tabular-nums">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> waiting for your reply</span>
    </span>
  )
}

function NavRow({ item, ahead }: { item: NavItem; ahead: boolean }) {
  const active = isCurrent(usePathname(), item.href)
  const Icon = item.icon
  return (
    <li>
      <Link
        href={item.href}
        // Load the pages used every day ahead of the click.
        prefetch={ahead ? true : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(menuRow, active && "bg-solid text-on-solid hover:bg-solid")}
      >
        <Icon aria-hidden className="size-[19px] shrink-0" />
        <span className="flex-1">{item.label}</span>
        <NavPending />
        {item.href === "/responses" && <RepliesCount />}
      </Link>
    </li>
  )
}

/** The menu's groups, the same in the sidebar and under "More" on a phone. */
export function NavList({ groups = NAV_GROUPS }: { groups?: NavGroup[] }) {
  const pathname = usePathname()
  return (
    <ul className="flex flex-col gap-4">
      {groups.map((group) => {
        const rows = (
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NavRow key={item.href} item={item} ahead={!group.notBuilt} />
            ))}
          </ul>
        )
        if (!group.notBuilt) {
          return (
            <li key={group.label ?? "home"}>
              {group.label && <p className="px-3 pb-1 text-note font-medium text-quiet">{group.label}</p>}
              {rows}
            </li>
          )
        }
        return (
          <li key={group.label}>
            <details
              // Open when you are on one of its pages.
              key={String(group.items.some((item) => isCurrent(pathname, item.href)))}
              open={group.items.some((item) => isCurrent(pathname, item.href))}
              className="group/open"
            >
              <summary className="flex min-h-11 list-none items-center justify-between gap-3 rounded-item px-3 text-note font-medium text-quiet hover:bg-ink/7">
                {group.label}
                <ChevronDown aria-hidden className="size-4 transition-transform group-open/open:rotate-180" />
              </summary>
              {rows}
            </details>
          </li>
        )
      })}
    </ul>
  )
}
