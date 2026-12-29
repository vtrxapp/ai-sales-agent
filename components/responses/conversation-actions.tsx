"use client"

import { useActionState } from "react"

import { closeConversationAction, markRepliedOutsideAppAction, reopenConversationAction } from "@/app/actions/responses"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/page"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import type { Enums } from "@/lib/types/database.types"

/** Keeping the conversation tidy. None of these sends anything. */
export function ConversationActions({
  conversationId,
  status,
}: {
  conversationId: string
  status: Enums<"conversation_status">
}) {
  const [closeState, closeAction, closing] = useActionState(closeConversationAction, null)
  const [reopenState, reopenAction, reopening] = useActionState(reopenConversationAction, null)
  const [repliedState, repliedAction, marking] = useActionState(markRepliedOutsideAppAction, null)
  useActionFeedback(closeState)
  useActionFeedback(reopenState)
  useActionFeedback(repliedState)

  if (status === "DO_NOT_CONTACT") return null
  const id = <input type="hidden" name="conversation_id" value={conversationId} />

  if (status === "CLOSED") {
    return (
      <form action={reopenAction}>
        {id}
        <Button type="submit" variant="outline" loading={reopening}>
          {reopening ? "Reopening" : "Reopen conversation"}
        </Button>
        <ErrorText className="mt-2">{reopenState?.error}</ErrorText>
      </form>
    )
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <form action={repliedAction}>
          {id}
          <Button type="submit" variant="outline" size="sm" loading={marking}>
            {marking ? "Saving" : "I replied outside the app"}
          </Button>
        </form>
        <form action={closeAction}>
          {id}
          <Button type="submit" variant="ghost" size="sm" loading={closing}>
            {closing ? "Closing" : "Close conversation"}
          </Button>
        </form>
      </div>
      <p className="mt-2 text-note text-quiet">These only tidy your list. They don&apos;t send anything.</p>
      <ErrorText className="mt-2">{repliedState?.error}</ErrorText>
      <ErrorText className="mt-2">{closeState?.error}</ErrorText>
    </div>
  )
}
