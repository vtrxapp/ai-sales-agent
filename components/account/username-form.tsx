"use client"

import { startTransition, useActionState } from "react"

import { updateUsernameAction } from "@/app/actions/account"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ErrorText } from "@/components/ui/page"

export function UsernameForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState(updateUsernameAction, null)
  useActionFeedback(state)

  return (
    <form
      action={action}
      onSubmit={(event) => {
        // `action` alone puts the old name back when saving failed. It is only
        // there for a tap that lands before the page has finished loading.
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        startTransition(() => action(data))
      }}
      className="flex flex-col items-start gap-3"
    >
      <Label htmlFor="username">Username</Label>
      <Input
        id="username"
        name="username"
        defaultValue={current}
        maxLength={40}
        required
        autoComplete="nickname"
        aria-invalid={state?.error ? true : undefined}
        aria-describedby={state?.error ? "username-error" : undefined}
      />
      <ErrorText id="username-error">{state?.error}</ErrorText>
      <Button type="submit" loading={pending}>
        {pending ? "Saving" : "Save username"}
      </Button>
    </form>
  )
}
