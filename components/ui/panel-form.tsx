"use client"

import { startTransition, useActionState, useRef, useState } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SidePanel } from "@/components/ui/dialog"
import { ErrorText } from "@/components/ui/page"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"

type State = { error?: string; success?: string } | null

/**
 * A button that opens a form in a side panel. What was typed stays there when
 * saving fails or the panel is closed, and is only cleared once it is saved.
 */
export function PanelForm({
  title,
  open: openLabel,
  submit,
  action,
  children,
}: {
  title: string
  /** The button that opens it. */
  open: string
  /** The button that saves it. */
  submit: string
  action: (state: State, formData: FormData) => Promise<State>
  children: React.ReactNode
}) {
  const form = useRef<HTMLFormElement>(null)
  const [open, setOpen] = useState(false)
  const [state, run, pending] = useActionState(async (previous: State, data: FormData) => {
    const result = await action(previous, data)
    if (result?.success) {
      form.current?.reset()
      setOpen(false)
    }
    return result
  }, null)
  useActionFeedback(state)

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        {openLabel}
      </Button>
      <SidePanel open={open} onClose={() => setOpen(false)} title={title}>
        <form
          ref={form}
          className="flex flex-col gap-5 pt-2"
          onSubmit={(event) => {
            // Not `action=`: that empties the form even when saving failed.
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            startTransition(() => run(data))
          }}
        >
          {/* Saving clears the form, so nothing more can be typed into it meanwhile. */}
          <fieldset disabled={pending} className="contents">
            {children}
          </fieldset>
          <ErrorText>{state?.error}</ErrorText>
          <Button type="submit" size="lg" loading={pending}>
            {pending ? "Saving" : submit}
          </Button>
        </form>
      </SidePanel>
    </>
  )
}

/** A label above its field. */
export function FormRow({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-2">{children}</div>
}
