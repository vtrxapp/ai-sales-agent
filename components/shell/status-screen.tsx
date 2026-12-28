"use client"

import { useEffect, useSyncExternalStore, useTransition } from "react"
import Link from "next/link"

import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

function subscribe(callback: () => void) {
  window.addEventListener("online", callback)
  window.addEventListener("offline", callback)
  return () => {
    window.removeEventListener("online", callback)
    window.removeEventListener("offline", callback)
  }
}

export function useIsOffline() {
  return useSyncExternalStore(subscribe, () => !navigator.onLine, () => false)
}

/** Shown when a page couldn't load: says why, and retries by itself once back online. */
export function ErrorScreen({ error, retry }: { error: Error; retry: () => void }) {
  const offline = useIsOffline()
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    console.error(error)
  }, [error])

  useEffect(() => {
    window.addEventListener("online", retry)
    return () => window.removeEventListener("online", retry)
  }, [retry])

  return (
    <div role="alert" className="flex min-h-[70dvh] flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
      <LogoMark className="h-12" />
      <div className="flex max-w-sm flex-col gap-2">
        <h1 className="text-panel font-semibold">
          {offline ? "No internet connection" : "This page didn\u2019t load"}
        </h1>
        <p className="text-body text-quiet">
          {offline
            ? "Check your Wi-Fi or mobile data. This page will come back by itself once you\u2019re online."
            : "The connection may have been slow or something went wrong on our side. Your saved work is safe."}
        </p>
      </div>
      <Button loading={pending} onClick={() => startTransition(() => retry())}>
        Try again
      </Button>
    </div>
  )
}

/** Shown when an address or a record doesn't exist. */
export function NotFoundScreen() {
  return (
    <div className="flex min-h-[70dvh] flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
      <LogoMark className="h-12" />
      <div className="flex max-w-sm flex-col gap-2">
        <h1 className="text-panel font-semibold">We couldn&rsquo;t find that page</h1>
        <p className="text-body text-quiet">It may have been removed, or the link may be old.</p>
      </div>
      <Button asChild>
        <Link href="/overview">Go to Overview</Link>
      </Button>
    </div>
  )
}
