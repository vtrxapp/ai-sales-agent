"use client"

import { startTransition, useActionState, useState } from "react"

import { clearDoNotContactAction, setDoNotContactAction } from "@/app/actions/outreach"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ErrorText } from "@/components/ui/page"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"

// The way to turn Do Not Contact on and off. The block itself is on the
// server: writing and sending check it there, whatever this shows.
export function DoNotContactControl({
  businessId,
  businessName,
  doNotContact,
  reason,
}: {
  businessId: string
  businessName: string
  doNotContact: boolean
  reason: string | null
}) {
  const [asking, setAsking] = useState(false)
  const [setState, setAction, setting] = useActionState(setDoNotContactAction, null)
  const [clearState, clearAction, clearing] = useActionState(clearDoNotContactAction, null)
  useActionFeedback(setState)
  useActionFeedback(clearState)

  const [seen, setSeen] = useState({ setState, clearState })
  if (seen.setState !== setState || seen.clearState !== clearState) {
    setSeen({ setState, clearState })
    // Only the one that just finished: the other may still hold an older success.
    if ((seen.setState !== setState ? setState : clearState)?.success) setAsking(false)
  }

  const busy = setting || clearing
  return (
    <>
      <p className="max-w-xl text-body">
        {doNotContact
          ? `On. Nothing can be written or sent to ${businessName}.${reason ? ` Reason: ${reason}` : ""}`
          : "Turn this on if they ask to be left alone. It blocks writing and sending until someone turns it off."}
      </p>
      <Button type="button" variant="outline" className="mt-4" onClick={() => setAsking(true)}>
        {doNotContact ? "Turn off Do Not Contact" : "Turn on Do Not Contact"}
      </Button>
      <ConfirmDialog
        open={asking}
        onClose={() => setAsking(false)}
        busy={busy}
        title={doNotContact ? `Allow contact with ${businessName} again?` : `Stop all contact with ${businessName}?`}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setAsking(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" form={`dnc-${businessId}`} variant={doNotContact ? "secondary" : "destructive"} loading={busy}>
              {busy ? "Saving" : doNotContact ? "Turn off" : "Turn on"}
            </Button>
          </>
        }
      >
        <form
          id={`dnc-${businessId}`}
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            startTransition(() => (doNotContact ? clearAction(data) : setAction(data)))
          }}
        >
          <input type="hidden" name="business_id" value={businessId} />
          {doNotContact ? (
            <p>
              Messages can be written and sent to them again.
              {reason && ` It was turned on because: ${reason}`}
            </p>
          ) : (
            <>
              <p>Nothing can be written or sent to them until someone turns this off.</p>
              <div className="mt-4 mb-1 flex flex-col gap-2 text-ink">
                <Label htmlFor={`dnc-reason-${businessId}`}>Reason (optional)</Label>
                <Input id={`dnc-reason-${businessId}`} name="reason" placeholder="They asked us to stop" />
              </div>
            </>
          )}
        </form>
        <ErrorText>{doNotContact ? clearState?.error : setState?.error}</ErrorText>
      </ConfirmDialog>
    </>
  )
}
