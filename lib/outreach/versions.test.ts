import { describe, expect, it } from "vitest"

import { awaitsApproval, splitVersions, type ApprovalDraft } from "./versions"

const draft = (over: Partial<ApprovalDraft> = {}): ApprovalDraft => ({
  status: "DRAFT",
  validation_status: "PASSED",
  message_type: "INITIAL_OUTREACH",
  generated_at: "2026-12-20T08:00:00Z",
  sales_strategy_id: "s1",
  ...over,
})

describe("awaitsApproval", () => {
  it("is true for a checked message nobody has approved", () => {
    expect(awaitsApproval([draft()])).toBe(true)
  })
  it("is false with no messages, or only ones that need fixing", () => {
    expect(awaitsApproval([])).toBe(false)
    expect(awaitsApproval([draft({ status: "NEEDS_REVIEW", validation_status: "FAILED" })])).toBe(false)
  })
  it.each(["READY_TO_SEND", "SENDING", "SENT", "FAILED"] as const)(
    "stops counting the versions not chosen once one is %s",
    (status) => {
      expect(awaitsApproval([draft(), draft({ status })])).toBe(false)
    }
  )
  it("only looks at the newest writing", () => {
    const sentLater = draft({ status: "SENT", sales_strategy_id: "s2", generated_at: "2026-12-21T08:00:00Z" })
    expect(awaitsApproval([draft(), sentLater])).toBe(false)
    const followUp = draft({ sales_strategy_id: "s3", generated_at: "2026-12-27T08:00:00Z" })
    expect(awaitsApproval([draft(), sentLater, followUp])).toBe(true)
  })
  it("leaves replies to the replies count", () => {
    expect(awaitsApproval([draft({ message_type: "RESPONSE" })])).toBe(false)
  })
})

describe("splitVersions", () => {
  const version = (id: string, variant: "RECOMMENDED" | "DIRECT" | "CONVERSATIONAL", at: string, plan: string) => ({
    id,
    variant,
    generated_at: at,
    sales_strategy_id: plan,
  })
  it("shows the newest writing in a fixed order and keeps the rest", () => {
    const { current, earlier } = splitVersions([
      version("old", "RECOMMENDED", "2026-12-20T08:00:00Z", "s1"),
      version("d", "DIRECT", "2026-12-21T08:00:01Z", "s2"),
      version("r", "RECOMMENDED", "2026-12-21T08:00:00Z", "s2"),
    ])
    expect(current.map((d) => d.id)).toEqual(["r", "d"])
    expect(earlier.map((d) => d.id)).toEqual(["old"])
  })
  it("keeps one of each kind when replies were written twice from one plan", () => {
    const { current, earlier } = splitVersions([
      version("first", "DIRECT", "2026-12-20T08:00:00Z", "s1"),
      version("second", "DIRECT", "2026-12-20T09:00:00Z", "s1"),
    ])
    expect(current.map((d) => d.id)).toEqual(["second"])
    expect(earlier.map((d) => d.id)).toEqual(["first"])
  })
  it("copes with nothing written", () => {
    expect(splitVersions([])).toEqual({ current: [], earlier: [] })
  })
})
