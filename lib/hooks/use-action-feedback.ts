"use client"

import { useEffect, useRef } from "react"
import { toast } from "sonner"

type FeedbackState = {
  error?: string
  success?: string
  message?: string
  summary?: string
} | null | undefined

// Shows a short toast when a server action worked. Every result is a fresh
// `{error?, success?}` (or `message`/`summary` for a few older ones) object
// from useActionState. A problem is never a toast: it is said beside the
// button or field it is about, where it stays until it is put right.
export function useActionFeedback(state: FeedbackState) {
  const lastSeen = useRef<FeedbackState>(undefined)

  useEffect(() => {
    if (state === lastSeen.current) return
    lastSeen.current = state
    if (!state) return

    if (state.error) return
    if (state.success) toast.success(state.success)
    else if (state.message) toast.success(state.message)
    else if (state.summary) toast(state.summary)
  }, [state])
}
