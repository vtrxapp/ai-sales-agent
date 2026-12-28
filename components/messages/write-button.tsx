"use client"

import { useActionState } from "react"

import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/page"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"

type State = { error?: string; success?: string } | null

/** Has something written. Always says that it costs before the tap. */
export function WriteButton({
  action,
  field,
  id,
  label,
  variant = "outline",
  size,
}: {
  action: (state: State, formData: FormData) => Promise<State>
  /** What the action is about: "business_id" or "conversation_id". */
  field: string
  id: string
  label: string
  variant?: "default" | "outline" | "ghost"
  size?: "sm" | "default"
}) {
  const [state, run, pending] = useActionState(action, null)
  useActionFeedback(state)
  return (
    <form action={run} className="flex min-w-0 flex-col items-start gap-2">
      <input type="hidden" name={field} value={id} />
      <Button type="submit" variant={variant} size={size} loading={pending}>
        {pending ? "Writing, up to a minute" : `${label} (uses AI credit)`}
      </Button>
      <ErrorText>{state?.error}</ErrorText>
    </form>
  )
}
