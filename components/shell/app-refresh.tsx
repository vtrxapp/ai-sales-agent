"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { LogoMark } from "@/components/brand/logo"
import { cn } from "@/lib/utils"

const TRIGGER_PX = 72
const MAX_PX = 104
const AWAY_MS = 2 * 60_000
const ACCOUNT_KEY = "signed-in-account"

/** True if something between the touch and the page is itself scrolled down. */
function insideScrolledBox(target: EventTarget | null) {
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    if (el.scrollTop > 0) return true
  }
  return false
}

// Keeps the app fresh: swipe down from the top to refresh, and refresh
// quietly when you come back after a while. The swipe is only added when
// opened from the Home Screen; browsers already have their own.
export function AppRefresh({ account }: { account: string }) {
  const router = useRouter()
  const page = `${usePathname()}?${useSearchParams()}`
  const checkedPage = useRef(page)
  const [pull, setPull] = useState(0)
  const [refreshing, startRefresh] = useTransition()
  const busy = useRef(false)

  useEffect(() => {
    busy.current = refreshing
  }, [refreshing])

  // A page shown from memory never reaches the server, so ask whether this
  // person is still allowed in each time they move to another one.
  useEffect(() => {
    if (checkedPage.current === page) return
    checkedPage.current = page
    fetch("/api/session", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401) window.location.reload()
      })
      .catch(() => {
        // Offline: the banner says so, and the next move asks again.
      })
  }, [page])

  useEffect(() => {
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now()
        return
      }
      const away = hiddenAt ? Date.now() - hiddenAt : 0
      hiddenAt = 0
      if (away > AWAY_MS && navigator.onLine) router.refresh()
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [router])

  // If someone else signs in from another tab, start over so this one doesn't
  // keep showing pages loaded for the previous person.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === ACCOUNT_KEY && event.newValue && event.newValue !== account) window.location.reload()
    }
    window.addEventListener("storage", onStorage)
    try {
      localStorage.setItem(ACCOUNT_KEY, account)
    } catch {
      // Private mode etc. - pages still expire by themselves.
    }
    return () => window.removeEventListener("storage", onStorage)
  }, [account])

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (!standalone) return

    // Stops Android's own swipe-to-reload from running as well.
    document.documentElement.style.overscrollBehaviorY = "contain"
    let start: { x: number; y: number } | null = null
    let distance = 0

    const reset = () => {
      start = null
      distance = 0
      setPull(0)
    }
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return reset()
      const blocked =
        busy.current || window.scrollY > 0 || document.querySelector("dialog:modal") || insideScrolledBox(event.target)
      start = blocked ? null : { x: event.touches[0].clientX, y: event.touches[0].clientY }
      distance = 0
    }
    const onMove = (event: TouchEvent) => {
      if (!start) return
      const dx = event.touches[0].clientX - start.x
      const dy = event.touches[0].clientY - start.y
      // A sideways swipe or an ordinary scroll is not a pull.
      if (distance === 0 && (Math.abs(dx) > Math.abs(dy) || dy < 0)) {
        if (Math.hypot(dx, dy) > 8) start = null
        return
      }
      if (window.scrollY > 0) return reset()
      distance = Math.min(Math.max(dy, 0) * 0.5, MAX_PX)
      setPull(distance)
    }
    const onEnd = () => {
      const refresh = start !== null && distance >= TRIGGER_PX
      reset()
      if (refresh) startRefresh(() => router.refresh())
    }

    window.addEventListener("touchstart", onStart, { passive: true })
    window.addEventListener("touchmove", onMove, { passive: true })
    window.addEventListener("touchend", onEnd)
    window.addEventListener("touchcancel", reset)
    return () => {
      document.documentElement.style.overscrollBehaviorY = ""
      window.removeEventListener("touchstart", onStart)
      window.removeEventListener("touchmove", onMove)
      window.removeEventListener("touchend", onEnd)
      window.removeEventListener("touchcancel", reset)
    }
  }, [router])

  const shown = refreshing ? TRIGGER_PX : pull
  return (
    <div
      role="status"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-50 flex justify-center",
        pull === 0 && "transition-transform duration-200"
      )}
      style={{ transform: `translateY(${shown - 56}px)`, visibility: shown ? "visible" : "hidden" }}
    >
      <span className="flex size-11 items-center justify-center rounded-full border border-border bg-card shadow-card">
        <span
          className={cn(refreshing && "animate-spin")}
          style={refreshing ? undefined : { transform: `rotate(${(pull / TRIGGER_PX) * 360}deg)`, opacity: Math.min(pull / TRIGGER_PX, 1) }}
        >
          <LogoMark className="size-6" />
        </span>
      </span>
      {refreshing && <span className="sr-only">Refreshing…</span>}
    </div>
  )
}
