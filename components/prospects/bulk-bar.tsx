"use client"

import { startTransition, useActionState, useId, useState } from "react"
import { X } from "lucide-react"
import { toast } from "sonner"

import {
  bulkResearchAction,
  bulkScoreAction,
  bulkUpdateStatusAction,
  type BulkActionState,
} from "@/app/actions/businesses"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/dialog"
import { InkBar } from "@/components/ui/ink-bar"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { pipelineStatusLabel, plural } from "@/lib/labels"
import { Constants } from "@/lib/types/database.types"

// The server refuses more than this too.
const MAX_AI = 10

const JOBS = { research: bulkResearchAction, score: bulkScoreAction, stage: bulkUpdateStatusAction }
type Job = keyof typeof JOBS

/** What can be done with the businesses that are ticked, and what it costs, before the tap. */
export function BulkBar({ ids, onClear }: { ids: string[]; onClear: () => void }) {
  const [state, run, pending] = useActionState(
    async (_: BulkActionState, { job, data }: { job: Job; data: FormData }) => {
      const result = await JOBS[job](null, data)
      // Said here, not in an effect: when a stage is on show, the businesses
      // just moved out of it leave the list, and this bar goes with them.
      if (result?.summary) toast.success(result.summary)
      return result
    },
    null
  )
  const [job, setJob] = useState<Job | null>(null)
  const [choosing, setChoosing] = useState(false)
  const [stage, setStage] = useState("")
  const stageId = useId()

  const start = (next: Job) => {
    const data = new FormData()
    for (const id of ids) data.append("business_ids", id)
    if (next === "stage") data.set("status", stage)
    setJob(next)
    startTransition(() => run({ job: next, data }))
  }

  const tooMany = ids.length > MAX_AI
  const businesses = plural(ids.length, "business", "businesses")

  return (
    <>
    <InkBar label={`${ids.length} selected`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <p role="status" className="text-row font-semibold tabular-nums">
              {ids.length} selected
            </p>
            <button
              type="button"
              onClick={onClear}
              disabled={pending}
              className="-my-1 inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-note font-semibold hover:bg-white/10 disabled:opacity-60"
            >
              <X aria-hidden className="size-4" />
              Clear
            </button>
          </div>
          <p className="text-note text-on-night-quiet">
            {pending && job !== "stage"
              ? `${job === "research" ? "Researching" : "Scoring"} ${businesses}, one after another. Keep this page open.`
              : tooMany
                ? `Research and Score take up to ${MAX_AI} at a time. Untick ${ids.length - MAX_AI} to use them.`
                : `Research and Score use paid AI for ${ids.length === 1 ? "this business" : `each of the ${ids.length}`}. Up to ${MAX_AI} at a time.`}
          </p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Button
            type="button"
            variant="onInk"
            loading={pending && job === "research"}
            disabled={pending || tooMany}
            onClick={() => start("research")}
          >
            {pending && job === "research" ? "Researching" : "Research"}
          </Button>
          <Button
            type="button"
            variant="onInk"
            loading={pending && job === "score"}
            disabled={pending || tooMany}
            onClick={() => start("score")}
          >
            {pending && job === "score" ? "Scoring" : "Score"}
          </Button>
          <Button
            type="button"
            variant="onInk"
            className="max-sm:col-span-2"
            loading={pending && job === "stage"}
            disabled={pending}
            onClick={() => {
              setStage("")
              setChoosing(true)
            }}
          >
            {pending && job === "stage" ? "Moving" : "Change stage"}
          </Button>
        </div>
      </div>
      {state?.error && !pending && (
        <p role="alert" className="mt-2 text-body font-medium text-on-night-danger">
          {state.error}
        </p>
      )}
    </InkBar>

      <ConfirmDialog
        open={choosing}
        onClose={() => setChoosing(false)}
        title={`Change the stage of ${businesses}`}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setChoosing(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!stage}
              onClick={() => {
                setChoosing(false)
                start("stage")
              }}
            >
              {stage ? `Move to ${pipelineStatusLabel(stage)}` : "Choose a stage"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2 pb-1 text-ink">
          <Label htmlFor={stageId}>New stage</Label>
          <Select id={stageId} value={stage} onChange={(event) => setStage(event.target.value)}>
            <option value="" disabled>
              Choose a stage
            </option>
            {Constants.public.Enums.pipeline_status.map((status) => (
              <option key={status} value={status}>
                {pipelineStatusLabel(status)}
              </option>
            ))}
          </Select>
          <p className="text-note text-quiet">Nobody is contacted, and it&apos;s free.</p>
        </div>
      </ConfirmDialog>
    </>
  )
}
