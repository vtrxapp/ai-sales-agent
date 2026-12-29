import { CHANNEL_LABELS, humanize, pipelineStatusLabel, statusOf, STATUSES, type Status } from "@/lib/labels"
import { Constants, type Enums } from "@/lib/types/database.types"

/** What the Replies list shows of a conversation: only this is sent to the browser. */
export type ReplyRow = {
  id: string
  business: string
  industry: string | null
  stage: Enums<"pipeline_status">
  leadScore: number | null
  channel: Enums<"outreach_channel">
  status: Enums<"conversation_status">
  unread: number
  at: string | null
  /** The start of what they last wrote, or null when nothing has come in. */
  text: string | null
  intent: Enums<"response_intent"> | null
  sentiment: Enums<"response_sentiment"> | null
  analysis: Enums<"message_classification_status"> | null
  next: string | null
}

// Names in the address never change: Overview and people's bookmarks use them.
const CHOICES = {
  status: Constants.public.Enums.conversation_status,
  channel: Constants.public.Enums.outreach_channel,
  intent: Constants.public.Enums.response_intent,
  crm_stage: Constants.public.Enums.pipeline_status,
} as const

export type ReplyFilters = {
  status: Enums<"conversation_status"> | null
  channel: Enums<"outreach_channel"> | null
  intent: Enums<"response_intent"> | null
  industry: string | null
  crm_stage: Enums<"pipeline_status"> | null
}
export type ReplyFilterName = keyof ReplyFilters
export const REPLY_FILTER_NAMES: ReplyFilterName[] = ["status", "channel", "intent", "industry", "crm_stage"]

export function readReplyFilters(params: URLSearchParams): ReplyFilters {
  const choice = (name: keyof typeof CHOICES) => {
    const value = params.get(name)
    return value && (CHOICES[name] as readonly string[]).includes(value) ? value : null
  }
  return {
    status: choice("status"),
    channel: choice("channel"),
    intent: choice("intent"),
    industry: params.get("industry") || null,
    crm_stage: choice("crm_stage"),
  } as ReplyFilters
}

export function filterReplies(rows: ReplyRow[], filters: ReplyFilters): ReplyRow[] {
  return rows.filter(
    (row) =>
      (!filters.status || row.status === filters.status) &&
      (!filters.channel || row.channel === filters.channel) &&
      (!filters.intent || row.intent === filters.intent) &&
      (!filters.industry || row.industry === filters.industry) &&
      (!filters.crm_stage || row.stage === filters.crm_stage)
  )
}

/** The Replies address with some filters changed (or taken off, for null) and the others kept. */
export function repliesHref(params: URLSearchParams, change: Partial<Record<ReplyFilterName, string | null>>): string {
  const next = new URLSearchParams([...params].filter(([name, value]) => value !== "" && !(name in change)))
  for (const [name, value] of Object.entries(change)) if (value) next.set(name, value)
  const query = next.toString()
  return query ? `/responses?${query}` : "/responses"
}

/** The two everyday choices have their own switch, so they aren't counted or shown as filters. */
export function isEverydayStatus(status: string | null): boolean {
  return status === null || status === "WAITING_FOR_US" || status === "WAITING_FOR_THEM"
}

/** The filters that are on, in words. */
export function activeReplyFilters(filters: ReplyFilters): { name: ReplyFilterName; label: string }[] {
  const chips: { name: ReplyFilterName; label: string }[] = []
  if (!isEverydayStatus(filters.status)) chips.push({ name: "status", label: statusOf("conversation", filters.status!).label })
  if (filters.channel) chips.push({ name: "channel", label: CHANNEL_LABELS[filters.channel] })
  if (filters.intent) chips.push({ name: "intent", label: statusOf("intent", filters.intent).label })
  if (filters.industry) chips.push({ name: "industry", label: `Industry: ${filters.industry}` })
  if (filters.crm_stage) chips.push({ name: "crm_stage", label: `Stage: ${pipelineStatusLabel(filters.crm_stage)}` })
  return chips
}

/** What the last message means: the AI's reading of it, or why there isn't one. */
export function meaningOf(row: Pick<ReplyRow, "text" | "intent" | "analysis">): Status | null {
  if (row.text === null) return null
  if (row.intent) return statusOf("intent", row.intent)
  return row.analysis && row.analysis in STATUSES.analysis ? statusOf("analysis", row.analysis) : null
}

/** "Email. Lead score 86. Positive tone." */
export function replyFacts(row: Pick<ReplyRow, "channel" | "leadScore" | "sentiment">): string {
  return [
    CHANNEL_LABELS[row.channel],
    row.leadScore !== null && `Lead score ${row.leadScore}`,
    row.sentiment && `${humanize(row.sentiment)} tone`,
  ]
    .filter(Boolean)
    .join(". ")
}
