import { describe, expect, it } from "vitest"

import { opportunityWords, outreachOf, websiteWords } from "./prospect-row"

const none = {
  do_not_contact: false,
  has_approved_draft: false,
  awaiting_approval: false,
  needs_review: false,
  has_outreach_draft: false,
  has_active_sales_strategy: false,
  has_sent_message: false,
  has_failed_message: false,
}

describe("outreachOf", () => {
  it("puts Do Not Contact before everything else", () => {
    expect(outreachOf({ ...none, do_not_contact: true, has_approved_draft: true }).status?.label).toBe("Do not contact")
  })

  it("keeps both facts when one version is approved and another needs fixing", () => {
    const all = { ...none, has_outreach_draft: true, has_approved_draft: true, needs_review: true }
    expect(outreachOf(all)).toMatchObject({ status: { label: "Ready to send" }, note: "Another needs fixing" })
  })

  it("follows the message from plan to approval", () => {
    expect(outreachOf(none)).toEqual({ status: null, note: "Not started" })
    expect(outreachOf({ ...none, has_active_sales_strategy: true }).note).toBe("Sales plan only")
    expect(outreachOf({ ...none, has_outreach_draft: true }).status?.label).toBe("Written")
    expect(outreachOf({ ...none, has_outreach_draft: true, needs_review: true }).status?.label).toBe("Needs fixing")
    expect(outreachOf({ ...none, has_outreach_draft: true, awaiting_approval: true }).status?.label).toBe("To approve")
  })
})

it("says when a message was sent or failed", () => {
  const written = { ...none, has_outreach_draft: true }
  expect(outreachOf({ ...written, has_sent_message: true }).status?.label).toBe("Sent")
  expect(outreachOf({ ...written, has_sent_message: true, has_failed_message: true }).status?.label).toBe("Failed")
})

describe("websiteWords", () => {
  const audit = (overall_score: number | null, audit_status: "COMPLETED" | "UNREACHABLE" | "NO_WEBSITE") => ({
    overall_score,
    audit_status,
    audited_at: "2026-12-01",
  })
  it("tells a score, a failed check, no check and no website apart", () => {
    expect(websiteWords({ website: "x", latest_audit: audit(0, "COMPLETED") })).toBe("Website 0 of 100")
    expect(websiteWords({ website: "x", latest_audit: audit(null, "UNREACHABLE") })).toBe("Website check: couldn't reach it")
    expect(websiteWords({ website: "x", latest_audit: null })).toBe("Website not checked")
    expect(websiteWords({ website: null, latest_audit: audit(null, "NO_WEBSITE") })).toBe("No website")
    expect(websiteWords({ website: null, latest_audit: null })).toBe("No website known")
  })
})

it("counts opportunities in the right words", () => {
  expect(opportunityWords({ opportunity_count: 0, top_opportunity_score: null })).toBe("No opportunities yet")
  expect(opportunityWords({ opportunity_count: 1, top_opportunity_score: null })).toBe("1 opportunity")
  expect(opportunityWords({ opportunity_count: 2, top_opportunity_score: 84 })).toBe("2 opportunities, best 84")
})
