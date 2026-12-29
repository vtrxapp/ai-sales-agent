import type { LeadSearchOutcome } from "@/lib/lead-search/status"
import type { Enums } from "@/lib/types/database.types"

// Plain-English names for values stored in the database, and what each status
// means. The stored values (and every URL filter that uses them) stay exactly
// the same - only what the user reads changes.

/** The five meanings a status can have. The words always say it too. */
export type StatusTone =
  | "progress" // under way
  | "done" // finished well
  | "attention" // someone has to act
  | "problem" // something went wrong or was refused
  | "neutral" // an outcome, or nothing started yet

export type Status = { label: string; tone: StatusTone }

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

const status = (label: string, tone: StatusTone): Status => ({ label, tone })

const STAGE_TONES: Record<Enums<"pipeline_status">, StatusTone> = {
  NEW: "neutral",
  QUALIFIED: "progress",
  CONTACTED: "progress",
  REPLIED: "attention",
  MEETING: "progress",
  PROPOSAL: "progress",
  WON: "done",
  LOST: "neutral",
}

/** Every status in the app: its words and its tone, in one place. */
export const STATUSES = {
  stage: Object.fromEntries(
    Object.entries(PIPELINE_STATUS_LABELS).map(([key, label]) => [
      key,
      status(label, STAGE_TONES[key as Enums<"pipeline_status">]),
    ])
  ) as Record<Enums<"pipeline_status">, Status>,
  draft: {
    DRAFT: status("Draft", "neutral"),
    NEEDS_REVIEW: status("Needs fixing", "attention"),
    APPROVED: status("Approved", "progress"),
    READY_TO_SEND: status("Ready to send", "progress"),
    SENDING: status("Sending", "progress"),
    SENT: status("Sent", "done"),
    FAILED: status("Failed", "problem"),
    CANCELLED: status("Rejected", "neutral"),
  } satisfies Record<Enums<"outreach_draft_status">, Status>,
  // "Sent" means WhatsApp or the email service accepted it. The app doesn't
  // know whether it arrived or was read, so it never says so.
  sendAttempt: {
    PENDING: status("Sending", "progress"),
    SENT: status("Sent", "done"),
    FAILED: status("Failed", "problem"),
  } satisfies Record<Enums<"send_attempt_status">, Status>,
  conversation: {
    WAITING_FOR_US: status("Needs your reply", "attention"),
    WAITING_FOR_THEM: status("Waiting for them", "progress"),
    OPEN: status("Open", "neutral"),
    CLOSED: status("Closed", "neutral"),
    DO_NOT_CONTACT: status("Do not contact", "problem"),
  } satisfies Record<Enums<"conversation_status">, Status>,
  intent: {
    INTERESTED: status("Interested", "done"),
    POSITIVE_GENERAL: status("Positive", "done"),
    REQUEST_FOR_MEETING: status("Wants to meet", "done"),
    REQUEST_FOR_PRICING: status("Asks for a price", "done"),
    QUESTION: status("Question", "attention"),
    OBJECTION: status("Objection", "attention"),
    NOT_INTERESTED: status("Not interested", "neutral"),
    NEGATIVE_GENERAL: status("Negative", "neutral"),
    WRONG_PERSON: status("Wrong person", "neutral"),
    UNCLEAR: status("Unclear", "neutral"),
    OPT_OUT: status("Asked to stop", "problem"),
  } satisfies Record<Enums<"response_intent">, Status>,
  /** No chip once a reply has been analysed: what it means is shown instead. */
  analysis: {
    PENDING: status("Not analysed yet", "neutral"),
    SKIPPED: status("Can't be analysed", "neutral"),
    FAILED: status("Analysis failed", "problem"),
  } satisfies Partial<Record<Enums<"message_classification_status">, Status>>,
  matching: {
    UNMATCHED: status("Choose a business", "attention"),
    ERROR: status("Problem", "problem"),
  } satisfies Partial<Record<Enums<"message_processing_status">, Status>>,
  leadSearch: {
    running: status("Running", "progress"),
    success: status("Finished", "done"),
    partial: status("Partly finished", "attention"),
    no_results: status("No results", "neutral"),
    failed: status("Didn't finish", "problem"),
  } satisfies Record<LeadSearchOutcome, Status>,
  websiteCheck: {
    COMPLETED: status("Checked", "done"),
    NO_WEBSITE: status("No website", "neutral"),
    UNREACHABLE: status("Couldn't reach it", "attention"),
    INVALID_URL: status("Address looks wrong", "attention"),
    FAILED: status("Failed", "problem"),
  } satisfies Record<Enums<"audit_status">, Status>,
  opportunity: {
    IDENTIFIED: status("Found", "neutral"),
    QUALIFIED: status("Good fit", "progress"),
    PRESENTED: status("Presented", "progress"),
    ACCEPTED: status("Accepted", "done"),
    REJECTED: status("Rejected", "neutral"),
    CLOSED: status("Closed", "neutral"),
  } satisfies Record<Enums<"opportunity_status">, Status>,
  campaign: {
    DRAFT: status("Draft", "neutral"),
    ACTIVE: status("Active", "progress"),
    PAUSED: status("Paused", "attention"),
    COMPLETED: status("Completed", "done"),
    ARCHIVED: status("Archived", "neutral"),
  } satisfies Record<Enums<"campaign_status">, Status>,
}

/** The words and tone for a stored value; unknown ones are readable and neutral. */
export function statusOf(kind: keyof typeof STATUSES, value: string): Status {
  return (STATUSES[kind] as Record<string, Status>)[value] ?? status(humanize(value), "neutral")
}

// Values that are said in words, not shown as a coloured status.

export const CHANNEL_LABELS: Record<Enums<"recommended_channel">, string> = {
  WHATSAPP: "WhatsApp",
  EMAIL: "Email",
  NONE: "No way to reach them yet",
}

export const VARIANT_LABELS: Record<Enums<"outreach_variant">, string> = {
  RECOMMENDED: "Recommended",
  DIRECT: "Direct",
  CONVERSATIONAL: "Conversational",
}

export const OPPORTUNITY_TYPE_LABELS: Record<Enums<"opportunity_type">, string> = {
  WEBSITE_REDESIGN: "Website redesign",
  WEBSITE_DEVELOPMENT: "New website",
  MOBILE_APP: "Mobile app",
  BOOKING_SYSTEM: "Booking system",
  ECOMMERCE: "Online shop",
  CUSTOMER_PORTAL: "Customer portal",
  UI_UX_REDESIGN: "Easier-to-use design",
  AUTOMATION: "Automation",
  AI_INTEGRATION: "AI tools",
  DASHBOARD: "Dashboard",
  CUSTOM_SOFTWARE: "Custom software",
  OTHER: "Other",
}

export const CAMPAIGN_TYPE_LABELS: Record<Enums<"campaign_type">, string> = {
  CLIENT_ACQUISITION: "Win clients",
  USER_ACQUISITION: "Win users",
  SIGNATURE_COLLECTION: "Collect signatures",
  BRAND_AWARENESS: "Get known",
  CONTENT: "Content",
  PARTNERSHIP: "Partnership",
  REFERRAL: "Referral",
}

export const PRIORITY_LABELS: Record<Enums<"opportunity_priority">, string> = {
  CRITICAL: "Very high priority",
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
}

export const COMPLEXITY_LABELS: Record<Enums<"opportunity_complexity">, string> = {
  LOW: "Easy to build",
  MEDIUM: "Medium to build",
  HIGH: "Hard to build",
}

export const VERIFICATION_LABELS: Record<Enums<"contact_verification_status">, string> = {
  VERIFIED: "Checked",
  UNVERIFIED: "Not checked",
  UNKNOWN: "Not known if checked",
}

export const WHATSAPP_LABELS: Record<Enums<"whatsapp_status">, string> = {
  AVAILABLE: "On WhatsApp",
  NOT_AVAILABLE: "Not on WhatsApp",
  UNKNOWN: "Not known if on WhatsApp",
}

export const EVIDENCE_LABELS: Record<Enums<"evidence_type">, string> = {
  OBSERVED: "Seen on their website",
  INFERRED: "Our guess",
}

/** "82, high priority": a score is a figure and a word, never a status. */
export function scoreWords(score: number, classification: string | null | undefined): string {
  return classification ? `${score}, ${leadClassificationLabel(classification).toLowerCase()}` : String(score)
}

/** "1 business", "2 businesses". */
export function plural(count: number, one: string, many: string = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}
