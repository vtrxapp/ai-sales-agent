"use client"

import { startTransition, useActionState, useState } from "react"

import { updateOpportunityStatusAction } from "@/app/actions/businesses"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/page"
import { Select } from "@/components/ui/select"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { statusOf } from "@/lib/labels"
import { Constants, type Enums } from "@/lib/types/database.types"

/** What you think of an opportunity. "Good fit" is what lets a message be suggested. */
export function OpportunityStatusControl({
  businessId,
  opportunityId,
  currentStatus,
}: {
  businessId: string
  opportunityId: string
  currentStatus: Enums<"opportunity_status">
}) {
  const [state, action, pending] = useActionState(updateOpportunityStatusAction, null)
  useActionFeedback(state)
  const [value, setValue] = useState(currentStatus)
  const [saved, setSaved] = useState(currentStatus)
  if (saved !== currentStatus) {
    setSaved(currentStatus)
    setValue(currentStatus)
  }
  const markGoodFit = () => {
    const data = new FormData()
    data.set("business_id", businessId)
    data.set("opportunity_id", opportunityId)
    data.set("status", "QUALIFIED")
    setValue("QUALIFIED")
    startTransition(() => action(data))
  }
  const id = `opportunity-status-${opportunityId}`

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="business_id" value={businessId} />
      <input type="hidden" name="opportunity_id" value={opportunityId} />
      <input type="hidden" name="status" value={value} />
      <label htmlFor={id} className="text-note text-quiet">
        Your view
      </label>
      <Select
        id={id}
        value={value}
        onChange={(event) => setValue(event.target.value as Enums<"opportunity_status">)}
        disabled={pending}
        className="w-40"
      >
        {Constants.public.Enums.opportunity_status.map((status) => (
          <option key={status} value={status}>
            {statusOf("opportunity", status).label}
          </option>
        ))}
      </Select>
      {currentStatus === "IDENTIFIED" && value === currentStatus && !pending && (
        <Button type="button" variant="outline" size="sm" onClick={markGoodFit}>
          Mark as a good fit
        </Button>
      )}
      {(value !== currentStatus || pending) && (
        <Button type="submit" variant="secondary" size="sm" loading={pending}>
          {pending ? "Saving" : "Save"}
        </Button>
      )}
      <ErrorText>{state?.error}</ErrorText>
    </form>
  )
}
