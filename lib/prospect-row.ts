import { plural, statusOf, type Status } from "@/lib/labels"
import type { BusinessListItem } from "@/lib/services/business-service"

/** What the Prospects list and board show of a business: only this is sent to the browser. */
export type ProspectRow = Pick<
  BusinessListItem,
  | "id"
  | "name"
  | "industry"
  | "city"
  | "location"
  | "website"
  | "phone"
  | "email"
  | "whatsapp_status"
  | "pipeline_status"
  | "do_not_contact"
  | "last_researched_at"
  | "lead_score"
  | "latest_audit"
  | "opportunity_count"
  | "top_opportunity_score"
  | "has_active_sales_strategy"
  | "has_outreach_draft"
  | "needs_review"
  | "awaiting_approval"
  | "has_approved_draft"
  | "has_sent_message"
  | "has_failed_message"
>

export function toProspectRow(b: BusinessListItem): ProspectRow {
  return {
    id: b.id,
    name: b.name,
    industry: b.industry,
    city: b.city,
    location: b.location,
    website: b.website,
    phone: b.phone,
    email: b.email,
    whatsapp_status: b.whatsapp_status,
    pipeline_status: b.pipeline_status,
    do_not_contact: b.do_not_contact,
    last_researched_at: b.last_researched_at,
    lead_score: b.lead_score,
    latest_audit: b.latest_audit,
    opportunity_count: b.opportunity_count,
    top_opportunity_score: b.top_opportunity_score,
    has_active_sales_strategy: b.has_active_sales_strategy,
    has_outreach_draft: b.has_outreach_draft,
    needs_review: b.needs_review,
    awaiting_approval: b.awaiting_approval,
    has_approved_draft: b.has_approved_draft,
    has_sent_message: b.has_sent_message,
    has_failed_message: b.has_failed_message,
  }
}

/** Where writing to them has got to: one status, or plain words when nothing is written yet. */
export function outreachOf(
  row: Pick<
    ProspectRow,
    | "do_not_contact"
    | "has_approved_draft"
    | "awaiting_approval"
    | "needs_review"
    | "has_outreach_draft"
    | "has_active_sales_strategy"
    | "has_sent_message"
    | "has_failed_message"
  >
): { status: Status | null; note: string | null } {
  const fixing = "Another needs fixing"
  if (row.do_not_contact) return { status: statusOf("conversation", "DO_NOT_CONTACT"), note: null }
  if (row.has_approved_draft) return { status: statusOf("draft", "READY_TO_SEND"), note: row.needs_review ? fixing : null }
  if (row.awaiting_approval) {
    return { status: { label: "To approve", tone: "attention" }, note: row.needs_review ? fixing : null }
  }
  if (row.has_failed_message) return { status: statusOf("draft", "FAILED"), note: row.needs_review ? fixing : null }
  if (row.has_sent_message) return { status: statusOf("draft", "SENT"), note: row.needs_review ? fixing : null }
  if (row.needs_review) return { status: statusOf("draft", "NEEDS_REVIEW"), note: null }
  if (row.has_outreach_draft) return { status: { label: "Written", tone: "neutral" }, note: null }
  return { status: null, note: row.has_active_sales_strategy ? "Sales plan only" : "Not started" }
}

/** "Website 58 of 100", or why there is no score. */
export function websiteWords(row: Pick<ProspectRow, "website" | "latest_audit">): string {
  const audit = row.latest_audit
  if (typeof audit?.overall_score === "number") return `Website ${audit.overall_score} of 100`
  if (audit && audit.audit_status !== "COMPLETED") {
    const said = statusOf("websiteCheck", audit.audit_status).label.toLowerCase()
    return audit.audit_status === "NO_WEBSITE" ? "No website" : `Website check: ${said}`
  }
  if (!row.website) return "No website known"
  return audit ? "Website checked, no score" : "Website not checked"
}

/** "2 opportunities, best 84". */
export function opportunityWords(row: Pick<ProspectRow, "opportunity_count" | "top_opportunity_score">): string {
  if (row.opportunity_count === 0) return "No opportunities yet"
  const count = plural(row.opportunity_count, "opportunity", "opportunities")
  return row.top_opportunity_score === null ? count : `${count}, best ${row.top_opportunity_score}`
}
