"use client"

import { useActionState, useEffect, useRef, useState, startTransition } from "react"
import Link from "next/link"
import { CircleCheck } from "lucide-react"

import {
  approveOutreachDraftAction,
  editOutreachDraftAction,
  rejectOutreachDraftAction,
  retryOutreachSendAction,
  sendOutreachDraftAction,
} from "@/app/actions/outreach"
import { ConfirmSend } from "@/components/messages/confirm-send"
import { Button } from "@/components/ui/button"
import { Dots } from "@/components/ui/dots"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Disclosure, ErrorText, ScoreBar } from "@/components/ui/page"
import { Textarea } from "@/components/ui/textarea"
import { harareDateTime } from "@/lib/dates"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { useUnsavedChanges } from "@/lib/hooks/use-unsaved-changes"
import { CHANNEL_LABELS } from "@/lib/labels"
import { checkText, type CheckIssue } from "@/lib/outreach/check-text"
import { canEditMessage, canRejectMessage, messageState } from "@/lib/outreach/message-state"
import type { SendContext } from "@/lib/outreach/send-context"
import { toWhatsAppTemplateText } from "@/lib/outreach/whatsapp-text"
import type { Tables } from "@/lib/types/database.types"

const SCORE_PARTS = [
  { key: "business_name_reference", max: 15, label: "Names the business" },
  { key: "evidence_specific_reference", max: 20, label: "Mentions something found about them" },
  { key: "opportunity_specificity", max: 15, label: "Is about their opportunity" },
  { key: "relevant_service_reference", max: 15, label: "Names what you offer" },
  { key: "contact_personalization", max: 10, label: "Greets the person" },
  { key: "location_industry_relevance", max: 10, label: "Mentions their place or trade" },
  { key: "cta_quality", max: 15, label: "Ends with a clear question" },
] as const

/**
 * One written message: read it as it will arrive, see its checks, and do the
 * one thing that comes next. Used for first messages and for replies, so
 * there is a single way to approve and send in the whole app.
 */
export function MessageView({
  businessId,
  businessName,
  draft,
  send,
  attempt,
  doNotContact,
  note,
  onEditing,
}: {
  businessId: string
  businessName: string
  draft: Tables<"outreach_drafts">
  send: SendContext
  attempt: Tables<"outreach_send_attempts"> | null
  doNotContact: boolean
  /** Something to know before acting, such as another version already sent. */
  note?: string
  onEditing?: (editing: boolean) => void
}) {
  const [editing, setEditingState] = useState(false)
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [confirming, setConfirming] = useState(false)
  const bar = useRef<HTMLDivElement>(null)

  const [editState, editAction, editPending] = useActionState(editOutreachDraftAction, null)
  const [approveState, approveAction, approvePending] = useActionState(approveOutreachDraftAction, null)
  const [rejectState, rejectAction, rejectPending] = useActionState(rejectOutreachDraftAction, null)
  const [sendState, sendAction, sendPending] = useActionState(sendOutreachDraftAction, null)
  const [retryState, retryAction, retryPending] = useActionState(retryOutreachSendAction, null)
  useActionFeedback(editState)
  useActionFeedback(approveState)
  useActionFeedback(rejectState)
  useActionFeedback(sendState)
  useActionFeedback(retryState)

  const unsaved = editing && (body !== draft.body || subject !== (draft.subject ?? ""))
  const mayLeave = useUnsavedChanges(unsaved)

  const setEditing = (next: boolean) => {
    if (next) {
      setSubject(draft.subject ?? "")
      setBody(draft.body)
    }
    setEditingState(next)
    onEditing?.(next)
  }

  // Close the editor or the send box once the server has answered. Anything
  // that went wrong is then said beside the message, where it stays.
  const states = { editState, approveState, rejectState, sendState, retryState }
  const [seen, setSeen] = useState(states)
  const [lastError, setLastError] = useState<string>()
  const finished = (Object.keys(states) as (keyof typeof states)[]).filter((key) => seen[key] !== states[key])
  if (finished.length > 0) {
    setSeen(states)
    if (finished.includes("editState") && editState?.success) setEditingState(false)
    if (finished.includes("sendState") || finished.includes("retryState")) setConfirming(false)
    // Only what was done last counts: an edit, or a try that worked, clears
    // it. A failed save is said in the editor instead.
    const last = finished[finished.length - 1]
    if (last !== "editState" || editState?.success) setLastError(last === "editState" ? undefined : states[last]?.error)
  }
  useEffect(() => {
    if (editState?.success) onEditing?.(false)
    // Only when a save finishes, not when the parent passes a new function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editState])

  // The button that was pressed is often gone afterwards: move the keyboard
  // to the bar, which now says what is true.
  const version = `${draft.status}-${draft.updated_at}`
  const lastVersion = useRef(version)
  useEffect(() => {
    if (lastVersion.current === version) return
    lastVersion.current = version
    if (document.activeElement === document.body) bar.current?.focus({ preventScroll: true })
  }, [version])

  const whatsapp = draft.channel === "WHATSAPP"
  const reply = draft.message_type === "RESPONSE"
  const issues = (draft.validation_errors as CheckIssue[] | null) ?? []
  const scores = (draft.personalization_reasoning as Record<string, number> | null) ?? {}
  const state = messageState({
    status: draft.status,
    validationStatus: draft.validation_status,
    doNotContact,
    channelReady: send.ready,
    hasAddress: !!send.address,
    retryable: attempt?.retryable,
  })
  const who = send.name?.split(" ")[0] ?? businessName
  const how = whatsapp ? "on WhatsApp" : "by email"
  // The bar already says why the last try failed; don't say it twice.
  const said = draft.status === "FAILED" && !!attempt?.error_message && !!lastError?.includes(attempt.error_message)
  const error = said ? undefined : lastError

  const ids = (
    <>
      <input type="hidden" name="draft_id" value={draft.id} />
      <input type="hidden" name="business_id" value={businessId} />
    </>
  )

  if (editing) {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          // Not `action=`: that empties the boxes even when saving failed.
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          startTransition(() => editAction(data))
        }}
      >
        {ids}
        {!whatsapp && (
          <div className="flex flex-col gap-2">
            <Label htmlFor={`subject-${draft.id}`}>Subject</Label>
            <Input
              id={`subject-${draft.id}`}
              name="subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              disabled={editPending}
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor={`body-${draft.id}`}>Message</Label>
          <Textarea
            id={`body-${draft.id}`}
            name="body"
            autoFocus
            required
            value={body}
            onChange={(event) => setBody(event.target.value)}
            disabled={editPending}
            aria-describedby={`body-note-${draft.id}`}
            className="min-h-64 text-row"
          />
          <p id={`body-note-${draft.id}`} className="text-note text-quiet">
            {whatsapp && "WhatsApp sends this as one paragraph, without your line breaks. "}
            Saving checks the message again. You then approve it before it can be sent.
          </p>
        </div>
        {issues.length > 0 && <Checks issues={issues} />}
        <ErrorText>{editState?.error}</ErrorText>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={editPending} disabled={!body.trim()}>
            {editPending ? "Saving" : "Save and check"}
          </Button>
          <Button type="button" variant="ghost" disabled={editPending} onClick={() => mayLeave() && setEditing(false)}>
            Cancel
          </Button>
        </div>
      </form>
    )
  }

  const editButton = (
    <Button type="button" variant="default" onClick={() => setEditing(true)}>
      Edit
    </Button>
  )
  const bars: Record<typeof state, { title: string; line?: React.ReactNode; button?: React.ReactNode }> = {
    fix: {
      title:
        issues.length > 0
          ? `Fix ${issues.length === 1 ? "one thing" : `${issues.length} things`} before you can approve`
          : "This needs fixing before you can approve",
      button: editButton,
    },
    approve: {
      title: "Happy with it?",
      line: "Approving doesn't send it.",
      button: (
        <form action={approveAction} className="contents">
          {ids}
          <Button type="submit" loading={approvePending}>
            {approvePending ? "Approving" : "Approve"}
          </Button>
        </form>
      ),
    },
    approved: { title: "Approved", line: "Edit and save it to make it ready to send.", button: editButton },
    send: {
      title: `Ready to go to ${who} ${how}`,
      line: "You'll see it once more before it goes.",
      button: (
        <Button type="button" onClick={() => setConfirming(true)}>
          Send…
        </Button>
      ),
    },
    not_set_up: {
      title: `${CHANNEL_LABELS[draft.channel]} isn't set up yet, so this can't be sent`,
      line: (
        <Link href="/outreach" className="font-semibold underline underline-offset-2">
          See what to do
        </Link>
      ),
    },
    no_address: {
      title: whatsapp ? "There's no WhatsApp number to send this to" : "There's no email address to send this to",
      line: whatsapp
        ? "The app has no place to add a WhatsApp number yet. You can copy the text and send it from WhatsApp yourself."
        : "Add a contact with an email address first.",
    },
    blocked: {
      title: "Do Not Contact is on",
      line: `Nothing can be sent to ${businessName}.`,
    },
    sending: { title: "Being sent now", line: "Reload the page in a moment to see how it went.", button: <Dots /> },
    sent: {
      title: `Sent to ${send.name ?? attempt?.recipient_address ?? businessName}`,
      line: [
        attempt && harareDateTime(attempt.completed_at ?? attempt.attempted_at),
        attempt && send.name ? attempt.recipient_address : null,
      ]
        .filter(Boolean)
        .join(", "),
    },
    failed_retry: {
      title: "It wasn't sent",
      line: attempt?.error_message ?? "Something went wrong on the way.",
      button: (
        <Button type="button" onClick={() => setConfirming(true)}>
          Retry…
        </Button>
      ),
    },
    failed_final: {
      title: "It wasn't sent",
      line: `${attempt?.error_message ?? "Something went wrong on the way."} Trying again won't help. Change the message or the contact details first.`,
      button: editButton,
    },
    rejected: { title: "You rejected this version", line: "Edit it if you want to use it after all.", button: editButton },
  }
  const now = bars[state]
  const editInBar = now.button === editButton

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="rounded-control bg-tint p-5 sm:p-6">
        {!whatsapp && (
          <p className="mb-4 border-b border-hairline pb-4 text-row font-semibold break-words">
            <span className="block text-note font-normal text-quiet">Subject</span>
            {draft.subject || "No subject yet"}
          </p>
        )}
        <p className="max-w-[65ch] text-row leading-relaxed break-words whitespace-pre-wrap">
          {whatsapp ? toWhatsAppTemplateText(draft.body) : draft.body}
        </p>
      </div>

      {draft.validation_status === "PASSED" ? (
        <p className="flex items-center gap-2 text-body font-medium text-positive">
          <CircleCheck aria-hidden className="size-5 shrink-0" />
          Passed all checks
        </p>
      ) : (
        <Checks issues={issues} />
      )}

      <div className="flex flex-col">
        {draft.personalization_score !== null && !reply && (
          <Disclosure title={`Message score: ${draft.personalization_score} of 100`}>
            <div className="flex flex-col gap-4 py-2">
              {SCORE_PARTS.map((part) => (
                <ScoreBar key={part.key} label={part.label} value={scores[part.key] ?? null} max={part.max} />
              ))}
              {!!scores.generic_language_penalty && (
                <p className="text-body">
                  <span className="font-semibold">{scores.generic_language_penalty} taken off</span> for sales talk.
                </p>
              )}
            </div>
          </Disclosure>
        )}
        {draft.rationale && (
          <Disclosure title="Why it says this">
            <p className="max-w-[65ch] text-body">{draft.rationale}</p>
          </Disclosure>
        )}
      </div>

      <div
        ref={bar}
        tabIndex={-1}
        role="group"
        aria-label="What to do with this message"
        // In its place under the message, never floating over it: nobody
        // should be able to approve words they can't see.
        className="on-ink flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-hero bg-night p-4 text-on-night sm:py-3 sm:pr-3 sm:pl-6"
      >
        <div aria-live="polite" className="min-w-0 flex-1 basis-52">
          <p className="text-body font-semibold">{now.title}</p>
          {now.line && <p className="text-note break-words text-on-night-quiet">{now.line}</p>}
          {note && (state === "approve" || state === "send") && <p className="text-note text-on-night-quiet">{note}</p>}
          {error && (
            <p role="alert" className="mt-1 text-body font-semibold text-on-night-danger">
              {error}
            </p>
          )}
        </div>
        {now.button && <div className="flex shrink-0 max-sm:w-full max-sm:[&_button]:w-full">{now.button}</div>}
      </div>

      {(canEditMessage(draft.status) || canRejectMessage(draft.status)) && (
        <div className="-mt-1 flex flex-wrap items-center gap-1">
          {canEditMessage(draft.status) && !editInBar && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          {canRejectMessage(draft.status) && (
            <form action={rejectAction}>
              {ids}
              <Button type="submit" variant="ghost" size="sm" loading={rejectPending}>
                {rejectPending ? "Rejecting" : "Reject this version"}
              </Button>
            </form>
          )}
          <p className="px-2 text-note text-quiet">
            Written {harareDateTime(draft.generated_at)}
            {draft.is_user_edited && ", changed by hand since"}
          </p>
        </div>
      )}

      {(state === "send" || state === "failed_retry") && (
        <ConfirmSend
          open={confirming}
          onClose={() => setConfirming(false)}
          businessId={businessId}
          businessName={businessName}
          draft={draft}
          send={send}
          action={state === "send" ? sendAction : retryAction}
          pending={sendPending || retryPending}
        />
      )}
    </div>
  )
}

function Checks({ issues }: { issues: CheckIssue[] }) {
  return (
    <div className="rounded-control bg-attention p-4 text-body text-on-attention">
      <p className="font-semibold">To fix</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {issues.map((issue, index) => (
          <li key={index} className="break-words">
            {checkText(issue)}
          </li>
        ))}
      </ul>
    </div>
  )
}
