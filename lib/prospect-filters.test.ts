import { describe, expect, it } from "vitest"

import { activeFilters, applyForm, describeList, FILTER_GROUPS, PANEL_NAMES, readBusinessFilters, readSort } from "./prospect-filters"
import { clearedHref } from "./prospect-view"

const params = (query: string) => new URLSearchParams(query)

// Every name the Prospects address has ever used. Bookmarks depend on them.
const NAMES = [
  "industry", "location", "classification", "min_score", "has_website", "has_phone", "has_whatsapp", "has_email",
  "has_opportunities", "min_website_score", "min_opportunity_score", "opportunity_type", "never_contacted",
  "recently_audited", "ready_for_outreach", "has_sales_strategy", "has_draft", "needs_review", "awaiting_approval",
  "has_approved_draft", "primary_opportunity_priority", "min_personalization_score",
]

describe("the filter panel", () => {
  it("still has every filter, in four groups", () => {
    expect(FILTER_GROUPS).toHaveLength(4)
    expect(FILTER_GROUPS.flatMap((group) => group.fields.map((field) => field.name)).sort()).toEqual([...NAMES].sort())
    expect([...PANEL_NAMES].sort()).toEqual([...NAMES, "sort"].sort())
  })
})

describe("readBusinessFilters", () => {
  it("reads every filter from the address", () => {
    const query =
      "q=gym&industry=Spa&location=Harare&classification=HIGH&min_score=70&min_website_score=0&min_opportunity_score=50&min_personalization_score=60&opportunity_type=MOBILE_APP&primary_opportunity_priority=CRITICAL&" +
      NAMES.filter((name) => /^has_|contacted|audited|ready|review|awaiting/.test(name)).map((name) => `${name}=on`).join("&")
    expect(readBusinessFilters(params(query))).toEqual({
      search: "gym", industry: "Spa", location: "Harare", classification: "HIGH", minScore: 70, minWebsiteScore: 0,
      minOpportunityScore: 50, minPersonalizationScore: 60, opportunityType: "MOBILE_APP",
      primaryOpportunityPriority: "CRITICAL", hasWebsite: true, hasPhone: true, hasWhatsapp: true, hasEmail: true,
      hasOpportunities: true, neverContacted: true, recentlyAudited: true, readyForOutreach: true,
      hasSalesStrategy: true, hasOutreachDraft: true, needsReview: true, awaitingApproval: true, hasApprovedDraft: true,
    })
  })

  it("ignores values that make no sense instead of hiding everyone", () => {
    const query = params("classification=NOPE&opportunity_type=toString&min_score=abc&has_phone=yes&sort=name")
    expect(Object.values(readBusinessFilters(query)).filter(Boolean)).toEqual([])
    expect(activeFilters(query)).toEqual([])
    expect(readSort(query)).toBe("discovered_desc")
  })
})

describe("activeFilters", () => {
  it("says what is on in plain words, without the stage, search or order", () => {
    expect(
      activeFilters(params("q=gym&status=NEW&sort=score_desc&min_score=75&needs_review=on&opportunity_type=ECOMMERCE&classification=HIGH&location=Harare")).map((chip) => chip.label)
    ).toEqual(["Place: Harare", "Online shop", "High priority", "Lead score 75 or more", "Message needs fixing"])
  })
})

describe("applyForm", () => {
  const form = (values: Record<string, string>) => {
    const data = new FormData()
    for (const [name, value] of Object.entries(values)) data.set(name, value)
    return data
  }

  it("replaces the panel's filters and keeps the stage, search and layout", () => {
    expect(
      applyForm(params("q=gym&status=NEW&view=board&has_phone=on&saved=2"), form({ industry: " Spa ", min_score: "", sort: "score_desc" }), PANEL_NAMES)
    ).toBe("/prospects?q=gym&status=NEW&view=board&industry=Spa&sort=score_desc")
  })

  it("leaves the usual order out of the address", () => {
    expect(applyForm(params(""), form({ sort: "discovered_desc" }), PANEL_NAMES)).toBe("/prospects")
  })
})

it("clearing keeps the layout and the order", () => {
  expect(clearedHref(params("q=a&status=NEW&min_score=5&view=board&sort=score_desc"))).toBe("/prospects?view=board&sort=score_desc")
})

it("sums the list up in a sentence", () => {
  expect(describeList(48, params("status=QUALIFIED&sort=score_desc"))).toBe("48 businesses, good fit, highest lead score first")
  expect(describeList(1, params(""))).toBe("1 business, newest first")
})
