"use client"

import { useActionState } from "react"

import { reclassifyMessageAction } from "@/app/actions/responses"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { Button } from "@/components/ui/button"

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
    <div className="flex flex-col gap-1">
      <form action={action}>
        <input type="hidden" name="message_id" value={messageId} />
        <input type="hidden" name="conversation_id" value={conversationId} />
        <Button type="submit" size="sm" variant={analysed ? "ghost" : "default"} disabled={pending}>
          {pending ? "Analysing..." : analysed ? "Re-analyse reply" : "Analyse reply"}
        </Button>
      </form>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
    </div>
  )
}
