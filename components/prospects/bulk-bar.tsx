"use client"

import { useId, useRef, useState, useTransition } from "react"
import { X } from "lucide-react"
import { toast } from "sonner"

import {
  bulkResearchAction,
  bulkScoreAction,
  bulkUpdateStatusAction,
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

/**
 * One job at a time. This belongs to the page, not the bar or the list: both
 * go away when the last tick is removed or the board is opened, and a job that
 * was forgotten then could be started, and paid for, a second time.
 */
export function useBulkJob() {
  const [running, setRunning] = useState<{ job: Job; count: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const busy = useRef(false)

  const start = (job: Job, data: FormData) => {
    if (busy.current) return
    busy.current = true
    setError(null)
    setRunning({ job, count: data.getAll("business_ids").length })
    startTransition(async () => {
      try {
        const result = await JOBS[job](null, data)
        if (result?.summary) toast.success(result.summary)
        setError(result?.error ?? null)
      } finally {
        busy.current = false
        setRunning(null)
      }
    })
  }

  return { running, error, start, clearError: () => setError(null) }
}
export type BulkJob = ReturnType<typeof useBulkJob>

/** What can be done with the businesses that are ticked, and what it costs, before the tap. */
export function BulkBar({ ids, bulk, onClear }: { ids: string[]; bulk: BulkJob; onClear: () => void }) {
  const { running, error } = bulk
  const job = running?.job
  const pending = running !== null
  const [choosing, setChoosing] = useState(false)
  const [stage, setStage] = useState("")
  const stageId = useId()

  const start = (next: Job) => {
    const data = new FormData()
    for (const id of ids) data.append("business_ids", id)
    if (next === "stage") data.set("status", stage)
    bulk.start(next, data)
  }

  const tooMany = ids.length > MAX_AI
  const none = ids.length === 0
  const businesses = plural(ids.length, "business", "businesses")
  const chosen = none ? "None selected" : `${ids.length} selected`

  return (
    <>
    <InkBar label={chosen}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <p role="status" className="text-row font-semibold tabular-nums">
              {chosen}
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
            {running
              ? `${running.job === "research" ? "Researching" : running.job === "score" ? "Scoring" : "Moving"} ${plural(running.count, "business", "businesses")}, one after another. Keep this page open.`
              : none
                ? "Select businesses to try again."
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
            disabled={pending || none || tooMany}
            onClick={() => start("research")}
          >
            {pending && job === "research" ? "Researching" : "Research"}
          </Button>
          <Button
            type="button"
            variant="onInk"
            loading={pending && job === "score"}
            disabled={pending || none || tooMany}
            onClick={() => start("score")}
          >
            {pending && job === "score" ? "Scoring" : "Score"}
          </Button>
          <Button
            type="button"
            variant="onInk"
            className="max-sm:col-span-2"
            loading={pending && job === "stage"}
            disabled={pending || none}
            onClick={() => {
              setStage("")
              setChoosing(true)
            }}
          >
            {pending && job === "stage" ? "Moving" : "Change stage"}
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-body font-medium text-on-night-danger">
          {error}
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
