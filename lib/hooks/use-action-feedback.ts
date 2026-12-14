"use client"

import { useEffect, useRef } from "react"
import { toast } from "sonner"

type FeedbackState = {
  error?: string
  success?: string
  message?: string
  summary?: string
} | null | undefined

// Every server action in this app resolves to a fresh `{error?, success?}`
// (or `message`/`summary` for a few older action types) object via
// useActionState, so a toast here is a one-line addition at each call site.
// Inline text next to the form stays as the persistent, scannable record -
// this just makes the same result hard to miss on a long page.
export function useActionFeedback(state: FeedbackState) {
  const lastSeen = useRef<FeedbackState>(undefined)

  useEffect(() => {
    if (state === lastSeen.current) return
    lastSeen.current = state
    if (!state) return

    if (state.error) toast.error(state.error)
    else if (state.success) toast.success(state.success)
    else if (state.message) toast.success(state.message)
    else if (state.summary) toast(state.summary)
  }, [state])
}
