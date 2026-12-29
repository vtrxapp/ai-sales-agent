"use client"

import { useSyncExternalStore } from "react"

// How many businesses are waiting for a reply, for the menu and the phone
// bar. The bell reads it with its notifications (at once, then every minute),
// so the menu never needs a request of its own.
let count = 0
const listeners = new Set<() => void>()

export function setRepliesCount(next: number) {
  if (next === count) return
  count = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useRepliesCount(): number {
  return useSyncExternalStore(subscribe, () => count, () => 0)
}
