"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Activity, Bell, Loader2, MessageSquare } from "lucide-react"

import { countUnseen, isUnseen, type NotificationItem } from "@/lib/notifications"
import { timeAgo } from "@/lib/time-ago"
import { cn } from "@/lib/utils"

const LAST_SEEN_KEY = "notifications-last-seen"
const LAST_SEEN_EVENT = "notifications-seen"
const REFRESH_MS = 60_000

// "Seen" is remembered per browser: opening the panel marks everything in it
// as read. No database change needed.
function subscribeLastSeen(callback: () => void) {
  window.addEventListener(LAST_SEEN_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(LAST_SEEN_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
function readLastSeen(): string | null {
  try {
    return localStorage.getItem(LAST_SEEN_KEY)
  } catch {
    return null
  }
}
function writeLastSeen(iso: string) {
  try {
    localStorage.setItem(LAST_SEEN_KEY, iso)
  } catch {
    // Private mode etc. - the badge just won't remember.
  }
  window.dispatchEvent(new Event(LAST_SEEN_EVENT))
}

type Filter = "all" | "reply"

export function NotificationsBell() {
  const [items, setItems] = useState<NotificationItem[] | null>(null)
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>("all")
  // What was "last seen" when the panel opened, so unread dots stay visible
  // while you read, even though opening marks everything seen.
  const [seenAtOpen, setSeenAtOpen] = useState<string | null>(null)
  const lastSeen = useSyncExternalStore(subscribeLastSeen, readLastSeen, () => null)
  const rootRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const router = useRouter()
  const knownIds = useRef<Set<string> | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" })
      // Signed out or access revoked: leave, instead of keeping loaded pages up.
      if (res.status === 401) {
        window.location.reload()
        return
      }
      if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) throw new Error()
      const body = (await res.json()) as { items: NotificationItem[] }
      setItems(body.items)
      // Something new happened (e.g. a reply came in): reload the pages kept
      // in memory so they don't show yesterday's news.
      const known = knownIds.current
      if (known && body.items.some((item) => !known.has(item.id))) router.refresh()
      knownIds.current = new Set(body.items.map((item) => item.id))
      setError(false)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    const first = setTimeout(load, 0)
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, REFRESH_MS)
    // Phones pause timers in the background, so check again on coming back.
    const onVisible = () => {
      if (document.visibilityState === "visible") load()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [load])

  // Close on navigation (a link in the panel was followed).
  const [prevPath, setPrevPath] = useState(pathname)
  if (pathname !== prevPath) {
    setPrevPath(pathname)
    setOpen(false)
  }

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const unseen = items ? countUnseen(items, lastSeen) : 0

  function toggle() {
    if (open) {
      setOpen(false)
      return
    }
    setSeenAtOpen(lastSeen)
    setOpen(true)
    if (items && items.length > 0) writeLastSeen(items[0].at)
    load()
  }

  const visible = (items ?? []).filter((item) => filter === "all" || item.kind === filter)

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unseen > 0 ? `Notifications, ${unseen} new` : "Notifications"}
        className="relative flex size-9 items-center justify-center rounded-md text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground active:scale-[0.94] motion-reduce:active:scale-100"
      >
        <Bell className="size-5" />
        {unseen > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground ring-2 ring-card">
            {unseen > 9 ? "9+" : unseen}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-4 top-[calc(4rem+env(safe-area-inset-top))] z-50 flex max-h-[min(32rem,calc(100dvh-5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom)))] flex-col sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-96 overflow-hidden rounded-container border border-border bg-popover text-popover-foreground shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Notifications</h2>
            <div className="flex items-center gap-1" role="tablist" aria-label="Show">
              {(["all", "reply"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={filter === value}
                  onClick={() => setFilter(value)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                    filter === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {value === "all" ? "All" : "Replies"}
                </button>
              ))}
              {loading && <Loader2 aria-label="Refreshing" className="ml-1 size-3.5 animate-spin text-muted-foreground" />}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {items === null && !error ? (
              <div className="flex flex-col gap-3 p-4" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton h-10 w-full" />
                ))}
              </div>
            ) : error && items === null ? (
              <p className="p-4 text-sm text-muted-foreground">Couldn&apos;t load notifications. They&apos;ll retry in a minute.</p>
            ) : visible.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                {filter === "reply" ? "No replies yet." : "Nothing yet. New replies and activity will show here."}
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {visible.map((item) => {
                  const Icon = item.kind === "reply" ? MessageSquare : Activity
                  const fresh = isUnseen(item, seenAtOpen)
                  const body = (
                    <>
                      <span
                        className={cn(
                          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                          item.kind === "reply" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className={cn("text-sm", fresh ? "font-semibold" : "font-medium")}>{item.title}</span>
                        {item.detail && <span className="line-clamp-2 text-xs text-muted-foreground">{item.detail}</span>}
                        <span className="text-[11px] text-muted-foreground">{timeAgo(item.at)}</span>
                      </span>
                      {fresh && <span aria-label="New" className="mt-2 size-2 shrink-0 rounded-full bg-primary" />}
                    </>
                  )
                  return (
                    <li key={item.id}>
                      {item.href ? (
                        <Link href={item.href} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted">
                          {body}
                        </Link>
                      ) : (
                        <div className="flex items-start gap-3 px-4 py-3">{body}</div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs">
            <Link href="/responses" className="font-medium text-primary hover:underline">
              All replies
            </Link>
            <Link href="/overview#activity" className="text-muted-foreground hover:text-foreground hover:underline">
              Full activity on Overview
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
