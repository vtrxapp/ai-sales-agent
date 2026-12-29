"use client"

import { startTransition, useActionState, useEffect, useRef } from "react"

import { markConversationReviewedAction } from "@/app/actions/responses"

/** Opening a conversation is reading it: its "New" mark goes, once, quietly. */
export function MarkRead({ conversationId }: { conversationId: string }) {
  const [, markReviewed] = useActionState(markConversationReviewedAction, null)
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return
    done.current = true
    const data = new FormData()
    data.set("conversation_id", conversationId)
    startTransition(() => markReviewed(data))
  }, [conversationId, markReviewed])
  return null
}
