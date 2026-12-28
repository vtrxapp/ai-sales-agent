"use client"

import { startTransition, useActionState } from "react"
import { toast } from "sonner"

import { assignUnmatchedMessageAction, type ActionState } from "@/app/actions/responses"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { ErrorText } from "@/components/ui/page"
import { Select } from "@/components/ui/select"

export function AssignUnmatchedMessageForm({
  messageId,
  businesses,
}: {
  messageId: string
  businesses: { id: string; name: string }[]
}) {
  const [state, assign, pending] = useActionState(async (previous: ActionState, data: FormData) => {
    const result = await assignUnmatchedMessageAction(previous, data)
    // Said here, not in an effect: once assigned, this message leaves the page.
    if (result?.success) toast.success(result.success)
    return result
  }, null)
  const id = `business-for-${messageId}`

  return (
    <form
      className="mt-4"
      onSubmit={(event) => {
        // Not `action=`: that would empty the choice when it couldn't be saved.
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        startTransition(() => assign(data))
      }}
    >
      <input type="hidden" name="message_id" value={messageId} />
      <Label htmlFor={id}>Which business is it from?</Label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Select id={id} name="business_id" defaultValue="" required className="sm:flex-1">
          <option value="" disabled>
            Choose the business
          </option>
          {businesses.map((business) => (
            <option key={business.id} value={business.id}>
              {business.name}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary" loading={pending} className="shrink-0">
          {pending ? "Adding" : "Add to business"}
        </Button>
      </div>
      <p className="mt-2 text-note text-quiet">The AI then reads it once to say what they want (uses AI credit).</p>
      <ErrorText className="mt-2">{state?.error}</ErrorText>
    </form>
  )
}
