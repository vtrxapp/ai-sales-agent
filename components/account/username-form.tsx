"use client"

import { useActionState } from "react"

import { updateUsernameAction } from "@/app/actions/account"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function UsernameForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState(updateUsernameAction, null)
  useActionFeedback(state)

  return (
    <form action={action} className="flex max-w-sm flex-col gap-2">
      <Label htmlFor="username">Username</Label>
      <Input id="username" name="username" defaultValue={current} maxLength={40} required autoComplete="nickname" />
      <p className="text-xs text-muted-foreground">Shown at the top of every page. You still sign in with your email.</p>
      <Button type="submit" size="sm" className="w-fit" disabled={pending}>
        {pending ? "Saving..." : "Save"}
      </Button>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  )
}
