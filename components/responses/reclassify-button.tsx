"use client"

import { useActionState } from "react"

import { reclassifyMessageAction } from "@/app/actions/responses"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/page"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"

export function ReclassifyButton({
  messageId,
  conversationId,
  analysed = true,
}: {
  messageId: string
  conversationId: string
  analysed?: boolean
}) {
  const [state, action, pending] = useActionState(reclassifyMessageAction, null)
  useActionFeedback(state)

  return (
    <form action={action}>
      <input type="hidden" name="message_id" value={messageId} />
      <input type="hidden" name="conversation_id" value={conversationId} />
      <Button type="submit" size="sm" variant={analysed ? "ghost" : "default"} loading={pending}>
        {pending ? "Analysing" : `${analysed ? "Analyse again" : "Analyse reply"} (uses AI credit)`}
      </Button>
      <ErrorText className="mt-2">{state?.error}</ErrorText>
    </form>
  )
}
