"use client"

import { useActionState, useId, useState } from "react"

import { updateStatusAction } from "@/app/actions/businesses"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/page"
import { Select } from "@/components/ui/select"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { pipelineStatusLabel } from "@/lib/labels"
import { Constants, type Enums } from "@/lib/types/database.types"
import { cn } from "@/lib/utils"

/** Moves a business to another stage. Nothing changes until Save is pressed. */
export function StatusControl({
  businessId,
  currentStatus,
  onAccent = false,
  className,
}: {
  businessId: string
  currentStatus: Enums<"pipeline_status">
  onAccent?: boolean
  className?: string
}) {
  const [state, action, pending] = useActionState(updateStatusAction, null)
  useActionFeedback(state)
  const id = useId()

  // Follows the saved stage when it changes, here or elsewhere.
  const [value, setValue] = useState(currentStatus)
  const [saved, setSaved] = useState(currentStatus)
  if (saved !== currentStatus) {
    setSaved(currentStatus)
    setValue(currentStatus)
  }

  return (
    <form action={action} className={cn("flex flex-wrap items-center gap-2", className)}>
      <input type="hidden" name="business_id" value={businessId} />
      <input type="hidden" name="status" value={value} />
      <label htmlFor={id} className="sr-only">
        Stage
      </label>
      <Select
        id={id}
        value={value}
        onChange={(event) => setValue(event.target.value as Enums<"pipeline_status">)}
        disabled={pending}
        className="w-44"
      >
        {Constants.public.Enums.pipeline_status.map((status) => (
          <option key={status} value={status}>
            {pipelineStatusLabel(status)}
          </option>
        ))}
      </Select>
      {(value !== currentStatus || pending) && (
        <Button type="submit" variant={onAccent ? "ink" : "secondary"} loading={pending}>
          {pending ? "Saving" : "Save stage"}
        </Button>
      )}
      <ErrorText className={onAccent ? "text-on-accent" : undefined}>{state?.error}</ErrorText>
    </form>
  )
}
