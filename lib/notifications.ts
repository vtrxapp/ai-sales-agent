import { readableActivity } from "@/lib/activity-text"

// Pure logic behind the top-bar notifications bell: merge recent replies and
// activity into one newest-first list, and count what's new since last look.

export type NotificationKind = "reply" | "activity"

export type NotificationItem = {
  id: string
  kind: NotificationKind
  title: string
  detail: string | null
  href: string | null
  at: string
}

export type ReplyRow = {
  id: string
  conversation_id: string | null
  business_id: string | null
  sender_identifier: string
  message_body: string
  received_at: string
  businesses: { name: string } | null
}

export type ActivityRow = {
  id: string
  entity_type: string
  entity_id: string | null
  campaign_id: string | null
  description: string
  created_at: string
}

export const NOTIFICATION_LIMIT = 20
const SNIPPET_LENGTH = 90

export function snippet(text: string, max: number = SNIPPET_LENGTH): string {
  const flat = text.replace(/\s+/g, " ").trim()
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`
}

function replyHref(row: ReplyRow): string {
  if (row.conversation_id) return `/responses/${row.conversation_id}`
  if (row.business_id) return `/prospects/${row.business_id}`
  return "/responses"
}

export function activityHref(row: ActivityRow): string | null {
  if (row.entity_type === "business" && row.entity_id) return `/prospects/${row.entity_id}`
  if (row.entity_type === "campaign" && (row.entity_id ?? row.campaign_id)) {
    return `/campaigns/${row.entity_id ?? row.campaign_id}`
  }
  if (row.campaign_id) return `/campaigns/${row.campaign_id}`
  return null
}

export function buildNotifications(
  replies: ReplyRow[],
  activities: ActivityRow[],
  limit: number = NOTIFICATION_LIMIT
): NotificationItem[] {
  const replyItems: NotificationItem[] = replies.map((row) => ({
    id: `reply:${row.id}`,
    kind: "reply",
    title: `New reply from ${row.businesses?.name ?? row.sender_identifier}`,
    detail: snippet(row.message_body) || null,
    href: replyHref(row),
    at: row.received_at,
  }))

  // Inbound messages also log an activity; the reply item above is the
  // richer version, so skip the duplicate.
  const activityItems: NotificationItem[] = activities
    .filter((row) => row.entity_type !== "inbound_message")
    .map((row) => ({
      id: `activity:${row.id}`,
      kind: "activity",
      title: readableActivity(row.description),
      detail: null,
      href: activityHref(row),
      at: row.created_at,
    }))

  return [...replyItems, ...activityItems]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit)
}

/** Items newer than the last time the panel was opened (all, if never). */
export function countUnseen(items: NotificationItem[], lastSeenIso: string | null): number {
  if (!lastSeenIso) return items.length
  const lastSeen = new Date(lastSeenIso).getTime()
  if (Number.isNaN(lastSeen)) return items.length
  return items.filter((item) => new Date(item.at).getTime() > lastSeen).length
}

export function isUnseen(item: NotificationItem, lastSeenIso: string | null): boolean {
  return countUnseen([item], lastSeenIso) === 1
}
