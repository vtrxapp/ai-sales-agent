"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Bell } from "lucide-react"

import { Dots } from "@/components/ui/dots"
import { harareDayName, harareTime } from "@/lib/dates"
import { countUnseen, isUnseen, type NotificationItem } from "@/lib/notifications"
import { setRepliesCount } from "@/lib/replies-count"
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
  const buttonRef = useRef<HTMLButtonElement>(null)
  const pathname = usePathname()
  const router = useRouter()
  const knownIds = useRef<Set<string> | null>(null)
  const mounted = useRef(false)
  // Checks can overlap. An answer that was asked for before the one on show is
  // old news, whichever arrives last.
  const asked = useRef(0)
  const shown = useRef(0)

  const load = useCallback(async () => {
    setLoading(true)
    const turn = ++asked.current
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" })
      // Signed out or access revoked: leave, instead of keeping loaded pages up.
      if (res.status === 401) {
        window.location.reload()
        return
      }
      if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) throw new Error()
      const body = (await res.json()) as { items: NotificationItem[]; needsReply?: number | null }
      if (turn < shown.current) return
      shown.current = turn
      setItems(body.items)
      if (typeof body.needsReply === "number" && mounted.current) setRepliesCount(body.needsReply)
      // Something new happened (e.g. a reply came in): reload the pages kept
      // in memory so they don't show yesterday's news.
      const known = knownIds.current
      if (known && body.items.some((item) => !known.has(item.id))) router.refresh()
      knownIds.current = new Set(body.items.map((item) => item.id))
      setError(false)
    } catch {
      if (turn > shown.current) setError(true)
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    mounted.current = true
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
      // Signed out: the next person must not see this one's number.
      mounted.current = false
      setRepliesCount(0)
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

  // Leaving a conversation: you may just have answered it, so count again.
  useEffect(() => {
    if (!pathname.startsWith("/responses/")) return
    return () => void load()
  }, [pathname, load])

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      buttonRef.current?.focus()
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
  const days: { name: string; items: NotificationItem[] }[] = []
  for (const item of visible) {
    const name = harareDayName(item.at)
    if (days.at(-1)?.name === name) days.at(-1)?.items.push(item)
    else days.push({ name, items: [item] })
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unseen > 0 ? `Notifications, ${unseen} new` : "Notifications"}
        className="icon-button relative flex size-11 items-center justify-center rounded-full bg-white/10 text-on-night hover:bg-white/15 lg:bg-card lg:text-ink lg:hover:bg-tint"
      >
        <Bell aria-hidden className="size-5" />
        {unseen > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-semibold text-on-accent tabular-nums">
            {unseen > 9 ? "9+" : unseen}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="on-light fixed inset-x-4 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 flex max-h-[min(34rem,calc(100dvh-6rem-env(safe-area-inset-top)-env(safe-area-inset-bottom)))] animate-rise flex-col overflow-hidden rounded-card bg-card text-ink shadow-float sm:absolute sm:inset-x-auto sm:top-13 sm:right-0 sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-2">
            <h2 className="text-heading font-semibold">Notifications</h2>
            <div className="flex items-center gap-1" role="group" aria-label="Show">
              {loading && (
                <span role="status" className="text-quiet">
                  <Dots />
                  <span className="sr-only">Checking for new ones</span>
                </span>
              )}
              {(["all", "reply"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={cn(
                    "min-h-11 rounded-full px-3.5 text-note font-semibold",
                    filter === value ? "bg-solid text-on-solid" : "text-ink hover:bg-ink/7"
                  )}
                >
                  {value === "all" ? "All" : "Replies"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
            {items === null && !error ? (
              <div className="flex flex-col gap-3 p-3" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton h-12 w-full" />
                ))}
              </div>
            ) : error && items === null ? (
              <p className="p-3 text-body text-quiet">
                Couldn&apos;t load your notifications. They&apos;ll try again in a minute.
              </p>
            ) : visible.length === 0 ? (
              <p className="p-3 text-body text-quiet">
                {filter === "reply" ? "No replies yet." : "Nothing yet. New replies and activity show here."}
              </p>
            ) : (
              days.map((day) => (
                <section key={day.name} aria-label={day.name}>
                  <h3 className="px-3 pt-3 pb-1 text-note font-medium text-quiet">{day.name}</h3>
                  <ul>
                    {day.items.map((item) => {
                      const fresh = isUnseen(item, seenAtOpen)
                      const body = (
                        <>
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className={cn("text-body wrap-anywhere", fresh && "font-semibold")}>{item.title}</span>
                            {item.detail && <span className="line-clamp-2 text-note text-quiet">{item.detail}</span>}
                            <span className="text-note text-quiet">{harareTime(item.at)}</span>
                          </span>
                          {fresh && (
                            <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-link">
                              <span className="sr-only">New</span>
                            </span>
                          )}
                        </>
                      )
                      return (
                        <li key={item.id}>
                          {item.href ? (
                            <Link href={item.href} className="flex items-start gap-3 rounded-item px-3 py-2.5 hover:bg-paper">
                              {body}
                            </Link>
                          ) : (
                            <div className="flex items-start gap-3 px-3 py-2.5">{body}</div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-hairline px-5 py-1 text-note font-semibold text-link">
            <Link href="/responses" className="inline-flex min-h-11 items-center hover:text-link-hover">
              All replies
            </Link>
            <Link href="/overview#activity" className="inline-flex min-h-11 items-center hover:text-link-hover">
              All activity
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
