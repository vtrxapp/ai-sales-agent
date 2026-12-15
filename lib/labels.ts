import type { Enums } from "@/lib/types/database.types"

// Plain-English names for values stored in the database. The stored values
// (and every URL filter that uses them) stay exactly the same - only what the
// user reads changes.

export const PIPELINE_STATUS_LABELS: Record<Enums<"pipeline_status">, string> = {
  NEW: "New",
  QUALIFIED: "Good fit",
  CONTACTED: "Contacted",
  REPLIED: "Replied",
  MEETING: "Meeting",
  PROPOSAL: "Proposal sent",
  WON: "Won",
  LOST: "Lost",
}

export const LEAD_CLASSIFICATION_LABELS: Record<Enums<"lead_classification">, string> = {
  EXCEPTIONAL: "Top priority",
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
  VERY_LOW: "Very low priority",
}

export function pipelineStatusLabel(status: string | null | undefined): string {
  if (!status) return "-"
  return PIPELINE_STATUS_LABELS[status as Enums<"pipeline_status">] ?? humanize(status)
}

export function leadClassificationLabel(classification: string | null | undefined): string {
  if (!classification) return "-"
  return LEAD_CLASSIFICATION_LABELS[classification as Enums<"lead_classification">] ?? humanize(classification)
}

/** "READY_TO_SEND" -> "Ready to send". Used for values without a hand-written label. */
export function humanize(value: string): string {
  const words = value.toLowerCase().split("_").filter(Boolean).join(" ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}
