import type { Enums } from "@/lib/types/database.types"

// Every "Write message" makes up to three versions of one message, and keeps
// the ones written before. This works out which versions belong together, so
// the screen shows the current ones and Overview counts each message once.

type Version = {
  id: string
  variant: Enums<"outreach_variant">
  generated_at: string
  sales_strategy_id: string
}

const ORDER: Enums<"outreach_variant">[] = ["RECOMMENDED", "DIRECT", "CONVERSATIONAL"]
const newestFirst = (a: { generated_at: string }, b: { generated_at: string }) =>
  new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime()

/**
 * The versions to choose between now, and the earlier ones. The newest writing
 * is current (each writing makes its own sales plan); one of each kind is kept.
 */
export function splitVersions<T extends Version>(drafts: T[]): { current: T[]; earlier: T[] } {
  const sorted = [...drafts].sort(newestFirst)
  const newest = sorted[0]
  if (!newest) return { current: [], earlier: [] }
  const current = new Map<string, T>()
  for (const draft of sorted) {
    if (draft.sales_strategy_id === newest.sales_strategy_id && !current.has(draft.variant)) {
      current.set(draft.variant, draft)
    }
  }
  const shown = [...current.values()].sort((a, b) => ORDER.indexOf(a.variant) - ORDER.indexOf(b.variant))
  const ids = new Set(shown.map((draft) => draft.id))
  return { current: shown, earlier: sorted.filter((draft) => !ids.has(draft.id)) }
}

export type ApprovalDraft = {
  status: Enums<"outreach_draft_status">
  validation_status: Enums<"validation_status">
  message_type: Enums<"outreach_message_type">
  generated_at: string
  sales_strategy_id: string
}

/**
 * Does this business have a first message that passed its checks and only
 * needs someone to approve it? Once one version is approved or sent, the
 * versions not chosen stop counting. Replies aren't counted here: Overview
 * already lists them as businesses waiting for a reply.
 */
export function awaitsApproval(drafts: ApprovalDraft[]): boolean {
  const first = drafts.filter((draft) => draft.message_type === "INITIAL_OUTREACH").sort(newestFirst)
  const round = first.filter((draft) => draft.sales_strategy_id === first[0].sales_strategy_id)
  const chosen = round.some((draft) =>
    ["APPROVED", "READY_TO_SEND", "SENDING", "SENT", "FAILED"].includes(draft.status)
  )
  return !chosen && round.some((draft) => draft.status === "DRAFT" && draft.validation_status === "PASSED")
}
